"""Stage legal pages only when both documents are approved; hide draft footer."""
from pathlib import Path
import re
import sys

FOOTER = re.compile(r'<div class="site-footer-legal">.*?</div>', re.S)
DRAFT = 'data-legal-draft="true"'

def stage(source, site, version):
    pages = {name: (source / name).read_text(encoding="utf-8")
             for name in ("legal.html", "privacy.html")}
    if any(DRAFT in text for text in pages.values()):
        index = site / "index.html"
        content, count = FOOTER.subn("", index.read_text(encoding="utf-8"))
        if count != 1:
            raise SystemExit("Expected exactly one legal footer block.")
        index.write_text(content, encoding="utf-8")
        for name in pages:
            (site / name).unlink(missing_ok=True)
        return
    for name, text in pages.items():
        (site / name).write_text(text.replace("__ASSET_VERSION__", version), encoding="utf-8")

if __name__ == "__main__":
    stage(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
