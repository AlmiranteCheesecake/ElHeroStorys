---
tags: [producao, wireframes, capitulo-1]
atualizado: 2026-11-27
status: rascunho
---
# Wireframes: Capítulo 1 (Kaze)

Rascunho de cada tela, na ordem em que o jogador vê. É o primeiro passo da [[Plano de produção - Capítulo 1|fase 0]]: aprovar o layout antes de fazer arte ou código.

**Como usar:** redesenhe cada tela no **Excalidraw** (plugin do Obsidian) em `04 Produção/wireframes/`, um arquivo por tela, com o mesmo nome da seção. Os desenhos abaixo são a referência. Formato de tela: **16:9** (1280 x 720 como base, escalando para qualquer tamanho).

Legenda: `[ Botão ]` · `(ícone)` · `~~~` arte de fundo · `▓▓▓░░` barra · `…` texto · `+` mira no centro da tela

**Câmera do jogo:** 3D em terceira pessoa, por cima do ombro direito do Kaze. Nas telas de fase, o Kaze aparece à esquerda do centro e a mira fica no centro.

**Layout do HUD (igual em todas as fases)**
- Canto superior esquerdo: objetivo atual (ex.: "Passe pelo muro").
- Canto inferior esquerdo: vida.
- Canto inferior direito: arma e munição; acima, os ícones de habilidade (jetpack com combustível, escudo com recarga).
- Centro: mira, que abre ao atirar e fecha ao mirar.
- Topo central: barra do chefe (só na luta).

## Fluxo das telas
```
Carregando → Título ─┬─ Jogar → Seleção de capítulo → Quadrinhos de abertura
                     ├─ Configurações (volta ao Título)
                     └─ Créditos (volta ao Título)

Quadrinhos de abertura → Tutorial → O muro (jetpack) → Tiroteio longo
  (escudo de balas no meio) → Escolha no beco → Chefe → Quadrinhos finais
  → "Continua no Capítulo 2" → Créditos → Título

Em qualquer fase: Esc → Pausa (Continuar, Configurações, Sair para o título)
Ao morrer: Tela de derrota → volta ao último checkpoint
```

---

## 0. Carregando
```
┌──────────────────────────────────────────────────────────┐
│                                                          │
│                                                          │
│                     (logo pequeno)                       │
│                                                          │
│               ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░  62%                  │
│                                                          │
│          dica: "Segure ESPAÇO no ar para o jetpack"      │
│                                                          │
└──────────────────────────────────────────────────────────┘
```
- Mostrar o progresso real dos modelos e texturas. Carregar primeiro só o que a tela de título usa; o resto carrega enquanto o jogador está no menu.

## 1. Título
```
┌──────────────────────────────────────────────────────────┐
│ ~~~~~~~~ cidade à noite, telhados, vento nas roupas ~~~~ │
│ ~~~~~~~~~~~~~~~~~ silhueta do Kaze ~~~~~~~~~~~~~~~~~~~~~ │
│                                                          │
│                 EL HERO: STORYS                          │
│              Capítulo 1 · Um novo herói...               │
│                                                          │
│                     [  Jogar  ]                          │
│                  [ Configurações ]                       │
│                    [ Créditos ]                          │
│                                                          │
│ Fan game sem fins lucrativos, feito por fã, sem vínculo  │
│ oficial com o El Gato, a EL COMPANY ou a Moonite Games.  │
└──────────────────────────────────────────────────────────┘
```
- Fundo em 3D: o Kaze parado num telhado, câmera girando devagar, vento no lenço, cidade à noite. Música de menu.
- Botões funcionam com mouse e teclado (setas + Enter).
- O aviso de fan game fica sempre visível, em letra pequena mas legível.

## 2. Seleção de capítulo
```
┌──────────────────────────────────────────────────────────┐
│  (←) Voltar                                              │
│                                                          │
│   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐ │
│   │ ~ arte Kaze ~│   │   (cadeado)  │   │   (cadeado)  │ │
│   │              │   │              │   │              │ │
│   │ Capítulo 1   │   │ Capítulo 2   │   │ Capítulo 3   │ │
│   │ Um novo      │   │ Em breve     │   │ Em breve     │ │
│   │ herói...     │   │              │   │              │ │
│   └──────────────┘   └──────────────┘   └──────────────┘ │
│        [ Começar ]                                       │
└──────────────────────────────────────────────────────────┘
```
- Os cadeados mostram que a história continua, sem prometer data.
- Opcional: pular esta tela e ir direto do "Jogar" para os quadrinhos, se ela parecer vazia.

