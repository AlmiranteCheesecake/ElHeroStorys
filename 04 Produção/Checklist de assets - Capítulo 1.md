---
tags: [producao, assets, checklist, capitulo-1]
atualizado: 2026-12-01
status: em andamento
---
# Checklist de assets: Capítulo 1

O que falta para o prompt P9. Tudo vai para `jogo/public/assets/`. Detalhes, ferramentas e licenças em [[Assets e licenças - Capítulo 1]]. Ao terminar um item, marque aqui e preencha o "Registro de assets usados".

Caminho grátis dos **personagens** 3D: imagem (ChatGPT ou Gemini) → **TRELLIS.2** (huggingface.co/spaces/microsoft/TRELLIS.2) → Blender (reduzir para ~30 mil triângulos, limpar) → Mixamo (rig e animações) → GLB.

Armas e objetos de cenário: **não usam TRELLIS.2**. Vêm prontos de bancos grátis: Kenney (kenney.nl, CC0), Quaternius (quaternius.com, CC0), Poly Pizza (poly.pizza, CC0 ou CC-BY), Poly Haven (polyhaven.com, CC0) e Sketchfab com filtro "Downloadable" + licença CC0/CC-BY. Conferir a licença de cada um e anotar autor no registro (CC-BY exige crédito).

**Resumo (01/12, 10h25):** vozes prontas e todas aprovadas (36 falas em `audio/voz/`: Kaze, senhor, capangas e Marretão). Kaze 3D: rosto pronto (v4), corpo em andamento (v5), depois Mixamo. Resto ainda não começou. As 3 músicas estão escolhidas mas não baixadas.

## 1. Personagens 3D → `modelos/`
- [x] Kaze: modelo gerado (`04 Produção/arte/modelos-fonte/kaze/kaze_v2.glb`)
- [x] Kaze: Blender (reduzir de 281 mil para ~30 mil triângulos, apagar a bolinha rosa da mão direita) → `kaze_v2_mixamo.fbx` (29.933 triângulos, 1,75 m), feito com `04 Produção/arte/scripts/preparar_mixamo.py`
- [x] Kaze v3 (2026-12-01): sem as mechas soltas (e as pontas verdes atrás das luvas), cabeça com ~12 mil e corpo com ~25 mil triângulos, textura 4096 refeita por bake, rosto suavizado e olhos realçados → `kaze_v3_mixamo.fbx` (37.352 triângulos, 1,75 m), feito com `04 Produção/arte/scripts/kaze_v3.py`
- [x] Kaze v4 (2026-12-01): rosto projetado da folha (olhos, sobrancelhas, nariz e boca nítidos) → `kaze_v4_mixamo.fbx`
- [ ] Kaze v5: textura do corpo pela folha (jaqueta com espirais, calça com faixa, tênis), mãos refeitas, cabelo sem manchas e faixa da testa visível (prompt enviado ao Claude Code)
- [ ] Kaze: Mixamo, depois do v5 (parado, andar, correr, andar de lado, pular, cair, jetpack, mirar, atirar, recarregar, dano, morrer, escudo) → `kaze.glb`
- [ ] Capanga atirador: imagem → TRELLIS.2 → Mixamo (parado, andar, correr, atirar, cobertura, dano, morrer) → `capanga_atirador.glb`
- [ ] Capanga do taco: imagem → TRELLIS.2 → Mixamo (parado, correr, golpe, dano, morrer) → `capanga_taco.glb`
- [ ] Marretão: imagem → TRELLIS.2 → Mixamo (parado, andar, Moedor, Marretada, Investida, atordoado, arremessar, virada, dano, cair de joelhos) → `marretao.glb`
- [ ] Senhor: imagem → TRELLIS.2 → Mixamo (encolhido, levantar, aliviado) → `senhor.glb`

## 2. Armas e objetos → `modelos/armas/`
- [ ] Fuzil do Kaze (Kenney Blaster Kit, recolorido)
- [ ] Pistola dos capangas (Kenney)
- [ ] Taco de beisebol (Quaternius / Poly Pizza)
- [ ] Marreta do Marretão (Poly Pizza / Sketchfab "sledgehammer", escalar grande)
- [ ] "Moedor" do Marretão (Quaternius / Sketchfab "minigun", recolorido)
- [ ] Jetpack do Kaze (Poly Pizza / Sketchfab "jetpack", recolorido em azul-petróleo)

## 3. Cenário → `modelos/cenario/` e `texturas/`
Objetos (Kenney City Kit, Quaternius, Poly Pizza, Poly Haven):
- [ ] Barril em chamas
- [ ] Caixa d'água de telhado
- [ ] Antena de telhado
- [ ] Carro parado (1 ou 2 modelos)
- [ ] Caçamba de lixo
- [ ] Poste de rua
- [ ] Escada de incêndio
- [ ] Letreiro de neon (2 ou 3)
- [ ] Caixas / pallets
- [ ] Sacos de lixo
- [ ] Alvos de treino (tutorial)
Texturas e céu (Poly Haven, CC0):
- [ ] Asfalto, tijolo, concreto, metal enferrujado
- [ ] Céu noturno (HDRI)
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
- [ ] Ambiente: vento, cidade à noite, fogo, sirene
- [ ] Tiros: fuzil, pistola, rajada do Moedor
- [ ] Recarga, cápsula caindo, arma vazia
- [ ] Jetpack: ligar, manter, desligar
- [ ] Escudo: ativar, bloquear bala, acabar
- [ ] Acerto, dano, morte, pulo, aterrissagem, passos (telha e asfalto)
- [ ] Marretada no chão, investida, explosão
- [ ] Interface: passar o mouse, clicar, voltar, virar quadro

## 7. Interface → `ui/` e `fontes/`
- [ ] Logo "El Hero: Storys" (próprio)
- [ ] Mira e marcador de acerto (Kenney Crosshair Pack)
- [ ] Botões e sliders (Kenney UI Pack, recolorido)
- [ ] Fontes: Bangers, Bebas Neue, Inter (Google Fonts)
- [ ] Ícone do site e imagem de capa

Relacionado: [[Assets e licenças - Capítulo 1]], [[Guia de estilo visual]], [[Chefe - Marretão]]
