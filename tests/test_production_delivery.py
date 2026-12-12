import gzip
import importlib.util
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

spec = importlib.util.spec_from_file_location("probe", Path(__file__).resolve().parents[1] / "scripts" / "probe-production-delivery.py")
probe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(probe)
VERSION = "a" * 40
HTML = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf-8").replace("__ASSET_VERSION__", VERSION)


class FixtureHandler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/site/":
            body = HTML.encode()
        elif path.startswith("/site/") and path.rsplit("/", 1)[-1] in probe.ASSETS:
            body = (path * 100).encode()
        else:
            self.send_error(404)
            return
        compress = self.headers.get("Accept-Encoding") == "gzip" and not path.endswith("styles.css")
        etag = '"fixture-gzip"' if compress else '"fixture-identity"'
        if self.headers.get("If-None-Match") == etag:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.end_headers()
            return
        if compress:
            body = gzip.compress(body, mtime=0)
        self.send_response(200)
        if compress:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", "public, max-age=600")
        self.end_headers()
        self.wfile.write(body)


class DeliveryTests(unittest.TestCase):
    def test_asset_contract(self):
        version, assets = probe.parse_assets(HTML, probe.SITE)
        self.assertEqual(version, VERSION)
        self.assertEqual(tuple(assets), probe.ASSETS)
        for bad in (
            HTML.replace("app.js?v=" + VERSION, "app.js?v=" + "b" * 40),
            HTML.replace("app.js?v=" + VERSION, "app.js"),
            HTML.replace("app.js?v=" + VERSION, "https://example.invalid/app.js?v=" + VERSION),
            HTML.replace("app.js?v=" + VERSION, "unknown.js?v=" + VERSION),
        ):
            with self.assertRaises(ValueError):
                probe.parse_assets(bad, probe.SITE)

    def test_local_http_probe(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            base = f"http://127.0.0.1:{server.server_port}/site/"
            result = probe.probe(base)
            self.assertEqual(result["htmlAssetVersion"], VERSION)
            self.assertEqual(tuple(result["resources"]), ("index.html", *probe.ASSETS))
            for name, item in result["resources"].items():
                self.assertEqual(item["identity"]["decodedSha256"], item["gzipRequest"]["decodedSha256"])
                self.assertEqual(item["conditional"]["status"], 304)
                self.assertEqual(item["conditional"]["bodyBytes"], 0)
                self.assertEqual(item["gzipRequest"]["actualEncoding"], "identity" if name == "styles.css" else "gzip")
            self.assertLess(result["totals"]["gzipRequest"], result["totals"]["identity"])
            self.assertIn("Conditional status", probe.summary(result))
            with self.assertRaises(Exception):
                probe.fetch(base + "missing", "identity")
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == "__main__":
    unittest.main()