## 3. Configurações
```
┌──────────────────────────────────────────────────────────┐
│  (←) Voltar                 CONFIGURAÇÕES                │
│                                                          │
│   Volume geral        ▓▓▓▓▓▓▓▓░░  80                     │
│   Música              ▓▓▓▓▓▓░░░░  60                     │
│   Efeitos             ▓▓▓▓▓▓▓▓░░  80                     │
│   Vozes               ▓▓▓▓▓▓▓▓▓▓ 100                     │
│   Sensibilidade mira  ▓▓▓▓▓░░░░░  50                     │
│   Inverter eixo Y     [ Não      ▾ ]                     │
│   Campo de visão      ▓▓▓▓▓▓░░░░  75°                    │
│   Qualidade gráfica   [ Alta     ▾ ]                     │
│   Legendas            [ Ligadas  ▾ ]                     │
│   Tela cheia          [ Desligada ▾ ]                    │
│   Tremor de tela      [ Ligado   ▾ ]                     │
│                                                          │
│   Controles: WASD andar · Shift correr · mouse câmera ·  │
│   ESPAÇO pular (segurar no ar: jetpack) · clique atirar ·│
│   botão direito mirar · R recarregar · Q escudo · Esc    │
└──────────────────────────────────────────────────────────┘
```
- Tudo salvo no navegador e lembrado na próxima vez.
- "Tremor de tela" desligável ajuda quem passa mal com movimento.

## 4. Créditos
```
┌──────────────────────────────────────────────────────────┐
│  (←) Voltar                    CRÉDITOS                  │
│                                                          │
│   Criado por ........................ Rubens             │
│   Inspirado em ........ El Hero e Super Hero Royale,     │
│                         do El Gato e equipe              │
│   Arte ............................ (lista)              │
│   Vozes ........................... (serviço + vozes)    │
│   Música .......................... (faixa · autor · lic)│
│   Efeitos sonoros ................. (fonte · licença)    │
│   Fontes .......................... (nome · OFL)         │
│   Feito com ...................... Three.js, Claude Code │
│                                                          │
│   Fan game sem fins lucrativos, sem vínculo oficial.     │
└──────────────────────────────────────────────────────────┘
```
- A lista sai direto de [[Assets e licenças - Capítulo 1]]. Rolagem automática lenta, com Esc para voltar.

## 5. Quadrinhos de abertura (4 quadros)
```
┌──────────────────────────────────────────────────────────┐
│ ┌──────────────────────────┐ ┌─────────────────────────┐ │
│ │ ~ Kaze criança ~         │ │ ~ vila em chamas ~      │ │
│ │                          │ │                         │ │
│ │ ┌──────────────────────┐ │ │                         │ │
│ │ │"Eu só tinha 12 anos, │ │ │      (aparece depois)   │ │
│ │ │ quando eles..."      │ │ │                         │ │
│ │ └──────────────────────┘ │ │                         │ │
│ └──────────────────────────┘ └─────────────────────────┘ │
│                                                          │
│  legenda: Eu só tinha 12 anos, quando eles...            │
│                                   [Clique: avançar] [Pular]│
└──────────────────────────────────────────────────────────┘
```
- Um quadro por vez, cada um entrando com animação curta (deslizar, zoom lento).
- A voz toca junto com o balão. Clique avança; "Pular" vai direto para o jogo.
- Duração alvo: 40 a 60 segundos para os 4 quadros.
- Quadros: 1 Kaze criança · 2 vila em chamas · 3 Kaze treinando tiro · 4 Kaze no topo do prédio, olhando o território da gangue (barris em chamas, valentões).
- O quadro 4 pode virar a primeira cena jogável: a câmera 3D "sai" do quadrinho e encaixa atrás do Kaze no telhado.

