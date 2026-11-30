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
import { settings } from '../core/settings';
import { apagarCheckpoint, salvarCheckpoint } from '../core/progresso';
import { Fumaca } from '../personagens/fumaca';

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
  private hud: Hud | null = null;
  private tutorial: Tutorial | null = null;
  private ui: HTMLElement | null = null;
  /** Colisor (handle) -> id do alvo de treino. */
  private alvos = new Map<number, string>();
  private alvosVivos = new Set<string>();
  private barreiraAberta = false;
  private marcas: THREE.Mesh[] = [];
  private fumaca: Fumaca | null = null;
  private combate: Combate | null = null;
  /** Tempo de jogo na fase, em segundos (só conta com o mouse travado). */
  private tempoFase = 0;
  /** Câmera lenta do combate (s restantes) e dica do escudo (s restantes), ao começar a onda 2. */
  private camaraLentaTempo = 0;
  private dicaEscudoTempo = 0;
  /** Dica do trecho (ex.: jetpack no muro): mostrada ao se aproximar, até usar o jetpack. */
  private dicaFeita = false;
  private dicaAtiva = false;
  private trecho = 0;
  private ativa = false;
  /** Alvos do telhado derrubados: ao voltar de um checkpoint, a saída já está aberta. */
  private tutorialFeito = false;
  /** Marretão provisório: colisores e vida. */
  private chefeParte: Parte | null = null;
  private chefeVida = 0;
  private avisoClique: HTMLButtonElement | null = null;

  constructor(private jogo: Jogo) {}

  entrar(dados?: unknown): void {
    const inicioMontagem = performance.now();
    const d = (dados as DadosFase | undefined) ?? {};
    this.trecho = Math.min(d.trecho ?? 0, LAYOUT.trechos.length - 1);
    this.tutorialFeito = d.tutorialFeito === true;
    this.chefeVida = config.chefe.vida;
    this.fisica = new Fisica();
    this.cena = this.montarCena(this.fisica);
    this.fumaca = new Fumaca(this.cena);

    const onda = (dados as DadosFase | undefined)?.onda;
    this.kaze = new Kaze(this.fisica, this.checkpointDe(this.trecho, onda));
    this.tempoFase = 0;
    this.cena.add(this.kaze.malha);
    this.camera = new CameraOmbro(this.jogo.motor.camera, this.fisica, this.kaze.colisor);
    this.arma = new Arma(this.fisica, this.kaze.colisor);
    this.arma.aoAtirar = () => this.camera?.recuar(config.arma.recuo);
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
    this.hud?.mostrarObjetivo(LAYOUT.trechos[this.trecho].objetivo);

    if (this.trecho === 0 && !this.tutorialFeito) {
      this.iniciarTutorial(); // troca o objetivo para o do tutorial
    } else {
      // Voltou de um checkpoint depois dos alvos do telhado: a saída já está aberta.
      this.removerBarreira();
      if (this.trecho === 0) this.hud?.mostrarObjetivo(LAYOUT.tutorial.objetivos.saida);
    }
    this.aplicarChefe();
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
    this.combate?.projeteis.liberar();
    this.combate = null;
    this.cena = null;
    this.cidade = null;
    this.fisica?.liberar();
    this.fisica = null;
    this.kaze = null;
    this.camera = null;
    this.arma = null;
    this.marcas = [];
    this.chefeParte = null;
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
    return this.ativa && this.jogo.entrada.travado && !this.camera?.emIntro;
  }

  passoFixo(dt: number): void {
    if (!this.fisica || !this.kaze || !this.camera || !this.arma) return;
    const entrada = this.jogo.entrada;
    const jogando = this.jogando;
    const mirando = jogando && entrada.segurando('Mouse2');

    if (jogando && entrada.apertou('KeyV')) this.camera.trocarOmbro();

    this.kaze.aplicarConfig();
    if (jogando) {
      this.kaze.passo(dt, entrada, this.camera.yaw, mirando);
      this.arma.passo(dt, entrada, this.jogo.motor.camera, {
        mirando,
        correndo: this.kaze.correndo,
        andando: this.kaze.andando,
        boca: this.kaze.boca(this.camera.yaw),
      });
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

    if (this.kaze.vida <= 0 || this.kaze.posicao.y < LIMITE_QUEDA) {
      this.morrer();
      return;
    }
    this.atualizarDicaTrecho();
    if (this.verificarGatilho(this.kaze.posicao)) return;
  }

  atualizar(dt: number, alfa: number): void {
    if (!this.kaze || !this.camera || !this.arma || !this.hud) return;
    const entrada = this.jogo.entrada;
    const mirando = this.jogando && entrada.segurando('Mouse2');
    if (this.jogando) this.camera.olhar(entrada, mirando);

    this.combate?.atualizarVisual(dt);
    this.kaze.interpolar(alfa, this.camera.yaw);
    this.kaze.atualizarEfeitos(dt);
    this.camera.atualizar(dt, this.kaze.posicaoVisual, mirando, this.kaze.usandoJetpack);
    // Fumaça saindo do bocal, para trás do Kaze.
    const yaw = this.camera.yaw;
    this.fumaca?.emitir(this.kaze.escapamento(yaw), new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), dt, this.kaze.usandoJetpack);
    this.fumaca?.atualizar(dt);
    // Câmera encostada no Kaze (quina, parede): some o corpo dele para não tapar a mira.
    this.kaze.malha.visible = this.camera.distanciaAtual >= config.camera.distanciaOcultarKaze;

    // Marcas de tiro somem aos poucos.
    for (const m of this.marcas) m.scale.multiplyScalar(Math.exp(-dt * 1.5));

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
      `Alvo    ${(() => { const q = this.combate?.maisProximo(k.posicaoVisual); return q ? `${q.x.toFixed(2)}, ${q.y.toFixed(2)}, ${q.z.toFixed(2)}` : '-'; })()}`,
      `Mira    yaw ${(this.camera.angulos.yaw * 57.2958).toFixed(1)} pitch ${(this.camera.angulos.pitch * 57.2958).toFixed(1)}`,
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
    const ondas = t.ondas;
    if (!ondas?.length || !this.cena || !this.fisica || !this.kaze || !this.hud) return;
    const barris: Vec3[] = [];
    for (const b of t.blocos) {
      if (b.tipo === 'destaque' && b.nome === 'barril' && b.aceso) barris.push([b.x, b.y ?? 0, b.z]);
    }
    this.combate = new Combate(
      {
        cena: this.cena,
        fisica: this.fisica,
        kaze: this.kaze,
        hud: this.hud,
        ondas,
        coberturas: LAYOUT.coberturas,
        barris,
        // Área da rua do tiroteio, onde a grade de navegação é montada.
        limites: { minX: -12, maxX: 12, minZ: -106, maxZ: -62 },
        aoBloquearTiro: () => this.jogo.audio.bip('escudo'),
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
    this.aplicarChefe();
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

  /** No trecho do chefe, mostra a barra do Marretão. */
  private aplicarChefe(): void {
    const noChefe = LAYOUT.trechos[this.trecho].id === 'chefe' && this.chefeVida > 0;
    this.hud?.mostrarChefe(noChefe ? this.chefeVida / config.chefe.vida : null);
  }

  /** Tiro no Marretão provisório. Devolve true se o colisor era dele. */
  private acertarChefe(colisor: number, dano: number): boolean {
    if (!this.chefeParte?.colisores.some((c) => c.handle === colisor)) return false;
    if (LAYOUT.trechos[this.trecho].id !== 'chefe' || this.chefeVida <= 0) return true;
    this.chefeVida = Math.max(0, this.chefeVida - dano);
    this.hud?.mostrarChefe(this.chefeVida / config.chefe.vida);
    if (this.chefeVida <= 0) {
      this.removerParte(this.chefeParte);
      this.concluirCapitulo();
    }
    return true;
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
    this.chefeParte = this.cidade.chefe(LAYOUT.chefe.posicao, LAYOUT.chefe.escala);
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
    const { ponto, colisor } = acerto;
    const inimigo = this.combate?.aoAcertar(acerto);
    if (inimigo?.inimigo) {
      this.marcar(ponto);
      this.hud?.marcarAcerto(inimigo.cabeca);
      return;
    }
    this.marcar(ponto);
    this.hud?.marcarAcerto();
    if (this.acertarChefe(colisor.handle, acerto.dano)) return;
    const id = this.alvos.get(colisor.handle);
    if (id && this.alvosVivos.has(id)) this.abaterAlvo(id);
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
    const chefe = LAYOUT.chefe.posicao;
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
      chefe: this.chefeVida > 0 ? [chefe[0], chefe[1] + 1.6, chefe[2]] : null,
      chefeVida: this.chefeVida,
      tempoFase: this.tempoFase,
      dica: this.ui?.querySelector('.hud-dica')?.textContent ?? '',
    };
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
