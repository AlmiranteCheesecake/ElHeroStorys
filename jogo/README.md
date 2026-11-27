# El Hero Storys: código do jogo

Jogo de tiro 3D em terceira pessoa para navegador (PC, teclado e mouse). Three.js, TypeScript, Vite, Rapier e postprocessing.
Fan game sem fins lucrativos e sem vínculo oficial. Nenhum asset do jogo original: os provisórios são cápsulas e caixas.

## Rodar
Precisa do Node.js 20 ou mais novo.

```bash
cd jogo
npm install
npm run dev
```

Abra o endereço que aparecer (normalmente http://localhost:5173).

## Gerar o build
```bash
npm run build     # gera jogo/dist (checa os tipos antes)
npm run preview   # serve o dist em http://localhost:4173 para testar
```

Na Vercel: importe o repositório e defina **Root Directory = `jogo`**. O `vercel.json` já diz o comando e a pasta `dist`.

## Onde mexer
- `src/data/config.ts`: todos os números de jogo (velocidade, pulo, jetpack, escudo, arma, câmera, sensibilidade).
- **F1** no jogo: painel de depuração (FPS, posição do Kaze, estado) e lil-gui para ajustar o `config.ts` ao vivo. O que for mudado ali volta ao padrão ao recarregar; copie os valores bons para o `config.ts`.
- `src/core`: loop (física a 60 Hz), entrada, máquina de estados, áudio, motor, física e carregador de GLB (Meshopt, Draco, KTX2).
- `src/ui`: menus, HUD e quadrinhos em HTML/CSS. `src/fase`, `src/personagens`, `src/armas`: a jogabilidade.
- `public/assets`: modelos, texturas, quadrinhos, UI, fontes e áudio.
