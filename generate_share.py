"""Build crawler-readable share pages and branded PNG previews.

Generate from the committed, approved data.js. Deploy the output's share/ directory with the SPA.
The share HTML is intentionally static: it has useful metadata before any
JavaScript runs. Browser navigation is a same-site redirect to the existing
hash route. Comparison query strings are forwarded, not evaluated as HTML.
"""
import argparse
import html
import json
import re
from pathlib import Path
from urllib.parse import quote

from PIL import Image, ImageDraw, ImageFont
from svgelements import Path as SVGPath
import xml.etree.ElementTree as ET

SITE = "https://kingdom-3662.github.io/alliance-mobilization/"
SITE_NAME = "Alliance Mobilization · Kingdom 3662"
# Read the literal semantic palette from the stylesheet rather than duplicating HEX values.
def palette_color(token):
    source = (Path(__file__).parent / "styles.css").read_text(encoding="utf-8")
    match = re.search(r"--" + re.escape(token) + r"\s*:\s*(#[0-9a-fA-F]{6})\b", source)
    if not match:
        raise ValueError(f"Missing literal semantic color: {token}")
    return match.group(1)


BRAND_PRIMARY = palette_color("brand-gold")
BRAND_FOUNDATION = palette_color("brand-foundation")
BRAND_PORCELAIN = palette_color("brand-porcelain")
PANEL = palette_color("panel")
BACKGROUND = palette_color("bg")
UI_PRIMARY = palette_color("ui-primary")
UI_SECONDARY = palette_color("ui-secondary")
BORDER = palette_color("line")
RECESSED = palette_color("surface-recessed")
RELIABILITY = palette_color("performance-reliability")
SUBJECT_A = palette_color("compare-subject-a")
SUBJECT_B = palette_color("compare-subject-b")
SUBJECT_C = palette_color("compare-subject-c")
WIDTH, HEIGHT = 1200, 630

# Copy is descriptive rather than time-sensitive: previews do not show scores
# which could become stale in a chat client's cache.
CARDS = {
    "dashboard": ("Alliance Mobilization", "Alliance performance and latest results", "Alliance intelligence"),
    "events": ("Alliance events", "Event history and collective performance", "Alliance intelligence"),
    "players": ("Player directory", "Explore individual performance and classifications", "Player intelligence"),
    "player": ("Player profile", "Explore the performance assessment", "Player intelligence"),
    "player-main": ("Main character", "Performance assessment and event history", "Player profile"),
    "player-secondary": ("Secondary character", "Performance assessment and event history", "Player profile"),
    "player-farm": ("Farm character", "Explore this character’s performance profile", "Player profile"),
    "player-team": ("Joint profile", "Jointly operated main character", "Player profile"),
    "player-history": ("Historical profile", "Earlier performance and character context", "Player profile"),
    "player-unknown": ("Player profile", "Explore the recorded identity context", "Player intelligence"),
    "event": ("Event results", "Alliance outcome and player contributions", "Alliance intelligence"),
    "signals": ("Performance signals", "Performance changes and attention priorities", "Performance intelligence"),
    "compare-players": ("Compare players", "Compare two or three players", "Performance intelligence"),
    "compare-events": ("Compare events", "Compare two or three recorded alliance events", "Performance intelligence"),
}


def font(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    try:
        return ImageFont.truetype(name, size)
    except OSError:
        return ImageFont.load_default(size=size)


# Raster assets and social previews share the canonical even-odd SVG silhouette.
def shield_polygons():
    import xml.etree.ElementTree as ET
    root = ET.parse(Path(__file__).parent / "icons" / "logo.svg").getroot()
    path = root.find("{http://www.w3.org/2000/svg}path")
    if path is None or path.get("fill-rule") != "evenodd":
        raise ValueError("Expected the canonical cut-out shield")
    tokens = re.findall(r"[A-Za-z]|-?\d+(?:\.\d+)?", path.attrib["d"])
    polygons, points, current = [], [], (0.0, 0.0)
    i = 0
    while i < len(tokens):
        cmd = tokens[i]
        i += 1
        if cmd == "Z":
            polygons.append(points)
            points = []
            continue
        count = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "Q": 4}.get(cmd)
        if count is None:
            raise ValueError("Unsupported shield path command: " + cmd)
        values = [float(v) for v in tokens[i:i+count]]
        i += count
        if cmd in ("M", "L"):
            current = tuple(values)
            points.append(current)
        elif cmd in ("H", "V"):
            current = (values[0], current[1]) if cmd == "H" else (current[0], values[0])
            points.append(current)
        else:
            start = current
            controls = list(zip(values[::2], values[1::2]))
            current = controls[-1]
            for step in range(1, 65):
                t = step / 64
                u = 1 - t
                weights = (u*u, 2*u*t, t*t) if cmd == "Q" else (u**3, 3*u*u*t, 3*u*t*t, t**3)
                points.append(tuple(sum(w*p[k] for w,p in zip(weights, [start]+controls)) for k in (0,1)))
    if len(polygons) != 2 or points:
        raise ValueError("Shield must contain one outer contour and one lambda cut-out")
    return polygons


