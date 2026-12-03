import * as THREE from 'three';
import { Arma, type Acerto } from '../armas/arma';
import { CameraOmbro } from '../core/cameraOmbro';
import type { Estado } from '../core/estados';
import { Fisica } from '../core/fisica';
import type { Jogo } from '../core/jogo';
import { config } from '../data/config';
import { Kaze } from '../personagens/kaze';
import { botoes, el } from '../ui/tela';
import type { DadosFase, DadosQuadrinhos } from '../ui/telas';
import { Cidade } from './cidade/gerador';
import type { Parte } from './cidade/pecas';
import { Hud } from './hud';
import { Combate } from './combate';
import { LAYOUT, type Vec3 } from './layout';
import { Tutorial } from './tutorial';
import { Cinematica, Legenda, type Roteiro } from './cinematica';
import { Chefe } from './chefe';
import { settings } from '../core/settings';
import { MUSICA_LUTA } from '../data/assets';
import { SonsFase } from './sonsFase';
import { aplicarCeu } from './ceu';
import { apagarCheckpoint, salvarCheckpoint } from '../core/progresso';
import { Fumaca } from '../personagens/fumaca';
import { Efeitos } from './efeitos';
import { SONS } from '../core/sons';

/** Direção da frente da câmera, no plano. */
function frente(yaw: number): THREE.Vector3 {
  return new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
}

/** Tupla de números a partir de um vetor. */
function v3(p: THREE.Vector3): [number, number, number] {
  return [p.x, p.y, p.z];
}

/** O senhor (civil do beco), da lista de inimigos do layout. */
function senhorPos(): THREE.Vector3 {
  const s = LAYOUT.inimigos.find((i) => i.tipo === 'civil');
  return new THREE.Vector3(...(s?.posicao ?? [-8, 0, -133]));
}

/** Altura abaixo da qual o Kaze morre por queda. */
const LIMITE_QUEDA = -20;

/**
 * Fase 1 (Capítulo 1). A montagem vem de src/data/fase1.json (trechos, alvos,
 * dicas, inimigos, chefe) pela Cidade; aqui ficam o Kaze, a câmera, a arma,
 * o HUD, o tutorial do telhado e a troca de trechos pelos gatilhos.
 */
export class Fase1 implements Estado {
  readonly nome = 'Fase1' as const;

  private cena: THREE.Scene | null = null;
  private fisica: Fisica | null = null;
  private cidade: Cidade | null = null;
  private kaze: Kaze | null = null;
  private camera: CameraOmbro | null = null;
  private arma: Arma | null = null;
  private sons: SonsFase | null = null;
  private hud: Hud | null = null;
  private tutorial: Tutorial | null = null;
  private ui: HTMLElement | null = null;
  /** Colisor (handle) -> id do alvo de treino. */
  private alvos = new Map<number, string>();
  private alvosVivos = new Set<string>();
  private barreiraAberta = false;
  private efeitos: Efeitos | null = null;
  /** Tempo de pausa do combate (hit stop, s): o mundo para, os efeitos seguem. */
  private pausaImpacto = 0;
  /** Vida no quadro anterior, para saber quando o Kaze tomou dano. */
  private vidaAnterior = 0;
  private fumaca: Fumaca | null = null;
  private combate: Combate | null = null;
  /** Tempo de jogo na fase, em segundos (só conta com o mouse travado). */
  private tempoFase = 0;
  /** Câmera lenta do combate (s restantes) e dica do escudo (s restantes), ao começar a onda 2. */
  private camaraLentaTempo = 0;
  private dicaEscudoTempo = 0;
  private cinematica: Cinematica | null = null;
  private legenda: Legenda | null = null;
  private chefe: Chefe | null = null;
  /** Escolha no beco: já foi feita nesta passagem, está em curso, e a caixa de botões. */
  private escolhaFeita = false;
  private escolhaEmCurso = false;
  private escolhaUI: HTMLElement | null = null;
  private chefeEntradaFeita = false;
  /** Dica do trecho (ex.: jetpack no muro): mostrada ao se aproximar, até usar o jetpack. */
  private dicaFeita = false;
  private dicaAtiva = false;
  private trecho = 0;
  private ativa = false;
  /** Alvos do telhado derrubados: ao voltar de um checkpoint, a saída já está aberta. */
  private tutorialFeito = false;
  private avisoClique: HTMLButtonElement | null = null;

  constructor(private jogo: Jogo) {}

