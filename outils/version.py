# Ajoute un numéro de version aux styles et scripts des pages (?v=...), pour que les navigateurs
# et Cloudflare ne mélangent jamais une page neuve avec d'anciens fichiers. À lancer avant chaque mise en ligne :
#   python outils/version.py
import re, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
v = time.strftime("%Y%m%d%H%M")
for page in ("index.html", "table.html"):
    p = ROOT / page
    html = p.read_text(encoding="utf-8")
    html = re.sub(r'((?:href|src)="\./(?:css|js)/[^"?]+)(\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={v}"', html)
    p.write_text(html, encoding="utf-8", newline="\n")
print("version", v)
