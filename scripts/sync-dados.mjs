// Copia os arquivos de fonte única para a loja e o painel (cada um é um projeto separado na Vercel
// e só enxerga a própria pasta). Rode depois de qualquer mudança:  npm run sync
//   shared/catalogo-dados.js → <app>/catalogo-dados.js   (produtos, preços, estoque inicial, kits)
//   shared/api/_db.js        → <app>/api/_db.js          (banco e contas de estoque)
//   shared/api/foto.js       → <app>/api/foto.js         (foto dos produtos cadastrados no painel)
//   shared/fotos/*           → <app>/fotos/              (fotos reais dos kits e produtos)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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
    // o painel só mostra miniatura: leva a de 360 px dos produtos e as dos kits, não a de 720
    const serve = destino === 'painel' ? (f) => !/-720\.webp$/.test(f) : () => true;
    fs.mkdirSync(path.join(raiz, destino, 'fotos'), { recursive: true });
    const lista = fs.readdirSync(fotos).filter(serve);
    for (const f of lista) fs.copyFileSync(path.join(fotos, f), path.join(raiz, destino, 'fotos', f));
    console.log(`ok → ${destino}/fotos/ (${lista.length} arquivos)`);
  }
}

// Coerência de preço: kit nunca mais caro que os mesmos produtos avulsos (na opção mais barata).
// Regra da loja: soma dos avulsos menos R$ 0,10, com a embalagem de brinde (pode ser menos, nunca mais).
const { P, K } = await import(pathToFileURL(path.join(raiz, 'shared', 'catalogo-dados.js')).href);
const PM = Object.fromEntries(P.map((p) => [p.id, p]));
const moeda = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');
const fora = K.map((k) => ({ k, soma: k.slots.reduce((t, s) => t + Math.min(...s[1].map((id) => PM[id].preco)), 0) }))
  .filter(({ k, soma }) => k.preco > soma - 0.1 + 1e-9);
if (fora.length) {
  console.warn('\nATENÇÃO: kit acima da regra (soma dos avulsos menos R$ 0,10):');
  for (const { k, soma } of fora) console.warn(`  ${k.id} ${k.nome}: ${moeda(k.preco)}; avulsos somam ${moeda(soma)} → no máximo ${moeda(soma - 0.1)}`);
} else {
  console.log('preços dos kits: ok (nenhum acima dos produtos avulsos)');
}
