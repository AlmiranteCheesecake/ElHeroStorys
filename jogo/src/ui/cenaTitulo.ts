import * as THREE from 'three';
import { novoModelo } from '../personagens/modelo';

/**
 * Fundo 3D da tela de título (provisório): o Kaze (cápsula) parado num
 * telhado, cidade à noite com névoa roxa, lua e barris em chamas.
 * A câmera gira devagar em volta dele; o lenço balança com o vento.
 * Os prédios e objetos vêm do kit downtown (CC0, Quaternius); o resto é gerado no código.
 */
export class CenaTitulo {
  readonly cena = new THREE.Scene();
  private angulo = 0.6;
  private tempo = 0;
  /** Atribuído em montarTelhado(), que é chamado no construtor. */
  private lenco!: THREE.Mesh;
  private fogos: THREE.PointLight[] = [];
  private alvo = new THREE.Vector3(0, 1.4, 0);

  constructor() {
    const cena = this.cena;
    cena.background = texturaCeu();
    cena.fog = new THREE.FogExp2(COR_HORIZONTE, 0.011);

    cena.add(new THREE.HemisphereLight(0x9a8fe8, 0x2a1c30, 1.4));
    const lua = new THREE.DirectionalLight(0xffe2a0, 2.2);
    lua.position.set(-30, 40, -20);
    lua.castShadow = true;
    Object.assign(lua.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, far: 120 });
    cena.add(lua);
    // Luz de contorno rosa vinda de trás: separa os prédios e o telhado do céu.
    const contorno = new THREE.DirectionalLight(0xff7ad9, 1.1);
    contorno.position.set(40, 25, 30);
    cena.add(contorno);

