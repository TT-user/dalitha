# Dalitha · make & beleza — briefing do projeto

Loja de maquiagem, skincare e body splash no estilo "loja de R$ 10", tocada pelo Matheus com a irmã.
São **duas aplicações** que usam **o mesmo banco** (Upstash Redis):

| App | Pasta | Quem usa | O que faz |
|---|---|---|---|
| **Loja** (catálogo) | `loja/` | clientes | vitrine dos 25 produtos e 7 kits, busca, categorias, sacolinha que monta o pedido no WhatsApp, história da marca, rodapé com QR codes. Mostra o estoque ao vivo (`GET /api/estoque`). |
| **Painel** (controle) | `painel/` | Matheus + irmã, com senha | resumo, planilha ao vivo (custo × venda × estoque), produtos, kits por sacola, dar baixa, desfazer venda, exportar CSV (`/api/painel`). |

Estoque atual = estoque inicial − vendas. As vendas ficam no Redis, no hash `dalitha:vendas`.

## Estrutura
```
CLAUDE.md                 este briefing
package.json              scripts: dev:loja, dev:painel, sync
shared/catalogo-dados.js  FONTE ÚNICA: produtos, preços de venda, estoque inicial, kits, embalagens
loja/                     index.html · catalogo-dados.js (cópia) · api/estoque.js · api/_db.js · favicon.svg · og.png
painel/                   index.html · catalogo-dados.js (cópia) · api/painel.js (CUSTOS aqui) · api/_db.js · favicon.svg
scripts/dev-local.mjs     servidor local com Redis em memória (sem Vercel)
scripts/sync-dados.mjs    copia shared/catalogo-dados.js para loja/ e painel/
prompts/                  prompts prontos para as próximas etapas (um por frente)
materiais/                marca, desenhos 2D, versões do claude.ai, planilha, PDF do fornecedor, textos, fotos reais
```

## Rodar local (Node 20+)
```
npm run dev:loja      # http://localhost:3000
npm run dev:painel    # http://localhost:3001  (senha local: teste)
```
Rodando os dois juntos, eles dividem o mesmo banco em memória: venda no painel baixa o estoque da loja.

## Regras de negócio
- **Dados**: edite só `shared/catalogo-dados.js` e rode `npm run sync`. Ids `p1`…`p25` e `k1`…`k7` não podem mudar (as vendas referenciam esses ids).
- **Estoque inicial**: lote de 07/12/2026, 317 unidades (`materiais/fornecedor/`).
- **Preço de venda**: cenário conservador da planilha do fornecedor (o otimista está no PDF).
- **Custo**: custo real por unidade com frete rateado. Fica **só** em `painel/api/painel.js` → `CUSTOS`. Nunca mandar custo para a loja nem para o navegador de clientes. Investimento do lote: R$ 2.036,95.
- **Kits**: o custo inclui a embalagem (celofane R$ 1,50 · kraft R$ 2,50 · caixa VIP R$ 3,50). Nos kits com opção (pó, body splash, sérum, bruma), a escolha define qual produto sai do estoque.
- **Venda** (valor no hash): `{desc, tipo:'p'|'k', ref, q, itens:{p1:2,...}, valor, custo, pg, t}`. O servidor recalcula valor e custo e recusa com 409 se faltar estoque.
- **Senha do painel**: variável `PAINEL_SENHA` (o navegador manda no cabeçalho `x-senha` e guarda no localStorage). O valor fica fora do git: no .env.local desta pasta e na Vercel.

## Publicar na Vercel
Um repositório, **dois projetos** na Vercel:
1. Projeto `dalitha` → Root Directory `loja/` (sem framework, sem build).
2. Projeto `dalitha-painel` → Root Directory `painel/` + variável `PAINEL_SENHA`.
3. Storage → **Upstash for Redis** (grátis) → conectar o **mesmo** banco aos dois projetos (`KV_REST_API_URL`, `KV_REST_API_TOKEN`).
4. Repositório **privado** (o painel tem os custos).
Depois: domínio próprio na loja e o painel em subdomínio (ex.: `painel.dominio.com.br`).

## Identidade visual
- Cores: Rosa Thalyssa `#F0187A` (principal) · Rosa Dila `#B0245F` · Rosa Alícia `#FFC6DD` · Dourado `#F2B23A` · Framboesa `#5B0B37` (texto) · Algodão-doce `#FFF4F8` · Amarelo `#FFE27A` (faixas de rolar).
- Fontes: Baloo 2 (títulos) + Nunito (textos).
- **Fundo branco**, rosa só nos detalhes. Sem modo escuro (o Matheus achou escuro demais).
- Menus que rolam para o lado ficam numa faixa amarela com setinha, para a cliente saber que dá para arrastar.
- Produtos e kits desenhados em 2D (SVG gerado no `index.html`), até entrarem as fotos reais.
- Mobile primeiro (tela de 390 px), áreas de toque com 44 px ou mais.
- Textos e marca completos em `materiais/textos/textos-da-marca.md`.

## Convenções de código
- HTML, CSS e JS puros, sem build. Um `index.html` por app; funções Node (ESM) em `api/`.
- Interface em português do Brasil.
- Tudo o que vem da API vai para a tela escapado (`esc()`) ou por `textContent`.
- Antes de entregar uma mudança, teste com `npm run dev:loja` e `npm run dev:painel`.

## Pendências
- [ ] Número do WhatsApp da loja, @ do Instagram, @ do TikTok e link do grupo → constantes no topo do script de `loja/index.html` (`WHATS`, `INSTAGRAM`, `TIKTOK`, `GRUPO_WHATS`). Os QR codes do rodapé aparecem sozinhos quando preenchidos.
- [ ] `og:image` com URL absoluta depois do domínio (prévia do link no WhatsApp).
- [ ] Fotos reais no lugar dos desenhos (`materiais/fotos-reais/`).
- [ ] Importar as vendas anotadas na planilha (`materiais/planilha/`) e/ou no controle do claude.ai para o Redis.
- [ ] Domínio próprio + painel em subdomínio.

## Versões atuais no claude.ai (antes da Vercel)
- Catálogo: https://claude.ai/artifact/Goj8UtXJr1hvedXF2q344Y
- Controle: https://claude.ai/artifact/N1tfBuUqt29J7iub4N2T1x
- Cópias do HTML em `materiais/artefatos-claude-ai/`.
