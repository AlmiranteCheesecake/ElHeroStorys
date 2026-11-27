---
tags: [producao, plano, capitulo-1, 3d]
atualizado: 2026-11-27
status: aprovado (3D)
---
# Plano de produção: Capítulo 1 (Kaze)

O que fazer, com quais ferramentas, em que ordem e onde fica cada coisa, para entregar o [[Capítulo 1 - Kaze]] como uma **demo 3D curta e polida**, com cara de jogo de tiro em terceira pessoa como o original (meta: 10 a 15 minutos de jogo, do título ao gancho final).

Notas deste plano:
- [[Wireframes - Capítulo 1]]: o rascunho de cada tela, na ordem do jogo.
- [[Assets e licenças - Capítulo 1]]: tudo que precisa ser feito (quadrinhos, voz, modelos, animações, cenário, sons, música, UI), com ferramenta e licença.
- [[Prompts para o Claude Code - Capítulo 1]]: os prompts prontos para colar no Claude Code CLI, na ordem.

> [!info] Regra de trabalho
> O código do jogo é feito pelo Rubens no **Claude Code CLI** do PC dele, com os prompts da nota de prompts. Este vault guarda o plano, as decisões e os créditos.

---

## 1. Decisão: 3D em terceira pessoa
Decidido em 27/11/2026 (ver [[Decisões]]): o jogo é **3D**, porque o objetivo é ficar parecido com o jogo original, mesmo sendo curto. O público-alvo joga em PC bom, então o peso do 3D não é problema.

- **Câmera:** terceira pessoa por cima do ombro, como num battle royale. Mira pelo centro da tela, botão direito aproxima.
- **Estilo:** 3D estilizado e colorido, com cara de battle royale de celular: personagens com proporção de herói, cores fortes, cidade à noite iluminada por fogo e neon.
- **Plataforma:** navegador, no PC, com teclado e mouse.

### Motor: Three.js (recomendado) ou Unity
| | **Three.js** (recomendado) | **Unity (WebGL)** |
|---|---|---|
| Trabalho com o Claude Code | Tudo é código: o Claude Code cria, testa e ajusta sozinho | O Claude Code escreve os scripts C#, mas montar cenas, prefabs e animações é trabalho manual no editor |
| Link para jogar | Abre em segundos | Carregamento mais longo (dezenas de MB) |
| Pronto de fábrica | Pouco: controle do personagem, câmera e IA são feitos no código (com ajuda de bibliotecas) | Muito: controlador de personagem, Animator, câmera (Cinemachine), navegação de inimigos (NavMesh) |
| Mesmo motor do jogo original | Não | Sim |
| Prazo estimado | ~6 a 7 semanas | ~6 a 7 semanas se você já souber Unity; mais, se não |

