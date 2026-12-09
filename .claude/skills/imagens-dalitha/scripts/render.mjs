// Gera o PNG de uma arte da Dalitha a partir de um modelo HTML + um JSON de dados.
//
// Uso (na raiz do projeto):
//   node .claude/skills/imagens-dalitha/scripts/render.mjs <modelo> <dados.json> [saida.png]
//   modelo = post-oferta | story-oferta | kit-presente   (arquivos em templates/)
//
// Primeira vez:  npm i -D playwright  &&  npx playwright install chromium
// (ou aponte CHROME_PATH para um Chrome/Chromium já instalado)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [modelo, dadosArq, saidaArg] = process.argv.slice(2);
if (!modelo || !dadosArq) {
  console.error('Uso: node render.mjs <post-oferta|story-oferta|kit-presente> <dados.json> [saida.png]');
  process.exit(1);
}
const html = path.join(SKILL, 'templates', modelo.replace(/\.html$/, '') + '.html');
if (!fs.existsSync(html)) { console.error('Modelo não encontrado: ' + html); process.exit(1); }
const dados = JSON.parse(fs.readFileSync(dadosArq, 'utf8'));
// imagens: caminho relativo à pasta de onde o comando foi rodado (raiz do projeto) ou URL https
if (dados.imagem && !/^(https?:|data:|file:)/.test(dados.imagem)) {
  const abs = path.resolve(process.cwd(), dados.imagem);
  if (!fs.existsSync(abs)) { console.error('Imagem não encontrada: ' + abs); process.exit(1); }
  dados.imagem = pathToFileURL(abs).href;
}
const hoje = new Date(); const dd = (n) => String(n).padStart(2, '0');
const saida = saidaArg || path.join('materiais', 'artes', `${hoje.getFullYear()}-${dd(hoje.getMonth() + 1)}-${dd(hoje.getDate())}-${modelo}-${path.basename(dadosArq, '.json')}.png`);
fs.mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });

let chromium;
let soCore = false;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('playwright-core')); soCore = true; }
// O playwright-core não traz navegador: sem CHROME_PATH, usa o Chrome instalado (Windows, macOS ou Linux).
const CHROMES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
const exe = process.env.CHROME_PATH || (soCore ? CHROMES.find((c) => fs.existsSync(c)) : undefined);
const browser = await chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.addInitScript((d) => { window.ARTE = d; }, dados);
await page.goto(pathToFileURL(html).href);
await page.waitForSelector('body[data-pronto="1"]', { timeout: 15000 });
const arte = await page.$('#arte');
await arte.screenshot({ path: saida });
await browser.close();
console.log('Arte salva em ' + saida);
