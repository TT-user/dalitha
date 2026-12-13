// POST /api/contato — guarda o e-mail de quem pediu para receber novidades (pop-up de saída da loja).
// O e-mail é o campo do hash: mandar de novo não duplica nem apaga a data do primeiro pedido.
// A lista nunca sai por aqui: só o painel (com senha) lê.
import { configurado, redis, CHAVE_EMAILS } from './_db.js';

const EMAIL = /^[^\s@<>"'`,;]{1,64}@[^\s@<>"'`,;]{1,190}\.[a-z]{2,24}$/i;
const ORIGENS = ['popup-saida'];
const LIMITE = 50000; // trava contra robô enchendo o banco grátis

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ erro: 'Método não permitido.' }); }
  if (!configurado()) return res.status(503).json({ erro: 'Não deu para salvar agora. Tenta de novo mais tarde?' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch { b = {}; } }
  b = b || {};
  if (b.site) return res.status(200).json({ ok: true }); // campo escondido: só robô preenche; finge que deu certo
  const email = String(b.email || '').trim().toLowerCase();
  if (email.length > 200 || !EMAIL.test(email)) return res.status(400).json({ erro: 'Confere o e-mail? Parece que faltou alguma coisa.' });
  const origem = ORIGENS.includes(b.origem) ? b.origem : 'site';
  try {
    if ((await redis('HLEN', CHAVE_EMAILS)) >= LIMITE) return res.status(503).json({ erro: 'Não deu para salvar agora. Tenta de novo mais tarde?' });
    await redis('HSETNX', CHAVE_EMAILS, email, JSON.stringify({
      t: Date.now(), origem, consentimento: 'Quero receber novidades e achadinhos da Dalitha por e-mail',
    }));
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({ erro: 'Não deu para salvar agora. Tenta de novo?' });
  }
}
