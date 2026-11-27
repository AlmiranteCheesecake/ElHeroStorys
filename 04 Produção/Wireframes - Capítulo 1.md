---
tags: [producao, wireframes, capitulo-1]
atualizado: 2026-11-27
status: rascunho
---
# Wireframes: Capítulo 1 (Kaze)

Rascunho de cada tela, na ordem em que o jogador vê. É o primeiro passo da [[Plano de produção - Capítulo 1|fase 0]]: aprovar o layout antes de fazer arte ou código.

**Como usar:** redesenhe cada tela no **Excalidraw** (plugin do Obsidian) em `04 Produção/wireframes/`, um arquivo por tela, com o mesmo nome da seção. Os desenhos abaixo são a referência. Formato de tela: **16:9** (1280 x 720 como base, escalando para qualquer tamanho).

Legenda: `[ Botão ]` · `(ícone)` · `~~~` arte de fundo · `▓▓▓░░` barra · `…` texto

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
- Precisa sumir em poucos segundos. Carregar primeiro só o que a tela de título usa; o resto carrega enquanto o jogador está no menu.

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
- Fundo com movimento leve (parallax ou vento) e música de menu.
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
│   Legendas            [ Ligadas  ▾ ]                     │
│   Tela cheia          [ Desligada ▾ ]                    │
│   Tremor de tela      [ Ligado   ▾ ]                     │
│                                                          │
│   Controles: A/D andar · ESPAÇO pular/jetpack ·          │
│   mouse mirar · clique atirar · Q escudo · Esc pausa     │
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
│   Feito com ....................... Phaser, Claude Code  │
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
- O quadro 4 pode virar a primeira cena jogável: a câmera "sai" do quadrinho e o Kaze já está no telhado.

## 6. Tutorial (no telhado)
```
┌──────────────────────────────────────────────────────────┐
│ (♥♥♥♥♥)  Vida ▓▓▓▓▓▓▓▓▓▓            Munição  24 / ∞      │
│                                                          │
│        ┌──────────────────────────────┐                  │
│        │  A / D para andar            │  ← dica do       │
│        └──────────────────────────────┘    tutorial      │
│                                                          │
│    KAZE ──►                (alvo)   (alvo)       ⊕ mira  │
│ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  telhado  ▀▀▀▀▀▀▀  ▀▀▀▀▀▀▀▀▀▀▀▀  │
│ ~~~~~~~~~~ cidade ao fundo (parallax) ~~~~~~~~~~~~~~~~~~ │
└──────────────────────────────────────────────────────────┘
```
- Ordem: andar → pular → mirar com o mouse → atirar em alvos (garrafas, placas).
- Cada dica some quando o jogador faz a ação. Nada de texto longo.
- Duração alvo: 1 a 2 minutos.

## 7. O muro (jetpack)
```
┌──────────────────────────────────────────────────────────┐
│ (♥) ▓▓▓▓▓▓▓▓▓▓   Jetpack ▓▓▓▓▓▓░░░░          Munição 24  │
│                                  ┃                       │
│        ┌─────────────────────┐   ┃█████  muro alto       │
│        │ Segure ESPAÇO no ar │   ┃█████                  │
│        │ para usar o jetpack │   ┃█████                  │
│        └─────────────────────┘   ┃█████                  │
│     KAZE  ⇧ fumaça               ┃█████                  │
│ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ │
└──────────────────────────────────────────────────────────┘
```
- A barra de combustível do jetpack aparece pela primeira vez aqui e recarrega no chão.
- O muro só dá para passar com o jetpack. Do outro lado, a primeira briga.

## 8. Tiroteio longo (com escudo de balas no meio)
```
┌──────────────────────────────────────────────────────────┐
│ (♥) ▓▓▓▓▓▓░░░░   Jetpack ▓▓▓▓▓▓▓▓▓▓   Escudo (Q) ◔ 6s    │
│                                                          │
│                       ┌───────────────────────────────┐  │
│                       │ Q: escudo de balas (bloqueia  │  │
│                       │ tiros por 3 segundos)         │  │
│                       └───────────────────────────────┘  │
│   KAZE ╞═ )))              ← ← ←  ☻ capanga  ☻ capanga   │
│  ▀▀▀▀▀▀▀▀▀  [caixa]   ▀▀▀▀▀▀▀▀▀  (barril em chamas) ▀▀▀  │
│                                                          │
│                     Checkpoint ✓                         │
└──────────────────────────────────────────────────────────┘
```
- Duração alvo: 3 a 4 minutos, em 3 ondas, cada uma um pouco mais difícil.
- O escudo é ensinado no meio, numa onda que atira muito: o jogador sente que precisa dele.
- Ícone do escudo mostra o tempo de recarga.
- Checkpoints antes de cada onda e antes do chefe.

## 9. A escolha no beco
```
┌──────────────────────────────────────────────────────────┐
│ ~~~ beco escuro, gângsters correndo para a direita ~~~~~ │
│ ~~~ à esquerda, um senhor encurralado por um capanga ~~~ │
│                                                          │
│           (o jogo desacelera, câmera aproxima)           │
│                                                          │
│   ┌────────────────────────┐  ┌────────────────────────┐ │
│   │ Ajudar o senhor        │  │ Seguir os gângsters    │ │
│   │ (←)                    │  │ (→)                    │ │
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
│ (♥) ▓▓▓▓▓▓▓▓░░   Jetpack ▓▓▓▓▓▓▓▓   Escudo (Q) pronto    │
│                                                          │
│        BRUTAMONTES DA GANGUE                             │
│        ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░  fase 1/2       │
│                                                          │
│   KAZE ╞═                                ██████          │
│                         ⚠ (aviso de ataque) ██ ☠ ██      │
│   (senhor escondido)                     ██████          │
│ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ │
└──────────────────────────────────────────────────────────┘
```
- Nome e barra de vida grandes no topo. O nome é provisório (ver questões em aberto).
- 2 a 3 ataques, cada um com aviso visual antes (brilho, ícone, som). Um deles pede o escudo, outro pede o jetpack.
- Na metade da vida, segunda fase: mais rápido e um ataque novo.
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
- [ ] Aviso de fan game presente no título e nos créditos

Relacionado: [[Plano de produção - Capítulo 1]], [[Capítulo 1 - Kaze]], [[Assets e licenças - Capítulo 1]]
