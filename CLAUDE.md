# Dalitha · make & beleza — briefing do projeto

Loja de maquiagem, skincare e body splash no estilo "loja de R$ 10", tocada pelo Matheus com a irmã.
São **duas aplicações** que usam **o mesmo banco** (Upstash Redis):

| App | Pasta | Quem usa | O que faz |
|---|---|---|---|
| **Loja** (catálogo) | `loja/` | clientes | vitrine dos produtos (os 25 do lote e os cadastrados no painel) e dos 7 kits, busca, categorias, sacolinha que monta o pedido no WhatsApp, história da marca, rodapé com QR codes. Mostra o estoque ao vivo (`GET /api/estoque`). |
| **Painel** (controle) | `painel/` | Matheus + irmã, com senha | resumo, planilha ao vivo (custo × venda × estoque), produtos, kits por sacola, dar baixa, desfazer venda, exportar CSV e, na aba **Entradas**, entrada de mercadoria, ajuste (perda, brinde, contagem errada) e cadastro de produto novo com foto (`/api/painel`). |

**Estoque atual = inicial + entradas − vendas ± ajustes.** A conta é a mesma na loja e no painel
(`estoque()` em `shared/api/_db.js`). No Redis:

| Hash | O que guarda | Quem lê |
|---|---|---|
| `dalitha:vendas` | vendas (baixa no painel) | loja e painel |
| `dalitha:movimentos` | entradas de mercadoria e ajustes | loja (só o saldo) e painel |
| `dalitha:produtos` | produtos cadastrados no painel, **sem custo** | loja e painel |
| `dalitha:custos` | custo de cadastro dos produtos novos | **só o painel** |
| `dalitha:fotos` | foto de cada produto novo (data URL, até ~290 KB) | `/api/foto` |

## Onde mora
- **Pasta:** `Desktop/Theatrum/interno/clientes/dalitha/` (desde 09/12/2026). O git da Theatrum ignora
  `interno/clientes/`, e tem de continuar assim: **o repositório da Theatrum é público e servido em
  usetheatrum.com.br**, e aqui há custos, senha e a planilha do fornecedor.
- **Git próprio:** remoto `github.com/TT-user/dalitha`. Em 09/12/2026 ele estava **público**: nada foi
  enviado. Só dê push depois de conferir que virou privado
  (`https://api.github.com/repos/TT-user/dalitha` sem login tem de dar 404).
- Para trabalhar na Dalitha, abra o VS Code **nesta pasta**, não na raiz da Theatrum: as regras de lá
  (push automático para `origin/main` da Theatrum, padrão de sites de cliente) não valem aqui.

## Estrutura
```
CLAUDE.md                 este briefing
package.json              scripts: dev:loja, dev:painel, sync
shared/                   FONTE ÚNICA (o sync copia para loja/ e painel/)
  catalogo-dados.js       produtos, preços de venda, estoque inicial, kits, embalagens
  api/_db.js              banco (Upstash REST) e as contas de estoque
  api/foto.js             GET /api/foto?id=p26&v=… (foto de produto cadastrado no painel)
  fotos/                  fotos reais já tratadas (kits: 800x600 WebP, 4:3)
loja/                     index.html · api/estoque.js · cópias do shared · favicon.svg · og.png
painel/                   index.html · api/painel.js (CUSTOS aqui) · cópias do shared · favicon.svg
scripts/dev-local.mjs     servidor local com Redis em memória (sem Vercel)
scripts/sync-dados.mjs    copia o shared/ para loja/ e painel/
prompts/                  prompts prontos para as próximas etapas (um por frente)
materiais/                marca, desenhos 2D, versões do claude.ai, planilha, PDF do fornecedor, textos, fotos reais
```

## Rodar local (Node 20+)
```
npm run dev:loja      # http://localhost:3000
npm run dev:painel    # http://localhost:3001  (senha local: teste)
```
Rodando os dois juntos, eles dividem o mesmo banco em memória: venda, entrada ou ajuste no painel
mudam o estoque da loja. O banco some quando o servidor para.

## Regras de negócio
- **Dados**: edite só o `shared/` e rode `npm run sync`. Ids `p1`…`p25` e `k1`…`k7` não podem mudar (as
  vendas referenciam esses ids). Produto cadastrado no painel ganha o próximo número (`p26`, `p27`…),
  dado pelo servidor com `HSETNX`; produto nunca é apagado, só sai da loja ("Mostrar na loja"), então
  número nenhum se repete.
- **Estoque inicial**: lote de 07/12/2026, 317 unidades (`materiais/fornecedor/`). Produto novo começa
  em 0 e o que ele tem vem das entradas (o cadastro já registra a primeira).
- **Preço de venda**: cenário conservador da planilha do fornecedor (o otimista está no PDF).
- **Custo**: custo real por unidade com frete rateado. O de partida fica **só** em
  `painel/api/painel.js` → `CUSTOS`. Depois de uma entrada, vale o **custo médio**: a entrada mistura o
  custo novo com o das peças que ainda estão na prateleira (`custoMedio()`, que refaz a história em
  ordem de tempo). Cada venda guarda o custo do momento. Nunca mandar custo para a loja nem para o
  navegador de clientes (`publico()` em `_db.js` é o que a loja vê de um produto novo).
