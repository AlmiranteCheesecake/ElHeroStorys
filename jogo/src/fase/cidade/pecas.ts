import * as THREE from 'three';
import type { Collider } from '@dimforge/rapier3d-compat';
import type { Fisica } from '../../core/fisica';
import type { Materiais } from './materiais';

/**
 * Peças básicas do gerador: caixa e cilindro, cada um com malha e (opcionalmente)
 * colisor. Todas as peças de um bloco vão para uma `Parte`, para a fase poder
 * remover o bloco inteiro (portão, alvo abatido).
 */

export interface Parte {
  malhas: THREE.Mesh[];
  colisores: Collider[];
}

export interface Contexto {
  cena: THREE.Scene;
  fisica: Fisica;
  mat: Materiais;
}

export function novaParte(): Parte {
  return { malhas: [], colisores: [] };
}

interface OpcoesCaixa {
  x: number;
  /** Base da caixa. */
  y: number;
  z: number;
  largura: number;
  altura: number;
  profundidade: number;
  material: THREE.Material;
  /** Padrão: true. Peças só visuais (janelas, faixas) usam false. */
  colidir?: boolean;
  /** Padrão: true. */
  sombra?: boolean;
}

/** Caixa com base em `y` e centro em (x, z). */
export function caixa(ctx: Contexto, p: Parte, o: OpcoesCaixa): THREE.Mesh {
  const malha = new THREE.Mesh(new THREE.BoxGeometry(o.largura, o.altura, o.profundidade), o.material);
  malha.position.set(o.x, o.y + o.altura / 2, o.z);
  malha.castShadow = o.sombra ?? true;
  malha.receiveShadow = true;
  ctx.cena.add(malha);
  p.malhas.push(malha);
  if (o.colidir ?? true) {
    p.colisores.push(ctx.fisica.caixaFixa(o.x, o.y + o.altura / 2, o.z, o.largura, o.altura, o.profundidade));
  }
  return malha;
}

interface OpcoesCilindro {
  x: number;
  y: number;
  z: number;
  raio: number;
  altura: number;
  material: THREE.Material;
  colidir?: boolean;
  sombra?: boolean;
}

/** Cilindro vertical com base em `y` e centro em (x, z). */
export function cilindro(ctx: Contexto, p: Parte, o: OpcoesCilindro): THREE.Mesh {
  const malha = new THREE.Mesh(new THREE.CylinderGeometry(o.raio, o.raio, o.altura, 16), o.material);
  malha.position.set(o.x, o.y + o.altura / 2, o.z);
  malha.castShadow = o.sombra ?? true;
  malha.receiveShadow = true;
  ctx.cena.add(malha);
  p.malhas.push(malha);
  if (o.colidir ?? true) {
    p.colisores.push(ctx.fisica.cilindroFixo(o.x, o.y, o.z, o.raio, o.altura));
  }
  return malha;
}

/**
 * Bonequinho provisório (cápsula) para capangas e civis, que ainda não têm modelo.
 * Só colisor e cor; sem IA.
 */
export function placeholderHumano(
  ctx: Contexto,
  p: Parte,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  escala = 1,
): void {
  const malha = new THREE.Mesh(new THREE.CapsuleGeometry(0.4 * escala, 1 * escala, 6, 12), material);
  malha.position.set(x, y + 0.9 * escala, z);
  malha.castShadow = true;
  ctx.cena.add(malha);
  p.malhas.push(malha);
  p.colisores.push(ctx.fisica.caixaFixa(x, y + 0.9 * escala, z, 0.8 * escala, 1.8 * escala, 0.8 * escala));
}
