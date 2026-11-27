---
tags: [producao, assets, licencas, capitulo-1, 3d]
atualizado: 2026-11-27
status: levantamento
---
# Assets e licenças: Capítulo 1 (Kaze)

Tudo que o Capítulo 1 em **3D** precisa, com a ferramenta sugerida e a licença. Esta nota também é o **registro de créditos**: quando um asset entra no jogo, preencha a tabela [[#Registro de assets usados]]. A tela de Créditos sai daqui.

> [!warning] Licenças mudam
> Os termos abaixo são o que se sabe em 27/11/2026. Antes de usar um serviço, confira a página de termos dele no dia e anote a data no registro.

> [!danger] Proibido
> Arte, modelos, sons, músicas, logos, interface ou vozes do El Hero, do Super Hero Royale, da Moonite Games ou da EL COMPANY. Vozes clonadas de pessoas reais.

---

## Guia de estilo (fechar na fase 0)
- **Visual:** 3D estilizado e colorido, no clima de battle royale de celular: proporção de herói, formas simples, cores fortes, texturas pintadas à mão em vez de fotorrealismo.
- **Clima:** cidade à noite, telhados com caixas d'água, becos com barris em chamas, carros parados, neon. Luz quente do fogo contra o azul da noite.
- **Kaze:** cor de destaque **verde-água / ciano** (o "vento cortante"), lenço ou faixa longa que balança, roupa escura com detalhes ciano, jetpack compacto nas costas.
- **Gangue:** vermelho e amarelo, para o jogador ler na hora quem é inimigo.
- **Efeitos:** bloom leve nas luzes e no fogo, contorno fino opcional nos personagens.
- **Fontes:** uma de HQ para balões e títulos (ex.: Bangers) e uma limpa para menus e HUD (ex.: Bebas Neue ou Inter). Google Fonts, licença OFL.
- **Primeiro asset de todos:** a folha de personagem do Kaze em pose em T (frente, lado, costas). Ela alimenta o Tripo e serve de referência para os quadrinhos.

---

## Caminho da arte 3D (passo a passo)
É o mesmo para todo personagem. Prove com o Kaze na fase 0b antes de fazer os outros.

1. **Folha de personagem** (imagem por IA + correção no Krita): corpo inteiro, **pose em T**, braços abertos, fundo liso, frente e costas.
2. **Tripo** (imagem para 3D): gerar o modelo a partir da frente (e das costas, se o plano permitir várias vistas). Gerar 3 ou 4 vezes e escolher a melhor malha.
3. **Blender:** limpar a malha, reduzir polígonos (meta: 15 a 30 mil triângulos por personagem), corrigir mãos e rosto, ajustar a textura, separar o jetpack como peça própria. Exportar FBX.
4. **Mixamo:** subir o FBX, posicionar os pontos do rig automático e baixar as animações ("Without Skin" depois da primeira, 30 FPS).
5. **Blender:** juntar o modelo e todas as animações num único arquivo, com nomes claros (`parado`, `correr`, `atirar`...). Exportar **GLB**.
6. **gltf-transform:** comprimir (Meshopt ou Draco) e reduzir texturas para KTX2 ou WebP. Copiar para `jogo/public/assets/modelos/`.

Plano B, se o Tripo não der um bom Kaze: usar um personagem base do **Quaternius** ou do **Mixamo**, trocar as cores e somar lenço e jetpack modelados no Blender.

---

## 1. Personagens (modelos 3D)
| Personagem | Animações | Origem | Licença |
|---|---|---|---|
| **Kaze** (adulto) | parado, andar, correr, andar de lado (esq./dir.), pular, cair, voar de jetpack, mirar, atirar, recarregar, tomar dano, morrer, ativar escudo | Folha própria → Tripo → Blender → Mixamo | Próprio (ver licença do Tripo e do Mixamo abaixo) |
| Capanga atirador | parado, andar, correr, atirar, procurar cobertura, tomar dano, morrer | Tripo ou base do Quaternius | Próprio / CC0 |
| Capanga corpo a corpo (taco) | parado, correr, golpe, tomar dano, morrer | Idem | Idem |
| **Chefe: Marretão** ([[Chefe - Marretão]]) | parado, andar, Moedor (rajada), Marretada, Investida, atordoado, arremessar barril, virada de fase, tomar dano, cair de joelhos | Tripo → Blender → Mixamo | Próprio |
| Senhor (civil) | encolhido com medo, levantar, aliviado | Base do Quaternius ou Mixamo | CC0 / Mixamo |
| Kaze criança (só nos quadrinhos) | uma pose | Folha própria | Próprio |

| Ferramenta | Licença / cuidado |
|---|---|
| **Tripo** | Conferir o plano no dia: no grátis, os modelos podem ficar públicos e sob licença aberta que exige crédito. Planos pagos costumam dar uso privado. Anotar no registro. |
| **Mixamo** (Adobe) | Grátis com conta Adobe; personagens e animações podem ser usados em jogos, inclusive comerciais. Não pode redistribuir os arquivos soltos. |
| **Quaternius** | CC0 (livre, crédito opcional). |

## 2. Armas e objetos
| Item | Origem | Licença |
|---|---|---|
| Fuzil do Kaze | Kenney (Blaster Kit / Weapon Pack) recolorido, ou Tripo | CC0 / próprio |
| Pistolas e taco dos capangas | Kenney ou Quaternius | CC0 |
| Jetpack do Kaze | Blender (peça própria) | Próprio |
| Escudo de balas | Efeito no próprio jogo (malha curva com shader de energia) | Próprio |
| Balas, cápsulas, faíscas, fumaça, fogo, explosão | Partículas e shaders no código; texturas do Kenney Particle Pack | CC0 |

## 3. Cenário (fase 1)
| Trecho | O que precisa | Origem | Licença |
|---|---|---|---|
| Telhado (tutorial) | Telhados, caixas d'água, antenas, varais, alvos | Kenney City Kit, Quaternius, Blender | CC0 / próprio |
| O muro | Muro alto com grafite próprio | Blender | Próprio |
| Rua (tiroteio) | Prédios, calçada, carros parados, caixas, barris em chamas, postes | Kenney City Kit (Commercial, Suburban, Roads, Car Kit), Quaternius | CC0 |
| Beco e arena do chefe | Caçambas, escadas de incêndio, portas, lixo, neon | Kenney, Quaternius, Blender | CC0 / próprio |
| Céu e luz | Céu noturno (HDRI), lua, névoa | Poly Haven | CC0 |
| Texturas | Asfalto, tijolo, concreto, metal | Poly Haven, ambientCG | CC0 |

A fase é **montada no Blender** (`04 Produção/arte/fase1.blend`), com objetos vazios nomeados marcando nascimento do Kaze, inimigos, checkpoints, gatilhos de dica e a arena do chefe. O jogo lê esses nomes do GLB.

## 4. Quadrinhos
| Item | Quantidade | Ferramenta | Licença / cuidado |
|---|---|---|---|
| Quadros da abertura (Kaze criança, vila em chamas, treino, telhado) | 4 | Imagem por IA, ou pose do modelo renderizada no Blender + pintura no Krita | Ver a regra abaixo |
| Quadros do final (ajuda, senhor, Kaze confuso, Kaze surpreso) | 4 | Idem | Idem |
| Arte da tela de título e do card do Capítulo 1 | 2 | Render do Kaze no Blender + pintura | Próprio |
| Balões de fala e onomatopeias | ~10 | Feitos no jogo com a fonte de HQ | Fonte OFL |

**Duas formas de fazer:** (a) imagens por IA usando a folha de personagem como referência; (b) posar o modelo 3D do Kaze no Blender, renderizar com estilo de HQ (Freestyle para contorno, sombra chapada) e pintar por cima no Krita. A forma (b) garante o Kaze idêntico ao do jogo.

**Regra de imagens por IA:** use um serviço cujos termos permitam usar as imagens geradas; anote serviço, plano e data no registro. Não peça "no estilo de" artistas vivos nem do jogo original.

## 5. Voz (IA, voz de biblioteca)
| Fala | Personagem | Quantidade |
|---|---|---|
| Abertura (4 falas) | Kaze adulto narrando | 4 |
| Escolha no beco ("...porque não quero que ninguém sofra o que eu sofri") | Kaze | 1 |
| Final (4 falas) | Kaze e o senhor | 4 |
| Frases curtas de combate (recarregando, escudo, jetpack, dano) | Kaze | 6 a 8 |
| Provocações e gritos dos capangas | Capangas | 4 a 6 |
| Entrada e provocações do chefe | Chefe | 3 a 4 |

| Ferramenta | Licença / cuidado |
|---|---|
| **ElevenLabs** | Plano grátis: uso não comercial e exige crédito ("elevenlabs.io"). Planos pagos liberam uso comercial. Só vozes da biblioteca, nunca clonar. |
| **Piper** (local, código aberto) | Programa livre; cada voz tem a própria licença, conferir no cartão da voz. Tem vozes em português do Brasil. |

Dica: gere cada fala 3 a 5 vezes e escolha a melhor. Normalize no Audacity e exporte em `.ogg` (com `.mp3` de reserva).

## 6. Sons e música
| Item | Quantidade | Ferramenta | Licença |
|---|---|---|---|
| Música do menu | 1 | Pixabay Music, ou gerador de música por IA | Pixabay: licença própria, grátis, sem crédito obrigatório (dar crédito mesmo assim) |
| Música dos quadrinhos | 1 a 2 | Idem | Idem |
| Música de combate | 1 | Idem | Idem |
| Música do chefe | 1 | Idem | Idem |
| Ambiente: vento no telhado, cidade à noite, fogo, sirene ao longe | 4 | Freesound | Por arquivo: CC0, CC BY (crédito obrigatório) ou CC BY-NC. Evitar NC. |
| Tiros (fuzil do Kaze, pistolas, rajada do chefe), com cauda de eco | 4 | Freesound, Kenney Audio | Por arquivo / CC0 |
| Recarga, cápsula caindo, arma vazia | 3 | Freesound, Kenney | Idem |
| Jetpack (ligar, manter, acabar) | 3 | Freesound ou jsfxr | jsfxr: os sons gerados são seus |
| Escudo (ativar, bloquear bala, acabar) | 3 | jsfxr ou Freesound | Idem |
| Acerto, dano, morte, passos em telha e asfalto, pulo, aterrissagem | 8 a 10 | Kenney Audio, Freesound | CC0 / por arquivo |
| Interface: passar o mouse, clicar, voltar, virar quadro | 4 | Kenney Interface Sounds | CC0 |

Os sons das armas e dos inimigos tocam em **3D** (vêm da direção certa e ficam mais baixos de longe).

**Geradores de música por IA:** no plano grátis, a maioria só permite uso não comercial e exige crédito. Conferir e anotar no registro.

## 7. Interface (UI)
| Item | Ferramenta | Licença |
|---|---|---|
| Logo "El Hero: Storys" (criado por nós, sem copiar o logo original) | Krita / Figma | Próprio |
| Botões, sliders, caixas de seleção | Kenney UI Pack como base, recolorido | CC0 |
| HUD: vida, arma e munição, ícones do jetpack e do escudo, barra do chefe, objetivo | Próprio (HTML/CSS por cima do jogo) | Próprio |
| Mira, marcador de acerto, indicador de dano na borda | Kenney Crosshair Pack + próprio | CC0 |
| Ícone do site e capa da página | Próprio | Próprio |
| Fontes | Google Fonts (ex.: Bangers, Bebas Neue, Inter) | SIL Open Font License |

---

## Contagem total
- **Personagens 3D animados:** 5 (Kaze, 2 capangas, chefe, senhor), cerca de 45 animações no total
- **Objetos e armas:** ~10 modelos próprios ou adaptados, mais os kits do Kenney e do Quaternius
- **Trechos de cenário:** 4 (telhado, muro, rua, beco/arena)
- **Imagens de quadrinho:** ~10
- **Falas com voz:** ~25
- **Músicas:** 4 a 5
- **Efeitos sonoros:** ~30
- **Elementos de UI:** ~15

---

## Registro de assets usados
Preencha uma linha por asset quando ele entrar no jogo. A tela de Créditos é montada a partir desta tabela.

| Asset | Arquivo no jogo | Fonte / autor | Ferramenta ou link | Licença | Crédito exigido? | Data |
|---|---|---|---|---|---|---|
| _exemplo_ Carro parado | `modelos/cenario/carro.glb` | Kenney | kenney.nl (Car Kit) | CC0 | Não | 2026-12-10 |

Relacionado: [[Plano de produção - Capítulo 1]], [[Wireframes - Capítulo 1]], [[Capítulo 1 - Kaze#Riscos]]
