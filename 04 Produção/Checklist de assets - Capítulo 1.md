---
tags: [producao, assets, checklist, capitulo-1]
atualizado: 2026-12-01
status: em andamento
---
# Checklist de assets: Capítulo 1

O que falta para o prompt P9. Tudo vai para `jogo/public/assets/`. Detalhes, ferramentas e licenças em [[Assets e licenças - Capítulo 1]]. Ao terminar um item, marque aqui e preencha o "Registro de assets usados".

Caminho grátis dos **personagens** 3D: imagem (ChatGPT ou Gemini) → **TRELLIS.2** (huggingface.co/spaces/microsoft/TRELLIS.2) → Blender (reduzir para ~30 mil triângulos, limpar) → Mixamo (rig e animações) → GLB.

Armas e objetos de cenário: **não usam TRELLIS.2**. Vêm prontos de bancos grátis: Kenney (kenney.nl, CC0), Quaternius (quaternius.com, CC0), Poly Pizza (poly.pizza, CC0 ou CC-BY), Poly Haven (polyhaven.com, CC0) e Sketchfab com filtro "Downloadable" + licença CC0/CC-BY. Conferir a licença de cada um e anotar autor no registro (CC-BY exige crédito).

**Resumo (01/12, 11h15):** vozes prontas e aprovadas (36). Armas e objetos de cenário prontos (37 GLBs + kit Downtown), falta só a marreta do Marretão (sob medida no TRELLIS.2). Kaze 3D: v5 pronto, próximo passo é o Mixamo. Faltam os outros personagens (capangas, Marretão, senhor), quadrinhos e baixar as 3 músicas.

**02/12:** céu, sons (61 arquivos no total com UI e fontes) e UI do Kenney baixados por scripts em `04 Produção/arte/scripts/`. Licenças em `jogo/public/assets/LICENCAS.md`.

