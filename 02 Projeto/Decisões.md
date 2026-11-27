---
tags: [projeto, decisoes]
---
# Decisões

Registro das decisões do projeto, da mais recente para a mais antiga. Use o modelo [[Modelo - Decisão]].

---

## 2026-11-27 · Base do jogo em jogo/
- **Decisão:** o código fica em `jogo/` com Three.js 0.187, TypeScript 7, Vite 8, Rapier 0.21 (`@dimforge/rapier3d-compat`), postprocessing 6.39 e lil-gui. Física com passo fixo de 60 Hz; números de jogo todos em `jogo/src/data/config.ts`, ajustáveis ao vivo com F1.
- **Detalhe técnico:** os decodificadores Draco e KTX2 vêm do próprio three e o Vite os inclui no build; não há CDN.
- **Consequências:** na Vercel, o Root Directory do projeto é `jogo`. O Obsidian ignora `jogo/`. Provisórios são cápsulas e caixas, sem asset do jogo original.

## 2026-11-27 · Estilo visual e exportação dos modelos
- **Decisão:** hero shooter 3D estilizado (proporções levemente exageradas, cores saturadas, texturas pintadas à mão, contorno leve), no clima do El Hero sem copiar a arte original. Ver [[Guia de estilo visual]].
- **Modelos:** exportar do site de imagem para 3D em FBX, preset Mixamo, textura 2k, altura 1,75 m (heróis); rig e animações no Mixamo; GLB no jogo.

## 2026-11-27 · Motor, publicação, beco e chefe
- **Decisão:** as escolhas técnicas ficam com a IA, pelo que roda melhor, fica bonito e a IA mexe melhor. Motor **Three.js**; publicação grátis na **Vercel**.
- **Roteiro:** a escolha no beco é falsa, as duas opções levam a salvar o senhor. O chefe é um gangster enorme e valentão: o **Marretão**, aprovado pelo Rubens em 27/11/2026. Conceito em [[Chefe - Marretão]].
- **Músicas:** escolhidas pelo Rubens no Pixabay (menu, história e luta). **Cenário:** cidade gerada pelo código, objetos pelo Tripo e texturas do Poly Haven, porque os kits grátis não ficaram bons. **Voz:** Kaze com a voz "Megumi Fushiguro" pt-BR do Fish Audio (imita um dublador real, risco registrado nos assets); capangas e Marretão com a voz Açougueirão da ElevenLabs. Ver [[Assets e licenças - Capítulo 1]].

## 2026-11-27 · O Capítulo 1 é em 3D
- **Contexto:** a dúvida era 2D (mais rápido) ou 3D (mais parecido com o jogo original).
- **Decisão (Rubens):** 3D em terceira pessoa. O objetivo é ficar parecido com o jogo original, mesmo sendo curto. O público joga em PC bom, então o peso do 3D não é problema.
- **Consequências:** motor Three.js; cronograma de cerca de 6 a 7 semanas; o caminho da arte 3D (Tripo, Blender, Mixamo) é testado na primeira semana. Ver [[Plano de produção - Capítulo 1]].

## 2026-11-27 · Plano de produção do Capítulo 1
- **Contexto:** o Capítulo 1 precisa de um plano para sair como demo curta e polida.
- **Decisão:** seguir [[Plano de produção - Capítulo 1]]: wireframes primeiro, teste do caminho da arte, greybox jogável, fluxo completo, arte e áudio, polimento e lançamento.

## 2026-11-27 · Primeiro capítulo é a origem do Kaze
- **Contexto:** a primeira versão conta a história de um personagem antes de virar herói.
- **Decisão:** Capítulo 1, "Um novo herói...", com o Kaze ("Vento cortante"). Roteiro em [[Capítulo 1 - Kaze]].
- **Em aberto:** 2D ou 3D (resolvido: 3D, ver acima).

## 2026-11-27 · Guardar o contexto num vault Obsidian versionado em git
- **Contexto:** a pesquisa sobre El Gato, El Hero e Super Hero Royale estava só numa página do Claude.
- **Decisão:** criar este vault em Markdown, organizado por tema, pronto para virar repositório numa conta secundária do GitHub.
- **Consequências:** toda nova informação entra aqui com etiqueta de origem e data.
