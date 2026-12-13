import copy
import unittest
from kingdom_identity_migration import review_am, review_manifest, validate_decisions, screenshot_candidate, strict_parity, private_directory, ROOT
from kingdom_identity_preview import render_preview, LABELS, confirmed_role

def fixture():
    return {"tables":{
        "Players":[{"Player ID":"p-000001","Player label":"<Example>","Status":"Qualified"}],
        "Characters":[{"Character ref":"1","Latest observed name":"Example"}],
        "Name observations":[
            {"Character ref":"1","Observed or planned name":"Example","Status":"Observed"},
            {"Character ref":"2","Observed or planned name":"Example","Status":"Confirmed AM variant"},
            {"Character ref":"1","Observed or planned name":"Future","Status":"Planned"}],
        "Name corrections":[{"Previously misread":"Example  A","Correct transcription":"Example А","Status":"Active visual aid","Application rule":"Exact screenshot/date match; never global alias"}],
        "Character roles":[{"Relationship ref":"r-000001","Player ID":"p-000001","Character ref":"1","Recorded name":"Example","Role":"main","Status":"Confirmed","From":None,"Until":None}],
        "Teams":[{"Team ID":"t-000001","Team name":"Example Team","Status":"Dissolved","Dissolved":"2026-09-01"}],
        "Team members":[{"Team ID":"t-000001","Player ID":"p-000001","From":"2026-01-01","Until":None}],
        "Character operation":[{"Character ref":"1","Team ID":"t-000001","Player ID":"p-000001","Operation":"Joint","Status":"Confirmed","From":None,"Until":None}],
        "Name changes":[]}}
def am():
    return {"events":[{"id":"example-event","name":"Example event","rows":[{"displayName":"Example","playerId":"Example","points":10},{"displayName":"Future","playerId":"Future","points":2,"includeInPlayerStats":False}]}],"players":[]}
