// GET /api/foto?id=p26&v=<versão> — foto de um produto cadastrado no painel.
// Pública: é a mesma foto da vitrine. Com `v`, o navegador e a Vercel guardam para sempre
// (foto nova = versão nova = endereço novo).
// FONTE: shared/api/foto.js. Edite aqui e rode `npm run sync`.
import { configurado, redis, CHAVE_FOTOS } from './_db.js';

export default async function handler(req, res) {
  const q = req.query || {};
  const id = String(q.id || '');
  const fim = (c) => { res.statusCode = c; res.setHeader('Cache-Control', 'no-store'); res.end(); };
  if (!/^p\d{1,4}$/.test(id) || !configurado()) return fim(404);
  try {
    const d = await redis('HGET', CHAVE_FOTOS, id);
    const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/.exec(d || '');
    if (!m) return fim(404);
    res.statusCode = 200;
    res.setHeader('Content-Type', m[1]);
    res.setHeader('Cache-Control', q.v ? 'public, max-age=31536000, immutable' : 'public, max-age=60');
    res.end(Buffer.from(m[2], 'base64'));
  } catch {
    fim(502);
  }
}
