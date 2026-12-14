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

    def check_configuration(self):
        return subprocess.run([sys.executable, str(SCRIPT), "--check"], env=self.env, capture_output=True, text=True)

    def test_configuration_check_never_renders_or_logs_values(self):
        before = {p.name: p.read_bytes() for p in self.directory.glob("*.html")}
        result = self.check_configuration()
        self.assertEqual(result.returncode, 0)
        self.assertIn("PASS", result.stdout)
        self.assertEqual(result.stderr, "")
        for key in renderer.KEYS:
            self.assertNotIn(self.env["LEGAL_" + key], result.stdout + result.stderr)
        self.assertEqual(before, {p.name: p.read_bytes() for p in self.directory.glob("*.html")})

    def test_configuration_check_missing_values(self):
        for key in renderer.KEYS:
            with self.subTest(key=key):
                original = self.env["LEGAL_" + key]
                self.env["LEGAL_" + key] = "   "
                result = self.check_configuration()
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("incomplete", result.stderr)
                self.env["LEGAL_" + key] = original

    def test_configuration_check_invalid_email(self):
        self.env["LEGAL_CONTACT_EMAIL"] = "invalid confidential email"
        result = self.check_configuration()
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("invalid confidential email", result.stdout + result.stderr)

    def test_draft_rejected(self):
        path = self.directory / "legal.html"
        if 'data-legal-draft="true"' not in path.read_text(encoding="utf-8"):
            path.write_text(path.read_text(encoding="utf-8").replace("<html ", '<html data-legal-draft="true" ', 1), encoding="utf-8")
        self.assertNotEqual(self.invoke().returncode, 0)

    def test_all_five_languages_keep_contacts_and_draft_scope(self):
        for name in ("legal.html", "privacy.html"):
            content = (ROOT / name).read_text(encoding="utf-8")
            for language in ("en", "de", "es", "fr", "pl"):
                self.assertEqual(content.count(f'data-legal-language="{language}"'), 1)
            for key in ("OPERATOR_NAME", "OPERATOR_ADDRESS", "CONTACT_EMAIL"):
                self.assertEqual(content.count("@@LEGAL_" + key + "@@"), 5)
            if name == "privacy.html":
                for language in ("en", "de", "es", "fr", "pl"):
                    self.assertEqual(content.count(f'data-hybrid-privacy-scope="{language}"'), 1)
                for key in ("JOINT_NAME", "JOINT_ADDRESS"):
                    self.assertEqual(content.count("@@LEGAL_" + key + "@@"), 5)
        # Publication may only be explicitly enabled by removing both markers;
        # this structural check also protects later approved page revisions.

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

class LegalStagingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.source = Path(self.temp.name) / "source"
        self.site = Path(self.temp.name) / "site"
        self.source.mkdir()
        self.site.mkdir()
        for name in ("legal.html", "privacy.html"):
            shutil.copyfile(ROOT / name, self.source / name)
        shutil.copyfile(ROOT / "index.html", self.site / "index.html")

    def invoke(self):
        subprocess.run([sys.executable, str(ROOT / "scripts/stage-legal-pages.py"), str(self.source), str(self.site), "test-version"], check=True)

    def test_draft_keeps_website_available_without_legal_links(self):
        path = self.source / "legal.html"
        text = path.read_text(encoding="utf-8")
        if 'data-legal-draft="true"' not in text:
            path.write_text(text.replace("<html ", '<html data-legal-draft="true" ', 1), encoding="utf-8")
        self.invoke()
        self.assertFalse((self.site / "legal.html").exists())
        self.assertFalse((self.site / "privacy.html").exists())
        self.assertNotIn('class="site-footer-legal"', (self.site / "index.html").read_text(encoding="utf-8"))
        self.assertIn('class="site-footer"', (self.site / "index.html").read_text(encoding="utf-8"))

    def test_one_remaining_draft_blocks_both_pages(self):
        for draft in ("legal.html", "privacy.html"):
            with self.subTest(draft=draft):
                for path in self.source.glob("*.html"):
                    content = path.read_text(encoding="utf-8").replace('data-legal-draft="true"', '')
                    if path.name == draft:
                        content = content.replace("<html ", '<html data-legal-draft="true" ', 1)
                    path.write_text(content, encoding="utf-8")
                shutil.copyfile(ROOT / "index.html", self.site / "index.html")
                self.invoke()
                self.assertFalse((self.site / "legal.html").exists())
                self.assertFalse((self.site / "privacy.html").exists())
                self.assertNotIn('class="site-footer-legal"', (self.site / "index.html").read_text(encoding="utf-8"))

    def test_approved_pages_are_staged_with_links_and_version(self):
        for path in self.source.glob("*.html"):
            path.write_text(path.read_text(encoding="utf-8").replace('data-legal-draft="true"', ''), encoding="utf-8")
        self.invoke()
        for name in ("legal.html", "privacy.html"):
            text = (self.site / name).read_text(encoding="utf-8")
            self.assertNotIn("__ASSET_VERSION__", text)
            self.assertIn("@@LEGAL_OPERATOR_NAME@@", text)
        self.assertIn('class="site-footer-legal"', (self.site / "index.html").read_text(encoding="utf-8"))

if __name__ == "__main__":
    unittest.main()
