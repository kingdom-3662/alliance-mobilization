"""Private identity migration tools. No writes to the AM workbook or website."""
import argparse
import hashlib
import html
import json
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

def review_am(data, compiled):
    observed=defaultdict(set)
    confirmed=defaultdict(set)
    for r in compiled["tables"]["Name observations"]:
        name,cid=r["Observed or planned name"],r["Character ref"]
        if not name or not cid or not cid.isdecimal():
            continue
        if r["Status"]=="Observed":
            observed[name].add(cid)
        elif r["Status"] in {"Confirmed AM variant","Confirmed historical AM name link"}:
            confirmed[name].add(cid)
    result=[]
    for e in data["events"]:
        for i,row in enumerate(e["rows"]):
            n=row["displayName"]
            native=observed[n]
            links=confirmed[n]
            ids=native|links
            result.append({"event":e["name"],"rowIndex":i,"displayName":n,
                           "existingProfile":row.get("playerId"),"nativeCandidates":sorted(native),
                           "qualifiedNameCandidates":sorted(links),
                           "status":"unique_candidate" if len(ids)==1 else "ambiguous" if ids else "unmatched",
                           "action":"manual_review","included":row.get("includeInPlayerStats") is not False})
    return result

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
    parser.add_argument("--language",choices=["en","de","es","fr","pl"],default="en")
    args=parser.parse_args()
    out=private_directory(args.output_dir)
    compiled=compile_identity(args.workbook)
    before=read_am(args.am_data)
    parity=strict_parity(before,read_am(args.candidate_am_data)) if args.candidate_am_data else {"status":"not_run"}
    from kingdom_identity_preview import render_preview
    files={
        "identity-review.json":json.dumps(compiled,ensure_ascii=False,indent=2),
        "am-row-review.json":json.dumps(review_am(before,compiled),ensure_ascii=False,indent=2),
        "qualification-summary.json":json.dumps({"summary":compiled["summary"],"missingGovernorIds":compiled["missingGovernorIds"]},ensure_ascii=False,indent=2),
        "AM-NAME-REFERENCE.candidate.md":screenshot_candidate(compiled,args.reference.read_text(encoding="utf-8")),
        "character-families.private.html":render_preview(compiled,args.language),
        "parity.json":json.dumps(parity,indent=2),
    }
    out.mkdir(mode=0o700,parents=False,exist_ok=False)
    for name,value in files.items():
        path=out/name
        with path.open("x",encoding="utf-8") as f:
            f.write(value)
        path.chmod(0o600)
    print("Private migration review created. Production inputs unchanged.")

if __name__=="__main__":
    main()
