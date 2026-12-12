import tempfile
import unittest
from pathlib import Path
import openpyxl
from kingdom_evidence import import_campaigns, import_monthly, reconcile, iso_date, character_id


def source(sid, day, ids, complete=True):
    return {"id": sid, "snapshotDate": day, "completePopulation": complete,
            "rows": [{"characterId": cid, "name": name, "sourceRow": i+1}
                     for i,(cid,name) in enumerate(ids)]}


class KingdomEvidenceTests(unittest.TestCase):
    def test_campaign_adapter(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"kvk.xlsx"
            wb=openpyxl.Workbook()
            for index,kind in enumerate(("Total Campaign","Passes & KL")):
                ws=wb.active if index==0 else wb.create_sheet()
                ws.title=f"KVK7 3662 ({kind})"
                ws["C3"]=3662
                ws["C4"]="3rd of July 2026"
                ws["C5"]="21st of August 2026"
                ws["C10"]="fixture"
                ws["B12"]="Character-ID"
                ws["C12"]="Chracter-Name" if index==0 else "Character-Name"
                ws["D12"]="Kills"
                ws["B13"]=123
                ws["C13"]="Name"
                ws["D13"]=0
                ws["B14"]="Average"
            wb.save(p)
            wb.close()
            total,passes=import_campaigns(p)
            self.assertEqual(total["snapshotDate"],"2026-08-21")
            self.assertIsNone(passes["snapshotDate"])
            self.assertFalse(passes["completePopulation"])
            self.assertEqual(total["rows"][0]["metrics"]["Kills"],0)
            self.assertEqual(len(total["rows"]),1)

    def test_monthly_adapter_and_later_import(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"monthly.xlsx"
            wb=openpyxl.Workbook()
            ws=wb.active
            ws.title="2026-06-14"
            ws.append(["Character-ID","Character-Name","Power"])
            ws.append([1,"Renamed",100])
            wb.save(p)
            wb.close()
            sources=[source("may","2026-05-01",[("2","Other")]),
                     source("aug","2026-08-21",[("1","New"),("2","Other")])]
            before=reconcile(sources)
            after=reconcile(sources+import_monthly(p))
            a=after["characters"][0]
            self.assertEqual(before["characters"][0]["observedTransitions"][0]["by"],"2026-08-21")
            self.assertEqual(a["observedTransitions"][0]["by"],"2026-06-14")
            self.assertEqual(a["characterId"],"1")
            self.assertEqual(len(a["observations"]),2)

    def test_registration_not_snapshot_and_shared_name_not_identity(self):
        sources=[source("first","2026-01-09",[("1","Same")]),
                 source("registration",None,[("2","Same"),("3","Registered")],False),
                 source("last","2026-05-01",[("2","Same")])]
        am={"events":[{"id":"x","rows":[{"displayName":"Same","playerId":"legacy"},
                                        {"displayName":"Registered","playerId":"other"},
                                        {"displayName":"Unseen","playerId":"unknown"}]}]}
        result=reconcile(sources,am)
        self.assertEqual([x["status"] for x in result["mobilizationCandidates"]],
                         ["ambiguous","unique_candidate","unmatched"])
        self.assertEqual(result["nameConflicts"][0]["characterIds"],["1","2"])
        registered=result["characters"][2]
        self.assertEqual([x["present"] for x in registered["snapshotStates"]],[False,False])
        self.assertEqual(registered["observations"][0]["evidence"],"campaign_registration")
        self.assertEqual(registered["observedTransitions"],[])

    def test_multiple_transitions_and_open_boundaries(self):
        dates=["2026-01-01","2026-02-01","2026-03-01","2026-04-01"]
        result=reconcile([source(str(i),day,[("1","N")] if i%2==0 else [("2","M")])
                          for i,day in enumerate(dates)])
        self.assertEqual([b["kind"] for b in result["characters"][0]["observedTransitions"]],
                         ["departure","entry_or_creation","departure"])
        self.assertEqual(len(result["characters"][0]["snapshotStates"]),4)

    def test_reject_duplicate_and_conflicting_evidence(self):
        with self.assertRaises(ValueError):
            reconcile([source("a","2026-01-01",[("1","A"),("1","B")])])
        with self.assertRaises(ValueError):
            reconcile([source("a","2026-01-01",[("1","A")]),
                       source("b","2026-01-01",[("2","B")])])
        for bad in (None,True,0,1.2,"12a"):
            with self.assertRaises(ValueError):
                character_id(bad)
        self.assertEqual(iso_date("9th of January 2026"),"2026-01-09")


if __name__ == "__main__":
    unittest.main()
