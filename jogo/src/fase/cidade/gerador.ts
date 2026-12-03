import { MODELOS, novoModelo } from '../../personagens/modelo';
import * as THREE from 'three';
import type { Fisica } from '../../core/fisica';
import type { AlvoTreino, Bloco, BlocoPredio, BlocoRampa, BlocoRua, Inimigo } from '../layout';
import { Materiais } from './materiais';
import { decorar, type Decor } from './decor';
import { caixa, cilindro, novaParte, placeholderHumano, type Contexto, type Parte } from './pecas';

/** Tamanhos padrão dos destaques (placeholder com o mesmo tamanho que o GLB terá). */
const TAMANHO_DESTAQUE = {
  barril: { raio: 0.45, altura: 1.0 },
  caixa_dagua: { raio: 1.1, altura: 2.2 },
  carro: { largura: 2.0, altura: 1.3, profundidade: 4.4 },
  cacamba: { largura: 2.2, altura: 1.4, profundidade: 3.2 },
} as const;

const COR_CARRO = ['#b03a3a', '#2f6fb0', '#d9d4c7', '#3c7d4a'];
const ESPESSURA_PAREDE = 0.35;

/**
 * Gerador da cidade: monta cada bloco do layout (src/data/fase1.json) com peças
 * simples. Guarda as partes por `id`, para a fase remover um portão ou um alvo.
 */
export class Cidade {
  /** Partes com `id` no layout (barreira, alvos, coberturas nomeadas). */
  readonly partes = new Map<string, Parte>();
  private ctx: Contexto;
  private mat = new Materiais();
  private decor: Decor | null = null;

  constructor(cena: THREE.Scene, fisica: Fisica) {
    this.ctx = { cena, fisica, mat: this.mat };
  }

  construir(blocos: Bloco[]): void {
    for (const bloco of blocos) {
      const parte = this.gerar(bloco);
      if (bloco.id) this.partes.set(bloco.id, parte);
    }
    // Decoração visual (calçadas e telhados), sem colisão.
    this.decor = decorar(this.ctx.cena, blocos);
  }

  /** Tira a decoração da cena (a fase saiu). */
  liberarDecor(): void {
    this.decor?.liberar();
    this.decor = null;
  }

  /** Alvo de treino (garrafa ou placa), guardado com o id do layout. */
  alvo(a: AlvoTreino): Parte {
    const p = novaParte();
    const [x, y, z] = a.posicao;
    if (a.tipo === 'garrafa') {
      cilindro(this.ctx, p, { x, y, z, raio: 0.18, altura: 0.6, material: this.mat.alvo });
    } else {
      caixa(this.ctx, p, { x, y, z, largura: 1.0, altura: 1.2, profundidade: 0.1, material: this.mat.placa });
    }
    this.partes.set(a.id, p);
    return p;
  }

  /** Bonequinhos provisórios (capangas e civis). */
  inimigos(lista: Inimigo[], trecho: number): void {
    for (const i of lista) {
      if (i.trecho !== trecho) continue;
      const p = novaParte();
      const material = this.mat.parede(i.tipo === 'civil' ? '#e0d060' : '#c23b3b');
      const [x, y, z] = i.posicao;
      placeholderHumano(this.ctx, p, x, y, z, material);
      // Troca a cápsula pelo modelo (civil = senhor agachado; capanga = atirador parado).
      const provisoria = p.malhas[p.malhas.length - 1];
      const civil = i.tipo === 'civil';
      novoModelo(civil ? MODELOS.senhor : MODELOS.capangaAtirador)
        .then((m) => {
          m.tocar(civil ? 'encolhido' : 'parado');
          m.raiz.position.set(x, y, z);
          this.ctx.cena.add(m.raiz);
          provisoria.visible = false;
        })
        .catch((erro) => console.warn('[cidade] Modelo indisponível, segue a cápsula.', erro));
    }
  }

  /** Chefe provisório: cápsula grande, como antes do modelo existir. Devolve a peça (malha e colisor). */
  chefe(posicao: [number, number, number], escala: number): Parte {
    const [x, y, z] = posicao;
    const p = novaParte();
    placeholderHumano(this.ctx, p, x, y, z, this.mat.parede('#7a2fd0'), escala);
    return p;
  }

