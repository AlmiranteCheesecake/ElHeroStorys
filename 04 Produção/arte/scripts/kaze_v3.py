"""Kaze v3: tira as mechas soltas, melhora rosto e cabeça e exporta para o Mixamo.

Uso (Blender em modo background, a partir da raiz do repositório):

    blender -b --python "04 Produção/arte/scripts/kaze_v3.py" -- \
        "04 Produção/arte/modelos-fonte/kaze/kaze_v2.glb" [--saida-dir PASTA]

Entrada: o GLB ORIGINAL de alta resolução (~281 mil triângulos), não o leve.
Reaproveita as funções de preparar_mixamo.py (mesma pasta).

Passos:
 1. Importa, mescla vértices, apaga a bolinha rosa e as peças soltas no ar (como no v2).
 2. Escala para 1,75 m, pés em Z=0, frente para -Y, transformações aplicadas.
 3. Mechas soltas: acha as faces verde-escuras do cabelo abaixo da linha do queixo que
    ficam fora do volume do braço e do tronco (distância até a malha não verde e
    contorno em X por fatia de altura). Peça solta majoritariamente nessas condições sai
    inteira. Fecha os buracos (Fill) e suaviza a emenda. Renderiza antes/depois.
 4. Redução por região: cabeça (do pescoço para cima) ~12 mil triângulos, corpo ~25 mil.
    Decimate (Collapse) por grupo de vértices no mesmo objeto, um grupo de cada vez.
 5. Suaviza de leve a malha do rosto (Smooth com poucas repetições).
 6. UV nova por Smart UV Project; ilhas da cabeça com o dobro da escala; empacota.
 7. Bake da cor do modelo original para o novo (4096x4096), com mais contraste e
    nitidez na região dos olhos e sobrancelhas.
 8. Exporta kaze_v3_mixamo.fbx (Embed Textures, Path Mode Copy) e kaze_v3_leve.glb,
    com kaze_v3_preview.png (frente, lado, costas), kaze_v3_rosto.png (close do rosto)
    e kaze_v3_mechas_antes_depois.png.

Alturas em fração da altura total (medidas no close do rosto do v2):
queixo ~0,81, olhos ~0,83-0,845, sobrancelhas ~0,85, lenço 0,75-0,81.
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preparar_mixamo as pm  # noqa: E402

NOME = "kaze_v3"
ALTURA = 1.75
BOLINHA_ROSA = "0.32,0.11,0.49,0.05,#fce5f3"  # mesma do v2

# alturas (fração da altura)
Z_QUEIXO = 0.80        # mechas: só abaixo disso
Z_MECHAS_MIN = 0.15    # e acima disso (não pega os tênis)
Z_OMBRO = 0.68         # na peça principal, só abaixo do ombro (acima é cabelo do rosto/capuz)
Z_MAOS = 0.55          # pontas grudadas nas luvas ficam abaixo disso
Y_ATRAS = 0.08        # m atrás do plano médio do corpo: pontas das mechas atrás das luvas
Z_PESCOCO = 0.78       # corte cabeça / corpo
Z_ROSTO = (0.805, 0.852)
Z_OLHOS = (0.826, 0.856)

TRIS_CABECA = 12000    # cabeça inteira, incluindo o rosto
TRIS_ROSTO = 3000      # teto do rosto dentro da cabeça; abaixo disso o rosto não é reduzido
TRIS_CORPO = 25000
TAM_TEXTURA = 4096


def ler_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(prog="kaze_v3.py")
    p.add_argument("entrada", help="kaze_v2.glb original (alta resolução)")
    p.add_argument("--saida-dir", default=None, help="pasta de saída (padrão: a da entrada)")
    p.add_argument("--amostras-bake", type=int, default=4)
    return p.parse_args(argv)


# ---------------------------------------------------------------- utilidades

def centros_normais(me):
    n = len(me.polygons)
    c = np.empty(n * 3, dtype=np.float32)
    me.polygons.foreach_get("center", c)
    nr = np.empty(n * 3, dtype=np.float32)
    me.polygons.foreach_get("normal", nr)
    return c.reshape(-1, 3), nr.reshape(-1, 3)


def cores_hsv(me, img):
    pixels, larg, alt = pm.ler_pixels(img)
    cores = pm.cores_faces(me, pixels, larg, alt)
    return pm.hsv(cores)


def verde_cabelo(h, s, v):
    # cabelo/mechas: #11a58f, matiz ~171, bem saturado
    return (np.abs(h - 170) < 20) & (s > 0.5) & (v > 0.25)


def ilhas_faces(bm):
    """Rótulo de peça solta (conectividade por aresta) para cada face."""
    bm.faces.ensure_lookup_table()
    rot = -np.ones(len(bm.faces), dtype=np.int64)
    k = 0
    for f in bm.faces:
        if rot[f.index] >= 0:
            continue
        rot[f.index] = k
        pilha = [f]
        while pilha:
            g = pilha.pop()
            for e in g.edges:
                for f2 in e.link_faces:
                    if rot[f2.index] < 0:
                        rot[f2.index] = k
                        pilha.append(f2)
        k += 1
    return rot


def copiar_objeto(obj, nome):
    novo = obj.copy()
    novo.data = obj.data.copy()
    novo.name = nome
    novo.data.name = nome
    bpy.context.scene.collection.objects.link(novo)
    return novo


def apagar_faces(obj, manter_mask):
    """Deixa no objeto só as faces com manter_mask True (sem fechar nada)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    fora = [bm.faces[i] for i in np.nonzero(~manter_mask)[0]]
    bmesh.ops.delete(bm, geom=fora, context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


# ---------------------------------------------------------------- 3. mechas

def achar_mechas(obj, img):
    me = obj.data
    c, _ = centros_normais(me)
    h, s, v = cores_hsv(me, img)
    verde = verde_cabelo(h, s, v)
    zf = c[:, 2] / ALTURA

    bm = bmesh.new()
    bm.from_mesh(me)
    rot = ilhas_faces(bm)
    bm.free()
    cont = np.bincount(rot)
    principal = int(np.argmax(cont))

    # volume do corpo = vértices das faces NÃO verdes da peça principal (braço, mão, jaqueta, calça)
    corpo = (rot == principal) & ~verde
    kd = KDTree(int(corpo.sum()))
    for i, p in enumerate(c[corpo]):
        kd.insert(p, i)
    kd.balance()
    dist = np.array([kd.find(p)[2] for p in c])

    # contorno em X do corpo não verde por fatia de 2% da altura
    fat = np.clip((zf / 0.02).astype(int), 0, 50)
    xmin = np.full(51, np.inf)
    xmax = np.full(51, -np.inf)
    for f in np.unique(fat[corpo]):
        xs = c[corpo & (fat == f), 0]
        xmin[f], xmax[f] = xs.min(), xs.max()
    margem = 0.01 * ALTURA
    fora_x = (c[:, 0] < xmin[fat] - margem) | (c[:, 0] > xmax[fat] + margem)

    faixa = (zf > Z_MECHAS_MIN) & (zf < Z_QUEIXO)
    longe = dist > 0.015 * ALTURA  # ~2,6 cm do volume do braço/tronco
    candidata = verde & faixa & (longe | fora_x)

    apagar = np.zeros(len(c), dtype=bool)
    print("[mechas] peças candidatas:")
    for p in np.unique(rot[candidata]):
        m = rot == p
        if p == principal:
            # dentro da peça principal: só o que está fora do contorno em X E longe do corpo
            sel = m & verde & faixa & longe & fora_x
            if sel.any():
                print(f"  peça principal: {int(sel.sum())} faces verdes fora do contorno, "
                      f"z {zf[sel].min():.2f}..{zf[sel].max():.2f}, "
                      f"x {c[sel, 0].min():.3f}..{c[sel, 0].max():.3f} m")
            sel &= zf < Z_OMBRO  # perto do rosto é o cabelo da cabeça, não mecha
            apagar |= sel
            print(f"  peça principal: {int(sel.sum())} faces apagadas (abaixo dos ombros)")
            continue
        frac_verde = verde[m].mean()
        frac_cand = candidata[m].mean()
        zmax = zf[m].max()
        comprida = zmax - zf[m].min() > 0.15  # ombro até o joelho
        ok = frac_verde > 0.9 and zmax < Z_QUEIXO and frac_cand > 0.3 and comprida
        print(f"  peça {p}: {int(m.sum())} faces, verde {frac_verde:.0%}, fora {frac_cand:.0%}, "
              f"x {c[m, 0].min():.3f}..{c[m, 0].max():.3f} m, z {zf[m].min():.2f}..{zmax:.2f} "
              f"-> {'APAGAR' if ok else 'manter'}")
        if ok:
            apagar |= m

    # pontas das mechas grudadas atrás das luvas: componentes só de faces verdes, dentro da
    # peça principal, abaixo do ombro e bem atrás do plano do corpo (as faixas verdes da
    # calça ficam nas laterais, perto de y=0, e não entram)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    cand = (rot == principal) & verde & faixa & (zf < Z_MAOS)  # acima disso é o capuz
    meio = (rot == principal) & ~verde & (zf > 0.3) & (zf < 0.55)
    y_ref = float(np.median(c[meio, 1]))
    comp = -np.ones(len(c), dtype=np.int64)
    n = 0
    for i in np.nonzero(cand)[0]:
        if comp[i] >= 0:
            continue
        comp[i] = n
        pilha = [bm.faces[i]]
        while pilha:
            f = pilha.pop()
            for e in f.edges:
                for g in e.link_faces:
                    if cand[g.index] and comp[g.index] < 0:
                        comp[g.index] = n
                        pilha.append(g)
        n += 1
    # verde mais escuro/menos saturado (sombra e pontas das mechas), para crescer a seleção
    verde_escuro = (np.abs(h - 170) < 35) & (s > 0.2) & (v > 0.05)
    for q in range(n):
        m = comp == q
        if m.sum() < 20:
            continue
        y_med = float(c[m, 1].mean())
        atras = y_med > y_ref + Y_ATRAS
        if atras:
            # cresce para faces vizinhas verde-escuras ainda atrás do corpo e perto da ponta
            mn_c, mx_c = c[m].min(axis=0) - 0.015, c[m].max(axis=0) + 0.015
            perto = np.all((c >= mn_c) & (c <= mx_c), axis=1)
            pode = (rot == principal) & verde_escuro & perto & (c[:, 1] > y_ref + 0.05)
            sel = m.copy()
            borda = list(np.nonzero(m)[0])
            while borda:
                nova = []
                for i in borda:
                    for e in bm.faces[i].edges:
                        for g in e.link_faces:
                            j = g.index
                            if pode[j] and not sel[j]:
                                sel[j] = True
                                nova.append(j)
                borda = nova
            print(f"  ponta atrás da mão: +{int(sel.sum() - m.sum())} faces verde-escuras vizinhas")
            m = sel
            apagar |= m
        print(f"  verde na peça principal: {int(m.sum())} faces, y médio {y_med:.3f} m "
              f"(corpo {y_ref:.3f}), z {zf[m].min():.2f}..{zf[m].max():.2f}, "
              f"x {c[m, 0].min():.3f}..{c[m, 0].max():.3f} -> {'APAGAR (ponta atrás da mão)' if atras else 'manter'}")
    bm.free()
    nao_verde = int((apagar & ~verde).sum())
    do_corpo = int((apagar & (rot == principal)).sum())
    nv_corpo = int((apagar & ~verde_escuro & (rot == principal)).sum())
    print(f"[mechas] {int(apagar.sum())} faces marcadas; {do_corpo} da peça principal "
          f"(pontas verdes grudadas), das quais {nv_corpo} sem nenhum tom de verde "
          f"(braço/mão/jaqueta); "
          f"{nao_verde} com amostra de cor fora do verde-cabelo no total (brilhos das mechas soltas)")
    return apagar


def lacos_de_borda(bordas):
    """Separa as arestas de borda em laços fechados (lista de vértices em ordem)."""
    viz = {}
    for e in bordas:
        a, b = e.verts
        viz.setdefault(a, []).append(b)
        viz.setdefault(b, []).append(a)
    usadas, laços, sobras = set(), [], 0
    for ini in viz:
        if ini in usadas:
            continue
        laço, ant, atual = [ini], None, ini
        usadas.add(ini)
        while True:
            prox = [w for w in viz[atual] if w != ant]
            if not prox:
                break
            if ini in prox and len(laço) > 2:
                laços.append(laço)
                break
            prox = [w for w in prox if w not in usadas]
            if not prox:
                break
            ant, atual = atual, prox[0]
            laço.append(atual)
            usadas.add(atual)
        if not laços or laços[-1] is not laço:
            sobras += len(laço)
    return laços, sobras


def fechar_laco(bm, laço):
    """Fill no buraco; se não der (laço torto), leque a partir de um vértice no centro."""
    if len(laço) <= 4:
        try:
            return [bm.faces.new(laço)]
        except ValueError:
            return []
    centro = sum((v.co for v in laço), Vector()) / len(laço)
    meio = bm.verts.new(centro)
    novas = []
    for a, b in zip(laço, laço[1:] + laço[:1]):
        try:
            novas.append(bm.faces.new((b, a, meio)))
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=novas)
    return novas


