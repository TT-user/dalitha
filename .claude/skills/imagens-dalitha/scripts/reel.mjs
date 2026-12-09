// Monta um vídeo de Reels / status do WhatsApp (MP4 1080x1920, H.264, 30 qps, sem áudio) a partir de
// artes 9:16 já geradas pelo modelo story-oferta. Cada arte fica alguns segundos com um zoom lento e
// passa para a seguinte com fusão; abertura e fechamento são cartões da marca desenhados aqui.
// A música entra no próprio Instagram (biblioteca licenciada); no status, o vídeo vai mudo mesmo.
//
// Uso (na raiz do projeto):
//   node .claude/skills/imagens-dalitha/scripts/reel.mjs <saida.mp4> <arte1.png> [arte2.png ...]
//        [--abre "Título|linha"] [--fecha "Título|linha|linha"] [--tempo 2.5]
//
// Codifica no Chrome (WebCodecs) e monta o MP4 com o mp4-muxer (MIT), baixado do jsDelivr na hora.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else pos.push(args[i]); }
const [saida, ...artes] = pos;
if (!saida || !artes.length) {
  console.error('Uso: node reel.mjs <saida.mp4> <arte1.png> [arte2.png ...] [--abre "Título|linha"] [--fecha "Título|linha"] [--tempo 2.5]');
  process.exit(1);
}
const b64 = (f) => fs.readFileSync(f).toString('base64');
for (const f of artes) if (!fs.existsSync(f)) { console.error('Arte não encontrada: ' + f); process.exit(1); }
const dados = {
  imgs: artes.map((f) => 'data:image/png;base64,' + b64(f)),
  baloo: b64(path.join(SKILL, 'assets/fontes/baloo-2-latin-800-normal.woff2')),
  nunito: b64(path.join(SKILL, 'assets/fontes/nunito-latin-700-normal.woff2')),
  logo: 'data:image/svg+xml;base64,' + b64(path.join(SKILL, 'assets/logo.svg')),
  tempo: Number(opt.tempo || 2.5),
  abre: opt.abre || '', fecha: opt.fecha || '',
};

let chromium, soCore = false;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('playwright-core')); soCore = true; }
const CHROMES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
const exe = process.env.CHROME_PATH || (soCore ? CHROMES.find((c) => fs.existsSync(c)) : undefined);

// O codificador de vídeo do navegador só existe em página "segura": localhost serve.
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>reel</title>'); }).listen(0);
const browser = await chromium.launch({ executablePath: exe });
try {
  const page = await browser.newPage();
  await page.goto('http://localhost:' + srv.address().port + '/');
  await page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.js' });
  const res = await page.evaluate(async (d) => {
    const W = 1080, H = 1920, QPS = 30, FUSAO = 0.4;
    for (const [nome, peso, dado] of [['Baloo 2', '800', d.baloo], ['Nunito', '700', d.nunito]]) {
      document.fonts.add(await new FontFace(nome, `url(data:font/woff2;base64,${dado})`, { weight: peso }).load());
    }
    const carrega = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
    const artes = await Promise.all(d.imgs.map(carrega));
    const logo = await carrega(d.logo);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');

    const brilho = (x, y, s, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); };
    const cabe = (txt, fonte, px, max) => { do { g.font = `${fonte.replace('PX', px)}`; px -= 4; } while (g.measureText(txt).width > max && px > 30); };
    // Cartão da marca (abertura e fechamento): texto no meio da tela, longe das bordas que o Reels cobre.
    const cartao = (linhas) => () => {
      const fundo = g.createLinearGradient(0, 0, 0, H); fundo.addColorStop(0, '#FFFFFF'); fundo.addColorStop(1, '#FFF4F8');
      g.fillStyle = fundo; g.fillRect(0, 0, W, H);
      g.fillStyle = '#FFC6DD'; g.beginPath(); g.arc(W / 2, 930, 360, 0, Math.PI * 2); g.fill();
      const lw = 520, lh = lw * 804 / 4006.4; g.drawImage(logo, (W - lw) / 2, 420, lw, lh);
      brilho(190, 640, 44, '#F2B23A'); brilho(900, 760, 30, '#F0187A'); brilho(210, 1330, 34, '#F2B23A'); brilho(880, 1250, 50, '#F2B23A');
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = '#5B0B37'; cabe(linhas[0], '800 PXpx "Baloo 2"', 124, 900); g.fillText(linhas[0], W / 2, 960);
      linhas.slice(1).forEach((l, i) => { g.fillStyle = i === 0 ? '#F0187A' : '#B0245F'; cabe(l, '700 PXpx Nunito', i === 0 ? 56 : 44, 900); g.fillText(l, W / 2, 1080 + i * 82); });
    };
    const cenas = [];
    if (d.abre) cenas.push({ desenha: cartao(d.abre.split('|')), dur: 1.8 });
    for (const a of artes) cenas.push({ img: a, dur: d.tempo });
    if (d.fecha) cenas.push({ desenha: cartao(d.fecha.split('|')), dur: 2.6 });
    const total = cenas.reduce((t, s) => t + s.dur, 0);

    const pinta = (cena, t, alfa) => {
      const k = 1 + 0.045 * Math.min(1, t / cena.dur); // zoom lento
      g.save(); g.globalAlpha = alfa; g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-W / 2, -H / 2);
      if (cena.img) g.drawImage(cena.img, 0, 0, W, H); else cena.desenha();
      g.restore();
    };
    const quadro = (t) => {
      let ini = 0, i = 0;
      while (i < cenas.length - 1 && t >= ini + cenas[i].dur) { ini += cenas[i].dur; i++; }
      const tl = t - ini;
      g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      pinta(cenas[i], tl, 1);
      if (i < cenas.length - 1 && tl > cenas[i].dur - FUSAO) pinta(cenas[i + 1], 0, (tl - (cenas[i].dur - FUSAO)) / FUSAO);
    };

    const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: QPS }, fastStart: 'in-memory' });
    let falha = null;
    const enc = new VideoEncoder({ output: (pedaco, meta) => muxer.addVideoChunk(pedaco, meta), error: (e) => { falha = e; } });
    enc.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 6_000_000, framerate: QPS, avc: { format: 'avc' } });
    const n = Math.round(total * QPS);
    for (let f = 0; f < n; f++) {
      quadro(f / QPS);
      const vf = new VideoFrame(c, { timestamp: Math.round(f * 1e6 / QPS), duration: Math.round(1e6 / QPS) });
      enc.encode(vf, { keyFrame: f % (QPS * 2) === 0 });
      vf.close();
      if (falha) throw falha;
      while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5));
    }
    await enc.flush(); muxer.finalize();
    const buf = new Uint8Array(muxer.target.buffer);
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return { b64: btoa(s), total, quadros: n };
  }, dados);
  fs.mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
  fs.writeFileSync(saida, Buffer.from(res.b64, 'base64'));
  console.log(`Vídeo salvo em ${saida} (${res.total.toFixed(1)} s, ${res.quadros} quadros, ${(fs.statSync(saida).size / 1048576).toFixed(1)} MB)`);
} finally {
  await browser.close(); srv.close();
}