def brand_icon(size, rounded=False):
    n = size * 4
    im = Image.new("RGBA", (n, n))
    draw = ImageDraw.Draw(im)
    if rounded:
        draw.rounded_rectangle((0, 0, n-1, n-1), radius=n*.2, fill=BRAND_FOUNDATION)
    else:
        draw.rectangle((0, 0, n-1, n-1), fill=BRAND_FOUNDATION)
    mask = Image.new("L", (n, n))
    md = ImageDraw.Draw(mask)
    for index, polygon in enumerate(shield_polygons()):
        md.polygon([((3+x*.94)*n/100,(3+y*.94)*n/100) for x,y in polygon], fill=255 if index == 0 else 0)
    # Resample the field and the shield coverage independently. Lanczos
    # ringing must not discolor the outer tile pixels: the shield is inset
    # and never intersects the perimeter, even at 32px.
    im = im.resize((size, size), Image.Resampling.LANCZOS)
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)
    edges = ImageDraw.Draw(mask)
    edges.rectangle((0, 0, size-1, size-1), outline=0)
    im.paste(BRAND_PRIMARY, (0, 0, size, size), mask)
    return im


def generate_icons(output):
    directory = output / "icons"
    directory.mkdir(parents=True, exist_ok=True)
    for name, size, rounded in (("favicon-32.png",32,True),("apple-touch-icon.png",180,False),("icon-192.png",192,False),("icon-512.png",512,False)):
        brand_icon(size, rounded).save(directory / name, optimize=True)


# Read the exact JSON-shaped path table used by the site header.
def profile_icon_geometry():
    source = (Path(__file__).parent / "players.js").read_text(encoding="utf-8")
    role = source.split("function profileRoleSymbol(a){", 1)[1]
    shapes, _ = json.JSONDecoder().raw_decode(role.split("const paths=", 1)[1].lstrip())
    if set(shapes) != {"main", "secondary", "farm", "team", "history", "unknown"}:
        raise ValueError("Unexpected profile icon vocabulary")
    return shapes