**Por que Three.js:** como o código todo sai do Claude Code CLI, um motor 100% código rende mais. Unity vale a pena se você já tiver prática no editor. Se mudar, registre em [[Decisões]] e use a [[Prompts para o Claude Code - Capítulo 1#Variante Unity|variante Unity]] do P0.

### O que fica parecido com o original
- Terceira pessoa, mira por cima do ombro, tiro com recuo e cadência de fuzil.
- **Jetpack** com fumaça e voo curto, a marca do jogo.
- **Escudo de balas** como habilidade com recarga.
- Cidade com telhados, becos, barris em chamas e carros parados.
- HUD de battle royale: vida, munição, habilidades com ícone e recarga.

> [!danger] Parecido não é igual
> Nada de arte, modelo, som, logo ou interface copiados do El Hero, do Super Hero Royale, da Moonite Games ou da EL COMPANY. A inspiração é na mecânica e no clima.

---

## 2. Princípios
1. **Curto e polido vale mais que grande e incompleto.** Cada etapa do roteiro precisa funcionar do começo ao fim antes de ganhar arte final.
2. **Fluxo completo cedo.** Na metade do cronograma o jogo inteiro já dá para jogar com cápsulas e caixas no lugar da arte (o "greybox").
3. **Testar o caminho da arte 3D logo na primeira semana.** Levar o Kaze de uma imagem até um modelo animado dentro do jogo é o maior risco do projeto: precisa ser provado antes de tudo.
4. **Nada do jogo original.** Cada asset entra na tabela de licenças no dia em que for usado.
5. **Corte antes de atrasar.** Se o prazo apertar, siga a [[#7. Plano de corte (se o tempo apertar)|lista de cortes]], nunca pule o polimento.

---

## 3. Fases e marcos

Calendário sugerido a partir de 30/11/2026, em dias de trabalho (cerca de 6 a 7 semanas). Ajuste ao seu ritmo; o que importa é a ordem.

| Fase | O que sai dela | Dias | Datas sugeridas |
|---|---|---|---|
| **0. Pré-produção** | Wireframes de todas as telas, guia de estilo, folha de personagem do Kaze, questões em aberto decididas | 3 | 30/11 a 02/12 |
| **0b. Teste do caminho da arte** | Kaze provisório saído do Tripo, com rig e 3 animações do Mixamo, andando dentro do jogo | 2 | 03/12 a 04/12 |
| **1. Base do projeto** | Projeto Three.js criado, telas ligadas na ordem do jogo, build funcionando | 2 | 07/12 a 08/12 |
| **2. Greybox jogável** | Fase inteira jogável com cápsulas e caixas: tutorial, muro com jetpack, tiroteio, escudo, beco, chefe | 8 | 09/12 a 18/12 |
| **3. Fluxo completo** | Título, configurações, créditos, quadrinhos de abertura e final, pausa, morte e checkpoint | 3 | 21/12 a 23/12 |
| **4. Arte e áudio** | Kaze, capangas, chefe, senhor, cidade, quadrinhos finais, UI, vozes, música e efeitos no jogo | 8 | 28/12 a 08/01 |
| **5. Polimento** | Game feel, luz e pós-processamento, balanceamento, legendas, bugs | 5 | 11/01 a 15/01 |
| **6. Lançamento** | Teste com 3 a 5 pessoas, ajustes finais, créditos conferidos, link público, GIF e vídeo curto | 2 | 18/01 a 19/01 |

**Trabalho em paralelo:** a produção dos modelos e dos quadrinhos (fase 4) começa já na fase 2. Enquanto o Claude Code faz o greybox, você gera e ajusta os modelos no Tripo, no Blender e no Mixamo.

### Marcos
- **M0, Pré-produção fechada:** wireframes aprovados, folha de personagem do Kaze aprovada.
- **M0b, Caminho da arte provado:** um Kaze animado, mesmo feio, correndo no jogo. Se não der, troque a fonte dos modelos (base do Quaternius ou do Mixamo) antes de seguir.
- **M1, "Dá para jogar":** do tutorial ao chefe, com cápsulas, sem travar. Se não estiver divertido assim, não vai ficar com arte: ajuste aqui.
- **M2, "Do título ao fim":** um jogador novo sai do título e chega ao "Você é um dos El Heros?" sem ajuda.
- **M3, "Cara de jogo":** nenhuma cápsula provisória na tela; toda fala com voz e legenda; toda tela com música.
- **M4, "Pronto para mostrar":** sem bugs que travem, 60 FPS num PC gamer comum, créditos e licenças conferidos.
- **M5, Lançado:** link público, página com descrição, aviso de fan game e GIF.

### Checklist por fase
**Fase 0, pré-produção**
- [x] Decidir 2D ou 3D (3D, 27/11/2026)
- [ ] Desenhar os wireframes no Excalidraw a partir de [[Wireframes - Capítulo 1]]
- [ ] Fechar o guia de estilo, ver [[Assets e licenças - Capítulo 1#Guia de estilo]]
- [ ] Gerar a folha de personagem do Kaze (frente, lado, costas, pose em T) e aprovar
- [ ] Decidir as questões em aberto da seção 6

**Fase 0b, caminho da arte** → seção [[Assets e licenças - Capítulo 1#Caminho da arte 3D (passo a passo)|caminho da arte]] + prompt P0b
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
| Código do jogo | **Claude Code CLI** + Three.js + TypeScript + Vite | Grátis (fora o plano do Claude) | `jogo/` |
| Física e colisão | Rapier (`@dimforge/rapier3d-compat`) | Grátis | Dentro do código |
| Efeitos de tela (bloom, contorno, cor) | `postprocessing` (pmndrs) | Grátis | Dentro do código |
| Arte conceitual e folhas de personagem | Gerador de imagem por IA + **Krita** para corrigir | Krita grátis | `04 Produção/arte/conceito/` |
| Imagem para modelo 3D | **Tripo** | Grátis ou pago (ver licença) | `04 Produção/arte/modelos-fonte/` |
| Limpeza, pintura, junção de animações, montagem da fase | **Blender** | Grátis | Fontes `.blend` em `04 Produção/arte/`; exportados `.glb` em `jogo/public/assets/modelos/` |
| Rig e animações | **Mixamo** (Adobe) | Grátis | `04 Produção/arte/animacoes/` |
| Personagens e cenário base | **Kenney**, **Quaternius**, Poly Haven | Grátis (CC0) | `jogo/public/assets/modelos/` e `texturas/` |
| Compressão dos modelos | `gltf-transform` (linha de comando) | Grátis | Usado no build |
| Quadrinhos | Imagem por IA, ou poses renderizadas no Blender com pintura por cima no Krita | Grátis | Finais em `jogo/public/assets/quadrinhos/` |
| Voz | **ElevenLabs** (voz de biblioteca) ou Piper | Grátis com crédito | `jogo/public/assets/audio/voz/` |
| Música | Pixabay Music, ou gerador de música por IA com licença conferida | Grátis | `jogo/public/assets/audio/musica/` |
| Efeitos sonoros | Kenney Audio, Freesound, jsfxr | Grátis | `jogo/public/assets/audio/sfx/` |
| Edição de áudio | **Audacity** | Grátis | `04 Produção/audio/` |
| Gravar GIF e vídeo | OBS Studio + ScreenToGif | Grátis | `04 Produção/divulgacao/` |
| Publicar | **itch.io** (página pronta para HTML5) ou GitHub Pages | Grátis | Link anotado em [[Memórias do projeto]] |

---

## 5. Onde fica cada coisa
O repositório é o próprio vault. O código fica em `jogo/`, que o Obsidian ignora.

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
│  ├─ arte/
│  │  ├─ conceito/                folhas de personagem, referências
│  │  ├─ modelos-fonte/           saídas do Tripo, .blend de cada personagem
│  │  ├─ animacoes/               FBX baixados do Mixamo
│  │  └─ fase1.blend              cenário montado no Blender
│  ├─ audio/                      gravações e projetos do Audacity
│  └─ divulgacao/                 GIF, vídeo, capa da página
└─ jogo/                          código (feito pelo Claude Code CLI)
   ├─ src/                        cenas, personagens, sistemas, dados
   └─ public/assets/
      ├─ modelos/  texturas/  quadrinhos/  ui/  fontes/
      └─ audio/ voz/  musica/  sfx/
```

**Arquivos grandes:** `.blend`, `.fbx` e saídas do Tripo podem passar de dezenas de MB. Use o **Git LFS** para `04 Produção/arte/` (`git lfs track "04 Produção/arte/**"`) ou deixe essa pasta fora do git e guarde num drive.

### Roteiro de teste (fase 6)
1. Chame 3 a 5 pessoas que nunca viram o jogo. Mande só o link, sem explicar nada.
2. Assista (gravação ou chamada) e anote onde travam, se perdem ou se irritam.
3. Pergunte só três coisas: o que foi mais legal, onde ficou confuso, e se jogariam o Capítulo 2.
4. Corrija o que mais de uma pessoa sentiu. O resto vai para [[Ideias para o fan game]].

---

## 6. Questões em aberto (decidir na fase 0)
- [x] **2D ou 3D:** 3D (27/11/2026).
- [ ] **Motor:** Three.js (recomendado) ou Unity (seção 1).
- [ ] **A escolha no beco é do jogador ou é roteiro?** Sugestão: mostrar as duas opções; se o jogador escolher seguir a gangue, o Kaze para, olha para trás, diz a fala e volta para ajudar.
- [ ] **Quem é o chefe?** Sugestão: o capanga que atormenta o senhor no beco, enorme, com 3 ataques e uma segunda fase na metade da vida.
- [ ] **Quadrinhos:** imagens por IA ou poses dos modelos 3D renderizadas no Blender com pintura por cima? A segunda deixa o Kaze idêntico ao do jogo.
- [ ] **Nome final e logo** (ver [[Visão do El Hero Storys#Ainda em aberto]]).
- [ ] **Onde publicar:** itch.io ou GitHub Pages.

---

## 7. Plano de corte (se o tempo apertar)
Corte de cima para baixo, só o necessário:
1. Configurações viram só volume, sensibilidade e tela cheia.
2. Capanga corpo a corpo sai; fica só o atirador.
3. O senhor usa um modelo base (Quaternius ou Mixamo) em vez de um modelo próprio.
4. Chefe com uma fase só.
5. Quadrinhos com movimento simples (zoom lento).
6. Uma música de combate serve também para o chefe.

**Nunca cortar:** o modelo próprio do Kaze, jetpack e escudo, voz e legenda nos quadrinhos, game feel do tiro, o gancho final, o aviso de fan game e os créditos.

---

## 8. Riscos
| Risco | Como evitar |
|---|---|
| Modelo do Kaze não sair bom do Tripo (malha suja, mãos ruins, textura borrada) | Testar na fase 0b. Plano B: modelo base do Quaternius ou Mixamo com roupa e cores do Kaze |
| Animações do Mixamo não combinarem com o modelo | Gerar o modelo em pose em T, braços abertos; testar o rig antes de baixar todas as animações |
| Arte inconsistente entre quadrinhos e jogo | Mesma folha de personagem como referência em tudo; ou quadrinhos feitos a partir dos próprios modelos |
| Câmera e mira em terceira pessoa ficarem ruins | Ajustar cedo, no greybox, com números em `config.ts` |
| Asset com licença errada | Registrar cada asset em [[Assets e licenças - Capítulo 1]] no dia em que entra no jogo |
| Usar algo do jogo original | Nada da Moonite Games ou da EL COMPANY |
| Voz de pessoa real | Só vozes de biblioteca. Nunca clonar a voz de ninguém |
| Escopo crescer | Ideias novas vão para [[Ideias para o fan game]], não para o Capítulo 1 |

Relacionado: [[Capítulo 1 - Kaze]], [[Decisões]], [[Visão do El Hero Storys]]