## 6. Tutorial (no telhado)
```
┌──────────────────────────────────────────────────────────┐
│ Objetivo: aprenda a se mover                             │
│                                                          │
│        ┌──────────────────────────────┐                  │
│        │  WASD para andar             │  ← dica do       │
│        │  mouse para olhar em volta   │    tutorial      │
│        └──────────────────────────────┘                  │
│                                +                (alvo)   │
│        ▄█▄  ← Kaze de costas,                (alvo)      │
│        ███     ombro direito              ~ caixa d'água │
│ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ telhado ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ │
│ Vida ▓▓▓▓▓▓▓▓▓▓                         (fuzil) 30 / 90  │
└──────────────────────────────────────────────────────────┘
```
- Ordem: andar e olhar → correr → pular → mirar com o botão direito → atirar em 3 alvos (garrafas, placas) → recarregar.
- Cada dica some quando o jogador faz a ação. Nada de texto longo.
- A câmera começa saindo do último quadro do quadrinho e encaixa atrás do Kaze.
- Duração alvo: 1 a 2 minutos.

## 7. O muro (jetpack)
```
┌──────────────────────────────────────────────────────────┐
│ Objetivo: passe pelo muro                                │
│                             ┌────────────────────────────┤
│                             │████████  muro alto  ███████│
│     ┌─────────────────────┐ │████████████████████████████│
│     │ Segure ESPAÇO no ar │ │████████████████████████████│
│     │ para usar o jetpack │ │████████████████████████████│
│     └─────────────────────┘ │████████████████████████████│
│        ▄█▄  ⇧⇧ fumaça       │████████████████████████████│
│ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ │
│ Vida ▓▓▓▓▓▓▓▓▓▓      (jetpack ▓▓▓▓░░)  (fuzil) 30 / 90   │
└──────────────────────────────────────────────────────────┘
```
- O ícone do jetpack, com o combustível, aparece pela primeira vez aqui e recarrega no chão.
- A câmera se afasta um pouco durante o voo para o jogador ver o topo do muro.
- O muro só dá para passar com o jetpack. Do outro lado, a primeira briga.

## 8. Tiroteio longo (com escudo de balas no meio)
```
┌──────────────────────────────────────────────────────────┐
│ Objetivo: limpe a rua (onda 2/3)                         │
│                     ┌───────────────────────────────┐    │
│                     │ Q: escudo de balas (bloqueia  │    │
│                     │ tiros de frente por 3 s)      │    │
│                     └───────────────────────────────┘    │
│                                +      ☻ capanga          │
│      ▄█▄ ╔══╗ escudo                       ☻ capanga     │
│      ███ ╚══╝          [carro parado]   (barril em chamas)│
│ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ │
│ Vida ▓▓▓▓▓▓░░░░  (jetpack ▓▓▓▓▓▓) (escudo ◔ 6s) 18 / 60  │
│                     Checkpoint ✓                         │
└──────────────────────────────────────────────────────────┘
```
- Duração alvo: 3 a 4 minutos, em 3 ondas, cada uma um pouco mais difícil. Rua com carros parados e caixas como cobertura.
- Indicador de dano na borda da tela mostra de onde vêm os tiros.
- Marcador de acerto (um "x" na mira) e som de acerto a cada tiro que pega.
- O escudo é ensinado no começo da onda 2, que tem muitos atiradores: o jogador sente que precisa dele.
- Checkpoints antes de cada onda e antes do chefe.

