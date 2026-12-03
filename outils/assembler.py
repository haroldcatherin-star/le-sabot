# Assemble chaque page du site en UN seul fichier HTML (styles et scripts copiés dedans),
# dans le dossier partage/. À relancer après chaque modification du site :
#   python outils/assembler.py
import re, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "partage"
PAGES = {"index.html": "Le-Sabot.html", "table.html": "Le-Sabot-table.html"}


def css(path: Path) -> str:
    """Lit une feuille de style en remplaçant ses @import par leur contenu."""
    text = path.read_text(encoding="utf-8")
    def inline(m):
        return css(path.parent / m.group(1))
    return re.sub(r'@import url\("([^"]+)"\);', inline, text)


def build(src: str, dst: str) -> Path:
    html = (ROOT / src).read_text(encoding="utf-8")
    html = re.sub(r'<link rel="stylesheet" href="\./([^"?]+)(?:\?[^"]*)?">',
                  lambda m: "<style>\n" + css(ROOT / m.group(1)) + "\n</style>", html)
    html = re.sub(r'<script src="\./([^"?]+)(?:\?[^"]*)?"( defer)?></script>',
                  lambda m: "<script>\n" + (ROOT / m.group(1)).read_text(encoding="utf-8").replace("</script", "<\\/script") + "\n</script>", html)
    for a, b in PAGES.items():  # les liens entre pages pointent vers les fichiers assemblés
        html = html.replace(f'href="./{a}', f'href="./{b}')
    out = OUT / dst
    out.write_text(html, encoding="utf-8", newline="\n")
    return out


OUT.mkdir(exist_ok=True)
files = [build(s, d) for s, d in PAGES.items()]
with zipfile.ZipFile(OUT / "Le-Sabot.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for f in files:
        z.write(f, f.name)
for f in files:
    print(f"{f.name}: {f.stat().st_size // 1024} Ko")
