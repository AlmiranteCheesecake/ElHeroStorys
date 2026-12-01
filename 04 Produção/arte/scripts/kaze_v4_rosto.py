"""Kaze v4: rosto do desenho projetado no modelo, mãos e cabelo corrigidos.

Uso (Blender em modo background, a partir da raiz do repositório):

    blender -b --python "04 Produção/arte/scripts/kaze_v4_rosto.py" -- \
        "04 Produção/arte/modelos-fonte/kaze/kaze_v3_leve.glb" \
        "04 Produção/arte/conceito/kaze/kaze_folha.png" [--saida-dir PASTA] [--so-comparar]

Entrada: kaze_v3_leve.glb (37 mil triângulos, 1,75 m, textura 4096) e a folha de
personagem kaze_folha.png (1536x1024). Reaproveita preparar_mixamo.py e kaze_v3.py.

Passos:
 1. Forma do rosto (proportional edit leve, sem mudar o tamanho da cabeça): nariz mais
    baixo, menor e menos pontudo; bochechas/queixo um pouco mais finos acima do cachecol;
    relevo dos olhos e sobrancelhas suavizado (a forma deles vem da textura do desenho).
 2. Projeção do desenho na textura: para cada texel das faces de pele do rosto calcula a
    posição 3D e a normal; amostra o desenho de frente (câmera ortográfica -Y, alinhada
    pelos olhos, nariz e boca) e o de perfil (câmera +X; o mesmo desenho espelhado vale
    para o lado -X). Peso pela normal (frente x lado) com emenda suave e borda esfumada até
    a cor antiga. A pele do desenho é corrigida para a cor da pele do modelo.
 3. Mãos: texels verdes nas mãos viram a cor dos texels não verdes mais próximos em 3D
    (luva preta sem dedos ou pele dos dedos).
 4. Cabelo: material próprio "cabelo" (roughness 0,9, especular 0,1) e cor puxada para os
    dois verdes da paleta da folha.
 5. Exporta kaze_v4_mixamo.fbx (Embed Textures, Path Mode Copy), kaze_v4_leve.glb,
    kaze_v4_cor.png e os renders kaze_v4_preview.png, kaze_v4_rosto.png e
    kaze_v4_comparacao.png (cabeça nos ângulos dos 6 desenhos: desenho em cima, modelo embaixo).

Coordenadas da folha em pixels (x para a direita, y para baixo, folha 1536x1024).
Medidas do modelo v3 em metros (personagem olhando para -Y, pés em Z=0).
Valores de pixel lidos/escritos crus (sRGB de 8 bits), como estão nas imagens.
"""

import argparse
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preparar_mixamo as pm  # noqa: E402
import kaze_v3 as v3  # noqa: E402

NOME = "kaze_v4"

# ---------------------------------------------------------------- medidas do modelo v3
X_ROSTO = 0.0345        # centro do rosto (entre os olhos); a cabeça não está em x=0
Z_OLHOS = 1.4625        # linha dos olhos
Z_FAIXA = 1.4766        # borda de baixo da faixa da testa
Z_CACHECOL = 1.405      # um pouco abaixo do topo do cachecol (1,411 no meio)
Y_ORELHA = 0.05         # orelha vista de lado

# ---------------------------------------------------------------- folha
# desenho 1 (frente) e 3 (perfil, olhando para a esquerda = câmera em +X)
# oval = (centro x, centro y, raio x, raio y) da pele do rosto no desenho
FRENTE = dict(caixa=(20, 670, 270, 1020), olho_x=146.0, olho_y=853.3, nariz_y=886.7,
              pele=[(118, 866, 128, 878), (165, 866, 175, 878)], oval=(149, 872, 50, 52))
PERFIL = dict(caixa=(515, 670, 760, 1020), olho_y=850.0, nariz_x=560.7, nariz_y=878.3,
              orelha_x=636.7, oval=(590, 880, 62, 50))
# os 6 desenhos da linha de baixo (x0, y0, x1, y1) e a direção da câmera (do modelo para ela)
DESENHOS = [
    ("frente", (20, 670, 270, 1020), (0.0, -1.0)),
    ("3/4", (272, 670, 522, 1020), (0.64, -0.77)),
    ("perfil", (515, 670, 765, 1020), (1.0, 0.0)),
    ("perfil de trás", (748, 670, 998, 1020), (0.8, 0.6)),
    ("costas", (975, 670, 1225, 1020), (0.0, 1.0)),
    ("3/4 de costas", (1205, 670, 1455, 1020), (-0.55, 0.83)),
]
PALETA_Y = [740, 785]  # centros das duas primeiras amostras (verde claro e escuro), x = 1480

# ---------------------------------------------------------------- parâmetros ajustáveis
P = dict(
    # forma
    nariz_descer=0.004, nariz_recuar=0.006, nariz_raio=0.022,
    queixo_afinar=0.12,          # fração de aproximação ao centro em x, logo acima do cachecol
    olhos_alisar=1.0,            # 0..1 quanto a faixa olhos/sobrancelhas vai para a superfície lisa
    # projeção
    escala_frente_x=0.00153,     # m por pixel da folha
    escala_frente_z=0.00105,
    pele_forca=1.0,              # 0..1 quanto a pele do desenho vai para a cor do modelo
    esfumar_aneis=2,             # anéis de vértices na borda que fazem a transição
)


