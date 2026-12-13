"""Private identity migration tools. No writes to the AM workbook or website."""
import argparse
import hashlib
import html
import json
import re
from datetime import date, datetime
from collections import defaultdict
from pathlib import Path
from kingdom_identity_workbook import compile_identity, require

ROOT = Path(__file__).resolve().parent

def private_directory(path):
    p = Path(path).resolve()
    require(not p.is_relative_to(ROOT),"Private output must be outside the repository")
    require(not p.exists(),"Private output directory must not exist")
    return p

def read_am(path):
    # The generated data.js is a JSON assignment, not executable input.
    raw = Path(path).read_text(encoding="utf-8")
    a,b = raw.find("{"),raw.rfind("}")
    require(a>=0 and b>a,"Missing AM JSON payload")
    d=json.loads(raw[a:b+1])
    require(isinstance(d.get("events"),list) and isinstance(d.get("players"),list),"Missing AM event/player arrays")
    return d

def canonical_bytes(data):
    return json.dumps(data,ensure_ascii=False,sort_keys=True,separators=(",",":"),allow_nan=False).encode("utf-8")

def strict_parity(before,after):
    # For the shadow phase the complete payload must be unchanged, including
    # ordered rows, IDs, exclusion flags, aggregates and all other fields.
    a,b=canonical_bytes(before),canonical_bytes(after)
    require(a==b,"AM payload parity failed; no migration is authorized")
    return {"status":"identical","sha256":hashlib.sha256(a).hexdigest(),
            "events":len(before["events"]),"rows":sum(len(e["rows"]) for e in before["events"])}

# These are explicit workbook statuses, not loose substring matches.
HISTORICAL_NAME_STATUSES = {
    "Observed change; exact date unknown",
    "User-confirmed former name; transition date unknown",
    "User-confirmed historical rename; exact date unknown",
}

EXACT_RENAME_STATUS = "User-confirmed completed rename; exact date known"

def am_day(value):
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        try:
            return datetime.strptime(re.sub(r"(\d+)(st|nd|rd|th)\b",r"\1",value),"%d of %B %Y").date()
        except (TypeError, ValueError):
            return None

def exact_claim_matches(claim, event):
    if claim["status"] != EXACT_RENAME_STATUS:
        return True
    when=am_day(claim["laterObservation"])
    start,end=am_day(event.get("start")),am_day(event.get("end"))
    # Missing event dates cannot qualify an exact-date rename. A same-day
    # or spanning event may contain either visible spelling; never infer owner.
    if not (when and start and end and start<=end):
        return False
    return start<=when if claim["direction"]=="earlier" else end>=when

def review_am(data, compiled):
    observed=defaultdict(set)
    confirmed=defaultdict(set)
    historical=defaultdict(list)
    for r in compiled["tables"]["Name observations"]:
        name,cid=r["Observed or planned name"],r["Character ref"]
        if not name or not cid or not cid.isdecimal():
            continue
        if r["Status"]=="Observed":
            observed[name].add(cid)
        elif r["Status"] in {"Confirmed AM variant","Confirmed historical AM name link"}:
            confirmed[name].add(cid)
    # Both sides of an evidenced rename are candidates. A name can be reused
    # by another governor. Unknown transfer dates do not define intervals.
    for r in compiled["tables"]["Name changes"]:
        cid=r["Character ref"]
        if not cid or not cid.isdecimal() or r["Status"] not in HISTORICAL_NAME_STATUSES | {EXACT_RENAME_STATUS}:
            continue
        for direction,column in (("earlier","Earlier observed name"),("later","Later observed name")):
            name=r[column]
            if name:
                historical[name].append({
                    "characterId":cid,"direction":direction,
                    "earlierObservation":r.get("Observed earlier"),
                    "laterObservation":r.get("Observed later"),
                    "status":r["Status"],"source":r.get("Source"),
                })
    result=[]
    event_ids=set()
    for e in data["events"]:
        eid=e["id"]
        require(isinstance(eid,str) and eid and eid not in event_ids,"Missing or duplicate event ID")
        event_ids.add(eid)
        for i,row in enumerate(e["rows"]):
            n=row["displayName"]
            native=observed[n]
            links=confirmed[n]
            claims=[claim for claim in historical[n] if exact_claim_matches(claim,e)]
            history_ids={r["characterId"] for r in claims}
            ids=native|links|history_ids
            result.append({"eventId":eid,"event":e["name"],"rowIndex":i,
                           "eventStart":e.get("start"),"eventEnd":e.get("end"),
                           "rowFingerprint":hashlib.sha256(canonical_bytes(row)).hexdigest(),
                           "displayName":n,"existingProfile":row.get("playerId"),
                           "nativeCandidates":sorted(native),
                           "qualifiedNameCandidates":sorted(links),
                           "historicalNameCandidates":sorted(history_ids),
                           "historicalNameEvidence":claims,
                           "status":"unique_candidate" if len(ids)==1 else "ambiguous" if ids else "unmatched",
                           "action":"manual_review","included":row.get("includeInPlayerStats") is not False})
    return result

