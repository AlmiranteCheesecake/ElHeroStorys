"""Baixa e extrai pacotes do Kenney (kenney.nl, CC0) para o cache.

Uso como módulo: kenney.pacote("crosshair-pack") -> pasta extraída.
Uso direto: python kenney.py crosshair-pack ui-pack ...  (lista o conteúdo)
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import assets_comum as ac

NAV = {"User-Agent": "Mozilla/5.0"}

NOMES = {
    "crosshair-pack": "Crosshair Pack",
    "ui-pack": "UI Pack",
    "interface-sounds": "Interface Sounds",
    "impact-sounds": "Impact Sounds",
    "sci-fi-sounds": "Sci-fi Sounds",
    "digital-audio": "Digital Audio",
}


def link(slug):
    return f"https://kenney.nl/assets/{slug}"


def pacote(slug: str) -> Path:
    zip_path = ac.CACHE / "kenney" / f"kenney_{slug}.zip"
    if not zip_path.exists():
        html = ac.ler_url(link(slug), NAV).decode("utf-8", "replace")
        m = re.search(r"data-download-id='([0-9a-f]+)'", html)
        if not m:
            raise RuntimeError(f"Kenney: botão de download não achado em {slug}")
        assinado = json.loads(ac.ler_url(f"https://kenney.nl/download-link/{m.group(1)}",
                                         {**NAV, "Referer": link(slug)}))["url"]
        ac.baixar(assinado, zip_path, {**NAV, "Referer": link(slug)})
    return ac.extrair_zip(zip_path, ac.CACHE / "kenney" / slug)


if __name__ == "__main__":
    for s in sys.argv[1:]:
        p = pacote(s)
        print(f"== {s}: {p}")
        for f in sorted(p.rglob("*")):
            if f.is_file():
                print("  ", f.relative_to(p).as_posix())
