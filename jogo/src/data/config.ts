// Todos os números de jogo ficam aqui. Ajuste sem mexer na lógica.
// O painel de depuração (F1) edita este objeto ao vivo; os valores voltam
// ao padrão quando a página recarrega.
// Unidades: metros, segundos, graus. Valores marcados [ESTIMATIVA] são chutes
// iniciais para o greybox; os de [WIREFRAME] vêm da nota de wireframes.

export const config = {
  fisica: {
    /** Passo fixo da física, em Hz. */
    frequencia: 60,
    /** Máximo de passos por quadro, para não travar se o quadro demorar. */
    maxPassosPorQuadro: 5,
    /** Gravidade (m/s², negativa para baixo). [ESTIMATIVA] */
    gravidade: -24,
  },

  kaze: {
    /** Cápsula provisória. */
    raio: 0.4,
    meiaAltura: 0.5,
    /** Tamanho só do visual (o colisor continua o mesmo). Menor = Kaze menos "pílula gigante". */
    escalaVisual: 0.7,
    /** Velocidade andando (m/s). [ESTIMATIVA] */
    velocidadeAndar: 5,
    /** Velocidade correndo com Shift (m/s). [ESTIMATIVA] */
    velocidadeCorrer: 8.5,
    /** Velocidade andando enquanto mira com o botão direito (m/s). [ESTIMATIVA] */
    velocidadeMirando: 3,
    /** Aceleração até a velocidade desejada, no chão (m/s²). [ESTIMATIVA] */
    aceleracao: 36,
    /** Desaceleração ao soltar as teclas, no chão (m/s²). [ESTIMATIVA] */
    desaceleracao: 48,
    /** Velocidade vertical inicial do pulo (m/s). [ESTIMATIVA] */
    velocidadePulo: 8.5,
    /** Tempo depois de sair da beirada em que o pulo ainda vale (coyote time, s). [ESTIMATIVA] */
    tempoCoyote: 0.12,
    /** Quanto do controle horizontal sobra no ar (0 a 1). [ESTIMATIVA] */
    controleNoAr: 0.6,
    /** Altura máxima de degrau que sobe sozinho (m). */
    alturaDegrau: 0.35,
    /** Inclinação máxima que dá para subir andando (graus). */
    inclinacaoMaxima: 45,
    /** Vida máxima. [ESTIMATIVA] */
    vidaMaxima: 100,
  },

  jetpack: {
    /** Combustível máximo (segundos de voo contínuo). [ESTIMATIVA] */
    combustivelMaximo: 2,
    /** Aceleração para cima enquanto segura Espaço no ar (m/s²). [ESTIMATIVA] */
    empuxo: 40,
    /** Velocidade máxima de subida (m/s). [ESTIMATIVA] */
    velocidadeMaximaSubida: 7,
    /** Impulso para a frente (direção da câmera) enquanto voa (m/s²). [ESTIMATIVA] */
    impulsoFrente: 10,
    /** Velocidade horizontal máxima que o impulso leva (m/s). [ESTIMATIVA] */
    velocidadeMaximaFrente: 6,
    /** Recarga por segundo no chão (unidades de combustível/s). [WIREFRAME: recarrega no chão] */
    recargaNoChao: 1.2,
    /** Atraso antes de recarregar depois de pousar (s). [ESTIMATIVA] */
    atrasoRecarga: 0.3,
  },

  escudo: {
    /** Duração do escudo de balas (s). [WIREFRAME: 3 s] */
    duracao: 3,
    /** Recarga depois de usar (s). [WIREFRAME: HUD mostra 6 s] */
    recarga: 6,
    /** Fração do dano de frente que o escudo bloqueia (0 a 1). [WIREFRAME: bloqueia tiros de frente] */
    bloqueio: 1,
    /** Raio do escudo curvo, em metros, e meio-ângulo da curva para cada lado (graus). [ESTIMATIVA] */
    raio: 1.2,
    anguloGraus: 70,
    /** Velocidade do Kaze enquanto o escudo está ativo (fração da normal). [ESTIMATIVA] */
    fatorVelocidade: 0.6,
    /** Câmera lenta ao começar a onda 2 (a onda que ensina o escudo): duração (s) e fração do tempo. [ESTIMATIVA] */
    camaraLentaDuracao: 1.2,
    camaraLentaFator: 0.35,
  },

  arma: {
    /** Dano por tiro. [ESTIMATIVA] */
    dano: 12,
    /** Cadência (tiros por segundo), estilo fuzil. [ESTIMATIVA] */
    cadencia: 9,
    /** Balas no pente. [ESTIMATIVA] */
    pente: 30,
    /** Munição de reserva inicial. [WIREFRAME: HUD mostra 18 / 60] */
    reserva: 60,
    /** Cada checkpoint (fim de onda, troca de trecho) completa a reserva até este valor. Sem isso, as balas acabam antes do chefe. */
    reabastecerReserva: 60,
    /**
     * Sem nenhuma bala (pente e reserva zerados) por `tempo` segundos, a reserva ganha `balas`.
     * Provisório até existir munição para pegar no mapa: sem isso o jogador ficava sem saída no meio da onda.
     */
    emergencia: { tempo: 3, balas: 30 },
    /** Tempo de recarga (s). [ESTIMATIVA] */
    tempoRecarga: 1.6,
    /** Alcance do tiro (m). [ESTIMATIVA] */
    alcance: 120,
    /** Dispersão do tiro em graus, por estado: parado, andando e correndo. [ESTIMATIVA] */
    espalhamento: { parado: 0.6, andando: 1.6, correndo: 4 },
    /** Fração da dispersão usada enquanto mira com o botão direito. [ESTIMATIVA] */
    fatorMirando: 0.25,
    /** Dispersão extra que cada tiro acrescenta, e o máximo dela (graus). Volta sozinha. [ESTIMATIVA] */
    aberturaPorTiro: 0.35,
    aberturaMaxima: 2.5,
    /** Quanto a abertura volta por segundo (graus/s). [ESTIMATIVA] */
    recuperacaoAbertura: 3,
    /** Recuo vertical por tiro (graus). Volta sozinho. [ESTIMATIVA] */
    recuo: 0.6,
    /** Velocidade com que o recuo volta (1/s; maior = volta mais rápido). [ESTIMATIVA] */
    retornoRecuo: 12,
  },

  /** Mira e marcadores do HUD (pixels). */
  mira: {
    /** Distância mínima das quatro hastes do centro, parada e mirando. */
    distanciaParada: 7,
    distanciaMirando: 3,
    /** Pixels de abertura por grau de dispersão. */
    pixelsPorGrau: 9,
    /** Tempo que o marcador de acerto fica na tela (s). */
    tempoMarcadorAcerto: 0.18,
  },

  camera: {
    /** Campo de visão normal e mirando (graus). [ESTIMATIVA] */
    fov: 70,
    fovMirando: 50,
    /** Distância atrás do Kaze, normal e mirando (m). [ESTIMATIVA] */
    distancia: 4.2,
    distanciaMirando: 2.2,
    /** Deslocamento para o lado (por cima do ombro direito) e altura (m). */
    ombro: 0.7,
    altura: 1.5,
    /** Limites do olhar para cima e para baixo (graus). */
    pitchMinimo: -70,
    pitchMaximo: 60,
    /** Suavização da transição de mira (quanto maior, mais rápido). */
    suavizacao: 12,
    /** Quanto a câmera se afasta do Kaze durante o voo do jetpack (m). [ESTIMATIVA] */
    afastamentoVoo: 1.2,
    /** Tremor ao pousar: queda (m/s) acima de que treme; metros de tremor por m/s extra; velocidade com que volta (1/s). [ESTIMATIVA] */
    impactoLimiarQueda: 5,
    impactoForca: 0.02,
    impactoDecaimento: 9,
    /** Raio da esfera de colisão da câmera: ela para antes de encostar na parede (m). */
    raioColisao: 0.25,
    /** Distância mínima da câmera ao Kaze quando há parede atrás (m): fora do corpo dele. */
    distanciaMinima: 0.9,
    /** Abaixo desta distância (m), o corpo do Kaze some para não tapar a mira. */
    distanciaOcultarKaze: 1.5,
  },

  entrada: {
    /** Sensibilidade do mouse (graus por pixel). [ESTIMATIVA] */
    sensibilidade: 0.12,
    /** Multiplicador da sensibilidade enquanto mira. */
    sensibilidadeMirando: 0.6,
    /** Inverter o eixo Y. */
    inverterY: false,
  },

  audio: {
    /** Volumes de 0 a 1. */
    geral: 0.8,
    musica: 0.6,
    efeitos: 0.8,
    voz: 1,
  },

  quadrinhos: {
    /** Velocidade do texto no balão (letras por segundo). */
    letrasPorSegundo: 32,
    /** Segurar Esc por este tempo pula o quadrinho inteiro (s). */
    segurarEscParaPular: 0.8,
    /** Final: pausa depois da fala em destaque, antes do "Continua" (s). */
    pausaDestaque: 2.5,
    /** Final: tempo do "CONTINUA NO CAPÍTULO 2" na tela antes dos créditos (s). */
    tempoGancho: 4,
    /** Abertura: tempo em que o último quadro se dissolve sobre o 3D (s). */
    dissolver: 1.4,
    /** Abertura: tempo da câmera indo do enquadramento do quadro até o ombro (s). */
    deslizarCamera: 2.8,
  },

  /** Inimigos (Capítulo 1, tiroteio). Números de combate; a IA está em src/personagens/inimigos/. */
  inimigos: {
    /** Tamanho do modelo visual dos inimigos (só visual, o colisor não muda). Estavam pequenos. */
    escalaModelo: 1.25,
    atirador: {
      /** Vida (dano da arma: 12; tiro na cabeça multiplica). [ESTIMATIVA] */
      vida: 60,
      /** Dano por bala. [ESTIMATIVA] */
      dano: 7,
      /** Dispersão das balas (graus): quanto maior, mais erra. [ESTIMATIVA] */
      precisao: 3,
      /** Balas por rajada e intervalo entre elas (s). [ESTIMATIVA] */
      tirosPorRajada: 3,
      intervaloTiro: 0.22,
      /** Brilho de aviso antes da rajada (s). [ESTIMATIVA] */
      avisoRajada: 0.55,
      /** Tempo para reagir depois que a onda começa (s). [ESTIMATIVA] */
      tempoReacao: 0.8,
      /** Alcance de visão e de tiro (m). [ESTIMATIVA] */
      alcanceVisao: 40,
      /** Tempo escondido na cobertura entre rajadas (s). [ESTIMATIVA] */
      tempoCobertura: 2.8,
      /** De tempos em tempos troca de cobertura (s). [ESTIMATIVA] */
      tempoTrocaCobertura: 9,
      /** Distância máxima até a cobertura escolhida (m). [ESTIMATIVA] */
      distanciaCobertura: 14,
      /** Velocidade ao ir para a cobertura (m/s). [ESTIMATIVA] */
      velocidade: 3.4,
      /** Tempo que o corpo fica no chão antes de sumir (s). */
      tempoMorte: 2,
    },
    taco: {
      /** Vida. [ESTIMATIVA] */
      vida: 70,
      /** Dano do taco. [ESTIMATIVA] */
      dano: 18,
      /** Alcance do golpe (m) e aviso antes do golpe (s). [ESTIMATIVA] */
      alcanceAtaque: 1.8,
      avisoAtaque: 0.5,
      /** Pausa depois do golpe (s). [ESTIMATIVA] */
      recuperacao: 0.9,
      /** Tempo para reagir depois que a onda começa (s). [ESTIMATIVA] */
      tempoReacao: 0.4,
      alcanceVisao: 30,
      /** Velocidade de perseguição (m/s). [ESTIMATIVA] */
      velocidade: 6,
      tempoMorte: 2,
    },
    /** Tiro na cabeça: acima desta altura (m, a partir do chão) conta, com este multiplicador. [ESTIMATIVA] */
    cabeca: { altura: 1.45, multiplicador: 2.5 },
  },

  /** Balas dos inimigos: visíveis e lentas, para dar para desviar e bloquear. [ESTIMATIVA] */
  projeteis: {
    /** Velocidade (m/s), vida máxima (s) e quantidade no pool. */
    velocidade: 16,
    vida: 3,
    raio: 0.12,
    quantidade: 60,
  },

  /** Barril em chamas: dano por segundo enquanto o Kaze encosta (fogo ignora o escudo). [ESTIMATIVA] */
  barril: { danoPorSegundo: 30, raio: 0.9 },

  /** Ondas do tiroteio: quantos inimigos de cada tipo. Mais difícil a cada onda. */
  ondas: [
    { atiradores: 2, tacos: 0 },
    { atiradores: 3, tacos: 1 },
    { atiradores: 3, tacos: 2 },
  ],

  /** Escolha no beco: tempo da cena em que a escolha fica aberta antes de ser automática (s); 0 = sem limite. */
  escolha: { tempoLimite: 0, cenaCamera: 0.5 },

  /** Chefe Marretão (Capítulo 1). Padrões de ataque, tempos e números. Conceito em 02 Projeto/Chefe - Marretão. */
  chefe: {
    vida: 900,
    /** Fase 2 começa abaixo desta fração da vida. */
    limiarFase2: 0.5,
    /** Dano no corpo vai multiplicado por isto enquanto ele está atordoado (caixa nas costas exposta). */
    danoTriplo: 3,
    /** Pausa entre um ataque e o próximo: fase 1 e fase 2 (s). */
    pausaFase1: 1.6,
    pausaFase2: 0.8,
    /** Anda até ficar a esta distância do Kaze e a esta velocidade (m, m/s). */
    distanciaAlvo: 6,
    velocidadeAndar: 2.4,
    /** Provocação de tempos em tempos (s). */
    provocacaoIntervalo: 9,
    /** Moedor: rajada longa. Pede o escudo. */
    moedor: { aviso: 1.2, duracao: 2.6, intervaloTiro: 0.25, dano: 5, precisao: 7 },
    /** Marretada: onda de choque em anel. Pede jetpack ou pulo. */
    marretada: { aviso: 1.4, duracao: 1.0, alcance: 9, largura: 1.3, dano: 25, alturaPulo: 1.2 },
    /** Investida: linha reta. Se bater numa parede, fica atordoado. */
    investida: { aviso: 1.0, velocidade: 9, duracao: 2.2, alcancePego: 1.5, dano: 30, atordoado: 4 },
    /** Barril de brasa (só na fase 2): arremessado; explode ao chegar, no chão ou no ar se for atingido. */
    barril: { aviso: 1.2, velocidade: 11, dano: 30, tempoMax: 4, raioFogo: 2.5, duracaoFogo: 3, danoFogoPorSegundo: 25 },
    /** Derrota: tempo da caixa piscando antes de ele cair de joelhos (s). */
    tempoMorte: 3,
  },
  grafico: {
    /** Limite de resolução para PCs mais fracos. */
    pixelRatioMaximo: 2,
    /** Intensidade do bloom (brilho de fogo e neon). */
    bloom: 0.8,
    bloomLimiar: 0.85,
    /**
     * Presets da opção "Qualidade gráfica" (Configurações).
     * escala multiplica a resolução; tamanhoSombra 0 = sem sombras.
     */
    qualidades: {
      baixa: { escala: 0.75, tamanhoSombra: 0, posProcessamento: false },
      media: { escala: 1, tamanhoSombra: 1024, posProcessamento: true },
      alta: { escala: 1, tamanhoSombra: 2048, posProcessamento: true },
    },
    /**
     * Pós-processamento de "game feel" (ligado só nas qualidades com pós).
     * Tom: tons frios na noite e quentes perto do fogo (0 = desligado, 1 = forte).
     * Vinheta: escurece as bordas ao tomar dano, por `vinhetaDuracao` segundos.
     * Contorno: linha fina nos personagens. Liga/desliga aqui (custa um passe extra).
     */
    tomForca: 0.35,
    tomSombra: [0.55, 0.7, 1.0] as [number, number, number],
    tomLuz: [1.0, 0.8, 0.55] as [number, number, number],
    vinhetaDano: 0.75,
    vinhetaDuracao: 0.35,
    contorno: false,
    contornoForca: 1.2,
  },

  /**
   * Game feel: tiro, acerto, morte, tremor e lenço. Cada valor é a intensidade do efeito
   * (0 = desligado). Tremor de tela também obedece à opção "Tremor de tela" das Configurações.
   */
  feel: {
    /** Flash na boca da arma: luz e brilho, em segundos. */
    flashBoca: { luz: 6, duracao: 0.07 },
    /** Recuo do fuzil (metros para trás na malha) e fator sobre o recuo da câmera (config.arma.recuo). */
    recuoFuzil: 0.06,
    recuoCamera: 1,
    /** Cápsulas: quantas por tiro (0 = nenhuma) e tempo de vida (s). */
    capsulasPorTiro: 1,
    capsulaVida: 2.5,
    /** Partículas de fumaça do jetpack por segundo no máximo de combustível (escala com o combustível). */
    fumacaTaxa: 1,
    /** Rastro (traçante): tempo de vida (s) e quantos tiros têm rastro (1 em N). */
    rastroVida: 0.09,
    rastroCada: 3,
    /** Faíscas por impacto e marca de bala (tamanho em m). */
    faiscas: 10,
    marcaTamanho: 0.12,
    /** Hit stop: pausa do combate no acerto (s) e no abate (s). 2 a 3 quadros a 60 Hz. */
    pausaAcerto: 0.04,
    pausaAbate: 0.06,
    /** Inimigo pisca de branco no acerto (s). */
    piscadaAcerto: 0.1,
    /** Tom do som de acerto na cabeça e variação de tom (+/- semitons) do som de abate. */
    tomCabeca: 1.45,
    variacaoTomAbate: 0.12,
    /** Partículas de morte por inimigo abatido. */
    particulasAbate: 22,
    /** Tremor de câmera (força de impactar): tiro, explosão, golpe do chefe e dano no Kaze. */
    tremorTiro: 0.005,
    tremorExplosao: 0.35,
    tremorChefe: 0.25,
    tremorDano: 0.12,
    /** Jetpack: aviso quando o combustível cai abaixo desta fração. */
    avisoCombustivel: 0.25,
    /** Escudo: brilho extra ao ativar (0 a 1) e duração do brilho (s). */
    brilhoEscudo: 0.8,
    brilhoEscudoDuracao: 0.5,
    /** Lenço: quanto o vento e o movimento do Kaze o empurram (0 = parado, 1 = forte) e amortecimento (0 a 1). */
    lencoVento: 0.6,
    lencoAmortecimento: 0.9,
    /** Transição em estilo HQ entre telas (s). 0 = corte seco. */
    transicaoHQ: 0.45,
  },
};

export type Config = typeof config;
