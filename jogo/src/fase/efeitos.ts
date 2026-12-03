import * as THREE from 'three';
import { config } from '../data/config';
import { texturaBolinha } from '../core/textura';

/**
 * Efeitos visuais de combate: flash na boca, cápsulas que caem com física simples,
 * rastro de bala, faíscas e marca de bala no impacto, e partículas quando um inimigo cai.
 * Tudo com pools fixos (nada é criado por quadro). Os tempos são reais (não pausam com o hit stop).
 */

const CAPSULAS = 24;
const MARCAS = 40;
const RASTROS = 6;
const PARTICULAS = 420;
const GRAVIDADE = 14;

interface Capsula {
  malha: THREE.Mesh;
  vel: THREE.Vector3;
  vida: number;
  chao: number;
  quicadas: number;
  girar: THREE.Vector3;
  ativa: boolean;
}

interface Rastro {
  linha: THREE.Line;
  vida: number;
}

/** Flash da boca: um sprite com degradê radial, gerado uma vez. */
function texturaFlash(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,230,1)');
  d.addColorStop(0.25, 'rgba(255,190,90,0.9)');
  d.addColorStop(1, 'rgba(255,120,30,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class Efeitos {
  private capsulas: Capsula[] = [];
  private capsulaCursor = 0;
  private marcas: THREE.Mesh[] = [];
  private marcaCursor = 0;
  private rastros: Rastro[] = [];
  private rastroCursor = 0;
  private tirosAte = 0;

  private flash: THREE.Sprite;
  private flashVida = 0;
  private luzFlash: THREE.PointLight;

  // Partículas (faíscas e morte): um único Points com cor por vértice.
  private pos = new Float32Array(PARTICULAS * 3);
  private cor = new Float32Array(PARTICULAS * 3);
  /** Cor de nascimento de cada partícula; `cor` é essa cor escurecida conforme a vida acaba. */
  private corNascida = new Float32Array(PARTICULAS * 3);
  private vel = new Float32Array(PARTICULAS * 3);
  private vida = new Float32Array(PARTICULAS);
  private vidaMax = new Float32Array(PARTICULAS);
  private cursorP = 0;
  private geoP = new THREE.BufferGeometry();
  private pontos: THREE.Points;

  // Cápsula de cartucho, um pouco maior que a real para aparecer na tela.
  private geometriaCapsula = new THREE.CylinderGeometry(0.009, 0.009, 0.04, 8);
  private materialCapsula = new THREE.MeshStandardMaterial({ color: 0xc9a23a, metalness: 0.8, roughness: 0.35 });
  private geometriaMarca = new THREE.CircleGeometry(1, 8);
  private materialMarca = new THREE.MeshBasicMaterial({ color: 0x15120e, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  private materialRastro = new THREE.LineBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.85, depthWrite: false });
  private textura = texturaFlash();

  constructor(cena: THREE.Scene) {
    for (let i = 0; i < CAPSULAS; i++) {
      const malha = new THREE.Mesh(this.geometriaCapsula, this.materialCapsula);
      malha.castShadow = false;
      malha.visible = false;
      cena.add(malha);
      this.capsulas.push({ malha, vel: new THREE.Vector3(), vida: 0, chao: 0, quicadas: 0, girar: new THREE.Vector3(), ativa: false });
    }
    for (let i = 0; i < MARCAS; i++) {
      const m = new THREE.Mesh(this.geometriaMarca, this.materialMarca);
      m.visible = false;
      cena.add(m);
      this.marcas.push(m);
    }
    for (let i = 0; i < RASTROS; i++) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const linha = new THREE.Line(g, this.materialRastro);
      linha.visible = false;
      linha.frustumCulled = false;
      cena.add(linha);
      this.rastros.push({ linha, vida: 0 });
    }

    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.textura, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.flash.visible = false;
    cena.add(this.flash);
    // Luz do flash: fica sempre na cena (intensidade 0 quando não usa), para não recompilar shaders.
    this.luzFlash = new THREE.PointLight(0xffc070, 0, 6, 2);
    cena.add(this.luzFlash);

    this.geoP.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geoP.setAttribute('color', new THREE.BufferAttribute(this.cor, 3));
    this.pos.fill(-999);
    this.pontos = new THREE.Points(
      this.geoP,
      new THREE.PointsMaterial({ size: 0.1, map: texturaBolinha(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.pontos.frustumCulled = false;
    cena.add(this.pontos);
  }

  /**
   * Um tiro saiu. `boca` é a ponta do cano, `fim` onde a bala parou (ou o alcance),
   * `ejecao` é o ponto de onde a cápsula sai (lado direito da arma) e `chao` a altura do chão.
   */
  tiro(boca: THREE.Vector3, fim: THREE.Vector3, ejecao: THREE.Vector3, direita: THREE.Vector3, chao: number): void {
    const f = config.feel;
    // Flash: sprite e luz curtos na boca.
    this.flash.position.copy(boca);
    this.flash.scale.setScalar(0.45 + Math.random() * 0.15);
    this.flash.material.rotation = Math.random() * Math.PI;
    this.flash.visible = true;
    this.flashVida = f.flashBoca.duracao;
    this.luzFlash.position.copy(boca);
    this.luzFlash.intensity = f.flashBoca.luz;

    // Cápsula: sai pela direita, com um impulso para cima e para trás.
    for (let i = 0; i < f.capsulasPorTiro; i++) this.capsula(ejecao, direita, chao);

    // Rastro: um tiro em N.
    this.tirosAte++;
    if (f.rastroCada > 0 && this.tirosAte % f.rastroCada === 0) {
      const r = this.rastros[this.rastroCursor];
      this.rastroCursor = (this.rastroCursor + 1) % RASTROS;
      const attr = r.linha.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.setXYZ(0, boca.x, boca.y, boca.z);
      attr.setXYZ(1, fim.x, fim.y, fim.z);
      attr.needsUpdate = true;
      r.linha.visible = true;
      r.vida = f.rastroVida;
      (r.linha.material as THREE.LineBasicMaterial).opacity = 0.85;
    }
  }

  private capsula(origem: THREE.Vector3, direita: THREE.Vector3, chao: number): void {
    const c = this.capsulas[this.capsulaCursor];
    this.capsulaCursor = (this.capsulaCursor + 1) % CAPSULAS;
    c.ativa = true;
    c.vida = config.feel.capsulaVida;
    c.quicadas = 0;
    c.chao = chao + 0.01;
    c.malha.visible = true;
    c.malha.position.copy(origem);
    c.vel.copy(direita).multiplyScalar(1.4 + Math.random() * 0.6);
    c.vel.y = 1.6 + Math.random() * 0.8;
    c.vel.x += (Math.random() - 0.5) * 0.4;
    c.vel.z += (Math.random() - 0.5) * 0.4;
    c.girar.set(Math.random() * 20 - 10, Math.random() * 20 - 10, Math.random() * 20 - 10);
  }

  /** Impacto de bala: faíscas e uma marca escura virada para a superfície. */
  impacto(ponto: THREE.Vector3, normal: THREE.Vector3): void {
    const n = config.feel.faiscas;
    for (let i = 0; i < n; i++) {
      const d = normal.clone().multiplyScalar(2 + Math.random() * 2.5);
      d.x += (Math.random() - 0.5) * 3;
      d.y += (Math.random() - 0.5) * 3;
      d.z += (Math.random() - 0.5) * 3;
      this.particula(ponto, d, 0.25 + Math.random() * 0.2, 1, 0.85 + Math.random() * 0.15, 0.4);
    }
    this.marca(ponto, normal);
  }

  /** Inimigo caiu: nuvem de partículas escuras com brasas. */
  morte(ponto: THREE.Vector3): void {
    const n = config.feel.particulasAbate;
    for (let i = 0; i < n; i++) {
      const d = new THREE.Vector3((Math.random() - 0.5) * 3.5, 1 + Math.random() * 3, (Math.random() - 0.5) * 3.5);
      const brasa = Math.random() < 0.35;
      if (brasa) this.particula(ponto, d, 0.6 + Math.random() * 0.4, 1, 0.45, 0.1);
      else this.particula(ponto, d, 0.5 + Math.random() * 0.5, 0.25, 0.22, 0.2);
    }
  }

  /** Uma partícula: `r,g,b` é a cor no início (vai escurecendo com a vida). `gravidade` puxa para baixo. */
  private particula(p: THREE.Vector3, v: THREE.Vector3, vida: number, r: number, g: number, b: number): void {
    const i = this.cursorP;
    this.cursorP = (this.cursorP + 1) % PARTICULAS;
    this.pos[i * 3] = p.x;
    this.pos[i * 3 + 1] = p.y;
    this.pos[i * 3 + 2] = p.z;
    this.vel[i * 3] = v.x;
    this.vel[i * 3 + 1] = v.y;
    this.vel[i * 3 + 2] = v.z;
    this.vida[i] = vida;
    this.vidaMax[i] = vida;
    this.corNascida[i * 3] = this.cor[i * 3] = r;
    this.corNascida[i * 3 + 1] = this.cor[i * 3 + 1] = g;
    this.corNascida[i * 3 + 2] = this.cor[i * 3 + 2] = b;
  }

  private marca(ponto: THREE.Vector3, normal: THREE.Vector3): void {
    const m = this.marcas[this.marcaCursor];
    this.marcaCursor = (this.marcaCursor + 1) % MARCAS;
    const r = config.feel.marcaTamanho * (0.7 + Math.random() * 0.6);
    m.scale.setScalar(r);
    m.position.copy(ponto).addScaledVector(normal, 0.012);
    m.lookAt(ponto.clone().addScaledVector(normal, 2));
    m.visible = true;
  }

  atualizar(dt: number): void {
    // Flash.
    if (this.flashVida > 0) {
      this.flashVida -= dt;
      const k = Math.max(0, this.flashVida / config.feel.flashBoca.duracao);
      this.flash.material.opacity = k;
      this.luzFlash.intensity = config.feel.flashBoca.luz * k;
      if (this.flashVida <= 0) {
        this.flash.visible = false;
        this.luzFlash.intensity = 0;
      }
    }

    // Cápsulas: gravidade, quique no chão e atrito; somem com a vida.
    for (const c of this.capsulas) {
      if (!c.ativa) continue;
      c.vida -= dt;
      if (c.vida <= 0) {
        c.ativa = false;
        c.malha.visible = false;
        continue;
      }
      c.vel.y -= GRAVIDADE * dt;
      c.malha.position.addScaledVector(c.vel, dt);
      c.malha.rotation.x += c.girar.x * dt;
      c.malha.rotation.y += c.girar.y * dt;
      c.malha.rotation.z += c.girar.z * dt;
      if (c.malha.position.y < c.chao) {
        c.malha.position.y = c.chao;
        if (c.quicadas < 2 && Math.abs(c.vel.y) > 1.2) {
          c.vel.y = -c.vel.y * 0.35;
          c.quicadas++;
        } else {
          c.vel.y = 0;
        }
        const atrito = Math.exp(-dt * 6);
        c.vel.x *= atrito;
        c.vel.z *= atrito;
        c.girar.multiplyScalar(Math.exp(-dt * 4));
      }
    }

    // Marcas somem aos poucos (encolhem e escurecem).
    for (const m of this.marcas) {
      if (!m.visible) continue;
      m.scale.multiplyScalar(1 - dt * 0.03);
      if (m.scale.x < 0.01) m.visible = false;
    }

    // Rastros.
    for (const r of this.rastros) {
      if (!r.linha.visible) continue;
      r.vida -= dt;
      (r.linha.material as THREE.LineBasicMaterial).opacity = Math.max(0, (r.vida / config.feel.rastroVida) * 0.85);
      if (r.vida <= 0) r.linha.visible = false;
    }

    // Partículas: gravidade leve, arrasto e fade (escurece a cor).
    let mudou = false;
    for (let i = 0; i < PARTICULAS; i++) {
      if (this.vida[i] <= 0) continue;
      mudou = true;
      this.vida[i] -= dt;
      if (this.vida[i] <= 0) {
        this.pos[i * 3 + 1] = -999;
        this.cor[i * 3] = this.cor[i * 3 + 1] = this.cor[i * 3 + 2] = 0;
        continue;
      }
      this.vel[i * 3 + 1] -= 9 * dt;
      const arrasto = Math.exp(-dt * 2.5);
      for (let k = 0; k < 3; k++) {
        this.vel[i * 3 + k] *= arrasto;
        this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt;
      }
      const f = Math.max(0, this.vida[i] / this.vidaMax[i]);
      if (this.pos[i * 3 + 1] < 0.02) {
        this.pos[i * 3 + 1] = 0.02;
        this.vel[i * 3 + 1] = 0;
      }
      // Aditivo: escurecer a cor faz a partícula sumir sem precisar de alpha por vértice.
      for (let k = 0; k < 3; k++) this.cor[i * 3 + k] = this.corNascida[i * 3 + k] * f;
    }
    if (mudou) {
      (this.geoP.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      (this.geoP.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  liberar(): void {
    const objetos: THREE.Object3D[] = [...this.capsulas.map((c) => c.malha), ...this.marcas, ...this.rastros.map((r) => r.linha), this.flash, this.luzFlash, this.pontos];
    for (const o of objetos) o.removeFromParent();
    this.geometriaCapsula.dispose();
    this.materialCapsula.dispose();
    this.geometriaMarca.dispose();
    this.materialMarca.dispose();
    this.materialRastro.dispose();
    this.geoP.dispose();
    this.textura.dispose();
  }
}
