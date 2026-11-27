---
tags: [producao, assets, licencas, capitulo-1]
atualizado: 2026-11-27
status: levantamento
---
# Assets e licenças: Capítulo 1 (Kaze)

Tudo que o Capítulo 1 precisa, com a ferramenta sugerida e a licença. Esta nota também é o **registro de créditos**: quando um asset entra no jogo, preencha a tabela [[#Registro de assets usados]]. A tela de Créditos sai daqui.

> [!warning] Licenças mudam
> Os termos abaixo são o que se sabe em 27/11/2026. Antes de usar um serviço, confira a página de termos dele no dia e anote a data no registro.

> [!danger] Proibido
> Arte, modelos, sons, músicas, logos ou vozes do El Hero, do Super Hero Royale, da Moonite Games ou da EL COMPANY. Vozes clonadas de pessoas reais.

---

## Guia de estilo (fechar na fase 0)
- **Clima:** cidade à noite, telhados, becos com barris em chamas. Luz quente do fogo contra o azul da noite.
- **Kaze:** cor de destaque **verde-água / ciano** (o "vento cortante"), lenço ou faixa que balança com o vento, roupa escura.
- **Gangue:** vermelho e amarelo, para o jogador ler na hora quem é inimigo.
- **Traço:** HQ, com contorno preto grosso e sombra chapada. O mesmo traço nos quadrinhos e no jogo.
- **Fontes:** uma de HQ para balões e títulos (ex.: Bangers) e uma limpa para menus e HUD (ex.: Bebas Neue ou Inter). Todas do Google Fonts, licença OFL.
- **Primeiro asset de todos:** a folha de personagem do Kaze (frente, lado, costas, três expressões). Toda imagem depois disso usa essa folha como referência.

---

## 1. Quadrinhos
| Item | Quantidade | Ferramenta | Licença / cuidado |
|---|---|---|---|
| Folha de personagem do Kaze (criança e adulto) | 2 | Gerador de imagem por IA + correção no Krita | Ver a regra de imagens por IA abaixo |
| Quadros da abertura (Kaze criança, vila em chamas, treino, telhado) | 4 | Idem | Idem |
| Quadros do final (ajuda, senhor, Kaze confuso, Kaze surpreso) | 4 | Idem | Idem |
| Folha do senhor (civil) e do chefe | 2 | Idem | Idem |
| Arte da tela de título e do card do Capítulo 1 | 2 | Idem | Idem |
| Balões de fala e onomatopeias | ~10 | Krita ou feitos no próprio jogo com a fonte de HQ | Fonte OFL |

**Regra de imagens por IA:** use um serviço cujos termos deixem você usar as imagens geradas (a maioria dos planos pagos deixa; alguns grátis tornam as imagens públicas ou limitam o uso). Anote serviço, plano e data no registro. Não peça "no estilo de" artistas vivos nem do jogo original.

**Alternativa sem IA:** Krita (grátis, código aberto) e desenho próprio, ou um artista parceiro com crédito.

## 2. Voz (IA, voz de biblioteca)
| Fala | Personagem | Quantidade |
|---|---|---|
| Abertura (4 falas) | Kaze adulto narrando | 4 |
| Escolha no beco ("...porque não quero que ninguém sofra o que eu sofri") | Kaze | 1 |
| Final (4 falas) | Kaze e o senhor | 4 |
| Grunhidos e frases curtas de combate (pulo, dano, "agora!") | Kaze | 5 a 8 |
| Provocações do chefe | Chefe | 3 a 4 |

| Ferramenta | Licença / cuidado |
|---|---|
| **ElevenLabs** | Plano grátis: uso não comercial e exige crédito ("elevenlabs.io") nos créditos. Planos pagos liberam uso comercial. Usar só vozes da biblioteca, nunca clonar. |
| **Piper** (local, código aberto) | Programa livre; cada voz tem a própria licença, que precisa ser conferida no cartão da voz. Tem vozes em português do Brasil. |

Dica: gere cada fala 3 a 5 vezes e escolha a melhor. Normalize o volume no Audacity e exporte em `.ogg` (e `.mp3` de reserva).

## 3. Sprites (caminho 2D)
| Item | Animações / variações | Ferramenta | Licença |
|---|---|---|---|
| Kaze | parado, correr, pular, jetpack, atirar, dano, morte, escudo | Aseprite / Krita, a partir da folha de personagem | Próprio |
| Capanga com pistola | parado, andar, atirar, dano, morte | Idem | Próprio |
| Capanga corpo a corpo (taco) | parado, correr, golpe, dano, morte | Idem | Próprio |
| Chefe | parado, andar, 3 ataques, aviso de ataque, dano, morte | Idem | Próprio |
| Senhor (civil) | assustado, aliviado | Idem | Próprio |
| Efeitos: tiro, faísca, fumaça do jetpack, escudo, explosão, fogo do barril | 6 a 8 | Aseprite ou partículas do próprio Phaser | Próprio |
| Cenário: telhados, muro, rua, beco, caixas, barris | tileset + props | Tiled + desenho próprio; base do **Kenney** | Kenney: **CC0** (livre, crédito opcional) |
| Fundo com parallax (3 camadas de cidade à noite) | 3 | Krita ou IA + correção | Próprio |

Atalho para o greybox: os pacotes do Kenney (kenney.nl) são CC0 e servem de provisório. O OpenGameArt tem licenças diferentes por asset: conferir uma a uma.

## 3b. Modelos (só no caminho 3D)
| Item | Ferramenta | Licença |
|---|---|---|
| Kaze, capangas, chefe, senhor | **Tripo** (imagem para 3D) a partir da folha de personagem, limpeza no Blender | Conferir o plano: no grátis, os modelos podem ficar públicos e sob licença aberta com crédito |
| Personagens base | **Quaternius** | CC0 |
| Animações | **Mixamo** (Adobe) | Grátis para usar em jogos; não pode redistribuir os arquivos soltos |
| Cidade, telhados, beco | **Kenney** (City Kit e outros) ou Quaternius | CC0 |

## 4. Sons e música
| Item | Quantidade | Ferramenta | Licença |
|---|---|---|---|
| Música do menu | 1 | Pixabay Music, ou gerador de música por IA | Pixabay: licença própria, grátis, sem crédito obrigatório (dar crédito mesmo assim) |
| Música dos quadrinhos (abertura e final) | 1 a 2 | Idem | Idem |
| Música de combate | 1 | Idem | Idem |
| Música do chefe | 1 | Idem | Idem |
| Ambiente: vento no telhado, cidade, fogo | 3 | Freesound | Cada arquivo tem a sua: CC0, CC BY (crédito obrigatório) ou CC BY-NC (não comercial). Evitar NC. |
| Tiros (Kaze, capangas, chefe) | 3 a 4 | Freesound, Kenney Audio | Freesound: por arquivo · Kenney: CC0 |
| Jetpack (ligar, manter, acabar) | 3 | Freesound ou jsfxr | jsfxr: os sons gerados são seus |
| Escudo (ativar, bloquear bala, acabar) | 3 | jsfxr ou Freesound | Idem |
| Impacto, dano, morte, passos, pulo | 6 a 8 | Kenney Audio, Freesound | CC0 / por arquivo |
| Interface: passar o mouse, clicar, voltar, virar quadro | 4 | Kenney Interface Sounds | CC0 |

**Geradores de música por IA:** no plano grátis, a maioria só permite uso não comercial e exige crédito. Conferir os termos e anotar no registro.

## 5. Interface (UI)
| Item | Ferramenta | Licença |
|---|---|---|
| Logo "El Hero: Storys" (criado por nós, sem copiar o logo original) | Krita / Figma | Próprio |
| Botões, sliders, caixas de seleção | Kenney UI Pack como base, recolorido | CC0 |
| HUD: vida, munição, combustível do jetpack, recarga do escudo, barra do chefe | Próprio | Próprio |
| Mira (cursor) | Kenney Crosshair Pack | CC0 |
| Caixa de dica do tutorial | Próprio | Próprio |
| Ícone do site (favicon) e capa da página | Próprio | Próprio |
| Fontes | Google Fonts (ex.: Bangers, Bebas Neue, Inter) | SIL Open Font License |

---

## Contagem total (caminho 2D)
- **Imagens de quadrinho:** ~14 (8 quadros + folhas de personagem + arte de título)
- **Personagens animados:** 5 (Kaze, 2 capangas, chefe, senhor)
- **Falas com voz:** ~20
- **Músicas:** 4 a 5
- **Efeitos sonoros:** ~25
- **Elementos de UI:** ~15

---

## Registro de assets usados
Preencha uma linha por asset quando ele entrar no jogo. A tela de Créditos é montada a partir desta tabela.

| Asset | Arquivo no jogo | Fonte / autor | Ferramenta ou link | Licença | Crédito exigido? | Data |
|---|---|---|---|---|---|---|
| _exemplo_ Tiro do Kaze | `audio/sfx/tiro_kaze.ogg` | Kenney | kenney.nl | CC0 | Não | 2026-12-03 |

Relacionado: [[Plano de produção - Capítulo 1]], [[Wireframes - Capítulo 1]], [[Capítulo 1 - Kaze#Riscos]]