def tirar_mechas(obj, apagar):
    """Separa as mechas num objeto à parte (para o antes/depois), fecha buracos e suaviza."""
    mechas = copiar_objeto(obj, "mechas_apagadas")
    apagar_faces(mechas, apagar)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    bm.verts.ensure_lookup_table()
    fora = [bm.faces[i] for i in np.nonzero(apagar)[0]]
    borda = {v for f in fora for v in f.verts
             if any(not apagar[g.index] for g in v.link_faces)}
    bmesh.ops.delete(bm, geom=fora, context="FACES")
    bordas = [e for e in bm.edges if e.is_boundary and e.verts[0] in borda and e.verts[1] in borda]
    if bordas:
        laços, sobras = lacos_de_borda(bordas)
        novas = []
        for laço in laços:
            novas += fechar_laco(bm, laço)
        bmesh.ops.triangulate(bm, faces=[f for f in novas if f.is_valid and len(f.verts) > 3])
        emenda = {v for e in bordas if e.is_valid for v in e.verts}
        emenda |= {v for f in novas if f.is_valid for v in f.verts}
        anel = emenda | {w for v in emenda for e in v.link_edges for w in e.verts}
        for _ in range(3):
            bmesh.ops.smooth_vert(bm, verts=list(anel), factor=0.5,
                                  use_axis_x=True, use_axis_y=True, use_axis_z=True)
        print(f"[mechas] {len(bordas)} arestas de borda abertas em {len(laços)} buracos; "
              f"{len(novas)} faces de preenchimento; {sobras} arestas soltas sem laço")
    else:
        print("[mechas] nenhum buraco aberto: as mechas eram peças separadas do corpo")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    return mechas


