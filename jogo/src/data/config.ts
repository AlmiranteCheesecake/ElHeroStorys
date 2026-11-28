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
  },
};

export type Config = typeof config;
