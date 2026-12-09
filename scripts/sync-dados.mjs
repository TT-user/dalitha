// Copia shared/catalogo-dados.js (fonte única de produtos, preços, estoque inicial e kits) para a loja e o painel.
// Rode depois de qualquer mudança:  npm run sync
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fonte = path.join(raiz, 'shared', 'catalogo-dados.js');
for (const destino of ['loja', 'painel']) {
  fs.copyFileSync(fonte, path.join(raiz, destino, 'catalogo-dados.js'));
  console.log(`ok → ${destino}/catalogo-dados.js`);
}
