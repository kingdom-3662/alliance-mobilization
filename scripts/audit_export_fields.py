"""Inventory field shapes without values; no public export is produced."""
import json
import math
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def unique(pairs):
    out = {}
    for key, value in pairs:
        if key in out:
            raise ValueError("Duplicate JSON property")
        out[key] = value
    return out

def reject_constant(_):
    raise ValueError("Invalid JSON number")

def read_json(text):
    return json.loads(text, object_pairs_hook=unique, parse_constant=reject_constant)

def audit_projection(payload, draft=None):
    if draft is None:
        draft = read_json((ROOT / "publication/field-review-draft.json").read_text())
    if (draft.get("status") != "review-only" or draft.get("publicationEnabled") is not False
            or draft.get("approvedFields") != []):
        raise ValueError("Field review must not authorize publication")
    pattern = r"window\.ALLIANCE_DATA\s*=\s*([\s\S]*);\s*"
    match = re.fullmatch(pattern, payload.decode("utf-8").strip())
    if not match:
        raise ValueError("Expected data assignment")
    data = read_json(match.group(1))
    if not isinstance(data, dict) or not all(isinstance(data.get(k), list) for k in ("events", "players")):
        raise ValueError("Invalid projection root")
    policies = {}
    for group in draft["groups"]:
        for name in group["paths"]:
            p = tuple(name.split("."))
            if p in policies:
                raise ValueError("Duplicate field policy")
            policies[p] = group["decision"]
    maps = {tuple(p.split(".")) for p in draft["dynamicMaps"]}
    forbidden = set(draft["forbiddenPropertyNames"])
    counts = defaultdict(lambda: {"types": set(), "occurrences": 0})
    unknown = set()
    blocked = 0

    def visit(value, path=()):
        nonlocal blocked
        kind = ("null" if value is None else "boolean" if isinstance(value, bool) else
                "number" if isinstance(value, (int, float)) else "string" if isinstance(value, str) else
                "array" if isinstance(value, list) else "object")
        if isinstance(value, float) and not math.isfinite(value):
            raise ValueError("Nonfinite number")
        # Never output dynamic identity keys or unknown property strings, even privately.
        row = counts[path]
        row["types"].add(kind)
        row["occurrences"] += 1
        if path and path not in policies:
            unknown.add(path)
        if isinstance(value, dict):
            for key, child in value.items():
                normalized = re.sub(r"[^a-z0-9]", "", key.lower())
                if path in maps:
                    segment = "*"
                elif key not in {"*", "[]", "<unknown>"} and path + (key,) in policies:
                    segment = key
                else:
                    segment = "<unknown>"
                if path not in maps and normalized in forbidden:
                    blocked += 1
                visit(child, path + (segment,))
        elif isinstance(value, list):
            for child in value:
                visit(child, path + ("[]",))
    visit(data)
    if blocked:
        raise ValueError("Forbidden private property observed; restricted local investigation required")
    return {"schemaVersion": 1, "publicationEnabled": False,
            "observedPathCount": len(counts)-1, "unclassifiedPathCount": len(unknown),
            "fields": [{"path": ".".join(p), "types": sorted(r["types"]),
                        "occurrences": r["occurrences"], "decision": policies.get(p, "unclassified")}
                       for p, r in sorted(counts.items()) if p],
            "note": "Shape inventory only; unknown fields aggregated without names; no values or authorization."}
