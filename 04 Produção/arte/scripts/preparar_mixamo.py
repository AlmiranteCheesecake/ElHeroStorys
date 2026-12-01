"""Prepara um modelo gerado por IA (GLB do TRELLIS etc.) para subir no Mixamo.

Uso (Blender em modo background):

    blender -b --python preparar_mixamo.py -- ENTRADA.glb [--altura 1.75] [--tris 30000]
            [--min-frac 0.002] [--dist-max 0.005] [--rotacao-z 0]
            [--apagar-cor X,Y,Z,RAIO,#RRGGBB] [--saida-dir PASTA] [--so-listar]

Passos:
 1. Importa o GLB, mescla vértices duplicados, separa as partes soltas e apaga
    as peças pequenas (menos de --min-frac dos triângulos) e soltas no ar (mais longe
    do corpo que --dist-max da altura). Lista o que apagou. Objetos grudados no corpo
    (ex.: a bolinha rosa na mão do Kaze) saem com --apagar-cor.
 2. Escala para --altura metros, pés em Z=0, origem entre os pés, frente para -Y
    (gire com --rotacao-z se o modelo vier virado) e aplica as transformações.
 3. Reduz para cerca de --tris triângulos com Decimate (Collapse) e junta tudo em 1 objeto.
 4. Converte as texturas para PNG 2048x2048.
 5. Exporta <nome>_mixamo.fbx (texturas embutidas) e <nome>_leve.glb.
 6. Renderiza <nome>_leve_preview.png (frente, lado e costas).

--so-listar faz só o passo 1 e mostra o que seria apagado, sem salvar nada.
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

TAM_TEXTURA = 2048


def ler_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(prog="preparar_mixamo.py")
    p.add_argument("entrada", help="arquivo .glb/.gltf de entrada")
    p.add_argument("--altura", type=float, default=1.75, help="altura final em metros")
    p.add_argument("--tris", type=int, default=30000, help="meta de triângulos")
    p.add_argument("--min-frac", type=float, default=0.002,
                   help="só peças com menos que essa fração dos triângulos podem ser apagadas")
    p.add_argument("--dist-max", type=float, default=0.005,
                   help="peças pequenas mais longe do corpo que isso (fração da altura) são apagadas")
    p.add_argument("--apagar-cor", action="append", default=[], metavar="X,Y,Z,RAIO,#RRGGBB",
                   help="apaga faces dessa cor (matiz parecido) dentro da esfera; X,Y,Z e RAIO em "
                        "fração da altura, medidos do canto mínimo da caixa (como na listagem). "
                        "Pode repetir. Ex.: 0.32,0.11,0.49,0.05,#fce5f3 (bolinha rosa do Kaze)")
    p.add_argument("--merge-dist", type=float, default=1e-5,
                   help="distância para mesclar vértices (relativa à altura original)")
    p.add_argument("--rotacao-z", type=float, default=0.0,
                   help="graus para girar em Z se o personagem não olhar para -Y")
    p.add_argument("--saida-dir", default=None, help="pasta de saída (padrão: a da entrada)")
    p.add_argument("--so-listar", action="store_true",
                   help="só lista as partes soltas e o que seria apagado")
    return p.parse_args(argv)


def contar_tris(me):
    return sum(len(p.vertices) - 2 for p in me.polygons)


def caixa(obj):
    co = np.empty(len(obj.data.vertices) * 3, dtype=np.float32)
    obj.data.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    return co.min(axis=0), co.max(axis=0)


def imagem_cor(mat):
    """Imagem ligada ao Base Color do Principled BSDF."""
    if not mat or not mat.node_tree:
        return None
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            ent = n.inputs["Base Color"]
            if ent.is_linked and ent.links[0].from_node.type == "TEX_IMAGE":
                return ent.links[0].from_node.image
    return None


def para_srgb(rgb):
    return np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(np.maximum(rgb, 0), 1 / 2.4) - 0.055)


def ler_pixels(img):
    if img is None:
        return None, 0, 0
    larg, alt = img.size
    pixels = np.empty(larg * alt * 4, dtype=np.float32)
    img.pixels.foreach_get(pixels)
    return pixels.reshape(alt, larg, 4), larg, alt


def cores_faces(me, pixels, larg, alt):
    """Cor sRGB da textura no centro (em UV) de cada face."""
    n = len(me.polygons)
    uv = np.empty(len(me.loops) * 2, dtype=np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    ini = np.empty(n, dtype=np.int64)
    tot = np.empty(n, dtype=np.int64)
    me.polygons.foreach_get("loop_start", ini)
    me.polygons.foreach_get("loop_total", tot)
    soma = np.add.reduceat(uv, ini, axis=0)
    centro = (soma / tot[:, None]) % 1.0
    x = np.clip((centro[:, 0] * larg).astype(int), 0, larg - 1)
    y = np.clip((centro[:, 1] * alt).astype(int), 0, alt - 1)
    return np.clip(para_srgb(pixels[y, x, :3]), 0, 1)


def hsv(rgb):
    mx = rgb.max(axis=-1)
    mn = rgb.min(axis=-1)
    d = mx - mn
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.where(d == 0, 1, d)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    h = np.where(d == 0, 0, h)
    s = np.where(mx == 0, 0, d / np.where(mx == 0, 1, mx))
    return h, s, mx


def apagar_cor(obj, specs):
    """Apaga faces de uma cor dentro de uma esfera (objetos grudados no corpo)."""
    if not specs:
        return
    me = obj.data
    pixels, larg, alt = ler_pixels(imagem_cor(me.materials[0] if me.materials else None))
    if pixels is None:
        print("[apagar-cor] sem textura de cor; ignorado")
        return
    cores = cores_faces(me, pixels, larg, alt)
    h, s, v = hsv(cores)
    centros = np.empty(len(me.polygons) * 3, dtype=np.float32)
    me.polygons.foreach_get("center", centros)
    centros = centros.reshape(-1, 3)
    mn, mx = caixa(obj)
    altura = float(mx[2] - mn[2])
    apagar = np.zeros(len(me.polygons), dtype=bool)
    for spec in specs:
        *nums, hexa = spec.split(",")
        x, y, z, raio = map(float, nums)
        alvo = np.array([int(hexa.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)])
        ha, sa, va = hsv(alvo)
        ponto = mn + np.array([x, y, z]) * altura
        perto = np.linalg.norm(centros - ponto, axis=1) < raio * altura
        dh = np.abs((h - ha + 180) % 360 - 180)
        parecida = (dh < 30) & (s >= max(0.03, sa * 0.4)) & (np.abs(v - va) < 0.3)
        sel = perto & parecida
        apagar |= sel
        print(f"[apagar-cor] {spec}: {int(sel.sum())} faces")
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.nonzero(apagar)[0]], context="FACES")
    bm.to_mesh(me)
    bm.free()
    me.update()


def cor_media(obj, pixels, larg, alt):
    """Cor média (hex) da textura nas UVs da peça, para identificar o que foi apagado."""
    me = obj.data
    if pixels is None or not me.uv_layers:
        return "?"
    uv = np.empty(len(me.loops) * 2, dtype=np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) % 1.0
    x = np.clip((uv[:, 0] * larg).astype(int), 0, larg - 1)
    y = np.clip((uv[:, 1] * alt).astype(int), 0, alt - 1)
    # pixels são lineares; converte para sRGB para o hex fazer sentido
    srgb = para_srgb(pixels[y, x, :3].mean(axis=0))
    return "#" + "".join(f"{int(round(c * 255)):02x}" for c in np.clip(srgb, 0, 1))


def selecionar(objs, ativo=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ativo or objs[0]


def importar(caminho):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=caminho)
    malhas = [o for o in bpy.data.objects if o.type == "MESH"]
    # tira de hierarquias e aplica transformações
    for o in malhas:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    for o in [o for o in bpy.data.objects if o.type != "MESH"]:
        bpy.data.objects.remove(o)
    selecionar(malhas)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(malhas) > 1:
        bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def mesclar_vertices(obj, dist_rel):
    mn, mx = caixa(obj)
    dist = dist_rel * float(mx[2] - mn[2])
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    antes = len(bm.verts)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=dist)
    depois = len(bm.verts)
    bm.to_mesh(obj.data)
    bm.free()
    print(f"[mesclar] {antes} -> {depois} vértices (dist {dist:.2e})")


def limpar_partes(obj, min_frac, dist_max, so_listar):
    pixels, larg, alt = ler_pixels(imagem_cor(obj.data.materials[0] if obj.data.materials else None))

    selecionar([obj])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")
    partes = [o for o in bpy.data.objects if o.type == "MESH"]
    total = sum(contar_tris(p.data) for p in partes)
    mn_g = np.min([caixa(p)[0] for p in partes], axis=0)
    mx_g = np.max([caixa(p)[1] for p in partes], axis=0)
    alt_g = float(mx_g[2] - mn_g[2])

    info = []
    for p in partes:
        mn, mx = caixa(p)
        info.append({
            "obj": p, "tris": contar_tris(p.data),
            "centro": (mn + mx) / 2, "tam": mx - mn,
        })
    info.sort(key=lambda d: -d["tris"])
    # distância de cada peça pequena até a peça grande mais próxima
    # (corpo, mechas de cabelo, abas da roupa), em fração da altura
    grandes = [d for d in info if d["tris"] >= min_frac * total]
    arvores = []
    for g in grandes:
        bm = bmesh.new()
        bm.from_mesh(g["obj"].data)
        arvores.append(BVHTree.FromBMesh(bm))
        bm.free()
    for d in info:
        if d in grandes:
            d["dist"] = 0.0
            continue
        d["dist"] = min(
            arv.find_nearest(v.co)[3] for arv in arvores for v in d["obj"].data.vertices
        ) / alt_g
    apagar = [d for d in info if d["tris"] < min_frac * total and d["dist"] > dist_max]
    manter = [d for d in info if d not in apagar]

    def descrever(d):
        c = (d["centro"] - mn_g) / alt_g  # posição relativa à altura
        t = d["tam"] / alt_g * 100
        return (f"{d['tris']:>7} tris | centro x={c[0]:.2f} y={c[1]:.2f} z={c[2]:.2f} (fração da altura) "
                f"| tamanho {t[0]:.1f}x{t[1]:.1f}x{t[2]:.1f}% da altura "
                f"| dist. corpo {d['dist'] * 100:.2f}% | cor média {cor_media(d['obj'], pixels, larg, alt)}")

    print(f"[partes] {len(info)} partes soltas, {total} triângulos")
    print(f"[partes] mantidas ({len(manter)}):")
    for d in manter:
        print("  + " + descrever(d))
    print(f"[partes] apagadas ({len(apagar)}, {sum(d['tris'] for d in apagar)} tris):")
    for d in apagar:
        print("  - " + descrever(d))

    if so_listar:
        return None
    for d in apagar:
        bpy.data.objects.remove(d["obj"])
    objs = [d["obj"] for d in manter]
    selecionar(objs)
    if len(objs) > 1:
        bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def posicionar(obj, altura, rot_z):
    me = obj.data
    if rot_z:
        me.transform(Matrix.Rotation(math.radians(rot_z), 4, "Z"))
    mn, mx = caixa(obj)
    s = altura / float(mx[2] - mn[2])
    me.transform(Matrix.Scale(s, 4))
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    zmin = co[:, 2].min()
    pes = co[co[:, 2] < zmin + 0.05 * altura]  # 5% de baixo = pés
    cx = (pes[:, 0].min() + pes[:, 0].max()) / 2
    cy = (pes[:, 1].min() + pes[:, 1].max()) / 2
    me.transform(Matrix.Translation((-cx, -cy, -zmin)))
    me.update()
    obj.matrix_world = Matrix.Identity(4)
    selecionar([obj])
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mn, mx = caixa(obj)
    print(f"[posição] escala x{s:.4f}; caixa min {np.round(mn, 3)} max {np.round(mx, 3)}")


def reduzir(obj, meta):
    antes = contar_tris(obj.data)
    if antes > meta:
        mod = obj.modifiers.new("Decimate", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = meta / antes
        mod.use_collapse_triangulate = True
        selecionar([obj])
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.validate()
    print(f"[decimate] {antes} -> {contar_tris(obj.data)} triângulos")


def converter_texturas(obj, pasta, nome):
    """Salva cada textura como PNG 2048x2048 e troca a imagem embutida do GLB pelo arquivo."""
    cor = imagem_cor(obj.data.materials[0])
    salvas = []
    for i, img in enumerate([im for im in bpy.data.images if im.users and im.size[0] > 0]):
        if img == cor:
            sufixo = "cor"
        elif any(n.type == "TEX_IMAGE" and n.image == img and any(
                l.to_node.type == "SEPARATE_COLOR" for s in n.outputs for l in s.links)
                for n in obj.data.materials[0].node_tree.nodes):
            sufixo = "metal_rug"  # padrão glTF: G = rugosidade, B = metal
        else:
            sufixo = f"tex{i}"
        if tuple(img.size) != (TAM_TEXTURA, TAM_TEXTURA):
            img.scale(TAM_TEXTURA, TAM_TEXTURA)
        caminho = os.path.join(pasta, f"{nome}_leve_{sufixo}.png")
        img.filepath_raw = caminho
        img.file_format = "PNG"
        img.save()
        novo = bpy.data.images.load(caminho)
        novo.colorspace_settings.name = img.colorspace_settings.name
        img.user_remap(novo)
        bpy.data.images.remove(img)
        novo.name = f"{nome}_{sufixo}"
        salvas.append(caminho)
        print(f"[textura] {novo.name}: {novo.size[0]}x{novo.size[1]} -> {caminho}")
    return salvas


def exportar(obj, pasta, nome):
    obj.name = nome
    obj.data.name = nome
    selecionar([obj])
    fbx = os.path.join(pasta, f"{nome}_mixamo.fbx")
    bpy.ops.export_scene.fbx(
        filepath=fbx, use_selection=True, object_types={"MESH"},
        global_scale=1.0, apply_unit_scale=True, apply_scale_options="FBX_SCALE_NONE",
        bake_space_transform=True, axis_forward="-Z", axis_up="Y",
        path_mode="COPY", embed_textures=True, mesh_smooth_type="FACE",
    )
    glb = os.path.join(pasta, f"{nome}_leve.glb")
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True,
                              export_image_format="AUTO")
    return fbx, glb


def renderizar(obj, caminho):
    cena = bpy.context.scene
    cena.render.engine = "BLENDER_WORKBENCH"
    cena.display.shading.light = "STUDIO"
    cena.display.shading.color_type = "TEXTURE"
    cena.render.resolution_x = 600
    cena.render.resolution_y = 1000
    cena.render.film_transparent = False
    if cena.world is None:
        cena.world = bpy.data.worlds.new("Mundo")
    cena.world.color = (0.18, 0.18, 0.2)
    mn, mx = caixa(obj)
    h = float(mx[2] - mn[2])
    cam_dados = bpy.data.cameras.new("Cam")
    cam_dados.type = "ORTHO"
    cam_dados.ortho_scale = h * 1.08
    cam = bpy.data.objects.new("Cam", cam_dados)
    cena.collection.objects.link(cam)
    cena.camera = cam
    centro = Vector((0, 0, h / 2))
    vistas = [("frente", Vector((0, -1, 0))), ("lado", Vector((1, 0, 0))), ("costas", Vector((0, 1, 0)))]
    tiles = []
    base = os.path.splitext(caminho)[0]
    for nome, d in vistas:
        cam.location = centro + d * 5
        cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        tmp = f"{base}_{nome}_tmp.png"
        cena.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(tmp)
        px = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
        im.pixels.foreach_get(px)
        tiles.append(px.reshape(im.size[1], im.size[0], 4))
        bpy.data.images.remove(im)
        os.remove(tmp)
    junto = np.concatenate(tiles, axis=1)
    out = bpy.data.images.new("preview", junto.shape[1], junto.shape[0], alpha=True)
    out.pixels.foreach_set(junto.ravel())
    out.filepath_raw = caminho
    out.file_format = "PNG"
    out.save()
    print(f"[preview] {caminho}")


def main():
    a = ler_args()
    entrada = os.path.abspath(a.entrada)
    pasta = os.path.abspath(a.saida_dir) if a.saida_dir else os.path.dirname(entrada)
    nome = os.path.splitext(os.path.basename(entrada))[0]

    obj = importar(entrada)
    print(f"[entrada] {entrada}: {contar_tris(obj.data)} triângulos")
    mesclar_vertices(obj, a.merge_dist)
    apagar_cor(obj, a.apagar_cor)
    obj = limpar_partes(obj, a.min_frac, a.dist_max, a.so_listar)
    if a.so_listar:
        return
    posicionar(obj, a.altura, a.rotacao_z)
    reduzir(obj, a.tris)
    converter_texturas(obj, pasta, nome)
    fbx, glb = exportar(obj, pasta, nome)
    preview = os.path.join(pasta, f"{nome}_leve_preview.png")
    renderizar(obj, preview)

    print("\n[resumo]")
    print(f"  triângulos finais: {contar_tris(obj.data)}")
    for f in (fbx, glb, preview):
        print(f"  {os.path.basename(f)}: {os.path.getsize(f) / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    main()
