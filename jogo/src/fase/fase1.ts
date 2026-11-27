import * as THREE from 'three';
import { Arma } from '../armas/arma';
import { config } from '../data/config';
import { CameraOmbro } from '../core/cameraOmbro';
import type { Estado } from '../core/estados';
import { Fisica } from '../core/fisica';
import type { Jogo } from '../core/jogo';
import { Kaze } from '../personagens/kaze';
import { botoes, el } from '../ui/tela';
import type { DadosFase, DadosQuadrinhos } from '../ui/telas';

/**
 * Trechos da Fase 1, na ordem da nota de wireframes. Cada um tem um
 * checkpoint (onde o Kaze nasce ao entrar ou ao voltar da Derrota).
 * Greybox: o mapa é uma faixa ao longo de -Z, um trecho depois do outro.
 */
export const TRECHOS = [
  { id: 'tutorial', nome: 'Tutorial (telhado)', checkpoint: new THREE.Vector3(0, 0, 0) },
  { id: 'muro', nome: 'O muro (jetpack)', checkpoint: new THREE.Vector3(0, 0, -40) },
  { id: 'tiroteio', nome: 'Tiroteio longo (escudo de balas)', checkpoint: new THREE.Vector3(0, 0, -80) },
  { id: 'beco', nome: 'A escolha no beco', checkpoint: new THREE.Vector3(0, 0, -140) },
  { id: 'chefe', nome: 'Chefe: Marretão', checkpoint: new THREE.Vector3(0, 0, -180) },
] as const;

/** Altura abaixo da qual o Kaze morre por queda. */
const LIMITE_QUEDA = -20;

export class Fase1 implements Estado {
  readonly nome = 'Fase1' as const;

  private cena: THREE.Scene | null = null;
  private fisica: Fisica | null = null;
  private kaze: Kaze | null = null;
  private camera: CameraOmbro | null = null;
  private arma: Arma | null = null;
  private ui: HTMLElement | null = null;
  private tituloTrecho: HTMLElement | null = null;
  private hud: HTMLElement | null = null;
  private marcas: THREE.Mesh[] = [];
  private trecho = 0;
  private ativa = false;

  constructor(private jogo: Jogo) {}

  entrar(dados?: unknown): void {
    this.trecho = (dados as DadosFase | undefined)?.trecho ?? 0;
    this.fisica = new Fisica();
    this.cena = this.montarCena(this.fisica);

    const inicio = TRECHOS[this.trecho].checkpoint;
    this.kaze = new Kaze(this.fisica, inicio);
    this.cena.add(this.kaze.malha);
    this.camera = new CameraOmbro(this.jogo.motor.camera, this.fisica, this.kaze.colisor);
    this.arma = new Arma(this.fisica, this.kaze.colisor);
    this.arma.aoAtirar = () => this.camera?.recuar(config.arma.recuo);
    this.arma.aoAcertar = ({ ponto }) => this.marcar(ponto);

    // Vindo da abertura: a câmera começa no enquadramento do último quadro.
    const intro = (dados as DadosFase | undefined)?.intro;
    if (intro) {
      const [px, py, pz] = intro.posicao;
      const [ax, ay, az] = intro.alvo;
      this.camera.iniciarIntro(
        inicio.clone().add(new THREE.Vector3(px, py, pz)),
        inicio.clone().add(new THREE.Vector3(ax, ay, az)),
        intro.fov,
        config.quadrinhos.deslizarCamera,
        // Parada enquanto o quadro se dissolve por cima, para os dois enquadramentos baterem.
        config.quadrinhos.dissolver,
      );
    }

    // Atualiza os colisores uma vez, para o raio da câmera já enxergar o mapa.
    this.fisica.mundo.step();

    this.jogo.motor.trocarCena(this.cena);
    this.jogo.audio.pararMusica();
    this.montarUi();
    this.ativa = true;
  }

  sair(): void {
    this.ativa = false;
    this.jogo.entrada.soltarMouse();
    this.ui?.remove();
    this.ui = null;
    this.cena?.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    this.cena = null;
    this.fisica?.liberar();
    this.fisica = null;
    this.kaze = null;
    this.marcas = [];
    this.jogo.posicaoKaze = null;
    this.jogo.infoDepuracao = '';
    this.jogo.motor.trocarCena(null);
  }

  pausar(): void {
    this.ativa = false;
    this.jogo.entrada.soltarMouse();
    this.ui?.classList.add('escondida');
  }