- **Investimento**: lote de 07/12 (R$ 2.036,95) + todas as entradas (quantidade × custo).
- **Kits**: o custo inclui a embalagem (celofane R$ 1,50 · kraft R$ 2,50 · caixa VIP R$ 3,50). Nos kits
  com opção (pó, body splash, sérum, bruma), a escolha define qual produto sai do estoque.
- **Venda** (valor no hash): `{desc, tipo:'p'|'k', ref, q, itens:{p1:2,...}, valor, custo, pg, t}`. O
  servidor recalcula valor e custo e recusa com 409 se faltar estoque.
- **Movimento**: entrada `{tipo:'entrada', ref, q, custo, obs, desc, t}`; ajuste
  `{tipo:'ajuste', ref, q (negativo na perda e no brinde), motivo:'perda'|'brinde'|'contagem', contado?, custo, obs, desc, t}`.
  Na contagem o painel manda quantas a pessoa contou e o servidor calcula a diferença na hora.
  Desfazer uma entrada é recusado (409) se parte das peças já saiu.
- **Texto digitado no painel** chega ao servidor sem `< > " \``; na tela, loja e painel ainda escapam
  tudo que vem do banco (`prep()` + `esc()`), e a mensagem do WhatsApp desfaz o escape (`unesc()`).
- **Foto de produto novo**: o painel reduz no aparelho (quadrada, até 800 px, WebP ou JPEG) antes de
  mandar. `/api/foto` responde com `immutable` quando leva `v=` (foto nova = versão nova).
- **Senha do painel**: variável `PAINEL_SENHA` (o navegador manda no cabeçalho `x-senha` e guarda no localStorage). O valor fica fora do git: no .env.local desta pasta e na Vercel.

## Fotos reais
- Originais em `materiais/fotos-reais/` (`p01.jpg`…, `k1.jpg`…, ver o `LEIA-ME.md` de lá); a versão
  tratada vai para `shared/fotos/` e entra no catálogo pelo campo `foto` (ex.: `foto:'fotos/k3.webp'`).
- Kits com foto desde 09/12/2026: **k3, k4 e k7** (fotos de 08/12, recortadas em 4:3 pegando laço e
  produtos). Os outros continuam desenhados.
- Em `materiais/fotos-reais/a-confirmar/` estão três fotos de kits que **não batem com nenhum kit do
  catálogo** (ver Pendências).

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
- Produtos e kits desenhados em 2D (SVG gerado no `index.html`) até entrarem as fotos reais; produto
  novo sem foto ganha o desenho da categoria (make: gloss, skin: sérum, corpo: splash, acessório: esponja).
- Mobile primeiro (tela de 390 px), áreas de toque com 44 px ou mais.
- Textos e marca completos em `materiais/textos/textos-da-marca.md`.

## Convenções de código
- HTML, CSS e JS puros, sem build. Um `index.html` por app; funções Node (ESM) em `api/`.
- Interface em português do Brasil.
- Tudo o que vem da API vai para a tela escapado (`esc()`) ou por `textContent`.
- Antes de entregar uma mudança, teste com `npm run dev:loja` e `npm run dev:painel`.

## Pendências
- [ ] **Repositório `TT-user/dalitha` privado** e o primeiro push (os commits estão só no notebook).
- [ ] **Três fotos de kit sem kit no catálogo** (`materiais/fotos-reais/a-confirmar/`): body splash
      morango + pó banana Lady Beauty + esponja Ruby Rose; três body splash (rosa mosqueta, "Coleção
      Paixão", morango); bruma antioleosidade + lenço Vivai + pó banana vegano, com etiqueta R$ 49,99.
      Falta saber se são kits novos (nome, preço, embalagem) ou trocas de k2, k5 ou k6.
- [ ] **Embalagem dos kits:** todas as fotos mostram sacola transparente com alça, laço vermelho e papel
      de Natal; o catálogo diz celofane, kraft, caixa VIP ou sem embalagem, e o custo do kit soma a
      embalagem. Confirmar a embalagem real e o custo dela.
- [ ] Fotos de k1, k2, k5 e k6 e dos 25 produtos.
- [ ] Número do WhatsApp da loja, @ do Instagram, @ do TikTok e link do grupo → constantes no topo do script de `loja/index.html` (`WHATS`, `INSTAGRAM`, `TIKTOK`, `GRUPO_WHATS`). Os QR codes do rodapé aparecem sozinhos quando preenchidos.
- [ ] `og:image` com URL absoluta depois do domínio (prévia do link no WhatsApp).
- [ ] Importar as vendas anotadas na planilha (`materiais/planilha/`) e/ou no controle do claude.ai para o Redis.
- [ ] Domínio próprio + painel em subdomínio.

## Versões atuais no claude.ai (antes da Vercel)
- Catálogo: https://claude.ai/artifact/Goj8UtXJr1hvedXF2q344Y
- Controle: https://claude.ai/artifact/N1tfBuUqt29J7iub4N2T1x
- Cópias do HTML em `materiais/artefatos-claude-ai/`.
