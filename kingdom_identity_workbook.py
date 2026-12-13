"""Compile the private identity workbook for review, never for AM scoring.

No default output, no website integration, no implicit publication.
"""
import argparse
import json
import re
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
from openpyxl import load_workbook

SCHEMA = {
    "Players": ("Player ID", "Player label", "Status"),
    "Characters": ("Character ref", "Latest observed name", "Status"),
    "Name changes": ("Character ref", "Earlier observed name", "Later observed name", "Status"),
    "Name corrections": ("Previously misread", "Correct transcription", "Status", "Application rule"),
    "Ownership history": ("Relationship ref", "Player ID", "Character ref", "Recorded name", "From", "Until", "Status"),
    "Character roles": ("Relationship ref", "Player ID", "Character ref", "Recorded name", "Role", "From", "Until", "Status"),
    "Teams": ("Team ID", "Team name", "Established", "Dissolved", "Status"),
    "Team members": ("Team ID", "Player ID", "From", "Until", "Status"),
    "Character operation": ("Character ref", "Team ID", "Player ID", "Operation", "From", "Until", "Status"),
    "Membership history": ("Character ref", "Transition", "After", "By"),
    "Open qualifications": ("Question ID", "Subject", "Status"),
    "Name observations": ("Character ref", "Observed or planned name", "Observation date", "Status"),
    "Legacy AM chains": ("Chain ID", "Current AM name", "Order newest first", "Former AM name", "Status"),
    "Screenshot QA": ("Topic", "Instruction"),
    "Read me": ("Topic", "Instruction"),
    "Legacy relationships": ("Relationship ref", "Player ID", "Character ref", "Observed name", "Role", "From", "Until", "Evidence"),
    "Round 1 review": ("Family", "Character count", "Main", "Farm", "Unresolved roles", "Notes"),
    "Round 2 review": ("Family", "Player ID", "Characters", "Main", "Secondary", "Farm", "Unresolved roles", "Notes"),
}

def require(condition, message):
    if not condition:
        raise ValueError(message)

def value(v):
    if isinstance(v, (date, datetime)):
        return v.isoformat()[:10]
    return v

def read_tables(path):
    book = load_workbook(path, read_only=True, data_only=False)
    try:
        tables = {}
        for name, required in SCHEMA.items():
            require(name in book.sheetnames, f"Missing sheet: {name}")
            rows = iter(book[name].iter_rows())
            header = [c.value for c in next(rows)]
            keys = [h for h in header if h is not None]
            require(len(keys) == len(set(keys)) and set(required) <= set(keys), f"Invalid headers: {name}")
            out = []
            for cells in rows:
                if all(c.value is None for c in cells):
                    continue
                require(not any(c.data_type == "f" for c in cells), f"Formula not allowed in identity input: {name} row {cells[0].row}")
                out.append({h: value(c.value) for h,c in zip(header,cells) if h is not None})
            tables[name] = out
        return tables
    finally:
        book.close()

def index(rows, key, pattern=None):
    out = {}
    for r in rows:
        k = r[key]
        require(isinstance(k,str) and k.strip(), f"Missing text {key}")
        require(not pattern or re.fullmatch(pattern,k), f"Invalid {key}: {k!r}")
        require(k not in out, f"Duplicate {key}: {k!r}")
        out[k] = r
    return out

def date_interval(row, start="From", end="Until"):
    a,b = row.get(start),row.get(end)
    for v in (a,b):
        if v is not None:
            require(isinstance(v,str) and date.fromisoformat(v).isoformat()==v, "Expected ISO date")
    require(not (a and b) or a < b, "Invalid half-open interval")
    return a,b

def classify_legacy(tables):
    # Exact spellings only. Planned names cannot establish an observed ID.
    observed = defaultdict(set)
    for r in tables["Name observations"]:
        if r["Status"] == "Observed" and r["Character ref"] and r["Observed or planned name"]:
            observed[r["Observed or planned name"]].add(r["Character ref"])
    reports = []
    for r in tables["Legacy AM chains"]:
        old,new = r["Former AM name"],r["Current AM name"]
        a,b = observed[old],observed[new]
        if len(a)>1 or len(b)>1:
            status = "ambiguous_native_name"
        elif not a or not b:
            status = "missing_native_match"
        elif a==b:
            status = "same_observed_character"
        else:
            status = "different_observed_characters"
        reports.append({"chainId":r["Chain ID"],"earlier":old,"later":new,
                        "earlierIds":sorted(a),"laterIds":sorted(b),"classification":status,
                        "action":"manual_review_before_scoring_migration"})
    return reports

