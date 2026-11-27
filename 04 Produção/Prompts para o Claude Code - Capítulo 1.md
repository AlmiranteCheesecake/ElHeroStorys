---
tags: [producao, prompts, claude-code, capitulo-1, 3d]
atualizado: 2026-11-27
status: pronto para usar
---
# Prompts para o Claude Code: Capítulo 1 (Kaze)

Prompts prontos para colar no **Claude Code CLI**, abrindo o terminal na pasta do repositório (`ElHeroStorys`). Eles seguem o caminho **3D em terceira pessoa com Three.js**, decidido em [[Plano de produção - Capítulo 1#1. Decisão: 3D em terceira pessoa]]. Se o motor for Unity, use a [[#Variante Unity|variante Unity]] no lugar do P0 e adapte os outros.

**Como usar**
1. Um prompt por vez, na ordem. Teste no navegador antes de passar para o próximo.
2. Cada prompt já pede o commit no fim.
3. Se algo sair errado, descreva o que viu ("a câmera atravessa a parede quando encosto nela") em vez de pedir para refazer tudo.
4. Marque aqui o que já foi feito.

| # | Prompt | Fase | Feito |
|---|---|---|---|
| P0 | Base do projeto | 1 | [ ] |
| P0b | Teste do Kaze animado | 0b | [ ] |
| P1 | Telas de menu | 3 | [ ] |
| P2 | Quadrinhos | 3 | [ ] |
| P3 | Kaze, câmera e tutorial | 2 | [ ] |
| P4 | O muro e o jetpack | 2 | [ ] |
| P5 | Inimigos e tiroteio longo | 2 | [ ] |
| P6 | Escudo de balas | 2 | [ ] |
| P7 | Escolha no beco e chefe | 2 | [ ] |
| P8 | Fluxo completo, pausa, derrota e checkpoint | 3 | [ ] |
| P9 | Trocar provisórios por arte e áudio | 4 | [ ] |
| P10 | Game feel, luz e pós-processamento | 5 | [ ] |
| P11 | Desempenho, carregamento e bugs | 5 | [ ] |
| P12 | Publicar | 6 | [ ] |

Ordem recomendada: P0 → P0b (marco M0b) → P3 → P4 → P5 → P6 → P7 (greybox jogável, marco M1) → P1 → P2 → P8 (marco M2) → P9 → P10 → P11 → P12.

---

## P0 · Base do projeto
```text
Leia antes: CLAUDE.md, "00 - Índice.md", "02 Projeto/Capítulo 1 - Kaze.md", "04 Produção/Plano de produção - Capítulo 1.md" e "04 Produção/Wireframes - Capítulo 1.md". Responda e escreva comentários em português.

Crie o projeto do jogo na pasta jogo/ deste repositório. É um jogo de tiro 3D em terceira pessoa, no navegador, para PC com teclado e mouse.
- Three.js (versão estável mais recente), TypeScript e Vite.
- Física com Rapier (@dimforge/rapier3d-compat). Efeitos de tela com a biblioteca postprocessing (pmndrs).
- Carregamento de modelos GLB com GLTFLoader, com suporte a Meshopt, Draco e texturas KTX2.
- Menus, HUD e quadrinhos em HTML/CSS por cima do canvas (pasta src/ui).
- Uma máquina de estados de telas, na ordem do fluxo da nota de wireframes: Carregando, Titulo, SelecaoCapitulo, Configuracoes, Creditos, Quadrinhos (reutilizável), Fase1 (tutorial, muro, tiroteio, beco e chefe como trechos da mesma fase), Pausa, Derrota. Por enquanto cada tela mostra só o nome e um botão para a próxima.
- Pastas: src/core (loop, entrada, estados, áudio), src/fase, src/personagens, src/armas, src/ui, src/data, public/assets/{modelos,texturas,quadrinhos,ui,fontes,audio/voz,audio/musica,audio/sfx}.
- Um arquivo src/data/config.ts com todos os números de jogo (velocidades, pulo, gravidade, combustível do jetpack, escudo, vida, dano, cadência, câmera, sensibilidade), para ajustar sem mexer na lógica.
- Loop com passo de física fixo (60 Hz) e renderização separada.
- Painel de depuração ligado com a tecla F1: FPS, posição do Kaze, estado atual, e lil-gui para mexer nos números do config.ts ao vivo.
- Scripts npm: dev, build e preview. Build com base './' para funcionar no itch.io e no GitHub Pages.
- Atualize .obsidian/app.json adicionando "userIgnoreFilters": ["jogo/"]. Confira que o .gitignore da raiz ignora node_modules e dist.
- Crie jogo/README.md curto: como rodar e como gerar o build.
- Nenhum asset do El Hero, do Super Hero Royale, da Moonite Games ou da EL COMPANY. Provisórios são cápsulas e caixas.

No fim: rode o build para garantir que compila, me diga como abrir no navegador e faça um commit "Base do jogo em Three.js".
```

## P0b · Teste do Kaze animado
Antes, siga os passos 1 a 5 do [[Assets e licenças - Capítulo 1#Caminho da arte 3D (passo a passo)|caminho da arte]] e salve o arquivo como `jogo/public/assets/modelos/kaze.glb`, com pelo menos as animações `parado`, `correr` e `pular`.
```text
Coloquei um modelo provisório do Kaze em jogo/public/assets/modelos/kaze.glb, saído do Tripo, com rig e animações do Mixamo juntadas no Blender.

Faça uma tela de teste (acessível pela tecla F2) que:
- Carrega o GLB, lista no console todas as animações, ossos e a contagem de triângulos e de texturas.
- Mostra o Kaze num chão simples, com luz e céu provisórios, e uma câmera orbital.
- Tem botões para tocar cada animação, com transição suave (crossfade) entre elas.
- Avisa se algo estiver errado: altura muito diferente de 1,8 unidade (1 unidade = 1 metro), animação com movimento de raiz (root motion) que desloca o modelo, pés afundando no chão, normais invertidas, textura faltando.

Depois, rode gltf-transform para comprimir o arquivo (Meshopt e texturas WebP ou KTX2), compare o tamanho antes e depois e adicione um script npm "otimizar-modelos" que faz isso para tudo em public/assets/modelos.

No fim: me diga o que está bom, o que preciso corrigir no Blender ou no Mixamo, e faça um commit "Teste do modelo do Kaze".
```

## P1 · Telas de menu
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seções 0 a 4 e 12.

Implemente em HTML/CSS por cima do canvas, com arte provisória:
- Carregando: barra com o progresso real dos arquivos e uma dica. Carregue primeiro só o que o título usa; a fase carrega em segundo plano enquanto o jogador está no menu.
- Titulo: fundo 3D com uma cápsula no lugar do Kaze num telhado e câmera girando devagar. Título "EL HERO: STORYS", subtítulo "Capítulo 1 · Um novo herói...", botões Jogar, Configurações e Créditos, e o aviso fixo no rodapé: "Fan game sem fins lucrativos, feito por fã, sem vínculo oficial com o El Gato, a EL COMPANY ou a Moonite Games."
- SelecaoCapitulo: card do Capítulo 1 liberado e dois cards "Em breve" com cadeado.
- Configuracoes: volume geral, música, efeitos e vozes; sensibilidade da mira; inverter eixo Y; campo de visão; qualidade gráfica (baixa, média, alta: sombras, resolução e pós-processamento); legendas; tela cheia; tremor de tela. Salve no localStorage (com try/catch) num módulo src/core/settings.ts que o resto do jogo lê e que avisa quando algo muda.
- Creditos: lista lida de src/data/creditos.json, com rolagem lenta e Esc para voltar. Crie o JSON com as seções do wireframe e valores de exemplo.
- Botões navegáveis por mouse e teclado (setas + Enter, Esc volta), com som de passar e clicar.

No fim: teste a navegação entre todas as telas, rode o build e faça um commit "Telas de menu".
```

## P2 · Quadrinhos
```text
Leia "02 Projeto/Capítulo 1 - Kaze.md" (tabelas da abertura e do final) e "04 Produção/Wireframes - Capítulo 1.md", seções 5 e 11.

Faça a tela de Quadrinhos reutilizável e guiada por dados, em HTML/CSS:
- src/data/quadrinhos/abertura.json e final.json. Cada quadro tem: imagem, posição e tamanho na página, animação de entrada (deslizar, zoom lento ou aparecer), texto do balão, quem fala, áudio da voz (opcional) e duração mínima.
- Preencha os dois JSON com as falas exatas do roteiro. Imagens provisórias: retângulos coloridos com o nome do quadro.
- Balão de fala com o texto aparecendo letra por letra; legenda embaixo quando as legendas estiverem ligadas.
- Clique ou Espaço avança; o botão "Pular" (ou segurar Esc) pula tudo.
- Se houver áudio, o avanço automático espera a voz terminar.
- No final, "Você é um dos El Heros?" aparece grande e sozinha, pausa, e entra "CONTINUA NO CAPÍTULO 2". Depois vai para Creditos e volta ao Titulo.
- Transição da abertura para o jogo: o último quadro se dissolve e a câmera 3D começa no mesmo enquadramento do quadro 4 (Kaze no topo do prédio), depois desliza até ficar atrás do ombro dele.

No fim: teste os dois quadrinhos, rode o build e faça um commit "Quadrinhos".
```

## P3 · Kaze, câmera e tutorial
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", o layout do HUD no topo e a seção 6.

Na Fase1, com cápsulas e caixas:
- Controle do Kaze com controlador de personagem cinemático do Rapier: WASD andar (relativo à câmera), Shift correr, Espaço pular, com aceleração, desaceleração, controle no ar, tempo de tolerância para pular logo depois de sair da beirada (coyote time) e degraus e rampas.
- Câmera em terceira pessoa por cima do ombro direito, com pointer lock: mouse gira a câmera, o Kaze vira para onde a câmera olha ao andar e ao mirar. Botão direito mira (aproxima e reduz o campo de visão). A câmera não atravessa paredes (raio de colisão puxando a câmera para perto) e troca de ombro com a tecla V.
- Tiro com raycast saindo do centro da tela, corrigido para sair da ponta da arma. Fuzil com cadência, dano, dispersão que aumenta ao correr e diminui ao mirar, recuo da câmera, carregador de 30 e recarga com R. Números em config.ts.
- Mira no centro que abre ao atirar e fecha ao mirar; marcador de acerto.
- HUD em HTML: objetivo no canto superior esquerdo, vida no inferior esquerdo, arma e munição no inferior direito.
- Trecho do tutorial no telhado: dicas uma por vez (andar e olhar → correr → pular → mirar → atirar em 3 alvos → recarregar), cada uma some quando o jogador faz a ação. Só depois dos alvos o caminho abre.
- A fase é lida de um GLB montado no Blender (jogo/public/assets/modelos/fase1.glb). Use objetos vazios com nomes como spawn_kaze, alvo_01, checkpoint_01, dica_andar, inimigo_onda1_01, arena_chefe; malhas com nome que começa em col_ viram colisão. Por enquanto gere uma fase provisória pelo código seguindo essas convenções e documente as convenções em jogo/README.md para eu montar a fase real no Blender.

No fim: teste no navegador, rode o build e faça um commit "Kaze, câmera e tutorial".
```

## P4 · O muro e o jetpack
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seção 7.

- Jetpack: segurar Espaço no ar dá impulso para cima e um pouco para a frente, gasta combustível; no chão o combustível recarrega depois de um pequeno atraso. Números em config.ts.
- Ícone do jetpack com combustível no HUD, que só aparece a partir deste trecho.
- Fumaça provisória saindo das costas (partículas), luz pontual piscando no bocal e a câmera se afastando um pouco durante o voo.
- No mapa, um muro alto que só dá para passar com o jetpack, com a dica "Segure ESPAÇO no ar para usar o jetpack" ao se aproximar.
- Aterrissagem com pequeno impacto de câmera. Checkpoint logo depois do muro.

No fim: ajuste os números para que passar o muro seja fácil na primeira tentativa, mas exija segurar o botão. Rode o build e faça um commit "Jetpack e muro".
```

## P5 · Inimigos e tiroteio longo
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seção 8.

- Dois tipos de capanga (src/personagens/inimigos/), com cápsulas vermelhas por enquanto:
  - Atirador: procura cobertura perto (pontos de cobertura marcados no mapa como cobertura_XX), sai para atirar em rajadas curtas com um brilho de aviso antes, troca de cobertura de vez em quando.
  - Corpo a corpo com taco: corre até o Kaze desviando de obstáculos e ataca de perto.
- IA por estados: parado, alerta, ir para cobertura, atacar, tomar dano, morrer. Linha de visão por raycast. Movimento por pontos de navegação simples ou uma navmesh (recast-navigation-js), o que for mais confiável.
- Os tiros dos inimigos são projéteis visíveis e lentos o bastante para dar para desviar e bloquear com escudo. Use pool de objetos para balas e efeitos.
- Dano localizado: tiro na cabeça dá dano extra.
- Indicador de dano na borda da tela mostrando de onde vem o tiro.
- Tiroteio na rua em 3 ondas disparadas por gatilhos do mapa, cada uma mais difícil. Checkpoint antes de cada onda.
- Barris em chamas causam dano ao encostar; carros e caixas servem de cobertura.
- Todos os números (vida, dano, precisão, tempo de reação, quantidade por onda) em config.ts.

No fim: jogue as 3 ondas inteiras e diga quanto tempo levou. A meta é 3 a 4 minutos. Rode o build e faça um commit "Inimigos e tiroteio".
```

## P6 · Escudo de balas
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seção 8.

- Tecla Q ativa um escudo de energia curvo na frente do Kaze por alguns segundos; ele bloqueia os projéteis que batem nele (com faísca e som provisórios) e acompanha a direção da câmera. Depois entra em recarga. Enquanto o escudo está ativo, o Kaze anda mais devagar e pode atirar.
- Ícone no HUD com a recarga.
- O escudo é ensinado no começo da onda 2: câmera lenta por um instante, dica "Q: escudo de balas" e uma onda com mais atiradores.
- Material provisório: shader simples translúcido ciano com brilho nas bordas (fresnel) e ondulação onde a bala bate.
- Duração, recarga e redução de velocidade em config.ts.

No fim: teste a onda 2 com e sem escudo. Rode o build e faça um commit "Escudo de balas".
```

## P7 · Escolha no beco e chefe
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seções 9 e 10, e a seção "6. Questões em aberto" do plano de produção.

Escolha no beco:
- Ao entrar no beco, o controle pausa, o jogo desacelera, faixas pretas entram em cima e embaixo, e uma câmera de cinema mostra os gângsters fugindo e o senhor encurralado. Aparecem duas opções: "Ajudar o senhor" (esquerda) e "Seguir os gângsters" (direita), por mouse e teclado.
- Se escolher ajudar: o Kaze diz "...porque não quero que ninguém sofra o que eu sofri" e a câmera volta para trás dele, virado para o senhor.
- Se escolher seguir: o Kaze dá alguns passos, para, olha para trás, diz a mesma fala e volta. A história segue igual.
- Comportamento configurável em config.ts, caso a escolha vire só roteiro.
- Crie um pequeno sistema de cenas de câmera (src/fase/cinematica.ts) com trilhos de câmera e falas, para reutilizar na entrada do chefe.

Chefe (nome provisório "Brutamontes da gangue"):
- Entrada com câmera curta (2 a 3 segundos, pulável) e nome e barra de vida grandes no topo do HUD.
- Arena no fundo do beco com caçambas e escadas de incêndio para usar o jetpack.
- 3 ataques, cada um com aviso antes (brilho, círculo vermelho no chão, som): rajada de tiros (pede o escudo), pancada no chão com onda de choque em anel (pede o jetpack ou pular), investida em linha reta (pede sair de lado).
- Pontos fracos opcionais: tiro nas costas ou no tanque de combustível dele dá dano extra.
- Na metade da vida entra a fase 2: mais rápido e combinando ataques.
- O senhor fica escondido atrás de uma caçamba e não pode ser atingido.
- Ao vencer, vá para a tela de Quadrinhos com o final.json.
- Padrões e números em config.ts.

No fim: jogue o chefe até vencer, diga quanto tempo levou (meta: 2 a 3 minutos), rode o build e faça um commit "Escolha no beco e chefe".
```

## P8 · Fluxo completo, pausa, derrota e checkpoint
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", fluxo das telas e seções 12 e 13.

- Ligue o fluxo completo: Carregando → Titulo → SelecaoCapitulo → Quadrinhos (abertura) → Fase1 → Quadrinhos (final) → Creditos → Titulo.
- Pausa com Esc em qualquer ponto da fase (soltando o pointer lock): Continuar, Configurações (volta para a pausa) e Sair para o título. O jogo para de verdade (física, timers, animações, áudio). Ao continuar, peça o pointer lock de novo com um clique.
- Derrota: tela em cinza com "Ainda não acabou.", Voltar ao checkpoint e Sair para o título. Voltar ao checkpoint em menos de 2 segundos, sem rever quadrinhos nem cenas de câmera já vistas, com os inimigos do trecho reiniciados.
- Guarde o último checkpoint no localStorage (com try/catch) para continuar depois de fechar a aba.
- Revise se todas as configurações (volumes, legendas, sensibilidade, eixo Y, campo de visão, qualidade, tremor) valem em todas as telas, inclusive mudando no meio da fase.

No fim: jogue do título ao "Continua no Capítulo 2" sem atalhos e liste qualquer problema. Rode o build e faça um commit "Fluxo completo".
```

## P9 · Trocar provisórios por arte e áudio
```text
Leia "04 Produção/Assets e licenças - Capítulo 1.md".

Coloquei os assets finais em jogo/public/assets/ (veja as pastas) e a fase montada no Blender em jogo/public/assets/modelos/fase1.glb, seguindo as convenções de nomes do jogo/README.md. Faça:
- Troque as cápsulas pelos modelos do Kaze, dos capangas, do chefe e do senhor. Monte para cada um uma máquina de animação: transições suaves, mistura de corpo de baixo (andar, correr, andar de lado) com corpo de cima (mirar, atirar, recarregar) quando o modelo permitir, e animação de voo para o jetpack.
- Prenda o fuzil e o jetpack nos ossos certos (mão direita e costas) e ajuste a ponta da arma para os efeitos de tiro.
- Carregue a fase real, com colisão das malhas col_ e todos os marcadores.
- Céu noturno em HDRI, luzes dos postes e do fogo, sombras, névoa leve.
- Ligue as imagens e as vozes nos JSON dos quadrinhos.
- Ligue músicas (menu, quadrinhos, combate, chefe) com transição suave e os efeitos sonoros em cada ação. Tiros, passos e inimigos com áudio posicional 3D. Respeite os volumes das configurações.
- Carregue as fontes do jogo e use-as no HUD, menus e balões.
- Atualize src/data/creditos.json a partir da tabela "Registro de assets usados" da nota de assets.
- Liste qualquer asset faltando em vez de inventar um.

No fim: rode o build, diga o tamanho total de jogo/dist e faça um commit "Arte e áudio".
```

## P10 · Game feel, luz e pós-processamento
```text
Deixe o jogo gostoso de jogar e bonito, sem mudar o conteúdo:
- Tiro: flash na boca da arma com luz rápida, recuo da câmera e da arma, cápsulas caindo com física, faísca e marca de bala no impacto, rastro de bala.
- Acerto: inimigo pisca, pausa de 2 a 3 quadros no impacto (hit stop), marcador de acerto e som diferente para tiro na cabeça; reação de dano na animação.
- Morte de inimigo: animação ou ragdoll simples, partículas e som com variação de tom.
- Tremor de câmera em explosões, golpes do chefe e quando o Kaze toma dano (respeitando a opção de desligar).
- Jetpack: chama e fumaça que variam com o combustível, som que acompanha, aviso quando está acabando.
- Escudo: brilho ao ativar e ondulação a cada bala bloqueada.
- Pós-processamento com a biblioteca postprocessing: bloom nas luzes e no fogo, ajuste de cor (tons frios na noite, quentes no fogo), vinheta leve ao tomar dano, contorno opcional nos personagens. Tudo ligado à opção de qualidade gráfica.
- Lenço do Kaze com movimento de vento (ossos com mola simples ou animação).
- Transições entre telas em estilo HQ.
- Intensidade de cada efeito em config.ts.

No fim: me diga o que mudou e onde ajustar cada efeito. Rode o build e faça um commit "Game feel".
```

## P11 · Desempenho, carregamento e bugs
```text
Revise o jogo para abrir bem e rodar liso num PC gamer comum:
- Meça o tamanho de jogo/dist, o tempo até o título e o tempo até a fase carregar. Mostre a contagem de draw calls, triângulos e memória de texturas na luta do chefe.
- Comprima modelos e texturas com o script otimizar-modelos (Meshopt, KTX2 ou WebP), use instâncias (InstancedMesh) para objetos repetidos do cenário, junte malhas estáticas e use níveis de detalhe onde fizer diferença.
- Garanta que balas, efeitos e inimigos usam pools e que nada fica na memória ao sair da fase (descartar geometrias, materiais e texturas).
- Meta: 60 FPS estáveis na qualidade alta num PC gamer comum, e jogável na qualidade baixa.
- Procure e corrija: câmera atravessando paredes, Kaze preso em quinas, pausar durante um quadrinho ou uma cena de câmera, morrer durante a escolha do beco, Esc na tela de derrota, perder o pointer lock ao trocar de aba, redimensionar a janela, sair e voltar de tela cheia.
- Revise textos e acentos em todas as telas.

No fim: me mostre os números antes e depois e a lista de bugs corrigidos, rode o build e faça um commit "Desempenho e correções".
```

## P12 · Publicar
```text
Prepare a publicação do jogo:
- Crie um workflow do GitHub Actions que gera o build de jogo/ e publica jogo/dist no GitHub Pages a cada push na main.
- Crie um script npm "zip" que gera jogo/elherostorys-cap1.zip pronto para subir no itch.io como jogo HTML5.
- Adicione título, descrição, ícone e imagem de compartilhamento (Open Graph) no index.html, com o aviso de fan game sem vínculo oficial.
- Tela de aviso se o navegador não suportar WebGL2, com a recomendação de usar Chrome ou Edge atualizados no PC.
- Atualize o README.md da raiz com o link para jogar, os requisitos (PC com teclado e mouse) e como rodar localmente, mantendo o aviso de fan game.

Não faça push nem mude configurações do repositório no GitHub: me diga os passos para ligar o GitHub Pages e eu faço. Faça o commit "Publicação".
```

---

## Variante Unity
Use no lugar do P0 só se o motor mudar para Unity (registre em [[Decisões]]). Na Unity, o Claude Code escreve os scripts C#; você monta cenas, prefabs e o Animator no editor seguindo as instruções que ele der.
```text
Leia antes: CLAUDE.md, "00 - Índice.md", "02 Projeto/Capítulo 1 - Kaze.md" e "04 Produção/Plano de produção - Capítulo 1.md". Responda em português.

Vou criar um projeto Unity 6 (URP) na pasta jogo/ deste repositório, com build para WebGL. Antes de qualquer código:
- Me passe o passo a passo para criar o projeto, os pacotes a instalar (Input System, Cinemachine, AI Navigation, glTFast se for usar GLB) e a estrutura de pastas Assets/_Jogo/{Scripts,Cenas,Prefabs,Modelos,Animacoes,Audio,UI,Dados}.
- Crie o .gitignore da Unity dentro de jogo/ e configure o Git LFS para arquivos binários (fbx, png, wav, psd).
- Atualize .obsidian/app.json com "userIgnoreFilters": ["jogo/"].
- Escreva os scripts base: gerenciador de cenas na ordem do fluxo da nota de wireframes, configurações salvas em PlayerPrefs, e um ScriptableObject com todos os números de jogo.
- Nenhum asset do El Hero, do Super Hero Royale, da Moonite Games ou da EL COMPANY.

No fim: me diga exatamente o que montar no editor, e faça um commit "Base do jogo na Unity".
```

Relacionado: [[Plano de produção - Capítulo 1]], [[Wireframes - Capítulo 1]], [[Assets e licenças - Capítulo 1]]
