import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

/** HDRI do céu noturno (Poly Haven, CC0), em public/assets/texturas/. */
const URL_CEU = 'assets/texturas/ceu_noite.hdr';

/**
 * Põe o céu noturno como fundo da cena e como luz ambiente (reflexos nos prédios).
 * Se o arquivo faltar, a cena segue com a cor de fundo sólida.
 */
export function aplicarCeu(cena: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  new HDRLoader().load(
    import.meta.env.BASE_URL + URL_CEU,
    (textura) => {
      textura.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(renderer);
      cena.environment = pmrem.fromEquirectangular(textura).texture;
      cena.background = textura;
      // Céu de noite: o HDRI é claro demais, então escurece o fundo (a luz de ambiente segue).
      cena.backgroundIntensity = 0.14;
      cena.environmentIntensity = 0.5;
      pmrem.dispose();
    },
    undefined,
    (erro) => console.warn('[ceu] HDRI indisponível, segue com a cor sólida.', erro),
  );
}
