// GET /api/estoque — público: vendas e entradas/ajustes por produto, e os produtos cadastrados no painel
// que estão à mostra. Não expõe custos nem o histórico.
import { P } from '../catalogo-dados.js';
import { configurado, listarVendas, listarMovimentos, listarNovos, catalogo, vendidos, movidos, publico } from './_db.js';

const vazio = { ok: false, vend: {}, mov: {}, novos: [] };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
  if (!configurado()) return res.status(200).json(vazio);
  try {
    const [vendas, movs, novos] = await Promise.all([listarVendas(), listarMovimentos(), listarNovos()]);
    const { lista, PM } = catalogo(P, novos);
    return res.status(200).json({
      ok: true,
      vend: vendidos(vendas, PM),
      mov: movidos(movs, PM).mov,
      novos: lista.filter((p) => p.novo && p.ativo !== false).map(publico),
    });
  } catch {
    return res.status(200).json(vazio);
  }
}