def compile_identity(path):
    t = read_tables(path)
    players = index(t["Players"],"Player ID",r"p-[0-9]{6}")
    chars = index(t["Characters"],"Character ref",r"(?:[1-9][0-9]*|u-[0-9]+)")
    owners = index(t["Ownership history"],"Relationship ref",r"[rq]-[0-9]{6}")
    teams = index(t["Teams"],"Team ID",r"t-[0-9]{6}")
    review = []
    missing_ids = []
    for rid,r in owners.items():
        require(r["Player ID"] in players,f"{rid}: missing player")
        c = r["Character ref"]
        require(c is None or c in chars,f"{rid}: missing character")
        a,b = date_interval(r)
        if c is None or not c.isdecimal():
            reason = "missing_character_ref" if c is None else "temporary_character_ref"
            missing_ids.append({"relationshipRef":rid,"playerId":r["Player ID"],
                                "recordedName":r["Recorded name"],"characterRef":c,
                                "reason":reason})
            review.append({"relationshipRef":rid,"reason":reason})
        if not (a and b):
            review.append({"relationshipRef":rid,"reason":"unresolved_interval"})
    for r in t["Character roles"]:
        rid = r["Relationship ref"]
        require(rid in owners,f"{rid}: missing ownership relationship")
        owner = owners[rid]
        require(all(r[k]==owner[k] for k in ("Character ref","Player ID")),f"{rid}: role/ownership mismatch")
        require(str(r["Role"]).lower() in {"main","secondary","farm","unknown"},f"{rid}: invalid role")
        date_interval(r)
        # Multiple roles per ownership record are intentional.
    for r in t["Teams"]:
        date_interval(r,"Established","Dissolved")
    for r in t["Team members"]:
        require(r["Team ID"] in teams and r["Player ID"] in players,"Invalid team member reference")
        date_interval(r)
    for r in t["Character operation"]:
        require(r["Character ref"] in chars and r["Player ID"] in players,"Invalid operation reference")
        require(r["Operation"] in {"Individual","Joint"},"Invalid operation type")
        require((r["Operation"]=="Joint" and r["Team ID"] in teams) or
                (r["Operation"]=="Individual" and r["Team ID"] is None),"Invalid operation/team combination")
        date_interval(r)
    for name in ("Name changes","Name observations","Membership history"):
        for r in t[name]:
            require(r["Character ref"] in chars,f"{name}: unknown character reference")
    # Only bounded, confirmed claims can establish intervals. Missing
    # endpoints are review evidence, not implicit infinity.
    bounded = defaultdict(list)
    for r in t["Ownership history"]:
        a,b = date_interval(r)
        if a and b and r["Character ref"] and "confirmed" in r["Status"].lower() and "ownership unresolved" not in r["Status"].lower():
            bounded[r["Character ref"]].append((a,b,r["Player ID"],r["Relationship ref"]))
    roles = defaultdict(list)
    for r in t["Character roles"]:
        a,b = date_interval(r)
        if a and b and r["Character ref"] and "confirmed" in r["Status"].lower() and "unresolved" not in r["Status"].lower() and r["Role"].lower()!="unknown":
            roles[(r["Character ref"],r["Player ID"])].append((a,b,r["Role"].lower(),r["Relationship ref"]))
    for groups in (bounded,roles):
        for entries in groups.values():
            for i,a in enumerate(entries):
                for b in entries[i+1:]:
                    require(not (a[0]<b[1] and b[0]<a[1] and a[2]!=b[2]),"Conflicting bounded confirmed identity intervals")
    # Do not translate names or use Unicode normalization, role-based score
    # aggregation, auto-aliasing, or inferred date endpoints.
    return {"schemaVersion":2,"purpose":"private_review_only","tables":t,
            "legacyReview":classify_legacy(t),"review":review,
            "missingGovernorIds":missing_ids,
            "summary":{
                "players":len(players),"characterReferences":len(chars),
                "numericCharacterReferences":sum(c.isdecimal() for c in chars),
                "temporaryCharacterReferences":sum(not c.isdecimal() for c in chars),
                "ownershipRecords":len(owners),
                "blankCharacterRefRecords":sum(r["characterRef"] is None for r in missing_ids),
                "temporaryCharacterRefRecords":sum(r["characterRef"] is not None for r in missing_ids),
                "ownershipRecordsWithoutGovernorId":len(missing_ids),
                "ownershipRecordsWithBoundedInterval":sum(bool(r["From"] and r["Until"]) for r in owners.values()),
            }}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook",type=Path)
    parser.add_argument("--output",type=Path,required=True,help="Explicit private JSON path outside the repository")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    output = args.output.resolve()
    require(not output.is_relative_to(root),"Review output must be outside repository")
    require(output.suffix.lower()==".json","Output must be JSON")
    require(output != args.workbook.resolve(),"Refusing to overwrite workbook")
    result = compile_identity(args.workbook)
    # Exclusive creation; never overwrite another private register.
    with output.open("x",encoding="utf-8") as f:
        json.dump(result,f,ensure_ascii=False,indent=2)
        f.write("\n")
    print("Private review created; no AM data changed.")

if __name__ == "__main__":
    main()