    this.montarCeu();
    this.montarChao();
    this.montarTelhado();
    this.montarCidade();
  }

  /** Lua com halo (sempre de frente para a câmera) e estrelas no alto. */
  private montarCeu(): void {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texturaHalo(),
        color: 0xffe9b8,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.set(-70, 30, -70);
    halo.scale.setScalar(44);
    this.cena.add(halo);

    const disco = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff4d6, fog: false }),
    );
    disco.position.copy(halo.position);
    disco.lookAt(0, 0, 0);
    this.cena.add(disco);

    const rnd = semente(11);
    const pos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      // Direção aleatória na metade de cima do céu.
      const y = 0.08 + rnd() * 0.92;
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(1 - y * y) * 180;
      pos.set([Math.cos(a) * r, y * 180, Math.sin(a) * r], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const estrelas = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xdcd6ff, size: 1.6, sizeAttenuation: false, fog: false }),
    );
    this.cena.add(estrelas);

    // Cúpula do céu: nuvens de ruído e brilho da cidade no horizonte (textura gerada no código).
    const ceu = new THREE.Mesh(
      new THREE.SphereGeometry(300, 64, 32),
      new THREE.MeshBasicMaterial({ map: texturaCeuNoturno(), side: THREE.BackSide, fog: false, depthWrite: false }),
    );
    ceu.renderOrder = -1;
    this.cena.add(ceu);
  }

  /** Chão da rua lá embaixo: some na névoa, só evita um vazio escuro. */
  private montarChao(): void {
    const chao = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x1c1828, roughness: 0.9 }),
    );
    chao.position.y = -22.05;
    chao.receiveShadow = true;
    this.cena.add(chao);
  }

  /** Telhado onde o Kaze está, com textura de concreto, contorno e objetos do kit. */
  private montarTelhado(): void {
    const cena = this.cena;
    const concreto = new THREE.MeshStandardMaterial({
      color: 0x8a8fa3,
      map: texturaConcreto(),
      roughness: 0.92,
    });
    const telhado = new THREE.Mesh(new THREE.BoxGeometry(12, 20, 12), concreto);
    telhado.position.y = -10;
    telhado.receiveShadow = true;
    cena.add(telhado);

    // Borda luminosa no topo: a silhueta do prédio aparece contra o céu.
    const borda = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(12.02, 0.02, 12.02)),
      new THREE.LineBasicMaterial({ color: 0xb49cff, transparent: true, opacity: 0.55, fog: false }),
    );
    borda.position.y = 0.01;
    cena.add(borda);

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

    // Objetos do kit espalhados pelo telhado, sem atrapalhar o centro (onde fica o Kaze).
    // Tamanhos reais: o Kaze tem ~1,8 m. Caixa d'água ~2,6 m (a do kit mede 9,4 m, por isso 0,28).
    // Móveis: Kenney Furniture Kit (CC0), no mesmo canto de descanso encostado no parapeito (-Z).
    const M = 'assets/modelos/cenario/mobilia/';
    const kit = [
      { url: 'assets/modelos/cenario/caixa_dagua.glb', x: -4.3, z: -4.3, giro: 0.4, escala: 0.28 },
      { url: DOWNTOWN + 'Prop_ACUnit.gltf', x: 3.2, z: -5.1, giro: 0, escala: 1.6 },
      { url: DOWNTOWN + 'Prop_ACUnit.gltf', x: 5.1, z: 3.0, giro: -Math.PI / 2, escala: 1.6 },
      // Canto de descanso: sofá no parapeito, tapete e mesa de centro na frente, poltrona ao lado.
      { url: M + 'loungeSofaLong.glb', x: -2.4, z: -4.6, giro: 0, escala: 2.0 },
      { url: M + 'rugRectangle.glb', x: -2.4, z: -2.4, giro: 0, escala: 1.8 },
      { url: M + 'tableCoffee.glb', x: -2.4, z: -2.4, giro: 0, escala: 2.0 },
      { url: M + 'loungeChairRelax.glb', x: 0.6, z: -3.4, giro: Math.PI, escala: 2.0 },
      { url: M + 'lampSquareFloor.glb', x: -4.6, z: -1.4, giro: 0, escala: 1.8 },
      { url: M + 'pottedPlant.glb', x: 4.9, z: -4.9, giro: 0, escala: 2.5 },
      { url: M + 'pottedPlant.glb', x: 4.9, z: 4.9, giro: 0.5, escala: 2.5 },
      { url: M + 'sideTable.glb', x: 2.0, z: 3.4, giro: 0, escala: 2.0 },
      { url: M + 'radio.glb', x: 2.0, z: 3.4, giro: 0, escala: 2.0 },
      { url: 'assets/modelos/cenario/lixeira_metal.glb', x: 2.0, z: -0.8, giro: 1.2, escala: 1.6 },
      { url: 'assets/modelos/cenario/saco_lixo_1.glb', x: -4.6, z: -5.2, giro: 2.0, escala: 1.5 },
      { url: 'assets/modelos/cenario/pallet.glb', x: 1.6, z: 4.8, giro: 0.3, escala: 1 },
    ];
    // Móveis do Kenney saem rosa-claros: escurecidos para combinar com a noite roxa.
    const TOM_MOVEIS = new THREE.Color(0x6a6078);
    for (const k of kit) {
      const tom = k.url.startsWith(M) ? TOM_MOVEIS : null;
      novoModelo(k.url)
        .then((m) => {
          m.raiz.position.set(k.x, 0, k.z);
          m.raiz.rotation.y = k.giro;
          m.raiz.scale.setScalar(k.escala);
          if (tom) {
            m.raiz.traverse((o) => {
              if (!(o instanceof THREE.Mesh)) return;
              for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
                if (mat instanceof THREE.MeshStandardMaterial) mat.color.multiply(tom);
              }
            });
          }
          cena.add(m.raiz);
        })
        .catch((erro) => console.warn(`[titulo] Objeto indisponível: ${k.url}`, erro));
    }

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
  }

  /**
   * Prédios de fundo em dois anéis. Cada um fica de frente para o centro (a fachada
   * +Z aponta para o Kaze), com um pouco de variação, e os anéis são espaçados para
   * não se atravessarem.
   */
  private montarCidade(): void {
    const rnd = semente(7);
    const aneis = [
      { quantidade: 12, raio: 26, alturaMin: 20, alturaMax: 34 },
      { quantidade: 18, raio: 58, alturaMin: 16, alturaMax: 40 },
    ];
    for (const anel of aneis) {
      for (let i = 0; i < anel.quantidade; i++) {
        const ang = (i / anel.quantidade) * Math.PI * 2 + (rnd() - 0.5) * 0.12;
        const dist = anel.raio + (rnd() - 0.5) * 4;
        const alturaAlvo = anel.alturaMin + rnd() * (anel.alturaMax - anel.alturaMin);
        const url = PREDIOS_FUNDO[Math.floor(rnd() * PREDIOS_FUNDO.length)];
        const x = Math.cos(ang) * dist;
        const z = Math.sin(ang) * dist;
        // A fachada (+Z) aponta para o centro; a pequena folga evita um alinhamento rígido.
        const giro = Math.atan2(-x, -z) + (rnd() - 0.5) * 0.1;
        // Só três modelos no kit: a variedade vem de proporção, espelho e tom de cor.
        const altura = alturaAlvo / ALTURA_PREDIO[url];
        const sx = altura * (0.8 + rnd() * 0.4) * (rnd() < 0.5 ? -1 : 1);
        const sz = altura * (0.8 + rnd() * 0.4);
        const tom = TONS_PREDIO[Math.floor(rnd() * TONS_PREDIO.length)];
        novoModelo(url)
          .then((m) => {
            m.raiz.position.set(x, -22, z);
            m.raiz.rotation.y = giro;
            m.raiz.scale.set(sx, altura, sz);
            m.raiz.traverse((o) => {
              if (!(o instanceof THREE.Mesh)) return;
              for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
                if (mat instanceof THREE.MeshStandardMaterial) mat.color.multiply(tom);
              }
            });
            this.cena.add(m.raiz);
          })
          .catch((erro) => console.warn(`[titulo] Prédio indisponível: ${url}`, erro));
      }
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
    const inspecao = vistaDeInspecao();
    if (inspecao) {
      // Vista fixa para conferir a cena (?cam=x,y,z&alvo=x,y,z): sem giro.
      camera.position.copy(inspecao.cam);
      camera.lookAt(inspecao.alvo);
    } else {
      camera.position.set(Math.sin(this.angulo) * raio, 2.6 + Math.sin(this.tempo * 0.2) * 0.3, Math.cos(this.angulo) * raio);
      camera.lookAt(this.alvo);
    }

    // Vento no lenço.
    this.lenco.rotation.x = 0.9 + Math.sin(this.tempo * 6) * 0.15;
    this.lenco.rotation.z = Math.sin(this.tempo * 3.3) * 0.25;

    // Fogo tremendo.
    this.fogos.forEach((l, i) => (l.intensity = 26 + Math.sin(this.tempo * 13 + i * 2) * 6 + Math.random() * 4));
  }
}

