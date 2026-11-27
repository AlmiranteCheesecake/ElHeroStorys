---
tags: [producao, estilo, arte]
atualizado: 2026-11-27
status: aprovado
---
# Guia de estilo visual

O visual do El Hero Storys inteiro: personagens, cenário, quadrinhos e interface. Toda imagem gerada por IA segue este guia, porque as imagens viram modelos 3D (imagem para 3D) e precisam sair no mesmo estilo do jogo.

## O estilo em uma frase
**Hero shooter 3D estilizado**: proporções levemente exageradas, cores saturadas, texturas pintadas à mão e um contorno leve, com clima de cidade brasileira à noite. Parecido com o clima do El Hero, **sem copiar** nenhuma arte, personagem ou logo da Moonite Games ou da EL COMPANY.

## Regras
| Item | Regra |
|---|---|
| **Proporções** | Heróis com cerca de 7,5 cabeças de altura; mãos, pés, ombros e armas um pouco maiores que o real. Vilões brutos são ainda mais exagerados (ver [[Chefe - Marretão]]). |
| **Formas** | Silhuetas simples e fáceis de ler de longe. Poucos detalhes pequenos; volumes grandes e claros. |
| **Cores** | Saturadas e com contraste. Cada personagem tem 1 cor de destaque forte e 2 ou 3 de apoio. |
| **Texturas** | Pintadas à mão, com sombra e luz suaves já na textura. Nada de fotorrealismo, poros ou sujeira realista. |
| **Contorno** | Leve, só para destacar a silhueta (feito no jogo). Na imagem de referência, sem contorno preto grosso. |
| **Materiais** | Pouco brilho: tecido e pele foscos; metal com reflexo simples. |
| **Luz do jogo** | Noite azulada, com luz quente de fogo e neon. Bloom leve. |

## Paleta
- **Kaze:** verde-água / ciano (destaque), preto e cinza-chumbo (roupa), pele morena clara.
- **Gangue da Brasa:** vermelho e amarelo (destaque), preto e couro marrom.
- **Cidade:** azul-noite, concreto acinzentado, laranja do fogo, rosa e ciano do neon.

## Prompt-base (cole antes de qualquer prompt de imagem)
Funciona melhor para imagem para 3D: corpo inteiro, uma pessoa só, vista de frente, pose em A ou em T, fundo liso e luz uniforme. Geradores de imagem costumam entender melhor em inglês.

```text
Stylized 3D hero shooter game character, single character only, full body visible from head to feet, front view, symmetrical A-pose with arms slightly away from the body, standing straight, neutral expression, slightly exaggerated proportions, bold saturated colors, hand-painted textures with soft baked shading, clean readable silhouette, simple large shapes, matte materials, soft even studio lighting, no strong shadows, plain light gray background, centered, no props on the ground, no text, no logos, no watermark.
```

Depois do bloco, descreva o personagem. Para pose em T, troque "A-pose with arms slightly away from the body" por "T-pose with arms straight out to the sides".

**Dicas para imagem para 3D**
- Uma vista por imagem (só a frente). Se o site aceitar várias vistas, gere a de costas com o mesmo prompt trocando "front view" por "back view".
- Nada cobrindo o corpo: capas longas, cabelo comprido solto e objetos na frente do corpo dão malha ruim.
- Armas grandes: gerar à parte como objeto, e prender na mão depois, dá resultado melhor.
- Gere 4 a 8 variações e escolha a de silhueta mais limpa.

## Exportar o modelo do site de imagem para 3D
Configuração padrão para todos os personagens:
- **Formato:** FBX
- **Preset:** **Mixamo**
- **Textura:** **2k** (4k pesa demais no navegador)
- **Tamanho:** em metros, com **altura (H) de 1,75 m** para heróis. O Marretão usa 2,3 m.
- **Nome do arquivo:** `kaze_v1.fbx`, `marretao_v1.fbx`… (troque o nome gerado pelo site)

Depois: subir o FBX no Mixamo, rigar, baixar as animações e converter para GLB (passo a passo em [[Assets e licenças - Capítulo 1#Caminho da arte 3D (passo a passo)]]).

## Onde salvar
| O quê | Onde |
|---|---|
| Imagem de referência usada para gerar o modelo | `04 Produção/arte/conceito/kaze/` |
| FBX exportado do site (modelo-fonte, sem animação) | `04 Produção/arte/modelos-fonte/kaze/kaze_v1.fbx` |
| FBX com rig e animações baixados do Mixamo | `04 Produção/arte/animacoes/kaze/` |
| GLB final que o jogo carrega | `jogo/public/assets/modelos/kaze.glb` |

Mesma estrutura para os outros personagens (`marretao/`, `capanga_atirador/`, `capanga_taco/`, `senhor/`). Esses arquivos são grandes: use o Git LFS para `04 Produção/arte/` (ver [[Plano de produção - Capítulo 1#5. Onde fica cada coisa]]).

## Prompt do Kaze (para quadrinhos e novas versões)
```text
[prompt-base] A young Brazilian wind ninja hero named Kaze, early twenties, lean athletic build, light brown skin, short messy black hair, determined calm eyes. Dark charcoal tactical ninja outfit with teal / cyan accents, a short teal scarf tied around the neck (the long scarf is added later in the game), fingerless gloves, light armor plates on the forearms and shins, compact jetpack on the back with teal glowing vents, utility belt, sneakers built for running on rooftops. Empty hands.
```

Relacionado: [[Assets e licenças - Capítulo 1]], [[Chefe - Marretão]], [[Plano de produção - Capítulo 1]]