  entrar(dados?: unknown): void {
    const inicioMontagem = performance.now();
    const d = (dados as DadosFase | undefined) ?? {};
    this.trecho = Math.min(d.trecho ?? 0, LAYOUT.trechos.length - 1);
    this.tutorialFeito = d.tutorialFeito === true;
    this.escolhaFeita = false;
    this.escolhaEmCurso = false;
    this.chefeEntradaFeita = false;
    this.fisica = new Fisica();
    this.cena = this.montarCena(this.fisica);
    this.fumaca = new Fumaca(this.cena);
    this.efeitos = new Efeitos(this.cena);

    const onda = (dados as DadosFase | undefined)?.onda;
    this.kaze = new Kaze(this.fisica, this.checkpointDe(this.trecho, onda));
    this.tempoFase = 0;
    this.cena.add(this.kaze.malha);
    this.camera = new CameraOmbro(this.jogo.motor.camera, this.fisica, this.kaze.colisor);
    this.arma = new Arma(this.fisica, this.kaze.colisor);
    this.arma.aoAtirar = () => {
      this.camera?.recuar(config.arma.recuo * config.feel.recuoCamera);
      this.kaze?.recuarFuzil(config.feel.recuoFuzil);
      this.tremor(config.feel.tremorTiro);
    };
    this.arma.aoTiro = (boca, fim, acerto) => this.aoTiro(boca, fim, acerto);
    this.arma.aoAcertar = (acerto) => this.aoAcertar(acerto);

    // Vindo da abertura: a câmera começa no enquadramento do último quadro.
    const intro = (dados as DadosFase | undefined)?.intro;
    if (intro) {
      const inicio = this.checkpointDe(this.trecho);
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
    this.aplicarTrecho();
    this.criarCombate(onda ?? 0);
    this.criarChefe();
    this.sons = new SonsFase(this.jogo.audio);
    const barril = LAYOUT.trechos[this.trecho].blocos.find((b) => b.tipo === 'destaque' && b.nome === 'barril' && b.aceso);
    this.sons.iniciarAmbiente(barril && barril.tipo === 'destaque' ? new THREE.Vector3(barril.x, barril.y ?? 0, barril.z) : undefined);
    this.hud?.mostrarObjetivo(LAYOUT.trechos[this.trecho].objetivo);

    if (this.trecho === 0 && !this.tutorialFeito) {
      this.iniciarTutorial(); // troca o objetivo para o do tutorial
    } else {
      // Voltou de um checkpoint depois dos alvos do telhado: a saída já está aberta.
      this.removerBarreira();
      if (this.trecho === 0) this.hud?.mostrarObjetivo(LAYOUT.tutorial.objetivos.saida);
    }
    this.salvar();
    this.jogo.telemetria.montagemMs = Math.round(performance.now() - inicioMontagem);
  }

  /** Grava o checkpoint atual no localStorage (para continuar depois de fechar a aba). */
  private salvar(): void {
    salvarCheckpoint({ trecho: this.trecho, onda: this.combate?.proxima, tutorialFeito: this.tutorialFeito });
  }

  sair(): void {
    this.ativa = false;
    this.jogo.entrada.soltarMouse();
    this.ui?.remove();
    this.ui = null;
    this.hud = null;
    this.tutorial = null;
    this.alvos.clear();
    this.alvosVivos.clear();
    this.barreiraAberta = false;
    this.cena?.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    this.fumaca?.liberar();
    this.fumaca = null;
    this.efeitos?.liberar();
    this.efeitos = null;
    this.sons?.pararAmbiente();
    this.sons = null;
    this.combate?.projeteis.liberar();
    this.combate = null;
    this.cena = null;
    this.cidade?.liberarDecor();
    this.cidade = null;
    this.fisica?.liberar();
    this.fisica = null;
    this.kaze = null;
    this.camera = null;
    this.arma = null;
    this.avisoClique = null;
    this.jogo.telemetria.fase = null;
    this.jogo.posicaoKaze = null;
    this.jogo.infoDepuracao = '';
    this.jogo.motor.trocarCena(null);
  }

  /** Coberta pela Pausa ou pela Derrota: nada da fase anda (física, combate, tempo, animações). */
  pausar(): void {
    this.ativa = false;
    this.jogo.entrada.soltarMouse();
    this.jogo.entrada.limparTudo();
    this.ui?.classList.add('escondida');
  }

  /** Volta da Pausa. O mouse é travado de novo pelo clique em Continuar ou na tela. */
  retomar(): void {
    this.ativa = true;
    this.jogo.entrada.limparTudo();
    this.ui?.classList.remove('escondida');
  }

  /** Clique no canvas trava o mouse; sem ele a fase não lê o mouse. Parado durante a câmera de entrada. */
  private get jogando(): boolean {
    return this.ativa && this.jogo.entrada.travado && !this.camera?.emIntro && !this.cinematica?.ativo;
  }

  passoFixo(dt: number): void {
    if (!this.fisica || !this.kaze || !this.camera || !this.arma) return;
    // Hit stop: no acerto o mundo para por 2 a 3 quadros (os efeitos visuais continuam em atualizar).
    if (this.pausaImpacto > 0) {
      this.pausaImpacto -= dt;
      return;
    }
    const entrada = this.jogo.entrada;
    const jogando = this.jogando;
    const mirando = jogando && entrada.segurando('Mouse2');

    if (jogando && entrada.apertou('KeyV')) this.camera.trocarOmbro();
    // Cenas: Espaço ou Enter pulam. Na escolha do beco, as setas escolhem.
    if (this.cinematica?.ativo && (entrada.apertou('Space') || entrada.apertou('Enter'))) this.cinematica.pular();
    if (this.escolhaUI && entrada.apertou('ArrowLeft')) this.escolher('ajudar');
    if (this.escolhaUI && entrada.apertou('ArrowRight')) this.escolher('seguir');

    this.kaze.aplicarConfig();
    if (jogando) {
      this.kaze.passo(dt, entrada, this.camera.yaw, mirando);
      this.sons?.aoPasso(dt, this.kaze);
      this.arma.passo(dt, entrada, this.jogo.motor.camera, {
        mirando,
        correndo: this.kaze.correndo,
        andando: this.kaze.andando,
        boca: this.kaze.boca(this.camera.yaw),
      });
      this.sons?.aoArma(this.arma);
    } else {
      this.kaze.congelar();
    }
    // Câmera lenta do combate (só balas e inimigos; o Kaze segue no tempo normal).
    const escala = this.camaraLentaTempo > 0 ? config.escudo.camaraLentaFator : 1;
    this.camaraLentaTempo = Math.max(0, this.camaraLentaTempo - dt);
    if (this.dicaEscudoTempo > 0) {
      this.dicaEscudoTempo -= dt;
      if (this.dicaEscudoTempo <= 0) this.hud?.mostrarDica(null);
    }
    if (jogando) {
      this.tempoFase += dt;
      this.combate?.passo(dt * escala, this.camera.yaw);
      this.chefe?.passo(dt * escala);
    }
    // Um tiro pode ter terminado a fase neste passo (Marretão derrotado → quadrinhos finais):
    // a fase já foi desmontada e não há mais nada para atualizar.
    if (!this.fisica || !this.kaze || !this.camera) return;
    this.fisica.passo(dt);

    // Pouso forte: tremor da câmera (se a opção Tremor de tela estiver ligada).
    const queda = this.kaze.pousouVelocidade - config.camera.impactoLimiarQueda;
    if (queda > 0 && settings.obter('tremorDeTela')) this.camera.impactar(queda * config.camera.impactoForca);

    if (jogando && this.tutorial) {
      this.tutorial.passo(dt, {
        posicao: this.kaze.posicao,
        yaw: this.camera.yaw,
        andando: this.kaze.andando,
        correndo: this.kaze.correndo,
        pulou: this.kaze.pulou,
        mirando,
        recarregando: this.arma.recarregando > 0,
      });
    }

    // Dano no Kaze (de qualquer fonte): tremor e vinheta.
    if (this.kaze.vida < this.vidaAnterior) {
      this.tremor(config.feel.tremorDano);
      this.jogo.motor.vinheta();
    }
    this.vidaAnterior = this.kaze.vida;

    if (this.kaze.vida <= 0 || this.kaze.posicao.y < LIMITE_QUEDA) {
      this.morrer();
      return;
    }
    this.verificarEscolha();
    this.verificarEntradaChefe();
    this.atualizarDicaTrecho();
    if (this.verificarGatilho(this.kaze.posicao)) return;
  }

  atualizar(dt: number, alfa: number): void {
    if (!this.kaze || !this.camera || !this.arma || !this.hud) return;
    const entrada = this.jogo.entrada;
    const mirando = this.jogando && entrada.segurando('Mouse2');
    if (this.jogando) this.camera.olhar(entrada, mirando);

    this.combate?.atualizarVisual(dt);
    this.chefe?.atualizarVisual(dt);
    // Ouvinte do áudio 3D: a câmera.
    const cam = this.jogo.motor.camera;
    this.jogo.audio.atualizarOuvinte(cam.position, cam.getWorldDirection(new THREE.Vector3()));
    this.legenda?.atualizar(dt);
    this.cinematica?.atualizar(dt);
    if (this.cinematica?.segurada && this.escolhaEmCurso && !this.escolhaUI) this.mostrarEscolha();
    this.kaze.interpolar(alfa, this.camera.yaw);
    this.kaze.atualizarEfeitos(dt);
    this.camera.atualizar(dt, this.kaze.posicaoVisual, mirando, this.kaze.usandoJetpack);
    if (this.cinematica?.ativo) this.cinematica.aplicar(this.jogo.motor.camera);
    // Fumaça saindo do bocal, para trás do Kaze.
    const yaw = this.camera.yaw;
    this.fumaca?.emitir(this.kaze.escapamento(yaw), new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), dt, this.kaze.usandoJetpack, this.kaze.intensidadeJetpack * config.feel.fumacaTaxa);
    this.fumaca?.atualizar(dt);
    // Câmera encostada no Kaze (quina, parede): some o corpo dele para não tapar a mira.
    this.kaze.malha.visible = this.camera.distanciaAtual >= config.camera.distanciaOcultarKaze;

    // Marcas de tiro somem aos poucos.
    this.efeitos?.atualizar(dt);
    // Contorno opcional: Kaze e inimigos vivos (só se a opção estiver ligada).
    if (config.grafico.contorno && this.combate && this.kaze) {
      this.jogo.motor.definirContorno([this.kaze.malha, ...this.combate.malhasVivas]);
    }

    const k = this.kaze;
    const a = this.arma;
    const escudo =
      k.escudoAtivo > 0 ? `ativo ${k.escudoAtivo.toFixed(1)}s` : k.escudoRecarga > 0 ? `${k.escudoRecarga.toFixed(1)}s` : 'pronto';
    this.hud.atualizar(dt, {
      vida: k.vida / config.kaze.vidaMaxima,
      jetpack: k.combustivel / config.jetpack.combustivelMaximo,
      escudo,
      pente: a.pente,
      escudoFracao: k.escudoAtivo > 0 ? k.escudoAtivo / config.escudo.duracao : k.escudoRecarga > 0 ? 1 - k.escudoRecarga / config.escudo.recarga : 1,
      reserva: a.reserva,
      recarregando: a.recarregando > 0,
      dispersao: a.dispersao,
      mirando,
    });

    this.jogo.posicaoKaze = k.posicaoVisual;
    // Sem o mouse travado: pede o clique (exceto durante a câmera de entrada).
    const pedirClique = this.ativa && !entrada.travado && !this.camera.emIntro;
    if (this.avisoClique) {
      this.avisoClique.hidden = !pedirClique;
      this.avisoClique.textContent = this.tempoFase > 0 ? 'Clique para continuar' : 'Clique para jogar';
    }
    if (entrada.automacao) this.publicarTelemetria(mirando);
    this.jogo.infoDepuracao = [
      `Trecho  ${LAYOUT.trechos[this.trecho].id}`,
      `Tempo    ${this.tempoFase.toFixed(1)} s`,
      `Inimigos ${this.combate?.vivos ?? 0} vivos, escudo bloqueou ${this.combate?.balasBloqueadas ?? 0}`,
      `Alvo    ${(() => { const q = this.combate?.maisProximo(k.posicaoVisual) ?? this.alvoChefe(); return q ? `${q.x.toFixed(2)}, ${q.y.toFixed(2)}, ${q.z.toFixed(2)}` : '-'; })()}`,
      `Mira    yaw ${(this.camera.angulos.yaw * 57.2958).toFixed(1)} pitch ${(this.camera.angulos.pitch * 57.2958).toFixed(1)}`,
      `Chefe    ${this.chefe ? `vida ${Math.round(this.chefe.vida)} (${this.chefe.estado})` : '-'}`,
      `Chão    ${k.noChao ? 'sim' : 'não'}${k.usandoJetpack ? ' (jetpack)' : ''}`,
      `Veloc.  ${k.velocidadeHorizontal.toFixed(1)} m/s`,
      `Ombro   ${this.camera.ladoDireito ? 'direito' : 'esquerdo'}`,
      `Mouse   ${entrada.travado ? 'travado' : 'livre'}`,
    ].join('\n');
  }