def draw_profile_symbol(image, key, center):
    # Rasterize the same Lucide line geometry at 4x resolution.
    size, scale = 192, 4
    icon = Image.new("RGBA", (size * scale, size * scale))
    draw = ImageDraw.Draw(icon)
    draw.ellipse((0, 0, size * scale - 1, size * scale - 1), fill=RECESSED, outline=BORDER, width=2 * scale)
    glyph = 96 * scale
    origin = (size * scale - glyph) / 2
    unit = glyph / 24
    width = round(unit * 2)
    radius = width / 2

    def point(x, y):
        return (origin + x * unit, origin + y * unit)

    def stroke(points):
        if len(points) < 2:
            return
        draw.line(points, fill=UI_PRIMARY, width=width, joint="curve")
        for x, y in (points[0], points[-1]):
            draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=UI_PRIMARY)

    root = ET.fromstring("<svg>" + profile_icon_geometry()[key] + "</svg>")
    for element in root:
        a = element.attrib
        if element.tag == "path":
            points = []
            for segment in SVGPath(a["d"]):
                if type(segment).__name__ == "Move":
                    stroke(points)
                    points = []
                    continue
                samples = [segment.point(i / 48) for i in range(49)]
                points.extend(point(z.x, z.y) for z in samples)
            stroke(points)
        elif element.tag == "line":
            stroke([point(float(a["x1"]), float(a["y1"])), point(float(a["x2"]), float(a["y2"]))])
        elif element.tag == "polyline":
            values = [float(v) for v in re.split(r"[\s,]+", a["points"].strip())]
            stroke([point(x, y) for x, y in zip(values[::2], values[1::2])])
        elif element.tag == "circle":
            x, y = point(float(a["cx"]), float(a["cy"]))
            r = float(a["r"]) * unit
            draw.ellipse((x-r-radius, y-r-radius, x+r+radius, y+r+radius), outline=UI_PRIMARY, width=width)
        else:
            raise ValueError("Unsupported role icon element: " + element.tag)
    icon = icon.resize((size, size), Image.Resampling.LANCZOS)
    image.paste(icon, (center[0]-size//2, center[1]-size//2), icon)


def assessment_preview(assessment, observed_names=()):
    role, period, operation = (assessment.get(k) for k in ("role", "period", "operation"))
    label = str(assessment["label"])
    if period == "historical":
        suffixes = [" (historical)"] + ([f" ({role})"] if role in {"main", "secondary", "farm"} else [])
        for suffix in suffixes:
            if label.endswith(suffix):
                base = label[:-len(suffix)]
                if base in observed_names and label not in observed_names:
                    label = base
                break
    kind = ("history" if period == "historical" else
            "team" if role == "main" and operation == "joint" else
            role if role in {"main", "secondary", "farm"} else "unknown")
    title = ("Historical profile" if period == "historical" else
             "Joint profile" if operation == "joint" else "Player profile")
    context = {"main": "Main character", "secondary": "Secondary character",
               "farm": "Farm character"}.get(role, "Character role not established")
    details = [context]
    if period == "historical":
        details.append("Former team profile" if operation == "joint" else
                       "Former individual profile" if operation == "individual" else "Earlier assessment context")
    elif operation == "joint":
        details.append("Jointly operated")
    if operation == "unqualified" or period == "unqualified":
        details.append("Character context not fully established")
    details.append("No recorded results" if assessment.get("profileId") is None else
                   "Alliance Mobilization performance and event history")
    return title + " · " + label, " · ".join(details) + ".", "player-" + kind


def draw_card(key, destination):
    """Fixed 1200×630 PNG using the canonical shield and exact brand colors."""
    title, subtitle, category = CARDS[key]
    im = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((36, 36, 1164, 594), radius=30, fill=PANEL, outline=BORDER, width=2)
    icon = brand_icon(88, rounded=True)
    im.paste(icon, (76, 76), icon)
    d.text((188, 87), "KINGDOM 3662", font=font(27, True), fill=BRAND_PRIMARY)
    d.text((188, 126), "Last of 300 Spartan", font=font(24), fill=UI_SECONDARY)
    d.line((76, 192, 1124, 192), fill=BORDER, width=2)
    d.text((76, 240), category.upper(), font=font(20, True), fill=UI_SECONDARY)
    # Large headline and short explanatory line. Leave room for a semantic
    # outline motif on the right, with no fabricated analytical data.
    size = 56
    while d.textlength(title, font=font(size, True)) > 730:
        size -= 2
    d.text((76, 286), title, font=font(size, True), fill=UI_PRIMARY)
    words = subtitle.split()
    lines, line = [], ""
    for word in words:
        trial = (line + " " + word).strip()
        if d.textlength(trial, font=font(29)) > 710 and line:
            lines.append(line)
            line = word
        else:
            line = trial
    if line:
        lines.append(line)
    for i, line in enumerate(lines):
        d.text((78, 375+i*38), line, font=font(29), fill=UI_SECONDARY)

    # Illustrative iconography, never a data chart. Comparison slots are
    # encoded by the established subject A / B / C shapes.
    x, y = 982, 346
    d.rounded_rectangle((850, 214, 1114, 478), radius=24, fill=BACKGROUND, outline=BORDER, width=2)
    if key.startswith("compare"):
        for i, color in enumerate((SUBJECT_A, SUBJECT_B, SUBJECT_C)):
            yy = 285 + i*60
            d.line((890, yy, 1074, yy), fill=BORDER, width=3)
            xx = 915+i*55
            if i == 0:
                d.ellipse((xx-12,yy-12,xx+12,yy+12), fill=color)
            elif i == 1:
                d.rectangle((xx-12,yy-12,xx+12,yy+12), outline=color, width=4)
            else:
                d.line([(xx,yy-15),(xx+15,yy),(xx,yy+15),(xx-15,yy),(xx,yy-15)], fill=color, width=4, joint="curve")
    elif key.startswith("player-"):
        draw_profile_symbol(im, key.removeprefix("player-"), (x, y))
    elif key in ("events", "event"):
        d.rounded_rectangle((912, 282, 1052, 415), radius=12, outline=UI_PRIMARY, width=5)
        d.line((912, 317, 1052, 317), fill=UI_PRIMARY, width=5)
        for xx in (944, 1020):
            d.line((xx, 267, xx, 299), fill=UI_PRIMARY, width=6)
        for xx in (944, 982, 1020):
            for yy in (345, 379):
                d.ellipse((xx-5, yy-5, xx+5, yy+5), fill=UI_PRIMARY)
    elif key in ("player", "players"):
        d.ellipse((950, 265, 1014, 329), outline=UI_PRIMARY, width=5)
        d.arc((909, 337, 1055, 446), 180, 360, fill=UI_PRIMARY, width=5)
        d.line((909, 392, 909, 411), fill=UI_PRIMARY, width=5)
        d.line((1055, 392, 1055, 411), fill=UI_PRIMARY, width=5)
        d.line((909, 411, 1055, 411), fill=UI_PRIMARY, width=5)
    elif key == "signals":
        d.line([(879,346),(914,346),(939,291),(969,404),(1002,316),(1021,346),(1084,346)], fill=UI_PRIMARY, width=5, joint="curve")
    else:
        for xx, yy in ((905,367),(946,331),(987,350),(1028,285)):
            d.line((xx, 418, xx, yy), fill=UI_PRIMARY, width=5)
            d.ellipse((xx-8,yy-8,xx+8,yy+8), fill=UI_PRIMARY)
        d.line((884,418,1080,418), fill=UI_SECONDARY, width=3)
    d.line((76, 516, 1124, 516), fill=BORDER, width=2)
    d.text((76, 544), "ALLIANCE MOBILIZATION", font=font(23, True), fill=BRAND_PRIMARY)
    d.text((1124, 544), "Explore the analysis", font=font(23), fill=UI_SECONDARY, anchor="ra")
    destination.parent.mkdir(parents=True, exist_ok=True)
    im.save(destination, optimize=True)


def escape(value):
    return html.escape(str(value), quote=True)


def metadata(title, description, card, version, canonical=None):
    image = SITE + "share/cards/" + card + ".png?v=" + quote(version, safe="")
    tags = [
        ("og:site_name", SITE_NAME), ("og:type", "website"),
        ("og:title", title), ("og:description", description),
        ("og:image", image), ("og:image:type", "image/png"),
        ("og:image:width", WIDTH), ("og:image:height", HEIGHT),
        ("og:image:alt", CARDS[card][0] + " · Kingdom 3662"),
    ]
    # Static comparison templates cannot know the requested query string.
    # Do NOT advertise a query-less og:url that could drop the selections
    # when a chat client links to the preview's title.
    if canonical:
        tags.append(("og:url", canonical))
    return "\n".join(f'<meta property="{k}" content="{escape(v)}">' for k, v in tags)


def share_page(output, relative, title, description, card, route, version, mode=None):
    directory = output / relative
    directory.mkdir(parents=True, exist_ok=True)
    root = "../" * len(Path(relative).parts)
    fallback = root + route
    canonical = None if mode else SITE + relative + "/"
    # Script constants are JSON-escaped. Rebuild only allowlisted parameters;
    # neither the query nor player names can supply an external redirect.
    if mode:
        script = """
const target = new URL(%s, location.href);
const incoming = new URLSearchParams(location.search);
const query = new URLSearchParams({mode:%s});
for (const key of ['a','b','c','third','period','measure']) {
  if (incoming.has(key)) query.set(key, incoming.get(key));
}
target.hash = 'compare?' + query.toString();
document.getElementById('open-analysis').href = target.href;
location.replace(target.href);
""" % (json.dumps(root), json.dumps(mode))
    else:
        script = "location.replace(document.getElementById('open-analysis').href);"
    content = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)} · {escape(SITE_NAME)}</title>
