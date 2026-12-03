import * as THREE from 'three';
import { BlendFunction, Effect } from 'postprocessing';

/**
 * Efeito próprio do "game feel": tom dividido (sombras frias, luz quente, para a noite e o fogo)
 * e vinheta que escurece as bordas quando o Kaze toma dano. Entra antes do tone mapping.
 */
const fragmento = `
uniform float uTom;
uniform vec3 uSombra;
uniform vec3 uLuz;
uniform float uVinheta;

void mainImage(const in vec4 corEntrada, const in vec2 uv, out vec4 corSaida) {
  vec3 c = corEntrada.rgb;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 tom = mix(uSombra, uLuz, smoothstep(0.05, 0.7, lum));
  c = mix(c, c * tom, uTom);
  float d = length((uv - 0.5) * vec2(1.25, 1.0));
  float v = smoothstep(0.3, 0.85, d);
  c *= 1.0 - clamp(uVinheta, 0.0, 1.0) * v;
  corSaida = vec4(c, corEntrada.a);
}
`;

export class EfeitoFeel extends Effect {
  constructor() {
    super('EfeitoFeel', fragmento, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ['uTom', new THREE.Uniform(0)],
        ['uSombra', new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ['uLuz', new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ['uVinheta', new THREE.Uniform(0)],
      ]),
    });
  }

  /** Atualiza os números (vindos do config.ts a cada quadro, para o painel F1 funcionar ao vivo). */
  definir(forca: number, sombra: readonly number[], luz: readonly number[], vinheta: number): void {
    this.uniforms.get('uTom')!.value = forca;
    (this.uniforms.get('uSombra')!.value as THREE.Vector3).set(sombra[0], sombra[1], sombra[2]);
    (this.uniforms.get('uLuz')!.value as THREE.Vector3).set(luz[0], luz[1], luz[2]);
    this.uniforms.get('uVinheta')!.value = vinheta;
  }
}
