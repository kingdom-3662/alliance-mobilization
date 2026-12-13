import tempfile
import unittest
from pathlib import Path
from openpyxl import Workbook
from kingdom_identity_workbook import SCHEMA, compile_identity

class WorkbookIdentityTests(unittest.TestCase):
    def fixture(self, path, conflict=False):
        b=Workbook()
        b.remove(b.active)
        rows={
            "Players":[["p-000001","Example A","Confirmed"],["p-000002","Example B","Confirmed"]],
            "Characters":[["1","Example New","Observed"],["2","Example B","Observed"]],
            "Ownership history":[["r-000001","p-000001","1","Example Old",None,None,"Historical"],
                                 ["r-000002","p-000002","1","Example New",None,None,"Confirmed"]],
            "Character roles":[["r-000001","p-000001","1","Example Old","Main",None,None,"Historical"],
                               ["r-000002","p-000002","1","Example New","Main",None,None,"Confirmed"],
                               ["r-000002","p-000002","1","Example New","Farm",None,None,"Subsequent"]],
            "Name observations":[["1","Example Old","2026-01-01","Observed"],
                                 ["1","Example New","2026-06-01","Observed"],
                                 ["2","Example B","2026-01-01","Observed"],
                                 ["1","Future","2026-07-01","Planned"]],
            "Legacy AM chains":[["L1","Example New",1,"Example Old","Unclassified"],
                                ["L2","Example New",1,"Example B","Unclassified"],
                                ["L3","Future",1,"Example Old","Unclassified"]],
            "Name corrections":[["Example  A","Example А","Active visual aid","Exact only"]],
        }
        if conflict:
            rows["Character roles"][0][1]="p-000002"
        for name,headers in SCHEMA.items():
            s=b.create_sheet(name)
            s.append(headers)
            for row in rows.get(name,[]):
                s.append(row)
        b.save(path)

    def test_preserve_ownership_roles_names_and_legacy_review(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"fictional.xlsx"
            self.fixture(p)
            data=compile_identity(p)
            self.assertEqual(len(data["tables"]["Character roles"]),3)
            self.assertEqual(len(data["tables"]["Ownership history"]),2)
            self.assertEqual([r["classification"] for r in data["legacyReview"]],
                             ["same_observed_character","different_observed_characters","missing_native_match"])
            self.assertEqual(data["tables"]["Name corrections"][0]["Previously misread"],"Example  A")
            self.assertEqual(data["tables"]["Name corrections"][0]["Correct transcription"],"Example А")
            self.assertEqual(data["purpose"],"private_review_only")

    def test_mismatched_role_reference_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"fictional.xlsx"
            self.fixture(p,conflict=True)
            with self.assertRaisesRegex(ValueError,"role/ownership mismatch"):
                compile_identity(p)

if __name__=="__main__":
    unittest.main()
