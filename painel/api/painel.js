// /api/painel — área da equipe (precisa do cabeçalho x-senha = PAINEL_SENHA).
// GET: custos + vendas · POST: registra uma venda (dá baixa) · DELETE ?id=: desfaz uma venda.
// Os custos ficam só aqui no servidor: nunca vão para o navegador de clientes.
import crypto from 'node:crypto';
import { P, K } from '../catalogo-dados.js';
import { configurado, redis, listarVendas, vendidos, CHAVE_VENDAS } from './_db.js';

// Custo real por unidade (atacado + frete rateado), da planilha de 07/12/2026.
const CUSTOS = {
  p: {
    p1: 4.05, p2: 9.14, p3: 6.26, p4: 4.88, p5: 6.64, p6: 6.04, p7: 6.43, p8: 6.53, p9: 5.53,
    p10: 4.42, p11: 6.53, p12: 6.53, p13: 8.15, p14: 10.14, p15: 10.14, p16: 10.86, p17: 8.53,
    p18: 7.04, p19: 7.04, p20: 8.76, p21: 8.76, p22: 8.76, p23: 8.76, p24: 6.21, p25: 6.15,
  },
  emb: { eco: 1.5, kraft: 2.5, vip: 3.5 }, // embalagens dos kits
  invest: 2036.95, // investimento total do lote (produtos + frete)
};

const PM = Object.fromEntries(P.map((p) => [p.id, p]));
const KM = Object.fromEntries(K.map((k) => [k.id, k]));
const PAGAMENTOS = ['Pix', 'Cartão', 'Dinheiro'];
const r2 = (v) => Math.round(v * 100) / 100;

function autorizado(req) {
  const certa = process.env.PAINEL_SENHA || '';
  const enviada = String(req.headers['x-senha'] || '');
  if (!certa || !enviada) return false;
  const a = crypto.createHash('sha256').update(certa).digest();
  const b = crypto.createHash('sha256').update(enviada).digest();
  return crypto.timingSafeEqual(a, b);
}

function montarVenda(b) {
  const q = Number(b.q);
  if (!Number.isInteger(q) || q < 1 || q > 50) return { erro: 'Quantidade inválida.' };
  const pg = PAGAMENTOS.includes(b.pg) ? b.pg : 'Pix';
  if (b.tipo === 'p') {
    const p = PM[b.ref];
    if (!p) return { erro: 'Produto inválido.' };
    return { desc: `${q}× #${p.n} ${p.nome}`, tipo: 'p', ref: p.id, q, itens: { [p.id]: q },
      valor: r2(p.preco * q), custo: r2(CUSTOS.p[p.id] * q), pg };
  }
  if (b.tipo === 'k') {
    const k = KM[b.ref];
    if (!k) return { erro: 'Kit inválido.' };
    const sel = Array.isArray(b.sel) ? b.sel : [];
    if (sel.length !== k.slots.length || sel.some((id, i) => !k.slots[i][1].includes(id))) return { erro: 'Escolha do kit inválida.' };
    const itens = {};
    let custo = k.emb ? CUSTOS.emb[k.emb] : 0;
    for (const id of sel) { itens[id] = (itens[id] || 0) + q; custo += CUSTOS.p[id]; }
    const escolhas = sel.map((id, j) => (k.slots[j][1].length > 1 ? PM[id].curto : null)).filter(Boolean);
    return { desc: `${q}× ${k.nome}${escolhas.length ? ' (' + escolhas.join(' · ') + ')' : ''}`, tipo: 'k', ref: k.id, q, itens,
      valor: r2(k.preco * q), custo: r2(custo * q), pg };
  }
  return { erro: 'Tipo de venda inválido.' };
}

async function estado() {
  const vendas = await listarVendas();
  return { custos: CUSTOS, vendas, vend: vendidos(vendas, PM) };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.PAINEL_SENHA) return res.status(503).json({ erro: 'Falta definir a senha do painel (PAINEL_SENHA) na Vercel.' });
  if (!autorizado(req)) return res.status(401).json({ erro: 'Senha incorreta.' });
  if (!configurado()) return res.status(503).json({ erro: 'O banco de dados (Upstash Redis) ainda não foi conectado na Vercel.' });
  try {
    if (req.method === 'GET') return res.status(200).json(await estado());
    if (req.method === 'POST') {
      const corpo = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const venda = montarVenda(corpo);
      if (venda.erro) return res.status(400).json(venda);
      const atual = await estado();
      for (const [id, n] of Object.entries(venda.itens)) {
        if (PM[id].est - (atual.vend[id] || 0) < n) return res.status(409).json({ erro: `Sem estoque suficiente de #${PM[id].n} ${PM[id].nome}.` });
      }
      await redis('HSET', CHAVE_VENDAS, crypto.randomUUID(), JSON.stringify({ ...venda, t: Date.now() }));
      return res.status(200).json(await estado());
    }
    if (req.method === 'DELETE') {
      const id = String((req.query && req.query.id) || '');
      if (!/^[\w-]{8,64}$/.test(id)) return res.status(400).json({ erro: 'Venda inválida.' });
      await redis('HDEL', CHAVE_VENDAS, id);
      return res.status(200).json(await estado());
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ erro: 'Método não permitido.' });
  } catch {
    return res.status(500).json({ erro: 'Não deu para falar com o banco de dados. Tente de novo.' });
  }
}