## 9. A escolha no beco
```
┌──────────────────────────────────────────────────────────┐
│ ~~~ beco escuro; ao fundo, gângsters fugindo ~~~~~~~~~~~ │
│ ~~~ à esquerda, um senhor encurralado por um capanga ~~~ │
│                                                          │
│     (câmera de cinema: o jogo desacelera e mostra os     │
│      dois lados, letterbox preto em cima e embaixo)      │
│                                                          │
│   ┌────────────────────────┐  ┌────────────────────────┐ │
│   │ (←) Ajudar o senhor    │  │ Seguir os gângsters (→)│ │
│   └────────────────────────┘  └────────────────────────┘ │
│                                                          │
│  Kaze: "...porque não quero que ninguém sofra o que eu   │
│  sofri."                                                 │
└──────────────────────────────────────────────────────────┘
```
- Ver a questão em aberto em [[Plano de produção - Capítulo 1#6. Questões em aberto (decidir na fase 0)]]: se o jogador escolher seguir, o Kaze hesita, diz a fala e volta.
- Tempo limite opcional (5 segundos) para dar tensão.

## 10. Chefe
```
┌──────────────────────────────────────────────────────────┐
│               BRUTAMONTES DA GANGUE                      │
│      ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░  fase 1/2        │
│                                                          │
│                                        ██████            │
│                          +           ██ ☠ ████  ⚠ aviso  │
│      ▄█▄                              ██████  de ataque  │
│      ███                            (círculo vermelho    │
│  (senhor escondido atrás da caçamba)  no chão: pancada)  │
│ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ │
│ Vida ▓▓▓▓▓▓▓▓░░  (jetpack ▓▓▓▓▓▓) (escudo pronto) 24 / 60│
└──────────────────────────────────────────────────────────┘
```
- Arena: o fundo do beco, com caçambas e escadas de incêndio para usar o jetpack.
- Nome e barra de vida grandes no topo (o nome é provisório).
- 3 ataques, cada um com aviso antes (brilho, círculo no chão, som): rajada de tiros (pede o escudo), pancada no chão com onda de choque (pede o jetpack), investida (pede sair de lado).
- Na metade da vida, segunda fase: mais rápido e combinando ataques.
- Entrada do chefe com uma câmera curta de apresentação (2 a 3 segundos), pulável.
- Duração alvo: 2 a 3 minutos.

## 11. Quadrinhos finais (4 quadros) e gancho
```
┌──────────────────────────────────────────────────────────┐
│ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌─────────┐ │
│ │ Kaze ajuda │ │ o senhor   │ │ Kaze       │ │ Kaze    │ │
│ │ o civil    │ │ desconfiado│ │ confuso    │ │ surpreso│ │
│ │"Vem aqui,  │ │"Você...    │ │"Eles quem?"│ │         │ │
│ │ senhor..." │ │ você é um  │ │            │ │         │ │
│ │            │ │ deles...?" │ │            │ │         │ │
│ └────────────┘ └────────────┘ └────────────┘ └─────────┘ │
│                                                          │
│            "Você é um dos El Heros?"                     │
│                                                          │
│            CONTINUA NO CAPÍTULO 2                        │
└──────────────────────────────────────────────────────────┘
```
- A última fala aparece grande, sozinha, com pausa dramática antes do "Continua".
- Depois, os créditos rolam e o jogo volta ao título.

## 12. Pausa
```
┌──────────────────────────────────────────────────────────┐
│ ░░░░░░░░░░░ jogo escurecido e parado ao fundo ░░░░░░░░░░ │
│                                                          │
│                        PAUSA                             │
│                    [ Continuar ]                         │
│                  [ Configurações ]                       │
│                [ Sair para o título ]                    │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

## 13. Derrota
```
┌──────────────────────────────────────────────────────────┐
│ ░░░░░░░░░░░░░░ tela em tons de cinza ░░░░░░░░░░░░░░░░░░░ │
│                                                          │
│                  "Ainda não acabou."                     │
│                                                          │
│             [ Voltar ao checkpoint ]                     │
│             [ Sair para o título ]                       │
│                                                          │
└──────────────────────────────────────────────────────────┘
```
- Volta rápida ao checkpoint (menos de 2 segundos), sem rever quadrinhos.

---

## Checklist de aprovação
- [ ] Todas as telas redesenhadas no Excalidraw
- [ ] Textos revisados (português, curtos)
- [ ] Controles definidos e iguais em todas as telas
- [ ] HUD testado com o maior número de elementos ao mesmo tempo (tela do chefe)
- [ ] Câmera em terceira pessoa testada no greybox: o Kaze nunca tampa a mira
- [ ] Aviso de fan game presente no título e nos créditos

Relacionado: [[Plano de produção - Capítulo 1]], [[Capítulo 1 - Kaze]], [[Assets e licenças - Capítulo 1]]
