---
tags: [projeto, roteiro, capitulo-1]
atualizado: 2026-11-27
status: rascunho
---
# Capítulo 1: Um novo herói... (Kaze)

Primeira versão do El Hero Storys: a origem do **Kaze**, personagem do [[Super Hero Royale]] descrito como "Vento cortante". A lore oficial dele não foi encontrada, então esta história é invenção nossa. `[ESTIMATIVA]`

## Tela inicial
- Título **"El Hero: Storys"**, com arte no mesmo clima do jogo original (feita por nós, ver [[#Riscos]]).
- Aviso visível: fan game, apenas para diversão, sem fins lucrativos e sem vínculo oficial.
- Três botões:
  - **Jogar**: abre a seleção de capítulo (por enquanto só o Capítulo 1).
  - **Configurações**: o básico, como volume, som e sensibilidade.
  - **Créditos**: nossos nomes, El Gato e a equipe do El Hero, além dos créditos de música, sons e voz.

## Abertura em quadrinhos (dublada com voz de IA)
| # | Fala | Quadro |
|---|---|---|
| 1 | "Eu só tinha 12 anos, quando eles..." | Kaze criança |
| 2 | "Aqueles malditos gângsters destruíram minha vila." | Aldeia em chamas |
| 3 | "Desde então, eu treinei, treinei e treinei." | Kaze treinando tiro |
| 4 | "E agora, eu sei bem onde vocês estão." | Kaze em cima de um prédio, olhando o território da gangue: barris em chamas, valentões |

## Sequência de jogo
1. **Tutorial:** atirar, mirar e pular.
2. **O muro:** um muro grande ensina o **jetpack**, marca do jogo original.
3. **Tiroteio longo:** combate no estilo do battle royale original.
4. **Escudo de balas:** ensinado no meio da fase, outra marca do jogo.
5. **A escolha no beco:**
   - seguir os gângsters que fogem, os assassinos da vila dele; ou
   - ajudar alguém que está sendo atormentado ali perto.
   Kaze escolhe ajudar: "porque não quero que ninguém sofra o que eu sofri".
6. **Boss fight.**
7. **Final em quadrinhos:**

| # | Fala | Quadro |
|---|---|---|
| 1 | "Vem aqui, senhor, já acabou, tá tudo bem." | Kaze ajudando o civil |
| 2 | "Você... você é um deles...?" | O senhor |
| 3 | "Eles quem?" | Kaze confuso |
| 4 | "Você é um dos El Heros?" | Kaze surpreso (gancho para o próximo capítulo) |

**Ritmo sugerido:** fase curta e bem polida, como um "vertical slice": abertura rápida, tiroteio, uma virada no meio e um gancho no fim. Um capítulo fechado e polido vale mais que uma história grande e incompleta.

## O que precisamos (levantamento, nada feito ainda)
Lista completa, com ferramenta e licença de cada item, em [[Assets e licenças - Capítulo 1]]. Plano e ordem de produção em [[Plano de produção - Capítulo 1]].

| Item | Sugestão | Observação |
|---|---|---|
| Motor | **Phaser 3** (2D) | Roda direto no navegador e carrega rápido. Alternativa: **Unity WebGL**, o mesmo motor do Super Hero, mas com build pesado e carregamento lento. |
| Arte do Kaze e cenários | Sprites próprios. Pacotes gratuitos como o [Kenney.nl](https://kenney.nl) (CC0), adaptados, ou desenho do zero | Não usar arte do jogo original. |
| Quadrinhos | Painéis em HTML/CSS ou imagens geradas por IA | Manter o mesmo estilo em todos os quadros. |
| Voz | Texto para voz, como o ElevenLabs | Usar voz de biblioteca. Nunca clonar a voz do El Gato ou de outra pessoa real. |
| Música e efeitos | Freesound, Pixabay e outras bibliotecas com licença livre | Registrar cada crédito na tela de Créditos. |
| Hospedagem | Vercel ou itch.io (grátis, com página pronta) | Repositório: [AlmiranteCheesecake/ElHeroStorys](https://github.com/AlmiranteCheesecake/ElHeroStorys). |

## Riscos
- **Assets do jogo original:** a arte é da Moonite Games / EL COMPANY. Usá-la num fan game é o maior risco jurídico do projeto, mesmo sem fins lucrativos.
- **Voz:** não clonar vozes reais.
- **Nomes:** usar Kaze e os outros personagens só como homenagem, com o aviso de fan game. Ver [[Ideias para o fan game]].

## Em aberto
- [ ] **2D ou 3D?** 2D (estilo quadrinho, mais rápido de fazer, combina com Phaser) ou 3D (mais parecido com o jogo original, puxa para Unity WebGL). Recomendação: 2D com Phaser 3, com prós, contras e como o plano muda em cada caso em [[Plano de produção - Capítulo 1#2. Decisão 2D ou 3D]]. Quando decidir, registre em [[Decisões]].

## Outros roteiros que foram considerados
O segurança no primeiro dia de trabalho; a vingança que virou missão; o último round de um veterano; o hacker que virou herói; o último de uma linhagem; a corrida contra o tempo num desastre; o traidor arrependido; um dia comum no morro. O escolhido foi a origem do Kaze acima.
