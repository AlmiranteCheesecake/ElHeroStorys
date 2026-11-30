import GUI from 'lil-gui';
import { config } from '../data/config';
import type { Jogo } from '../core/jogo';
import { el } from './tela';

/**
 * Painel de depuração (tecla F1): FPS, posição do Kaze, estado atual e
 * lil-gui para mexer nos números do config.ts ao vivo.
 */
export class Depuracao {
  private painel = el('div', 'depuracao escondida');
  private texto = el('pre', 'depuracao-texto');
  private gui: GUI;
  private visivel = false;
  private fps = 60;
  private acumulado = 0;

  constructor(private jogo: Jogo) {
    this.painel.append(this.texto);
    document.body.append(this.painel);

    this.gui = new GUI({ title: 'config.ts (ao vivo)' });
    this.gui.hide();
    this.montarGui(this.gui, config as unknown as Record<string, unknown>, '');

    jogo.entrada.aoApertar('F1', () => this.alternar());
  }

  /** Cria uma pasta por grupo do config e um controle por número/booleano. */
  private montarGui(gui: GUI, obj: Record<string, unknown>, grupo: string): void {
    for (const [chave, valor] of Object.entries(obj)) {
      if (typeof valor === 'object' && valor !== null) {
        const pasta = gui.addFolder(chave);
        pasta.close();
        this.montarGui(pasta, valor as Record<string, unknown>, chave);
      } else if (typeof valor === 'number') {
        const passo = Number.isInteger(valor) && Math.abs(valor) >= 10 ? 1 : 0.01;
        gui.add(obj, chave).step(passo).onChange(() => this.aoMudarConfig(grupo));
      } else if (typeof valor === 'boolean') {
        gui.add(obj, chave);
      }
    }
  }

  private aoMudarConfig(grupo: string): void {
    if (grupo === 'audio') this.jogo.audio.aplicarVolumes();
    if (grupo === 'grafico') this.jogo.motor.redimensionar();
  }

  alternar(): void {
    this.visivel = !this.visivel;
    this.painel.classList.toggle('escondida', !this.visivel);
    // Os atalhos de teste da fase (Próximo trecho, Morrer) só aparecem com o painel aberto.
    document.body.classList.toggle('depurando', this.visivel);
    // Para mexer no lil-gui durante a fase, aperte Esc (pausa) e use o mouse livre.
    if (this.visivel) this.gui.show();
    else this.gui.hide();
  }

  atualizar(dt: number): void {
    if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
    this.acumulado += dt;
    if (!this.visivel || this.acumulado < 0.1) return;
    this.acumulado = 0;

    const p = this.jogo.posicaoKaze;
    const pos = p ? `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}` : '-';
    this.texto.textContent = [
      `FPS     ${this.fps.toFixed(0)}`,
      `Estado  ${this.jogo.maquina.caminho}`,
      `Kaze    ${pos}`,
      this.jogo.infoDepuracao,
    ]
      .filter(Boolean)
      .join('\n');
  }
}
