# Prompts para IA de imagem (ChatGPT, Gemini, Midjourney, Flux)

Use IA **só para ambientação** (cenas, mãos, penteadeira, presentes, fundos). O produto vendido entra depois por cima, como foto real ou desenho 2D da marca, para não enganar a cliente.

## Estrutura do prompt (sempre nesta ordem, em inglês)
1. **Tipo de imagem** (editorial beauty photo, flat lay, 3D icon…)
2. **Cena e sujeito** (o que aparece, ação, mãos/pessoa adulta)
3. **Objetos** (props da marca: laço de cetim rosa, coroa dourada pequena, pétalas, papel de seda)
4. **Espaço livre** para o produto e o texto (ex.: "empty space in the center for a product", "clean top third for text")
5. **Paleta da marca** com hex
6. **Luz e câmera**
7. **Clima**
8. **Restrições** (no text, no logos, no brand names, adults only)
9. **Proporção**

## Bloco fixo da marca (cole no fim de todo prompt)
```
Palette: white #FFFFFF, cotton-candy #FFF4F8, baby pink #FFC6DD, vivid pink #F0187A, deep rose #B0245F, gold accents #F2B23A. Soft natural daylight, gentle glow, clean and airy, feminine "princess" aesthetic, high detail, realistic textures. No text, no letters, no logos, no brand names. Adults only.
```

## Modelos por uso

**Fundo de oferta (produto entra depois)**
```
Editorial product backdrop, glossy pastel-pink vanity table seen from slightly above, empty round spot in the center for a product, small gold crown, satin pink ribbon and a few rose petals at the edges, soft bokeh. [bloco fixo] Aspect ratio 4:5.
```

**Ana · momento de autocuidado**
```
Cozy evening self-care moment, close-up of an adult woman's hands (30s, natural nails) resting on a soft pink towel next to a lit candle, empty space on the right for a body splash bottle, warm sunset light through a window. [bloco fixo] Aspect ratio 9:16.
```

**Carla e Rafael · presente pronto**
```
Flat lay of a wrapped gift scene on white: kraft gift bag with pink tissue paper and satin bow, small gift tag without text, gold confetti, empty space in the center for a makeup kit. [bloco fixo] Aspect ratio 4:5.
```

**Bia e Larissa · energia de achadinho**
```
Playful beauty flat lay on white with pastel pink shapes, scattered glitter and gold sparkle stars, empty space in the center for a lip gloss, bright even light, trendy social-media look. [bloco fixo] Aspect ratio 1:1.
```

**Juliana · rotina de pele**
```
Minimal skincare routine scene, three empty numbered pedestals in pastel pink on a white bathroom counter, eucalyptus sprig, water droplets, morning daylight, space for three products. [bloco fixo] Aspect ratio 4:5.
```

**Patrícia · bolsa**
```
Top-down flat lay of an open pastel pink makeup pouch on a white desk next to a phone and keys, empty slots for small products, natural office daylight. [bloco fixo] Aspect ratio 4:5.
```

**Três gerações (marca, institucional)**
```
Soft editorial beauty photograph, top-down close-up of three hands from three generations (an elderly woman, a young woman and a baby, the baby only holding the women's fingers, no makeup on the baby) resting together on a glossy pastel-pink vanity, small gold crown and rose petals. [bloco fixo] Aspect ratio 4:5.
```

## Negativos úteis (se a ferramenta aceitar)
`text, watermark, logo, brand name, dark background, neon, harsh shadows, distorted hands, extra fingers, child wearing makeup, before and after`

## Depois de gerar
1. Confira mãos, dedos e reflexos. Refaça se algo estiver estranho.
2. Salve em `materiais/ia/` com o prompt no nome do JSON ao lado.
3. Monte a arte final pelo modelo HTML (imagem de IA como fundo, produto real por cima), não escrevendo texto pela IA.
