import * as THREE from 'three';
import { novoModelo } from '../personagens/modelo';

/**
 * Fundo 3D da tela de título (provisório): o Kaze (cápsula) parado num
 * telhado, cidade à noite com janelas acesas, lua e barris em chamas.
 * A câmera gira devagar em volta dele; o lenço balança com o vento.
 * Nenhum asset externo: tudo gerado no código.
 */
export class CenaTitulo {
  readonly cena = new THREE.Scene();
  private angulo = 0.6;
  private tempo = 0;
  private lenco: THREE.Mesh;
  private fogos: THREE.PointLight[] = [];
  private alvo = new THREE.Vector3(0, 1.4, 0);

  constructor() {
    const cena = this.cena;
    cena.background = new THREE.Color(COR_CEU);
    cena.fog = new THREE.FogExp2(COR_CEU, 0.016);

    cena.add(new THREE.HemisphereLight(0x8090e0, 0x302018, 1.6));
    const lua = new THREE.DirectionalLight(0xffe2a0, 2.4);
    lua.position.set(-30, 40, -20);
    lua.castShadow = true;
    Object.assign(lua.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, far: 120 });
    cena.add(lua);

    const discoLua = new THREE.Mesh(
      new THREE.SphereGeometry(6, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff4d6 }),
    );
    discoLua.position.set(-60, 55, -90);
    cena.add(discoLua);

    // Telhado onde o Kaze está.
    const concreto = new THREE.MeshStandardMaterial({ color: 0x40444f, roughness: 0.95 });
    const telhado = new THREE.Mesh(new THREE.BoxGeometry(12, 20, 12), concreto);
    telhado.position.y = -10;
    telhado.receiveShadow = true;
    cena.add(telhado);
    for (const [x, z, w, d] of [
      [0, 6, 12, 0.4],
      [0, -6, 12, 0.4],
      [6, 0, 0.4, 12],
      [-6, 0, 0.4, 12],
    ]) {
      const mureta = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, d), concreto);
      mureta.position.set(x, 0.4, z);
      mureta.castShadow = mureta.receiveShadow = true;
      cena.add(mureta);
    }
    const caixaDagua = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2, 16), concreto);
    caixaDagua.position.set(-3.5, 1, -3);
    caixaDagua.castShadow = true;
    cena.add(caixaDagua);

    // Kaze provisório: cápsula azul com visor e lenço vermelho.
    const kaze = new THREE.Group();
    const corpo = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.4, 1, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x2f8cff, roughness: 0.5 }),
    );
    corpo.position.y = 0.9;
    corpo.castShadow = true;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.15, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x9ff7ff, emissive: 0x4fe0ff, emissiveIntensity: 2 }),
    );
    visor.position.set(0, 1.42, -0.36);
    this.lenco = new THREE.Mesh(
      new THREE.PlaneGeometry(0.25, 0.9, 1, 6).translate(0, -0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0xd8282f, side: THREE.DoubleSide }),
    );
    this.lenco.position.set(0.15, 1.3, 0.38);
    this.lenco.castShadow = true;
    kaze.add(corpo, visor, this.lenco);
    kaze.rotation.y = Math.PI * 0.15;
    cena.add(kaze);

    this.montarCidade();
  }

  /** Prédios 3D do kit downtown em volta (base em y = -22, fora do alcance da câmera). */
  private montarCidade(): void {
    const rnd = semente(7);
    for (let i = 0; i < 26; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = 18 + rnd() * 70;
      const alturaAlvo = 12 + rnd() * 26;
      const url = PREDIOS_FUNDO[Math.floor(rnd() * PREDIOS_FUNDO.length)];
      const giro = rnd() * Math.PI * 2;
      novoModelo(url)
        .then((m) => {
          m.raiz.position.set(Math.cos(ang) * dist, -22, Math.sin(ang) * dist);
          m.raiz.rotation.y = giro;
          m.raiz.scale.setScalar(alturaAlvo / ALTURA_PREDIO[url]);
          this.cena.add(m.raiz);
        })
        .catch((erro) => console.warn(`[titulo] Prédio indisponível: ${url}`, erro));
    }

    // Barris em chamas lá embaixo (território da gangue).
    for (const [x, z] of [
      [10, -14],
      [-12, -18],
      [16, 8],
    ]) {
      const barril = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 1.2, 12),
        new THREE.MeshStandardMaterial({ color: 0xff9a40, emissive: 0xff6a10, emissiveIntensity: 4 }),
      );
      barril.position.set(x, -21, z);
      const luz = new THREE.PointLight(0xff7a30, 30, 25, 2);
      luz.position.set(x, -19.5, z);
      this.fogos.push(luz);
      this.cena.add(barril, luz);
    }
  }

  /** Gira a câmera devagar em volta do Kaze. */
  atualizar(dt: number, camera: THREE.PerspectiveCamera): void {
    this.tempo += dt;
    this.angulo += dt * 0.06;
    const raio = 6.5;
    camera.position.set(Math.sin(this.angulo) * raio, 2.6 + Math.sin(this.tempo * 0.2) * 0.3, Math.cos(this.angulo) * raio);
    camera.lookAt(this.alvo);

    // Vento no lenço.
    this.lenco.rotation.x = 0.9 + Math.sin(this.tempo * 6) * 0.15;
    this.lenco.rotation.z = Math.sin(this.tempo * 3.3) * 0.25;

    // Fogo tremendo.
    this.fogos.forEach((l, i) => (l.intensity = 26 + Math.sin(this.tempo * 13 + i * 2) * 6 + Math.random() * 4));
  }
}

/** Paleta do fundo: roxo-noite (o amarelo fica nas luzes e no destaque do jogo). */
const COR_CEU = 0x120e2b;

/** Prédios do kit downtown (CC0, Quaternius) e a altura de cada um, em metros. */
const PREDIOS_FUNDO = [
  'assets/modelos/cenario/downtown/Building_Large_2.gltf',
  'assets/modelos/cenario/downtown/Building_Medium_2_001.gltf',
  'assets/modelos/cenario/downtown/Building_Small_1.gltf',
] as const;
const ALTURA_PREDIO: Record<string, number> = {
  [PREDIOS_FUNDO[0]]: 28,
  [PREDIOS_FUNDO[1]]: 25,
  [PREDIOS_FUNDO[2]]: 17,
};

/** Aleatório com semente, para a cidade ser sempre a mesma. */
function semente(s: number): () => number {
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
