"""Sons de ambiente do Capítulo 1 (CC0): vento, cidade à noite, fogo, sirene distante.

Loops de 20 a 60 s, .ogg 44,1 kHz mono, com crossfade no ponto de emenda.
Licenças conferidas na página de cada som em 02/12/2026.

Freesound: o arquivo original exige login; usamos a prévia "hq" (MP3 ~128 kbps),
que é o mesmo som, com a mesma licença CC0.

Rodar: python "04 Produção/arte/scripts/baixar_ambiente.py"
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import assets_comum as ac

AMB = ac.ASSETS / "audio" / "ambiente"

# nome: dados da origem + recorte
SONS = {
    "amb_vento_loop.ogg": {
        "url": "oga:windy_ambiance_0.ogg", "autor": "Some Weirdo",
        "original": "windy ambient noise (windy_ambiance.ogg)",
        "link": "https://opengameart.org/content/windy-ambient-noise",
        "inicio": 10, "duracao": 45, "xfade": 3, "obs": ""},
    "amb_cidade_noite_loop.ogg": {
        "url": "https://cdn.freesound.org/previews/473/473699_9961300-hq.mp3", "autor": "Joao_Janz",
        "original": "City Ambience At Night 3.wav (Freesound #473699)",
        "link": "https://freesound.org/people/Joao_Janz/sounds/473699/",
        "inicio": 0, "duracao": 38, "xfade": 2,
        "obs": "Janela de apartamento em Lisboa; prévia hq do Freesound"},
    "amb_fogo_loop.ogg": {
        "url": "oga:fire.wav", "autor": "PagDev", "original": "Fireplace Sound loop (fire.wav)",
        "link": "https://opengameart.org/content/fireplace-sound-loop",
        "inicio": 0, "duracao": 28, "xfade": 1, "obs": ""},
    "amb_sirene_distante_loop.ogg": {
        "url": "https://cdn.freesound.org/previews/385/385867_420640-hq.mp3", "autor": "chimerical",
        "original": "Police Sirens.wav (Freesound #385867)",
        "link": "https://freesound.org/people/chimerical/sounds/385867/",
        "inicio": 0, "duracao": 32, "xfade": 2, "passa_baixa": 2800,
        "obs": "Sirenes ao longe gravadas num quintal; passa-baixa 2,8 kHz para soar mais distante; "
               "prévia hq do Freesound"},
}


def origem(url: str) -> Path:
    if url.startswith("oga:"):
        return ac.oga(url[4:])
    return ac.baixar(url, ac.CACHE / "freesound" / Path(url).name, {"User-Agent": "Mozilla/5.0"})


def main():
    for nome, d in SONS.items():
        src = origem(d["url"])
        dst = ac.loop_ambiente(src, AMB / nome, d["inicio"], d["duracao"], xfade=d["xfade"],
                               passa_baixa=d.get("passa_baixa"))
        dur = ac.duracao_audio(dst)
        ac.registrar(dst, original=d["original"], autor=d["autor"], licenca="CC0", link=d["link"],
                     grupo="Ambiente", obs=(d["obs"] + "; " if d["obs"] else "") +
                     f"loop de {dur:.0f} s com crossfade de {d['xfade']} s")
        print(f"ok {nome} ({dur:.1f} s)")


if __name__ == "__main__":
    main()