  /** Começo de uma onda: objetivo; na onda 2, câmera lenta por um instante e a dica do escudo. */
  private iniciarOnda(n: number, total: number, objetivo: string): void {
    this.hud?.mostrarObjetivo(`${objetivo} (onda ${n}/${total})`);
    if (n === 2) {
      this.camaraLentaTempo = config.escudo.camaraLentaDuracao;
      this.hud?.mostrarDica('Q: escudo de balas');
      this.dicaEscudoTempo = 4;
    }
  }

  /** Chefe do trecho do chefe, criado com a entrada na fase (a luta começa depois da cena de entrada). */
  private criarChefe(): void {
    this.chefe = null;
    if (!LAYOUT.trechos[this.trecho].chefe || !this.combate || !this.cena || !this.fisica || !this.kaze || !this.hud || !this.legenda) return;
    if (this.jogo.audio.tem(MUSICA_LUTA)) this.jogo.audio.tocarMusica(MUSICA_LUTA);
    this.chefe = new Chefe(
      {
        audio: this.jogo.audio,
        tremor: (f: number) => this.tremor(f),
        fisica: this.fisica,
        cena: this.cena,
        kaze: this.kaze,
        combate: this.combate,
        hud: this.hud,
        legenda: this.legenda,
        aoVirar: () => this.virada(),
        aoDerrotar: () => this.vitoria(),
      },
      new THREE.Vector3(...LAYOUT.chefe.posicao),
    );
  }