# ---------------------------------------------------------------- render

def preparar_render(tam=(600, 1000), luz="STUDIO"):
    cena = bpy.context.scene
    cena.render.engine = "BLENDER_WORKBENCH"
    cena.display.shading.light = luz
    cena.display.shading.color_type = "TEXTURE"
    cena.render.resolution_x, cena.render.resolution_y = tam
    cena.render.resolution_percentage = 100
    cena.render.film_transparent = False
    if cena.world is None:
        cena.world = bpy.data.worlds.new("Mundo")
    cena.world.color = (0.18, 0.18, 0.2)
    cam = cena.camera
    if cam is None:
        dados = bpy.data.cameras.new("CamV3")
        dados.type = "ORTHO"
        cam = bpy.data.objects.new("CamV3", dados)
        cena.collection.objects.link(cam)
        cena.camera = cam
    return cena, cam


def foto(cena, cam, alvo, direcao, escala, tmp):
    cam.data.ortho_scale = escala
    cam.location = alvo + direcao * 5
    cam.rotation_euler = (-direcao).to_track_quat("-Z", "Y").to_euler()
    cena.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(tmp)
    px = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
    im.pixels.foreach_get(px)
    arr = px.reshape(im.size[1], im.size[0], 4)
    bpy.data.images.remove(im)
    os.remove(tmp)
    return arr


