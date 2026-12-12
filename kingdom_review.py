"""Non-binding identity review suggestions. Raw names and exact-match statuses are immutable."""
from collections import defaultdict
from difflib import SequenceMatcher
import unicodedata as ud

# Explicit limited lookalikes, not a general transliteration or identity rule.
LOOKALIKES = str.maketrans("аесорхуіј", "aecopxyij")


def compact(name):
    return "".join(c for c in ud.normalize("NFKC", name).casefold() if not c.isspace())


def relaxed(name):
    return "".join(c for c in ud.normalize("NFKD", compact(name).translate(LOOKALIKES))
                   if c.isalnum() and not ud.combining(c))


def build_review(candidates, characters):
    """Group unresolved rows by legacy profile and exact displayed name."""
    names = defaultdict(set)
    observed = {}
    for char in characters:
        cid = char["characterId"]
        observed[cid] = sorted({o["name"] for o in char["observations"]})
        for name in observed[cid]:
            names[name].add(cid)
    by_profile = defaultdict(set)
    unresolved = defaultdict(list)
    for row in candidates:
        by_profile[row["existingPlayerId"]].update(row["characterCandidates"])
        if row["status"] != "unique_candidate":
            unresolved[(row["existingPlayerId"],row["displayName"])].append(row)
    indexes = {}
    for label, func in (("compatibility_case_space", compact), ("relaxed_script_accent_decoration", relaxed)):
        index = defaultdict(set)
        for name in names:
            key = func(name)
            if key:
                index[key].add(name)
        indexes[label] = index
    groups = []
    for (profile, name), rows in sorted(unresolved.items()):
        suggestions = defaultdict(set)
        reasons = defaultdict(set)
        def add(observed_name, reason):
            for cid in names[observed_name]:
                suggestions[cid].add(observed_name)
                reasons[cid].add(reason)
        for row in rows:
            for cid in row["characterCandidates"]:
                add(name, "exact_ambiguous")
        for cid in by_profile[profile]:
            suggestions[cid].update(observed[cid])
            reasons[cid].add("same_legacy_profile")
        for label, func in (("compatibility_case_space", compact), ("relaxed_script_accent_decoration", relaxed)):
            key = func(name)
            if key:
                for found in indexes[label].get(key, set()):
                    add(found, label)
        # Spelling similarity is deliberately weaker evidence. Do not select one
        # ID when farms, historical names or another player may be involved.
        key = relaxed(name)
        fuzzy = []
        if len(key) >= 4:
            for found_key, found_names in indexes["relaxed_script_accent_decoration"].items():
                if len(found_key) < 4 or found_key == key:
                    continue
                score = SequenceMatcher(None,key,found_key,autojunk=False).ratio()
                if score >= 0.80:
                    for found in found_names:
                        fuzzy.append((score,found))
        for _,found in sorted(fuzzy,key=lambda x:(-x[0],x[1]))[:5]:
            add(found,"spelling_similarity")
        options = [{"characterId":cid,"observedNames":sorted(suggestions[cid]),
                    "reasons":sorted(reasons[cid])} for cid in sorted(suggestions,key=int)]
        groups.append({"existingPlayerId":profile,"displayName":name,
                       "events":[{"eventId":r["eventId"],"rowIndex":r["rowIndex"]} for r in rows],
                       "recordCount":len(rows),"candidates":options,
                       "status":"review_required" if options else "no_candidate"})
    groups.sort(key=lambda g:(-g["recordCount"],g["displayName"],g["existingPlayerId"]))
    return {"groups":groups,
            "multiCharacterProfiles":[{"existingPlayerId":p,"characterIds":sorted(ids,key=int)}
                                      for p,ids in sorted(by_profile.items()) if len(ids)>1]}