  /** Escolha no beco: a caixa de gatilho para o Kaze e começa a cena de câmera. */
  private verificarEscolha(): void {
    const e = LAYOUT.trechos[this.trecho].escolha;
    if (!e || this.escolhaFeita || !this.kaze || this.cinematica?.ativo) return;
    const [cx, cy, cz] = e.gatilho.centro;
    const [tx, ty, tz] = e.gatilho.tamanho;
    const p = this.kaze.posicao;
    if (Math.abs(p.x - cx) <= tx / 2 && Math.abs(p.y - cy) <= ty / 2 && Math.abs(p.z - cz) <= tz / 2) this.iniciarEscolha();
  }

  /** Cena de câmera do beco: os gângsters fogem e o senhor está encurralado; fica segurada até a escolha. */
  private iniciarEscolha(): void {
    if (!this.cinematica || !this.kaze || !this.camera) return;
    this.escolhaFeita = true;
    this.escolhaEmCurso = true;
    const f = frente(this.camera.yaw);
    const p = this.kaze.posicao;
    const costas = p.clone().addScaledVector(f, -4).add(new THREE.Vector3(0, 2.4, 0));
    const olhar = p.clone().addScaledVector(f, 12).add(new THREE.Vector3(0, 1.2, 0));
    const senhor = senhorPos();
    const roteiro: Roteiro = {
      duracao: 4.5,
      letterbox: true,
      escala: config.escolha.cenaCamera,
      segurar: true,
      camera: [
        { t: 0, pos: v3(costas), alvo: v3(olhar) },
        { t: 2.5, pos: [4, 3.2, -124], alvo: [-2, 1.2, -146] },
        { t: 4.5, pos: [-5, 2.6, -124], alvo: [senhor.x, 1.2, senhor.z] },
      ],
    };
    this.cinematica.tocar(roteiro);
  }

  /** Os dois botões: ajudar ou seguir. Ambos terminam com o Kaze salvando o senhor. */
  private mostrarEscolha(): void {
    const caixa = el('div', 'escolha');
    const ajudar = el('button', 'botao', '(←) Ajudar o senhor');
    ajudar.type = 'button';
    ajudar.addEventListener('click', () => this.escolher('ajudar'));
    const seguir = el('button', 'botao', 'Seguir os gângsters (→)');
    seguir.type = 'button';
    seguir.addEventListener('click', () => this.escolher('seguir'));
    caixa.append(ajudar, seguir);
    this.ui?.append(caixa);
    this.escolhaUI = caixa;
    ajudar.focus({ preventScroll: true });
  }

