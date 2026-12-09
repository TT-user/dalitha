// Preenche a arte com os dados de window.ARTE (injetados pelo scripts/render.mjs ou colados no fim do HTML para testar).
(async () => {
  const A = window.ARTE || {};
  const $ = (id) => document.getElementById(id);
  const put = (id, v) => { const el = $(id); if (!el) return; if (v === undefined || v === null || v === '') el.classList.add('vazio'); else el.textContent = v; };
  put('titulo', A.titulo); put('subtitulo', A.subtitulo); put('preco', A.preco ? 'R$ ' + A.preco : '');
  put('de', A.precoDe ? 'de R$ ' + A.precoDe : ''); put('estoque', A.estoque); put('rodape', A.rodape ?? 'Pix à vista ou 3x sem juros acima de R$ 60');
  put('ctaTxt', A.cta ?? 'Chama no WhatsApp'); put('handle', A.handle); put('faixa', A.faixa);
  const selo = $('selo'); if (selo) { if (A.selo) { selo.textContent = A.selo; } else selo.classList.add('vazio'); }
  if (!A.precoDe && $('por')) $('por').classList.add('vazio');
  const lista = $('itens');
  if (lista) { if (Array.isArray(A.itens) && A.itens.length) lista.innerHTML = A.itens.map(() => '<li></li>').join(''), [...lista.children].forEach((li, i) => (li.textContent = A.itens[i])); else lista.classList.add('vazio'); }
  const img = $('img'); if (img && A.imagem) img.src = A.imagem; else if (img) img.classList.add('vazio');
  // título cabe em no máximo 2 linhas: diminui a fonte até caber
  const t = $('titulo');
  if (t && !t.classList.contains('vazio')) { await document.fonts.ready; let s = parseFloat(getComputedStyle(t).fontSize); const lh = () => parseFloat(getComputedStyle(t).lineHeight);
    while (t.scrollHeight > lh() * 2 + 4 && s > 40) { s -= 4; t.style.fontSize = s + 'px'; } }
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  document.body.dataset.pronto = '1';
})();
