"""Fontes Bangers, Bebas Neue e Inter (Google Fonts, SIL OFL 1.1) em .woff2.

Pega pelo CSS2 do Google Fonts só o subconjunto "latin" (cobre o português:
á, ã, ç, é, ô...). Inter vem como fonte variável (peso 100 a 900 num arquivo).
Salva também o texto da licença OFL de cada família (exigido pela OFL).

Rodar: python "04 Produção/arte/scripts/baixar_fontes.py"
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import assets_comum as ac

FONTES = ac.ASSETS / "fontes"
UA_WOFF2 = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                          "(KHTML, like Gecko) Chrome/130.0 Safari/537.36"}

# nome final: (família no CSS2, pasta no github google/fonts, autor)
FAMILIAS = {
    "bangers.woff2": ("Bangers", "ofl/bangers", "Vernon Adams"),
    "bebas_neue.woff2": ("Bebas+Neue", "ofl/bebasneue", "Dharma Type (Ryoichi Tsunekawa)"),
    "inter_variavel.woff2": ("Inter:wght@100..900", "ofl/inter", "Rasmus Andersson e The Inter Project Authors"),
}


def main():
    FONTES.mkdir(parents=True, exist_ok=True)
    for nome, (familia, gh, autor) in FAMILIAS.items():
        css = ac.ler_url(f"https://fonts.googleapis.com/css2?family={familia}&display=swap",
                         UA_WOFF2).decode("utf-8")
        blocos = re.findall(r"/\*\s*([\w-]+)\s*\*/\s*@font-face\s*{(.*?)}", css, re.S)
        latin = [b for sub, b in blocos if sub == "latin"]
        if not latin:
            ac.faltou(f"fontes/{nome}", "subconjunto latin não achado no CSS", "Fontes")
            continue
        url = re.search(r"url\((https://[^)]+\.woff2)\)", latin[0]).group(1)
        dst = FONTES / nome
        dst.write_bytes(ac.ler_url(url, UA_WOFF2))

        lic = FONTES / f"OFL_{Path(nome).stem}.txt"
        lic.write_bytes(ac.ler_url(f"https://raw.githubusercontent.com/google/fonts/main/{gh}/OFL.txt"))

        link = "https://fonts.google.com/specimen/" + familia.split(":")[0]
        ac.registrar(dst, original=f"{familia.split(':')[0].replace('+', ' ')} (Google Fonts, subconjunto latin)",
                     autor=autor, licenca="SIL OFL 1.1", link=link, grupo="Fontes",
                     obs=f"Texto da licença em fontes/{lic.name}")
        ac.registrar(lic, original="Texto da SIL Open Font License", autor=autor,
                     licenca="SIL OFL 1.1", link=f"https://github.com/google/fonts/tree/main/{gh}",
                     grupo="Fontes", obs="Precisa acompanhar a fonte")
        print(f"ok {nome} ({dst.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