def salvar_png(arr, caminho):
    out = bpy.data.images.new(os.path.basename(caminho), arr.shape[1], arr.shape[0], alpha=True)
    out.pixels.foreach_set(arr.astype(np.float32).ravel())
    out.filepath_raw = caminho
    out.file_format = "PNG"
    out.save()
    bpy.data.images.remove(out)
    print(f"[render] {caminho}")


VISTAS = [("frente", Vector((0, -1, 0))), ("lado", Vector((1, 0, 0))), ("costas", Vector((0, 1, 0)))]


def render_antes_depois(corpo, mechas, caminho):
    cena, cam = preparar_render((500, 900))
    alvo = Vector((0, 0, ALTURA / 2))
    linhas = []
    for visiveis in ([corpo, mechas], [corpo], [mechas]):
        for o in (corpo, mechas):
            o.hide_render = o not in visiveis
        tiles = [foto(cena, cam, alvo, d, ALTURA * 1.08, caminho + f".{n}.png") for n, d in VISTAS]
        linhas.append(np.concatenate(tiles, axis=1))
    # close das mãos (costas): antes, depois e depois visto de lado
    cena.render.resolution_x = cena.render.resolution_y = 500
    mao = Vector((0.04, 0, 0.43 * ALTURA))
    costas, lado = Vector((0, 1, 0)), Vector((1, 0, 0))
    corpo.hide_render = mechas.hide_render = False
    close =[foto(cena, cam, mao, costas, 0.75, caminho + ".c0.png")]
    mechas.hide_render = True
    close += [foto(cena, cam, mao, costas, 0.75, caminho + ".c1.png"),
              foto(cena, cam, mao, lado, 0.75, caminho + ".c2.png")]
    linhas.append(np.concatenate(close, axis=1))
    for o in (corpo, mechas):
        o.hide_render = False
    # de cima para baixo: antes, depois, só o que foi apagado, close das mãos
    # (pixels do Blender começam embaixo, por isso a ordem invertida)
    sep = np.ones((6, linhas[0].shape[1], 4), dtype=np.float32)
    salvar_png(np.concatenate([linhas[3], sep, linhas[2], sep, linhas[1], sep, linhas[0]], axis=0),
               caminho)