  private gerar(b: Bloco): Parte {
    const p = novaParte();
    switch (b.tipo) {
      case 'predio':
        this.predio(b, p);
        break;
      case 'rua':
        this.rua(b, p);
        break;
      case 'muro':
        caixa(this.ctx, p, {
          x: b.x,
          y: b.y ?? 0,
          z: b.z,
          largura: b.largura,
          altura: b.altura,
          profundidade: b.profundidade,
          material: b.material === 'metal' ? this.mat.metal : this.mat.concreto,
        });
        break;
      case 'beco':
        for (const lado of [-1, 1]) {
          caixa(this.ctx, p, {
            x: b.x + lado * (b.largura / 2 + ESPESSURA_PAREDE / 2),
            y: 0,
            z: b.z,
            largura: ESPESSURA_PAREDE,
            altura: b.altura,
            profundidade: b.comprimento,
            material: this.mat.concreto,
          });
        }
        break;
      case 'rampa':
        this.rampa(b, p);
        break;
      case 'cobertura':
        caixa(this.ctx, p, {
          x: b.x,
          y: b.y ?? 0,
          z: b.z,
          largura: b.largura,
          altura: b.altura,
          profundidade: b.profundidade,
          material: this.mat.madeira,
        });
        break;
      case 'destaque':
        this.destaque(b, p);
        break;
    }
    return p;
  }

  /**
   * Prédio: corpo de concreto colorido, janelas em grade nas quatro fachadas,
   * varandas nas laterais, letreiro neon na frente e, se houver, parapeito de telhado.
   * O topo (altura) é andável: é assim que o telhado do tutorial funciona.
   */
  private predio(b: BlocoPredio, p: Parte): void {
    const y0 = b.y ?? 0;
    const paredeMat = this.mat.parede(b.cor);
    caixa(this.ctx, p, {
      x: b.x,
      y: y0,
      z: b.z,
      largura: b.largura,
      altura: b.altura,
      profundidade: b.profundidade,
      material: paredeMat,
    });

    const andar = b.andarAltura ?? 3;
    const andares = Math.max(0, Math.floor(b.altura / andar) - 1);
    const meiaL = b.largura / 2;
    const meiaP = b.profundidade / 2;

    // Faces: frente (-Z), fundo (+Z) e laterais (±X). `dir` aponta para fora.
    const faces = [
      { nome: 'frente', dir: [0, -1], comprimento: b.largura, eixo: 'x' as const },
      { nome: 'fundo', dir: [0, 1], comprimento: b.largura, eixo: 'x' as const },
      { nome: 'esq', dir: [-1, 0], comprimento: b.profundidade, eixo: 'z' as const },
      { nome: 'dir', dir: [1, 0], comprimento: b.profundidade, eixo: 'z' as const },
    ];

    faces.forEach((face, fi) => {
      const colunas = Math.max(1, Math.floor(face.comprimento / 2.4));
      for (let c = 0; c < colunas; c++) {
        const deslocamento = ((c + 0.5) / colunas - 0.5) * face.comprimento;
        for (let f = 0; f < andares; f++) {
          const base = y0 + 1.2 + f * andar;
          // Padrão de janelas acesas: determinístico, para o prédio não mudar a cada carga.
          const acesa = (c * 7 + f * 3 + fi * 5) % 3 !== 0;
          const x = face.eixo === 'x' ? b.x + deslocamento : b.x + face.dir[0] * (meiaL + 0.03);
          const z = face.eixo === 'x' ? b.z + face.dir[1] * (meiaP + 0.03) : b.z + deslocamento;
          const larg = face.eixo === 'x' ? 0.9 : 0.06;
          const prof = face.eixo === 'x' ? 0.06 : 0.9;
          caixa(this.ctx, p, {
            x,
            y: base,
            z,
            largura: larg,
            altura: 1.3,
            profundidade: prof,
            material: acesa ? this.mat.janelaAcesa : this.mat.janelaApagada,
            colidir: false,
            sombra: false,
          });
        }
        // Varanda: só nas laterais, uma por coluna par, a partir do segundo andar.
        if (b.varandas && (face.nome === 'esq' || face.nome === 'dir') && c % 2 === 0) {
          for (let f = 1; f < andares + 1; f++) {
            const base = y0 + f * andar;
            const lado = face.dir[0];
            const xBorda = b.x + lado * (meiaL + 0.55);
            caixa(this.ctx, p, {
              x: xBorda,
              y: base,
              z: b.z + deslocamento,
              largura: 1.1,
              altura: 0.12,
              profundidade: 1.6,
              material: this.mat.varanda,
              colidir: false,
              sombra: false,
            });
            caixa(this.ctx, p, {
              x: b.x + lado * (meiaL + 1.1),
              y: base + 0.12,
              z: b.z + deslocamento,
              largura: 0.05,
              altura: 0.9,
              profundidade: 1.6,
              material: this.mat.varanda,
              colidir: false,
              sombra: false,
            });
          }
        }
      }
    });

    // Letreiro neon acima da fachada da frente.
    if (b.letreiro) {
      caixa(this.ctx, p, {
        x: b.x,
        y: y0 + b.altura - 1.3,
        z: b.z - meiaP - 0.12,
        largura: Math.min(b.largura * 0.6, 4),
        altura: 0.6,
        profundidade: 0.08,
        material: this.mat.neon(b.letreiro),
        colidir: false,
        sombra: false,
      });
    }

    if (b.parapeito) this.parapeito(b, y0 + b.altura, b.parapeito.altura, b.parapeito.saidaFrente ?? 0, p);
  }

