import unittest
from kingdom_review import build_review, compact, relaxed


def char(cid,*names):
    return {"characterId":cid,"observations":[{"name":n} for n in names]}


def row(name,pid,ids=(),event="e1",index=0):
    return {"displayName":name,"existingPlayerId":pid,"characterCandidates":list(ids),
            "status":"unique_candidate" if len(ids)==1 else "ambiguous" if ids else "unmatched",
            "eventId":event,"rowIndex":index}


class ReviewTests(unittest.TestCase):
    def test_confusables_and_rename(self):
        chars=[char("1","Firebаll","Symphоny"),char("2","Fireball F1")]
        rows=[row("Fireball","Symphony"),row("Symphony","Symphony",event="e2")]
        report=build_review(rows,chars)
        for group in report["groups"]:
            c=next(c for c in group["candidates"] if c["characterId"]=="1")
            self.assertIn("relaxed_script_accent_decoration",c["reasons"])
            self.assertEqual(group["status"],"review_required")
        self.assertTrue(all(r["status"]=="unmatched" for r in rows))

    def test_historical_profile_is_candidate_only(self):
        chars=[char("1","Old"),char("2","New")]
        rows=[row("Old","P",("1",)),row("New","P",("2",),event="e2"),
              row("Unknown","P",event="e3")]
        report=build_review(rows,chars)
        self.assertEqual(report["multiCharacterProfiles"],[{"existingPlayerId":"P","characterIds":["1","2"]}])
        self.assertEqual([x["characterId"] for x in report["groups"][0]["candidates"]],["1","2"])
        self.assertEqual(rows[2]["characterCandidates"],[])

    def test_multiple_candidates_are_retained(self):
        chars=[char("1","Farm A"),char("2","FarmA"),char("3","Farm B")]
        report=build_review([row("farm a","P")],chars)
        self.assertEqual([c["characterId"] for c in report["groups"][0]["candidates"]],["1","2","3"])
        self.assertEqual(compact("ᴷˢ KaramTJ"),compact("KsKaramTJ"))

    def test_group_repeated_name_and_no_candidate(self):
        rows=[row("zz","P"),row("zz","P",event="e2"),row("zz","Q")]
        report=build_review(rows,[char("1","Longname")])
        self.assertEqual([g["recordCount"] for g in report["groups"]],[2,1])
        self.assertEqual(report["groups"][0]["status"],"no_candidate")

if __name__=="__main__":
    unittest.main()
