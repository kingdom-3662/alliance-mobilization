"""Independent Kingdom evidence import. No changes to AM identities or scores."""
import argparse
import hashlib
import json
import re
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
import openpyxl
from kingdom_identity import load_register
from kingdom_review import build_review


def iso_date(value):
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    value = str(value).strip()
    try:
        return date.fromisoformat(value).isoformat()
    except ValueError:
        cleaned = re.sub(r"(\d+)(st|nd|rd|th)\b", r"\1", value)
        return datetime.strptime(cleaned, "%d of %B %Y").date().isoformat()


def character_id(value):
    if isinstance(value, bool):
        raise ValueError("Invalid Character ID")
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    value = str(value).strip()
    if not re.fullmatch(r"[1-9][0-9]*", value):
        raise ValueError(f"Invalid Character ID: {value!r}")
    return value


def text_name(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Missing Character name")
    return value.strip()


def json_value(value):
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    return value


def read_rows(ws, header_row, id_col, name_col, metric_cols, allow_average_footer=False):
    result = []
    seen = set()
    for r in range(header_row + 1, ws.max_row + 1):
        raw_id, raw_name = ws.cell(r, id_col).value, ws.cell(r, name_col).value
        if raw_id is None and raw_name is None:
            continue
        # All seven supplied campaign sheets contain an explicit Average footer.
        if allow_average_footer and raw_id == 'Average' and raw_name is None:
            continue
        try:
            cid, name = character_id(raw_id), text_name(raw_name)
            if cid in seen:
                raise ValueError(f"Duplicate Character ID {cid}")
            seen.add(cid)
            result.append({"characterId": cid, "name": name, "sourceRow": r,
                           "metrics": {label: json_value(ws.cell(r, col).value)
                                       for col, label in metric_cols}})
        except ValueError as exc:
            raise ValueError(f"{ws.title} row {r}: {exc}") from exc
    if not result:
        raise ValueError(f"{ws.title}: empty population/cohort")
    return result


def import_campaigns(path):
    wb = openpyxl.load_workbook(path, data_only=True)
    records = []
    try:
        for ws in wb.worksheets:
            match = re.fullmatch(r"KVK(\d+) 3662 \((Total Campaign|Passes & KL)\)", ws.title)
            if not match:
                raise ValueError(f"Unexpected campaign sheet: {ws.title}")
            scope = "total_campaign" if match[2] == "Total Campaign" else "passes_kl"
            if str(ws["C3"].value) != "3662":
                raise ValueError(f"{ws.title}: incorrect Kingdom")
            if ws["B12"].value != "Character-ID" or ws["C12"].value not in {"Character-Name", "Chracter-Name"}:
                raise ValueError(f"{ws.title}: unexpected Character ID/name headers")
            start, end = iso_date(ws["C4"].value), iso_date(ws["C5"].value)
            if start > end:
                raise ValueError(f"{ws.title}: invalid campaign dates")
            cols = [(c, str(ws.cell(12,c).value)) for c in range(4, ws.max_column+1)
                    if ws.cell(12,c).value is not None]
            rows = read_rows(ws, 12, 2, 3, cols, allow_average_footer=True)
            records.append({"id": f"kvk{match[1]}-{scope}", "kind": scope,
                            "campaign": int(match[1]), "source": str(ws["C10"].value),
                            "sheet": ws.title, "start": start, "end": end,
                            "snapshotDate": end if scope == "total_campaign" else None,
                            "completePopulation": scope == "total_campaign",
                            "campaignMetadata": {str(ws.cell(r,2).value): json_value(ws.cell(r,3).value)
                                                 for r in range(3,11)},
                            "rows": rows})
    finally:
        wb.close()
    return records


def import_monthly(path):
    """Provisional documented adapter: one ISO-dated worksheet per complete snapshot."""
    wb = openpyxl.load_workbook(path, data_only=True)
    records = []
    try:
        for ws in wb.worksheets:
            day = date.fromisoformat(ws.title).isoformat()
            if ws.title != day:
                raise ValueError(f"Monthly sheet must be ISO date: {ws.title}")
            if [ws.cell(1,c).value for c in (1,2)] != ["Character-ID", "Character-Name"]:
                raise ValueError(f"{ws.title}: expected Character-ID, Character-Name in A1:B1")
            cols = [(c, str(ws.cell(1,c).value)) for c in range(3,ws.max_column+1)
                    if ws.cell(1,c).value is not None]
            records.append({"id": "monthly-"+day, "kind": "monthly",
                            "source": path.name, "sheet": ws.title,
                            "snapshotDate": day, "completePopulation": True,
                            "rows": read_rows(ws,1,1,2,cols)})
    finally:
        wb.close()
    return records


def reconcile(sources, am=None):
    """Exact ID observations and non-binding name candidates. No guessed owner or migration dates."""
    ids = set()
    names = defaultdict(set)
    observations = defaultdict(list)
    source_ids = set()
    snapshots = []
    for source in sources:
        sid = source["id"]
        if sid in source_ids:
            raise ValueError(f"Duplicate source {sid}")
        source_ids.add(sid)
        present = set()
        for row in source["rows"]:
            cid = row["characterId"]
            if cid in present:
                raise ValueError(f"Duplicate {cid} in {sid}")
            present.add(cid)
            ids.add(cid)
            names[row["name"]].add(cid)
            observations[cid].append({"sourceId": sid, "name": row["name"],
                                      "date": source["snapshotDate"],
                                      "evidence": "snapshot_presence" if source["completePopulation"] else "campaign_registration",
                                      "sourceRow": row["sourceRow"]})
        if source["completePopulation"]:
            day = source["snapshotDate"]
            if not day:
                raise ValueError(f"Complete snapshot without date: {sid}")
            snapshots.append((day, sid, present))
    snapshots.sort(key=lambda x:(x[0],x[1]))
    for a,b in zip(snapshots,snapshots[1:]):
        if a[0]==b[0] and a[2]!=b[2]:
            raise ValueError(f"Conflicting complete snapshots on {a[0]}: {a[1]}, {b[1]}")
    accounts = []
    for cid in sorted(ids,key=int):
        states = [{"date":day,"sourceId":sid,"present":cid in present} for day,sid,present in snapshots]
        boundaries = [{"kind":"entry_or_creation" if b["present"] else "departure",
                       "after":a["date"],"by":b["date"],"sourceIds":[a["sourceId"],b["sourceId"]]}
                      for a,b in zip(states,states[1:]) if a["present"]!=b["present"]]
        accounts.append({"characterId":cid,"observations":observations[cid],
                         "snapshotStates":states,"observedTransitions":boundaries})
    candidates = []
    if am is not None:
        for event in am["events"]:
            for index,row in enumerate(event["rows"]):
                exact = row["displayName"]
                matches = sorted(names.get(exact,set()),key=int)
                candidates.append({"eventId":event["id"],"rowIndex":index,
                                   "existingPlayerId":row["playerId"],"displayName":exact,
                                   "characterCandidates":matches,
                                   "status":"unique_candidate" if len(matches)==1 else "ambiguous" if matches else "unmatched"})
    return {"schemaVersion":1,"kingdom":3662,"sources":sources,"characters":accounts,
            "mobilizationCandidates":candidates,
            "identityReview":build_review(candidates,accounts),
            "nameConflicts":[{"name":name,"characterIds":sorted(matches,key=int)}
                             for name,matches in sorted(names.items()) if len(matches)>1]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--campaigns",type=Path,default=Path("kvk-kingdom-stats.xlsx"))
    parser.add_argument("--monthly",type=Path,default=Path("kingdom-monthly.xlsx"))
    parser.add_argument("--am-data",type=Path,default=Path("data.js"))
    parser.add_argument("--identity",type=Path,default=Path("kingdom-identity.json"))
    parser.add_argument("--output",type=Path,default=Path("kingdom-evidence.json"))
    args = parser.parse_args()
    sources=[]
    for path,adapter in [(args.campaigns,import_campaigns),(args.monthly,import_monthly)]:
        if path.exists():
            digest=hashlib.sha256(path.read_bytes()).hexdigest()
            for source in adapter(path):
                source.update({"workbook":path.name,"sha256":digest})
                sources.append(source)
    if not sources:
        load_register(args.identity, set())
        print("No Kingdom evidence workbooks present; existing AM build unaffected.")
        return
    am=None
    if args.am_data.exists():
        value=args.am_data.read_text(encoding="utf-8").strip()
        prefix="window.ALLIANCE_DATA = "
        if not value.startswith(prefix) or not value.endswith(";"):
            raise ValueError("Unexpected Alliance Mobilization data format")
        am=json.loads(value[len(prefix):-1])
    result=reconcile(sources,am)
    result["identityRegister"]=load_register(args.identity, {c["characterId"] for c in result["characters"]})
    # Atomic replacement: retain any previous local review file on invalid input.
    payload=json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)+"\n"
    temporary=args.output.with_suffix(args.output.suffix+".tmp")
    temporary.write_text(payload,encoding="utf-8")
    temporary.replace(args.output)
    review=defaultdict(list)
    for row in result["mobilizationCandidates"]:
        if row["status"]!="unique_candidate":
            review[row["status"]].append(row)
    summary=["## Kingdom evidence rebuild",
             f"- Source datasets: {len(sources)}",
             f"- Distinct characters: {len(result['characters'])}",
             f"- Shared observed names: {len(result['nameConflicts'])}",
             f"- Ambiguous AM rows: {len(review['ambiguous'])}",
             f"- Unmatched AM rows: {len(review['unmatched'])}",
             f"- Grouped unresolved AM names: {len(result['identityReview']['groups'])}",
             f"- Legacy profiles with multiple exact candidate IDs: {len(result['identityReview']['multiCharacterProfiles'])}",
             f"- Identity register review items: {len(result['identityRegister']['review'])}",
             "- Unique name candidates are not verified identity assignments.",
             "- No identity or score changes are applied by this import.",
             "- Detailed evidence is restricted to authorized private review; do not upload from public CI."]
    import os
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a",encoding="utf-8") as handle:
            handle.write("\n".join(summary)+"\n")
    for line in summary:
        print(line)
    if os.environ.get("GITHUB_ACTIONS") and (result["nameConflicts"] or review["ambiguous"] or review["unmatched"] or result["identityRegister"]["review"]):
        print("::warning title=Kingdom evidence needs review::Unresolved name candidates or shared names; see aggregate run summary and arrange authorized private review.")
    print("Kingdom evidence:",len(sources),"sources,",len(result["characters"]),"characters,",
          len(result["mobilizationCandidates"]),"AM candidate rows")


if __name__ == "__main__":
    main()
