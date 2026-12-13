// Acesso ao Upstash Redis pela API REST (sem dependências) e as contas de estoque que a loja e o painel dividem.
// FONTE: shared/api/_db.js. Edite aqui e rode `npm run sync`, que copia para loja/api/ e painel/api/.
// A Vercel cria as variáveis abaixo ao conectar o Upstash Redis ao projeto.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const CHAVE_VENDAS = 'dalitha:vendas';       // vendas (baixa no painel)
export const CHAVE_MOVS = 'dalitha:movimentos';     // entradas de mercadoria e ajustes (perda, brinde, contagem)
export const CHAVE_PRODUTOS = 'dalitha:produtos';   // produtos cadastrados no painel (sem custo)
export const CHAVE_CUSTOS = 'dalitha:custos';       // custo de cadastro dos produtos novos: só o painel lê
export const CHAVE_FOTOS = 'dalitha:fotos';         // foto de cada produto novo (data URL), servida por /api/foto
export const CHAVE_EMAILS = 'dalitha:emails';       // lista de e-mails do pop-up da loja (campo = e-mail): só o painel lê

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

// Lê um hash cujos valores são JSON. O campo do hash vira o `id` de cada registro.
async function lerHash(chave) {
  const plano = (await redis('HGETALL', chave)) || [];
  const lista = [];
  for (let i = 0; i < plano.length; i += 2) {
    try {
      const o = JSON.parse(plano[i + 1]);
      if (o && typeof o === 'object') lista.push({ ...o, id: plano[i] });
    } catch {}
  }
  return lista;
}
export const listarVendas = () => lerHash(CHAVE_VENDAS);
export const listarMovimentos = () => lerHash(CHAVE_MOVS);
export const listarNovos = () => lerHash(CHAVE_PRODUTOS);
export const listarEmails = () => lerHash(CHAVE_EMAILS);

// Junta os produtos do código (P, lote de 07/12/2026) com os cadastrados no painel.
// Os do painel começam com estoque 0: o que eles têm vem das entradas.
export function catalogo(P, novos) {
  const lista = P.slice();
  for (const n of novos) {
    if (!/^p\d{1,4}$/.test(n.id) || P.some((p) => p.id === n.id)) continue;
    lista.push({ ...n, est: 0, novo: true });
  }
  return { lista, PM: Object.fromEntries(lista.map((p) => [p.id, p])) };
}

// Unidades vendidas de cada produto (kits já vêm abertos em `itens`).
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

// Entradas e ajustes por produto: `ent` = unidades que entraram, `mov` = saldo (entradas ± ajustes).
export function movidos(movs, PM) {
  const ent = {}, mov = {};
  for (const m of movs) {
    if (!m || !PM[m.ref] || !Number.isInteger(m.q) || m.q === 0) continue;
    mov[m.ref] = (mov[m.ref] || 0) + m.q;
    if (m.tipo === 'entrada' && m.q > 0) ent[m.ref] = (ent[m.ref] || 0) + m.q;
  }
  return { ent, mov };
}

// Estoque atual = inicial + entradas − vendas ± ajustes.
export function estoque(PM, vend, mov) {
  const e = {};
  for (const id of Object.keys(PM)) e[id] = (PM[id].est || 0) + (mov[id] || 0) - (vend[id] || 0);
  return e;
}

// O que a loja pode ver de um produto cadastrado no painel. Custo nunca entra aqui.
export const publico = (p) => ({
  id: p.id, n: p.n, nome: p.nome, marca: p.marca, cat: p.cat, preco: p.preco,
  d: p.d || '', tags: Array.isArray(p.tags) ? p.tags : [], art: p.art, cor: p.cor, foto: p.foto || null,
});
