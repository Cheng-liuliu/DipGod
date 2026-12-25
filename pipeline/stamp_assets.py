"""Add ?v=<content hash> to the script and stylesheet links of a built site: stamp_assets.py _site

GitHub Pages lets browsers keep every file for 10 minutes. Without this, a visitor who
was here just before a release gets the new page with the old scripts: raw text keys
and unstyled forms. Run on the publish copy only, so local pages stay as written.
"""
import hashlib
import re
import sys
from pathlib import Path

LINK = re.compile(r'(<(?:script|link)\b[^>]*?\s(?:src|href)=")((?:/|(?:\.\./)*)(?:assets|data)/[^"?#]+\.(?:js|css))(")')


def main(root):
    root = Path(root).resolve()
    seen = {}

    def version(path):
        if path not in seen:
            seen[path] = hashlib.sha256(path.read_bytes()).hexdigest()[:10]
        return seen[path]

    pages = links = 0
    for page in sorted(root.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        # 404.html is served at any depth, so its links start at the root
        def stamp(m):
            path = root / m[2][1:] if m[2].startswith("/") else page.parent / m[2]
            # a link to a missing file raises here and stops the release
            return f"{m[1]}{m[2]}?v={version(path.resolve())}{m[3]}"
        out, n = LINK.subn(stamp, html)
        if n:
            page.write_text(out, encoding="utf-8")
            pages += 1
            links += n
    if not (root / "app.html").read_text(encoding="utf-8").count("?v="):
        sys.exit("stamp_assets: no links found in app.html")
    print(f"stamp_assets: {links} links in {pages} pages, {len(seen)} files")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: stamp_assets.py <built site directory>")
    main(sys.argv[1])