  /** Muro de borda do telhado. A saída no lado -Z deixa passar a rampa. */
  private parapeito(b: BlocoPredio, topo: number, altura: number, saida: number, p: Parte): void {
    const mat = this.mat.parede(b.cor);
    const e = ESPESSURA_PAREDE;
    // Fundo (+Z) e laterais (±X) inteiros.
    caixa(this.ctx, p, {
      x: b.x,
      y: topo,
      z: b.z + b.profundidade / 2 - e / 2,
      largura: b.largura,
      altura,
      profundidade: e,
      material: mat,
    });
    for (const lado of [-1, 1]) {
      caixa(this.ctx, p, {
        x: b.x + lado * (b.largura / 2 - e / 2),
        y: topo,
        z: b.z,
        largura: e,
        altura,
        profundidade: b.profundidade,
        material: mat,
      });
    }
    // Frente (-Z) com a saída no meio.
    const seg = (b.largura - saida) / 2;
    if (saida > 0 && seg > 0) {
      for (const lado of [-1, 1]) {
        caixa(this.ctx, p, {
          x: b.x + lado * (saida / 2 + seg / 2),
          y: topo,
          z: b.z - b.profundidade / 2 + e / 2,
          largura: seg,
          altura,
          profundidade: e,
          material: mat,
        });
      }
    } else if (saida <= 0) {
      caixa(this.ctx, p, {
        x: b.x,
        y: topo,
        z: b.z - b.profundidade / 2 + e / 2,
        largura: b.largura,
        altura,
        profundidade: e,
        material: mat,
      });
    }
  }

  /** Rua: asfalto (só visual), calçadas com meio-fio e faixas brancas. */
  private rua(b: BlocoRua, p: Parte): void {
    caixa(this.ctx, p, {
      x: b.x,
      y: 0,
      z: b.z,
      largura: b.largura,
      altura: 0.02,
      profundidade: b.comprimento,
      material: this.mat.asfalto,
      colidir: false,
      sombra: false,
    });
    for (const lado of [-1, 1]) {
      caixa(this.ctx, p, {
        x: b.x + lado * (b.largura / 2 + b.calcada / 2),
        y: 0,
        z: b.z,
        largura: b.calcada,
        altura: 0.2,
        profundidade: b.comprimento,
        material: this.mat.calcada,
      });
    }
    const faixas = Math.floor(b.comprimento / 4);
    for (let i = 0; i < faixas; i++) {
      const z = b.z - b.comprimento / 2 + 2 + i * 4;
      caixa(this.ctx, p, {
        x: b.x,
        y: 0.02,
        z,
        largura: 0.25,
        altura: 0.02,
        profundidade: 2,
        material: this.mat.faixa,
        colidir: false,
        sombra: false,
      });
    }
  }

