---
tags: [producao, prompts, assets, capitulo-1]
atualizado: 2026-12-02
---
# Prompt: baixar assets grátis (céu, sons, UI, fontes)

Cole no Claude Code CLI.

```text
Baixar assets grátis que faltam no Capítulo 1 (pasta jogo/public/assets/). Só fontes CC0 ou OFL, nada pago. Não mexa no código do jogo. Use scripts Python salvos em "04 Produção/arte/scripts/" e registre cada arquivo (origem, autor, licença, link) em jogo/public/assets/LICENCAS.md. Faça um commit no final.

1. Céu noturno: pela API do Poly Haven (api.polyhaven.com), baixe o HDRI "moonless_golf" em 2K .hdr para texturas/ceu_noite.hdr. Se não existir, use o HDRI noturno mais escuro da categoria "night" com céu limpo. Converta também uma versão .jpg equirretangular de 2048x1024 para fundo (texturas/ceu_noite.jpg).

2. Kenney (kenney.nl, CC0): baixe Crosshair Pack, UI Pack, Interface Sounds, Impact Sounds, Sci-fi Sounds e Digital Audio. Copie só o que o jogo usa:
   - ui/mira/: 3 miras finas e 1 marcador de acerto em PNG branco (o jogo pinta a cor).
   - ui/botoes/: botão, painel e slider em cinza neutro (recolorir no jogo).
   - audio/sfx/: hover, clique, voltar, virar quadro (Interface Sounds); passos em concreto e metal, pulo, aterrissagem, acerto, dano (Impact Sounds); jetpack ligar/manter/desligar e escudo ativar/bloquear/acabar (Sci-fi Sounds e Digital Audio). Converta tudo para .ogg 44,1 kHz mono e nomeie em português (ex.: sfx_jetpack_loop.ogg).

3. Tiros, recarga, cápsula, arma vazia, explosão, marretada e investida: procure em pacotes CC0 (Kenney, OpenGameArt filtrado por CC0, ou Sonniss GDC Bundle, que é livre de royalties). Registre a licença exata. Converta para .ogg.

4. Ambiente: vento, cidade à noite, fogo crepitando e sirene distante, CC0 (OpenGameArt ou Freesound com filtro CC0). Loops de 20 a 60 s, .ogg.

5. Fontes Bangers, Bebas Neue e Inter (Google Fonts, OFL) em .woff2 para fontes/.

6. Liste no terminal o que foi baixado, o que não achou e o tamanho total.
```

Relacionado: [[Checklist de assets - Capítulo 1]], [[Assets e licenças - Capítulo 1]]
