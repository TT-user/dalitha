// /api/painel — área da equipe (precisa do cabeçalho x-senha = PAINEL_SENHA).
// GET: custos + vendas + entradas e ajustes + produtos cadastrados no painel + lista de e-mails.
// POST {acao}: 'venda' (padrão: dá baixa) · 'entrada' (chegou mercadoria) · 'ajuste' (perda, brinde, contagem)
//              · 'produto' (cadastra produto novo) · 'editar' (muda um produto cadastrado no painel).
// DELETE ?id=: desfaz uma venda · DELETE ?mov=: desfaz uma entrada ou um ajuste · DELETE ?email=: tira da lista.
// Os custos ficam só aqui no servidor e no painel: nunca vão para a loja.
import crypto from 'node:crypto';
import { P, K } from '../catalogo-dados.js';
import {
  configurado, redis, listarVendas, listarMovimentos, listarNovos, listarEmails, catalogo, vendidos, movidos, estoque,
  CHAVE_VENDAS, CHAVE_MOVS, CHAVE_PRODUTOS, CHAVE_CUSTOS, CHAVE_FOTOS, CHAVE_EMAILS,
} from './_db.js';

// Custo real por unidade (atacado + frete rateado), da planilha de 07/12/2026. É o custo de partida:
// depois de uma entrada de mercadoria, o custo do produto vira o custo médio (ver custoMedio).
const CUSTOS = {
  p: {
    p1: 4.05, p2: 9.14, p3: 6.26, p4: 4.88, p5: 6.64, p6: 6.04, p7: 6.43, p8: 6.53, p9: 5.53,
    p10: 4.42, p11: 6.53, p12: 6.53, p13: 8.15, p14: 10.14, p15: 10.14, p16: 10.86, p17: 8.53,
    p18: 7.04, p19: 7.04, p20: 8.76, p21: 8.76, p22: 8.76, p23: 8.76, p24: 6.21, p25: 6.15,
  },
  // embalagens dos kits. pvc (sacola transparente com alça e laço, a das fotos de 08/12) é ESTIMATIVA
  // igual à kraft: troque pelo custo real quando souber.
  emb: { eco: 1.5, kraft: 2.5, vip: 3.5, pvc: 2.5 },
  invest: 2036.95, // investimento total do lote de 07/12 (produtos + frete); as entradas somam em cima
};

const KM = Object.fromEntries(K.map((k) => [k.id, k]));
const PAGAMENTOS = ['Pix', 'Cartão', 'Dinheiro'];
const MOTIVOS = { perda: 'Perda', brinde: 'Brinde', contagem: 'Contagem' };
const ARTES = { make: 'gloss', skin: 'serum', corpo: 'splash', acess: 'esponja' }; // desenho enquanto não há foto
const CORES = ['#f0187a', '#ff7eb3', '#f2b23a', '#8fcbef', '#9fdcb0', '#c8a2ea', '#ff9a3c', '#f5a08a'];
const FOTO_MAX = 400000; // caracteres do data URL (~290 KB de imagem); o painel reduz a foto antes de mandar
const r2 = (v) => Math.round(v * 100) / 100;
const moeda = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');

function autorizado(req) {
  const certa = process.env.PAINEL_SENHA || '';
  const enviada = String(req.headers['x-senha'] || '');
  if (!certa || !enviada) return false;
  const a = crypto.createHash('sha256').update(certa).digest();
  const b = crypto.createHash('sha256').update(enviada).digest();
  return crypto.timingSafeEqual(a, b);
}

