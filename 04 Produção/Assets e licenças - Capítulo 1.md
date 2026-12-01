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

## Guia de estilo
O guia completo, com o prompt-base para imagens e a configuração de exportação dos modelos, está em [[Guia de estilo visual]]. Resumo:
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
Os kits grátis (Kenney, Quaternius) não ficaram bons. O cenário passa a ser feito de três jeitos, nesta ordem de importância:

1. **Cidade gerada pelo código** (o Claude Code faz): prédios, telhados, ruas, calçadas, muro e beco montados a partir de peças simples com parâmetros (altura, janelas, varandas, letreiros, cores), com materiais estilizados e luz bem trabalhada. Fica tudo no mesmo estilo, a IA ajusta à vontade e não depende de nenhum pacote.
2. **Objetos de destaque gerados por IA no Tripo** (você faz, a partir de uma imagem de referência): barril em chamas, caixa d'água, carro parado, caçamba, poste, antena, letreiro de neon. Cerca de 10 a 15 objetos, que se repetem pela fase.
3. **Texturas e céu do Poly Haven** (CC0): asfalto, tijolo, concreto, metal enferrujado e um céu noturno (HDRI).

| Trecho | O que precisa | Como |
|---|---|---|
| Telhado (tutorial) | Telhados com caixas d'água, antenas, varais, alvos | Telhados pelo código; caixa d'água, antena e alvos pelo Tripo |
| O muro | Muro alto com grafite próprio | Código + grafite gerado por IA como textura |
| Rua (tiroteio) | Prédios, calçada, carros parados, caixas, barris em chamas, postes | Prédios e rua pelo código; carros, barris e postes pelo Tripo |
| Beco e arena do chefe | Caçambas, escadas de incêndio, portas, lixo, neon | Beco pelo código; caçamba e neon pelo Tripo |
| Céu e luz | Céu noturno, lua, névoa | Poly Haven (CC0) + luz e névoa no código |

Se faltar um objeto específico, o **Sketchfab** tem modelos grátis com licença CC0 ou CC BY (crédito obrigatório). Conferir a licença de cada um e anotar no registro.

A posição de tudo (nascimento do Kaze, inimigos, coberturas, checkpoints, dicas, arena do chefe) fica num arquivo de dados da fase, que o Claude Code cria e ajusta. Você não precisa montar nada no Blender.

**Tripo:** conferir o plano no dia (no grátis, os modelos podem ficar públicos e com licença aberta que exige crédito) e anotar no registro.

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

**Vozes escolhidas pelo Rubens (27/11/2026)**

| Personagem | Voz | Serviço | Link | Licença / cuidado |
|---|---|---|---|---|
| **Kaze** | "Megumi Fushiguro" (pt-BR), criada pelo usuário Wizardzinho | Fish Audio | https://fish.audio/m/796d87854a234dcc941875d4e4f6eb57 | ⚠️ Ver o risco abaixo. Uso comercial só com plano pago do Fish Audio |
| **Capangas e Marretão** | "Açougueirão - Evil Cartoon Character" | ElevenLabs (biblioteca) | https://json2video.com/ai-voices/elevenlabs/voices/PSkrmGGNwoOIKXqzUWs9/ (ID `PSkrmGGNwoOIKXqzUWs9`) | Voz da biblioteca. Plano grátis: não comercial, com crédito "elevenlabs.io" |

> [!warning] Risco: a voz do Kaze imita um dublador real
> A própria página da voz diz: "Voz inspirada na dublagem brasileira de Megumi Fushiguro". O Megumi de Jujutsu Kaisen é dublado no Brasil por **Fabrício Vila Verde**, então essa voz é, na prática, um clone da voz de uma pessoa real, feito por um usuário, sem autorização conhecida do dublador. Riscos: o dublador ou o estúdio pedirem a retirada, reclamação da comunidade de dublagem (que é bem atenta a isso no Brasil), e quem conhece o anime reconhecer a voz na hora. Os termos do Fish Audio deixam a responsabilidade pelo uso com quem usa.
> [!warning] Risco: vozes dos capangas e do Marretão (01/12/2026)
> "Junkrat" e "Roadhog" imitam personagens do Overwatch (Blizzard). Quem joga reconhece. Se o jogo for mostrado em público, a troca mais simples é a Açougueirão (ID `PSkrmGGNwoOIKXqzUWs9`), que é da biblioteca. Por enquanto, escolha do Rubens.
>
> **Como reduzir:** se o jogo for mostrado em público, trocar por uma voz da biblioteca sem clone (Will, Borges ou Beto, abaixo) ou por uma voz criada do zero (por exemplo, o Voice Design da ElevenLabs, que gera uma voz nova a partir de uma descrição). Por enquanto, fica registrada como escolha do Rubens.

**Outras vozes brasileiras candidatas para o Kaze** (ElevenLabs, biblioteca de vozes, todas pt-BR, masculinas e jovens). Ouça a amostra no link e escolha:

| Voz | Jeito | Ouvir | ID na ElevenLabs |
|---|---|---|---|
| **Borges** | Calmo, confiante, fala devagar | https://json2video.com/ai-voices/elevenlabs/voices/9pDzHy2OpOgeXM8SeL0t | `9pDzHy2OpOgeXM8SeL0t` |
| **Will** | Lento, confiante e distante (cara de herói solitário) | https://json2video.com/ai-voices/elevenlabs/voices/IKpiSijWzlhOL6uX83EH | `IKpiSijWzlhOL6uX83EH` |
| **Beto** | Grave, sério, ritmo de contador de história, sotaque paulista neutro | https://json2video.com/ai-voices/elevenlabs/voices/xNGAXaCH8MaasNuo7Hr7 | `xNGAXaCH8MaasNuo7Hr7` |

