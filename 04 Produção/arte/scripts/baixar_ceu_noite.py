"""Céu noturno do Capítulo 1 (Poly Haven, CC0).

Baixa o HDRI "moonless_golf" em 2K .hdr -> texturas/ceu_noite.hdr e gera
texturas/ceu_noite.jpg (equirretangular 2048x1024) para fundo.
Se "moonless_golf" não existir, usa o HDRI mais escuro da categoria "night"
que também esteja em "clear".

Rodar: python "04 Produção/arte/scripts/baixar_ceu_noite.py"
"""
import io
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from PIL import Image

import assets_comum as ac

API = "https://api.polyhaven.com"
PREFERIDO = "moonless_golf"
HDR_OUT = ac.ASSETS / "texturas" / "ceu_noite.hdr"
JPG_OUT = ac.ASSETS / "texturas" / "ceu_noite.jpg"


def api(caminho):
    return json.loads(ac.ler_url(API + caminho))


def brilho_miniatura(slug):
    dados = ac.ler_url(f"https://cdn.polyhaven.com/asset_img/thumbs/{slug}.png?width=128")
    img = Image.open(io.BytesIO(dados)).convert("L")
    return float(np.asarray(img).mean())


def escolher_slug():
    try:
        api(f"/files/{PREFERIDO}")["hdri"]["2k"]["hdr"]
        return PREFERIDO
    except Exception:
        print(f"'{PREFERIDO}' não existe; procurando o HDRI noturno mais escuro com céu limpo")
    lista = api("/assets?t=hdris&c=night")
    candidatos = [s for s, d in lista.items() if "clear" in d.get("categories", [])]
    if not candidatos:
        candidatos = list(lista)
    return min(candidatos, key=brilho_miniatura)


def ler_hdr(caminho: Path):
    """Decodifica o .hdr com o ffmpeg e devolve float32 (h, w, 3) linear."""
    sonda = subprocess.run([ac.ffmpeg_exe(), "-i", str(caminho)], capture_output=True,
                           text=True, encoding="utf-8", errors="replace").stderr
    import re
    w, h = map(int, re.search(r", (\d{3,5})x(\d{3,5})", sonda).groups())
    bruto = subprocess.run([ac.ffmpeg_exe(), "-loglevel", "error", "-i", str(caminho),
                            "-f", "rawvideo", "-pix_fmt", "gbrpf32le", "-"],
                           capture_output=True, check=True).stdout
    planos = np.frombuffer(bruto, dtype=np.float32).reshape(3, h, w)
    g, b, r = planos
    return np.stack([r, g, b], axis=-1)


def tonemap(hdr):
    lum = 0.2126 * hdr[..., 0] + 0.7152 * hdr[..., 1] + 0.0722 * hdr[..., 2]
    # metade de cima (céu) define a exposição; alvo escuro, mas legível
    ceu = lum[: lum.shape[0] // 2]
    media_log = float(np.exp(np.mean(np.log(ceu + 1e-6))))
    x = hdr * (0.10 / media_log)
    # ACES (Narkowicz)
    a, b, c, d, e = 2.51, 0.03, 2.43, 0.59, 0.14
    x = np.clip((x * (a * x + b)) / (x * (c * x + d) + e), 0, 1)
    srgb = np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)
    return (np.clip(srgb, 0, 1) * 255 + 0.5).astype(np.uint8)


def main():
    slug = escolher_slug()
    info = api(f"/info/{slug}")
    arq = api(f"/files/{slug}")["hdri"]["2k"]["hdr"]
    print(f"HDRI: {slug} ({info.get('name')}), {arq['size'] / 1e6:.1f} MB")
    bruto = ac.baixar(arq["url"], ac.CACHE / "polyhaven" / Path(arq["url"]).name)

    import hashlib
    md5 = hashlib.md5(bruto.read_bytes()).hexdigest()
    if md5 != arq["md5"]:
        raise SystemExit(f"md5 não confere: {md5} != {arq['md5']}")

    HDR_OUT.parent.mkdir(parents=True, exist_ok=True)
    HDR_OUT.write_bytes(bruto.read_bytes())

    img = Image.fromarray(tonemap(ler_hdr(HDR_OUT)))
    img = img.resize((2048, 1024), Image.LANCZOS)
    img.save(JPG_OUT, quality=88, optimize=True, progressive=True)

    autores = ", ".join(info.get("authors", {}).keys()) or "Poly Haven"
    link = f"https://polyhaven.com/a/{slug}"
    original = f"{info.get('name', slug)} ({slug}_2k.hdr)"
    ac.registrar(HDR_OUT, original=original, autor=autores, licenca="CC0",
                 link=link, grupo="Céu e texturas")
    ac.registrar(JPG_OUT, original=original, autor=autores, licenca="CC0", link=link,
                 grupo="Céu e texturas",
                 obs="Convertido do .hdr: tone mapping ACES, 2048x1024")
    print("ok:", HDR_OUT.name, JPG_OUT.name)


if __name__ == "__main__":
    main()