// Texto digitado no painel: sem < > " ` nem caracteres de controle, espaços juntos e com limite.
const limpo = (s, max) => String(s ?? '').replace(/[<>"`\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const fotoValida = (f) => typeof f === 'string' && f.length <= FOTO_MAX && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(f);

// Custo médio de cada produto, refazendo a história em ordem de tempo: venda e ajuste tiram ou põem
// peças pelo custo do momento; entrada mistura o custo novo com o das peças que ainda estão na prateleira.
function custoMedio(PM, custosNovos, vendas, movs) {
  const est = {}, med = {};
  for (const [id, p] of Object.entries(PM)) {
    est[id] = p.est || 0;
    med[id] = p.novo ? (custosNovos[id] ?? 0) : (CUSTOS.p[id] ?? 0);
  }
  const ev = [...vendas.map((v) => ({ t: Number(v.t) || 0, v })), ...movs.map((m) => ({ t: Number(m.t) || 0, m }))]
    .sort((a, b) => a.t - b.t);
  for (const e of ev) {
    if (e.v) {
      for (const [id, n] of Object.entries(e.v.itens || {})) if (id in est && Number.isInteger(n)) est[id] -= n;
      continue;
    }
    const m = e.m;
    if (!(m.ref in est) || !Number.isInteger(m.q)) continue;
    if (m.tipo === 'entrada' && m.q > 0 && Number.isFinite(m.custo)) {
      const s = Math.max(0, est[m.ref]);
      med[m.ref] = (s * med[m.ref] + m.q * m.custo) / (s + m.q);
    }
    est[m.ref] += m.q;
  }
  return Object.fromEntries(Object.entries(med).map(([id, c]) => [id, Math.round(c * 10000) / 10000]));
}

async function estado() {
  const [vendas, movs, novos, cn, emails] = await Promise.all([
    listarVendas(), listarMovimentos(), listarNovos(), redis('HGETALL', CHAVE_CUSTOS), listarEmails(),
  ]);
  const custosNovos = {};
  for (let i = 0; i < (cn || []).length; i += 2) {
    const v = Number(cn[i + 1]);
    if (Number.isFinite(v)) custosNovos[cn[i]] = v;
  }
  const { lista, PM } = catalogo(P, novos);
  const vend = vendidos(vendas, PM);
  const { ent, mov } = movidos(movs, PM);
  const med = custoMedio(PM, custosNovos, vendas, movs);
  const entrou = movs.reduce((t, m) => t + (m.tipo === 'entrada' && PM[m.ref] && m.q > 0 && Number.isFinite(m.custo) ? m.q * m.custo : 0), 0);
  return {
    PM, med, movs, disp: estoque(PM, vend, mov),
    resposta: {
      custos: { p: med, emb: CUSTOS.emb, invest: r2(CUSTOS.invest + entrou), lote: CUSTOS.invest },
      vendas, vend, movs, mov, ent, novos: lista.filter((p) => p.novo),
      emails: emails.map((e) => ({ email: e.id, t: Number(e.t) || 0, origem: e.origem || '' })).sort((a, b) => b.t - a.t),
    },
  };
}

function montarVenda(b, { PM, med }) {
  const q = Number(b.q);
  if (!Number.isInteger(q) || q < 1 || q > 50) return { erro: 'Quantidade inválida.' };
  const pg = PAGAMENTOS.includes(b.pg) ? b.pg : 'Pix';
  if (b.tipo === 'p') {
    const p = PM[b.ref];
    if (!p) return { erro: 'Produto inválido.' };
    return { desc: `${q}× #${p.n} ${p.nome}`, tipo: 'p', ref: p.id, q, itens: { [p.id]: q },
      valor: r2(p.preco * q), custo: r2((med[p.id] || 0) * q), pg };
  }
  if (b.tipo === 'k') {
    const k = KM[b.ref];
    if (!k) return { erro: 'Kit inválido.' };
    const sel = Array.isArray(b.sel) ? b.sel : [];
    if (sel.length !== k.slots.length || sel.some((id, i) => !k.slots[i][1].includes(id))) return { erro: 'Escolha do kit inválida.' };
    const itens = {};
    let custo = k.emb ? CUSTOS.emb[k.emb] : 0;
    for (const id of sel) { itens[id] = (itens[id] || 0) + q; custo += med[id] || 0; }
    const escolhas = sel.map((id, j) => (k.slots[j][1].length > 1 ? PM[id].curto : null)).filter(Boolean);
    return { desc: `${q}× ${k.nome}${escolhas.length ? ' (' + escolhas.join(' · ') + ')' : ''}`, tipo: 'k', ref: k.id, q, itens,
      valor: r2(k.preco * q), custo: r2(custo * q), pg };
  }
  return { erro: 'Tipo de venda inválido.' };
}

function montarEntrada(b, { PM }) {
  const p = PM[b.ref];
  if (!p) return { erro: 'Escolha o produto que chegou.' };
  const q = Number(b.q);
  if (!Number.isInteger(q) || q < 1 || q > 999) return { erro: 'Quantidade inválida (de 1 a 999).' };
  const custo = Number(b.custo);
  if (!Number.isFinite(custo) || custo <= 0 || custo > 1000) return { erro: 'Custo por unidade inválido.' };
  return { tipo: 'entrada', ref: p.id, q, custo: r2(custo), obs: limpo(b.obs, 120),
    desc: `+${q} #${p.n} ${p.nome} · ${moeda(r2(custo))} cada` };
}

function montarAjuste(b, { PM, disp, med }) {
  const p = PM[b.ref];
  if (!p) return { erro: 'Escolha o produto.' };
  const motivo = String(b.motivo || '');
  if (!MOTIVOS[motivo]) return { erro: 'Escolha o motivo do ajuste.' };
  const tem = disp[p.id] || 0;
  let q, contado;
  if (motivo === 'contagem') {
    contado = Number(b.contado);
    if (!Number.isInteger(contado) || contado < 0 || contado > 9999) return { erro: 'Quantidade contada inválida.' };
    q = contado - tem;
    if (q === 0) return { erro: `A contagem bate com o sistema (${tem}). Nada para ajustar.` };
  } else {
    const n = Number(b.q);
    if (!Number.isInteger(n) || n < 1 || n > 999) return { erro: 'Quantidade inválida.' };
    if (n > tem) return { erro: `Só há ${tem} em estoque de #${p.n} ${p.nome}.`, status: 409 };
    q = -n;
  }
  return { tipo: 'ajuste', ref: p.id, q, motivo, ...(contado !== undefined && { contado }), custo: r2(med[p.id] || 0),
    obs: limpo(b.obs, 120),
    desc: `${q > 0 ? '+' : '−'}${Math.abs(q)} #${p.n} ${p.nome} · ${MOTIVOS[motivo]}${contado !== undefined ? ` (contou ${contado})` : ''}` };
}

function dadosProduto(b) {
  const nome = limpo(b.nome, 60), marca = limpo(b.marca, 40), d = limpo(b.d, 400);
  const tags = (Array.isArray(b.tags) ? b.tags : String(b.tags || '').split(','))
    .map((t) => limpo(t, 24)).filter(Boolean).slice(0, 4);
  if (nome.length < 2) return { erro: 'Escreva o nome do produto.' };
  if (!ARTES[b.cat]) return { erro: 'Escolha a categoria.' };
  const preco = Number(b.preco);
  if (!Number.isFinite(preco) || preco <= 0 || preco > 1000) return { erro: 'Preço de venda inválido.' };
  return { nome, marca, cat: b.cat, preco: r2(preco), d, tags };
}

async function criarProduto(b, { PM }) {
  const d = dadosProduto(b);
  if (d.erro) return d;
  const custo = Number(b.custo);
  if (!Number.isFinite(custo) || custo <= 0 || custo > 1000) return { erro: 'Custo por unidade inválido.' };
  const q = Number(b.q ?? 0);
  if (!Number.isInteger(q) || q < 0 || q > 999) return { erro: 'Quantidade que chegou inválida (de 0 a 999).' };
  if (b.foto && !fotoValida(b.foto)) return { erro: 'A foto não deu certo. Tente outra.' };
  const agora = Date.now();
  let n = Math.max(0, ...Object.values(PM).map((p) => Number(p.n) || 0)) + 1, id = null;
  for (let i = 0; i < 20; i++, n++) { // dois cadastros ao mesmo tempo: o HSETNX garante um número para cada
    const rec = { n, ...d, art: ARTES[d.cat], cor: CORES[n % CORES.length], foto: b.foto ? agora : null, ativo: b.ativo !== false, t: agora };
    if (await redis('HSETNX', CHAVE_PRODUTOS, 'p' + n, JSON.stringify(rec))) { id = 'p' + n; break; }
  }
  if (!id) return { erro: 'Não deu para cadastrar agora. Tente de novo.' };
  await redis('HSET', CHAVE_CUSTOS, id, String(r2(custo)));
  if (b.foto) await redis('HSET', CHAVE_FOTOS, id, b.foto);
  if (q > 0) {
    await redis('HSET', CHAVE_MOVS, crypto.randomUUID(), JSON.stringify({
      tipo: 'entrada', ref: id, q, custo: r2(custo), obs: 'Cadastro do produto',
      desc: `+${q} #${n} ${d.nome} · ${moeda(r2(custo))} cada`, t: agora,
    }));
  }
  return { id };
}

async function editarProduto(b, { PM }) {
  const p = PM[b.ref];
  if (!p || !p.novo) return { erro: 'Só dá para editar produto cadastrado no painel.' };
  const d = dadosProduto(b);
  if (d.erro) return d;
  const rec = { n: p.n, ...d, art: ARTES[d.cat], cor: p.cor || CORES[p.n % CORES.length], foto: p.foto || null,
    ativo: b.ativo !== false, t: p.t || Date.now(), editado: Date.now() };
  if (b.foto) {
    if (!fotoValida(b.foto)) return { erro: 'A foto não deu certo. Tente outra.' };
    await redis('HSET', CHAVE_FOTOS, p.id, b.foto);
    rec.foto = Date.now();
  } else if (b.semFoto) {
    await redis('HDEL', CHAVE_FOTOS, p.id);
    rec.foto = null;
  }
  await redis('HSET', CHAVE_PRODUTOS, p.id, JSON.stringify(rec));
  return { id: p.id };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.PAINEL_SENHA) return res.status(503).json({ erro: 'Falta definir a senha do painel (PAINEL_SENHA) na Vercel.' });
  if (!autorizado(req)) return res.status(401).json({ erro: 'Senha incorreta.' });
  if (!configurado()) return res.status(503).json({ erro: 'O banco de dados (Upstash Redis) ainda não foi conectado na Vercel.' });
  try {
    if (req.method === 'GET') return res.status(200).json((await estado()).resposta);
    if (req.method === 'POST') {
      const corpo = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const acao = corpo.acao || 'venda';
      const s = await estado();
      if (acao === 'venda') {
        const venda = montarVenda(corpo, s);
        if (venda.erro) return res.status(400).json(venda);
        for (const [id, n] of Object.entries(venda.itens)) {
          if ((s.disp[id] || 0) < n) return res.status(409).json({ erro: `Sem estoque suficiente de #${s.PM[id].n} ${s.PM[id].nome}.` });
        }
        await redis('HSET', CHAVE_VENDAS, crypto.randomUUID(), JSON.stringify({ ...venda, t: Date.now() }));
        return res.status(200).json((await estado()).resposta);
      }
      if (acao === 'entrada' || acao === 'ajuste') {
        const mv = acao === 'entrada' ? montarEntrada(corpo, s) : montarAjuste(corpo, s);
        if (mv.erro) return res.status(mv.status || 400).json({ erro: mv.erro });
        await redis('HSET', CHAVE_MOVS, crypto.randomUUID(), JSON.stringify({ ...mv, t: Date.now() }));
        return res.status(200).json((await estado()).resposta);
      }
      if (acao === 'produto' || acao === 'editar') {
        const r = acao === 'produto' ? await criarProduto(corpo, s) : await editarProduto(corpo, s);
        if (r.erro) return res.status(400).json({ erro: r.erro });
        return res.status(200).json({ ...(await estado()).resposta, produto: r.id });
      }
      return res.status(400).json({ erro: 'Ação inválida.' });
    }
    if (req.method === 'DELETE') {
      const q = req.query || {};
      if (q.email !== undefined) { // quem pediu para sair da lista
        const email = String(q.email).trim().toLowerCase();
        if (!email || email.length > 200) return res.status(400).json({ erro: 'E-mail inválido.' });
        await redis('HDEL', CHAVE_EMAILS, email);
        return res.status(200).json((await estado()).resposta);
      }
      if (q.mov !== undefined) {
        const id = String(q.mov);
        if (!/^[\w-]{8,64}$/.test(id)) return res.status(400).json({ erro: 'Lançamento inválido.' });
        const s = await estado();
        const m = s.movs.find((x) => x.id === id);
        if (!m) return res.status(404).json({ erro: 'Esse lançamento já tinha sido desfeito.' });
        if (m.q > 0 && s.PM[m.ref] && (s.disp[m.ref] || 0) - m.q < 0) {
          return res.status(409).json({ erro: 'Não dá para desfazer: parte dessas peças já saiu em venda ou ajuste. Se a conta está errada, faça um ajuste de contagem.' });
        }
        await redis('HDEL', CHAVE_MOVS, id);
        return res.status(200).json((await estado()).resposta);
      }
      const id = String(q.id || '');
      if (!/^[\w-]{8,64}$/.test(id)) return res.status(400).json({ erro: 'Venda inválida.' });
      await redis('HDEL', CHAVE_VENDAS, id);
      return res.status(200).json((await estado()).resposta);
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ erro: 'Método não permitido.' });
  } catch {
    return res.status(500).json({ erro: 'Não deu para falar com o banco de dados. Tente de novo.' });
  }
}
