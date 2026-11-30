---
tags: [projeto, decisoes]
---
# Decisões

Registro das decisões do projeto, da mais recente para a mais antiga. Use o modelo [[Modelo - Decisão]].

---

## 2026-11-30 · Fluxo completo do Capítulo 1
- **Contexto:** ligar as telas na ordem dos wireframes (Carregando → Título → Seleção → abertura → Fase 1 → final → Créditos → Título), com Pausa, Derrota e checkpoint salvo.
- **Decisão:**
  - **Pausa e Derrota** abrem por cima da fase, que fica parada de verdade: física, combate, tempo e o áudio do jogo (o áudio dos menus fica num contexto separado, então os botões continuam com som). Continuar pede o pointer lock no próprio clique; se o navegador recusar, a fase mostra "Clique para continuar".
  - **Derrota** deixa a fase em cinza ao fundo, com "Ainda não acabou.". Voltar ao checkpoint remonta a fase no trecho e na onda certos, com os inimigos reiniciados, sem quadrinhos nem câmera de entrada (243 a 637 ms no teste).
  - **Checkpoint** salvo no localStorage (`elHeroStorys.checkpoint.v1`). A Seleção oferece "Continuar: <trecho>" e "Começar do início"; o checkpoint some ao terminar o capítulo.
  - **Gatilhos de trecho** valem ao cruzar o plano em z, em qualquer altura: com o jetpack o Kaze passava voando por cima da caixa e o trecho nunca avançava.
  - **Munição:** cada checkpoint completa a reserva e, sem nenhuma bala por 3 s, a reserva ganha 30 (provisório até existir munição para pegar). Sem isso, as 90 balas não davam para as 3 ondas mais o chefe.
  - **Marretão provisório:** só leva tiro (300 de vida, barra no topo da tela) e, ao cair, abre os quadrinhos finais. A luta de verdade fica para a etapa do chefe.
  - **Atalhos de teste** (Próximo trecho, Morrer) só aparecem com o painel F1 aberto.
  - **Modo automação** (`navigator.webdriver`): trava do mouse simulada e estado em `window.__teste()`, só para os testes automáticos. Jogador nunca entra nele.
- **Consequências:** um bot jogou do título ao "Continua no Capítulo 2" sem atalhos (53 de 53 verificações, 174 s). A escolha no beco ainda não existe: o beco é só um corredor.

---

## 2026-11-27 · Inimigos e tiroteio: IA por estados, grade de navegação e ondas
- **Decisão:** dois tipos de capanga com cápsula vermelha provisória. O atirador usa coberturas do mapa (pontos `cobertura_XX` escolhidos onde o Kaze não enxerga, por raio) e sai em rajadas com brilho de aviso. O corpo a corpo com taco persegue e bate depois de um aviso. Movimento por grade de navegação (A* sobre células de 0,5 m marcadas com uma esfera de teste no Rapier), não por navmesh: a rua é simples e a grade é mais previsível. Balas e faíscas vêm de pool; a bala é checada por raio a cada passo, então não atravessa parede. Tiro na cabeça (acima de 1,45 m) dá 2,5x. Barril em chamas dá dano por segundo e ignora o escudo. Três ondas, disparadas ao cruzar a linha do gatilho; o checkpoint de cada onda fica antes dela.
- **Consequências:** os números estão em `config.ts`. No teste automático (bot), as três ondas foram vencidas numa tentativa com 4 mortes, 4,4 min de jogo no total; numa segunda tentativa o limite de 9 min reais acabou antes do fim. O bot não é um jogador, então isso não diz o tempo de um humano. Balanceamento ainda é provisório.

---