<meta name="description" content="{escape(description)}">
<meta name="theme-color" content="{PANEL}">
{metadata(title, description, card, version, canonical)}
<link rel="icon" type="image/svg+xml" href="{root}icons/favicon.svg?v={escape(version)}">
</head>
<body style="background:{BACKGROUND};color:{UI_PRIMARY};font:16px system-ui,sans-serif;max-width:38rem;margin:10vh auto;padding:1.5rem">
<p style="color:{BRAND_PRIMARY}">Kingdom 3662 · Alliance Mobilization</p>
<h1>{escape(title)}</h1>
<p>{escape(description)}</p>
<p><a id="open-analysis" style="color:{UI_PRIMARY}" href="{escape(fallback)}">Open analysis</a></p>
<noscript><p>JavaScript is required for the interactive analysis.{" Comparison selections require JavaScript; the fallback opens the comparison workspace." if mode else ""}</p></noscript>
<script>{script}</script>
</body>
</html>
"""
    (directory / "index.html").write_text(content, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path("."))
    parser.add_argument("--version", default="local")
    parser.add_argument("--data", type=Path, default=Path("data.js"))
    args = parser.parse_args()
    source = args.data.read_text(encoding="utf-8")
    data = json.loads(source.split("=", 1)[1].strip().removesuffix(";"))
    generate_icons(args.output)
    for card in CARDS:
        draw_card(card, args.output / "share" / "cards" / (card + ".png"))
    def page(relative, title, description, card, route, mode=None):
        share_page(args.output, "share/" + relative, title, description, card, route, args.version, mode)

    for key in ("dashboard", "events", "players", "signals"):
        title, description, _ = CARDS[key]
        page(key, title, description, key, "#" + key)
    registry = data.get("assessmentRegistry")
    if registry is not None:
        if registry.get("schemaVersion") != 1:
            raise ValueError("Invalid assessment registry")
        assessments = {a["id"]: a for a in registry["assessments"]}
        if len(assessments) != len(registry["assessments"]):
            raise ValueError("Duplicate assessment identity")
        players_by_id = {p["id"]: p for p in data["players"]}
        for identity, a in assessments.items():
            player = players_by_id.get(a.get("profileId"), {})
            observed = {r.get("displayName") or r.get("name") for r in player.get("events", [])}
            title, description, card = assessment_preview(a, observed)
            page("player/" + identity.encode("utf-8").hex(), title, description,
                 card, "#player/" + quote(identity, safe=""))
        for identity, targets in registry["legacyRoutes"].items():
            if identity in assessments or not targets or any(t not in assessments for t in targets):
                raise ValueError("Invalid legacy assessment route")
            target = targets[0] if len(targets) == 1 else identity
            page("player/" + identity.encode("utf-8").hex(), "Player profile",
                 "This historical link may require selecting an assessment.",
                 "player", "#player/" + quote(target, safe=""))
    else:
        for player in data["players"]:
            identity = str(player["id"])
            page("player/" + identity.encode("utf-8").hex(), "Player profile · " + player["currentName"],
                 "Individual performance assessment, development and recorded Alliance Mobilization results.",
                 "player", "#player/" + quote(identity, safe=""))
        # Old share pages survive approved same-owner redirects; retired/split
        # profiles receive neutral recovery metadata, never another owner's name.
        membership = data.get("eventMembership", {})
        if membership.get("schemaVersion") == 2 and membership.get("publicationApproved") is True and membership.get("scoringApproved") is True:
            current_ids = {str(p["id"]) for p in data["players"]}
            aliases = data.get("profileRedirects", {})
            retired = data.get("retiredProfileIds", [])
            for identity in sorted(set(aliases) | set(retired)):
                if identity in current_ids:
                    raise ValueError("Legacy share ID conflicts with an active profile")
                target = aliases.get(identity)
                if target is not None and (identity in retired or target not in current_ids):
                    raise ValueError("Invalid legacy share redirect")
                page("player/" + identity.encode("utf-8").hex(), "Player profile",
                     "This historical link may require selecting a profile again.",
                     "player", "#player/" + quote(target if target is not None else identity, safe=""))
    for event in data["events"]:
        identity = str(event["id"])
        page("event/" + identity.encode("utf-8").hex(), event["name"] + " · Event results",
             "Alliance outcome, contribution distribution and player results.",
             "event", "#event/" + quote(identity, safe=""))
    for mode in ("players", "events"):
        card = "compare-" + mode
        title, description, _ = CARDS[card]
        page("compare/" + mode, title, description + " in Kingdom 3662. Open the link to view the shared selection.",
             card, "#compare?mode=" + mode, mode)
    print(f"Generated {len(data['players']) + len(data['events']) + 6} share pages and {len(CARDS)} branded cards.")


if __name__ == "__main__":
    main()