def render_rosto(obj, caminho, z_rosto, x_rosto):
    cena, cam = preparar_render((700, 700))
    alvo = Vector((x_rosto, 0, z_rosto))
    dirs = [Vector((0, -1, 0)), Vector((0.7, -0.7, 0)).normalized(), Vector((-0.7, -0.7, 0)).normalized()]
    tiles = [foto(cena, cam, alvo, d, 0.30, caminho + f".{i}.png") for i, d in enumerate(dirs)]
    salvar_png(np.concatenate(tiles, axis=1), caminho)


# ---------------------------------------------------------------- 4. decimate por região

CORPO, CABECA, ROSTO = 0, 1, 2
NOMES_REGIAO = {CORPO: "corpo", CABECA: "cabeca", ROSTO: "rosto"}


def rotulos(obj, img):
    """Região de cada face: corpo (abaixo do pescoço), cabeça e, dentro dela, o rosto."""
    c, _ = centros_normais(obj.data)
    rot = np.where(c[:, 2] / ALTURA >= Z_PESCOCO, CABECA, CORPO)
    rosto, _ = regiao_rosto(obj, img)
    rot[rosto] = ROSTO
    return rot


def contar(me, rot):
    tris = np.empty(len(me.polygons), dtype=np.int64)
    me.polygons.foreach_get("loop_total", tris)
    tris -= 2
    return {r: int(tris[rot == r].sum()) for r in NOMES_REGIAO}


def decimar_regiao(obj, img, regiao, meta):
    """Decimate Collapse com grupo de vértices: fora do grupo o peso é 0 e, com fator 1000,
    as arestas dali ficam caríssimas de colapsar; só a região do grupo é reduzida."""
    me = obj.data
    rot = rotulos(obj, img)
    antes = contar(me, rot)
    nome = NOMES_REGIAO[regiao]
    vs = sorted({v for p, r in zip(me.polygons, rot) if r == regiao for v in p.vertices})
    for g in list(obj.vertex_groups):
        obj.vertex_groups.remove(g)
    obj.vertex_groups.new(name=nome).add(vs, 1.0, "REPLACE")
    total = sum(antes.values())
    mod = obj.modifiers.new("Decimate_" + nome, "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.use_collapse_triangulate = True
    mod.vertex_group = nome
    mod.vertex_group_factor = 1000.0
    mod.ratio = min(1.0, (total - antes[regiao] + meta) / total)
    pm.selecionar([obj])
    bpy.ops.object.modifier_apply(modifier=mod.name)
    depois = contar(me, rotulos(obj, img))
    print(f"[decimate] {nome}: " + ", ".join(
        f"{NOMES_REGIAO[r]} {antes[r]} -> {depois[r]}" for r in NOMES_REGIAO))


def reduzir_por_regiao(obj, img):
    # triangula antes para a contagem por região bater com a do modificador
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()
    decimar_regiao(obj, img, CORPO, TRIS_CORPO)
    # o rosto do original é pequeno (menos que TRIS_ROSTO): fica inteiro e o resto da
    # cabeça leva o que sobra dos 12 mil
    rosto = contar(obj.data, rotulos(obj, img))[ROSTO]
    decimar_regiao(obj, img, CABECA, TRIS_CABECA - min(rosto, TRIS_ROSTO))
    if contar(obj.data, rotulos(obj, img))[ROSTO] > TRIS_ROSTO:
        decimar_regiao(obj, img, ROSTO, TRIS_ROSTO)
    for g in list(obj.vertex_groups):
        obj.vertex_groups.remove(g)
    obj.data.validate()


def contar_regioes(me):
    """(cabeça com rosto, corpo) pela altura do centro de cada face."""
    c, _ = centros_normais(me)
    tris = np.empty(len(me.polygons), dtype=np.int64)
    me.polygons.foreach_get("loop_total", tris)
    tris -= 2
    cab = c[:, 2] / ALTURA >= Z_PESCOCO
    return int(tris[cab].sum()), int(tris[~cab].sum())


def ajustar_altura(baixo, outros):
    """Depois do decimate e do Smooth a caixa muda um pouco: volta para 1,75 m e pés em Z=0,
    aplicando a mesma transformação nos outros objetos (o modelo alto do bake)."""
    me = baixo.data
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    zmin, zmax = co[:, 2].min(), co[:, 2].max()
    s = ALTURA / float(zmax - zmin)
    pes = co[co[:, 2] < zmin + 0.05 * (zmax - zmin)]
    cx = (pes[:, 0].min() + pes[:, 0].max()) / 2
    cy = (pes[:, 1].min() + pes[:, 1].max()) / 2
    m = Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, -zmin))
    for o in [baixo] + outros:
        o.data.transform(m)
        o.data.update()
    print(f"[posição] ajuste depois do decimate: escala x{s:.5f}, desloc. "
          f"({-cx:.4f}, {-cy:.4f}, {-zmin:.4f})")


# ---------------------------------------------------------------- 5. rosto

