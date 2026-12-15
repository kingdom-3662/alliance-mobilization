"""Review-only shape and selected reference integrity checks. No export or mutation."""
import json
import re
from pathlib import Path
from audit_export_fields import audit_projection, read_json
ROOT = Path(__file__).resolve().parents[1]
STATUSES = {"confirmed_member", "confirmed_outside", "likely_member", "likely_outside",
            "observed_member", "uncertain", "before_joining", "after_leaving", "outside_ownership"}

def require(ok, message):
    if not ok:
        raise ValueError(message)

def validate(payload):
    policy = read_json((ROOT / "publication/projection-types-draft.json").read_text())
    draft = read_json((ROOT / "publication/field-review-draft.json").read_text())
    require(policy["publicationEnabled"] is False, "Review must not enable publication")
    require(set(policy["types"]) == {p for g in draft["groups"] for p in g["paths"]},
            "Type policy and field draft differ")
    report = audit_projection(payload, draft)
    require(report["unclassifiedPathCount"] == 0, "Unclassified projection field")
    for field in report["fields"]:
        require(set(field["types"]) <= set(policy["types"][field["path"]]),
                "Unexpected field type at " + field["path"])
    data = read_json(re.fullmatch(r"window\.ALLIANCE_DATA\s*=\s*([\s\S]*);\s*",
                                  payload.decode().strip()).group(1))
    def ids(rows):
        require(all(isinstance(x.get("id"), str) and x["id"].strip() for x in rows),
                "Missing stable identity")
        result = {x["id"] for x in rows}
        require(len(result) == len(rows), "Duplicate stable identity")
        return result
    events, players = ids(data["events"]), ids(data["players"])
    require(events and players, "Missing baseline population")
    for event in data["events"]:
        require(all(row.get("playerId") in players for row in event["rows"]),
                "Unmapped event player")
        for field in ("topPlayer", "topPlayerId"):
            require(event.get(field) in players or (not event["rows"] and event.get(field) == ""),
                    "Invalid event leader reference")
    for player in data["players"]:
        require(all(row.get("eventId") in events for row in player["events"]),
                "Unmapped profile event")
    registry = data["assessmentRegistry"]
    assessments = ids(registry["assessments"])
    linked = [a["profileId"] for a in registry["assessments"] if a["profileId"] is not None]
    require(len(linked) == len(players) and set(linked) == players, "Assessment population mismatch")
    for key, targets in registry["legacyRoutes"].items():
        require(key.strip() and key not in assessments and targets and
                len(set(targets)) == len(targets) and set(targets) <= assessments,
                "Invalid legacy route")
    require(set(data["profileRedirects"].values()) <= players, "Invalid profile redirect")
    membership = data["eventMembership"]["profiles"]
    require(set(membership) == players, "Membership population mismatch")
    for status in membership.values():
        require(status == "legacy" or isinstance(status, dict) and set(status) == events and
                all(x in STATUSES for x in status.values()), "Invalid membership event map")
    for key, event in data.get("legacyAssessmentWindowEnd", {}).items():
        require(key in players and event in events, "Invalid historical assessment window")
    for profile, family in data["characterFamilies"]["profiles"].items():
        require(profile in players, "Unmapped family profile")
        chars = family["characters"]
        keys = {c.get("characterKey") for c in chars}
        require(chars and None not in keys and len(keys) == len(chars) and
                all(re.fullmatch(r"character-[a-f0-9]{32}", key) for key in keys),
                "Invalid family character key")
        require(all("profileId" not in c or c["profileId"] in players for c in chars),
                "Unmapped family character profile")
        require("currentCharacterKey" not in family or family["currentCharacterKey"] in keys,
                "Invalid selected character")
        require(all("characterKey" not in h or h["characterKey"] in keys for h in family.get("history", [])),
                "Unmapped historical character")
        require(all(set(t.get("jointCharacters", [])) <= keys for t in family.get("teams", [])),
                "Unmapped joint character")
    return {"schemaVersion": 1, "publicationEnabled": False,
            "typedPaths": report["observedPathCount"], "referenceIntegrity": "passed"}
