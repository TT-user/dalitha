// GET /api/estoque — público: quantas unidades de cada produto já foram vendidas.
// Não expõe custos nem o histórico de vendas.
import { P } from '../catalogo-dados.js';
import { configurado, listarVendas, vendidos } from './_db.js';

const PM = Object.fromEntries(P.map((p) => [p.id, p]));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
  if (!configurado()) return res.status(200).json({ ok: false, vend: {} });
  try {
    const vendas = await listarVendas();
    return res.status(200).json({ ok: true, vend: vendidos(vendas, PM) });
  } catch {
    return res.status(200).json({ ok: false, vend: {} });
  }
}
