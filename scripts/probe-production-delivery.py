#!/usr/bin/env python3
"""Read-only HTTP delivery evidence for the deployed Alliance Mobilization site."""
import gzip
import hashlib
import io
import json
import re
import time
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

SITE = "https://kingdom-3662.github.io/alliance-mobilization/"
ASSETS = ("styles.css", "data.js", "shared-ui.js", "chart-ui.js", "analytics.js",
          "compare.js", "dashboard.js", "events.js", "players.js", "signals.js", "app.js")
LIMIT = 16 * 1024 * 1024
HEADERS = ("content-type", "content-encoding", "content-length", "cache-control",
           "etag", "last-modified", "vary", "age", "date", "expires", "x-cache")

class AssetParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script" and attrs.get("src"):
            self.urls.append(attrs["src"])
        if tag == "link" and "stylesheet" in attrs.get("rel", "").split():
            self.urls.append(attrs["href"])


def parse_assets(html, base):
    parser = AssetParser()
    parser.feed(html)
    assets = {}
    versions = set()
    for raw in parser.urls:
        url = urljoin(base, raw)
        parts = urlsplit(url)
        name = parts.path.rsplit("/", 1)[-1]
        if name not in ASSETS:
            continue
        if name in assets or url.split("?", 1)[0] != urljoin(base, name):
            raise ValueError(f"Unexpected or duplicate principal asset: {raw}")
        query = parse_qs(parts.query)
        version = query.get("v", [])
        if len(version) != 1 or not re.fullmatch(r"[0-9a-f]{40}", version[0]):
            raise ValueError(f"Missing deployment SHA on {name}")
        versions.add(version[0])
        assets[name] = url
    if tuple(assets) != ASSETS or len(versions) != 1:
        raise ValueError("Principal asset order, completeness or deployment SHA mismatch")
    return versions.pop(), assets


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch(url, encoding, validator=None):
    headers = {"Accept-Encoding": encoding, "User-Agent": "AllianceMobilizationDeliveryProbe/1"}
    if validator:
        headers.update(validator)
    started = time.monotonic()
    try:
        response = build_opener(NoRedirect()).open(Request(url, headers=headers), timeout=20)
    except HTTPError as exc:
        if exc.code != 304 or not validator:
            raise
        response = exc
    with response:
        header_ms = round((time.monotonic() - started) * 1000, 2)
        body = response.read(LIMIT + 1)
        total_ms = round((time.monotonic() - started) * 1000, 2)
        if len(body) > LIMIT:
            raise ValueError("Response exceeded probe limit")
        observed = {key: response.headers.get(key) for key in HEADERS}
        actual_encoding = (observed["content-encoding"] or "identity").lower()
        status = response.code
    if status == 304:
        if body:
            raise ValueError("304 response unexpectedly contains a body")
        decoded = None
    elif status != 200:
        raise ValueError(f"Unexpected HTTP status {status}")
    elif actual_encoding == "gzip":
        with gzip.GzipFile(fileobj=io.BytesIO(body)) as stream:
            decoded = stream.read(LIMIT + 1)
        if len(decoded) > LIMIT:
            raise ValueError("Decoded response exceeded probe limit")
    elif actual_encoding == "identity":
        decoded = body
    else:
        raise ValueError(f"Unsupported response encoding: {actual_encoding}")
    record = {
        "status": status, "requestedEncoding": encoding, "actualEncoding": actual_encoding,
        "bodyBytes": len(body), "decodedBytes": None if decoded is None else len(decoded),
        "decodedSha256": None if decoded is None else hashlib.sha256(decoded).hexdigest(),
        "headers": observed, "responseHeadersMs": header_ms, "totalMs": total_ms,
    }
    return record, decoded


def measure_asset(url, identity=None):
    identity_record, decoded = identity or fetch(url, "identity")
    if identity_record["actualEncoding"] != "identity":
        raise ValueError(f"Identity request was not honored: {url}")
    gzip_record, other = fetch(url, "gzip")
    if decoded != other:
        raise ValueError(f"Encoding variants differ: {url}")
    headers = gzip_record["headers"]
    validator = ({"If-None-Match": headers["etag"]} if headers["etag"] else
                 {"If-Modified-Since": headers["last-modified"]} if headers["last-modified"] else None)
    conditional = None
    if validator:
        conditional, result = fetch(url, "gzip", validator)
        if conditional["status"] == 200 and result != decoded:
            raise ValueError(f"Asset changed during conditional request: {url}")
    return {"url": url, "identity": identity_record, "gzipRequest": gzip_record,
            "conditional": conditional, "validator": validator}, decoded


def probe(base=SITE):
    identity = fetch(base, "identity")
    version, urls = parse_assets(identity[1].decode("utf-8"), base)
    root, _ = measure_asset(base, identity)
    resources = {"index.html": root}
    for name, url in urls.items():
        resources[name], _ = measure_asset(url)
    # Detect a deployment that changes during the sample. Query versions on Pages
    # are cache-busting identifiers, not a guarantee of immutable asset contents.
    final, _ = fetch(base, "identity")
    if final["decodedSha256"] != root["identity"]["decodedSha256"]:
        raise ValueError("HTML changed during measurement; repeat against a stable deployment")
    totals = {key: sum(r[key]["bodyBytes"] for r in resources.values())
              for key in ("identity", "gzipRequest")}
    return {
        "schemaVersion": 1, "measuredAt": datetime.now(timezone.utc).isoformat(),
        "site": base, "htmlAssetVersion": version,
        "scope": "One sequential HTTP sample per encoding; body bytes exclude headers/TLS. Not browser, field or cold-cache timing. Brotli not requested.",
        "totals": totals, "resources": resources,
    }


def summary(report):
    lines = ["## Production delivery snapshot", "",
             f"HTML asset version: {report['htmlAssetVersion']}", "",
             report["scope"], "",
             "| Resource | Identity bytes | Gzip request bytes | Actual encoding | Cache-Control | Conditional status |",
             "|---|---:|---:|---|---|---|"]
    for name, item in report["resources"].items():
        a, b = item["identity"], item["gzipRequest"]
        conditional = item["conditional"]
        lines.append(f"| {name} | {a['bodyBytes']} | {b['bodyBytes']} | {b['actualEncoding']} | "
                     f"{b['headers']['cache-control'] or 'Not supplied'} | "
                     f"{conditional['status'] if conditional else 'No validator'} |")
    lines += ["", f"Principal body totals: {report['totals']['identity']} identity bytes; "
              f"{report['totals']['gzipRequest']} bytes for gzip requests.", "",
              "Full headers, SHA-256 checks and descriptive request timings are in the JSON artifact."]
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    import os
    report = probe()
    output = Path("production-delivery.json")
    output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print("PRODUCTION_DELIVERY " + json.dumps(report, separators=(",", ":")))
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as stream:
            stream.write(summary(report))
