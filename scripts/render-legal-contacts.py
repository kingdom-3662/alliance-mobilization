"""Render legal contacts into deployment copies only; never log contact values."""
import html
import os
from pathlib import Path
import re
import sys

KEYS = ("OPERATOR_NAME", "OPERATOR_ADDRESS", "JOINT_NAME", "JOINT_ADDRESS", "CONTACT_EMAIL")
TOKEN = re.compile(r"@@LEGAL_([A-Z_]+)@@")

def render(text, values):
    def replace(match):
        key = match.group(1)
        if key not in KEYS or not values.get(key, "").strip():
            raise ValueError("Missing or unknown legal contact field")
        return html.escape(values[key].strip(), quote=True).replace("\n", "<br>")
    return TOKEN.sub(replace, text)

def main():
    directory = Path(sys.argv[1])
    values = {key: os.environ.get("LEGAL_" + key, "") for key in KEYS}
    if not all(value.strip() for value in values.values()):
        raise SystemExit("Legal contact configuration is incomplete.")
    if not re.fullmatch(r"[^\s@<>]+@[^\s@<>]+", values["CONTACT_EMAIL"]):
        raise SystemExit("Legal contact email format is invalid.")
    outputs = {}
    for filename in ("legal.html", "privacy.html"):
        path = directory / filename
        source = path.read_text(encoding="utf-8")
        if 'data-legal-draft="true"' in source:
            raise SystemExit("Legal draft must be approved before rendering.")
        required = KEYS if filename == "privacy.html" else ("OPERATOR_NAME", "OPERATOR_ADDRESS", "CONTACT_EMAIL")
        if any(source.count("@@LEGAL_" + key + "@@") != 5 for key in required):
            raise SystemExit("Legal contact template coverage is incomplete.")
        try:
            outputs[path] = render(source, values)
        except ValueError:
            raise SystemExit("Invalid legal contact template.") from None
    for path, output in outputs.items():
        path.write_text(output, encoding="utf-8")

if __name__ == "__main__":
    main()
