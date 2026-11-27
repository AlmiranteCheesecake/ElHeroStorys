---
tags: [producao, prompts, claude-code, capitulo-1]
atualizado: 2026-11-27
status: pronto para usar
---
# Prompts para o Claude Code: Capítulo 1 (Kaze)

Prompts prontos para colar no **Claude Code CLI**, abrindo o terminal na pasta do repositório (`ElHeroStorys`). Eles seguem o caminho **2D com Phaser 3**, recomendado em [[Plano de produção - Capítulo 1#2. Decisão 2D ou 3D]]. Se a decisão for 3D, use o [[#Variante 3D|prompt da variante 3D]] no lugar do P0 e adapte os outros.

**Como usar**
1. Um prompt por vez, na ordem. Teste no navegador antes de passar para o próximo.
2. Ao fim de cada prompt, peça o commit (cada prompt já pede).
3. Se algo sair errado, descreva o que viu ("o Kaze atravessa o chão quando cai do muro") em vez de pedir para refazer tudo.
4. Marque aqui o que já foi feito.

| # | Prompt | Fase | Feito |
|---|---|---|---|
| P0 | Base do projeto | 1 | [ ] |
| P1 | Telas de menu | 3 | [ ] |
| P2 | Cena de quadrinhos | 3 | [ ] |
| P3 | Kaze e tutorial | 2 | [ ] |
| P4 | O muro e o jetpack | 2 | [ ] |
| P5 | Inimigos e tiroteio longo | 2 | [ ] |
| P6 | Escudo de balas | 2 | [ ] |
| P7 | Escolha no beco e chefe | 2 | [ ] |
| P8 | Fluxo completo, pausa, derrota e checkpoint | 3 | [ ] |
| P9 | Trocar provisórios por arte e áudio | 4 | [ ] |
| P10 | Game feel | 5 | [ ] |
| P11 | Desempenho, carregamento e bugs | 5 | [ ] |
| P12 | Publicar | 6 | [ ] |

Ordem recomendada: P0 → P3 → P4 → P5 → P6 → P7 (greybox jogável, marco M1) → P1 → P2 → P8 (marco M2) → P9 → P10 → P11 → P12.

---

## P0 · Base do projeto
```text
Leia antes: CLAUDE.md, "00 - Índice.md", "02 Projeto/Capítulo 1 - Kaze.md", "04 Produção/Plano de produção - Capítulo 1.md" e "04 Produção/Wireframes - Capítulo 1.md". Responda e escreva comentários em português.

Crie o projeto do jogo na pasta jogo/ deste repositório:
- Phaser 3 (versão estável mais recente da linha 3.x), TypeScript e Vite. Física Arcade.
- Resolução base 1280x720, escala FIT centralizada, pixelArt desligado (o estilo é HQ).
- Uma cena por etapa, ligadas na ordem do fluxo da nota de wireframes: Boot (carregamento), Titulo, SelecaoCapitulo, Configuracoes, Creditos, Quadrinhos (reutilizável), Fase1 (tutorial, muro, tiroteio, beco e chefe como trechos da mesma fase), Pausa, Derrota. Por enquanto cada cena mostra só o nome dela e um botão para ir à próxima.
- Pastas: src/scenes, src/objects, src/systems, src/data, public/assets/{quadrinhos,sprites,mapas,ui,fontes,audio/voz,audio/musica,audio/sfx}.
- Um arquivo src/data/config.ts com todos os números de balanceamento (velocidade, pulo, combustível do jetpack, duração do escudo, vida etc.), para ajustar sem mexer na lógica.
- Scripts npm: dev, build e preview. O build gera jogo/dist com caminhos relativos (base './') para funcionar no itch.io e no GitHub Pages.
- Atualize .obsidian/app.json adicionando "userIgnoreFilters": ["jogo/"] para o Obsidian não indexar o código. Confira que o .gitignore da raiz já ignora node_modules e dist.
- Crie jogo/README.md curto: como rodar, como gerar o build.
- Não use nenhum asset do El Hero, do Super Hero Royale, da Moonite Games ou da EL COMPANY. Provisórios são formas geométricas.

No fim: rode o build para garantir que compila, me diga como abrir no navegador e faça um commit "Base do jogo em Phaser 3".
```

## P1 · Telas de menu
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seções 0 a 4 e 12.

Implemente com arte provisória (retângulos, texto com fonte do sistema):
- Boot: barra de carregamento com porcentagem e uma dica. Carregue primeiro só o que o título usa.
- Titulo: título "EL HERO: STORYS", subtítulo "Capítulo 1 · Um novo herói...", botões Jogar, Configurações e Créditos, e o aviso fixo no rodapé: "Fan game sem fins lucrativos, feito por fã, sem vínculo oficial com o El Gato, a EL COMPANY ou a Moonite Games."
- SelecaoCapitulo: card do Capítulo 1 liberado e dois cards "Em breve" com cadeado.
- Configuracoes: volume geral, música, efeitos e vozes; sensibilidade da mira; legendas; tela cheia; tremor de tela. Salve tudo no localStorage (com try/catch) num módulo src/systems/settings.ts que as outras cenas leem.
- Creditos: lista lida de src/data/creditos.json, com rolagem lenta e Esc para voltar. Já crie o JSON com as seções do wireframe e valores de exemplo.
- Botões reutilizáveis (src/objects/Botao.ts) com estados normal, foco e clicado, navegáveis por mouse e por teclado (setas + Enter, Esc volta).

No fim: teste a navegação entre todas as telas, rode o build e faça um commit "Telas de menu".
```

## P2 · Cena de quadrinhos
```text
Leia "02 Projeto/Capítulo 1 - Kaze.md" (tabelas da abertura e do final) e "04 Produção/Wireframes - Capítulo 1.md", seções 5 e 11.

Faça a cena Quadrinhos reutilizável e guiada por dados:
- src/data/quadrinhos/abertura.json e final.json. Cada quadro tem: imagem, posição e tamanho na tela, animação de entrada (deslizar, zoom lento ou aparecer), texto do balão, personagem que fala, áudio da voz (opcional) e duração mínima.
- Preencha os dois JSON com as falas exatas do roteiro. Use retângulos coloridos com o nome do quadro como imagem provisória.
- Balão de fala desenhado no jogo, texto aparecendo letra por letra, legenda embaixo quando as legendas estiverem ligadas.
- Clique ou Espaço avança; segurar Esc ou o botão "Pular" pula tudo.
- Se houver áudio, o quadro espera a voz terminar antes de liberar o avanço automático.
- No final, a última fala "Você é um dos El Heros?" aparece grande e sozinha, pausa, e entra "CONTINUA NO CAPÍTULO 2". Depois vai para Creditos e volta ao Titulo.
- Ao terminar a abertura, siga para a Fase1.

No fim: teste os dois quadrinhos, rode o build e faça um commit "Cena de quadrinhos".
```

## P3 · Kaze e tutorial
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seção 6.

Na Fase1, com formas geométricas:
- Kaze: andar (A/D ou setas), pular (Espaço), mirar com o mouse (o braço/arma gira para o cursor), atirar com clique (cadência e dano em config.ts), vida.
- Câmera lateral que segue o Kaze com suavização e um pouco de antecipação na direção da mira.
- Trecho do tutorial no telhado: dicas que aparecem uma por vez (andar → pular → mirar → atirar em 3 alvos) e somem quando o jogador faz a ação. Só depois de acertar os alvos o caminho abre.
- HUD: vida e munição. Mira personalizada no lugar do cursor.
- A fase é montada a partir de um mapa do Tiled (JSON em public/assets/mapas/fase1.json). Crie o mapa provisório com camadas de colisão, objetos (alvos, checkpoints, gatilhos de dica) e pontos de nascimento de inimigos.
- Organize o Kaze em src/objects/Kaze.ts e as dicas em src/systems/tutorial.ts.

No fim: teste no navegador, rode o build e faça um commit "Kaze e tutorial".
```

## P4 · O muro e o jetpack
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seção 7.

- Jetpack: segurar Espaço no ar ativa o impulso para cima, gasta combustível; no chão o combustível recarrega. Números em config.ts.
- Barra de combustível no HUD, que só aparece a partir deste trecho.
- Partículas provisórias de fumaça saindo das costas do Kaze.
- No mapa, um muro alto que só dá para passar com o jetpack, com a dica "Segure ESPAÇO no ar para usar o jetpack" ao se aproximar.
- Checkpoint logo depois do muro.

No fim: ajuste os números para que passar o muro seja fácil na primeira tentativa, mas exija segurar o botão. Rode o build e faça um commit "Jetpack e muro".
```

## P5 · Inimigos e tiroteio longo
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seção 8.

- Dois tipos de capanga (src/objects/inimigos/): com pistola (mantém distância, atira com aviso curto antes) e corpo a corpo com taco (corre até o Kaze).
- IA simples por estados: parado, alerta, atacar, tomar dano, morrer.
- Balas com pool de objetos (reutilizar, não criar e destruir a cada tiro).
- Tiroteio em 3 ondas disparadas por gatilhos do mapa, cada uma um pouco mais difícil. Checkpoint antes de cada onda.
- Barris em chamas no cenário como obstáculo (causam dano ao encostar). Caixas como cobertura.
- Todos os números (vida, dano, cadência, quantidade por onda) em config.ts.

No fim: jogue as 3 ondas inteiras e diga quanto tempo levou. A meta é 3 a 4 minutos. Rode o build e faça um commit "Inimigos e tiroteio".
```

## P6 · Escudo de balas
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seção 8.

- Tecla Q ativa o escudo de balas na frente do Kaze por alguns segundos e bloqueia os tiros que acertam nele (com faísca provisória). Depois entra em recarga.
- Ícone no HUD com o tempo de recarga.
- O escudo é ensinado no começo da onda 2: o jogo desacelera por um instante, aparece a dica "Q: escudo de balas" e essa onda tem mais atiradores, para o jogador sentir que precisa dele.
- Duração e recarga em config.ts.

No fim: teste a onda 2 com e sem escudo. Rode o build e faça um commit "Escudo de balas".
```

## P7 · Escolha no beco e chefe
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", seções 9 e 10, e a seção "6. Questões em aberto" do plano de produção.

Escolha no beco:
- Ao entrar no beco, a câmera aproxima, o jogo desacelera e aparecem duas opções: "Ajudar o senhor" (esquerda) e "Seguir os gângsters" (direita), navegáveis por mouse e teclado.
- Se escolher ajudar: o Kaze diz "...porque não quero que ninguém sofra o que eu sofri" e vai até o senhor.
- Se escolher seguir: o Kaze dá alguns passos, para, olha para trás, diz a mesma fala e volta. A história segue igual.
- Deixe o comportamento configurável em config.ts, caso a escolha vire só roteiro.

Chefe (nome provisório "Brutamontes da gangue"):
- Barra de vida grande no topo com o nome.
- 3 ataques, cada um com aviso visual antes: rajada de tiros (pede o escudo), pancada no chão com onda de choque (pede o jetpack), investida (pede pular).
- Na metade da vida entra a fase 2: mais rápido e combinando ataques.
- O senhor fica escondido no canto e não pode ser atingido.
- Ao vencer, vá para a cena Quadrinhos com o final.json.
- Padrões e números em config.ts.

No fim: jogue o chefe até vencer, diga quanto tempo levou (meta: 2 a 3 minutos), rode o build e faça um commit "Escolha no beco e chefe".
```

## P8 · Fluxo completo, pausa, derrota e checkpoint
```text
Leia "04 Produção/Wireframes - Capítulo 1.md", fluxo das telas e seções 12 e 13.

- Ligue o fluxo completo: Boot → Titulo → SelecaoCapitulo → Quadrinhos (abertura) → Fase1 → Quadrinhos (final) → Creditos → Titulo.
- Pausa com Esc em qualquer ponto da fase: Continuar, Configurações (volta para a pausa) e Sair para o título. O jogo para de verdade (física, timers, áudio).
- Derrota: tela em cinza com "Ainda não acabou.", Voltar ao checkpoint e Sair para o título. Voltar ao checkpoint em menos de 2 segundos, sem rever quadrinhos e com os inimigos daquele trecho reiniciados.
- Guarde o último checkpoint no localStorage (com try/catch) para continuar depois de fechar a aba.
- Revise se todas as configurações (volume, legendas, sensibilidade, tremor) valem em todas as cenas.

No fim: jogue do título ao "Continua no Capítulo 2" sem atalhos e liste qualquer problema que encontrar. Rode o build e faça um commit "Fluxo completo".
```

## P9 · Trocar provisórios por arte e áudio
```text
Leia "04 Produção/Assets e licenças - Capítulo 1.md".

Coloquei os assets finais em jogo/public/assets/ (veja as pastas). Faça:
- Carregue as spritesheets e configure as animações de cada personagem (nomes dos arquivos e quantidade de quadros nos próprios arquivos ou num atlas JSON).
- Troque as formas provisórias pelos sprites, o tileset e as 3 camadas de fundo com parallax.
- Ligue as imagens e as vozes nos JSON dos quadrinhos.
- Ligue músicas (menu, quadrinhos, combate, chefe) com transição suave entre elas e os efeitos sonoros em cada ação. Respeite os volumes das configurações.
- Carregue as fontes do jogo (arquivos em public/assets/fontes) e use-as no HUD, menus e balões.
- Atualize src/data/creditos.json a partir da tabela "Registro de assets usados" da nota de assets.
- Liste qualquer asset que esteja faltando em vez de inventar um.

No fim: rode o build, diga o tamanho total de jogo/dist e faça um commit "Arte e áudio".
```

## P10 · Game feel
```text
Deixe o jogo gostoso de jogar, sem mudar o conteúdo:
- Tiro: flash na boca da arma, pequeno recuo do Kaze, cápsulas caindo, faísca no impacto.
- Acerto: inimigo pisca em branco, pausa de 2 a 3 quadros no impacto (hit stop), número de dano opcional.
- Tremor de tela em explosões, golpes do chefe e quando o Kaze toma dano (respeitando a opção de desligar).
- Jetpack: fumaça e som que variam com o combustível; aviso quando está acabando.
- Escudo: brilho ao ativar e faísca a cada bala bloqueada.
- Morte de inimigo: animação, partículas e som com variação de tom.
- Transições entre cenas com fade ou corte em estilo HQ.
- Tudo com intensidade configurável em config.ts.

No fim: me diga o que mudou e onde ajustar cada efeito. Rode o build e faça um commit "Game feel".
```

## P11 · Desempenho, carregamento e bugs
```text
Revise o jogo para abrir rápido e rodar liso em PC fraco:
- Meça o tamanho de jogo/dist e o tempo até a tela de título. Meta: título em até 3 segundos numa conexão comum.
- Comprima imagens (WebP ou PNG otimizado, atlas para sprites) e áudio (OGG com MP3 de reserva). Carregue a fase e os quadrinhos depois do título, em segundo plano.
- Garanta que balas, partículas e inimigos usam pools e que nada fica vivo depois de sair da tela.
- Teste com a CPU desacelerada 4x no DevTools e mantenha 60 FPS na luta do chefe.
- Procure e corrija: travar ao pausar durante um quadrinho, morrer durante a escolha do beco, apertar Esc na tela de derrota, redimensionar a janela, sair e voltar de tela cheia.
- Revise textos e acentos em todas as telas.

No fim: me mostre os números antes e depois, a lista de bugs corrigidos, rode o build e faça um commit "Desempenho e correções".
```

## P12 · Publicar
```text
Prepare a publicação do jogo:
- Crie um workflow do GitHub Actions que gera o build de jogo/ e publica jogo/dist no GitHub Pages a cada push na main.
- Gere também um script npm "zip" que cria jogo/elherostorys-cap1.zip pronto para subir no itch.io como jogo HTML5.
- Adicione título, descrição, ícone e imagem de compartilhamento (Open Graph) no index.html, com o aviso de fan game sem vínculo oficial.
- Atualize o README.md da raiz com o link para jogar e como rodar localmente, mantendo o aviso de fan game.

Não faça push nem mude configurações do repositório no GitHub: me diga os passos para ligar o GitHub Pages e eu faço. Faça o commit "Publicação".
```

---

## Variante 3D
Use no lugar do P0 se a decisão for 3D. Depois, adapte P3 a P11 trocando "câmera lateral" por "câmera em terceira pessoa" e "sprites" por "modelos e animações".
```text
Leia antes: CLAUDE.md, "00 - Índice.md", "02 Projeto/Capítulo 1 - Kaze.md" e "04 Produção/Plano de produção - Capítulo 1.md" (caminho 3D). Responda em português.

Crie o projeto do jogo na pasta jogo/:
- Three.js, TypeScript e Vite. Física com Rapier (@dimforge/rapier3d-compat).
- Câmera em terceira pessoa por cima do ombro, com trava do ponteiro do mouse (pointer lock) e mira pelo centro da tela.
- Menus e quadrinhos em HTML/CSS por cima do canvas.
- Cenas/estados na ordem: carregamento, título, seleção de capítulo, configurações, créditos, quadrinhos, fase 1, pausa, derrota.
- Carregamento de modelos GLB com compressão (Draco ou Meshopt) e animações do Mixamo.
- Pastas e config.ts como no plano 2D. Build com base './'.
- Atualize .obsidian/app.json com "userIgnoreFilters": ["jogo/"].
- Nenhum asset do El Hero, do Super Hero Royale, da Moonite Games ou da EL COMPANY. Provisórios são cápsulas e caixas.

No fim: rode o build, diga o tamanho do dist e faça um commit "Base do jogo em Three.js".
```

Relacionado: [[Plano de produção - Capítulo 1]], [[Wireframes - Capítulo 1]], [[Assets e licenças - Capítulo 1]]
