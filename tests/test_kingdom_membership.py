import unittest
from kingdom_membership import review_membership

def fixture(states):
    return {"characters":[{"characterId":"123","snapshotStates":[
        {"date":d,"present":p,"sourceId":"fictional-"+d} for d,p in states]}]}

def event(eid,a,b):
    return {"id":eid,"start":a,"end":b}

class MembershipTests(unittest.TestCase):
    def test_bracketing_differentiates_without_inventing_dates(self):
        events=[event("old","2026-02-01","2026-02-07"),event("transition","2026-06-01","2026-06-07"),
                event("later","2026-09-01","2026-09-07"),event("unbounded","2026-12-01","2026-12-07"),
                event("observed","2026-11-10","2026-11-15")]
        data=fixture([("2026-01-09",False),("2026-05-01",False),("2026-08-21",True),("2026-11-13",True)])
        result=review_membership(data,events)
        self.assertEqual([r["status"] for r in result["rows"]],
                         ["likely_outside","uncertain","likely_member","uncertain","observed_member"])
        self.assertFalse(result["publicationApproved"])
    def test_qualified_appearance_refines_transition(self):
        data=fixture([("2026-05-01",False),("2026-08-21",True)])
        events=[event("june","2026-06-14","2026-06-20"),event("july","2026-07-06","2026-07-12")]
        decisions=[{"eventId":"june","characterId":"123","decision":"qualified"}]
        self.assertEqual([r["status"] for r in review_membership(data,events,decisions)["rows"]],
                         ["recorded_presence","likely_member"])
        self.assertEqual([r["status"] for r in review_membership(data,events)["rows"]],
                         ["uncertain","uncertain"])
    def test_absence_inside_bracket_of_presence_stays_uncertain(self):
        data=fixture([("2026-01-01",True),("2026-02-04",False),("2026-03-01",True)])
        self.assertEqual(review_membership(data,[event("event","2026-02-01","2026-02-07")])["rows"][0]["status"],"uncertain")
    def test_conflicting_snapshot_rejected(self):
        with self.assertRaisesRegex(ValueError,"Conflicting"):
            review_membership(fixture([("2026-01-01",True),("2026-01-01",False)]),[event("event","2026-02-01","2026-02-07")])
if __name__=="__main__":
    unittest.main()