  /** Escolha feita: o Kaze ajuda (fala e volta) ou segue, olha para trás, fala e volta. */
  private escolher(qual: 'ajudar' | 'seguir'): void {
    if (!this.cinematica || !this.kaze || !this.camera) return;
    this.escolhaUI?.remove();
    this.escolhaUI = null;
    this.escolhaEmCurso = false;
    this.cinematica.concluir();
    const p = this.kaze.posicao.clone();
    const yaw0 = this.camera.yaw;
    const f = frente(yaw0);
    const senhor = senhorPos();
    const yawSenhor = this.yawPara(p, senhor);
    const direcaoSenhor = senhor.clone().sub(p).setY(0).normalize();
    const costasSenhor = p.clone().addScaledVector(direcaoSenhor, -3.5).add(new THREE.Vector3(0, 2.2, 0));
    const costas = p.clone().addScaledVector(f, -3.5).add(new THREE.Vector3(0, 2.2, 0));
    const cam = this.jogo.motor.camera.position;
    const alvoAtual = p.clone().add(new THREE.Vector3(0, 1.4, 0));
    const camA: [number, number, number] = [cam.x, cam.y, cam.z];
    const alvoA: [number, number, number] = [alvoAtual.x, alvoAtual.y, alvoAtual.z];
    const alvoSenhor: [number, number, number] = [senhor.x, senhor.y + 1.2, senhor.z];
    let roteiro: Roteiro;
    if (qual === 'ajudar') {
      roteiro = {
        duracao: 3.4,
        letterbox: true,
        camera: [
          { t: 0, pos: camA, alvo: alvoA },
          { t: 2.4, pos: v3(costasSenhor), alvo: alvoSenhor },
        ],
        falas: [{ t: 0.5, quem: 'Kaze', texto: '...porque não quero que ninguém sofra o que eu sofri.', duracao: 3.4 }],
      };
    } else {
      const meio = p.clone().addScaledVector(f, 2.5);
      roteiro = {
        duracao: 6.5,
        letterbox: true,
        kaze: [
          { t: 0, pos: v3(p), yaw: yaw0 },
          { t: 1.4, pos: v3(meio), yaw: yaw0 },
          { t: 2.2, pos: v3(meio), yaw: yaw0 },
          { t: 2.8, pos: v3(meio), yaw: yaw0 + Math.PI },
          { t: 4.6, pos: v3(meio), yaw: yaw0 + Math.PI },
          { t: 5.4, pos: v3(p), yaw: yaw0 + Math.PI },
          { t: 6.0, pos: v3(p), yaw: yawSenhor },
        ],
        camera: [
          { t: 0, pos: camA, alvo: alvoA },
          { t: 2.6, pos: v3(costas), alvo: v3(p.clone().add(new THREE.Vector3(0, 1.2, 0))) },
          { t: 6.5, pos: v3(costasSenhor), alvo: alvoSenhor },
        ],
        falas: [{ t: 3.0, quem: 'Kaze', texto: '...porque não quero que ninguém sofra o que eu sofri.', duracao: 3.4 }],
      };
    }
    this.cinematica.tocar(roteiro, {
      aoKaze: qual === 'seguir' ? (pos, yaw) => { this.kaze?.teleportar(pos); if (this.camera) this.camera.yaw = yaw; } : undefined,
      aoFim: () => this.fimEscolha(yawSenhor),
    });
  }

  /** Depois da cena da escolha: a câmera volta para trás do Kaze, olhando o senhor, sem salto. */
  private fimEscolha(yawSenhor: number): void {
    if (!this.cinematica || !this.camera) return;
    this.camera.yaw = yawSenhor;
    this.camera.pitch = -0.12;
    this.camera.iniciarIntro(this.cinematica.posCamera.clone(), this.cinematica.alvoCamera.clone(), config.camera.fov, 1.0);
  }

  /** Entrada do chefe: quando o Kaze chega perto, cena curta (pulável) e a luta começa. */
  private verificarEntradaChefe(): void {
    const e = LAYOUT.chefe.entrada;
    if (!this.chefe || this.chefeEntradaFeita || !this.kaze || !this.cinematica || this.cinematica.ativo) return;
    if (this.kaze.posicao.z > e.centro[2] + e.tamanho[2] / 2) return;
    this.chefeEntradaFeita = true;
    const boss = new THREE.Vector3(...LAYOUT.chefe.posicao);
    const yaw = this.yawPara(this.kaze.posicao, boss);
    this.cinematica.tocar(
      {
        duracao: 3.2,
        letterbox: true,
        camera: [
          { t: 0, pos: [0, 2.3, -170], alvo: [0, 1.8, -190] },
          { t: 3.2, pos: [4, 3.4, -176], alvo: [0, 1.5, -192] },
        ],
        falas: [{ t: 0.4, quem: 'Marretão', texto: 'Olha só... um moleque querendo bancar o herói.', duracao: 3 }],
      },
      {
        aoFim: () => {
          if (this.camera) this.camera.yaw = yaw;
          this.chefe?.iniciar();
        },
      },
    );
  }

  /** O chefe perdeu metade da vida: cena curta e fase 2 (rápida, com o barril). */
  private virada(): void {
    if (!this.cinematica || !this.chefe) return;
    const cam = this.jogo.motor.camera.position;
    const b = this.chefe.posicao;
    this.cinematica.tocar(
      {
        duracao: 2.8,
        letterbox: true,
        camera: [
          { t: 0, pos: [cam.x, cam.y, cam.z], alvo: [b.x, b.y + 1.5, b.z] },
          { t: 1.6, pos: [b.x + 2.5, b.y + 2.4, b.z - 4], alvo: [b.x, b.y + 1.6, b.z] },
        ],
        falas: [{ t: 0.3, quem: 'Marretão', texto: 'Agora eu fiquei bravo.', duracao: 2.4 }],
      },
      { aoFim: () => this.chefe?.retomarFase2() },
    );
  }