  retomar(): void {
    this.ativa = true;
    this.jogo.entrada.lerMouse();
    this.ui?.classList.remove('escondida');
  }

  /** Clique no canvas trava o mouse; sem ele a fase não lê o mouse. Parado durante a câmera de entrada. */
  private get jogando(): boolean {
    return this.ativa && this.jogo.entrada.travado && !this.camera?.emIntro;
  }

  passoFixo(dt: number): void {
    if (!this.fisica || !this.kaze || !this.camera || !this.arma) return;
    const entrada = this.jogo.entrada;
    const mirando = this.jogando && entrada.segurando('Mouse2');

    this.kaze.aplicarConfig();
    if (this.jogando) {
      this.kaze.passo(dt, entrada, this.camera.yaw, mirando);
      this.arma.passo(dt, entrada, this.jogo.motor.camera, mirando);
    } else {
      this.kaze.congelar();
    }
    this.fisica.passo(dt);

    if (this.kaze.vida <= 0 || this.kaze.posicaoVisual.y < LIMITE_QUEDA) {
      this.jogo.maquina.trocar('Derrota', { trecho: this.trecho } satisfies DadosFase);
    }
  }

  atualizar(dt: number, alfa: number): void {
    if (!this.kaze || !this.camera || !this.arma) return;
    const entrada = this.jogo.entrada;
    const mirando = this.jogando && entrada.segurando('Mouse2');
    if (this.jogando) this.camera.olhar(entrada, mirando);

    this.kaze.interpolar(alfa, this.camera.yaw);
    this.camera.atualizar(dt, this.kaze.posicaoVisual, mirando);

    // Marcas de tiro somem aos poucos.
    for (const m of this.marcas) m.scale.multiplyScalar(Math.exp(-dt * 1.5));

    const k = this.kaze;
    const a = this.arma;
    this.jogo.posicaoKaze = k.posicaoVisual;
    const escudo = k.escudoAtivo > 0 ? `ativo ${k.escudoAtivo.toFixed(1)}s` : k.escudoRecarga > 0 ? `${k.escudoRecarga.toFixed(1)}s` : 'pronto';
    const municao = a.recarregando > 0 ? 'recarregando' : `${a.pente} / ${a.reserva}`;
    if (this.hud) {
      this.hud.textContent = `Vida ${k.vida}   Jetpack ${Math.round((k.combustivel / config.jetpack.combustivelMaximo) * 100)}%   Escudo (Q) ${escudo}   ${municao}`;
    }
    this.jogo.infoDepuracao = [
      `Trecho  ${TRECHOS[this.trecho].id}`,
      `Chão    ${k.noChao ? 'sim' : 'não'}${k.usandoJetpack ? ' (jetpack)' : ''}`,
      `Mouse   ${entrada.travado ? 'travado' : 'livre'}`,
    ].join('\n');
  }

  private irParaTrecho(i: number): void {
    if (i >= TRECHOS.length) {
      this.jogo.maquina.trocar('Quadrinhos', { qual: 'final' } satisfies DadosQuadrinhos);
      return;
    }
    this.trecho = i;
    this.kaze?.teleportar(TRECHOS[i].checkpoint);
    if (this.tituloTrecho) this.tituloTrecho.textContent = `Fase 1: ${TRECHOS[i].nome}`;
  }

  private montarUi(): void {
    const m = this.jogo.maquina;
    this.ui = el('section', 'tela tela-fase');
    this.tituloTrecho = el('h1', 'titulo-fase', `Fase 1: ${TRECHOS[this.trecho].nome}`);
    const ajuda = el(
      'p',
      'ajuda-fase',
      'Clique na tela para jogar. WASD anda, Shift corre, Espaço pula (segure no ar: jetpack), botão direito mira, botão esquerdo atira, R recarrega, Q escudo, Esc pausa, F1 depuração.',
    );
    this.hud = el('div', 'hud');
    this.ui.append(
      this.tituloTrecho,
      ajuda,
      botoes(this.jogo, [
        { texto: 'Próximo trecho', acao: () => this.irParaTrecho(this.trecho + 1) },
        { texto: 'Morrer (teste)', acao: () => m.trocar('Derrota', { trecho: this.trecho } satisfies DadosFase) },
      ]),
      this.hud,
      el('div', 'mira'),
    );
    this.jogo.ui.append(this.ui);
  }