/** Paleta do céu: roxo-noite no alto, com um brilho magenta no horizonte. */
const COR_HORIZONTE = 0x3b2052;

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
const DOWNTOWN = 'assets/modelos/cenario/downtown/';

/** Tons multiplicados na cor de cada prédio, para não parecerem cópias. */
const TONS_PREDIO = [
  new THREE.Color(0xffffff),
  new THREE.Color(0xd9c2b0),
  new THREE.Color(0xa8b4d8),
  new THREE.Color(0xc8a0a0),
  new THREE.Color(0xb0c4b0),
  new THREE.Color(0xe6d6a8),
];

/** Céu em gradiente vertical: escuro no alto, brilho quente perto do horizonte. */
function texturaCeu(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const g = c.getContext('2d')!;
  const d = g.createLinearGradient(0, 0, 0, 512);
  d.addColorStop(0, '#05041a');
  d.addColorStop(0.35, '#130c2e');
  d.addColorStop(0.6, '#3b2052');
  d.addColorStop(0.72, '#5a2a5e');
  d.addColorStop(1, '#1a1030');
  g.fillStyle = d;
  g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Céu noturno em equirretângulo (1024x512): gradiente roxo, brilho da cidade perto do
 * horizonte e nuvens de ruído fractal. O ruído é amostrado num cilindro, então a
 * emenda entre a esquerda e a direita da imagem não aparece.
 */
function texturaCeuNoturno(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const img = g.createImageData(W, H);
  const d = img.data;
  const ruido = ruidoFractal(7);
  const hz = 0.6; // altura do horizonte na imagem (0 = topo, 1 = base)
  const topo = [4, 3, 16];
  const meio = [52, 28, 78];
  const brilho = [170, 86, 120];
  const baixo = [18, 12, 34];
  const mistura = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const cor0 = v < hz ? mistura(topo, meio, Math.pow(v / hz, 1.6)) : mistura(brilho, baixo, (v - hz) / (1 - hz));
    for (let x = 0; x < W; x++) {
      const ang = (x / W) * Math.PI * 2;
      const n = ruido(Math.cos(ang) * 1.4, v * 2.6, Math.sin(ang) * 1.4);
      // Nuvens: mais escuras e densas perto do horizonte, onde a cidade ilumina por baixo.
      const perto = Math.max(0, 1 - Math.abs(v - hz) * 3.2);
      const nuvem = smoothstep(0.47, 0.72, n) * (0.55 + perto * 0.45);
      const detalhe = ruido(Math.cos(ang) * 6, v * 9, Math.sin(ang) * 6);
      const halo = perto * (0.25 + detalhe * 0.5);
      const cor = mistura(cor0, [70, 40, 96], halo);
      const k = (y * W + x) * 4;
      // Nuvem: borda clara (luz da cidade) e miolo escuro, com detalhe fino por cima.
      const borda = smoothstep(0.6, 0.72, n) * (1 - smoothstep(0.72, 0.8, n));
      const claro = mistura(cor, [120, 70, 150], borda * 0.7 * (0.5 + perto));
      const escuro = mistura(claro, [22, 14, 44], nuvem * (0.55 + detalhe * 0.3));
      d[k] = escuro[0];
      d[k + 1] = escuro[1];
      d[k + 2] = escuro[2];
      d[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Ruído de valor 3D com 5 oitavas, em 0..1. */
function ruidoFractal(seed: number): (x: number, y: number, z: number) => number {
  const hash = (x: number, y: number, z: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453;
    return s - Math.floor(s);
  };
  const ruido = (x: number, y: number, z: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = smoothstep(0, 1, x - ix);
    const fy = smoothstep(0, 1, y - iy);
    const fz = smoothstep(0, 1, z - iz);
    const l = (a: number, b: number, t: number) => a + (b - a) * t;
    const c00 = l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx);
    const c10 = l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx);
    const c01 = l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx);
    const c11 = l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx);
    return l(l(c00, c10, fy), l(c01, c11, fy), fz);
  };
  return (x, y, z) => {
    let soma = 0;
    let amp = 0.5;
    let norm = 0;
    let f = 1;
    for (let o = 0; o < 5; o++) {
      soma += amp * ruido(x * f, y * f, z * f);
      norm += amp;
      amp *= 0.5;
      f *= 2.1;
    }
    return soma / norm;
  };
}

