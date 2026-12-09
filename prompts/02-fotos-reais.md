# 02 · Trocar os desenhos pelas fotos reais

Leia o CLAUDE.md. Coloquei as fotos em `materiais/fotos-reais/` (nomes `p01.jpg`…`p25.jpg`, `k1.jpg`…`k7.jpg`).

1. Otimize cada foto (WebP, ~800 px, quadrada para produto e 4:3 para kit) e salve em `loja/fotos/`.
2. Adicione um campo `foto` em `shared/catalogo-dados.js` para cada item que tiver foto e rode `npm run sync`.
3. Na loja, mostre a foto no card, no detalhe e na sacolinha. Onde não houver foto, mantenha o desenho 2D.
4. Use a primeira foto de produto também na miniatura do painel.
5. Não mude o visual: fundo branco, cards com borda rosa, preço em Rosa Thalyssa.