  /**
   * Rampa: sobe do lado -Z (baixo, em `y`) para o lado +Z (alto, em `y + altura`).
   * No tutorial, desce do telhado para a rua.
   */
  private rampa(b: BlocoRampa, p: Parte): void {
    const angulo = Math.atan2(b.altura, b.comprimento);
    const comprimentoInclinado = Math.hypot(b.comprimento, b.altura);
    const espessura = 0.5;
    const cy = b.y + b.altura / 2;
    const malha = new THREE.Mesh(
      new THREE.BoxGeometry(b.largura, espessura, comprimentoInclinado),
      this.mat.concreto,
    );
    // Gira em X: o lado +Z fica alto. Mesmo sentido do colisor (caixaInclinada).
    malha.rotation.x = -angulo;
    malha.position.set(b.x, cy, b.z);
    malha.receiveShadow = true;
    malha.castShadow = true;
    this.ctx.cena.add(malha);
    p.malhas.push(malha);
    p.colisores.push(
      this.ctx.fisica.caixaInclinada(b.x, cy, b.z, b.largura, espessura, comprimentoInclinado, -angulo),
    );
  }

  /** Destaque: barril, caixa d'água, carro ou caçamba. Placeholder com o tamanho do modelo final. */
  /**
   * Destaque: o colisor continua sendo a caixa ou o cilindro (mesmo tamanho), e o visual
   * é o GLB do objeto, em escala real, com a base no chão. Enquanto não carrega, fica a peça provisória.
   */
  private destaque(b: Extract<Bloco, { tipo: 'destaque' }>, p: Parte): void {
    const y = b.y ?? 0;
    const cor = b.cor;
    let arquivo: string | null = null;
    if (b.nome === 'barril' || b.nome === 'caixa_dagua') {
      const t = b.tamanho ?? [TAMANHO_DESTAQUE[b.nome].raio, TAMANHO_DESTAQUE[b.nome].altura];
      const material = b.nome === 'caixa_dagua' ? this.mat.caixaDagua : b.aceso ? this.mat.barrilAceso : this.mat.barril;
      cilindro(this.ctx, p, { x: b.x, y, z: b.z, raio: t[0], altura: t[1], material });
      arquivo = b.nome;
      if (b.nome === 'barril' && b.aceso) this.luzDeFogo(b.x, y, b.z);
    } else {
      const padrao = TAMANHO_DESTAQUE[b.nome];
      const t = b.tamanho ?? [padrao.largura, padrao.altura, padrao.profundidade];
      const material = b.nome === 'carro' ? this.mat.parede(cor ?? COR_CARRO[Math.abs(b.x * 7 + b.z * 3) % COR_CARRO.length]) : this.mat.metal;
      caixa(this.ctx, p, { x: b.x, y, z: b.z, largura: t[0], altura: t[1], profundidade: t[2], material });
      arquivo = b.nome === 'carro' ? (Math.abs(b.x * 7 + b.z * 3) % 2 ? 'carro_van' : 'carro_picape') : b.nome;
    }
    if (!arquivo) return;
    const provisorias = [...p.malhas];
    novoModelo(`assets/modelos/cenario/${arquivo}.glb`)
      .then((m) => {
        const caixaModelo = new THREE.Box3().setFromObject(m.raiz);
        const centro = caixaModelo.getCenter(new THREE.Vector3());
        m.raiz.position.set(b.x - centro.x, y - caixaModelo.min.y, b.z - centro.z);
        this.ctx.cena.add(m.raiz);
        for (const malha of provisorias) malha.visible = false;
      })
      .catch((erro) => console.warn(`[cidade] Modelo ${arquivo} indisponível, segue a peça provisória.`, erro));
  }

  /** Luz laranja de um barril em chamas (tremula de leve). */
  private luzDeFogo(x: number, y: number, z: number): void {
    const luz = new THREE.PointLight(0xff7a1a, 3, 9, 2);
    luz.position.set(x, y + 1.3, z);
    this.ctx.cena.add(luz);
  }
}