def ler_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(prog="kaze_v4_rosto.py")
    p.add_argument("entrada", help="kaze_v3_leve.glb")
    p.add_argument("folha", help="kaze_folha.png")
    p.add_argument("--saida-dir", default=None)
    p.add_argument("--so-comparar", action="store_true",
                   help="só gera a comparação e o close (para iterar os parâmetros), sem exportar")
    return p.parse_args(argv)


# ---------------------------------------------------------------- imagens

def pixels(img):
    larg, alt = img.size
    px = np.empty(larg * alt * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    return px.reshape(alt, larg, 4)


def amostrar(folha, x, y):
    """Amostra bilinear da folha em coordenadas de imagem (y para baixo)."""
    alt, larg = folha.shape[:2]
    yb = (alt - 1) - y  # pixels do Blender começam embaixo
    x = np.clip(x, 0, larg - 1.001)
    yb = np.clip(yb, 0, alt - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(yb).astype(int)
    fx, fy = (x - x0)[:, None], (yb - y0)[:, None]
    a = folha[y0, x0, :3] * (1 - fx) + folha[y0, x0 + 1, :3] * fx
    b = folha[y0 + 1, x0, :3] * (1 - fx) + folha[y0 + 1, x0 + 1, :3] * fx
    return a * (1 - fy) + b * fy


def media_ret(folha, ret):
    x0, y0, x1, y1 = ret
    alt = folha.shape[0]
    return folha[alt - y1:alt - y0, x0:x1, :3].reshape(-1, 3).mean(axis=0)


def paleta(folha):
    return [media_ret(folha, (1470, y - 8, 1490, y + 8)) for y in PALETA_Y]


def hsv_cru(rgb):
    return pm.hsv(np.clip(rgb, 0, 1))


def hexa(rgb):
    return "#%02x%02x%02x" % tuple(np.round(np.clip(rgb, 0, 1) * 255).astype(int))


# ---------------------------------------------------------------- texels de um conjunto de faces

def texels(me, faces, larg, alt, peso_vert=None):
    """Rasteriza na UV as faces dadas. Devolve linhas, colunas, posição 3D, normal (de canto,
    interpolada), índice da face e, se peso_vert for dado, o peso interpolado dos vértices."""
    uv = np.empty(len(me.loops) * 2, dtype=np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) * [larg, alt]
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    nl = np.empty(len(me.loops) * 3, dtype=np.float32)
    me.corner_normals.foreach_get("vector", nl)
    nl = nl.reshape(-1, 3)
    lv = np.empty(len(me.loops), dtype=np.int64)
    me.loops.foreach_get("vertex_index", lv)
    R, C, POS, NOR, F, W = [], [], [], [], [], []
    for fi in faces:
        p = me.polygons[int(fi)]
        ls = list(p.loop_indices)
        for k in range(1, len(ls) - 1):
            t = [ls[0], ls[k], ls[k + 1]]
            a, b, c = uv[t]
            x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1
            x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
            x0, y0 = max(x0, 0), max(y0, 0)
            x1, y1 = min(x1, larg - 1), min(y1, alt - 1)
            if x1 < x0 or y1 < y0:
                continue
            d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-9:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            l1 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / d
            l2 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / d
            l3 = 1 - l1 - l2
            tol = -0.03
            m = (l1 >= tol) & (l2 >= tol) & (l3 >= tol)
            if not m.any():
                continue
            bc = np.clip(np.stack([l1[m], l2[m], l3[m]], axis=1), 0, None)
            bc /= bc.sum(axis=1, keepdims=True)
            R.append(gy[m].astype(int))
            C.append(gx[m].astype(int))
            vs = lv[t]
            POS.append(bc @ co[vs])
            nn = bc @ nl[t]
            NOR.append(nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6))
            F.append(np.full(int(m.sum()), int(fi)))
            if peso_vert is not None:
                W.append(bc @ peso_vert[vs])
    if not R:
        vazio = np.zeros(0, dtype=int)
        return vazio, vazio, np.zeros((0, 3)), np.zeros((0, 3)), vazio, np.zeros(0)
    R, C = np.concatenate(R), np.concatenate(C)
    # texel repetido (tolerância na borda do triângulo): fica o primeiro
    _, u = np.unique(R * larg + C, return_index=True)
    out = [R[u], C[u], np.concatenate(POS)[u], np.concatenate(NOR)[u], np.concatenate(F)[u]]
    out.append(np.concatenate(W)[u] if peso_vert is not None else None)
    return out


def espalhar_borda(px, mud_r, mud_c, ocupado, passos=4):
    """Estende as cores mudadas para os pixels vizinhos que não pertencem a nenhuma face
    (margem das ilhas da UV), para a emenda não mostrar a cor antiga no mipmap."""
    if len(mud_r) == 0:
        return px
    alt, larg = px.shape[:2]
    r0, r1 = max(mud_r.min() - passos - 1, 0), min(mud_r.max() + passos + 2, alt)
    c0, c1 = max(mud_c.min() - passos - 1, 0), min(mud_c.max() + passos + 2, larg)
    sub = px[r0:r1, c0:c1]
    occ = ocupado[r0:r1, c0:c1]
    feito = np.zeros(occ.shape, dtype=bool)
    feito[mud_r - r0, mud_c - c0] = True
    for _ in range(passos):
        soma = np.zeros(occ.shape + (3,), dtype=np.float32)
        cont = np.zeros(occ.shape, dtype=np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            viz = np.roll(np.roll(feito, dy, axis=0), dx, axis=1)
            cor = np.roll(np.roll(sub[:, :, :3], dy, axis=0), dx, axis=1)
            soma += cor * viz[:, :, None]
            cont += viz
        alvo = (cont > 0) & ~feito & ~occ
        sub[alvo, :3] = soma[alvo] / cont[alvo, None]
        feito |= alvo
    px[r0:r1, c0:c1] = sub
    return px


def ocupacao(me, faces, larg, alt):
    occ = np.zeros((alt, larg), dtype=bool)
    r, c, *_ = texels(me, faces, larg, alt)
    occ[r, c] = True
    return occ


def vizinhas(me, faces):
    """Faces da região mais o anel de faces em volta."""
    vs = set()
    for f in faces:
        vs.update(me.polygons[int(f)].vertices)
    return [p.index for p in me.polygons if any(v in vs for v in p.vertices)]


# ---------------------------------------------------------------- regiões

def cores_faces_cru(me, img_px):
    alt, larg = img_px.shape[:2]
    n = len(me.polygons)
    uv = np.empty(len(me.loops) * 2, dtype=np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    ini = np.empty(n, dtype=np.int64)
    tot = np.empty(n, dtype=np.int64)
    me.polygons.foreach_get("loop_start", ini)
    me.polygons.foreach_get("loop_total", tot)
    centro = (np.add.reduceat(uv, ini, axis=0) / tot[:, None]) % 1.0
    x = np.clip((centro[:, 0] * larg).astype(int), 0, larg - 1)
    y = np.clip((centro[:, 1] * alt).astype(int), 0, alt - 1)
    return img_px[y, x, :3]


def faces_rosto(me, img_px):
    """Faces de pele/olhos do rosto: frente e lados da cabeça, entre o cachecol e a faixa,
    sem o cabelo e o cachecol (verdes)."""
    c, _ = v3.centros_normais(me)
    h, s, v = hsv_cru(cores_faces_cru(me, img_px))
    verde = (np.abs(h - 172) < 22) & (s > 0.45) & (v > 0.12)
    sel = ((c[:, 2] > Z_CACHECOL) & (c[:, 2] < Z_FAIXA + 0.004)
           & (np.abs(c[:, 0] - X_ROSTO) < 0.10) & (c[:, 1] < Y_ORELHA + 0.03) & ~verde)
    return np.nonzero(sel)[0]


def aneis_borda(me, faces):
    """Para cada vértice: 0 na borda da região (ou fora), k = anéis até a borda."""
    dentro_f = np.zeros(len(me.polygons), dtype=bool)
    dentro_f[faces] = True
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    nivel = np.zeros(len(bm.verts))
    fronteira = []
    for vtx in bm.verts:
        fs = [f.index for f in vtx.link_faces]
        if fs and all(dentro_f[i] for i in fs):
            nivel[vtx.index] = np.inf
        elif any(dentro_f[i] for i in fs):
            fronteira.append(vtx)
    k = 0
    while fronteira:
        k += 1
        prox = []
        for vtx in fronteira:
            for e in vtx.link_edges:
                w = e.other_vert(vtx)
                if nivel[w.index] == np.inf:
                    nivel[w.index] = k
                    prox.append(w)
        fronteira = prox
    bm.free()
    nivel[np.isinf(nivel)] = k
    return nivel


# ---------------------------------------------------------------- 1. forma do rosto

def ler_co(me):
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    return co.reshape(-1, 3).astype(np.float64)


def ponta_nariz(co):
    m = (np.abs(co[:, 0] - X_ROSTO) < 0.02) & (co[:, 2] > 1.41) & (co[:, 2] < 1.45)
    return co[np.nonzero(m)[0][np.argmin(co[m, 1])]].copy()


def vertices_pele(me, faces):
    """(toca, dentro): vértices de alguma face de pele / só de faces de pele."""
    dentro_f = np.zeros(len(me.polygons), dtype=bool)
    dentro_f[faces] = True
    toca = np.zeros(len(me.vertices), dtype=bool)
    fora = np.zeros(len(me.vertices), dtype=bool)
    for p in me.polygons:
        vs = list(p.vertices)
        if dentro_f[p.index]:
            toca[vs] = True
        else:
            fora[vs] = True
    return toca, toca & ~fora


def ajustar_forma(obj, img):
    me = obj.data
    # normais do GLB (atributo custom_normal) ficariam erradas depois de mexer nos vértices;
    # recalculadas no fim com suavização por ângulo
    if "custom_normal" in me.attributes:
        me.attributes.remove(me.attributes["custom_normal"])
    co = ler_co(me)
    antes = co.copy()
    # só a pele da frente da cabeça (não pega mechas, faixa nem cachecol)
    toca, dentro = vertices_pele(me, faces_rosto(me, pixels(img)))
    frente = (toca & (co[:, 1] < 0.0)).astype(float)

    # nariz: proportional edit (queda suave) em volta da ponta
    ponta = ponta_nariz(co)
    d = np.linalg.norm(co - ponta, axis=1)
    f = np.clip(1 - (d / P["nariz_raio"]) ** 2, 0, 1) ** 2 * frente
    co += f[:, None] * np.array([0, P["nariz_recuar"], -P["nariz_descer"]])[None, :]
    print(f"[forma] nariz: ponta em {np.round(ponta, 4)}; {int((f > 0).sum())} vértices; "
          f"recua {P['nariz_recuar'] * 100:.1f} cm, desce {P['nariz_descer'] * 100:.1f} cm")

    # queixo/bochechas: afina em x a faixa logo acima do cachecol (queixo em V do desenho)
    faixa = np.clip(1 - (co[:, 2] - Z_CACHECOL) / 0.03, 0, 1) * frente
    co[:, 0] += (X_ROSTO - co[:, 0]) * P["queixo_afinar"] * faixa
    print(f"[forma] queixo: {int((faixa > 0).sum())} vértices afinados até "
          f"{P['queixo_afinar'] * 100:.0f}% em x")

    me.vertices.foreach_set("co", co.astype(np.float32).ravel())
    me.update()

    # olhos/sobrancelhas: o relevo antigo (pálpebras, fendas e cílios esculpidos pela IA)
    # quebra os olhos desenhados. Ajusta uma superfície lisa y = f(x, z) (quadrática) na pele
    # da frente do rosto e puxa para ela os vértices da faixa dos olhos, só em y.
    dx, dz = co[:, 0] - X_ROSTO, co[:, 2] - Z_OLHOS
    faixa_olhos = (dentro & (co[:, 1] < 0.0) & (np.abs(dx) < 0.075)
                   & (co[:, 2] > Z_OLHOS - 0.014) & (co[:, 2] < Z_FAIXA + 0.003))
    # apoio do ajuste: bochechas embaixo e a faixa da testa em cima (não extrapola)
    ajuste = ((co[:, 1] < 0.0) & (np.abs(dx) < 0.075)
              & (((co[:, 2] > Z_OLHOS - 0.04) & (co[:, 2] < Z_OLHOS - 0.014) & toca)
                 | ((co[:, 2] > Z_FAIXA + 0.003) & (co[:, 2] < Z_FAIXA + 0.02)))
              & (np.linalg.norm(co - ponta, axis=1) > P["nariz_raio"]))
    A = np.stack([np.ones_like(dx), dx, dz, dx * dx, dx * dz], axis=1)
    ok = np.nonzero(ajuste)[0]
    for _ in range(3):  # descarta pontos que fogem muito (mechas na frente da testa)
        coef = np.linalg.lstsq(A[ok], co[ok, 1], rcond=None)[0]
        res = np.abs(A[ok] @ coef - co[ok, 1])
        ok = ok[res < 2.5 * np.median(res) + 1e-4]
    liso = antes[:, 1] + np.clip(A @ coef - antes[:, 1], -0.015, 0.015)
    # peso: 1 no meio da faixa, cai até 0 nas pontas em x e embaixo
    w = (P["olhos_alisar"] * faixa_olhos * np.clip((0.075 - np.abs(dx)) / 0.015, 0, 1)
         * np.clip((co[:, 2] - (Z_OLHOS - 0.014)) / 0.006, 0, 1))
    co[:, 1] += (liso - co[:, 1]) * w
    me.vertices.foreach_set("co", co.astype(np.float32).ravel())
    me.update()
    print(f"[forma] olhos/sobrancelhas: {int((w > 0).sum())} vértices puxados para a "
          f"superfície lisa (ajuste com {int(ajuste.sum())} vértices; mexida máx. "
          f"{np.abs((liso - antes[:, 1]) * w).max() * 100:.2f} cm em y)")

    # sombreamento suave de novo (as normais do GLB foram limpas)
    if "sharp_edge" in me.attributes:
        me.attributes.remove(me.attributes["sharp_edge"])
    me.shade_smooth()
    me.set_sharp_from_angle(angle=float(np.radians(80)))
    me.update()
    print(f"[forma] normais: {int(sum(e.use_edge_sharp for e in me.edges))} de {len(me.edges)} "
          f"arestas duras (> 80 graus)")
    mov = np.linalg.norm(ler_co(me) - antes, axis=1)
    print(f"[forma] deslocamento máximo {mov.max() * 100:.2f} cm em {int((mov > 1e-5).sum())} vértices")


# ---------------------------------------------------------------- 2. projeção

def mapa_frente(pos):
    x = FRENTE["olho_x"] + (pos[:, 0] - X_ROSTO) / P["escala_frente_x"]
    y = FRENTE["olho_y"] + (Z_OLHOS - pos[:, 2]) / P["escala_frente_z"]
    return x, y


def mapa_perfil(pos, y_nariz, z_nariz):
    # escala do perfil: nariz e orelha do desenho no nariz e na orelha do modelo
    s = (Y_ORELHA - y_nariz) / (PERFIL["orelha_x"] - PERFIL["nariz_x"])
    sz = (Z_OLHOS - z_nariz) / (PERFIL["nariz_y"] - PERFIL["olho_y"])
    x = PERFIL["nariz_x"] + (pos[:, 1] - y_nariz) / s
    y = PERFIL["olho_y"] + (Z_OLHOS - pos[:, 2]) / sz
    return x, y


def alfa_desenho(folha, x, y, caixa, oval):
    """Cor do desenho e alfa: 1 dentro do oval do rosto (lá os traços pretos de cílios e
    pupilas contam) e onde há cor; 0 no fundo escuro e fora do recorte."""
    fundo = media_ret(folha, (caixa[0] + 2, caixa[1] + 2, caixa[0] + 12, caixa[1] + 12))
    cor = amostrar(folha, x, y)
    d = np.linalg.norm(cor - fundo, axis=1)
    a = np.clip((d - 0.05) / 0.06, 0, 1)
    cx, cy, rx, ry = oval
    e = np.hypot((x - cx) / rx, (y - cy) / ry)
    a = np.maximum(a, np.clip((1.1 - e) / 0.2, 0, 1))
    dentro = (x > caixa[0]) & (x < caixa[2]) & (y > caixa[1]) & (y < caixa[3])
    return cor, a * dentro


def corrigir_pele(cor, ref_desenho, ref_modelo):
    """Puxa a pele do desenho para a do modelo; cores longe da pele (olhos, cabelo) quase
    não mudam."""
    d = np.linalg.norm(cor - ref_desenho, axis=1)
    w = np.exp(-(d / 0.18) ** 2)[:, None] * P["pele_forca"]
    ganho = ref_modelo / np.maximum(ref_desenho, 1e-3)
    return cor * (1 - w) + np.clip(cor * ganho, 0, 1) * w


def projetar(obj, img, folha):
    me = obj.data
    px = pixels(img)
    alt, larg = px.shape[:2]
    faces = faces_rosto(me, px)
    nivel = aneis_borda(me, faces)
    esf = np.clip(nivel / max(P["esfumar_aneis"], 1), 0, 1)
    r, c, pos, nor, _, w_borda = texels(me, faces, larg, alt, esf)
    antiga = px[r, c, :3].copy()

    # pele do modelo: texels do rosto com cor de pele (antes da projeção)
    h, s, v = hsv_cru(antiga)
    pele_m = (h < 40) & (s > 0.12) & (s < 0.6) & (v > 0.45)
    ref_modelo = np.median(antiga[pele_m], axis=0)
    ref_desenho = np.mean([media_ret(folha, r_) for r_ in FRENTE["pele"]], axis=0)
    print(f"[pele] modelo {hexa(ref_modelo)}, desenho {hexa(ref_desenho)} "
          f"({int(pele_m.sum())} texels de pele no rosto)")

    nariz = ponta_nariz(ler_co(me))
    xf, yf = mapa_frente(pos)
    cor_f, a_f = alfa_desenho(folha, xf, yf, FRENTE["caixa"], FRENTE["oval"])
    xp, yp = mapa_perfil(pos, nariz[1], nariz[2])
    cor_p, a_p = alfa_desenho(folha, xp, yp, PERFIL["caixa"], PERFIL["oval"])
    cor_f = corrigir_pele(cor_f, ref_desenho, ref_modelo)
    cor_p = corrigir_pele(cor_p, ref_desenho, ref_modelo)

    # peso pela normal: frente quando a normal aponta para -Y, perfil quando aponta para ±X
    # dobras de pálpebra viradas para cima, para baixo ou para dentro não são frente nem
    # lado: a frente cobre com peso mínimo para não sobrar a textura antiga em lascas
    wp = np.clip((np.abs(nor[:, 0]) - 0.40) / 0.40, 0, 1) * a_p
    wf = np.maximum(np.clip((-nor[:, 1] - 0.30) / 0.45, 0, 1), 0.25 * (1 - wp)) * a_f
    soma = wf + wp
    nova = (cor_f * wf[:, None] + cor_p * wp[:, None]) / np.maximum(soma, 1e-6)[:, None]
    alfa = np.clip(soma * 4, 0, 1) * w_borda
    px[r, c, :3] = antiga * (1 - alfa[:, None]) + nova * alfa[:, None]
    if os.environ.get("KAZE_DEBUG_ALFA"):  # vermelho = textura antiga, azul = perfil
        px[r, c, :3] = np.stack([1 - alfa, wf / np.maximum(soma, 1e-6) * alfa,
                                 wp / np.maximum(soma, 1e-6) * alfa], axis=1)

    occ = ocupacao(me, vizinhas(me, faces), larg, alt)
    mud = alfa > 0.01
    px = espalhar_borda(px, r[mud], c[mud], occ)
    img.pixels.foreach_set(px.ravel())
    print(f"[projeção] {len(faces)} faces, {len(r)} texels; frente {int((wf > 0.5).sum())}, "
          f"perfil {int((wp > 0.5).sum())}, emenda {int(((wf > 0.05) & (wp > 0.05)).sum())}; "
          f"ponta do nariz {np.round(nariz, 4)}")


# ---------------------------------------------------------------- 3. mãos

def corrigir_maos(obj, img):
    me = obj.data
    px = pixels(img)
    alt, larg = px.shape[:2]
    c, _ = v3.centros_normais(me)
    h, s, v = hsv_cru(cores_faces_cru(me, px))
    # mãos (pendem atrás do plano do corpo, ao lado das faixas verdes da calça):
    # semente = faces cor de pele dos dedos; cresce por conectividade sem sair de um raio
    # de 13 cm e sem atravessar a faixa verde da calça (a malha da mão encosta na coxa).
    caixa = (c[:, 2] > 0.5) & (c[:, 2] < 0.78) & (np.abs(c[:, 0]) > 0.10)
    pele = caixa & (h < 40) & (s > 0.15) & (v > 0.25)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    # barreira: faixa verde da calça (faces verdes ligadas às que descem até a canela) e o
    # anel de faces em volta dela
    verde_f = (h > 120) & (h < 200) & (s > 0.3) & (v > 0.08)
    faixa = verde_f & (c[:, 2] > 0.2) & (c[:, 2] < 0.45)
    pilha = list(np.nonzero(faixa)[0])
    while pilha:
        f = bm.faces[int(pilha.pop())]
        for e in f.edges:
            for g in e.link_faces:
                if verde_f[g.index] and not faixa[g.index] and c[g.index, 2] < 0.95:
                    faixa[g.index] = True
                    pilha.append(g.index)
    branco = faixa.copy()
    for i in np.nonzero(faixa)[0]:
        for e in bm.faces[int(i)].edges:
            for g in e.link_faces:
                branco[g.index] = True
    print(f"[mãos] faixa da calça: {int(faixa.sum())} faces (barreira com o anel: {int(branco.sum())})")
    total = 0
    for lado in (-1, 1):
        dedos = pele & (np.sign(c[:, 0]) == lado)
        centro = np.median(c[dedos], axis=0)
        perto = (np.linalg.norm(c - centro, axis=1) < 0.13) & ~branco
        mao = dedos & perto
        pilha = list(np.nonzero(mao)[0])
        while pilha:
            f = bm.faces[int(pilha.pop())]
            for e in f.edges:
                for g in e.link_faces:
                    if perto[g.index] and not mao[g.index]:
                        mao[g.index] = True
                        pilha.append(g.index)
        mn, mx = c[mao].min(axis=0), c[mao].max(axis=0)
        print(f"[mãos] lado {'+' if lado > 0 else '-'}X: centro dos dedos {np.round(centro, 3)}, "
              f"caixa da mão {np.round(mn, 3)} .. {np.round(mx, 3)}")
        total += limpar_verde_faces(me, px, np.nonzero(mao)[0], c)
    bm.free()
    img.pixels.foreach_set(px.ravel())
    return total


def limpar_verde_faces(me, px, faces, centros, margem=3):
    """A UV das mãos tem ilhas minúsculas (faces de 0 a 3 px), então o render amostra os
    pixels em volta delas. Para cada face, o retângulo UV dela + margem (sem os pixels de
    faces de fora) é o 'pedaço'; pixels verdes do pedaço viram a média dos não verdes do
    pedaço ou, se não houver, a cor do pedaço bom mais próximo em 3D."""
    alt, larg = px.shape[:2]
    uv = np.empty(len(me.loops) * 2, dtype=np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) * [larg, alt]
    ini = np.empty(len(me.polygons), dtype=np.int64)
    tot = np.empty(len(me.polygons), dtype=np.int64)
    me.polygons.foreach_get("loop_start", ini)
    me.polygons.foreach_get("loop_total", tot)
    mn = np.minimum.reduceat(uv, ini, axis=0)
    mx = np.maximum.reduceat(uv, ini, axis=0)
    caixas = np.concatenate([np.floor(mn) - margem, np.ceil(mx) + margem], axis=1).astype(int)
    caixas[:, [0, 2]] = np.clip(caixas[:, [0, 2]], 0, larg - 1)
    caixas[:, [1, 3]] = np.clip(caixas[:, [1, 3]], 0, alt - 1)
    # dono de cada pixel perto da mão: rasteriza só as faces cujo retângulo encosta num pedaço
    perto = np.zeros((alt + 1, larg + 1), dtype=np.int32)
    for f in faces:
        x0, y0, x1, y1 = caixas[f]
        perto[y0 + 1:y1 + 2, x0 + 1:x1 + 2] = 1
    integ = perto.cumsum(0).cumsum(1)
    x0, y0, x1, y1 = (np.floor(mn[:, 0]).astype(int).clip(0, larg - 1),
                      np.floor(mn[:, 1]).astype(int).clip(0, alt - 1),
                      np.ceil(mx[:, 0]).astype(int).clip(0, larg - 1),
                      np.ceil(mx[:, 1]).astype(int).clip(0, alt - 1))
    soma = integ[y1 + 1, x1 + 1] - integ[y0, x1 + 1] - integ[y1 + 1, x0] + integ[y0, x0]
    eh_mao = np.zeros(len(me.polygons), dtype=bool)
    eh_mao[faces] = True
    de_fora = np.nonzero((soma > 0) & ~eh_mao)[0]
    ocupado = ocupacao(me, de_fora, larg, alt)

    pedacos, medias, ruins = [], [], 0
    for f in faces:
        x0, y0, x1, y1 = caixas[f]
        sub = px[y0:y1 + 1, x0:x1 + 1, :3]
        livre = ~ocupado[y0:y1 + 1, x0:x1 + 1]
        h, s, v = hsv_cru(sub)
        verde = livre & (h > 90) & (h < 210) & (s > 0.12) & (v > 0.04)
        bom = livre & ~verde
        pedacos.append((f, verde))
        medias.append(sub[bom].mean(axis=0) if bom.sum() >= 2 else None)
        ruins += int(verde.sum())
    com_cor = [i for i, m in enumerate(medias) if m is not None]
    kd = KDTree(len(com_cor))
    for j, i in enumerate(com_cor):
        kd.insert(centros[pedacos[i][0]], j)
    kd.balance()
    for i, (f, verde) in enumerate(pedacos):
        if not verde.any():
            continue
        cor = medias[i]
        if cor is None:
            cor = np.mean([medias[com_cor[j]] for _, j, _ in kd.find_n(centros[f], 3)], axis=0)
        x0, y0, x1, y1 = caixas[f]
        sub = px[y0:y1 + 1, x0:x1 + 1]
        sub[verde, :3] = cor
    print(f"[mãos]   {len(faces)} faces, {ruins} pixels verdes trocados "
          f"({len(faces) - len(com_cor)} pedaços sem cor boa, cor do vizinho 3D)")
    return ruins

# ---------------------------------------------------------------- 4. cabelo

def faces_cabelo(me, img_px):
    c, _ = v3.centros_normais(me)
    h, s, v = hsv_cru(cores_faces_cru(me, img_px))
    # cabelo ~171 de matiz; cachecol ~177 e mais claro (só abaixo de Z_CACHECOL); capuz ~158
    return np.nonzero((h > 163) & (s > 0.5) & (v > 0.12) & (c[:, 2] > 1.2)
                      & ((h < 175) | ((h < 185) & (c[:, 2] > Z_CACHECOL + 0.01))))[0]


def rampa(x, a, b):
    return np.clip((x - a) / (b - a), 0, 1)


def cabelo(obj, img, mat_base, folha):
    me = obj.data
    px = pixels(img)
    alt, larg = px.shape[:2]
    c, _ = v3.centros_normais(me)
    faces = faces_cabelo(me, px)
    pal = paleta(folha)
    claro, escuro = pal[0], pal[1]
    # cor por texel com peso suave (matiz, saturação, brilho) em toda a cabeça e mechas:
    # o cachecol, do mesmo verde na folha, entra junto e não fica em retalhos
    r, cc, *_ = texels(me, np.nonzero(c[:, 2] > 1.2)[0], larg, alt)
    cor = px[r, cc, :3]
    h, s, v = hsv_cru(cor)
    w = (rampa(h, 160, 166) * (1 - rampa(h, 183, 190)) * rampa(s, 0.35, 0.55)
         * rampa(v, 0.10, 0.16))[:, None]
    vmed = np.median(v[w[:, 0] > 0.9])
    # mediana do cabelo no verde claro da paleta; sombras da textura descem até o escuro
    t = np.clip(1.0 + 0.8 * (v - vmed) / vmed, 0.2, 1.1)[:, None]
    nova = np.clip(escuro + (claro - escuro) * t, 0, 1)
    px[r, cc, :3] = cor * (1 - w) + nova * w
    img.pixels.foreach_set(px.ravel())
    verde = w[:, 0] > 0.5

    mat = mat_base.copy()
    mat.name = "cabelo"
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.9
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.1
    mat.roughness, mat.metallic, mat.specular_intensity = 0.9, 0.0, 0.1  # Workbench
    me.materials.append(mat)
    idx = len(me.materials) - 1
    mi = np.zeros(len(me.polygons), dtype=np.int32)
    me.polygons.foreach_get("material_index", mi)
    mi[faces] = idx
    me.polygons.foreach_set("material_index", mi)
    me.update()
    print(f"[cabelo] {len(faces)} faces no material 'cabelo'; {int(verde.sum())} texels "
          f"recoloridos entre {hexa(escuro)} e {hexa(claro)} (1ª e 2ª cor da paleta)")


# ---------------------------------------------------------------- renders

def tile_desenho(folha, caixa, larg, alt):
    x0, y0, x1, y1 = caixa
    gx, gy = np.meshgrid(np.linspace(x0, x1, larg), np.linspace(y1, y0, alt))  # de baixo p/ cima
    cor = amostrar(folha, gx.ravel(), gy.ravel()).reshape(alt, larg, 3)
    return np.concatenate([cor, np.ones((alt, larg, 1), dtype=np.float32)], axis=2)


def comparacao(obj, folha, caminho):
    """Linha de cima: os 6 desenhos; linha de baixo: o modelo no mesmo ângulo e escala."""
    larg, alt = 375, 525  # 1,5x o recorte de 250x350
    cena, cam = v3.preparar_render((larg, alt))
    escala = 350 * P["escala_frente_x"]  # altura do recorte em metros
    co = ler_co(obj.data)
    cab = co[:, 2] > 1.40
    eixo = Vector((X_ROSTO, float((co[cab, 1].min() + co[cab, 1].max()) / 2), 0))
    # centro vertical do recorte (y=845 na folha) no lugar equivalente do modelo
    z_centro = Z_OLHOS + (FRENTE["olho_y"] - 845) * P["escala_frente_x"]
    cima, baixo = [], []
    for i, (_, caixa, (dx, dy)) in enumerate(DESENHOS):
        cima.append(tile_desenho(folha, caixa, larg, alt))
        d = Vector((dx, dy, 0)).normalized()
        baixo.append(v3.foto(cena, cam, eixo + Vector((0, 0, z_centro)), d, escala,
                             caminho + f".{i}.png"))
    sep = np.ones((alt, 4, 4), dtype=np.float32)

    def linha(ts):
        out = []
        for t in ts:
            out += [t, sep]
        return np.concatenate(out[:-1], axis=1)

    hsep = np.ones((4, linha(cima).shape[1], 4), dtype=np.float32)
    # pixels do Blender começam embaixo: o modelo vai primeiro para ficar na linha de baixo
    v3.salvar_png(np.concatenate([linha(baixo), hsep, linha(cima)], axis=0), caminho)


def render_rosto(obj, caminho):
    cena, cam = v3.preparar_render((800, 800))
    alvo = Vector((X_ROSTO, 0, Z_OLHOS - 0.015))
    dirs = [Vector((0, -1, 0)), Vector((0.64, -0.77, 0)).normalized()]
    tiles = [v3.foto(cena, cam, alvo, d, 0.24, caminho + f".{i}.png") for i, d in enumerate(dirs)]
    v3.salvar_png(np.concatenate(tiles, axis=1), caminho)


def render_maos(obj, caminho):
    """Close das duas mãos (frente, fora, costas, dentro), só para conferir."""
    c, _ = v3.centros_normais(obj.data)
    caixa = (c[:, 2] > 0.55) & (c[:, 2] < 0.95) & (np.abs(c[:, 0]) > 0.15)
    cena, cam = v3.preparar_render((500, 500))
    linhas = []
    for lado in (-1, 1):
        alvo = Vector(c[caixa & (np.sign(c[:, 0]) == lado)].mean(axis=0))
        dirs = [Vector((0, -1, 0)), Vector((lado, 0, 0)), Vector((0, 1, 0)), Vector((-lado, 0, 0))]
        linhas.append(np.concatenate([v3.foto(cena, cam, alvo, d, 0.25, caminho + f".{i}.png")
                                      for i, d in enumerate(dirs)], axis=1))
    v3.salvar_png(np.concatenate(linhas, axis=0), caminho)


# ---------------------------------------------------------------- principal

def main():
    a = ler_args()
    entrada = os.path.abspath(a.entrada)
    pasta = os.path.abspath(a.saida_dir) if a.saida_dir else os.path.dirname(entrada)
    os.makedirs(pasta, exist_ok=True)

    obj = pm.importar(entrada)
    me = obj.data
    tris0 = pm.contar_tris(me)
    print(f"[entrada] {entrada}: {tris0} triângulos")
    # o GLB separa os vértices em cada costura da UV (ilhas minúsculas): sem juntar, a
    # malha não tem conectividade (sombreamento facetado, regiões que não crescem)
    pm.mesclar_vertices(obj, 1e-6)
    if pm.contar_tris(me) != tris0:
        print(f"[aviso] mesclar mudou os triângulos: {tris0} -> {pm.contar_tris(me)}")
    mat = me.materials[0]
    img_glb = pm.imagem_cor(mat)
    # cópia da textura numa imagem própria (salva em PNG; o FBX copia e embute ela)
    img = bpy.data.images.new(f"{NOME}_cor", *img_glb.size, alpha=False)
    img.pixels.foreach_set(pixels(img_glb).ravel())
    tex = next(n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image == img_glb)
    tex.image = img
    bpy.data.images.remove(img_glb)
    mat.name = NOME

    folha = pixels(bpy.data.images.load(os.path.abspath(a.folha)))

    ajustar_forma(obj, img)
    projetar(obj, img, folha)
    corrigir_maos(obj, img)
    cabelo(obj, img, mat, folha)

    caminho_cor = os.path.join(pasta, f"{NOME}_cor.png")
    img.filepath_raw = caminho_cor
    img.file_format = "PNG"
    img.save()

    comp = os.path.join(pasta, f"{NOME}_comparacao.png")
    comparacao(obj, folha, comp)
    rosto = os.path.join(pasta, f"{NOME}_rosto.png")
    render_rosto(obj, rosto)
    if a.so_comparar:
        render_maos(obj, os.path.join(pasta, f"{NOME}_maos_debug.png"))
        return

    pm.selecionar([obj])
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    v3.conferir_posicao(obj)
    v3.NOME = NOME
    fbx, glb = v3.exportar(obj, pasta)
    preview = os.path.join(pasta, f"{NOME}_preview.png")
    pm.renderizar(obj, preview)
    tris = pm.contar_tris(obj.data)
    print("\n[resumo]")
    print(f"  triângulos: {tris0} -> {tris}")
    for f in (fbx, glb, caminho_cor, preview, rosto, comp):
        print(f"  {os.path.basename(f)}: {os.path.getsize(f) / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    main()