def regiao_rosto(obj, img):
    """Faces de pele do rosto (frente da cabeça, entre queixo e sobrancelhas)."""
    me = obj.data
    c, nr = centros_normais(me)
    h, s, v = cores_hsv(me, img)
    zf = c[:, 2] / ALTURA
    cab = zf >= Z_PESCOCO
    y_meio = np.median(c[cab, 1])
    cand = ((zf > Z_ROSTO[0]) & (zf < Z_ROSTO[1]) & (nr[:, 1] < -0.15)
            & (c[:, 1] < y_meio) & ~verde_cabelo(h, s, v))
    # maior pedaço conectado entre as candidatas
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    rot = -np.ones(len(c), dtype=np.int64)
    k = 0
    for i in np.nonzero(cand)[0]:
        if rot[i] >= 0:
            continue
        rot[i] = k
        pilha = [bm.faces[i]]
        while pilha:
            f = pilha.pop()
            for e in f.edges:
                for g in e.link_faces:
                    if cand[g.index] and rot[g.index] < 0:
                        rot[g.index] = k
                        pilha.append(g)
        k += 1
    bm.free()
    if k == 0:
        return cand, c
    maior = np.argmax(np.bincount(rot[rot >= 0]))
    return rot == maior, c


def suavizar_rosto(obj, rosto):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    faces = [bm.faces[i] for i in np.nonzero(rosto)[0]]
    vs = {v for f in faces for v in f.verts}
    # borda da região fica parada para não abrir degrau com o resto da cabeça
    dentro = [v for v in vs if all(rosto[f.index] for f in v.link_faces)]
    for _ in range(3):
        bmesh.ops.smooth_vert(bm, verts=dentro, factor=0.4,
                              use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    print(f"[rosto] {len(faces)} faces, {len(dentro)} vértices suavizados (factor 0.4, 3 repetições)")


# ---------------------------------------------------------------- 6. UV

def uv_nova(obj):
    me = obj.data
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name="UVMap")
    pm.selecionar([obj])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.002,
                             area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # ilhas: faces ligadas por aresta com a mesma UV dos dois lados
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    uv = bm.loops.layers.uv.active
    pai = list(range(len(bm.faces)))

    def raiz(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]
            i = pai[i]
        return i

    for e in bm.edges:
        if len(e.link_loops) != 2:
            continue
        l1, l2 = e.link_loops
        # UV de cada vértice da aresta nas duas faces (vale para qualquer orientação)
        u1 = {l1.vert: l1[uv].uv, l1.link_loop_next.vert: l1.link_loop_next[uv].uv}
        u2 = {l2.vert: l2[uv].uv, l2.link_loop_next.vert: l2.link_loop_next[uv].uv}
        if all((u1[v] - u2[v]).length < 1e-5 for v in e.verts if v in u1 and v in u2):
            pai[raiz(l1.face.index)] = raiz(l2.face.index)
    ilha = np.array([raiz(i) for i in range(len(bm.faces))])
    zf = np.array([f.calc_center_median().z for f in bm.faces]) / ALTURA
    cab = zf >= Z_PESCOCO
    n_cab = 0
    for i in np.unique(ilha):
        m = np.nonzero(ilha == i)[0]
        if cab[m].mean() <= 0.5:
            continue
        n_cab += 1
        loops = [l for j in m for l in bm.faces[j].loops]
        pts = np.array([l[uv].uv[:] for l in loops])
        meio = (pts.min(axis=0) + pts.max(axis=0)) / 2
        for l in loops:
            l[uv].uv = meio + (np.array(l[uv].uv[:]) - meio) * 2.0
    bm.to_mesh(me)
    bm.free()
    print(f"[uv] {len(np.unique(ilha))} ilhas; {n_cab} da cabeça com escala x2")

    bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, margin=0.002)
    bpy.ops.object.mode_set(mode="OBJECT")
    return ilha


# ---------------------------------------------------------------- 7. bake

def bake_cor(alto, baixo, caminho, amostras):
    img = bpy.data.images.new(f"{NOME}_cor", TAM_TEXTURA, TAM_TEXTURA, alpha=False)
    mat = bpy.data.materials.new(NOME)
    if not mat.node_tree:  # Blender < 5 ainda precisa ligar os nós
        mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.55
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.nodes.active = tex
    baixo.data.materials.clear()
    baixo.data.materials.append(mat)

    cena = bpy.context.scene
    cena.render.engine = "CYCLES"
    cena.cycles.device = "CPU"
    cena.cycles.samples = amostras
    b = cena.render.bake
    b.use_selected_to_active = True
    b.use_cage = False
    b.cage_extrusion = 0.01
    b.max_ray_distance = 0.03
    b.margin = 16
    b.use_pass_direct = False
    b.use_pass_indirect = False
    b.use_pass_color = True
    pm.selecionar([alto, baixo], ativo=baixo)
    print(f"[bake] cor {TAM_TEXTURA}x{TAM_TEXTURA}, {amostras} amostras...")
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_selected_to_active=True,
                        cage_extrusion=0.01, max_ray_distance=0.03, margin=16)
    img.filepath_raw = caminho
    img.file_format = "PNG"
    img.save()
    return img