  /** O chefe caiu: o Kaze vira as costas e vai até o senhor. Depois, os quadrinhos finais. */
  private vitoria(): void {
    if (!this.cinematica || !this.kaze || !this.camera) return;
    const p0 = this.kaze.posicao.clone();
    const yaw0 = this.camera.yaw;
    const meio = new THREE.Vector3(0, 0, -150);
    const senhor = senhorPos();
    const fim = new THREE.Vector3(senhor.x + 2.2, 0, senhor.z);
    const yaw1 = this.yawPara(meio, fim);
    const yaw2 = this.yawPara(fim, senhor);
    const camPonto = (q: THREE.Vector3): [number, number, number] => [q.x, q.y + 2.4, q.z + 4];
    const alvoPonto = (q: THREE.Vector3): [number, number, number] => [q.x, q.y + 1.2, q.z - 6];
    this.cinematica.tocar(
      {
        duracao: 8,
        letterbox: true,
        kaze: [
          { t: 0, pos: v3(p0), yaw: yaw0 },
          { t: 3.6, pos: v3(meio), yaw: yaw1 },
          { t: 7.2, pos: v3(fim), yaw: yaw2 },
        ],
        camera: [
          { t: 0, pos: camPonto(p0), alvo: alvoPonto(p0) },
          { t: 3.6, pos: camPonto(meio), alvo: alvoPonto(meio) },
          { t: 7.2, pos: camPonto(fim), alvo: alvoPonto(fim) },
        ],
      },
      {
        aoKaze: (pos, yaw) => {
          this.kaze?.teleportar(pos);
          if (this.camera) this.camera.yaw = yaw;
        },
        aoFim: () => this.jogo.maquina.trocar('Quadrinhos', { qual: 'final' } satisfies DadosQuadrinhos),
      },
    );
  }

  /** Ponto de mira no chefe (peito), enquanto ele está vivo; para a depuração. */
  private alvoChefe(): THREE.Vector3 | null {
    if (!this.chefe || this.chefe.estado === 'morto' || this.chefe.estado === 'morrendo') return null;
    return this.chefe.posicao.add(new THREE.Vector3(0, 1.2, 0));
  }

  /** Yaw da câmera para olhar de de até para (no plano). */
  private yawPara(de: THREE.Vector3, para: THREE.Vector3): number {
    return Math.atan2(-(para.x - de.x), -(para.z - de.z));
  }

  /** Dados para a Derrota voltar ao checkpoint certo (trecho e onda do tiroteio). */
  private dadosDerrota(): DadosFase {
    return { trecho: this.trecho, onda: this.combate?.proxima, tutorialFeito: this.tutorialFeito };
  }

  /** A Derrota abre por cima da fase congelada (em cinza), sem desmontar nada. */
  private morrer(): void {
    this.salvar();
    this.jogo.maquina.empilhar('Derrota', this.dadosDerrota());
  }

  /** Combate do trecho (ondas do tiroteio), se o trecho tiver ondas. */
  private criarCombate(inicio: number): void {
    this.combate = null;
    const t = LAYOUT.trechos[this.trecho];
    const ondas = t.ondas ?? [];
    if (!ondas.length && !t.chefe) return;
    if (!this.cena || !this.fisica || !this.kaze || !this.hud) return;
    const barris: Vec3[] = [];
    for (const b of t.blocos) {
      if (b.tipo === 'destaque' && b.nome === 'barril' && b.aceso) barris.push([b.x, b.y ?? 0, b.z]);
    }
    if (this.jogo.audio.tem(MUSICA_LUTA)) this.jogo.audio.tocarMusica(MUSICA_LUTA);
    this.combate = new Combate(
      {
        audio: this.jogo.audio,
        cena: this.cena,
        fisica: this.fisica,
        kaze: this.kaze,
        hud: this.hud,
        ondas,
        coberturas: LAYOUT.coberturas,
        barris,
        // Área da rua do tiroteio, onde a grade de navegação é montada.
        limites: { minX: -12, maxX: 12, minZ: -106, maxZ: -62 },
        aoBloquearTiro: () => this.sons?.aoBloquearTiro(),
        aoIniciarOnda: (n, total) => this.iniciarOnda(n, total, t.objetivo),
        aoConcluirOnda: (proxima) => {
          this.hud?.mostrarObjetivo(
            proxima < ondas.length ? `Objetivo: onda ${proxima} limpa. Siga, a próxima vem à frente.` : 'Objetivo: siga em frente',
          );
          this.reabastecer();
          this.salvar();
        },
      },
      inicio,
    );
    if (inicio >= ondas.length) this.hud?.mostrarObjetivo('Objetivo: siga em frente');
  }

  /** Jetpack e dica liberados pelo trecho atual (a dica some quando o trecho muda). */
  private aplicarTrecho(): void {
    const liberado = LAYOUT.trechos.slice(0, this.trecho + 1).some((t) => t.jetpack);
    if (this.kaze) this.kaze.jetpackLiberado = liberado;
    this.hud?.mostrarJetpack(liberado);
    this.dicaFeita = false;
    this.dicaAtiva = false;
    this.hud?.mostrarDica(null);
  }

  /** Mostra a dica do trecho ao se aproximar; esconde quando o jetpack é usado ou ao passar. */
  private atualizarDicaTrecho(): void {
    const d = LAYOUT.trechos[this.trecho].dica;
    if (!d || !this.kaze || this.dicaFeita || this.tutorial) return;
    if (this.kaze.usandoJetpack) {
      this.dicaFeita = true;
      this.dicaAtiva = false;
      this.hud?.mostrarDica(null);
      return;
    }
    const z = this.kaze.posicao.z;
    const deve = z < d.de && z > d.ate;
    if (deve !== this.dicaAtiva) {
      this.dicaAtiva = deve;
      this.hud?.mostrarDica(deve ? d.texto : null);
    }
  }

  /** Pedaço do mapa onde o Kaze nasce no trecho (o primeiro usa a posição inicial do layout). */
  private checkpointDe(i: number, onda?: number): THREE.Vector3 {
    const ondas = LAYOUT.trechos[i].ondas ?? [];
    if (onda !== undefined && ondas[onda]) {
      return new THREE.Vector3(...ondas[onda].checkpoint);
    }
    const v: Vec3 = i === 0 ? LAYOUT.kaze.inicio : (LAYOUT.trechos[i].checkpoint ?? LAYOUT.kaze.inicio);
    return new THREE.Vector3(...v);
  }

