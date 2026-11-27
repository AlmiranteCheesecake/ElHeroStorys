import * as THREE from 'three';
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  SMAAEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import { config } from '../data/config';

/**
 * Renderer do Three.js, câmera única e pós-processamento (pmndrs/postprocessing).
 * Cada tela 3D troca a cena com `trocarCena`; a câmera é compartilhada.
 */
export class Motor {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly composer: EffectComposer;
  readonly bloom: BloomEffect;
  private passoRender: RenderPass;
  /** Cena vazia, usada pelas telas de menu. */
  readonly cenaVazia = new THREE.Scene();
  cena: THREE.Scene;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      powerPreference: 'high-performance',
      // Recomendado pelo postprocessing: antisserrilhado fica com o SMAA.
      antialias: false,
      stencil: false,
      depth: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, config.grafico.pixelRatioMaximo));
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
      new EffectPass(this.camera, this.bloom, new SMAAEffect(), new ToneMappingEffect({ mode: ToneMappingMode.AGX })),
    );

    window.addEventListener('resize', () => this.redimensionar());
    this.redimensionar();
  }

  trocarCena(cena: THREE.Scene | null): void {
    this.cena = cena ?? this.cenaVazia;
    this.passoRender.mainScene = this.cena;
  }

  redimensionar(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, config.grafico.pixelRatioMaximo));
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  renderizar(dt: number): void {
    this.bloom.intensity = config.grafico.bloom;
    this.bloom.luminanceMaterial.threshold = config.grafico.bloomLimiar;
    this.composer.render(dt);
  }
}
