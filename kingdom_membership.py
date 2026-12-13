"""Private event-scoped membership evidence, not a public mapping or score."""
from datetime import date, timedelta
from kingdom_evidence import iso_date
from kingdom_identity_workbook import require

def day(value):
    return date.fromisoformat(iso_date(value))

def event_ranges(events):
    result = {}
    for e in events:
        eid=e["id"]
        require(isinstance(eid,str) and eid and eid not in result,"Missing or duplicate event ID")
        a,b=day(e["start"]),day(e["end"])
        require(a<=b,"Invalid AM event dates")
        result[eid]=(a,b)
    return result

def anchor(a,b,present,source,kind):
    return {"start":a,"end":b,"present":present,"source":source,"kind":kind}

def evidence_json(items):
    return [{**r,"start":r["start"].isoformat(),"end":r["end"].isoformat()} for r in items]

def closest(items,before):
    # Choose all potentially nearest observations. An AM appearance spans a
    # range; its exact observation date is not known. Do not rank overlapping
    # observations by an invented date.
    if not items:
        return []
    if before:
        boundary=max(r["start"] for r in items)
        return [r for r in items if r["end"]>=boundary]
    boundary=min(r["end"] for r in items)
    return [r for r in items if r["start"]<=boundary]

def review_membership(evidence, events, qualified_rows=()):
    """Return all native character/event evidence, never automatic profile IDs.

    Full-population snapshot presence/absence is a point observation.
    Matching observations on both sides of an event support only a likely
    state. AM appearances must already have been explicitly qualified to a
    Governor ID. A mixed bracket or unbounded period stays uncertain.
    """
    ranges=event_ranges(events)
    chars={}
    for c in evidence["characters"]:
        cid=c["characterId"]
        require(isinstance(cid,str) and cid.isdecimal() and cid not in chars,"Invalid or duplicate native character ID")
        chars[cid]=c
    appearances={}
    for r in qualified_rows:
        if r.get("decision")!="qualified":
            continue
        cid,eid=r["characterId"],r["eventId"]
        require(cid in chars and eid in ranges,"Qualified appearance lacks native character or event")
        require((cid,eid) not in appearances,"Duplicate qualified appearance")
        appearances[cid,eid]=r
    result=[]
    for cid,c in chars.items():
        snapshots={}
        for s in c["snapshotStates"]:
            d=day(s["date"])
            require(type(s["present"]) is bool,"Invalid snapshot presence")
            require(d not in snapshots or snapshots[d]["present"]==s["present"],"Conflicting same-day snapshots")
            snapshots[d]=anchor(d,d,s["present"],s["sourceId"],"complete_snapshot")
        observations=list(snapshots.values())
        for (governor,eid),r in appearances.items():
            if governor==cid:
                a,b=ranges[eid]
                observations.append(anchor(a,b,True,eid,"qualified_am_appearance"))
        for eid,(a,b) in ranges.items():
            before=closest([r for r in observations if r["end"]<a],True)
            after=closest([r for r in observations if r["start"]>b],False)
            during=[r for r in observations if r["start"]<=b and r["end"]>=a]
            status="uncertain"
            reason="unbounded_or_conflicting_evidence"
            if (cid,eid) in appearances:
                status,reason="recorded_presence","qualified_am_appearance"
            elif any(r["present"] for r in during):
                status,reason="observed_member","presence_observed_during_event_not_full_period"
            elif before and after:
                states={r["present"] for r in before+after+during}
                if len(states)==1:
                    status="likely_member" if True in states else "likely_outside"
                    reason="consistent_bracketing_evidence_not_confirmed_interval"
            result.append({"characterId":cid,"eventId":eid,"status":status,"reason":reason,
                           "before":evidence_json(before),"during":evidence_json(during),
                           "after":evidence_json(after)})
    return {"schemaVersion":1,"purpose":"private_membership_review_only",
            "publicationApproved":False,"rows":result}
