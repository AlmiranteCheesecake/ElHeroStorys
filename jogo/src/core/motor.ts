import * as THREE from 'three';
import {
  BloomEffect,
  BlendFunction,
  EffectComposer,
  EffectPass,
  OutlineEffect,
  RenderPass,
  SMAAEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import { config } from '../data/config';
import type { Qualidade } from './settings';
import { EfeitoFeel } from './efeitoFeel';

/**
 * Renderer do Three.js, câmera única e pós-processamento (pmndrs/postprocessing).
 * Cada tela 3D troca a cena com `trocarCena`; a câmera é compartilhada.
 * A qualidade gráfica (Configurações) liga ou desliga sombras, resolução e pós.
 */
export class Motor {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly composer: EffectComposer;
  readonly bloom: BloomEffect;
  /** Tom dividido e vinheta (game feel). Só aparece nas qualidades com pós-processamento. */
  readonly feel = new EfeitoFeel();
  private vinhetaAtual = 0;
  /** Contorno opcional dos personagens: fica ligado com config.grafico.contorno e é refeito a cada cena. */
  private contorno: OutlineEffect | null = null;
  private passoContorno: EffectPass | null = null;
  private passoRender: RenderPass;
  /** Cena vazia, usada pelas telas sem 3D. */
  readonly cenaVazia = new THREE.Scene();
  cena: THREE.Scene;

  private qualidade: Qualidade = 'alta';

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      powerPreference: 'high-performance',
      // O antisserrilhado fica com o SMAA. O depth fica ligado porque, na
      // qualidade baixa, a cena é desenhada direto no canvas, sem pós.
      antialias: false,
      stencil: false,
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.cenaVazia.background = new THREE.Color(0x0b0d16);
    this.cena = this.cenaVazia;

    this.camera = new THREE.PerspectiveCamera(config.camera.fov, 1, 0.1, 500);

    this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType });
    this.passoRender = new RenderPass(this.cena, this.camera);
    this.bloom = new BloomEffect({
      intensity: config.grafico.bloom,
      luminanceThreshold: config.grafico.bloomLimiar,
      mipmapBlur: true,
    });
    this.composer.addPass(this.passoRender);
    this.composer.addPass(
      new EffectPass(this.camera, this.bloom, this.feel, new SMAAEffect(), new ToneMappingEffect({ mode: ToneMappingMode.AGX })),
    );

    window.addEventListener('resize', () => this.redimensionar());
    this.aplicarQualidade('alta');
  }

  private get preset() {
    return config.grafico.qualidades[this.qualidade];
  }

  aplicarQualidade(q: Qualidade): void {
    this.qualidade = q;
    const p = this.preset;
    this.montarContorno();
    this.renderer.shadowMap.enabled = p.tamanhoSombra > 0;
    // Com pós, o tone mapping é do ToneMappingEffect; sem pós, do próprio renderer.
    this.renderer.toneMapping = p.posProcessamento ? THREE.NoToneMapping : THREE.AgXToneMapping;
    this.ajustarCena(this.cena);
    this.redimensionar();
  }

  /** Aplica o tamanho da sombra às luzes e recompila os materiais da cena. */
  private ajustarCena(cena: THREE.Scene): void {
    const t = this.preset.tamanhoSombra;
    cena.traverse((o) => {
      if (o instanceof THREE.DirectionalLight || o instanceof THREE.SpotLight || o instanceof THREE.PointLight) {
        if (t > 0 && o.shadow.mapSize.x !== t) {
          o.shadow.mapSize.set(t, t);
          o.shadow.map?.dispose();
          o.shadow.map = null;
        }
      }
      if (o instanceof THREE.Mesh) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true));
      }
    });
  }

  trocarCena(cena: THREE.Scene | null): void {
    this.cena = cena ?? this.cenaVazia;
    this.passoRender.mainScene = this.cena;
    this.ajustarCena(this.cena);
    this.montarContorno();
  }

  /** O contorno guarda a cena no construtor, então é refeito quando a cena muda. */
  private montarContorno(): void {
    if (this.passoContorno) {
      this.composer.removePass(this.passoContorno);
      this.passoContorno.dispose();
      this.passoContorno = null;
      this.contorno = null;
    }
    if (!config.grafico.contorno || !this.preset.posProcessamento) return;
    this.contorno = new OutlineEffect(this.cena, this.camera, {
      blendFunction: BlendFunction.ALPHA,
      edgeStrength: config.grafico.contornoForca,
      visibleEdgeColor: 0x14101a,
      hiddenEdgeColor: 0x14101a,
    });
    this.passoContorno = new EffectPass(this.camera, this.contorno);
    this.composer.addPass(this.passoContorno, 1);
  }

  /** Personagens que levam contorno (inimigos vivos e o Kaze). Chame a cada quadro se o contorno estiver ligado. */
  definirContorno(objetos: THREE.Object3D[]): void {
    this.contorno?.selection.set(objetos);
  }

  /** Dano no Kaze: escurece as bordas, que voltam sozinhas (config.grafico.vinhetaDano). */
  vinheta(): void {
    this.vinhetaAtual = Math.max(this.vinhetaAtual, config.grafico.vinhetaDano);
  }

  redimensionar(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio, config.grafico.pixelRatioMaximo) * this.preset.escala;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  renderizar(dt: number): void {
    if (this.preset.posProcessamento) {
      this.bloom.intensity = config.grafico.bloom;
      this.bloom.luminanceMaterial.threshold = config.grafico.bloomLimiar;
      const g = config.grafico;
      this.vinhetaAtual *= Math.exp(-dt / Math.max(0.01, g.vinhetaDuracao));
      this.feel.definir(g.tomForca, g.tomSombra, g.tomLuz, this.vinhetaAtual);
      this.composer.render(dt);
    } else {
      this.renderer.render(this.cena, this.camera);
    }
  }
}
