---
name: imagens-dalitha
description: Use para criar qualquer imagem de venda ou de marca da Dalitha (post, story, status do WhatsApp, card de kit, banner, prompt de IA): aplica a identidade visual, escolhe a persona e gera o PNG pronto pelos modelos.
---

# Imagens da Dalitha

Padrão de desenvolvimento de imagens da loja Dalitha (make e beleza, achadinhos de R$ 10 e kits de presente).
Toda arte sai daqui: mesma cara, uma persona por arte, verdade nos preços e no estoque.

## Antes de criar (leia na ordem)
1. `references/personas.md`: escolha **uma** persona para a arte. Se o pedido não disser, escolha pela tabela de resumo (produto + data do calendário).
2. `references/conversao.md`: pegue o gancho, o selo e o CTA da persona; confira o calendário.
3. `references/identidade-visual.md`: cores, fontes, logo, estilo da foto.
4. `references/formatos.md`: tamanho e zonas seguras do canal.
5. Para cena com IA: `references/prompts-ia.md`.

## Dados verdadeiros
- Preço, nome e fabricante: `shared/catalogo-dados.js` (fonte única do catálogo).
- Estoque: painel (`https://dalitha-loja.vercel.app/api/estoque` mostra o que foi vendido e o que entrou). Se não der para conferir hoje, **não** coloque número de unidades; use "Monte já o seu", "Novidade", ou deixe vazio.
- Imagem do produto, nesta ordem: a foto real já tratada em `shared/fotos/` (kits k3, k4, k7 e k8 em 09/12/2026, 800×600); senão o original em `materiais/fotos-reais/`; senão o desenho 2D em `materiais/desenhos-2d/produtos/` ou `kits/` (PNG com fundo transparente). O k8 (Kit Natalino Trio Perfumado) não tem desenho: use a foto `shared/fotos/k8.webp`. Nunca produto inventado por IA.
- Instagram da loja: `@oi.dalitha` (campo `handle`; os contatos ficam em `loja/js/contato.js`). Loja no ar: `dalitha-loja.vercel.app`.

## Gerar o PNG
Modelos em `templates/` (HTML + `base.css` + `arte.js`), dados em JSON:

| Modelo | Tamanho | Para |
|---|---|---|
| `post-oferta` | 1080×1350 | um produto no feed / card do grupo |
| `story-oferta` | 1080×1920 | story, status do WhatsApp, capa de Reels |
| `kit-presente` | 1080×1350 | kits, com a lista do que vem dentro |

Campos do JSON (todos opcionais, o que ficar vazio some da arte):
`titulo`, `subtitulo`, `preco` ("29,90"), `precoDe` (só se o preço antigo for real), `selo` ("R$10", "Até R$30", "NOVO"), `faixa`, `estoque`, `itens` (lista, só no kit), `imagem` (caminho a partir da raiz ou https), `cta` (padrão "Chama no WhatsApp"), `rodape` (padrão "Pix à vista ou 3x sem juros acima de R$ 60"), `handle`, `persona` (anotação, não aparece).
Exemplos prontos em `templates/exemplos/*.json` (e o PNG de cada um ao lado).

Comando, na raiz do projeto:
```bash
npm run arte -- post-oferta materiais/artes/2026-12-09-feed-gloss-bia.json materiais/artes/2026-12-09-feed-gloss-bia.png
```
Primeira vez na máquina: `npm i -D playwright && npx playwright install chromium` (ou `CHROME_PATH=/caminho/do/chrome`).
Sem o caminho de saída, salva em `materiais/artes/AAAA-MM-DD-<modelo>-<nome-do-json>.png`.

Depois de gerar, **abra o PNG e olhe** (Read na imagem): título em até 2 linhas, nada cortado, preço legível, nada nas zonas seguras do story.

## Modelo novo
Copie o modelo mais parecido, mantenha `<main id="arte">` com largura e altura fixas, `base.css` e `arte.js`, e os mesmos ids (`titulo`, `subtitulo`, `preco`, `de`, `por`, `estoque`, `rodape`, `ctaTxt`, `handle`, `faixa`, `selo`, `itens`, `img`). Só cores e fontes da marca (variáveis no `base.css`).

## Entrega
- Salve PNG + JSON com o mesmo nome em `materiais/artes/` (`AAAA-MM-DD-canal-tema-persona`).
- Passe pelo `references/checklist.md`.
- Para campanha de uma data, entregue o trio: post (feed) + story + texto da legenda/status curto com o mesmo gancho.

## Nunca
- Escassez ou "de/por" falsos, depoimento ou avaliação inventados.
- Promessa de resultado de pele, antes e depois, "clareia manchas".
- Criança ou adolescente maquiada; rosto de pessoa real sem autorização.
- Fundo escuro, fontes fora da marca, mais de uma oferta por arte.
