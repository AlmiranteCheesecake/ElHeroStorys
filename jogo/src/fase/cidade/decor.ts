import * as THREE from 'three';
import { novoModelo } from '../../personagens/modelo';
import type { Bloco, BlocoPredio, BlocoRua } from '../layout';

/**
 * Decoração da cidade: objetos GLB que já estão no projeto, espalhados pelas calçadas
 * e pelos telhados. É só visual (sem colisão), então não muda o que o jogador pode fazer.
 * A escolha é determinística (mesma semente), para a cidade ser igual a cada carregamento.
 */

const PASTA = 'assets/modelos/cenario/';
const DOWNTOWN = 'assets/modelos/cenario/downtown/';

/** Objetos de calçada (lixo, postes, sinalização). */
const CALCADA = [
  'poste',
  'lixeira_metal',
  'lixeira_rodas',
  'hidrante',
  'cone_1',
  'cone_2',
  'saco_lixo_1',
  'saco_lixo_2',
  'pallet',
  'pneus',
  'semaforo_1',
  'barreira_plastica',
] as const;

/** Prédios do kit downtown usados como fundo das ruas. */
const PREDIOS_RUA = ['Building_Large_2.gltf', 'Building_Medium_2_001.gltf', 'Building_Small_1.gltf'] as const;

/** Carros estacionados nas bordas da rua (visual). */
const CARROS = ['carro_picape', 'carro_van'] as const;

/** Objetos encostados na frente dos prédios (vida de rua, sem colisão). */
const FRENTE = [
  'sofa_velho',
  'caixa_militar',
  'canos',
  'escada_mao',
  'bloco_concreto',
  'lixeira_metal',
  'barril',
  'cacamba',
  'pallet_quebrado',
  'cavalete',
] as const;

/** Objetos de telhado. */
const TELHADO = ['antena_simples', 'antena_parabolica', 'antena_alta', 'conteiner'] as const;

function semente(n: number): () => number {
  // mulberry32: gerador pequeno e repetível.
  let s = n >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Decor {
  /** Remove tudo o que foi posto (quando a cena sai). */
  liberar(): void;
}

/** Espalha os objetos de decoração nas ruas e nos telhados do layout. */
export function decorar(cena: THREE.Scene, blocos: Bloco[]): Decor {
  const grupo = new THREE.Group();
  grupo.name = 'decor';
  cena.add(grupo);
  const aleatorio = semente(7);

  const colocar = (arquivo: string, x: number, y: number, z: number, giro: number, escala = 1) => {
    novoModelo(arquivo)
      .then((m) => {
        // O grupo pode ter sido removido (a cena saiu) antes de o GLB carregar.
        if (!grupo.parent) return;
        m.raiz.position.set(x, y, z);
        m.raiz.rotation.y = giro;
        m.raiz.scale.setScalar(escala);
        grupo.add(m.raiz);
      })
      .catch((erro) => console.warn(`[decor] Modelo indisponível: ${arquivo}`, erro));
  };

  for (const b of blocos) {
    if (b.tipo === 'rua') decorarRua(b, aleatorio, colocar);
    if (b.tipo === 'predio') decorarTelhado(b, aleatorio, colocar);
  }

  return {
    liberar() {
      grupo.removeFromParent();
    },
  };
}

type Colocar = (arquivo: string, x: number, y: number, z: number, giro: number, escala?: number) => void;

function decorarRua(b: BlocoRua, r: () => number, colocar: Colocar): void {
  // Prédios de fundo nas duas laterais, além da calçada (visual; não entram no caminho).
  for (const lado of [-1, 1]) {
    const x = b.x + lado * (b.largura / 2 + b.calcada + 4);
    for (let z = b.z - b.comprimento / 2 + 6; z < b.z + b.comprimento / 2 - 6; z += 28) {
      const url = PREDIOS_RUA[Math.floor(r() * PREDIOS_RUA.length)];
      // A frente do modelo fica em +Z; gira para olhar para a rua.
      colocar(DOWNTOWN + url, x, 0, z + (r() - 0.5) * 6, lado < 0 ? Math.PI / 2 : -Math.PI / 2, 0.8);
    }
  }
  // Carros estacionados colados na calçada, com chance, em cada lado.
  for (const lado of [-1, 1]) {
    if (r() > 0.6) continue;
    const z = b.z + (r() - 0.5) * (b.comprimento - 8);
    const x = b.x + lado * (b.largura / 2 - 1.4);
    const nome = CARROS[Math.floor(r() * CARROS.length)];
    colocar(PASTA + nome + '.glb', x, 0, z, lado > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  // Calçadas nos dois lados, de 3 em 3 m, com chance de ter um objeto (e nem sempre no mesmo).
  for (const lado of [-1, 1]) {
    const x = b.x + lado * (b.largura / 2 + b.calcada * 0.5);
    for (let z = b.z - b.comprimento / 2 + 4; z < b.z + b.comprimento / 2 - 3; z += 6) {
      if (r() > 0.45) continue;
      const nome = CALCADA[Math.floor(r() * CALCADA.length)];
      colocar(PASTA + nome + '.glb', x + (r() - 0.5) * 0.3, 0.2, z + (r() - 0.5) * 2, r() * Math.PI * 2);
    }
  }
}

/** Frente do prédio (lado -Z, de onde o jogador chega): objetos encostados no chão. */
function decorarFrente(b: BlocoPredio, r: () => number, colocar: Colocar): void {
  const n = 2 + Math.floor(r() * 3);
  const z = b.z - b.profundidade / 2 - 1.2;
  for (let i = 0; i < n; i++) {
    const x = b.x + (r() - 0.5) * (b.largura - 2);
    const nome = FRENTE[Math.floor(r() * FRENTE.length)];
    colocar(PASTA + nome + '.glb', x, b.y ?? 0, z, r() < 0.5 ? 0 : Math.PI);
  }
}

function decorarTelhado(b: BlocoPredio, r: () => number, colocar: Colocar): void {
  decorarFrente(b, r, colocar);
  const topo = (b.y ?? 0) + b.altura;
  // Ar-condicionado (peça do kit downtown) perto das bordas, para não atrapalhar o centro.
  const unidades = 2 + Math.floor(r() * 2);
  for (let i = 0; i < unidades; i++) {
    const x = b.x + (r() - 0.5) * (b.largura - 3);
    const z = b.z + (r() - 0.5) * (b.profundidade - 3);
    colocar(DOWNTOWN + 'Prop_ACUnit.gltf', x, topo, z, r() * Math.PI * 2);
  }
  // Antena ou contêiner em um canto, em alguns prédios.
  if (r() < 0.6) {
    const nome = TELHADO[Math.floor(r() * TELHADO.length)];
    const sinal = r() < 0.5 ? -1 : 1;
    colocar(PASTA + nome + '.glb', b.x + sinal * (b.largura / 2 - 2), topo, b.z - b.profundidade / 2 + 2, r() * Math.PI * 2, 0.35);
  }
}
