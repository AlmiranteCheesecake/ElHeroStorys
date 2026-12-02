import layoutJson from '../data/fase1.json';

/**
 * Tipos do layout da Fase 1 (src/data/fase1.json). O JSON é a fonte: aqui só
 * descrevemos a forma, para o TypeScript ajudar.
 * Convenções: -Z é para frente (o caminho do Kaze), x é para a direita, y é para cima.
 * Em peças, (x, z) é o centro e `y` é a base (quando não existir, é 0).
 */

export type Vec3 = [number, number, number];

/** Prédio com paredes, janelas e, opcionalmente, varandas, letreiro e parapeito (telhado). */
export interface BlocoPredio {
  tipo: 'predio';
  id?: string;
  x: number;
  y?: number;
  z: number;
  largura: number;
  profundidade: number;
  altura: number;
  cor: string;
  andarAltura?: number;
  varandas?: boolean;
  /** Cor do letreiro neon acima da fachada da frente (-Z). Omita para não ter. */
  letreiro?: string;
  /** Muro de borda no topo: vira telhado andável. `saidaFrente` é a abertura no lado -Z (m). */
  parapeito?: { altura: number; saidaFrente?: number };
}

/** Trecho de rua com calçadas nos dois lados e faixas no meio. */
export interface BlocoRua {
  tipo: 'rua';
  id?: string;
  x: number;
  z: number;
  largura: number;
  comprimento: number;
  calcada: number;
}

/** Muro, parede ou barreira (pode ter `id` para ser removido depois). */
export interface BlocoMuro {
  tipo: 'muro';
  id?: string;
  x: number;
  y?: number;
  z: number;
  largura: number;
  altura: number;
  profundidade: number;
  material?: 'concreto' | 'metal';
}

/** Beco: duas paredes paralelas com uma passagem no meio (`largura` é a passagem). */
export interface BlocoBeco {
  tipo: 'beco';
  id?: string;
  x: number;
  z: number;
  largura: number;
  comprimento: number;
  altura: number;
}

/** Rampa: sobe de `y` até `y + altura` no lado +Z e desce para o lado -Z. */
export interface BlocoRampa {
  tipo: 'rampa';
  id?: string;
  x: number;
  y: number;
  z: number;
  largura: number;
  comprimento: number;
  altura: number;
}

/** Cobertura: caixa de madeira ou concreto para se esconder. */
export interface BlocoCobertura {
  tipo: 'cobertura';
  id?: string;
  x: number;
  y?: number;
  z: number;
  largura: number;
  altura: number;
  profundidade: number;
}

/**
 * Objeto de destaque (barril, caixa d'água, carro, caçamba). Por enquanto é uma
 * caixa ou cilindro com o mesmo nome e tamanho; depois entra como GLB em
 * public/assets/modelos/cenario/<nome>.glb.
 * `tamanho`: [largura, altura, profundidade] para caixas, [raio, altura] para cilindros.
 */
export interface BlocoDestaque {
  tipo: 'destaque';
  id?: string;
  nome: 'barril' | 'caixa_dagua' | 'carro' | 'cacamba';
  x: number;
  y?: number;
  z: number;
  tamanho?: number[];
  cor?: string;
  aceso?: boolean;
}

export type Bloco = BlocoPredio | BlocoRua | BlocoMuro | BlocoBeco | BlocoRampa | BlocoCobertura | BlocoDestaque;

export interface Trecho {
  id: string;
  nome: string;
  /** Texto do objetivo no canto superior esquerdo enquanto o Kaze está neste trecho. */
  objetivo: string;
  /** Onde o Kaze nasce ao entrar no trecho (ou ao voltar da Derrota). Não existe no primeiro trecho: usa `kaze.inicio`. */
  checkpoint?: Vec3;
  /** Libera o jetpack a partir deste trecho (e o ícone no HUD). */
  jetpack?: boolean;
  /** Dica mostrada enquanto o Kaze está entre z = `de` e z = `ate` (andando para -Z); some ao usar o jetpack. */
  dica?: { texto: string; de: number; ate: number };
  /** Ondas de inimigos do trecho, em ordem. */
  ondas?: Onda[];
  /** Escolha no beco: caixa em que o Kaze para e a escolha aparece. */
  escolha?: { gatilho: { centro: Vec3; tamanho: Vec3 } };
  /** Trecho do chefe. */
  chefe?: boolean;
  /** Caixa de gatilho: ao entrar nela, o Kaze passa para o próximo trecho. */
  gatilho?: { centro: Vec3; tamanho: Vec3 };
  blocos: Bloco[];
}

export interface AlvoTreino {
  id: string;
  tipo: 'garrafa' | 'placa';
  posicao: Vec3;
}

export interface Dica {
  id: 'andar' | 'correr' | 'pular' | 'mirar' | 'atirar' | 'recarregar';
  texto: string;
}

export interface Inimigo {
  trecho: number;
  tipo: 'capanga' | 'civil';
  posicao: Vec3;
}

/**
 * Onda de inimigos. Começa quando o Kaze passa da linha do `gatilho` (z = centro.z + tamanho.z/2),
 * na ordem das ondas. `checkpoint` é onde o Kaze nasce se morrer antes ou durante esta onda.
 * `spawns` são os pontos de nascimento (a quantidade vem de config.ts).
 */
export interface Onda {
  id: string;
  gatilho: { centro: Vec3; tamanho: Vec3 };
  checkpoint: Vec3;
  spawns: Vec3[];
}

/** Ponto de cobertura marcado no mapa (cobertura_XX): onde os atiradores se escondem. */
export interface Cobertura {
  id: string;
  posicao: Vec3;
}

export interface Layout {
  id: string;
  nome: string;
  kaze: { inicio: Vec3 };
  tutorial: {
    objetivos: { inicio: string; alvos: string; saida: string };
    dicas: Dica[];
    alvos: AlvoTreino[];
    /** Barreira que fecha a saída do telhado até os alvos caírem. */
    barreiraId: string;
  };
  trechos: Trecho[];
  coberturas: Cobertura[];
  inimigos: Inimigo[];
  chefe: { posicao: Vec3; escala: number; entrada: { centro: Vec3; tamanho: Vec3 } };
}

export const LAYOUT = layoutJson as unknown as Layout;
