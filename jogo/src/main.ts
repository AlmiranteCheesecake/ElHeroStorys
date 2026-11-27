import './ui/estilo.css';
import { Jogo } from './core/jogo';
import { Loop } from './core/loop';
import { Fase1 } from './fase/fase1';
import { Depuracao } from './ui/depuracao';
import { criarTelas } from './ui/telas';

// Ponto de entrada: cria o contexto, registra as telas e liga o loop.
const canvas = document.querySelector<HTMLCanvasElement>('#tela-jogo')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

const jogo = new Jogo(canvas, ui);
const m = jogo.maquina;
m.registrar(...criarTelas(jogo), new Fase1(jogo));

const depuracao = new Depuracao(jogo);

// Pausa: Esc na fase. Com o mouse travado, o navegador usa o Esc para soltar
// o mouse e nem sempre avisa a página, então perder a trava também pausa.
let ultimaPausa = 0;
const abrirPausa = () => {
  if (m.atual?.nome !== 'Fase1') return;
  ultimaPausa = performance.now();
  m.empilhar('Pausa');
};
document.addEventListener('pointerlockchange', () => {
  if (!jogo.entrada.travado) abrirPausa();
});
jogo.entrada.aoApertar('Escape', () => {
  if (performance.now() - ultimaPausa < 300) return;
  if (m.atual?.nome === 'Fase1') abrirPausa();
  else if (m.atual?.nome === 'Pausa') m.desempilhar();
});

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
