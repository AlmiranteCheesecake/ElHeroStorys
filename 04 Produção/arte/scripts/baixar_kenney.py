"""Mira, UI e sons de interface/impacto/jetpack/escudo do Kenney (CC0).

- ui/mira/: 3 miras finas + marcador de acerto, PNG branco (o jogo pinta a cor)
- ui/botoes/: botão, painel e slider em cinza neutro (o jogo recolore)
- audio/sfx/: .ogg 44,1 kHz mono, nomes em português

Rodar: python "04 Produção/arte/scripts/baixar_kenney.py"
"""
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from PIL import Image

import assets_comum as ac
import kenney

MIRA = ac.ASSETS / "ui" / "mira"
BOTOES = ac.ASSETS / "ui" / "botoes"
SFX = ac.ASSETS / "audio" / "sfx"

# (pacote, caminho no zip) -> arquivo final
MIRAS = {
    "mira_cruz.png": "PNG/Light (2×)/crosshair-020.png",
    "mira_cruz_ponto.png": "PNG/Light (2×)/crosshair-022.png",
    "mira_circulo.png": "PNG/Light (2×)/crosshair-087.png",
    "marcador_acerto.png": "PNG/Light (2×)/crosshair-148.png",
}

UI = {
    "botao.png": "PNG/Grey/Double/button_rectangle_depth_flat.png",
    "botao_apertado.png": "PNG/Grey/Double/button_rectangle_flat.png",
    "painel.png": "PNG/Grey/Double/button_square_flat.png",
    "slider_trilho.png": "PNG/Grey/Double/slide_horizontal_grey.png",
    "slider_pegador.png": "PNG/Grey/Double/slide_hangle.png",
}

# nome final: (pacote, arquivo, opções de conversão, observação)
SONS = {
    # Interface Sounds
    "sfx_ui_hover.ogg": ("interface-sounds", "select_001.ogg", {}, ""),
    "sfx_ui_clique.ogg": ("interface-sounds", "click_002.ogg", {}, ""),
    "sfx_ui_voltar.ogg": ("interface-sounds", "back_001.ogg", {}, ""),
    "sfx_ui_virar_quadro.ogg": ("rpg-audio", "bookFlip2.ogg", {},
                                "Interface Sounds não tem virar página; usado o RPG Audio (mesmo autor, CC0)"),
    # Impact Sounds
    **{f"sfx_passo_concreto_{i + 1}.ogg": ("impact-sounds", f"footstep_concrete_00{i}.ogg", {}, "")
       for i in range(5)},
    **{f"sfx_passo_metal_{i + 1}.ogg": ("impact-sounds", f"impactPlate_light_00{i}.ogg", {},
                                        "Pacote não tem passo em metal; usado impacto leve em chapa")
       for i in range(5)},
    "sfx_pulo.ogg": ("impact-sounds", "impactGeneric_light_000.ogg", {}, ""),
    "sfx_aterrissagem.ogg": ("impact-sounds", "impactSoft_heavy_000.ogg", {}, ""),
    "sfx_acerto.ogg": ("impact-sounds", "impactPunch_medium_000.ogg", {}, ""),
    "sfx_dano.ogg": ("impact-sounds", "impactPunch_heavy_000.ogg", {}, ""),
    # Sci-fi Sounds e Digital Audio
    "sfx_jetpack_ligar.ogg": ("sci-fi-sounds", "thrusterFire_001.ogg",
                              {"duracao": 0.9, "fade_out": 0.35}, "Primeiros 0,9 s, com fade"),
    "sfx_jetpack_loop.ogg": ("sci-fi-sounds", "thrusterFire_000.ogg", {"loop": 0.5},
                             "Loop sem emenda (crossfade de 0,5 s entre fim e começo)"),
    "sfx_jetpack_desligar.ogg": ("digital-audio", "lowDown.ogg", {}, ""),
    "sfx_escudo_ativar.ogg": ("sci-fi-sounds", "forceField_000.ogg", {}, ""),
    "sfx_escudo_bloquear.ogg": ("sci-fi-sounds", "impactMetal_000.ogg", {}, ""),
    "sfx_escudo_acabar.ogg": ("digital-audio", "phaserDown3.ogg", {}, ""),
}


def achar(pasta: Path, nome: str) -> Path:
    alvo = pasta / nome
    if alvo.exists():
        return alvo
    achados = [p for p in pasta.rglob(Path(nome).name)]
    if not achados:
        raise FileNotFoundError(f"{nome} em {pasta}")
    return achados[0]


def branco(src: Path, dst: Path):
    """RGB vira branco puro; alfa mantido."""
    im = Image.open(src).convert("RGBA")
    a = im.getchannel("A")
    out = Image.new("RGBA", im.size, (255, 255, 255, 0))
    out.putalpha(a)
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst, optimize=True)


def cinza_neutro(src: Path, dst: Path):
    """Tira o tom azulado do cinza do Kenney (luminância mantida, alfa mantido)."""
    im = Image.open(src).convert("RGBA")
    l = im.convert("L")
    out = Image.merge("RGBA", (l, l, l, im.getchannel("A")))
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst, optimize=True)


def loop_sem_emenda(src: Path, dst: Path, xfade: float):
    dur = ac.duracao_audio(src)
    filtro = (f"[0:a]atrim={xfade}:{dur},asetpts=PTS-STARTPTS[a];"
              f"[0:a]atrim=0:{xfade},asetpts=PTS-STARTPTS[b];"
              f"[a][b]acrossfade=d={xfade}:c1=tri:c2=tri[o]")
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([ac.ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(src),
                    "-filter_complex", filtro, "-map", "[o]", "-map_metadata", "-1",
                    "-ac", "1", "-ar", "44100", "-c:a", "libvorbis", "-q:a", "4", str(dst)],
                   check=True)


def reg(arq, slug, original, obs=""):
    ac.registrar(arq, original=f"{kenney.NOMES.get(slug, slug)}: {original}", autor="Kenney",
                 licenca="CC0", link=kenney.link(slug), grupo=GRUPO[slug], obs=obs)


GRUPO = {"crosshair-pack": "Interface", "ui-pack": "Interface",
         "interface-sounds": "Sons de interface", "rpg-audio": "Sons de interface",
         "impact-sounds": "Sons do jogador", "sci-fi-sounds": "Jetpack e escudo",
         "digital-audio": "Jetpack e escudo"}
kenney.NOMES["rpg-audio"] = "RPG Audio"


def main():
    p = kenney.pacote("crosshair-pack")
    for nome, rel in MIRAS.items():
        branco(p / rel, MIRA / nome)
        reg(MIRA / nome, "crosshair-pack", Path(rel).name, "128x128, branco puro com alfa")
        print("ok", "ui/mira/" + nome)

    p = kenney.pacote("ui-pack")
    for nome, rel in UI.items():
        cinza_neutro(p / rel, BOTOES / nome)
        reg(BOTOES / nome, "ui-pack", Path(rel).name, "Versão Double (2x), dessaturado para cinza neutro")
        print("ok", "ui/botoes/" + nome)

    for nome, (slug, arq, opc, obs) in SONS.items():
        src = achar(kenney.pacote(slug), arq)
        dst = SFX / nome
        if "loop" in opc:
            loop_sem_emenda(src, dst, opc["loop"])
        else:
            ac.para_ogg(src, dst, **opc)
        reg(dst, slug, arq, obs)
        print("ok", "audio/sfx/" + nome)


if __name__ == "__main__":
    main()