class MigrationTests(unittest.TestCase):
    def test_exact_candidates_and_planned_names(self):
        r=review_am(am(),fixture())
        self.assertEqual([x["status"] for x in r],["ambiguous","unmatched"])
        self.assertFalse(r[1]["included"])
        self.assertEqual(am()["events"][0]["rows"][0]["points"],10)
    def test_name_reuse_and_event_scoped_review(self):
        f=fixture()
        f["tables"]["Name observations"]=[
            {"Character ref":"1","Observed or planned name":"Reused","Status":"Observed"}]
        f["tables"]["Name changes"]=[
            {"Character ref":"2","Earlier observed name":"Reused","Later observed name":"Other",
             "Status":"User-confirmed historical rename; exact date unknown","Observed later":"2026-05-01"},
            {"Character ref":"3","Earlier observed name":"Future","Later observed name":"Reused","Status":"Planned; unobserved"}]
        a=am()
        a["events"][0]["rows"][0]["displayName"]="Reused"
        a["events"][0]["rows"][1]["displayName"]="Other"
        rows=review_am(a,f)
        self.assertEqual(rows[0]["status"],"ambiguous")
        self.assertEqual(rows[0]["nativeCandidates"],["1"])
        self.assertEqual(rows[0]["historicalNameCandidates"],["2"])
        self.assertEqual(rows[1]["historicalNameCandidates"],["2"])
        self.assertEqual(rows[0]["eventId"],"example-event")
        self.assertEqual(rows[0]["historicalNameEvidence"][0]["laterObservation"],"2026-05-01")
        original=copy.deepcopy(a)
        manifest=review_manifest(a,f,rows)
        self.assertEqual(validate_decisions(a,f,rows,manifest)["counts"]["pending"],2)
        d=manifest["decisions"]
        d[0].update(decision="qualified",characterId="1",evidence="Fictional qualification")
        d[1].update(decision="qualified",characterId="2",evidence="Fictional qualification")
        result=validate_decisions(a,f,rows,manifest)
        self.assertTrue(result["allReviewed"])
        self.assertFalse(result["productionMigrationAuthorized"])
        self.assertEqual(a,original)
        d[0]["characterId"]="2"
        with self.assertRaisesRegex(ValueError,"Multiple rows"):
            validate_decisions(a,f,rows,manifest)
        d[0]["characterId"]="3"
        with self.assertRaisesRegex(ValueError,"not an evidenced candidate"):
            validate_decisions(a,f,rows,manifest)
        d[0].update(decision="retain_unresolved",characterId=None,evidence="Unknown exact date")
        self.assertTrue(validate_decisions(a,f,rows,manifest)["allReviewed"])
        changed=copy.deepcopy(a)
        changed["events"][0]["rows"][0]["points"]+=1
        with self.assertRaisesRegex(ValueError,"Stale"):
            validate_decisions(changed,f,review_am(changed,f),manifest)
        changed_identity=copy.deepcopy(f)
        changed_identity["tables"]["Name changes"][0]["Observed later"]="2026-06-01"
        with self.assertRaisesRegex(ValueError,"Stale"):
            validate_decisions(a,changed_identity,review_am(a,changed_identity),manifest)

    def test_completed_rename_is_date_scoped(self):
        f=fixture()
        f["tables"]["Name changes"]=[{"Character ref":"1","Earlier observed name":"Earlier","Later observed name":"Renamed","Observed later":"2026-12-12","Status":"User-confirmed completed rename; exact date known"}]
        def e(eid,start,end):
            return {"id":eid,"name":eid,"start":start,"end":end,"rows":[{"displayName":"Earlier","playerId":"Earlier"},{"displayName":"Renamed","playerId":"Renamed"}]}
        a={"events":[e("before","2026-11-09","2026-11-15"),e("during","12th of December 2026","13th of December 2026"),e("after","2026-12-14","2026-12-20"),e("unknown",None,None)],"players":[]}
        r=review_am(a,f)
        self.assertEqual([x["historicalNameCandidates"] for x in r],[["1"],[],["1"],["1"],[],["1"],[],[]])
        self.assertTrue(all(x["action"]=="manual_review" for x in r))

    def test_strict_parity_protects_rows_and_flags(self):
        a=am()
        self.assertEqual(strict_parity(a,copy.deepcopy(a))["status"],"identical")
        b=copy.deepcopy(a)
        b["events"][0]["rows"][1]["includeInPlayerStats"]=True
        with self.assertRaisesRegex(ValueError,"parity failed"):strict_parity(a,b)
    def test_candidate_not_alias(self):
        text=screenshot_candidate(fixture(),"Existing rules\n")
        self.assertTrue(text.startswith("Existing rules"))
        self.assertIn("Example  A",text)
        self.assertIn("Example А",text)
        self.assertIn("approval required",text)
    def test_private_output_not_repo(self):
        with self.assertRaises(ValueError):private_directory(ROOT/"private")
    def test_unresolved_role_never_featured_as_current(self):
        row=fixture()["tables"]["Character roles"][0]
        self.assertTrue(confirmed_role(row))
        for change in ({"Character ref":None},{"Character ref":"u-000001"},
                       {"Status":"Historical confirmed; current unknown"},
                       {"Status":"Confirmed; ownership unresolved"}):
            self.assertFalse(confirmed_role(dict(row,**change)))

    def test_preview_localized_and_escaped(self):
        for language in LABELS:
            page=render_preview(fixture(),language)
            self.assertIn('<html lang="'+language+'"',page)
            self.assertIn("&lt;Example&gt;",page)
            self.assertIn(LABELS[language][11],page)
            self.assertNotIn("<Example>",page)
            self.assertIn("default-src",page)
            self.assertIn('href="#char-1"',page)
            self.assertNotIn("https://",page)
            self.assertIn("2026-01-01",page)
if __name__=="__main__":
    unittest.main()
