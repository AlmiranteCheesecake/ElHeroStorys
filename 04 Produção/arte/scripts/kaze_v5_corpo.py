"""Kaze v5: textura do corpo projetada da folha, mãos novas, cabelo chapado e faixa da testa.

Uso (Blender em modo background, a partir da raiz do repositório):

    blender -b --python "04 Produção/arte/scripts/kaze_v5_corpo.py" -- \
        "04 Produção/arte/modelos-fonte/kaze/kaze_v4_leve.glb" \
        "04 Produção/arte/conceito/kaze/kaze_folha.png" [--saida-dir PASTA] [--rapido]

Entrada: kaze_v4_leve.glb (37 mil triângulos, 1,75 m, textura 4096, rosto já pronto) e a
folha de personagem kaze_folha.png (1536x1024). Reaproveita kaze_v4_rosto.py (texels,
amostragem), kaze_v3.py (renders, laços de borda, exportação) e preparar_mixamo.py.

O rosto NÃO é tocado: só mudam texels das faces do corpo (abaixo do cachecol) e do
material "cabelo", e no cabelo a faixa dos olhos fica protegida.

Passos:
 1. Rótulos das faces do corpo pela textura v4: jaqueta (branco e espirais), roupa preta
    (camiseta e calça), dourado (cordões), tênis. As espirais verdes e a faixa verde da
    calça entram pelo vizinho (busca em largura a partir das faces brancas e pretas).
 2. Jaqueta: projeção das 4 vistas do corpo da folha (frente, costas e os dois lados) por
    câmeras ortográficas alinhadas pelos marcos (sola, barra da jaqueta, ombro). Peso de
    cada câmera pelo ângulo da normal (cos^3), com emenda suave. Na folha, o que não é
    jaqueta (cachecol, camiseta, cordões, luva) é tapado espelhando a jaqueta vizinha.
    Mangas: projetadas à parte. A folha está em pose T e o modelo com os braços para baixo,
    então cada manga é desenrolada em volta do eixo do braço (distância do ombro e ângulo):
    a metade da frente vem da vista de frente e a de trás da vista de costas. A manga do
    modelo é bem mais longa que a da folha: o trecho de cima usa a própria manga sem
    esticar, o de baixo usa a outra manga (espelhada) e o fim usa o punho da folha.
 3. Roupa preta: preto da folha com o sombreado antigo atenuado. Faixa lateral da calça
    verde-água com borda nítida, na posição da vista de lado da folha. Zíper dourado na
    borda da abertura da jaqueta.
 4. Tênis: verde puxado para o verde-água da paleta; bege vira branco. Cordões dourados.
 5. Mãos: malha antiga apagada abaixo do punho da manga, buraco fechado e mão nova estilo
    luva (dedos juntos com sulcos, polegar), pulseira dourada, luva preta sem dedos e pele
    nos dedos. Material extra "kaze_v5_extra" com textura pequena de cores chapadas.
 6. Cabelo: cor chapada da paleta com sombreado de anime em 2 tons (luz fixa de cima/frente).
 7. Faixa da testa: anel novo azul-marinho por cima do cabelo, nó atrás e duas pontas.
 8. Exporta kaze_v5_mixamo.fbx (Embed Textures, Path Mode Copy), kaze_v5_leve.glb e os
    renders kaze_v5_preview.png, kaze_v5_maos.png e kaze_v5_comparacao.png.

Coordenadas da folha em pixels (x para a direita, y para baixo). Modelo olhando para -Y,
pés em Z=0. Cores lidas/escritas cruas (sRGB de 8 bits), como estão nas imagens.
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preparar_mixamo as pm  # noqa: E402
import kaze_v3 as v3  # noqa: E402
import kaze_v4_rosto as v4  # noqa: E402

NOME = "kaze_v5"
TAM_EXTRA = 64

# ---------------------------------------------------------------- folha (linha de cima)
S = 1.75 / 627            # m por pixel da folha (sola y=645 até o topo do cabelo y=18)
Y_SOLA = 645
Y_OMBRO = 150             # topo do ombro da jaqueta
Y_BAINHA = 272            # barra de baixo da jaqueta
# centro do corpo em x em cada vista e direção do modelo para a câmera
VISTAS = {
    "frente": dict(cx=276, dir=(0.0, -1.0, 0.0)),
    "costas": dict(cx=1017, dir=(0.0, 1.0, 0.0)),
    "ladoA": dict(cx=657, dir=(1.0, 0.0, 0.0)),    # perfil olhando para a esquerda (câmera +X)
    "ladoB": dict(cx=1386, dir=(-1.0, 0.0, 0.0)),  # perfil olhando para a direita (câmera -X)
}
# recortes das vistas (x0, y0, x1, y1) para a comparação
RECORTES = {"frente": (0, 0, 560, 660), "ladoA": (520, 0, 860, 660),
            "costas": (760, 0, 1275, 660), "ladoB": (1200, 0, 1536, 660)}
# regiões onde a camada da jaqueta é completada por espelho (tronco e mangas)
CAIXAS_JAQUETA = [(195, 128, 362, 290), (95, 132, 470, 225),          # frente
                  (920, 128, 1112, 290), (840, 132, 1195, 225),       # costas
                  (585, 128, 735, 290), (1325, 128, 1450, 290)]       # lados
# mangas: (vista, lado do braço no mundo) -> (x da costura no ombro, x do fim do punho)
BRACOS = {("frente", -1): (222, 115), ("frente", 1): (333, 444),
          ("costas", 1): (945, 860), ("costas", -1): (1083, 1172)}
Y_BRACO = (132, 222)
PUNHO_M = 0.035           # punho branco da manga (m)
PALETA_Y = dict(verde=740, verde_escuro=785, marinho=820, preto=850, branco=895, dourado=938)

# ---------------------------------------------------------------- modelo
X_CENTRO = 0.0345         # centro do tronco/cabeça em x (a malha não está em x=0)
Z_TENIS = 0.205           # topo do tênis
Z_PUNHO_CALCA = 0.285     # topo do punho da calça
Z_TOPO_CORPO = 1.36       # acima disso é cachecol/cabeça (não mexe)
Z_FAIXA = 1.4766          # borda de baixo da faixa da testa (medida no v4)
Z_OLHOS = 1.4625

P = dict(
    peso_pot=3.0,          # cos^p no peso de cada câmera
    kx_frac=0.5,           # 0 = padrão sem aumento na horizontal, 1 = mesmo fator da vertical
    preto_sombra=0.30,     # quanto do sombreado antigo fica na roupa preta
    faixa_larg=0.050,      # largura da faixa da calça (m)
    faixa_frac=0.40,       # centro da faixa entre a frente (0) e as costas (1) da perna
    faixa_larg_punho=0.018,
    ziper_larg=0.007,
    cabelo_limiar=0.18,    # n·luz acima disso = tom claro
    faixa_altura=0.030,
    faixa_folga=0.004,
    faixa_max=0.020,       # a faixa fica no máximo isso fora da cabeça (mechas furam)
)


def ler_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(prog="kaze_v5_corpo.py")
    p.add_argument("entrada", help="kaze_v4_leve.glb")
    p.add_argument("folha", help="kaze_folha.png")
    p.add_argument("--saida-dir", default=None)
    p.add_argument("--rapido", action="store_true",
                   help="só gera os renders de conferência, sem exportar")
    return p.parse_args(argv)


# ---------------------------------------------------------------- utilidades

def amostra(arr, x, y):
    """Bilinear num array y-para-baixo (alt, larg, C)."""
    alt, larg = arr.shape[:2]
    x = np.clip(x, 0, larg - 1.001)
    y = np.clip(y, 0, alt - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[:, None], (y - y0)[:, None]
    a = arr[y0, x0] * (1 - fx) + arr[y0, x0 + 1] * fx
    b = arr[y0 + 1, x0] * (1 - fx) + arr[y0 + 1, x0 + 1] * fx
    return a * (1 - fy) + b * fy


def caixa_media(m, r):
    """Média num quadrado (2r+1) por imagem integral."""
    alt, larg = m.shape
    ii = np.zeros((alt + 1, larg + 1))
    ii[1:, 1:] = m.astype(float).cumsum(0).cumsum(1)
    ys, xs = np.arange(alt), np.arange(larg)
    y0, y1 = np.clip(ys - r, 0, alt), np.clip(ys + r + 1, 0, alt)
    x0, x1 = np.clip(xs - r, 0, larg), np.clip(xs + r + 1, 0, larg)
    s = ii[y1][:, x1] - ii[y0][:, x1] - ii[y1][:, x0] + ii[y0][:, x0]
    area = (y1 - y0)[:, None] * (x1 - x0)[None, :]
    return s / area


def suave(t, a, b):
    t = np.clip((t - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cores_faces(me, px):
    return np.clip(v4.cores_faces_cru(me, px), 0, 1)


# ---------------------------------------------------------------- folha

class Folha:
    def __init__(self, img):
        self.px = v4.pixels(img)[::-1, :, :3].copy()   # y para baixo
        self.cores = {k: self.px[y - 6:y + 7, 1472:1489].reshape(-1, 3).mean(0)
                      for k, y in PALETA_Y.items()}
        print("[paleta] " + ", ".join(f"{k} {v4.hexa(c)}" for k, c in self.cores.items()))
        self.mascara = self.mascara_jaqueta()
        self.jaqueta = self.camada_jaqueta()
        self.mangas = {k: self.tabela_manga(*k) for k in BRACOS}
        h, s, v = pm.hsv(self.px)
        reg = np.zeros(h.shape, bool)
        reg[380:520, 190:225] = True
        faixa = reg & (np.abs(h - 163) < 15) & (s > 0.6) & (v > 0.55)
        self.cor_faixa = np.median(self.px[faixa], axis=0)
        reg = np.zeros(h.shape, bool)
        reg[420:500, 222:250] = True
        reg[420:500, 315:340] = True
        preto = reg & (v < 0.2) & (v > 0.03)
        self.cor_preto = np.median(self.px[preto], axis=0)
        print(f"[folha] faixa da calça {v4.hexa(self.cor_faixa)} ({int(faixa.sum())} px), "
              f"preto da calça {v4.hexa(self.cor_preto)} ({int(preto.sum())} px)")

    def mascara_jaqueta(self):
        h, s, v = pm.hsv(self.px)
        branco = (s < 0.22) & (v > 0.60)       # cinza escuro = sombra do cachecol, fora
        verde = (h > 140) & (h < 190) & (s > 0.15) & (v > 0.45)
        perto = caixa_media(branco, 7) > 0.22
        ok = branco | (verde & perto)
        # cinza perto do que não é jaqueta (sombra do cachecol e da faixa) também sai
        sombra = (s < 0.22) & (v < 0.80) & (caixa_media(~ok, 6) > 0.15)
        return ok & ~sombra

    def camada_jaqueta(self):
        """Folha só com a jaqueta: dentro das caixas, o que não é jaqueta (cachecol,
        camiseta, cordões, luvas, fundo) vira o espelho da jaqueta mais próxima."""
        img = self.px.copy()
        ok = self.mascara.copy()
        alvo = np.zeros(ok.shape, bool)
        for x0, y0, x1, y1 in CAIXAS_JAQUETA:
            alvo[y0:y1, x0:x1] = True
        antes = int((alvo & ~ok).sum())
        # 1) simetria: frente e costas pelo centro do corpo, um perfil pelo outro espelhado
        larg = ok.shape[1]
        xs = np.arange(larg)
        fonte = np.full(larg, -1)
        for x0, x1, f in ((0, 560, lambda x: 2 * 276 - x), (760, 1275, lambda x: 2 * 1017 - x),
                          (560, 760, lambda x: 1386 - (x - 657)),
                          (1290, 1470, lambda x: 657 - (x - 1386))):
            fonte[x0:x1] = f(xs[x0:x1])
        fonte = np.clip(fonte, -1, larg - 1)
        ys, xs_ = np.nonzero(alvo & ~ok)
        fx = fonte[xs_]
        boa = fx >= 0
        boa[boa] &= ok[ys[boa], fx[boa]]
        img[ys[boa], xs_[boa]] = img[ys[boa], fx[boa]]
        ok[ys[boa], xs_[boa]] = True
        print(f"[folha] jaqueta: {int(boa.sum())} px tapados por simetria")
        # 2) espelho local nas bordas para o resto
        for _ in range(8):
            mudou = 0
            for eixo in (1, 0):
                mudou += self.espelhar(img, ok, alvo, eixo)
            if not mudou:
                break
        resto = alvo & ~ok
        img[resto] = np.median(self.px[self.mascara], axis=0)
        print(f"[folha] jaqueta: {antes} px tapados por espelho, {int(resto.sum())} com cor média")
        return img

    @staticmethod
    def espelhar(img, ok, alvo, eixo):
        """Um passe: cada pixel alvo inválido recebe o espelho do lado válido mais próximo
        ao longo do eixo (1 = linha, 0 = coluna), se a fonte for válida."""
        if eixo == 0:
            return Folha.espelhar(img.transpose(1, 0, 2), ok.T, alvo.T, 1)
        mudou = 0
        novo = np.zeros_like(ok)
        larg = ok.shape[1]
        for r in np.nonzero((alvo & ~ok).any(axis=1))[0]:
            val = np.nonzero(ok[r])[0]
            if len(val) == 0:
                continue
            xs = np.nonzero(alvo[r] & ~ok[r])[0]
            i = np.searchsorted(val, xs)
            esq = val[np.clip(i - 1, 0, len(val) - 1)]
            dir_ = val[np.clip(i, 0, len(val) - 1)]
            de = np.where(i > 0, xs - esq, 10 ** 6)
            dd = np.where(i < len(val), dir_ - xs, 10 ** 6)
            fonte_e = 2 * esq - xs + 1
            fonte_d = 2 * dir_ - xs - 1
            feito = np.zeros(len(xs), bool)
            for usar_esq in (de <= dd, de > dd):
                f = np.where(usar_esq, fonte_e, fonte_d)
                boa = (f >= 0) & (f < larg) & ~feito
                boa &= ok[r, np.clip(f, 0, larg - 1)]
                img[r, xs[boa]] = img[r, f[boa]]
                novo[r, xs[boa]] = True
                feito |= boa
            mudou += int(feito.sum())
        ok |= novo
        return mudou

    def tabela_manga(self, vista, lado):
        """Centro e meia-altura da manga na folha, por pixel de distância da costura."""
        xs, xc = BRACOS[(vista, lado)]
        passo = 1 if xc > xs else -1
        n = abs(xc - xs) + 1
        cy, hw = np.full(n, np.nan), np.full(n, np.nan)
        y0, y1 = Y_BRACO
        for d in range(n):
            ys = np.nonzero(self.mascara[y0:y1, xs + passo * d])[0]
            if len(ys) > 5:
                cy[d] = y0 + (ys.min() + ys.max()) / 2
                hw[d] = (ys.max() - ys.min()) / 2
        # perto do ombro a coluna pega o tronco: usa o valor 15 px adiante
        cy[:15], hw[:15] = cy[15], hw[15]
        ok = ~np.isnan(cy)
        idx = np.arange(n)
        cy = np.interp(idx, idx[ok], cy[ok])
        hw = np.interp(idx, idx[ok], hw[ok])
        k = np.ones(9) / 9
        cy = np.convolve(np.pad(cy, 4, mode="edge"), k, "valid")
        hw = np.convolve(np.pad(hw, 4, mode="edge"), k, "valid")
        print(f"[folha] manga {vista} {'+' if lado > 0 else '-'}X: {n} px ({n * S * 100:.1f} cm), "
              f"centro y {cy[0]:.0f}->{cy[-1]:.0f}, meia-altura {hw[0]:.0f}->{hw[-1]:.0f}")
        return dict(xs=xs, passo=passo, cy=cy, hw=hw, n=n)

    def ponto_manga(self, vista, lado, d_px, lateral):
        t = self.mangas[(vista, lado)]
        d = np.clip(d_px, 0, t["n"] - 1)
        cy = np.interp(d, np.arange(t["n"]), t["cy"])
        hw = np.interp(d, np.arange(t["n"]), t["hw"])
        return t["xs"] + t["passo"] * d, cy - lateral * hw * 0.9


# ---------------------------------------------------------------- 1. rótulos e medidas

def adjacencia(me):
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    viz = [[g.index for e in f.edges for g in e.link_faces if g.index != f.index]
           for f in bm.faces]
    bm.free()
    return viz


def rotular(me, px):
    """Rótulo por face: 'J' jaqueta, 'D' roupa preta, 'G' dourado, 'T' tênis, '' o resto
    (cabeça, cachecol, capuz, pele)."""
    c, _ = v3.centros_normais(me)
    h, s, v = pm.hsv(cores_faces(me, px))
    mi = np.zeros(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", mi)
    z = c[:, 2]
    verde = (h > 120) & (h < 200) & (s > 0.35) & (v >= 0.12)
    pele = (h < 35) & (s > 0.15) & (s < 0.65) & (v > 0.3)
    dourado = (h > 30) & (h < 60) & (s > 0.5) & (v > 0.4)
    capuz = verde & (v < 0.42) & (z > 1.0)
    cachecol = verde & (z > 1.25) & (s > 0.6)
    corpo = (mi == 0) & (z > Z_TENIS) & (z < Z_TOPO_CORPO) & ~capuz & ~cachecol & ~dourado
    rot = np.array([""] * len(c), dtype=object)
    rot[(mi == 0) & (z <= Z_TENIS)] = "T"
    rot[(mi == 0) & dourado & (z < Z_TOPO_CORPO) & (z > Z_TENIS)] = "G"
    sem = corpo & ~pele
    rot[sem & (s < 0.25) & (v > 0.55)] = "J"
    rot[sem & (v < 0.30) & ~verde] = "D"
    # espirais, faixa verde e meios-tons pegam o rótulo mais próximo (busca em largura)
    viz = adjacencia(me)
    fila = list(np.nonzero((rot == "J") | (rot == "D"))[0])
    livre = sem & (rot == "")
    i = 0
    while i < len(fila):
        f = fila[i]
        i += 1
        for g in viz[f]:
            if livre[g]:
                livre[g] = False
                rot[g] = rot[f]
                fila.append(g)
    print("[rótulos] " + ", ".join(f"{k} {int((rot == k).sum())}" for k in "JDGT")
          + f", sem rótulo {int((rot == '').sum())}")
    return rot


class Medidas:
    pass


def medir(me, rot):
    c, _ = v3.centros_normais(me)
    M = Medidas()
    M.xc = X_CENTRO
    J = rot == "J"
    dx = c[:, 0] - M.xc
    frente = J & (np.abs(dx) < 0.10) & (c[:, 1] < -0.02)
    costas = J & (np.abs(dx) < 0.10) & (c[:, 1] > 0.10)
    M.z_bainha_f = float(np.percentile(c[frente, 2], 3))
    M.z_bainha_c = float(np.percentile(c[costas, 2], 3))
    ombro = J & (np.abs(dx) > 0.08) & (np.abs(dx) < 0.17)
    M.z_ombro = float(np.percentile(c[ombro, 2], 99))
    tronco = J & (c[:, 2] > 1.0) & (c[:, 2] < 1.2) & (np.abs(dx) < 0.12)
    M.yc = float((np.percentile(c[tronco, 1], 2) + np.percentile(c[tronco, 1], 98)) / 2)
    M.kv = (M.z_ombro - M.z_bainha_f) / ((Y_BAINHA - Y_OMBRO) * S)
    M.kx = 1 + (M.kv - 1) * P["kx_frac"]
    print(f"[medidas] barra da jaqueta z={M.z_bainha_f:.3f} (frente) {M.z_bainha_c:.3f} (costas), "
          f"ombro z={M.z_ombro:.3f}, centro y={M.yc:.3f}; escala vertical {M.kv:.2f}, "
          f"horizontal {M.kx:.2f}")
    # braços: eixo por PCA das faces da jaqueta afastadas do tronco
    M.braco = {}
    for lado in (-1, 1):
        m = J & (dx * lado > 0.15) & (c[:, 2] < M.z_ombro - 0.05)
        pts = c[m]
        cen = pts.mean(0)
        _, _, vt = np.linalg.svd(pts - cen)
        a = vt[0] * (-1 if vt[0][2] > 0 else 1)          # para baixo
        ts = (pts - cen) @ a
        t_ombro = (M.z_ombro - 0.03 - cen[2]) / a[2]
        p_ombro = cen + a * t_ombro
        p_punho = cen + a * np.percentile(ts, 99.5)
        L = float(np.percentile(ts, 99.5) - t_ombro)
        fora = np.array([lado, 0.0, 0.0])
        fora -= a * (fora @ a)
        fora /= np.linalg.norm(fora)
        fr = np.cross(a, fora)
        fr *= (1 if fr[1] < 0 else -1)                   # aponta para -Y
        # fim da manga: descendo pelo braço, primeira fatia em que a jaqueta deixa de ser
        # maioria (a luva antiga tem reflexos brancos, então o percentil não serve)
        s_f = (c - p_ombro) @ a
        rad = np.linalg.norm((c - p_ombro) - s_f[:, None] * a[None, :], axis=1)
        cil = (rad < 0.08) & (dx * lado > 0.10)
        L = None
        for s0 in np.arange(0.30, 0.75, 0.025):
            q = cil & (np.abs(s_f - s0) < 0.0125)
            if q.sum() > 20 and (rot[q] == "J").mean() < 0.5:
                L = float(s0 - 0.0125)
                break
        L = L if L is not None else float(np.percentile(ts, 99.5) - t_ombro)
        p_punho = p_ombro + a * L
        M.braco[lado] = dict(a=a, ombro=p_ombro, punho=p_punho, L=L, fora=fora, frente=fr)
        print(f"[medidas] braço {'+' if lado > 0 else '-'}X: eixo {np.round(a, 3)}, ombro "
              f"{np.round(p_ombro, 3)}, fim da manga {np.round(p_punho, 3)}, manga {L * 100:.1f} cm")
    return M


def no_cilindro_manga(pos, b, folga=0.005, raio=0.10):
    r = pos - b["ombro"]
    s = r @ b["a"]
    rad = np.linalg.norm(r - s[:, None] * b["a"][None, :], axis=1)
    return (rad < raio) & (s < b["L"] + folga) & (s > -0.05)


def corrigir_rotulos(me, rot, M):
    """Jaqueta abaixo da barra e fora das mangas é calça (faixa verde vizinha da manga)."""
    c, _ = v3.centros_normais(me)
    manga = no_cilindro_manga(c, M.braco[-1]) | no_cilindro_manga(c, M.braco[1])
    errado = (rot == "J") & (c[:, 2] < min(M.z_bainha_f, M.z_bainha_c) - 0.02) & ~manga
    rot[errado] = "D"
    print(f"[rótulos] {int(errado.sum())} faces de 'jaqueta' na calça viraram roupa preta")


# ---------------------------------------------------------------- 2. jaqueta

def mapa_tronco(vista, pos, M):
    cx = VISTAS[vista]["cx"]
    zb = M.z_bainha_c if vista == "costas" else M.z_bainha_f
    kv = (M.z_ombro - zb) / ((Y_BAINHA - Y_OMBRO) * S)
    y = Y_BAINHA - (pos[:, 2] - zb) / (S * kv)
    esc = S * M.kx
    if vista == "frente":
        x = cx + (pos[:, 0] - M.xc) / esc
    elif vista == "costas":
        x = cx - (pos[:, 0] - M.xc) / esc
    elif vista == "ladoA":
        x = cx + (pos[:, 1] - M.yc) / esc
    else:
        x = cx - (pos[:, 1] - M.yc) / esc
    return x, y


def param_braco(pos, b):
    r = pos - b["ombro"]
    s = r @ b["a"]
    rad = r - s[:, None] * b["a"][None, :]
    return s, np.arctan2(rad @ b["fora"], rad @ b["frente"]), np.linalg.norm(rad, axis=1)


def cor_manga(folha, M, lado, s, th):
    """Manga desenrolada: frente/costas pelo ângulo; trecho de cima na própria manga da
    folha (sem esticar), trecho de baixo na outra manga, fim no punho."""
    b = M.braco[lado]
    lateral = np.sin(th)          # +1 = lado de fora do braço = em cima na pose T
    w_f = np.clip((np.cos(th) + 0.2) / 0.4, 0, 1)
    cor = np.zeros((len(s), 3))
    for vista, w in (("frente", w_f), ("costas", 1 - w_f)):
        if not (w > 0).any():
            continue
        R_f = folha.mangas[(vista, lado)]["n"] * S - PUNHO_M   # trecho com padrão na folha
        R_m = b["L"] - PUNHO_M                                 # trecho com padrão no modelo
        falta = R_m - R_f
        esc = 1.0 if falta <= R_f else R_f / falta
        d1 = np.clip(s, 0, None)
        d2 = R_f - np.clip(R_m - s, 0, None) * esc
        d3 = R_f + (s - R_m)
        c1 = amostra(folha.jaqueta, *folha.ponto_manga(vista, lado, d1 / S, lateral))
        c2 = amostra(folha.jaqueta, *folha.ponto_manga(vista, -lado, d2 / S, lateral))
        c3 = amostra(folha.jaqueta, *folha.ponto_manga(vista, lado, d3 / S, lateral))
        m2 = suave(s, R_f - 0.012, R_f + 0.012) if falta > 0 else np.zeros_like(s)
        m3 = suave(s, R_m - 0.004, R_m + 0.004)
        c = c1 * (1 - m2[:, None]) + c2 * m2[:, None]
        c = c * (1 - m3[:, None]) + c3 * m3[:, None]
        cor += c * w[:, None]
    return cor


def pintar_jaqueta(me, px, rot, M, folha):
    alt, larg = px.shape[:2]
    faces = np.nonzero(rot == "J")[0]
    r, c, pos, nor, *_ = v4.texels(me, faces, larg, alt)
    print(f"[jaqueta] {len(faces)} faces, {len(r)} texels")
    soma = np.zeros((len(r), 3))
    peso = np.zeros(len(r))
    for vista, cfg in VISTAS.items():
        w = np.clip(nor @ np.array(cfg["dir"]), 0, None) ** P["peso_pot"]
        x, y = mapa_tronco(vista, pos, M)
        soma += amostra(folha.jaqueta, x, y) * w[:, None]
        peso += w
    tronco = soma / np.maximum(peso, 1e-6)[:, None]
    # gola: acima do ombro, branco liso
    g = suave(pos[:, 2], M.z_ombro - 0.01, M.z_ombro + 0.03)[:, None]
    tronco = tronco * (1 - g) + folha.cores["branco"] * g
    nova = tronco.copy()
    for lado in (-1, 1):
        s, th, rad = param_braco(pos, M.braco[lado])
        lado_ok = (pos[:, 0] - M.xc) * lado > 0.10
        w = lado_ok * (1 - suave(rad, 0.075, 0.095)) * suave(s, 0.0, 0.05)
        m = w > 0
        if not m.any():
            continue
        cm = cor_manga(folha, M, lado, s[m], th[m])
        nova[m] = tronco[m] * (1 - w[m, None]) + cm * w[m, None]
        print(f"[jaqueta] manga {'+' if lado > 0 else '-'}X: {int((w > 0.5).sum())} texels")
    px[r, c, :3] = np.clip(nova, 0, 1)
    return r, c, pos


# ---------------------------------------------------------------- 3. roupa preta, faixa, zíper

def pintar_preto(me, px, rot, M, folha, jaq):
    alt, larg = px.shape[:2]
    faces = np.nonzero(rot == "D")[0]
    r, c, pos, nor, *_ = v4.texels(me, faces, larg, alt)
    lum = px[r, c, :3].mean(1)
    med = np.median(lum)
    fator = np.clip(1 + P["preto_sombra"] * (lum - med) / max(med, 1e-3), 0.7, 1.5)
    nova = np.clip(folha.cor_preto[None, :] * fator[:, None], 0, 1)

    # faixa da calça: em cada perna, entre a frente e as costas da perna, no lado de fora
    cf, _ = v3.centros_normais(me)
    pernas = (rot == "D") & (cf[:, 2] > Z_TENIS) & (cf[:, 2] < 0.75)
    x_meio = float(np.median(cf[pernas, 0]))
    zbins = np.arange(Z_TENIS, M.z_bainha_f + 0.12, 0.01)
    na_faixa = np.zeros(len(r))
    for lado in (-1, 1):
        perna = (rot == "D") & ((cf[:, 0] - x_meio) * lado > 0) & (cf[:, 2] > Z_TENIS)
        fe, ce, xm = [], [], []
        for z0 in zbins:
            q = perna & (np.abs(cf[:, 2] - z0) < 0.02)
            if q.sum() < 5:
                fe.append(np.nan), ce.append(np.nan), xm.append(np.nan)
                continue
            fe.append(np.percentile(cf[q, 1], 3))
            ce.append(np.percentile(cf[q, 1], 97))
            xm.append(np.median(cf[q, 0]))
        fe, ce, xm = (np.array(a_) for a_ in (fe, ce, xm))
        ok = ~np.isnan(fe)
        k = np.ones(7) / 7
        fe, ce, xm = (np.convolve(np.pad(np.interp(zbins, zbins[ok], a_[ok]), 3, mode="edge"),
                                  k, "valid") for a_ in (fe, ce, xm))
        yc = fe + P["faixa_frac"] * (ce - fe)
        # linha reta (como na folha): ajuste linear do centro em função da altura
        k_ = (zbins > Z_PUNHO_CALCA) & (zbins < M.z_bainha_f)
        a1, a0 = np.polyfit(zbins[k_], yc[k_], 1)
        yc = a0 + a1 * zbins
        yc_t = np.interp(pos[:, 2], zbins, yc)
        xm_t = np.interp(pos[:, 2], zbins, xm)
        larg_f = np.where(pos[:, 2] < Z_PUNHO_CALCA, P["faixa_larg_punho"], P["faixa_larg"])
        # largura medida na superfície: onde a perna fica oblíqua a fatia em y estreita
        larg_f = larg_f * np.sqrt(np.clip(1 - nor[:, 1] ** 2, 0.15, 1))
        dist = np.abs(pos[:, 1] - yc_t)
        dentro = 1 - suave(dist, larg_f / 2 - 0.0015, larg_f / 2 + 0.0015)
        fora = suave(nor[:, 0] * lado, 0.15, 0.35) * ((pos[:, 0] - xm_t) * lado > 0)
        sel = ((pos[:, 0] - x_meio) * lado > 0) & (pos[:, 2] < M.z_bainha_f + 0.10)
        na_faixa = np.maximum(na_faixa, dentro * fora * sel)
        meio = len(zbins) // 2
        print(f"[calça] faixa {'+' if lado > 0 else '-'}X: centro y {yc[5]:.3f} (z {zbins[5]:.2f}), "
              f"{yc[meio]:.3f} (z {zbins[meio]:.2f}); perna y {fe[meio]:.3f}..{ce[meio]:.3f}")
    fat_f = np.clip(1 + 0.35 * (lum - med) / max(med, 1e-3), 0.8, 1.15)
    faixa_cor = np.clip(folha.cor_faixa[None, :] * fat_f[:, None], 0, 1)
    nova = nova * (1 - na_faixa[:, None]) + faixa_cor * na_faixa[:, None]
    px[r, c, :3] = nova
    print(f"[calça] roupa preta {len(r)} texels ({v4.hexa(folha.cor_preto)}), "
          f"faixa {int((na_faixa > 0.5).sum())} texels")

    # zíper: texels da jaqueta da frente a menos de ~7 mm da camiseta
    jr, jc, jpos = jaq
    frente_d = ((pos[:, 1] < M.yc - 0.03) & (pos[:, 2] > M.z_bainha_f)
                & (np.abs(pos[:, 0] - M.xc) < 0.12))
    pts = pos[frente_d][::3]
    kd = KDTree(len(pts))
    for i, p in enumerate(pts):
        kd.insert(p, i)
    kd.balance()
    cand = np.nonzero((jpos[:, 1] < M.yc - 0.03) & (np.abs(jpos[:, 0] - M.xc) < 0.12)
                      & (jpos[:, 2] > M.z_bainha_f) & (jpos[:, 2] < M.z_ombro))[0]
    dist = np.array([kd.find(jpos[i])[2] for i in cand])
    w = 1 - suave(dist, P["ziper_larg"] - 0.0015, P["ziper_larg"] + 0.0015)
    ouro = folha.cores["dourado"]
    dente = np.sin(jpos[cand, 2] / 0.003 * np.pi) > 0.3
    cor_z = np.where(dente[:, None], ouro * 0.75, ouro)
    m = w > 0.01
    velha = px[jr[cand[m]], jc[cand[m]], :3]
    px[jr[cand[m]], jc[cand[m]], :3] = velha * (1 - w[m, None]) + cor_z[m] * w[m, None]
    print(f"[zíper] {int((w > 0.5).sum())} texels dourados")


# ---------------------------------------------------------------- 4. tênis e dourado

def pintar_tenis(me, px, rot, folha):
    alt, larg = px.shape[:2]
    r, c, pos, *_ = v4.texels(me, np.nonzero(rot == "T")[0], larg, alt)
    cor = px[r, c, :3].copy()
    h, s, v = pm.hsv(np.clip(cor, 0, 1))
    verde = suave(s, 0.12, 0.22) * ((h > 90) & (h < 200))
    alvo = folha.cores["verde"]
    vmed = np.median(v[verde > 0.5]) if (verde > 0.5).any() else 0.5
    nova_v = np.clip(alvo[None, :] * np.clip(v / vmed, 0.7, 1.1)[:, None], 0, 1)
    bege = (h < 50) & (s > 0.08) & (s < 0.5) & (v > 0.45) & (pos[:, 2] < Z_TENIS - 0.01)
    cinza = np.repeat(v[:, None], 3, axis=1) * np.array([0.98, 0.98, 0.97])
    cor = cor * (1 - verde[:, None]) + nova_v * verde[:, None]
    cor[bege] = cinza[bege]
    px[r, c, :3] = cor
    print(f"[tênis] {len(r)} texels; {int((verde > 0.5).sum())} verdes -> {v4.hexa(alvo)}, "
          f"{int(bege.sum())} bege -> branco")


def pintar_dourado(me, px, rot, folha):
    alt, larg = px.shape[:2]
    r, c, *_ = v4.texels(me, np.nonzero(rot == "G")[0], larg, alt)
    _, _, v = pm.hsv(np.clip(px[r, c, :3], 0, 1))
    px[r, c, :3] = np.clip(folha.cores["dourado"][None, :] * (v / np.median(v))[:, None], 0, 1)
    print(f"[dourado] {len(r)} texels")


# ---------------------------------------------------------------- 6. cabelo

def pintar_cabelo(me, px, folha):
    alt, larg = px.shape[:2]
    c, _ = v3.centros_normais(me)
    mi = np.zeros(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", mi)
    olhos = ((np.abs(c[:, 0] - X_CENTRO) < 0.06) & (c[:, 2] > Z_OLHOS - 0.02)
             & (c[:, 2] < Z_FAIXA) & (c[:, 1] < -0.04))
    faces = np.nonzero((mi == 1) & ~olhos)[0]
    r, cc, pos, nor, *_ = v4.texels(me, faces, larg, alt)
    h, s, v = pm.hsv(np.clip(px[r, cc, :3], 0, 1))
    eh = (h > 140) & (h < 200) & (s > 0.3)       # não pinta pele/olho que caia aqui
    luz = np.array([0.30, -0.55, 0.78])
    luz /= np.linalg.norm(luz)
    t = suave(nor @ luz, P["cabelo_limiar"] - 0.04, P["cabelo_limiar"] + 0.04)
    claro, escuro = folha.cores["verde"], folha.cores["verde_escuro"]
    nova = escuro[None, :] * (1 - t[:, None]) + claro[None, :] * t[:, None]
    px[r[eh], cc[eh], :3] = nova[eh]
    print(f"[cabelo] {len(faces)} faces, {int(eh.sum())} texels: claro {v4.hexa(claro)} "
          f"{int((t[eh] > 0.5).sum())}, escuro {v4.hexa(escuro)} {int((t[eh] <= 0.5).sum())}")


# ---------------------------------------------------------------- material extra

CORES_EXTRA = ["dourado", "dourado_escuro", "preto_luva", "pele", "marinho", "marinho_escuro"]


def criar_extra(folha, pele):
    cores = {
        "dourado": folha.cores["dourado"],
        "dourado_escuro": folha.cores["dourado"] * 0.72,
        "preto_luva": np.array([0.10, 0.105, 0.12]),
        "pele": pele,
        "marinho": folha.cores["marinho"] * 1.3,
        "marinho_escuro": folha.cores["marinho"] * 0.85,
    }
    lado = TAM_EXTRA
    passo = lado // len(CORES_EXTRA)
    arr = np.ones((lado, lado, 4), np.float32)
    uv = {}
    for i, k in enumerate(CORES_EXTRA):
        arr[:, i * passo:(i + 1) * passo, :3] = np.clip(cores[k], 0, 1)
        uv[k] = ((i + 0.5) * passo / lado, 0.5)
    img = bpy.data.images.new(f"{NOME}_extra", lado, lado, alpha=False)
    img.pixels.foreach_set(arr.ravel())
    mat = bpy.data.materials.new(f"{NOME}_extra")
    if not mat.node_tree:
        mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Closest"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.7
    mat.roughness = 0.7
    print("[extra] " + ", ".join(f"{k} {v4.hexa(cores[k])}" for k in CORES_EXTRA))
    return mat, img, uv


# ---------------------------------------------------------------- 5. mãos

def anel(centro, eu, ev, hu, hv, n, sulcos=None):
    """Seção superelíptica com sulcos opcionais [(u, profundidade)] nas faces ±v."""
    pts = []
    for k in range(n):
        ang = 2 * math.pi * k / n
        ca, sa = math.cos(ang), math.sin(ang)
        u = hu * math.copysign(abs(ca) ** (2 / 3), ca)
        w = hv * math.copysign(abs(sa) ** (2 / 3), sa)
        if sulcos and abs(sa) > 0.3:
            for us, prof in sulcos:
                w -= math.copysign(prof * math.exp(-((u - us) / 0.0035) ** 2), w)
        pts.append(centro + eu * u + ev * w)
    return pts


def tubo(bm, aneis, cores_seg, uv_lay, uv, ponta):
    """Liga anéis consecutivos com quads e fecha o último com um leque até 'ponta'."""
    vs = [[bm.verts.new(p) for p in a_] for a_ in aneis]
    faces = []
    n = len(aneis[0])
    for i in range(len(vs) - 1):
        for k in range(n):
            f = bm.faces.new((vs[i][k], vs[i][(k + 1) % n], vs[i + 1][(k + 1) % n], vs[i + 1][k]))
            faces.append((f, cores_seg[i]))
    meio = bm.verts.new(ponta)
    for k in range(n):
        f = bm.faces.new((vs[-1][k], vs[-1][(k + 1) % n], meio))
        faces.append((f, cores_seg[-1]))
    for f, cor in faces:
        for l in f.loops:
            l[uv_lay].uv = uv[cor]
    return [f for f, _ in faces]


def eixos_mao(b, desvio):
    """Eixo da mão: o do braço inclinado para fora até afastar 'desvio' m a 10 cm do punho."""
    a = (Vector(b["a"]) * 0.10 + Vector(b["fora"]) * desvio).normalized()
    fora = Vector(b["fora"])
    palma = -(fora - a * fora.dot(a)).normalized()   # palma virada para o corpo
    largura = a.cross(palma).normalized()
    if largura.y > 0:
        largura = -largura                            # +u para a frente (-Y)
    return a, palma, largura


def mao_nova(bm, uv_lay, uv, b, desvio, L):
    a, palma, largura = eixos_mao(b, desvio)
    p0 = Vector(b["punho"])
    # (t a partir do fim da manga, meia-largura, meia-espessura, curva para a palma, cor)
    secoes = [
        (-0.025, 0.026, 0.022, 0.000, "preto_luva"),
        (0.000, 0.027, 0.023, 0.000, "dourado"),
        (0.004, 0.031, 0.026, 0.000, "dourado"),
        (0.020, 0.031, 0.026, 0.000, "dourado_escuro"),
        (0.024, 0.029, 0.022, 0.000, "preto_luva"),
        (0.050, 0.041, 0.018, 0.002, "preto_luva"),
        (0.080, 0.044, 0.018, 0.004, "preto_luva"),
        (0.100, 0.043, 0.017, 0.006, "pele"),
        (0.125, 0.041, 0.015, 0.010, "pele"),
        (0.150, 0.038, 0.013, 0.015, "pele"),
        (L - 0.010, 0.034, 0.011, 0.021, "pele"),
        (L - 0.004, 0.029, 0.009, 0.023, "pele"),   # ponta arredondada
        (L - 0.001, 0.020, 0.006, 0.024, "pele"),
    ]
    sulcos = [(-0.019, 0.003), (0.0, 0.003), (0.019, 0.003)]
    aneis, cores = [], []
    for t, hu, hv, curva, cor in secoes:
        aneis.append(anel(p0 + a * t + palma * curva, largura, palma, hu, hv, 24,
                          sulcos if t >= 0.10 else None))
        cores.append(cor)
    faces = tubo(bm, aneis, cores, uv_lay, uv, p0 + a * L + palma * 0.024)
    # polegar: sai da frente da palma, para baixo e para dentro
    raiz = p0 + a * 0.050 + largura * 0.030 + palma * 0.010
    dir_p = (a * 0.75 + largura * 0.35 + palma * 0.45).normalized()
    eu = dir_p.cross(palma).normalized()
    ev = dir_p.cross(eu).normalized()
    an_p, cor_p = [], []
    for t, r_ in ((0.0, 0.013), (0.02, 0.012), (0.035, 0.011), (0.050, 0.0095)):
        an_p.append(anel(raiz + dir_p * t, eu, ev, r_, r_ * 0.85, 10))
        cor_p.append("preto_luva" if t < 0.02 else "pele")
    faces += tubo(bm, an_p, cor_p, uv_lay, uv, raiz + dir_p * 0.060)
    return faces


def perfil_coxa(c, q, n_bins=24):
    """Centro (x, y) e raio por ângulo (percentil 95) das faces q numa fatia da coxa."""
    cen = np.median(c[q, :2], axis=0)
    d = c[q, :2] - cen
    ang = np.arctan2(d[:, 1], d[:, 0])
    dist = np.linalg.norm(d, axis=1)
    b = ((ang + np.pi) / (2 * np.pi) * n_bins).astype(int) % n_bins
    r = np.full(n_bins, np.nan)
    for i in range(n_bins):
        if (b == i).sum() >= 3:
            r[i] = np.percentile(dist[b == i], 95)
    ok = ~np.isnan(r)
    idx = np.arange(n_bins)
    r = np.interp(idx, idx[ok], r[ok], period=n_bins)
    return cen, r


def raio_coxa(r, ang):
    n = len(r)
    t = (ang + np.pi) / (2 * np.pi) * n - 0.5
    i0 = np.floor(t).astype(int) % n
    f = t - np.floor(t)
    return r[i0] * (1 - f) + r[(i0 + 1) % n] * f


def faces_mao_antiga(me, px, rot, M, lado):
    """Mão antiga = abaixo do fim da manga e fora do volume da coxa (perfil da coxa medido
    logo abaixo e logo acima da mão e interpolado), mais a pele dos dedos."""
    c, _ = v3.centros_normais(me)
    h, s, v = pm.hsv(cores_faces(me, px))
    b = M.braco[lado]
    r = c - b["ombro"]
    s_f = r @ b["a"]
    rad = np.linalg.norm(r - s_f[:, None] * b["a"][None, :], axis=1)
    zp = float(b["punho"][2])
    pernas = (rot == "D") & (c[:, 2] > Z_TENIS) & (c[:, 2] < 0.75)
    x_meio = float(np.median(c[pernas, 0]))
    perna = (rot == "D") & ((c[:, 0] - x_meio) * lado > 0)
    zb, za = zp - 0.15, zp + 0.05
    cb, rb = perfil_coxa(c, perna & (np.abs(c[:, 2] - zb) < 0.025))
    ca, ra = perfil_coxa(c, perna & (np.abs(c[:, 2] - za) < 0.02) & (rad > 0.09))
    jan = (s_f > b["L"] - 0.003) & (c[:, 2] > zp - 0.14) & (rad < 0.13) & (rot != "J")
    t = np.clip((c[:, 2] - zb) / (za - zb), 0, 1)
    cen = cb[None, :] * (1 - t[:, None]) + ca[None, :] * t[:, None]
    d = c[:, :2] - cen
    ang = np.arctan2(d[:, 1], d[:, 0])
    rr = raio_coxa(rb, ang) * (1 - t) + raio_coxa(ra, ang) * t
    fora = np.linalg.norm(d, axis=1) > rr + 0.008
    pele = (h < 35) & (s > 0.15) & (s < 0.65) & (v > 0.3)
    # luva antiga que entra no punho da manga
    dentro_punho = (s_f > b["L"] - 0.035) & (s_f <= b["L"] - 0.003) & (rad < 0.065) & (rot != "J")
    m = (jan & (fora | (pele & (rad < 0.10)))) | dentro_punho
    print(f"[mãos] lado {'+' if lado > 0 else '-'}X: {int(m.sum())} faces antigas, caixa "
          f"{np.round(c[m].min(0), 3)} .. {np.round(c[m].max(0), 3)}; coxa raio médio "
          f"{rb.mean() * 100:.1f} cm (z {zb:.2f}) / {ra.mean() * 100:.1f} cm (z {za:.2f})")
    return m


def refazer_maos(obj, px, rot, M, mat_idx, uv):
    me = obj.data
    apagar = faces_mao_antiga(me, px, rot, M, -1) | faces_mao_antiga(me, px, rot, M, 1)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    uv_lay = bm.loops.layers.uv.active
    orig = bm.verts.layers.int.new("orig")
    for v in bm.verts:
        v[orig] = v.index
    vs_apagados = {v.index for i in np.nonzero(apagar)[0] for v in bm.faces[int(i)].verts}
    bmesh.ops.delete(bm, geom=[bm.faces[int(i)] for i in np.nonzero(apagar)[0]], context="FACES")
    # pedaços que ficaram soltos perto das mãos (pontas de dedos antigos)
    bm.faces.ensure_lookup_table()
    pecas = v3.ilhas_faces(bm)
    punhos = [Vector(M.braco[l]["punho"]) for l in (-1, 1)]
    soltas = []
    for k in np.unique(pecas):
        fs = [bm.faces[int(i)] for i in np.nonzero(pecas == k)[0]]
        if len(fs) > 400:
            continue
        cs = [f.calc_center_median() for f in fs]
        if all(min((p - q).length for q in punhos) < 0.25 and p.z < punhos[0].z + 0.08 for p in cs):
            soltas += fs
    bmesh.ops.delete(bm, geom=soltas, context="FACES")
    print(f"[mãos] {len(soltas)} faces soltas de dedos antigos apagadas")
    # só os buracos abertos agora (bordas que já existiam no modelo ficam como estão)
    lacos, _ = v3.lacos_de_borda([e for e in bm.edges if e.is_boundary])
    tampas, n = [], 0
    for laco in lacos:
        if sum(1 for v in laco if v[orig] in vs_apagados) < len(laco) * 0.5:
            continue
        n += 1
        tampas += v3.fechar_laco(bm, laco)
    for f in tampas:
        f.material_index = mat_idx
        for l in f.loops:
            l[uv_lay].uv = uv["preto_luva"]
    print(f"[mãos] {int(apagar.sum())} faces apagadas; {n} buracos novos fechados "
          f"({len(tampas)} faces)")
    # mão nova: inclina para fora até ficar a 2,2 cm de qualquer superfície (coxa)
    bvh = BVHTree.FromBMesh(bm)
    novas = []
    for lado in (-1, 1):
        b = M.braco[lado]
        L = 0.17
        desvio = 0.0
        for desvio in np.arange(0.0, 0.08, 0.002):
            a, palma, _ = eixos_mao(b, desvio)
            folga = min(bvh.find_nearest(Vector(b["punho"]) + a * t)[3]
                        for t in np.arange(0.05, L, 0.01))
            if folga > 0.024:
                break
        print(f"[mãos] mão nova {'+' if lado > 0 else '-'}X: {L * 100:.0f} cm, inclinada "
              f"{desvio * 100:.1f} cm para fora (folga {folga * 100:.1f} cm)")
        novas += mao_nova(bm, uv_lay, uv, b, desvio, L)
    for f in novas:
        f.material_index = mat_idx
        f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=novas)
    bm.to_mesh(me)
    bm.free()
    me.update()
    print(f"[mãos] {len(novas)} faces novas")


# ---------------------------------------------------------------- 7. faixa da testa

def refazer_faixa(obj, mat_idx, uv):
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bvh = BVHTree.FromBMesh(bm)
    z_meio = Z_FAIXA + P["faixa_altura"] / 2
    o = Vector((X_CENTRO, 0.02, z_meio))
    fr = bvh.ray_cast(o, Vector((0, -1, 0)))[0]
    tr = bvh.ray_cast(o, Vector((0, 1, 0)))[0]
    yc = (fr.y + tr.y) / 2 if fr and tr else 0.02
    n_ang = 72
    zs = [Z_FAIXA, z_meio, Z_FAIXA + P["faixa_altura"]]
    fora_r, dentro_r = np.zeros(n_ang), np.zeros(n_ang)
    for k in range(n_ang):
        ang = 2 * math.pi * k / n_ang
        d = Vector((math.sin(ang), -math.cos(ang), 0))   # k=0 é a frente (-Y)
        rs, ri = [], []
        for z in zs:
            o = Vector((X_CENTRO, yc, z))
            hit = bvh.ray_cast(o + d * 0.4, -d)[0]        # superfície mais de fora
            rs.append((hit - o).length if hit else 0.1)
            hit = bvh.ray_cast(o, d)[0]                   # superfície mais de dentro
            ri.append((hit - o).length if hit else 0.08)
        fora_r[k], dentro_r[k] = max(rs), min(ri)
    # mechas espetadas não puxam a faixa: no máximo 2,8 cm fora da cabeça, suavizado
    lim = np.convolve(np.pad(dentro_r, 6, mode="wrap"), np.ones(13) / 13, "valid") + P["faixa_max"]
    r = np.minimum(fora_r, lim)
    med = np.array([np.median(np.take(r, range(k - 4, k + 5), mode="wrap")) for k in range(n_ang)])
    r = np.convolve(np.pad(med, 3, mode="wrap"), np.ones(7) / 7, "valid")
    r = np.maximum(r, np.minimum(fora_r, lim)) + P["faixa_folga"]
    print(f"[faixa] centro y={yc:.3f}; raio frente {r[0] * 100:.1f} cm, lado {r[18] * 100:.1f}, "
          f"trás {r[36] * 100:.1f} (cabeça {dentro_r[0] * 100:.1f}/{dentro_r[18] * 100:.1f}/"
          f"{dentro_r[36] * 100:.1f})")
    uv_lay = bm.loops.layers.uv.active
    perfil = [(-0.08, -0.003), (0.0, 0.0), (0.5, 0.0015), (1.0, 0.0), (1.08, -0.003)]
    aneis = []
    for fz, dr in perfil:
        z = Z_FAIXA + fz * P["faixa_altura"]
        anel_v = []
        for k in range(n_ang):
            ang = 2 * math.pi * k / n_ang
            d = Vector((math.sin(ang), -math.cos(ang), 0))
            anel_v.append(bm.verts.new(Vector((X_CENTRO, yc, z)) + d * (r[k] + dr)))
        aneis.append(anel_v)
    novas = []
    for i in range(len(aneis) - 1):
        cor = "marinho" if 0 < i < len(aneis) - 2 else "marinho_escuro"
        for k in range(n_ang):
            f = bm.faces.new((aneis[i][k], aneis[i][(k + 1) % n_ang],
                              aneis[i + 1][(k + 1) % n_ang], aneis[i + 1][k]))
            for l in f.loops:
                l[uv_lay].uv = uv[cor]
            novas.append(f)
    # nó atrás e duas pontas caindo
    no = Vector((X_CENTRO, yc + r[36] + 0.008, z_meio))
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res["verts"]:
        v.co = no + Vector((v.co.x * 0.034, v.co.y * 0.018, v.co.z * 0.026))
    faces_no = list({f for v in res["verts"] for f in v.link_faces})
    for f in faces_no:
        for l in f.loops:
            l[uv_lay].uv = uv["marinho_escuro"]
    novas += faces_no
    n_seg = 10
    for sinal in (-1, 1):
        pts = []
        for i in range(n_seg + 1):
            t = i / n_seg
            x = no.x + sinal * (0.010 + 0.035 * t)
            z = no.z - 0.005 - 0.20 * t
            y = no.y + 0.004 + 0.03 * t
            hit = bvh.ray_cast(Vector((x, 0.6, z)), Vector((0, -1, 0)))[0]
            if hit:
                y = max(y, hit.y + 0.012)        # sem atravessar o cabelo/capuz
            pts.append(Vector((x, y, z)))
        va, vb = [], []
        for i, p in enumerate(pts):
            t = i / n_seg
            w = 0.016 * (1 - 0.3 * t)
            torc = 0.35 * math.sin(t * math.pi) * sinal
            dw = Vector((math.cos(torc), math.sin(torc), 0))
            fim = Vector((0, 0, 0.012)) if i == n_seg else Vector()   # ponta em V
            va.append(bm.verts.new(p - dw * w + fim))
            vb.append(bm.verts.new(p + dw * w + fim))
        meio_fim = bm.verts.new(pts[-1])
        for i in range(n_seg - 1):
            f = bm.faces.new((va[i], vb[i], vb[i + 1], va[i + 1]))
            novas.append(f)
        novas.append(bm.faces.new((va[n_seg - 1], vb[n_seg - 1], vb[n_seg], meio_fim)))
        novas.append(bm.faces.new((va[n_seg - 1], meio_fim, va[n_seg])))
        for f in novas[-(n_seg + 1):]:
            for l in f.loops:
                l[uv_lay].uv = uv["marinho"]
    for f in novas:
        f.material_index = mat_idx
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    me.update()
    print(f"[faixa] {len(novas)} faces novas (anel, nó e 2 pontas)")


# ---------------------------------------------------------------- borda das ilhas

def sangrar(me, px, passos=6):
    """Estende as cores das faces para os pixels vazios em volta das ilhas (mipmap)."""
    alt, larg = px.shape[:2]
    mi = np.zeros(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", mi)
    occ = v4.ocupacao(me, np.nonzero(mi < 2)[0], larg, alt)
    feito = occ.copy()
    for _ in range(passos):
        soma = np.zeros((alt, larg, 3), np.float32)
        cont = np.zeros((alt, larg), np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            viz = np.roll(np.roll(feito, dy, 0), dx, 1)
            soma += np.roll(np.roll(px[:, :, :3], dy, 0), dx, 1) * viz[:, :, None]
            cont += viz
        alvo = (cont > 0) & ~feito
        px[alvo, :3] = soma[alvo] / cont[alvo, None]
        feito |= alvo
    print(f"[borda] {int(occ.sum())} texels ocupados; {int((feito & ~occ).sum())} preenchidos em volta")


# ---------------------------------------------------------------- renders

def render_vista(cena, cam, vista, x0, x1, k, tmp):
    """Render ortográfico do modelo cobrindo o recorte (x0..x1, y 0..660) da folha."""
    d = Vector(VISTAS[vista]["dir"])
    w, h = x1 - x0, 660
    cena.render.resolution_x, cena.render.resolution_y = w * k, h * k
    direita = Vector((0, 0, 1)).cross(d)
    zc = (Y_SOLA - h / 2) * S
    hc = ((x0 + x1) / 2 - VISTAS[vista]["cx"]) * S
    if vista in ("frente", "costas"):
        centro = Vector((X_CENTRO, 0, zc))
    else:
        centro = Vector((0, 0.04, zc))
    return v3.foto(cena, cam, centro + direita * hc, d, max(w, h) * S, tmp)


def comparacao(folha, caminho, vistas=("frente", "ladoA", "costas"), luz="FLAT"):
    """Em cima as vistas da folha, embaixo o modelo no mesmo enquadramento e escala."""
    cena, cam = v3.preparar_render((10, 10), luz=luz)
    k = 2
    cima, baixo = [], []
    for vista in vistas:
        x0, _, x1, _ = RECORTES[vista]
        img = np.repeat(np.repeat(folha.px[0:660, x0:x1], k, 0), k, 1)[::-1]
        cima.append(np.concatenate([img, np.ones(img.shape[:2] + (1,))], axis=2))
        baixo.append(render_vista(cena, cam, vista, x0, x1, k, caminho + f".{vista}.png"))
    sep = np.ones((660 * k, 6, 4), np.float32)

    def linha(ts):
        out = []
        for t in ts:
            out += [t, sep]
        return np.concatenate(out[:-1], axis=1)

    hsep = np.ones((6, linha(cima).shape[1], 4), np.float32)
    v3.salvar_png(np.concatenate([linha(baixo), hsep, linha(cima)], axis=0), caminho)


def render_maos(M, caminho):
    """Close das duas mãos: frente, fora, costas e de dentro/frente."""
    cena, cam = v3.preparar_render((500, 500))
    linhas = []
    for lado in (-1, 1):
        b = M.braco[lado]
        alvo = Vector(b["punho"]) + Vector(b["a"]) * 0.07
        dirs = [Vector((0, -1, 0)), Vector((lado, 0, 0)), Vector((0, 1, 0)),
                Vector((-lado * 0.5, -1, 0)).normalized()]
        linhas.append(np.concatenate([v3.foto(cena, cam, alvo, d, 0.30, caminho + f".{i}.png")
                                      for i, d in enumerate(dirs)], axis=1))
    v3.salvar_png(np.concatenate(linhas, axis=0), caminho)


# ---------------------------------------------------------------- principal

def main():
    a = ler_args()
    entrada = os.path.abspath(a.entrada)
    pasta = os.path.abspath(a.saida_dir) if a.saida_dir else os.path.dirname(entrada)
    os.makedirs(pasta, exist_ok=True)

    obj = pm.importar(entrada)
    # renders com as cores da textura como estão (AgX/Filmic lava o verde-água)
    bpy.context.scene.view_settings.view_transform = "Standard"
    me = obj.data
    tris0 = pm.contar_tris(me)
    print(f"[entrada] {entrada}: {tris0} triângulos, materiais {[m.name for m in me.materials]}")
    pm.mesclar_vertices(obj, 1e-6)
    mat = me.materials[0]
    img_glb = pm.imagem_cor(mat)
    img = bpy.data.images.new(f"{NOME}_cor", *img_glb.size, alpha=False)
    img.pixels.foreach_set(v4.pixels(img_glb).ravel())
    for m_ in me.materials:
        for nd in m_.node_tree.nodes:
            if nd.type == "TEX_IMAGE" and nd.image == img_glb:
                nd.image = img
    bpy.data.images.remove(img_glb)
    mat.name = NOME

    folha = Folha(bpy.data.images.load(os.path.abspath(a.folha)))

    px = v4.pixels(img)
    # pele dos dedos novos: a mesma pele do rosto
    c, _ = v3.centros_normais(me)
    cf = cores_faces(me, px)
    h, s, v = pm.hsv(cf)
    pele_f = ((h < 35) & (s > 0.15) & (s < 0.6) & (v > 0.45) & (c[:, 2] > 1.40)
              & (c[:, 2] < Z_OLHOS) & (c[:, 1] < -0.04))
    pele = np.median(cf[pele_f], axis=0)
    print(f"[pele] {v4.hexa(pele)} ({int(pele_f.sum())} faces do rosto)")

    rot = rotular(me, px)
    M = medir(me, rot)
    corrigir_rotulos(me, rot, M)
    jaq = pintar_jaqueta(me, px, rot, M, folha)
    pintar_preto(me, px, rot, M, folha, jaq)
    pintar_tenis(me, px, rot, folha)
    pintar_dourado(me, px, rot, folha)
    pintar_cabelo(me, px, folha)

    mat_extra, img_extra, uv = criar_extra(folha, pele)
    me.materials.append(mat_extra)
    idx_extra = len(me.materials) - 1
    refazer_maos(obj, px, rot, M, idx_extra, uv)
    refazer_faixa(obj, idx_extra, uv)

    sangrar(me, px)
    img.pixels.foreach_set(px.ravel())
    caminho_cor = os.path.join(pasta, f"{NOME}_cor.png")
    img.filepath_raw = caminho_cor
    img.file_format = "PNG"
    img.save()
    caminho_extra = os.path.join(pasta, f"{NOME}_extra.png")
    img_extra.filepath_raw = caminho_extra
    img_extra.file_format = "PNG"
    img_extra.save()

    tris = pm.contar_tris(me)
    print(f"[triângulos] {tris0} -> {tris}" + ("  [AVISO] mais de 40 mil!" if tris > 40000 else ""))

    comp = os.path.join(pasta, f"{NOME}_comparacao.png")
    comparacao(folha, comp)
    maos = os.path.join(pasta, f"{NOME}_maos.png")
    render_maos(M, maos)
    preview = os.path.join(pasta, f"{NOME}_preview.png")
    if a.rapido:
        pm.renderizar(obj, preview)
        return

    pm.selecionar([obj])
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    v3.conferir_posicao(obj)
    v3.NOME = NOME
    fbx, glb = v3.exportar(obj, pasta)
    pm.renderizar(obj, preview)
    print("\n[resumo]")
    print(f"  triângulos: {tris0} -> {tris}")
    for f in (fbx, glb, caminho_cor, caminho_extra, preview, maos, comp):
        print(f"  {os.path.basename(f)}: {os.path.getsize(f) / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    main()
