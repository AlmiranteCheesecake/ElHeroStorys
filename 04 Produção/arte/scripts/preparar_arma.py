"""Prepara uma arma ou objeto gerado por IA (GLB do TRELLIS etc.) para o jogo.

Uso (Blender em modo background):

    blender -b --python preparar_arma.py -- ENTRADA.glb --comprimento 1.3 [--tris 8000]
            [--textura 1024] [--ponta-mais-grossa | --inverter] [--deitar] [--rolar 0] [--saida-dir PASTA]

Passos:
 1. Importa o GLB e junta tudo em 1 objeto.
 2. Acha o eixo mais comprido (PCA) e gira a peça para ele ficar no eixo Y do Blender.
    A ponta (cabeça da marreta, canos da arma) fica para a frente, em -Y no Blender,
    que vira +Z no glTF/three.js. --ponta-mais-grossa põe na frente a ponta de seção
    mais larga (cabeça da marreta); sem ela, fica a ponta que o PCA escolheu;
    --inverter troca as pontas. --deitar põe a dimensão mais fina na vertical (use quando o
    modelo veio torto; sem ela, o "para cima" original fica). --rolar gira em volta do eixo
    comprido (graus).
 3. Escala para --comprimento metros, centraliza em X e Y e põe a base em Z=0.
 4. Reduz para cerca de --tris triângulos (Decimate Collapse).
 5. Reduz as texturas para --textura px e exporta <nome>_jogo.glb.
 6. Renderiza <nome>_jogo_preview.png (lado, cima e frente).
"""

import argparse
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preparar_mixamo import caixa, contar_tris, importar, reduzir, selecionar  # noqa: E402


def ler_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(prog="preparar_arma.py")
    p.add_argument("entrada")
    p.add_argument("--comprimento", type=float, required=True, help="comprimento final em metros")
    p.add_argument("--tris", type=int, default=8000)
    p.add_argument("--textura", type=int, default=1024)
    p.add_argument("--ponta-mais-grossa", action="store_true",
                   help="põe para a frente (-Y) a ponta com seção mais larga")
    p.add_argument("--inverter", action="store_true", help="troca a ponta da frente")
    p.add_argument("--deitar", action="store_true",
                   help="deixa a dimensão mais fina na vertical")
    p.add_argument("--rolar", type=float, default=0.0, help="graus em volta do eixo comprido")
    p.add_argument("--saida-dir", default=None)
    return p.parse_args(argv)


def vertices(obj):
    co = np.empty(len(obj.data.vertices) * 3, dtype=np.float64)
    obj.data.vertices.foreach_get("co", co)
    return co.reshape(-1, 3)


def alinhar(obj, ponta_grossa, inverter, deitar, rolar):
    me = obj.data
    co = vertices(obj)
    centro = co.mean(axis=0)
    me.transform(Matrix.Translation(Vector((-centro).tolist())))
    co = co - centro
    _, vet = np.linalg.eigh(np.cov(co.T))
    eixo = Vector(vet[:, -1].tolist()).normalized()
    # gira o eixo comprido para -Y, mantendo o segundo eixo (mais largo) em X
    # rotation_difference gira pelo menor arco: se o eixo já está no plano horizontal,
    # o "para cima" (Z) original é mantido
    rot = eixo.rotation_difference(Vector((0, -1, 0))).to_matrix().to_4x4()
    me.transform(rot)
    co = vertices(obj)
    y = co[:, 1]
    if ponta_grossa:
        comp = y.max() - y.min()
        def largura(sel):
            pts = co[sel]
            return float(np.ptp(pts[:, 0]) * np.ptp(pts[:, 2])) if len(pts) else 0.0
        frente = largura(y < y.min() + 0.2 * comp)
        tras = largura(y > y.max() - 0.2 * comp)
        print(f"[alinhar] seção da frente {frente:.4f}, de trás {tras:.4f}")
        if tras > frente:
            inverter = not inverter
    if inverter:
        me.transform(Matrix.Rotation(math.pi, 4, "Z"))
    # --deitar: dimensão mais fina na vertical; depois aplica --rolar
    co = vertices(obj)
    if deitar and np.ptp(co[:, 2]) > np.ptp(co[:, 0]):
        me.transform(Matrix.Rotation(math.pi / 2, 4, "Y"))
    if rolar:
        me.transform(Matrix.Rotation(math.radians(rolar), 4, "Y"))
    me.update()
    print(f"[alinhar] eixo comprido original {np.round(vet[:, -1], 2)} -> -Y")


def posicionar(obj, comprimento):
    me = obj.data
    mn, mx = caixa(obj)
    s = comprimento / float(mx[1] - mn[1])
    me.transform(Matrix.Scale(s, 4))
    mn, mx = caixa(obj)
    me.transform(Matrix.Translation((-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2])))
    me.update()
    mn, mx = caixa(obj)
    print(f"[posição] escala x{s:.4f}; caixa min {np.round(mn, 3)} max {np.round(mx, 3)}")


def texturas(tam):
    for img in bpy.data.images:
        if img.users and img.size[0] > tam:
            img.scale(tam, tam)
            print(f"[textura] {img.name} -> {tam}x{tam}")


def renderizar(obj, caminho):
    cena = bpy.context.scene
    cena.render.engine = "BLENDER_WORKBENCH"
    cena.display.shading.light = "STUDIO"
    cena.display.shading.color_type = "TEXTURE"
    cena.render.resolution_x = 700
    cena.render.resolution_y = 500
    if cena.world is None:
        cena.world = bpy.data.worlds.new("Mundo")
    cena.world.color = (0.18, 0.18, 0.2)
    mn, mx = caixa(obj)
    centro = Vector(((mn + mx) / 2).tolist())
    cd = bpy.data.cameras.new("Cam")
    cd.type = "ORTHO"
    cd.ortho_scale = float(max(mx - mn)) * 1.15
    cam = bpy.data.objects.new("Cam", cd)
    cena.collection.objects.link(cam)
    cena.camera = cam
    tiles = []
    base = os.path.splitext(caminho)[0]
    for nome, d in [("lado", Vector((1, 0, 0))), ("cima", Vector((0, 0.001, 1))), ("frente", Vector((0, -1, 0)))]:
        cam.location = centro + d.normalized() * 5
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
    os.makedirs(pasta, exist_ok=True)
    nome = os.path.splitext(os.path.basename(entrada))[0]

    obj = importar(entrada)
    print(f"[entrada] {entrada}: {contar_tris(obj.data)} triângulos")
    alinhar(obj, a.ponta_mais_grossa, a.inverter, a.deitar, a.rolar)
    posicionar(obj, a.comprimento)
    reduzir(obj, a.tris)
    texturas(a.textura)
    obj.name = obj.data.name = nome
    selecionar([obj])
    glb = os.path.join(pasta, f"{nome}_jogo.glb")
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True,
                              export_image_format="JPEG", export_jpeg_quality=85)
    preview = os.path.join(pasta, f"{nome}_jogo_preview.png")
    renderizar(obj, preview)
    print("\n[resumo]")
    print(f"  triângulos finais: {contar_tris(obj.data)}")
    print(f"  {os.path.basename(glb)}: {os.path.getsize(glb) / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    main()
