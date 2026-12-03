import type { Vector3 } from 'three';
import { Audio } from './audio';
import { Carregador } from './carregador';
import { definirCarregador } from '../personagens/modelo';
import { Entrada } from './entrada';
import { MaquinaEstados } from './estados';
import { Motor } from './motor';
import type { Precarga } from './precarga';

/**
 * Contexto compartilhado por todas as telas: renderer, entrada, áudio,
 * carregador de modelos e a máquina de estados.
 */
export class Jogo {
  readonly motor: Motor;
  readonly entrada: Entrada;
  readonly audio = new Audio();
  readonly carregador: Carregador;
  readonly maquina = new MaquinaEstados();
  /** Posição do Kaze para o painel de depuração (null fora da fase). */
  posicaoKaze: Vector3 | null = null;
  /** Pré-carga da Fase 1, que roda em segundo plano enquanto o jogador está no menu. */
  precargaFase: Precarga | null = null;
  /** Texto extra para a depuração (trecho atual, munição etc.). */
  infoDepuracao = '';
  /**
   * Estado do jogo legível pelos testes automáticos (window.__teste, só no
   * modo automação). Só leitura: nada aqui muda o jogo.
   */
  telemetria: Record<string, unknown> = {};

  constructor(
    readonly canvas: HTMLCanvasElement,
    /** Camada de HTML por cima do canvas, onde ficam menus, HUD e quadrinhos. */
    readonly ui: HTMLElement,
  ) {
    this.motor = new Motor(canvas);
    this.entrada = new Entrada(canvas);
    this.carregador = new Carregador(this.motor.renderer);
    definirCarregador(this.carregador);
  }
}