  /** Greybox: só caixas e cápsulas. Nenhum asset do jogo original. */
  private montarCena(fisica: Fisica): THREE.Scene {
    const cena = new THREE.Scene();
    cena.background = new THREE.Color(0x10142a);
    cena.fog = new THREE.Fog(0x10142a, 40, 160);

    cena.add(new THREE.HemisphereLight(0x8aa0ff, 0x302020, 0.8));
    const lua = new THREE.DirectionalLight(0xcfd8ff, 1.6);
    lua.position.set(20, 40, 10);
    lua.castShadow = true;
    lua.shadow.mapSize.set(2048, 2048);
    Object.assign(lua.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 150 });
    cena.add(lua);

    const materiais = {
      chao: new THREE.MeshStandardMaterial({ color: 0x3a3f4f, roughness: 0.9 }),
      caixa: new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.8 }),
      muro: new THREE.MeshStandardMaterial({ color: 0x6b6f7d, roughness: 0.9 }),
      alvo: new THREE.MeshStandardMaterial({ color: 0xff4d4d, emissive: 0xff2020, emissiveIntensity: 0.6 }),
      fogo: new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a1a, emissiveIntensity: 3 }),
      capanga: new THREE.MeshStandardMaterial({ color: 0xc23b3b }),
      chefe: new THREE.MeshStandardMaterial({ color: 0x7a2fd0 }),
      civil: new THREE.MeshStandardMaterial({ color: 0xe0d060 }),
    };

    /** Caixa visual + colisor fixo. (x, z) é o centro; y é a base. */
    const caixa = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
      const malha = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      malha.position.set(x, y + h / 2, z);
      malha.castShadow = true;
      malha.receiveShadow = true;
      cena.add(malha);
      fisica.caixaFixa(x, y + h / 2, z, w, h, d);
      return malha;
    };

    /** Cápsula provisória para personagens que ainda não existem (capangas, civil, chefe). */
    const capsula = (x: number, z: number, mat: THREE.Material, escala = 1) => {
      const malha = new THREE.Mesh(new THREE.CapsuleGeometry(0.4 * escala, 1 * escala, 6, 12), mat);
      malha.position.set(x, 0.9 * escala, z);
      malha.castShadow = true;
      cena.add(malha);
      fisica.caixaFixa(x, 0.9 * escala, z, 0.8 * escala, 1.8 * escala, 0.8 * escala);
    };

    // Chão contínuo de todos os trechos.
    caixa(0, -1, -100, 40, 1, 230, materiais.chao);

    // Tutorial: alvos e um degrau para pular.
    caixa(-4, 0, -12, 1, 1, 1, materiais.alvo);
    caixa(0, 0, -14, 1, 1, 1, materiais.alvo);
    caixa(4, 0, -12, 1, 1, 1, materiais.alvo);
    caixa(0, 0, -6, 4, 0.8, 2, materiais.caixa);

    // O muro: alto demais para o pulo, pede o jetpack.
    caixa(0, 0, -55, 40, 6, 2, materiais.muro);

    // Tiroteio: coberturas e capangas.
    for (let i = 0; i < 8; i++) {
      caixa(i % 2 ? -6 : 6, 0, -90 - i * 5, 3, 1.4, 1.2, materiais.caixa);
    }
    for (let i = 0; i < 5; i++) capsula(-8 + i * 4, -125, materiais.capanga);
    // Barris em chamas para testar o bloom.
    caixa(-12, 0, -100, 1, 1.2, 1, materiais.fogo);
    caixa(12, 0, -115, 1, 1.2, 1, materiais.fogo);

    // Beco: duas saídas (civil à esquerda, gângsters à direita).
    caixa(-3, 0, -150, 1, 4, 14, materiais.muro);
    caixa(3, 0, -150, 1, 4, 14, materiais.muro);
    capsula(-8, -158, materiais.civil);
    capsula(8, -158, materiais.capanga);

    // Chefe: arena e o Marretão provisório (cápsula grande).
    capsula(0, -200, materiais.chefe, 1.8);
    caixa(-15, 0, -195, 1, 3, 30, materiais.muro);
    caixa(15, 0, -195, 1, 3, 30, materiais.muro);

    return cena;
  }

  private marcar(ponto: THREE.Vector3): void {
    if (!this.cena) return;
    const marca = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffee88 }),
    );
    marca.position.copy(ponto);
    this.cena.add(marca);
    this.marcas.push(marca);
    if (this.marcas.length > 40) {
      const velha = this.marcas.shift()!;
      this.cena.remove(velha);
      velha.geometry.dispose();
      (velha.material as THREE.Material).dispose();
    }
  }
}
