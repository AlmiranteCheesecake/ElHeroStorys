---
tags: [producao, plano, capitulo-1]
atualizado: 2026-11-27
status: proposta
---
# Plano de produção: Capítulo 1 (Kaze)

O que fazer, com quais ferramentas, em que ordem e onde fica cada coisa, para entregar o [[Capítulo 1 - Kaze]] como uma **demo curta e polida** (meta: 10 a 15 minutos de jogo, do título ao gancho final).

Notas deste plano:
- [[Wireframes - Capítulo 1]]: o rascunho de cada tela, na ordem do jogo.
- [[Assets e licenças - Capítulo 1]]: tudo que precisa ser feito (quadrinhos, voz, sprites ou modelos, sons, música, UI), com ferramenta e licença.
- [[Prompts para o Claude Code - Capítulo 1]]: os prompts prontos para colar no Claude Code CLI, na ordem.

> [!info] Regra de trabalho
> O código do jogo é feito pelo Rubens no **Claude Code CLI** do PC dele, com os prompts da nota de prompts. Este vault guarda o plano, as decisões e os créditos.

---

## 1. Princípios
1. **Curto e polido vale mais que grande e incompleto.** Cada etapa do roteiro tem que funcionar do começo ao fim antes de ganhar arte bonita.
2. **Fluxo completo cedo.** Na metade do cronograma o jogo inteiro já dá para jogar com quadrados no lugar da arte (o "greybox").
3. **Carregar rápido no navegador.** Abrir o link e estar jogando em poucos segundos, inclusive em PC fraco.
4. **Nada do jogo original.** Arte, sons, modelos e vozes são feitos por nós ou vêm de bibliotecas com licença livre. Cada asset entra na tabela de licenças no dia em que for usado.
5. **Corte antes de atrasar.** Se o prazo apertar, siga a [[#7. Plano de corte (se o tempo apertar)|lista de cortes]], nunca pule o polimento.

---

## 2. Decisão 2D ou 3D

### Recomendação: **2D com Phaser 3**, visão lateral, estilo quadrinho
Um jogo de tiro de visão lateral (estilo "run and gun"), com mira no mouse, pulo, jetpack e escudo de balas. O visual de HQ conversa direto com a abertura e o final em quadrinhos, então o jogo inteiro parece uma revista em movimento.

### Prós e contras
| | **2D (Phaser 3)** | **3D (Three.js, ou Unity WebGL)** |
|---|---|---|
| Tempo até a demo | **3 a 4 semanas** | 6 a 8 semanas |
| Carregamento no navegador | Poucos MB, abre em segundos | Three.js: 15 a 40 MB. Unity WebGL: 30 a 80 MB e carregamento lento |
| PC fraco e celular | Roda liso em quase tudo | Pesa em PC fraco; Unity WebGL vai mal no celular |
| Arte | Sprites e cenários desenhados ou adaptados; mesmo estilo dos quadrinhos | Modelos 3D, rig, animações, texturas e iluminação; difícil manter um estilo único |
| Parecido com o jogo original | Menos: o original é 3D em terceira pessoa | **Mais**: câmera em terceira pessoa, jetpack em 3D |
| Jetpack e escudo de balas | Simples de fazer e de ler na tela | Mais impressionante, mas câmera, colisão e mira dão muito mais trabalho |
| Chefe e IA dos inimigos | Padrões de ataque em 2D, fáceis de ajustar | Navegação 3D, cobertura e linha de visão |
| Polimento ("game feel") | Tremor de tela, partículas e pausa no impacto são baratos | Pede efeitos, pós-processamento e ajuste de câmera |
| Risco de não terminar | Baixo | Médio a alto |

### Por que 2D
- O objetivo é uma demo **curta, polida e pronta rápido**. O 2D chega lá na metade do tempo.
- Um link que abre na hora e roda liso é a melhor primeira impressão, e desempenho é justamente a maior reclamação dos jogos de tiro de navegador. Ver [[Ideias para o fan game]].
- Os quadrinhos e o jogo podem usar a mesma arte, o mesmo traço e a mesma paleta.

### Quando escolher 3D
Se ficar parecido com o jogo original for mais importante que o prazo. Nesse caso a escolha recomendada é **Three.js** (navegador, leve, combina com o Claude Code) em vez de Unity WebGL, que deixa o link pesado e lento para abrir.

### Como o plano muda em cada caso
| Área | 2D (recomendado) | 3D |
|---|---|---|
| Motor | Phaser 3 + TypeScript + Vite | Three.js + TypeScript + Vite, física com Rapier |
| Câmera e mira | Câmera lateral que segue o Kaze; mira com o mouse | Terceira pessoa por cima do ombro; mira com o centro da tela e trava do ponteiro |
| Kaze | Sprite com 8 animações (parado, correr, pular, jetpack, atirar, dano, morte, escudo) | Modelo 3D (Tripo a partir da arte conceitual, ou base do Quaternius) + rig e animações do Mixamo |
| Cenário | Tiles e 3 camadas de fundo com parallax, montados no Tiled | Kit modular de cidade (Kenney ou Quaternius), montado no Blender ou direto no código |
| Quadrinhos | Igual nos dois: imagens + texto + voz, numa cena própria | Igual |
| Voz, música e sons | Igual nos dois | Igual, com som posicional em 3D |
| Fase 2 (greybox) | 1 semana | 2 semanas |
| Fase 3 (arte e áudio) | 1 semana e meia | 2 a 3 semanas |
| Maior risco | Arte do Kaze sem consistência | Desempenho, câmera e prazo |
| Cronograma total | ~4 semanas | ~7 a 8 semanas |

> [!todo] Decisão do Rubens
> Quando decidir, registre em [[Decisões]] e marque em [[Capítulo 1 - Kaze#Em aberto]]. As fases abaixo seguem o caminho 2D; o 3D usa a mesma ordem com os prazos da tabela acima.

---

## 3. Fases e marcos (caminho 2D)

Calendário sugerido a partir de 30/11/2026, em dias de trabalho. Ajuste ao seu ritmo; o que importa é a ordem.

| Fase | O que sai dela | Dias | Datas sugeridas |
|---|---|---|---|
| **0. Pré-produção** | Decisão 2D ou 3D, wireframes de todas as telas, guia de estilo, lista de assets fechada | 2 | 30/11 a 01/12 |
| **1. Base do projeto** | Projeto Phaser criado, cenas vazias ligadas na ordem do jogo, publicação automática funcionando | 1 | 02/12 |
| **2. Greybox jogável** | Fase inteira jogável com quadrados: tutorial, muro com jetpack, tiroteio, escudo, beco, chefe | 5 | 03/12 a 09/12 |
| **3. Fluxo completo** | Título, configurações, créditos, quadrinhos de abertura e final, pausa, morte e checkpoint, tudo com arte provisória | 2 | 10/12 a 11/12 |
| **4. Arte e áudio** | Quadrinhos finais, Kaze, inimigos, chefe, cenários, UI, vozes, música e efeitos no jogo | 6 | 12/12 a 19/12 |
| **5. Polimento** | Game feel, balanceamento, legendas, desempenho, carregamento, correção de bugs | 4 | 20/12 a 23/12 |
| **6. Lançamento** | Teste com 3 a 5 pessoas, ajustes finais, créditos conferidos, link público, GIF e vídeo curto da demo | 2 | 26/12 a 27/12 |

A arte (fase 4) pode começar em paralelo já na fase 2: enquanto o Claude Code faz o greybox, você gera e ajusta a arte dos quadrinhos e do Kaze.

### Marcos (o que precisa estar verdade em cada um)
- **M0, Pré-produção fechada:** os wireframes de [[Wireframes - Capítulo 1]] aprovados e a decisão 2D ou 3D registrada.
- **M1, "Dá para jogar":** do tutorial ao chefe, com quadrados, sem travar. Se não estiver divertido com quadrados, não vai ficar divertido com arte: ajuste aqui.
- **M2, "Do título ao fim":** um jogador novo sai da tela de título e chega ao "Você é um dos El Heros?" sem ajuda.
- **M3, "Cara de jogo":** nenhum quadrado provisório na tela; toda fala com voz e legenda; toda tela com música.
- **M4, "Pronto para mostrar":** sem bugs conhecidos que travem o jogo, abre rápido, roda liso em PC fraco, créditos e licenças conferidos.
- **M5, Lançado:** link público funcionando, página com descrição, aviso de fan game e GIF.

### Checklist por fase
**Fase 0, pré-produção**
- [ ] Decidir 2D ou 3D e registrar em [[Decisões]]
- [ ] Desenhar os wireframes no Excalidraw a partir de [[Wireframes - Capítulo 1]]
- [ ] Fechar o guia de estilo (paleta, fonte, traço), ver [[Assets e licenças - Capítulo 1#Guia de estilo]]
- [ ] Gerar a folha de personagem do Kaze (frente, lado, costas) e aprovar antes de qualquer outra arte
- [ ] Decidir as questões em aberto da seção 6

**Fase 1, base** → prompt P0
**Fase 2, greybox** → prompts P3 a P7
**Fase 3, fluxo completo** → prompts P1, P2 e P8
**Fase 4, arte e áudio** → prompt P9 e a produção de [[Assets e licenças - Capítulo 1]]
**Fase 5, polimento** → prompts P10 e P11
**Fase 6, lançamento** → prompt P12 e o roteiro de teste da seção 5

---

## 4. Ferramentas
| Para quê | Ferramenta | Custo | Onde fica o resultado |
|---|---|---|---|
| Wireframes e mockups | **Excalidraw** (plugin do Obsidian) | Grátis | `04 Produção/wireframes/` |
| Mockup com mais acabamento (opcional) | Figma (plano grátis) ou Penpot | Grátis | Link anotado em [[Wireframes - Capítulo 1]] |
| Código do jogo | **Claude Code CLI** + Phaser 3 + TypeScript + Vite | Grátis (fora o plano do Claude) | `jogo/` |
| Montar as fases | **Tiled** (editor de mapas) | Grátis | `jogo/public/assets/mapas/` |
| Arte conceitual e quadrinhos | Gerador de imagem por IA + **Krita** para corrigir e montar | Krita grátis | Fontes em `04 Produção/arte/`, finais em `jogo/public/assets/quadrinhos/` |
| Sprites | **Aseprite** (pago, barato) ou LibreSprite / Piskel (grátis) | Grátis a ~US$ 20 | `jogo/public/assets/sprites/` |
| Voz | **ElevenLabs** (voz de biblioteca) ou Piper (local, código aberto) | Grátis com crédito | `jogo/public/assets/audio/voz/` |
| Música | Pixabay Music, ou gerador de música por IA com licença conferida | Grátis | `jogo/public/assets/audio/musica/` |
| Efeitos sonoros | Kenney Audio, Freesound, jsfxr | Grátis | `jogo/public/assets/audio/sfx/` |
| Edição de áudio | **Audacity** | Grátis | Fontes em `04 Produção/audio/` |
| 3D (só no caminho 3D) | Tripo, Blender, Mixamo, Quaternius, Kenney | Grátis | `jogo/public/assets/modelos/` |
| Gravar GIF e vídeo da demo | OBS Studio + ScreenToGif | Grátis | `04 Produção/divulgacao/` |
| Publicar | **itch.io** (página pronta para jogos HTML5) ou GitHub Pages | Grátis | Link anotado em [[Memórias do projeto]] |

---

## 5. Onde fica cada coisa
O repositório é o próprio vault. O código entra numa pasta `jogo/`, que o Obsidian ignora para não pesar.

```
ElHeroStorys/                     (repositório = vault do Obsidian)
├─ 00 - Índice.md
├─ 01 Pesquisa/
├─ 02 Projeto/                    visão, roteiro, decisões, ideias
├─ 03 Memórias/
├─ 04 Produção/                   este plano
│  ├─ Plano de produção - Capítulo 1.md
│  ├─ Wireframes - Capítulo 1.md
│  ├─ Assets e licenças - Capítulo 1.md
│  ├─ Prompts para o Claude Code - Capítulo 1.md
│  ├─ wireframes/                 desenhos do Excalidraw
│  ├─ arte/                       arquivos-fonte (.kra, .aseprite, folhas de personagem)
│  ├─ audio/                      gravações e projetos do Audacity
│  └─ divulgacao/                 GIF, vídeo, capa da página
└─ jogo/                          código (feito pelo Claude Code CLI)
   ├─ src/scenes/                 uma cena por etapa do jogo
   ├─ src/data/                   falas dos quadrinhos, créditos, ajustes de balanceamento
   └─ public/assets/
      ├─ quadrinhos/  sprites/  mapas/  ui/  fontes/
      └─ audio/ voz/  musica/  sfx/
```

Arquivos-fonte grandes (acima de uns 20 MB, como vídeos e projetos de arte pesados) ficam fora do git ou vão para o Git LFS.

### Roteiro de teste (fase 6)
1. Chame 3 a 5 pessoas que nunca viram o jogo. Mande só o link, sem explicar nada.
2. Peça para jogarem com a tela gravada (ou assista por chamada) e anote onde travam, se perdem ou se irritam.
3. Pergunte só três coisas: o que foi mais legal, onde ficou confuso, e se jogariam o Capítulo 2.
4. Corrija o que mais de uma pessoa sentiu. O resto vai para [[Ideias para o fan game]].

---

## 6. Questões em aberto (decidir na fase 0)
- [ ] **2D ou 3D** (seção 2).
- [ ] **A escolha no beco é do jogador ou é roteiro?** Sugestão: mostrar as duas opções; se o jogador escolher seguir a gangue, o Kaze para, olha para trás, diz a fala dele e volta para ajudar. Assim a escolha aparece, mas a história continua a mesma.
- [ ] **Quem é o chefe?** Sugestão: o capanga que está atormentando o civil no beco, maior e mais forte que os outros, com 2 ou 3 padrões de ataque e uma segunda fase com metade da vida.
- [ ] **Teclado e mouse só, ou também controle e celular?** Sugestão: teclado e mouse primeiro; controle se sobrar tempo; celular fica para depois.
- [ ] **Nome final e logo** (ver [[Visão do El Hero Storys#Ainda em aberto]]).
- [ ] **Onde publicar:** itch.io (página pronta, comentários, estatísticas) ou GitHub Pages (mais simples, já está no repositório).

---

## 7. Plano de corte (se o tempo apertar)
Corte de cima para baixo, só o necessário:
1. Configurações viram só volume e tela cheia.
2. Um tipo de inimigo a menos.
3. Chefe com uma fase só.
4. Quadrinhos com movimento simples (zoom lento) em vez de animação.
5. Música: uma faixa de combate e uma de menu, sem faixa própria para o chefe.

**Nunca cortar:** voz e legenda nos quadrinhos, game feel do tiro, o gancho final, o aviso de fan game e os créditos.

---

## 8. Riscos
| Risco | Como evitar |
|---|---|
| Arte inconsistente entre quadros e sprites | Fechar a folha de personagem do Kaze antes de tudo e usá-la como referência em toda geração |
| Asset com licença errada | Registrar cada asset em [[Assets e licenças - Capítulo 1]] no dia em que entra no jogo |
| Usar algo do jogo original | Nada da Moonite Games ou da EL COMPANY: nem arte, nem som, nem modelo, nem logo |
| Voz de pessoa real | Só vozes de biblioteca. Nunca clonar a voz de ninguém |
| Escopo crescer | Ideias novas vão para [[Ideias para o fan game]], não para o Capítulo 1 |
| Desempenho ruim | Testar em PC fraco a cada marco, não só no fim |

Relacionado: [[Capítulo 1 - Kaze]], [[Decisões]], [[Visão do El Hero Storys]]
