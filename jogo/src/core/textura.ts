import * as THREE from 'three';

let bolinha: THREE.CanvasTexture | null = null;

/**
 * Textura redonda e suave para partículas (fumaça, faíscas). Sem ela, o PointsMaterial
 * desenha quadrados. Gerada uma vez e compartilhada.
 */
export function texturaBolinha(): THREE.CanvasTexture {
  if (bolinha) return bolinha;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.45, 'rgba(255,255,255,0.8)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  bolinha = new THREE.CanvasTexture(c);
  return bolinha;
}
