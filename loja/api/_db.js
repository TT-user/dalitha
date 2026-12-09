// Acesso ao Upstash Redis pela API REST (sem dependências).
// A Vercel cria estas variáveis ao conectar o Upstash Redis ao projeto.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const CHAVE_VENDAS = 'dalitha:vendas';

export const configurado = () => Boolean(URL_ && TOKEN);

export async function redis(...args) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || `Redis HTTP ${r.status}`);
  return j.result;
}

export async function listarVendas() {
  const plano = (await redis('HGETALL', CHAVE_VENDAS)) || [];
  const vendas = [];
  for (let i = 0; i < plano.length; i += 2) {
    try { vendas.push({ ...JSON.parse(plano[i + 1]), id: plano[i] }); } catch {}
  }
  return vendas;
}

export function vendidos(vendas, PM) {
  const m = {};
  for (const v of vendas) {
    const it = v && v.itens;
    if (!it || typeof it !== 'object') continue;
    for (const [id, n] of Object.entries(it)) {
      if (PM[id] && Number.isInteger(n) && n > 0) m[id] = (m[id] || 0) + n;
    }
  }
  return m;
}