  /** Entrar numa caixa de gatilho passa para o trecho seguinte. Devolve true se trocou de tela. */
  private verificarGatilho(pos: THREE.Vector3): boolean {
    const g = LAYOUT.trechos[this.trecho].gatilho;
    if (!g) return false;
    if (this.combate && !this.combate.podeAvancar) return false;
    // Vale ter cruzado o plano do gatilho (em qualquer altura e largura): com o jetpack,
    // o Kaze pode passar voando por cima da caixa, e aí o trecho nunca avançava.
    const [, , cz] = g.centro;
    const [, , tz] = g.tamanho;
    return pos.z <= cz + tz / 2 ? this.avancarTrecho() : false;
  }

  /** Vai para o próximo trecho sem teleportar (o gatilho já está do lado seguinte). */
  private avancarTrecho(): boolean {
    this.trecho++;
    if (this.trecho >= LAYOUT.trechos.length) {
      this.concluirCapitulo();
      return true;
    }
    if (this.trecho === 1) this.encerrarTutorial();
    this.aplicarTrecho();
    // Combate do novo trecho (ondas, se houver): o anterior sai da cena.
    this.combate?.projeteis.liberar();
    this.criarCombate(0);
    this.hud?.mostrarObjetivo(LAYOUT.trechos[this.trecho].objetivo);
    this.reabastecer();
    this.salvar();
    return false;
  }

  /** Checkpoint: completa a reserva de balas (o pente fica como está). */
  private reabastecer(): void {
    if (this.arma) this.arma.reserva = Math.max(this.arma.reserva, config.arma.reabastecerReserva);
  }

  /** Fim do capítulo: o checkpoint some (o próximo "Jogar" começa do início) e entram os quadrinhos finais. */
  private concluirCapitulo(): void {
    apagarCheckpoint();
    this.jogo.maquina.trocar('Quadrinhos', { qual: 'final' } satisfies DadosQuadrinhos);
  }

  /** Botão de teste: pula para o próximo trecho e teleporta o Kaze para o checkpoint dele. */
  private pularTrecho(): void {
    if (this.trecho + 1 >= LAYOUT.trechos.length) {
      this.concluirCapitulo();
      return;
    }
    this.avancarTrecho();
    this.kaze?.teleportar(this.checkpointDe(this.trecho));
  }

  /** Monta a cena inteira a partir do layout: luz, chão, cidade, inimigos e chefe. */
  private montarCena(fisica: Fisica): THREE.Scene {
    const cena = new THREE.Scene();
    cena.background = new THREE.Color(0x10142a);
    aplicarCeu(cena, this.jogo.motor.renderer);
    cena.fog = new THREE.Fog(0x10142a, 50, 170);

    cena.add(new THREE.HemisphereLight(0x8aa0ff, 0x302020, 0.8));
    const lua = new THREE.DirectionalLight(0xcfd8ff, 1.6);
    lua.position.set(20, 40, 10);
    lua.castShadow = true;
    lua.shadow.mapSize.set(2048, 2048);
    Object.assign(lua.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 150 });
    cena.add(lua);

    // Chão contínuo de todos os trechos (40 m de largura, de z=15 a z=-215).
    const chao = new THREE.Mesh(
      new THREE.BoxGeometry(40, 1, 230),
      new THREE.MeshStandardMaterial({ color: 0x3a3f4f, roughness: 0.9 }),
    );
    chao.position.set(0, -0.5, -100);
    chao.receiveShadow = true;
    cena.add(chao);
    fisica.caixaFixa(0, -0.5, -100, 40, 1, 230);

