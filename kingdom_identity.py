"""Review-only persistent identity decisions; never changes AM performance."""
import json
import re
from collections import defaultdict
from datetime import date
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError("Identity register: " + message)


def valid_date(value):
    if value is None:
        return None
    require(isinstance(value, str), "date must be ISO YYYY-MM-DD or null")
    parsed = date.fromisoformat(value)
    require(parsed.isoformat() == value, "date must be ISO YYYY-MM-DD")
    return value


def load_register(path, known_ids):
    """Undated assertions are evidence, not all-time ownership intervals."""
    path = Path(path)
    if not path.exists():
        return {"schemaVersion": 1, "players": [], "relationships": [], "review": []}
    data = json.loads(path.read_text(encoding="utf-8"))
    require(data.get("schemaVersion") == 1, "unsupported schema version")
    players = data["players"]
    relationships = data["relationships"]
    require(isinstance(players, list) and isinstance(relationships, list), "expected arrays")
    pids = set()
    for p in players:
        pid = p["playerId"]
        require(isinstance(pid,str) and re.fullmatch(r"p-[0-9]{6}",pid), "invalid player ID")
        require(pid not in pids, f"duplicate player ID {pid}")
        pids.add(pid)
        require(isinstance(p["label"],str) and p["label"].strip(), f"missing label for {pid}")
    seen = set()
    intervals = defaultdict(list)
    roles = defaultdict(list)
    review = []
    for r in relationships:
        rid = r["relationshipId"]
        require(isinstance(rid,str) and re.fullmatch(r"r-[0-9]{6}",rid), "invalid relationship ID")
        require(rid not in seen, f"duplicate relationship ID {rid}")
        seen.add(rid)
        require(r["playerId"] in pids, f"{rid}: unknown player")
        cid = r["characterId"]
        require(cid is None or (isinstance(cid,str) and re.fullmatch(r"[1-9][0-9]*",cid)), f"{rid}: invalid Character ID")
        require(isinstance(r["observedName"],str) and r["observedName"].strip(), f"{rid}: missing name")
        require(r["role"] in {"main","farm","secondary","unknown"}, f"{rid}: invalid role")
        require(isinstance(r["evidence"],str) and r["evidence"].strip(), f"{rid}: missing provenance")
        start,end = valid_date(r["from"]),valid_date(r["until"])
        require(not(start and end) or start < end, f"{rid}: invalid half-open interval")
        if cid is None:
            review.append({"relationshipId":rid,"reason":"character_id_unresolved"})
        elif cid not in known_ids:
            review.append({"relationshipId":rid,"reason":"character_id_not_observed"})
        if not start or not end:
            review.append({"relationshipId":rid,"reason":"ownership_dates_unresolved"})
        # Only exact, bounded assertions establish intervals. Never interpret
        # unknown endpoints as infinity or invent a date from a name.
        if cid and start and end:
            intervals[cid].append((start,end,r["playerId"],rid))
            if r["role"]!="unknown":
                roles[(cid,r["playerId"])].append((start,end,r["role"],rid))
    for group in (intervals,roles):
        for key, entries in group.items():
            for i,a in enumerate(entries):
                for b in entries[i+1:]:
                    if a[0]<b[1] and b[0]<a[1] and a[2]!=b[2]:
                        raise ValueError(f"Identity register: conflicting intervals {a[3]} and {b[3]} for {key}")
    return {"schemaVersion":1,"players":players,"relationships":relationships,"review":review}