/** Halo radial suave para a lua. */
function texturaHalo(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,240,200,0.9)');
  d.addColorStop(0.2, 'rgba(255,220,160,0.35)');
  d.addColorStop(1, 'rgba(255,200,140,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Concreto com grão e manchas, para o telhado não ser um bloco liso. */
function texturaConcreto(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a9eb0';
  g.fillRect(0, 0, 256, 256);
  const rnd = semente(23);
  for (let i = 0; i < 2200; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${0.04 + rnd() * 0.08})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

/**
 * Vista fixa para inspeção, lida da URL: ?cam=x,y,z&alvo=x,y,z.
 * Sem os parâmetros, a câmera gira normalmente. Serve para conferir a cena de ângulos fixos.
 */
function vistaDeInspecao(): { cam: THREE.Vector3; alvo: THREE.Vector3 } | null {
  const p = new URLSearchParams(location.search);
  const cam = p.get('cam');
  if (!cam) return null;
  const ler = (s: string | null, padrao: number[]) => {
    const v = (s ?? '').split(',').map(Number);
    return v.length === 3 && v.every(Number.isFinite) ? v : padrao;
  };
  const c = ler(cam, [0, 4, 8]);
  const a = ler(p.get('alvo'), [0, 1.4, 0]);
  return { cam: new THREE.Vector3(...c), alvo: new THREE.Vector3(...a) };
}

/** Aleatório com semente, para a cidade ser sempre a mesma. */
function semente(s: number): () => number {
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
