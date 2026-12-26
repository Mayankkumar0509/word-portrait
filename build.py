"""Build a completely offline, single-file web app. No Python packages required."""
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / "src"
html = (src / "template.html").read_text(encoding="utf-8")
for tag, filename in [
    ("/*__STYLES__*/", "styles.css"),
    ("/*__LANGUAGES__*/", "languages.js"),
    ("/*__APP__*/", "app.js"),
]:
    assert html.count(tag) == 1, f"Missing placeholder: {tag}"
    html = html.replace(tag, (src / filename).read_text(encoding="utf-8"))
(root / "index.html").write_text(html, encoding="utf-8")
print("Built index.html")