## 2026-11-27 · Fase 1: layout em JSON, cidade por código, câmera de ombro e tutorial no telhado
- **Decisão:** o layout da fase (trechos, checkpoints, alvos, dicas, inimigos, chefe) fica em `jogo/src/data/fase1.json`. A cidade é montada por código em `jogo/src/fase/cidade/` a partir de peças simples com parâmetros (prédio com janelas, varandas, letreiro e parapeito; rua; muro; beco; rampa; cobertura; destaques). Os trechos 2 a 5 são blocos simples. Destaques (barril, caixa d'água, carro, caçamba) são caixas e cilindros com o nome e o tamanho do GLB que vai entrar depois.
- **Câmera:** ombro direito, tecla V troca. A colisão é por esfera, não por raio, para não atravessar quinas. Se a parede encurta a câmera, ela tenta o outro ombro; abaixo de 1,5 m do Kaze, o corpo dele some para não tapar a mira.
- **Arma:** o tiro sai da ponta do cano em direção ao ponto que a mira marca no centro da tela. O recuo da câmera volta sozinho (não se acumula no pitch).
- **Tutorial:** uma dica por vez (andar e olhar → correr → pular → mirar → atirar nos 3 alvos → recarregar). Cada dica some quando a ação é feita. A saída do telhado (portão) abre quando os 3 alvos caem.
- **Consequências:** os alvos estão no chão do telhado, então o jogador precisa olhar para baixo para acertá-los (a câmera fica acima do Kaze). A verificação no navegador ficou parcial: o fluxo do tutorial, o HUD, a câmera e a cidade foram testados; o portão que abre ao derrubar os 3 alvos foi conferido só pelo código, porque a mira de teste não acertou os três. Vale testar à mão.

---

## 2026-11-28 · Modelo 3D do Kaze gerado localmente com TripoSR
- **Contexto:** Tripo e Meshy cobram para baixar e os Spaces do Hugging Face estavam sem cota. O PC de casa não tem placa NVIDIA (só o vídeo integrado do Ryzen 5 5600GT, 16 GB de RAM), então TRELLIS.2, Hunyuan3D 2.1/2mini, InstantMesh e Stable Fast 3D não rodam nele.
- **Decisão:** usar o TripoSR (MIT) no processador, a partir da vista de frente da folha de personagem. Levou cerca de 16 minutos. Saída: `04 Produção/arte/modelos-fonte/kaze/kaze_v1.glb` (cerca de 100 mil triângulos, textura 2048, 1,8 m de altura, pés no chão, frente em +Z).
- **Consequências:** a forma e as cores batem com o conceito, mas o rosto e os detalhes finos saem borrados. É uma v1 para testar no jogo; precisa de retopologia/redução no Blender e rig no Mixamo. As ferramentas foram apagadas depois do uso.

## 2026-11-27 · Base do jogo em jogo/
- **Decisão:** o código fica em `jogo/` com Three.js 0.187, TypeScript 7, Vite 8, Rapier 0.21 (`@dimforge/rapier3d-compat`), postprocessing 6.39 e lil-gui. Física com passo fixo de 60 Hz; números de jogo todos em `jogo/src/data/config.ts`, ajustáveis ao vivo com F1.
- **Detalhe técnico:** os decodificadores Draco e KTX2 vêm do próprio three e o Vite os inclui no build; não há CDN.
- **Consequências:** na Vercel, o Root Directory do projeto é `jogo`. O Obsidian ignora `jogo/`. Provisórios são cápsulas e caixas, sem asset do jogo original.

## 2026-11-27 · Estilo visual e exportação dos modelos
- **Decisão:** hero shooter 3D estilizado (proporções levemente exageradas, cores saturadas, texturas pintadas à mão, contorno leve), no clima do El Hero sem copiar a arte original. Ver [[Guia de estilo visual]].
- **Modelos:** exportar do site de imagem para 3D em FBX, preset Mixamo, textura 2k, altura 1,75 m (heróis); rig e animações no Mixamo; GLB no jogo.

## 2026-11-27 · Motor, publicação, beco e chefe
- **Decisão:** as escolhas técnicas ficam com a IA, pelo que roda melhor, fica bonito e a IA mexe melhor. Motor **Three.js**; publicação grátis na **Vercel**.
- **Roteiro:** a escolha no beco é falsa, as duas opções levam a salvar o senhor. O chefe é um gangster enorme e valentão: o **Marretão**, aprovado pelo Rubens em 27/11/2026. Conceito em [[Chefe - Marretão]].
- **Músicas:** escolhidas pelo Rubens no Pixabay (menu, história e luta). **Cenário:** cidade gerada pelo código, objetos pelo Tripo e texturas do Poly Haven, porque os kits grátis não ficaram bons. **Voz:** Kaze com a voz "Megumi Fushiguro" pt-BR do Fish Audio (imita um dublador real, risco registrado nos assets); capangas e Marretão com a voz Açougueirão da ElevenLabs. Ver [[Assets e licenças - Capítulo 1]].

## 2026-11-27 · O Capítulo 1 é em 3D
- **Contexto:** a dúvida era 2D (mais rápido) ou 3D (mais parecido com o jogo original).
- **Decisão (Rubens):** 3D em terceira pessoa. O objetivo é ficar parecido com o jogo original, mesmo sendo curto. O público joga em PC bom, então o peso do 3D não é problema.
- **Consequências:** motor Three.js; cronograma de cerca de 6 a 7 semanas; o caminho da arte 3D (Tripo, Blender, Mixamo) é testado na primeira semana. Ver [[Plano de produção - Capítulo 1]].

## 2026-11-27 · Plano de produção do Capítulo 1
- **Contexto:** o Capítulo 1 precisa de um plano para sair como demo curta e polida.
- **Decisão:** seguir [[Plano de produção - Capítulo 1]]: wireframes primeiro, teste do caminho da arte, greybox jogável, fluxo completo, arte e áudio, polimento e lançamento.

## 2026-11-27 · Primeiro capítulo é a origem do Kaze
- **Contexto:** a primeira versão conta a história de um personagem antes de virar herói.
- **Decisão:** Capítulo 1, "Um novo herói...", com o Kaze ("Vento cortante"). Roteiro em [[Capítulo 1 - Kaze]].
- **Em aberto:** 2D ou 3D (resolvido: 3D, ver acima).

## 2026-11-27 · Guardar o contexto num vault Obsidian versionado em git
- **Contexto:** a pesquisa sobre El Gato, El Hero e Super Hero Royale estava só numa página do Claude.
- **Decisão:** criar este vault em Markdown, organizado por tema, pronto para virar repositório numa conta secundária do GitHub.
- **Consequências:** toda nova informação entra aqui com etiqueta de origem e data.
