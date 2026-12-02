"""Tiros, recarga, cápsula, arma vazia, explosão, marretada e investida (CC0).

Fontes (licença conferida na página de cada item em 02/12/2026):
- The Free Firearm Sound Library (bart, OpenGameArt, CC0): tiros reais
- Gun reload sounds (SpringySpringo), Handgun Reload Sound Effect (zer0_sol),
  Gun reload, lock or click sound (pauliuw), Metal Impact Sounds (BMacZero),
  Swishes Sound Pack (artisticdude), 25 CC0 bang / firework SFX (rubberduck):
  todos CC0 no OpenGameArt
- Kenney Sci-fi Sounds (CC0): explosão grave

Descartado: "Gunshot Sounds" (Tabasco): a página diz CC0, mas o zip traz um
texto CC-BY 3.0. Licença ambígua, não usado. "Q009's weapon sounds" é CC-BY-SA.

Rodar: python "04 Produção/arte/scripts/baixar_sfx_armas.py"
"""
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import assets_comum as ac
import kenney

SFX = ac.ASSETS / "audio" / "sfx"
OGA = "https://opengameart.org/content/"

FIREARM_7Z = "Prepared%20SFX%20Library.7z"
FIREARM = {"autor": "bart (The Free Firearm Sound Library)", "link": OGA + "the-free-firearm-sound-library"}

# nome: (arquivo dentro da biblioteca, início s, duração s, fade s, obs)
TIROS = {
    "sfx_tiro_fuzil.ogg": ("AR-15/D_32P.wav", 0.65, 1.6, 0.9, "AR-15, 1 disparo com cauda de eco"),
    "sfx_tiro_fuzil_2.ogg": ("AR-15/D_24P.wav", 3.86, 1.6, 0.9, "AR-15, variação"),
    "sfx_tiro_pistola.ogg": ("1911/A_42P.wav", 0.89, 1.4, 0.8, "Colt 1911, 1 disparo com cauda"),
    "sfx_tiro_pistola_2.ogg": ("1911/A_42P.wav", 4.95, 1.4, 0.8, "Colt 1911, variação"),
    "sfx_tiro_rajada.ogg": ("AK-47/C_29P.wav", 1.01, 1.9, 0.9, "AK-47, rajada de 4 (chefe)"),
}

# nome: (arquivo OGA, slug da página, autor, original, obs, opções)
SIMPLES = {
    "sfx_recarga_fuzil.ogg": ("assaultriflereload1_0.wav", "gun-reload-sounds", "SpringySpringo",
                              "Gun reload sounds: assaultriflereload1.wav", "Gravado de airsoft", {}),
    "sfx_recarga_pistola.ogg": ("reload.wav", "handgun-reload-sound-effect", "zer0_sol",
                                "Handgun Reload Sound Effect: reload.wav",
                                "Autor pede uma mensagem se usar (não obrigatório)", {}),
    "sfx_arma_vazia.ogg": ("gun_reload_lock_or_click_sound.mp3", "gun-reload-lock-or-click-sound",
                           "pauliuw", "Gun reload, lock or click sound", "", {}),
    "sfx_capsula_1.ogg": ("clink1_0.wav", "metal-impact-sounds", "BMacZero",
                          "Metal Impact Sounds: clink1.wav",
                          "Não há cápsula caindo em CC0; usado tilintar metálico curto", {}),
    "sfx_capsula_2.ogg": ("clink2.wav", "metal-impact-sounds", "BMacZero",
                          "Metal Impact Sounds: clink2.wav", "Idem", {}),
    "sfx_capsula_3.ogg": ("clink3.wav", "metal-impact-sounds", "BMacZero",
                          "Metal Impact Sounds: clink3.wav", "Idem", {}),
    "sfx_marretada.ogg": ("thud2.wav", "metal-impact-sounds", "BMacZero",
                          "Metal Impact Sounds: thud2.wav", "Pancada metálica pesada", {}),
    "sfx_marreta_balanco.ogg": ("swishes.zip|swishes/swish-9.wav", "swishes-sound-pack", "artisticdude",
                                "Swishes Sound Pack: swish-9.wav", "Balanço da marreta", {}),
    "sfx_investida.ogg": ("swishes.zip|swishes/swish-7.wav", "swishes-sound-pack", "artisticdude",
                          "Swishes Sound Pack: swish-7.wav",
                          "Não há 'investida' pronta em CC0; swish tocado a 55% da velocidade (mais grave e longo)",
                          {"lento": 0.55}),
    "sfx_explosao_2.ogg": ("25-CC0-bang-sfx.zip|cannon_01.ogg", "25-cc0-bang-firework-sfx", "rubberduck",
                           "25 CC0 bang / firework SFX: cannon_01.ogg", "Estouro de canhão de fogos", {}),
}


def arquivo_oga(espec: str) -> Path:
    if "|" not in espec:
        return ac.oga(espec)
    zip_nome, interno = espec.split("|")
    pasta = ac.CACHE / "oga" / (Path(zip_nome).stem + "_x")
    if not (pasta / interno).exists():
        ac.extrair_com_tar(ac.oga(zip_nome), pasta)
    return pasta / interno


def lento(src: Path, dst: Path, fator: float):
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([ac.ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(src), "-af",
                    f"asetrate=44100*{fator},aresample=44100", "-ac", "1", "-ar", "44100",
                    "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", "4", str(dst)], check=True)


def main():
    pasta = ac.CACHE / "oga" / "firearm"
    lib = pasta / "Prepared SFX Library"
    precisa = {f"Prepared SFX Library/{Path(r).parent.as_posix()}" for r, *_ in TIROS.values()}
    if not all((pasta / p).exists() for p in precisa):
        ac.extrair_com_tar(ac.oga(FIREARM_7Z), pasta, *sorted(precisa))
    for nome, (rel, ini, dur, fade, obs) in TIROS.items():
        dst = ac.recortar(lib / rel, SFX / nome, ini, dur, fade_out=fade)
        ac.registrar(dst, original=f"The Free Firearm Sound Library: {rel}", autor=FIREARM["autor"],
                     licenca="CC0", link=FIREARM["link"], grupo="Armas e combate",
                     obs=obs + "; recortado e normalizado a -1 dBFS")
        print("ok", nome)

    for nome, (espec, slug, autor, original, obs, opc) in SIMPLES.items():
        src = arquivo_oga(espec)
        dst = SFX / nome
        if "lento" in opc:
            lento(src, dst, opc["lento"])
        else:
            ac.para_ogg(src, dst)
        ac.registrar(dst, original=original, autor=autor, licenca="CC0", link=OGA + slug,
                     grupo="Armas e combate", obs=obs)
        print("ok", nome)

    src = next(kenney.pacote("sci-fi-sounds").rglob("lowFrequency_explosion_000.ogg"))
    dst = ac.para_ogg(src, SFX / "sfx_explosao.ogg")
    ac.registrar(dst, original="Sci-fi Sounds: lowFrequency_explosion_000.ogg", autor="Kenney",
                 licenca="CC0", link=kenney.link("sci-fi-sounds"), grupo="Armas e combate",
                 obs="Explosão grave (barril)")
    print("ok sfx_explosao.ogg")


if __name__ == "__main__":
    main()
