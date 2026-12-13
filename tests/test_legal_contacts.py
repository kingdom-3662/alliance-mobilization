import importlib.util
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/render-legal-contacts.py"
spec = importlib.util.spec_from_file_location("renderer", SCRIPT)
renderer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(renderer)

class LegalContactsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.env = {**os.environ, **{"LEGAL_" + k: "Fictional & <Example>" for k in renderer.KEYS}}
        self.env["LEGAL_CONTACT_EMAIL"] = "example@example.invalid"
        self.env["LEGAL_OPERATOR_ADDRESS"] = "Example Street\nExample City"
        for name in ("legal.html", "privacy.html"):
            shutil.copyfile(ROOT / name, self.directory / name)

    def invoke(self):
        return subprocess.run([sys.executable, str(SCRIPT), str(self.directory)], env=self.env, capture_output=True, text=True)

    def approve_fixture(self):
        for path in self.directory.glob("*.html"):
            path.write_text(path.read_text(encoding="utf-8").replace('data-legal-draft="true"', ''), encoding="utf-8")

    def test_draft_rejected(self):
        path = self.directory / "legal.html"
        if 'data-legal-draft="true"' not in path.read_text(encoding="utf-8"):
            path.write_text(path.read_text(encoding="utf-8").replace("<html ", '<html data-legal-draft="true" ', 1), encoding="utf-8")
        self.assertNotEqual(self.invoke().returncode, 0)

    def test_missing_secret_fails_without_writes(self):
        self.approve_fixture()
        before = (self.directory / "legal.html").read_bytes()
        self.env["LEGAL_JOINT_NAME"] = ""
        result = self.invoke()
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(before, (self.directory / "legal.html").read_bytes())

    def test_render_all_languages_and_escape(self):
        self.approve_fixture()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, "")
        for path in self.directory.glob("*.html"):
            text = path.read_text(encoding="utf-8")
            self.assertNotIn("@@LEGAL_", text)
            self.assertEqual(text.count("example@example.invalid"), 5)
            self.assertIn("Fictional &amp; &lt;Example&gt;", text)
            self.assertIn("Example Street<br>Example City", text)

    def test_missing_token_fails_without_writes(self):
        self.approve_fixture()
        path = self.directory / "privacy.html"
        path.write_text(path.read_text(encoding="utf-8").replace("@@LEGAL_JOINT_NAME@@", "", 1), encoding="utf-8")
        before = (self.directory / "legal.html").read_bytes()
        self.assertNotEqual(self.invoke().returncode, 0)
        self.assertEqual(before, (self.directory / "legal.html").read_bytes())

if __name__ == "__main__":
    unittest.main()
