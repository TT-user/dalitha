// Servidor local para testar sem a Vercel: serve uma pasta (loja ou painel), roda as funções /api
// e, se ninguém estiver usando a porta 8079, sobe um "Redis de mentira" em memória.
// Uso:  node scripts/dev-local.mjs loja 3000     |     node scripts/dev-local.mjs painel 3001
// Rodando os dois ao mesmo tempo, eles compartilham o mesmo banco em memória (como na Vercel).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pasta = process.argv[2] || 'loja';
const porta = Number(process.argv[3] || (pasta === 'painel' ? 3001 : 3000));
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', pasta);
// Senha e outras variáveis locais: .env.local na raiz do projeto (fora do git). Sem ele, a senha é "teste".
const envLocal = path.resolve(RAIZ, '..', '.env.local');
let senhaDoArquivo = false;
if (fs.existsSync(envLocal)) {
  for (const linha of fs.readFileSync(envLocal, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(linha);
    if (m && !process.env[m[1]]) { process.env[m[1]] = m[2]; if (m[1] === 'PAINEL_SENHA') senhaDoArquivo = true; }
  }
}
process.env.KV_REST_API_URL ||= 'http://127.0.0.1:8079';
process.env.KV_REST_API_TOKEN ||= 'local';
process.env.PAINEL_SENHA ||= 'teste';

// Redis de mentira (só HSET, HSETNX, HGET, HGETALL e HDEL, que é o que a API usa)
const hashes = {};
const redis = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => (b += c));
  req.on('end', () => {
    const [cmd, key, ...a] = JSON.parse(b || '[]'); hashes[key] ??= {}; const h = hashes[key]; let result = null;
    if (cmd === 'HSET') { for (let i = 0; i < a.length; i += 2) h[a[i]] = a[i + 1]; result = 1; }
    else if (cmd === 'HSETNX') { result = a[0] in h ? 0 : ((h[a[0]] = a[1]), 1); }
    else if (cmd === 'HGET') result = h[a[0]] ?? null;
    else if (cmd === 'HLEN') result = Object.keys(h).length;
    else if (cmd === 'HGETALL') result = Object.entries(h).flat();
    else if (cmd === 'HDEL') result = a.filter((k) => delete h[k]).length;
    res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ result }));
  });
});
redis.on('error', () => {}); // porta ocupada = o outro servidor já subiu o banco
redis.listen(8079);

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css','.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://local');
  if (u.pathname.startsWith('/api/')) {
    const arq = path.join(RAIZ, u.pathname + '.js');
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq)) { res.statusCode = 404; return res.end('{}'); }
    let b = ''; for await (const c of req) b += c;
    req.query = Object.fromEntries(u.searchParams); req.body = b ? JSON.parse(b) : undefined;
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
    const mod = await import(pathToFileURL(arq).href);
    return mod.default(req, res);
  }
  let arq = path.join(RAIZ, decodeURIComponent(u.pathname));
  if (arq.startsWith(RAIZ) && fs.existsSync(arq) && fs.statSync(arq).isDirectory()) arq = path.join(arq, 'index.html'); // /atendimento/ → atendimento/index.html, como na Vercel
  if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.statusCode = 404; return res.end('404'); }
  res.setHeader('content-type', tipos[path.extname(arq)] || 'application/octet-stream');
  fs.createReadStream(arq).pipe(res);
}).listen(porta, () => console.log(`${pasta}: http://localhost:${porta}` + (pasta === 'painel' ? (senhaDoArquivo ? '  (senha: a do .env.local)' : `  (senha: ${process.env.PAINEL_SENHA})`) : '')));