## 1. Personagens 3D → `modelos/`
- [x] Kaze: modelo gerado (`04 Produção/arte/modelos-fonte/kaze/kaze_v2.glb`)
- [x] Kaze: Blender (reduzir de 281 mil para ~30 mil triângulos, apagar a bolinha rosa da mão direita) → `kaze_v2_mixamo.fbx` (29.933 triângulos, 1,75 m), feito com `04 Produção/arte/scripts/preparar_mixamo.py`
- [x] Kaze v3 (2026-12-01): sem as mechas soltas (e as pontas verdes atrás das luvas), cabeça com ~12 mil e corpo com ~25 mil triângulos, textura 4096 refeita por bake, rosto suavizado e olhos realçados → `kaze_v3_mixamo.fbx` (37.352 triângulos, 1,75 m), feito com `04 Produção/arte/scripts/kaze_v3.py`
- [x] Kaze v4 (2026-12-01): rosto projetado da folha (olhos, sobrancelhas, nariz e boca nítidos) → `kaze_v4_mixamo.fbx`
- [x] Kaze v5 (2026-12-01): textura do corpo pela folha (jaqueta com espirais, calça com faixa, tênis) e faixa da testa visível → `kaze_v5_mixamo.fbx`. Retoques opcionais para depois: mãos em bloco (sem dedos separados), costas da jaqueta borradas, mechas laterais no rosto
- [ ] Kaze: Mixamo, depois do v5 (parado, andar, correr, andar de lado, pular, cair, jetpack, mirar, atirar, recarregar, dano, morrer, escudo) → `kaze.glb`
- [x] Capanga atirador: imagem (2026-12-02) → `04 Produção/arte/conceito/capanga_atirador/capanga_atirador_frente.jpg`
- [x] Capanga atirador: modelo gerado (2026-12-02) → `04 Produção/arte/modelos-fonte/capanga_atirador/capanga_atirador_v1.glb` (3,7 MB)
- [x] Capanga atirador: preparado para o Mixamo (2026-12-02) → `capanga_atirador_v1_mixamo.fbx` (39.992 triângulos, 1,75 m, textura 2048 embutida, 2 farelos de 4 triângulos apagados), feito com `04 Produção/arte/scripts/preparar_mixamo.py --tris 40000 --dist-max 0.003`
- [x] Capanga do taco: imagem (2026-12-02) → `04 Produção/arte/conceito/capanga_taco/capanga_taco_frente.jpg`
- [x] Capanga do taco: modelo gerado e preparado para o Mixamo (2026-12-02) → `04 Produção/arte/modelos-fonte/capanga_taco/capanga_taco_v1_mixamo.fbx` (29.998 triângulos, 1,75 m, 1 peça só, nada apagado), feito com `preparar_mixamo.py --tris 30000`. Rosto e textura um pouco borrados; refazer se incomodar no jogo
- [x] Marretão: imagem (2026-12-02) → `04 Produção/arte/conceito/marretao/marretao_frente.jpg`, mais `marreta.jpg`, `moedor_minigun.jpg` e a arte-chave `marretao_arte_chave.jpg`
- [x] Senhor: imagem (2026-12-02) → `04 Produção/arte/conceito/senhor/senhor_frente.jpg`
- [x] Marretão: modelo gerado e preparado para o Mixamo (2026-12-02) → `04 Produção/arte/modelos-fonte/marretao/marretao_v1_mixamo.fbx` (30.000 triângulos, 2,3 m, caixa de munição nas costas inclusa), feito com `preparar_mixamo.py --altura 2.3`. O cordão de ouro do conceito não saiu no modelo
- [x] Senhor: modelo gerado e preparado para o Mixamo (2026-12-02) → `04 Produção/arte/modelos-fonte/senhor/senhor_v1_mixamo.fbx` (30.000 triângulos, 1,65 m), feito com `preparar_mixamo.py --altura 1.65`
- [ ] Capanga atirador: imagem → TRELLIS.2 → Mixamo (parado, andar, correr, atirar, cobertura, dano, morrer) → `capanga_atirador.glb`
- [ ] Capanga do taco: imagem → TRELLIS.2 → Mixamo (parado, correr, golpe, dano, morrer) → `capanga_taco.glb`
- [ ] Marretão: imagem → TRELLIS.2 → Mixamo (parado, andar, Moedor, Marretada, Investida, atordoado, arremessar, virada, dano, cair de joelhos) → `marretao.glb`
- [ ] Senhor: imagem → TRELLIS.2 → Mixamo (encolhido, levantar, aliviado) → `senhor.glb`

## 2. Armas e objetos → `modelos/armas/`
Escolhidos na página Aprovar Assets (01/12). Licenças e créditos em `jogo/public/assets/modelos/LICENCAS.md`.
- [x] Fuzil do Kaze → `fuzil_kaze.glb` (Quaternius Ultimate Gun Pack, AssaultRifle2_4, 0,85 m)
- [x] Pistola dos capangas → `pistola_capanga.glb` (Quaternius, Pistol_5)
- [x] Taco do capanga → `taco_capanga.glb` (Quaternius Zombie Kit, taco com arame)
- [x] Marreta do Marretão (2026-12-02) → `marreta_marretao.glb` (gerada com IA, 1,3 m, 8 mil triângulos, cabeça para a frente em +Z), feita com `04 Produção/arte/scripts/preparar_arma.py --comprimento 1.3 --ponta-mais-grossa --deitar`
- [x] "Moedor" do Marretão (2026-12-02) → `moedor.glb` (gerado com IA, 1,5 m, 8 mil triângulos, canos para a frente em +Z), feito com `preparar_arma.py --comprimento 1.5`. Substitui `moedor_base_torre.glb`
- [x] Jetpack do Kaze → `jetpack_kaze.glb` (CC-BY; falta recolorir em azul-petróleo, Claude Code)