def review_manifest(data, compiled, rows):
    # Bind any future decision to the exact input dataset and candidate evidence.
    # This file is a review worksheet in JSON form, not a production mapping.
    return {"schemaVersion":1,"purpose":"private_row_decisions_only",
            "amFingerprint":hashlib.sha256(canonical_bytes(data)).hexdigest(),
            "identityFingerprint":hashlib.sha256(canonical_bytes(compiled)).hexdigest(),
            "decisions":[{"eventId":r["eventId"],"rowIndex":r["rowIndex"],
                          "rowFingerprint":r["rowFingerprint"],"displayName":r["displayName"],
                          "existingProfile":r["existingProfile"],"decision":"pending",
                          "characterId":None,"evidence":""} for r in rows]}

def validate_decisions(data, compiled, rows, manifest):
    expected=review_manifest(data,compiled,rows)
    for k in ("schemaVersion","purpose","amFingerprint","identityFingerprint"):
        require(manifest.get(k)==expected[k],"Stale or incompatible private decision manifest")
    raw=manifest.get("decisions")
    require(isinstance(raw,list),"Invalid decision list")
    by_key={(r["eventId"],r["rowIndex"]):r for r in rows}
    seen=set()
    counts={"pending":0,"retain_unresolved":0,"qualified":0}
    approved={}
    for d in raw:
        key=(d["eventId"],d["rowIndex"])
        require(key in by_key and key not in seen,"Unknown or duplicate event row decision")
        seen.add(key)
        r=by_key[key]
        for k in ("rowFingerprint","displayName","existingProfile"):
            require(d.get(k)==r[k],"Decision no longer matches original AM row")
        status=d.get("decision")
        require(status in counts,"Invalid review decision")
        cid=d.get("characterId")
        if status=="qualified":
            require(isinstance(cid,str) and cid.isdecimal(),"Qualified decision needs a numeric governor ID")
            candidates=set(r["nativeCandidates"]+r["qualifiedNameCandidates"]+r["historicalNameCandidates"])
            require(cid in candidates,"Governor ID is not an evidenced candidate; qualify it in the workbook first")
            require(isinstance(d.get("evidence"),str) and d["evidence"].strip(),"Qualified decision needs explicit evidence")
            # A governor cannot be assigned to two different event rows, even
            # when those rows have different names or scoring inclusion flags.
            pair=(r["eventId"],cid)
            require(pair not in approved,"Multiple rows assigned to one governor in the same event")
            approved[pair]=key
        else:
            require(cid is None,"Unresolved decision cannot assign a governor ID")
            if status=="retain_unresolved":
                require(isinstance(d.get("evidence"),str) and d["evidence"].strip(),"Retained unresolved row needs a reason")
        counts[status]+=1
    require(len(seen)==len(rows),"Incomplete decision manifest")
    return {"purpose":"private_review_only","counts":counts,
            "allReviewed":counts["pending"]==0,"productionMigrationAuthorized":False}

