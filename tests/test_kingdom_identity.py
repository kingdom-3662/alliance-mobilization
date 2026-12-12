import json
import tempfile
import unittest
from pathlib import Path
from kingdom_identity import load_register


class IdentityTests(unittest.TestCase):
    def load(self, relationships, known=("1","2")):
        data={"schemaVersion":1,"players":[{"playerId":"p-000001","label":"A"},{"playerId":"p-000002","label":"B"}],"relationships":relationships}
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"identity.json"
            path.write_text(json.dumps(data),encoding="utf-8")
            return load_register(path,set(known))

    def rel(self,n,cid,pid="p-000001",start="2026-01-01",end="2026-07-01",role="farm"):
        return {"relationshipId":f"r-{n:06d}","playerId":pid,"characterId":cid,"observedName":"Example",
                "role":role,"from":start,"until":end,"evidence":"Test confirmation"}

    def test_simultaneous_characters_and_transfer(self):
        rows=[self.rel(1,"1",role="main"),self.rel(2,"2"),
              self.rel(3,"1","p-000002","2026-07-01","2026-12-01")]
        self.assertEqual(self.load(rows)["relationships"],rows)
        self.assertEqual(self.load(rows)["review"],[])

    def test_unknown_dates_and_ids_do_not_establish_ownership(self):
        rows=[self.rel(1,None,start=None,end=None),self.rel(2,"3",start=None,end=None)]
        result=self.load(rows)
        self.assertEqual(len(result["review"]),4)
        self.assertIsNone(result["relationships"][0]["characterId"])

    def test_conflicting_ownership_fails(self):
        with self.assertRaises(ValueError):
            self.load([self.rel(1,"1"),self.rel(2,"1","p-000002")])

    def test_conflicting_roles_fail(self):
        with self.assertRaises(ValueError):
            self.load([self.rel(1,"1",role="main"),self.rel(2,"1",role="farm")])

    def test_missing_register_is_optional(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(load_register(Path(tmp)/"missing.json",set())["players"],[])


if __name__=="__main__":
    unittest.main()