## 3. Cenário → `modelos/cenario/` e `texturas/`
- [x] Prédios, ruas, calçadas, telhados → `cenario/downtown/` (Quaternius Downtown City MegaKit, 153 peças, texturas 1024 JPG)
- [x] Barril em chamas → `barril.glb` (fogo é efeito do jogo)
- [x] Caixa d'água de telhado → `caixa_dagua.glb`
- [x] Antenas → `antena_alta.glb`, `antena_parabolica.glb`, `antena_simples.glb`
- [x] Carros parados → `carro_van.glb`, `carro_picape.glb`
- [x] Caçamba → `cacamba.glb` (CC-BY)
- [x] Poste e semáforos → `poste.glb`, `semaforo_1.glb`, `semaforo_2.glb`
- [x] Escadas → `escada_incendio.glb` (CC-BY), `escada_mao.glb`
- [x] Letreiro → `letreiro_outdoor.glb` (CC-BY; trocar "YOUR AD HERE" por arte própria)
- [x] Caixas e entulho → `pallet`, `pallet_quebrado`, `caixa_militar`, `bloco_concreto`, `canos`, `conteiner`, `barreira_plastica`, `cavalete`
- [x] Lixo → `saco_lixo_1`, `saco_lixo_2`, `lixeira_rodas`, `lixeira_metal` (CC-BY)
- [x] Alvo de treino → `alvo_boneco.glb`
- [x] Extras → `hidrante`, `cone_1`, `cone_2`, `sofa_velho`, `pneus` + AC, bueiro e vaso do Downtown
Texturas e céu (Poly Haven, CC0):
- [x] Céu noturno (HDRI) → `texturas/ceu_noite.hdr` + `ceu_noite.jpg` (moonless_golf, 02/12)
- [ ] Grafite próprio para o muro (imagem por IA)

## 4. Quadrinhos → `quadrinhos/`
- [ ] Abertura 1: Kaze criança na vila
- [ ] Abertura 2: vila em chamas, gangue
- [ ] Abertura 3: treino
- [ ] Abertura 4: Kaze adulto no telhado
- [ ] Final 1: Kaze ajuda o senhor
- [ ] Final 2: o senhor com medo ("Você é um deles?")
- [ ] Final 3: Kaze confuso
- [ ] Final 4: "Você é um dos El Heros?"
- [ ] Arte da tela de título
- [ ] Card do Capítulo 1
- [ ] Arte do Marretão para a entrada do chefe (prompt nº 4 da nota do chefe)

## 5. Vozes → `audio/voz/`
- [x] Kaze: 4 falas da abertura
- [x] Kaze: fala da escolha no beco (`kaze_beco_escolha.ogg`)
- [x] Kaze e senhor: 4 falas do final (voz do senhor: "Carlos Alberto Gesteira", Fish Audio)
- [x] Kaze: 7 frases de combate (conferir se o nome de cada arquivo bate com a fala)
- [x] Capangas: 9 falas (voz "Junkrat", ElevenLabs)
- [x] Marretão: 11 falas (voz "Roadhog", ElevenLabs)

## 6. Música e sons → `audio/`
- [x] Músicas escolhidas: menu, história, luta (falta baixar os arquivos)
- [x] Ambiente: vento, cidade à noite, fogo, sirene → `audio/ambiente/amb_*_loop.ogg`
- [x] Tiros: fuzil, pistola, rajada do Moedor (tiros reais, Free Firearm Sound Library)
- [x] Recarga, cápsula caindo, arma vazia (cápsula é um tilintar metálico substituto)
- [x] Jetpack: ligar, manter, desligar
- [x] Escudo: ativar, bloquear bala, acabar
- [x] Acerto, dano, pulo, aterrissagem, passos (concreto e metal; metal é impacto em chapa)
- [ ] Morte do jogador (não pedido no lote de 02/12)
- [x] Marretada no chão, investida, explosão (investida é um swish desacelerado, substituto)
- [x] Interface: passar o mouse, clicar, voltar, virar quadro

## 7. Interface → `ui/` e `fontes/`
- [ ] Logo "El Hero: Storys" (próprio)
- [x] Mira e marcador de acerto (Kenney Crosshair Pack) → `ui/mira/`
- [x] Botões e sliders (Kenney UI Pack, cinza neutro) → `ui/botoes/`
- [x] Fontes: Bangers, Bebas Neue, Inter (Google Fonts) → `fontes/*.woff2`
- [ ] Ícone do site e imagem de capa

Relacionado: [[Assets e licenças - Capítulo 1]], [[Guia de estilo visual]], [[Chefe - Marretão]]
