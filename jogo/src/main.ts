import './ui/estilo.css';
import { Jogo } from './core/jogo';
import { Loop } from './core/loop';
import { settings } from './core/settings';
import { config } from './data/config';
import { Fase1 } from './fase/fase1';
import { Depuracao } from './ui/depuracao';
import { ligarNavegacao } from './ui/navegacao';
import { criarTelas } from './ui/telas';
import { transicaoHQ } from './ui/transicao';

// Ponto de entrada: cria o contexto, registra as telas e liga o loop.
const canvas = document.querySelector<HTMLCanvasElement>('#tela-jogo')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

const jogo = new Jogo(canvas, ui);
const m = jogo.maquina;
m.registrar(...criarTelas(jogo), new Fase1(jogo));
// Trocar de tela passa pela transição em estilo HQ (ui/transicao.ts). Empilhar (pausa) é direto.
const trocarDireto = m.trocar.bind(m);
m.trocar = (nome, dados) => transicaoHQ(() => trocarDireto(nome, dados));

const depuracao = new Depuracao(jogo);
ligarNavegacao(jogo);

// Configurações do jogador -> números do jogo. O config.ts guarda os padrões
// de fábrica; aqui eles são sobrescritos pelo que o jogador escolheu.
const SENSIBILIDADE_PADRAO = config.entrada.sensibilidade;
settings.aoMudar((s) => {
  config.audio.geral = s.volumeGeral / 100;
  config.audio.musica = s.volumeMusica / 100;
  config.audio.efeitos = s.volumeEfeitos / 100;
  config.audio.voz = s.volumeVozes / 100;
  jogo.audio.aplicarVolumes();

  // 50 = sensibilidade padrão do config.ts; 100 = o dobro.
  config.entrada.sensibilidade = SENSIBILIDADE_PADRAO * (s.sensibilidade / 50);
  config.entrada.inverterY = s.inverterY;
  config.camera.fov = s.fov;
  config.camera.fovMirando = Math.max(30, s.fov - 20);
  jogo.motor.camera.fov = s.fov;
  jogo.motor.camera.updateProjectionMatrix();

  jogo.motor.aplicarQualidade(s.qualidade);
  // legendas e tremorDeTela: lidos direto de `settings` pelos quadrinhos e pela câmera.
});

// Tela cheia: o navegador pode sair dela sozinho (Esc, F11); mantém o settings igual.
document.addEventListener('fullscreenchange', () => settings.definir('telaCheia', !!document.fullscreenElement));

// O áudio e a tela cheia só podem começar depois de um gesto do jogador.
const primeiroGesto = () => {
  jogo.audio.destravar();
  if (settings.obter('telaCheia') && !document.fullscreenElement) {
    void document.documentElement.requestFullscreen?.().catch(() => {});
  }
  window.removeEventListener('pointerdown', primeiroGesto);
  window.removeEventListener('keydown', primeiroGesto);
};
window.addEventListener('pointerdown', primeiroGesto);
window.addEventListener('keydown', primeiroGesto);

// Esc: na fase abre a Pausa; nos menus volta (cada tela decide o que é voltar).
// Com o mouse travado, o navegador usa o Esc para soltar o mouse e nem sempre
// avisa a página, então perder a trava (Esc, Alt+Tab, trocar de aba) também pausa.
let ultimaPausa = 0;
const abrirPausa = () => {
  if (m.atual?.nome !== 'Fase1') return;
  ultimaPausa = performance.now();
  m.empilhar('Pausa');
};
jogo.entrada.aoMudarTrava((travado) => {
  if (!travado) abrirPausa();
});
jogo.entrada.aoApertar('Escape', () => {
  // O mesmo Esc que soltou o mouse (e já abriu a Pausa) não pode fechar a Pausa.
  if (performance.now() - ultimaPausa < 300) return;
  if (m.atual?.nome === 'Fase1') abrirPausa();
  else m.atual?.voltar?.();
});
// Aba escondida no meio da fase: pausa também (o loop do navegador para sozinho).
document.addEventListener('visibilitychange', () => {
  if (document.hidden) abrirPausa();
});

// Testes automáticos: estado do jogo para leitura (só quando o navegador é controlado por teste).
if (jogo.entrada.automacao) {
  (window as unknown as { __teste: () => unknown }).__teste = () => ({
    estado: m.caminho,
    audio: jogo.audio.contexto.state,
    fov: jogo.motor.camera.fov,
    sensibilidade: config.entrada.sensibilidade,
    inverterY: config.entrada.inverterY,
    volumeGeral: config.audio.geral,
    pixelRatio: jogo.motor.renderer.getPixelRatio(),
    sombras: jogo.motor.renderer.shadowMap.enabled,
    ...jogo.telemetria,
  });
}

// Clique no canvas durante a fase trava o mouse para a câmera.
canvas.addEventListener('click', () => {
  if (m.atual?.nome === 'Fase1') jogo.entrada.travarMouse();
});

const loop = new Loop(
  (dt) => {
    m.passoFixo(dt);
    jogo.entrada.limparQuadro();
  },
  (dt, alfa) => {
    m.atualizar(dt, alfa);
    jogo.motor.renderizar(dt);
    depuracao.atualizar(dt);
  },
);

m.trocar('Carregando');
loop.iniciar();