def borrar(a, sigma):
    r = max(1, int(3 * sigma))
    k = np.exp(-(np.arange(-r, r + 1) ** 2) / (2 * sigma * sigma))
    k /= k.sum()
    p = np.pad(a, ((r, r), (r, r), (0, 0)), mode="edge")
    tmp = sum(k[i] * p[i:i + a.shape[0], :, :] for i in range(2 * r + 1))
    return sum(k[i] * tmp[:, i:i + a.shape[1], :] for i in range(2 * r + 1))


def realcar_olhos(obj, img, olhos):
    """Mais contraste local e nitidez na textura onde ficam olhos e sobrancelhas."""
    me = obj.data
    larg, alt = img.size
    px = np.empty(larg * alt * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(alt, larg, 4)
    uv = np.empty(len(me.loops) * 2, dtype=np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) * [larg, alt]

    # máscara: rasteriza os triângulos dos olhos na UV
    mask = np.zeros((alt, larg), dtype=np.float32)
    for i in np.nonzero(olhos)[0]:
        p = me.polygons[i]
        tri = uv[list(p.loop_indices)]
        x0, y0 = np.floor(tri.min(axis=0)).astype(int) - 1
        x1, y1 = np.ceil(tri.max(axis=0)).astype(int) + 1
        x0, y0 = max(x0, 0), max(y0, 0)
        x1, y1 = min(x1, larg - 1), min(y1, alt - 1)
        if x1 < x0 or y1 < y0:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        dentro = np.zeros(gx.shape, dtype=bool)
        for k in range(1, len(tri) - 1):  # leque de triângulos
            a, b, c = tri[0], tri[k], tri[k + 1]
            d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-12:
                continue
            l1 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / d
            l2 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / d
            dentro |= (l1 >= -0.02) & (l2 >= -0.02) & (1 - l1 - l2 >= -0.02)
        mask[y0:y1 + 1, x0:x1 + 1] = np.maximum(mask[y0:y1 + 1, x0:x1 + 1], dentro)
    if not mask.any():
        print("[olhos] máscara vazia; nada feito")
        return
    # processa cada mancha da máscara separada (as ilhas ficam espalhadas pela UV):
    # agrupa em blocos de 64 px e junta blocos vizinhos
    B, pad = 64, 40
    blocos = mask.reshape(alt // B, B, larg // B, B).max(axis=(1, 3)) > 0
    vistos = np.zeros_like(blocos)
    areas = []
    for by, bx in zip(*np.nonzero(blocos)):
        if vistos[by, bx]:
            continue
        pilha, grupo = [(by, bx)], []
        vistos[by, bx] = True
        while pilha:
            y, x = pilha.pop()
            grupo.append((y, x))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < blocos.shape[0] and 0 <= xx < blocos.shape[1] \
                            and blocos[yy, xx] and not vistos[yy, xx]:
                        vistos[yy, xx] = True
                        pilha.append((yy, xx))
        g = np.array(grupo)
        y0, y1 = max(g[:, 0].min() * B - pad, 0), min((g[:, 0].max() + 1) * B + pad, alt)
        x0, x1 = max(g[:, 1].min() * B - pad, 0), min((g[:, 1].max() + 1) * B + pad, larg)
        rgb = px[y0:y1, x0:x1, :3].copy()
        m = borrar(mask[y0:y1, x0:x1, None], 2.0)  # borda suave
        m = np.clip(m * 1.5, 0, 1)
        media = borrar(rgb, 10.0)
        contraste = media + (rgb - media) * 1.3
        nitido = contraste + 0.9 * (contraste - borrar(contraste, 1.0))
        px[y0:y1, x0:x1, :3] = rgb * (1 - m) + np.clip(nitido, 0, 1) * m
        areas.append((x1 - x0) * (y1 - y0))
    img.pixels.foreach_set(px.ravel())
    img.save()
    print(f"[olhos] {int(olhos.sum())} faces; {int(mask.sum())} pixels realçados em "
          f"{len(areas)} manchas da UV (contraste local x1.3, nitidez 0.9)")


# ---------------------------------------------------------------- 8. exportar

def exportar(obj, pasta):
    obj.name = NOME
    obj.data.name = NOME
    pm.selecionar([obj])
    fbx = os.path.join(pasta, f"{NOME}_mixamo.fbx")
    bpy.ops.export_scene.fbx(
        filepath=fbx, use_selection=True, object_types={"MESH"},
        global_scale=1.0, apply_unit_scale=True, apply_scale_options="FBX_SCALE_NONE",
        bake_space_transform=True, axis_forward="-Z", axis_up="Y",
        path_mode="COPY", embed_textures=True, mesh_smooth_type="FACE",
    )
    glb = os.path.join(pasta, f"{NOME}_leve.glb")
    # JPEG dentro do GLB: mesma resolução 4096, arquivo bem mais leve para o navegador
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True,
                              export_image_format="JPEG", export_image_quality=92)
    return fbx, glb


def conferir_posicao(obj):
    mn, mx = pm.caixa(obj)
    print(f"[posição] altura {mx[2] - mn[2]:.4f} m; pés em Z={mn[2]:.4f}; "
          f"caixa min {np.round(mn, 3)} max {np.round(mx, 3)}; "
          f"loc {tuple(obj.location)} rot {tuple(obj.rotation_euler)} esc {tuple(obj.scale)}")


# ---------------------------------------------------------------- principal

def main():
    a = ler_args()
    entrada = os.path.abspath(a.entrada)
    pasta = os.path.abspath(a.saida_dir) if a.saida_dir else os.path.dirname(entrada)

    # 1-2. limpeza do v2 e posição
    obj = pm.importar(entrada)
    print(f"[entrada] {entrada}: {pm.contar_tris(obj.data)} triângulos")
    pm.mesclar_vertices(obj, 1e-5)
    pm.apagar_cor(obj, [BOLINHA_ROSA])
    obj = pm.limpar_partes(obj, 0.002, 0.005, False)
    pm.posicionar(obj, ALTURA, 0.0)
    img_original = pm.imagem_cor(obj.data.materials[0])

    # 3. mechas
    apagar = achar_mechas(obj, img_original)
    mechas = tirar_mechas(obj, apagar)
    render_antes_depois(obj, mechas, os.path.join(pasta, f"{NOME}_mechas_antes_depois.png"))
    bpy.data.objects.remove(mechas)
    pm.posicionar(obj, ALTURA, 0.0)  # garante 1,75 m / pés em Z=0 depois do corte
    alto = obj
    alto.name = "kaze_alto"
    print(f"[alto] {pm.contar_tris(alto.data)} triângulos sem as mechas")

    # 4-5. malha nova
    baixo = copiar_objeto(alto, NOME)
    reduzir_por_regiao(baixo, img_original)
    rosto, centros = regiao_rosto(baixo, img_original)
    suavizar_rosto(baixo, rosto)
    ajustar_altura(baixo, [alto])
    # sombreamento suave, com arestas vivas só acima de 50 graus (pontas do cabelo, tênis)
    pm.selecionar([baixo])
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50))
    conferir_posicao(baixo)

    # 6-7. UV e textura
    uv_nova(baixo)
    caminho_cor = os.path.join(pasta, f"{NOME}_cor.png")
    img = bake_cor(alto, baixo, caminho_cor, a.amostras_bake)
    rosto, centros = regiao_rosto(baixo, img)
    zf = centros[:, 2] / ALTURA
    olhos = rosto & (zf > Z_OLHOS[0]) & (zf < Z_OLHOS[1])
    # sobrancelhas são escuras e podem ter ficado fora da "pele": pega a faixa inteira da frente
    _, nr = centros_normais(baixo.data)
    xr = centros[rosto, 0]
    y_rosto = np.median(centros[rosto, 1])
    olhos |= ((zf > Z_OLHOS[0]) & (zf < Z_OLHOS[1]) & (nr[:, 1] < -0.2)
              & (centros[:, 0] > xr.min()) & (centros[:, 0] < xr.max())
              & (centros[:, 1] < y_rosto + 0.02))
    realcar_olhos(baixo, img, olhos)
    bpy.data.objects.remove(alto)

    # 8. exportar e previews
    conferir_posicao(baixo)
    fbx, glb = exportar(baixo, pasta)
    preview = os.path.join(pasta, f"{NOME}_preview.png")
    pm.renderizar(baixo, preview)
    z_rosto = float(np.median(centros[rosto, 2]))
    x_rosto = float(np.median(centros[rosto, 0]))
    render_rosto(baixo, os.path.join(pasta, f"{NOME}_rosto.png"), z_rosto, x_rosto)

    cab, corp = contar_regioes(baixo.data)
    print("\n[resumo]")
    print(f"  triângulos finais: {pm.contar_tris(baixo.data)} (cabeça {cab}, corpo {corp})")
    for f in (fbx, glb, caminho_cor, preview):
        print(f"  {os.path.basename(f)}: {os.path.getsize(f) / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    main()
