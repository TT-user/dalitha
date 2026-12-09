// Copia os arquivos de fonte única para a loja e o painel (cada um é um projeto separado na Vercel
// e só enxerga a própria pasta). Rode depois de qualquer mudança:  npm run sync
//   shared/catalogo-dados.js → <app>/catalogo-dados.js   (produtos, preços, estoque inicial, kits)
//   shared/api/_db.js        → <app>/api/_db.js          (banco e contas de estoque)
//   shared/api/foto.js       → <app>/api/foto.js         (foto dos produtos cadastrados no painel)
//   shared/fotos/*           → <app>/fotos/              (fotos reais dos kits e produtos)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arquivos = [
  ['shared/catalogo-dados.js', 'catalogo-dados.js'],
  ['shared/api/_db.js', 'api/_db.js'],
  ['shared/api/foto.js', 'api/foto.js'],
];
for (const destino of ['loja', 'painel']) {
  for (const [de, para] of arquivos) {
    fs.copyFileSync(path.join(raiz, de), path.join(raiz, destino, para));
    console.log(`ok → ${destino}/${para}`);
  }
  const fotos = path.join(raiz, 'shared', 'fotos');
  if (fs.existsSync(fotos)) {
    fs.rmSync(path.join(raiz, destino, 'fotos'), { recursive: true, force: true }); // foto apagada em shared some daqui também
    fs.cpSync(fotos, path.join(raiz, destino, 'fotos'), { recursive: true });
    console.log(`ok → ${destino}/fotos/ (${fs.readdirSync(fotos).length} arquivos)`);
  }
}
