"""Gera jogo/public/assets/LICENCAS.md a partir de licencas_assets.json e
mostra no terminal o que foi baixado, o que não foi achado e o tamanho total.

Rodar depois dos baixar_*.py:
    python "04 Produção/arte/scripts/gerar_licencas.py"
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import assets_comum as ac

ORDEM = ["Céu e texturas", "Interface", "Fontes", "Sons de interface", "Sons do jogador",
         "Jetpack e escudo", "Armas e combate", "Ambiente"]

# Coisas pedidas que não têm equivalente exato em CC0 (usado um substituto)
SUBSTITUTOS_CHAVE = ("Não há", "não tem", "Pacote não tem")

NAO_USADOS = [
    ("Gunshot Sounds (Tabasco, OpenGameArt)", "Página diz CC0, mas o zip traz texto CC-BY 3.0. Ambíguo, descartado."),
    ("Q009's weapon sounds (Calinou, OpenGameArt)", "CC-BY-SA 3.0, não é CC0."),
    ("Sonniss GDC Bundle", "Não foi preciso: tiros reais CC0 achados na Free Firearm Sound Library."),
]


def tamanho(n):
    return f"{n / 1024:.0f} KB" if n < 1024 * 1024 else f"{n / 1024 / 1024:.2f} MB"


def main():
    dados = json.loads(ac.REGISTRO.read_text(encoding="utf-8"))
    faltas = json.loads(ac.FALTAS.read_text(encoding="utf-8")) if ac.FALTAS.exists() else []
    grupos = sorted({d["grupo"] for d in dados}, key=lambda g: ORDEM.index(g) if g in ORDEM else 99)

    md = ["# Licenças dos assets grátis do Capítulo 1", "",
          "Baixados e convertidos pelos scripts de `04 Produção/arte/scripts/` "
          "(`baixar_ceu_noite.py`, `baixar_kenney.py`, `baixar_sfx_armas.py`, `baixar_ambiente.py`, "
          "`baixar_fontes.py`). Este arquivo é gerado por `gerar_licencas.py` a partir de "
          "`licencas_assets.json`: edite o JSON ou os scripts, não este arquivo.", "",
          "Só **CC0** (domínio público, crédito opcional) e **SIL OFL 1.1** (fontes: o texto da "
          "licença precisa ir junto, já está em `fontes/OFL_*.txt`). Nada pago.", "",
          "Os modelos 3D têm registro próprio em [`modelos/LICENCAS.md`](modelos/LICENCAS.md) "
          "(alguns são CC-BY e exigem crédito).", "",
          "Áudio: todo convertido para `.ogg` Vorbis, 44,1 kHz, mono.", ""]
    for g in grupos:
        md += [f"## {g}", "", "| Arquivo | Original | Autor | Licença | Link | Observação |",
               "|---|---|---|---|---|---|"]
        for d in [d for d in dados if d["grupo"] == g]:
            md.append(f"| `{d['arquivo']}` | {d['original']} | {d['autor']} | {d['licenca']} | "
                      f"{d['link']} | {d['obs']} |")
        md.append("")
    md += ["## Fontes consultadas e não usadas", ""]
    md += [f"- **{n}**: {m}" for n, m in NAO_USADOS]
    md += ["", f"Atualizado em {ac.HOJE}.", ""]
    (ac.ASSETS / "LICENCAS.md").write_text("\n".join(md), encoding="utf-8")

    # --- relatório no terminal
    total = 0
    print("\n=== BAIXADO ===")
    for g in grupos:
        itens = [d for d in dados if d["grupo"] == g]
        soma = sum((ac.ASSETS / d["arquivo"]).stat().st_size for d in itens)
        total += soma
        print(f"\n{g} ({len(itens)} arquivos, {tamanho(soma)})")
        for d in itens:
            p = ac.ASSETS / d["arquivo"]
            print(f"  {d['arquivo']:<45} {tamanho(p.stat().st_size):>9}  {d['licenca']:<11} {d['autor']}")

    print("\n=== NÃO ACHADO (exato) ===")
    subs = [d for d in dados if any(k in d["obs"] for k in SUBSTITUTOS_CHAVE)]
    for d in subs:
        print(f"  {d['arquivo']}: {d['obs']}")
    for f in faltas:
        print(f"  {f['arquivo']}: {f['motivo']}")
    if not subs and not faltas:
        print("  nada")

    print("\n=== DESCARTADO ===")
    for n, m in NAO_USADOS:
        print(f"  {n}: {m}")

    print(f"\nTOTAL: {len(dados)} arquivos, {tamanho(total)}")
    print(f"Registro: {ac.ASSETS / 'LICENCAS.md'}")


if __name__ == "__main__":
    main()