Para o **Marretão**, uma candidata é a **Otto** ("intimidadora e agressiva"): https://json2video.com/ai-voices/elevenlabs/voices/ycxdm1PRMs962FxyyuJ0 (ID `ycxdm1PRMs962FxyyuJ0`). Para usar uma voz: na ElevenLabs, abra a biblioteca de vozes (Voice Library), cole o ID na busca e adicione a voz. Gere com o modelo multilíngue (v2 ou v3), que fala português.

| Ferramenta | Licença / cuidado |
|---|---|
| **ElevenLabs** | Plano grátis: uso não comercial e exige crédito ("elevenlabs.io") nos créditos do jogo. Só vozes da biblioteca, nunca clonar. |

Dica: gere cada fala 3 a 5 vezes e escolha a melhor. Normalize no Audacity e exporte em `.ogg` (com `.mp3` de reserva).

## 6. Sons e música
| Item | Quantidade | Ferramenta | Licença |
|---|---|---|---|
| Música do menu | 1 | **"My Sensei At Their Max"**, de AmethystMusic: https://pixabay.com/music/main-title-my-sensei-at-their-max-36914/ | Pixabay Content License: grátis, sem crédito obrigatório (vamos dar crédito) |
| Música da história (quadrinhos) | 1 | **"History Documentary"**, de The_Mountain: https://pixabay.com/music/modern-classical-history-documentary-167616 | Idem. Tem Content ID registrado |
| Música de luta (tiroteio e chefe) | 1 | **"Spinning Head"**, de Gvidon: https://pixabay.com/music/trap-spinning-head-271171 | Idem. Tem Content ID registrado |
| Ambiente: vento no telhado, cidade à noite, fogo, sirene ao longe | 4 | Freesound | Por arquivo: CC0, CC BY (crédito obrigatório) ou CC BY-NC. Evitar NC. |
| Tiros (fuzil do Kaze, pistolas, rajada do chefe), com cauda de eco | 4 | Freesound, Kenney Audio | Por arquivo / CC0 |
| Recarga, cápsula caindo, arma vazia | 3 | Freesound, Kenney | Idem |
| Jetpack (ligar, manter, acabar) | 3 | Freesound ou jsfxr | jsfxr: os sons gerados são seus |
| Escudo (ativar, bloquear bala, acabar) | 3 | jsfxr ou Freesound | Idem |
| Acerto, dano, morte, passos em telha e asfalto, pulo, aterrissagem | 8 a 10 | Kenney Audio, Freesound | CC0 / por arquivo |
| Interface: passar o mouse, clicar, voltar, virar quadro | 4 | Kenney Interface Sounds | CC0 |

Os sons das armas e dos inimigos tocam em **3D** (vêm da direção certa e ficam mais baixos de longe).

**Escolhidas pelo Rubens em 27/11/2026.** Duas delas têm **Content ID** no YouTube: um vídeo do jogo pode receber uma reivindicação automática. Ela não derruba o vídeo, e o próprio Pixabay explica como liberar (link da licença na descrição ou contato com o autor pela página da música).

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
- **Músicas:** 3 (escolhidas)
- **Efeitos sonoros:** ~30
- **Elementos de UI:** ~15

---

## Registro de assets usados
Preencha uma linha por asset quando ele entrar no jogo. A tela de Créditos é montada a partir desta tabela.

| Asset | Arquivo no jogo | Fonte / autor | Ferramenta ou link | Licença | Crédito exigido? | Data |
|---|---|---|---|---|---|---|
| Música do menu: "My Sensei At Their Max" | `audio/musica/menu.mp3` | AmethystMusic | https://pixabay.com/music/main-title-my-sensei-at-their-max-36914/ | Pixabay Content License | Não (damos mesmo assim) | 2026-11-27 |
| Música da história: "History Documentary" | `audio/musica/historia.mp3` | The_Mountain | https://pixabay.com/music/modern-classical-history-documentary-167616 | Pixabay Content License | Não (damos mesmo assim) | 2026-11-27 |
| Voz do Kaze: "Megumi Fushiguro" (pt-BR) | `audio/voz/kaze_*.ogg` | Wizardzinho (Fish Audio) | https://fish.audio/m/796d87854a234dcc941875d4e4f6eb57 | Termos do Fish Audio; ⚠️ imita dublador real | Conferir | 2026-11-27 |
| Voz dos capangas: "Junkrat" | `audio/voz/gangue_*.ogg` | ElevenLabs (biblioteca, voz feita por usuário) | ElevenLabs | ⚠️ Imita personagem do Overwatch (Blizzard); risco de remoção. Escolha do Rubens em 2026-12-01 | Sim, no plano grátis ("elevenlabs.io") | 2026-12-01 |
| Voz do Marretão: "Roadhog" | `audio/voz/marretao_*.ogg` | ElevenLabs (biblioteca, voz feita por usuário) | ElevenLabs | ⚠️ Imita personagem do Overwatch (Blizzard); risco de remoção. Escolha do Rubens em 2026-12-01 | Sim, no plano grátis ("elevenlabs.io") | 2026-12-01 |
| Música de luta: "Spinning Head" | `audio/musica/luta.mp3` | Gvidon | https://pixabay.com/music/trap-spinning-head-271171 | Pixabay Content License | Não (damos mesmo assim) | 2026-11-27 |
| Voz do senhor: "Carlos Alberto Gesteira" | `audio/voz/senhor_final_*.ogg` | Fish Audio (biblioteca) | Fish Audio | Termos do Fish Audio; conferir se imita pessoa real | Conferir | 2026-12-01 |

Relacionado: [[Plano de produção - Capítulo 1]], [[Wireframes - Capítulo 1]], [[Capítulo 1 - Kaze#Riscos]]