    this.cidade = new Cidade(cena, fisica);
    LAYOUT.trechos.forEach((t, i) => {
      this.cidade?.construir(t.blocos);
      this.cidade?.inimigos(LAYOUT.inimigos, i);
    });
    return cena;
  }

  private iniciarTutorial(): void {
    const t = LAYOUT.tutorial;
    for (const a of t.alvos) {
      const parte = this.cidade!.alvo(a);
      this.alvosVivos.add(a.id);
      for (const c of parte.colisores) this.alvos.set(c.handle, a.id);
    }
    this.tutorial = new Tutorial(this.hud!, t, t.alvos.length);
    this.tutorial.aoAlvosCompletos = () => {
      this.removerBarreira();
      this.tutorialFeito = true;
      this.salvar();
    };
    this.tutorial.iniciar();
  }

  /** Tira o que sobrou do tutorial (alvos e dica) quando o jogador sai do telhado. */
  private encerrarTutorial(): void {
    if (!this.tutorial) return;
    this.tutorial = null;
    this.hud?.mostrarDica(null);
    for (const id of this.alvosVivos) {
      const parte = this.cidade?.partes.get(id);
      if (parte) this.removerParte(parte);
    }
    this.alvosVivos.clear();
    this.removerBarreira();
  }

  private aoAcertar(acerto: Acerto): void {
    const { ponto, colisor, normal } = acerto;
    // Chefe: o tiro no corpo dele dá dano; no barril, explode o barril no ar.
    if (this.chefe && colisor.handle === this.chefe.colisor.handle) {
      this.marcar(ponto, normal);
      this.hud?.marcarAcerto(false);
      this.pausarMundo(config.feel.pausaAcerto);
      this.chefe.receberDano(acerto.dano);
      return;
    }
    if (this.chefe && colisor.handle === this.chefe.handleBarril) {
      this.marcar(ponto, normal);
      this.chefe.explodirBarril();
      return;
    }
    const inimigo = this.combate?.aoAcertar(acerto);
    if (inimigo?.inimigo) {
      this.marcar(ponto, normal);
      this.hud?.marcarAcerto(inimigo.cabeca);
      if (inimigo.abateu) {
        // Morte: partículas e um estalo com variação de tom (cada abate soa um pouco diferente).
        this.efeitos?.morte(ponto);
        this.jogo.audio.tocarEm(SONS.dano, ponto, 0.8, 'efeitos', 0.8 + Math.random() * 0.3);
        this.pausarMundo(config.feel.pausaAbate);
      } else {
        this.pausarMundo(config.feel.pausaAcerto);
      }
      return;
    }
    this.marcar(ponto, normal);
    this.hud?.marcarAcerto();
    const id = this.alvos.get(colisor.handle);
    if (id && this.alvosVivos.has(id)) this.abaterAlvo(id);
  }

  /** Para o mundo por `segundos` (hit stop). Pegar a pausa maior se já houver uma. */
  private pausarMundo(segundos: number): void {
    this.pausaImpacto = Math.max(this.pausaImpacto, segundos);
  }

  /** Tremor de câmera, se a opção "Tremor de tela" estiver ligada. */
  private tremor(forca: number): void {
    if (forca > 0 && settings.obter('tremorDeTela')) this.camera?.impactar(forca);
  }

  /** Visual de um tiro: flash, cápsula e rastro. `fim` é onde a bala parou. */
  private aoTiro(boca: THREE.Vector3, fim: THREE.Vector3, _acerto: Acerto | null): void {
    if (!this.kaze || !this.camera || !this.efeitos) return;
    const yaw = this.camera.yaw;
    // Direita da câmera (de onde a cápsula sai) e o chão sob os pés do Kaze.
    const direita = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const ejecao = this.kaze.posicao.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(direita, 0.15);
    this.efeitos.tiro(boca, fim, ejecao, direita, this.kaze.posicao.y);
  }

  private abaterAlvo(id: string): void {
    this.alvosVivos.delete(id);
    const parte = this.cidade?.partes.get(id);
    if (parte) this.removerParte(parte);
    this.tutorial?.alvoAbatido();
  }

  /** Abre a saída do telhado (a barreira some). */
  private removerBarreira(): void {
    if (this.barreiraAberta) return;
    this.barreiraAberta = true;
    const parte = this.cidade?.partes.get(LAYOUT.tutorial.barreiraId);
    if (parte) this.removerParte(parte);
  }

  private removerParte(parte: Parte): void {
    for (const m of parte.malhas) {
      this.cena?.remove(m);
      m.geometry.dispose();
    }
    for (const c of parte.colisores) this.fisica?.remover(c);
    parte.malhas = [];
    parte.colisores = [];
  }

  private montarUi(): void {
    this.ui = el('section', 'tela tela-fase');
    this.hud = new Hud(this.ui);
    this.legenda = new Legenda(this.ui);
    this.cinematica = new Cinematica(this.legenda, this.ui, config.camera.fov);
    // Atalhos de teste: só aparecem com o painel de depuração (F1) aberto.
    const teste = el('div', 'hud-teste');
    teste.append(
      botoes(this.jogo, [
        { texto: 'Próximo trecho', acao: () => this.pularTrecho() },
        { texto: 'Morrer (teste)', acao: () => this.morrer() },
      ]),
    );
    // Sem o mouse travado (começo da fase, volta da Pausa), um clique trava.
    this.avisoClique = el('button', 'aviso-clique', 'Clique para jogar');
    this.avisoClique.type = 'button';
    this.avisoClique.addEventListener('click', () => this.jogo.entrada.travarMouse());
    this.ui.append(teste, this.avisoClique);
    this.jogo.ui.append(this.ui);
  }

  /** Estado legível pelos testes automáticos (só no modo automação; não muda o jogo). */
  private publicarTelemetria(mirando: boolean): void {
    const k = this.kaze!;
    const c = this.camera!;
    const alvo = this.combate?.maisProximo(k.posicaoVisual);
    this.jogo.telemetria.fase = {
      trecho: LAYOUT.trechos[this.trecho].id,
      onda: this.combate?.proxima ?? null,
      ondaAtiva: this.combate?.ativa ?? false,
      vivos: this.combate?.vivos ?? 0,
      kaze: [k.posicao.x, k.posicao.y, k.posicao.z],
      vida: k.vida,
      combustivel: k.combustivel,
      noChao: k.noChao,
      camera: this.jogo.motor.camera.position.toArray(),
      yaw: c.angulos.yaw,
      pitch: c.angulos.pitch,
      mirando,
      emIntro: c.emIntro,
      pente: this.arma!.pente,
      reserva: this.arma!.reserva,
      recarregando: this.arma!.recarregando > 0,
      alvo: alvo ? [alvo.x, alvo.y, alvo.z] : null,
      alvosTreino: LAYOUT.tutorial.alvos.filter((a) => this.alvosVivos.has(a.id)).map((a) => a.posicao),
      chefe: this.chefe && this.chefe.estado !== 'morto' ? [this.chefe.posicao.x, this.chefe.posicao.y + 1.6, this.chefe.posicao.z] : null,
      chefeVida: this.chefe?.vida ?? 0,
      tempoFase: this.tempoFase,
      dica: this.ui?.querySelector('.hud-dica')?.textContent ?? '',
    };
  }

  /** Marca de bala e faíscas no ponto do impacto, viradas para a superfície. */
  private marcar(ponto: THREE.Vector3, normal: THREE.Vector3): void {
    this.efeitos?.impacto(ponto, normal);
  }
}
