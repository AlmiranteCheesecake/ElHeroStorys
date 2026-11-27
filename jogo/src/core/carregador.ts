import { LoadingManager, type WebGLRenderer } from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * Carregador de modelos GLB com suporte a Meshopt, Draco e texturas KTX2.
 * Desde o three r18x, DRACOLoader e KTX2Loader apontam por padrão para os
 * decodificadores do próprio pacote (new URL(..., import.meta.url)), e o Vite
 * os copia para o build sozinho. Não precisa de CDN nem de pasta public/libs.
 * `aoProgredir` recebe de 0 a 1, para a barra da tela Carregando.
 */
export class Carregador {
  readonly gerente = new LoadingManager();
  readonly gltf: GLTFLoader;
  private cache = new Map<string, Promise<GLTF>>();
  aoProgredir: (fracao: number) => void = () => {};

  constructor(renderer: WebGLRenderer) {
    this.gerente.onProgress = (_url, carregados, total) => this.aoProgredir(total ? carregados / total : 1);

    const draco = new DRACOLoader(this.gerente);
    const ktx2 = new KTX2Loader(this.gerente).detectSupport(renderer);

    this.gltf = new GLTFLoader(this.gerente).setDRACOLoader(draco).setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
  }

  /**
   * Carrega um GLB (ex.: 'assets/modelos/kaze.glb'). Cada URL carrega uma vez só.
   * `progredir` recebe de 0 a 1 pelos bytes baixados.
   */
  modelo(url: string, progredir?: (f: number) => void): Promise<GLTF> {
    let p = this.cache.get(url);
    if (!p) {
      p = this.gltf.loadAsync(import.meta.env.BASE_URL + url.replace(/^\//, ''), (e) => {
        if (e.total) progredir?.(e.loaded / e.total);
      });
      this.cache.set(url, p);
    }
    return p;
  }
}