def screenshot_candidate(compiled, reference):
    # A separate candidate appendix, never an identity alias or a published file.
    # Preserve the canonical reference verbatim, including current protections.
    corrections=[]
    for r in compiled["tables"]["Name corrections"]:
        if r["Status"]!="Active visual aid" or r["Application rule"]!="Exact screenshot/date match; never global alias":
            continue
        old,new=r["Previously misread"],r["Correct transcription"]
        require(isinstance(old,str) and old.strip() and isinstance(new,str) and new.strip(),"Invalid correction")
        corrections.append({"misread":old,"correct":new})
    # Encode JSON lines as text in an indented code block so embedded Markdown
    # cannot change document structure; leave exact Unicode and spaces intact.
    lines="\n".join("    "+json.dumps(r,ensure_ascii=False) for r in corrections)
    return reference.rstrip()+"\n\n## Private candidate appendix — approval required\n\nExact screenshot/date matches only. Do not treat these as global aliases. Existing protections remain authoritative.\n\n"+lines+"\n"

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook",type=Path)
    parser.add_argument("--am-data",type=Path,required=True)
    parser.add_argument("--reference",type=Path,required=True)
    parser.add_argument("--output-dir",type=Path,required=True)
    parser.add_argument("--candidate-am-data",type=Path)
    parser.add_argument("--decisions",type=Path,help="Existing private row-decision manifest to validate")
    parser.add_argument("--kingdom-evidence",type=Path,help="Private native evidence export for event membership review")
    parser.add_argument("--language",choices=["en","de","es","fr","pl"],default="en")
    args=parser.parse_args()
    out=private_directory(args.output_dir)
    compiled=compile_identity(args.workbook)
    before=read_am(args.am_data)
    parity=strict_parity(before,read_am(args.candidate_am_data)) if args.candidate_am_data else {"status":"not_run"}
    rows=review_am(before,compiled)
    manifest=json.loads(args.decisions.read_text(encoding="utf-8")) if args.decisions else review_manifest(before,compiled,rows)
    decision_summary=validate_decisions(before,compiled,rows,manifest)
    from kingdom_identity_preview import render_preview
    files={
        "identity-review.json":json.dumps(compiled,ensure_ascii=False,indent=2),
        "am-row-review.json":json.dumps(rows,ensure_ascii=False,indent=2),
        "am-row-decisions.json":json.dumps(manifest,ensure_ascii=False,indent=2),
        "am-row-decision-summary.json":json.dumps(decision_summary,ensure_ascii=False,indent=2),
        "qualification-summary.json":json.dumps({"summary":compiled["summary"],"missingGovernorIds":compiled["missingGovernorIds"]},ensure_ascii=False,indent=2),
        "AM-NAME-REFERENCE.candidate.md":screenshot_candidate(compiled,args.reference.read_text(encoding="utf-8")),
        "character-families.private.html":render_preview(compiled,args.language),
        "parity.json":json.dumps(parity,indent=2),
    }
    if args.kingdom_evidence:
        from kingdom_membership import review_membership
        evidence=json.loads(args.kingdom_evidence.read_text(encoding="utf-8"))
        files["event-membership-review.json"]=json.dumps(review_membership(evidence,before["events"],manifest["decisions"]),ensure_ascii=False,indent=2)
    out.mkdir(mode=0o700,parents=False,exist_ok=False)
    for name,value in files.items():
        path=out/name
        with path.open("x",encoding="utf-8") as f:
            f.write(value)
        path.chmod(0o600)
    print("Private migration review created. Production inputs unchanged.")

if __name__=="__main__":
    main()
