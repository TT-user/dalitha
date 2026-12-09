// Rodapé da loja, o mesmo em todas as páginas: marca, links de atendimento, QR code do Instagram
// (e das outras redes que estiverem preenchidas em js/contato.js) e a linha de baixo.
// Precisa da biblioteca qrcode-generator carregada antes e do logo no topo da página (.top .logo).
import { CONTATO, linkInstagram, linkWhats } from './contato.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ICON = {
  insta: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#f0187a" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="#f0187a" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="#f0187a"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.46" fill="none" stroke="#f0187a" stroke-width="2" stroke-linecap="round"/><path d="M14 3c.6 2.6 2.4 4.2 5 4.4" fill="none" stroke="#f0187a" stroke-width="2" stroke-linecap="round"/></svg>',
  whats: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" fill="none" stroke="#f0187a" stroke-width="2" stroke-linejoin="round"/></svg>',
};

const simbolo = () => { const s = document.querySelector('.top .logo .sym'); return s ? s.innerHTML : ''; };

// QR code em SVG, framboesa sobre branco, com o símbolo da Dalitha no meio (correção de erro alta).
export function qrSvg(text) {
  if (typeof qrcode !== 'function') return '';
  try {
    const q = qrcode(0, 'H'); q.addData(text); q.make();
    const n = q.getModuleCount(), m = 2, S = n + 2 * m; let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    const h = Math.round(S * 0.24), x = (S - h) / 2;
    return `<svg viewBox="0 0 ${S} ${S}" aria-hidden="true"><rect width="${S}" height="${S}" fill="#fff"/><path d="${d}" fill="#5b0b37"/><rect x="${x - 1}" y="${x - 1}" width="${h + 2}" height="${h + 2}" rx="2" fill="#fff"/><svg x="${x}" y="${x}" width="${h}" height="${h}" viewBox="0 -18 100 108">${simbolo()}</svg></svg>`;
  } catch { return ''; }
}

// As redes que têm endereço preenchido, na ordem em que aparecem.
export function redes() {
  const r = [];
  if (CONTATO.instagram) r.push({ u: linkInstagram(), ic: 'insta', t: 'Instagram', s: '@' + CONTATO.instagram, d: 'Aponte a câmera e siga a gente' });
  if (CONTATO.whats) r.push({ u: linkWhats('Oi! Vim pelo site da Dalitha.'), ic: 'whats', t: 'WhatsApp', s: 'Fale com a gente', d: 'Aponte a câmera e chame' });
  if (CONTATO.tiktok) r.push({ u: 'https://www.tiktok.com/@' + encodeURIComponent(CONTATO.tiktok), ic: 'tiktok', t: 'TikTok', s: '@' + CONTATO.tiktok, d: 'Aponte a câmera e siga' });
  if (CONTATO.grupo && /^https:\/\//.test(CONTATO.grupo)) r.push({ u: CONTATO.grupo, ic: 'whats', t: 'Grupo VIP', s: 'Ofertas no WhatsApp', d: 'Aponte a câmera e entre' });
  return r;
}

export const cartaoQr = (i) => {
  const code = qrSvg(i.u);
  return `<a class="qr" href="${esc(i.u)}" target="_blank" rel="noopener">${code ? `<span class="code">${code}</span>` : ''}<b>${ICON[i.ic]}${i.t}</b><small>${esc(i.s)}</small>${code ? `<small class="qd">${i.d}</small>` : ''}</a>`;
};

const A = '/atendimento/';
export function montarRodape(el, nota = '') {
  if (!el) return;
  const logo = document.querySelector('.top .logo');
  const rs = redes();
  el.innerHTML = `
  <div class="fgrid">
    <div class="fbrand">
      <a class="logo" href="/" aria-label="Dalitha, página inicial">${logo ? logo.innerHTML : 'Dalitha'}</a>
      <p>Achadinhos de beleza a partir de R$ 10, escolhidos com carinho para você se cuidar todos os dias.</p>
      ${CONTATO.cidade ? `<p class="fcid">${esc(CONTATO.cidade)}</p>` : ''}
    </div>
    <nav class="fcol" aria-label="Compre tranquila">
      <h3>Compre tranquila</h3>
      <ul>
        <li><a href="${A}#como-comprar">Como comprar</a></li>
        <li><a href="${A}#pagamento">Pagamento</a></li>
        <li><a href="${A}#entrega">Entrega e retirada</a></li>
        <li><a href="${A}#trocas">Trocas e devoluções</a></li>
        <li><a href="${A}#cuidados">Cuidados com os produtos</a></li>
        <li><a href="${A}#privacidade">Privacidade</a></li>
      </ul>
    </nav>
    <nav class="fcol" aria-label="Navegue">
      <h3>Navegue</h3>
      <ul>
        <li><a href="/#vitrine" data-c="all">Vitrine</a></li>
        <li><a href="/#kits" data-c="kits">Kits de presente</a></li>
        <li><a href="/#nossa-historia">Nossa história</a></li>
        <li><a href="${A}#contato">Fale com a gente</a></li>
      </ul>
    </nav>
    ${rs.length ? `<div class="fsoc" style="--n:${rs.length}"><h3>Siga a Dalitha</h3><div class="qrs">${rs.map(cartaoQr).join('')}</div></div>` : ''}
  </div>
  <div class="fbar"><span>© ${new Date().getFullYear()} Dalitha · make &amp; beleza</span><span id="foot">${esc(nota)}</span></div>`;
}
