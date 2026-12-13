# Dalitha · make & beleza — briefing do projeto

Loja de maquiagem, skincare e body splash no estilo "loja de R$ 10", tocada pelo Matheus com a irmã.
São **duas aplicações** que usam **o mesmo banco** (Upstash Redis):

| App | Pasta | Quem usa | O que faz |
|---|---|---|---|
| **Loja** (catálogo) | `loja/` | clientes | vitrine dos produtos (os 25 do lote e os cadastrados no painel) e dos 11 kits, busca, categorias, sacolinha que monta o pedido no WhatsApp, rodapé com QR do Instagram e, para quem vai saindo, o pop-up com a história da marca (a seção "Nossa história" saiu da página em 13/12/2026, a pedido). Mostra o estoque ao vivo (`GET /api/estoque`). |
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
| `dalitha:emails` | lista de e-mails do pop-up da loja (campo = e-mail; data, origem e consentimento) | **só o painel** (a loja só grava, por `POST /api/contato`) |

## Onde mora
- **Pasta:** `Desktop/Theatrum/interno/clientes/dalitha/` (desde 09/12/2026). O git da Theatrum ignora
  `interno/clientes/`, e tem de continuar assim: **o repositório da Theatrum é público e servido em
  usetheatrum.com.br**, e aqui há custos, senha e a planilha do fornecedor.
- **Git próprio:** `github.com/TT-user/dalitha`, **público por escolha do Matheus (09/12/2026)**. Os
  custos (`CUSTOS` no `painel/api/painel.js`), a planilha e o PDF do fornecedor ficam visíveis para quem
  achar o repositório; isso foi aceito. **Senha, chave e token nunca entram no git:** a senha do painel
  mora só no `.env.local` desta pasta (ignorado pelo `.gitignore`) e na variável `PAINEL_SENHA` da
  Vercel. Ela foi tirada do histórico antes do primeiro push; se um dia vazar, troque nos dois lugares.
- Para trabalhar na Dalitha, abra o VS Code **nesta pasta**, não na raiz da Theatrum: as regras de lá
  (push automático para `origin/main` da Theatrum, padrão de sites de cliente) não valem aqui.

## Estrutura
```
CLAUDE.md                 este briefing
package.json              scripts: dev:loja, dev:painel, sync, arte
.claude/skills/imagens-dalitha/  skill de imagens: personas, padrão visual, modelos de arte e gerador de PNG
shared/                   FONTE ÚNICA (o sync copia para loja/ e painel/)
  catalogo-dados.js       produtos, preços de venda, estoque inicial, kits, embalagens
  api/_db.js              banco (Upstash REST) e as contas de estoque
  api/foto.js             GET /api/foto?id=p26&v=… (foto de produto cadastrado no painel)
  fotos/                  fotos reais já tratadas (kits: 800x600 WebP, 4:3)
loja/                     index.html · api/estoque.js · cópias do shared · favicon.svg · og.png
  js/contato.js           WhatsApp, Instagram, TikTok, grupo, cidade e horário (um lugar só para a loja toda)
  js/rodape.js            rodapé igual em todas as páginas (+ css/rodape.css), com o QR do Instagram
  js/protecao.js          texto sem seleção nem cópia
  atendimento/            /atendimento/ "Compre tranquila": como comprar, pagamento, entrega, trocas,
                          cuidados, privacidade e contato
painel/                   index.html · api/painel.js (CUSTOS aqui) · cópias do shared · favicon.svg
scripts/dev-local.mjs     servidor local com Redis em memória (sem Vercel)
scripts/sync-dados.mjs    copia o shared/ para loja/ e painel/
prompts/                  prompts prontos para as próximas etapas (um por frente)
materiais/                marca, desenhos 2D, versões do claude.ai, planilha, PDF do fornecedor, textos, fotos reais
```

## Rodar local (Node 20+)
```
npm run dev:loja      # http://localhost:3000
npm run dev:painel    # http://localhost:3001  (senha: a do .env.local; sem ele, "teste")
```
Rodando os dois juntos, eles dividem o mesmo banco em memória: venda, entrada ou ajuste no painel
mudam o estoque da loja. O banco some quando o servidor para.

## Regras de negócio
- **Dados**: edite só o `shared/` e rode `npm run sync`. Ids `p1`…`p25` e `k1`…`k11` não podem mudar (as
  vendas referenciam esses ids). Produto cadastrado no painel ganha o próximo número (`p26`, `p27`…),
  dado pelo servidor com `HSETNX`; produto nunca é apagado, só sai da loja ("Mostrar na loja"), então
  número nenhum se repete.
- **Estoque inicial**: lote de 07/12/2026, 317 unidades (`materiais/fornecedor/`). Produto novo começa
  em 0 e o que ele tem vem das entradas (o cadastro já registra a primeira).
- **Preço de venda**: cenário conservador da planilha do fornecedor (o otimista está no PDF). Exceção: o
  Lip Fresh (p2) é **R$ 18,00** desde 13/12/2026, o preço da etiqueta da loja (o otimista do PDF); era R$ 15.
- **Preço de kit (auditoria de 09/12/2026):** o kit **nunca custa mais que os mesmos produtos avulsos**,
  porque a cliente vê os dois preços lado a lado no catálogo. Regra: soma dos avulsos na opção mais
  barata menos R$ 0,10, com a embalagem de brinde (pode ser menos, nunca mais). O `npm run sync` avisa se
  algum kit sair da regra. Na auditoria, quatro kits estavam acima e baixaram: Pele Aveludada 24,90 →
  19,90 · Olhar Marcante 24,90 → 21,90 · Autocuidado & Perfumaria 49,90 → 47,90 · Luxo Spa VIP 79,90 →
  72,90. Os preços da página 2 do PDF do fornecedor não levavam em conta o preço avulso.
- **Custo**: custo real por unidade com frete rateado. O de partida fica **só** em
  `painel/api/painel.js` → `CUSTOS`. Depois de uma entrada, vale o **custo médio**: a entrada mistura o
  custo novo com o das peças que ainda estão na prateleira (`custoMedio()`, que refaz a história em
  ordem de tempo). Cada venda guarda o custo do momento. Nunca mandar custo para a loja nem para o
  navegador de clientes (`publico()` em `_db.js` é o que a loja vê de um produto novo).
- **Investimento**: lote de 07/12 (R$ 2.036,95) + todas as entradas (quantidade × custo).
- **Kits**: o custo inclui a embalagem (celofane R$ 1,50 · kraft R$ 2,50 · caixa VIP R$ 3,50 · sacola
  transparente com alça e laço, `pvc`, **R$ 2,50 estimado**, falta o custo real). Nos kits com opção
  (pó, body splash, sérum, bruma), a escolha define qual produto sai do estoque. Os sete primeiros e os
  preços deles vêm da página 2 do PDF do fornecedor, que tem também o guia de embalagens.
- **k8 Kit Natalino Trio Perfumado** (09/12/2026, criação da loja, foto de 08/12): body splash rosa
  mosqueta (p23), flor de cerejeira (p20; o frasco diz "Coleção Paixão") e morango (p22), sacola
  transparente, **R$ 59,90**. Conta do preço: custo 3 × R$ 8,76 + R$ 2,50 = R$ 28,78, lucro R$ 31,12
  (52%). As três avulsas saem R$ 60 e dão R$ 33,72 de lucro; a R$ 54,90 o kit daria R$ 7,60 a menos que
  vender os frascos separados, e body splash é pouco (8 de cada, e o k6 também usa).
- **k9 a k11** (13/12/2026, criações da loja fotografadas em 10/12), todos na sacola transparente e com o
  preço pela regra: **k9 Kit Olhar & Lábios** (rímel Brown + Lip Fresh + lápis batom, R$ 39,90, 44%);
  **k10 Kit Natalino Perfume & Make** (body splash à escolha + pó banana à escolha + esponja, R$ 39,90,
  40% a 42%); **k11 Kit Make que Dura** (bruma Max Love à escolha, antioleosidade ou hialurônico + pó
  banana + lenço, R$ 37,90, 42% a 44%; a etiqueta da foto dizia R$ 49,99, acima dos avulsos). O **k4**
  passou a ter o sérum à escolha (10 em 1 ou clareador), como na foto de 10/12; preço igual.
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
- Originais em `materiais/fotos-reais/` (as de 10/12/2026 em `2026-12-10/`, com o nome do que mostram:
  `p16-frente.jpg`, `p16-verso.jpg`...). A versão tratada vai para `shared/fotos/` e entra no catálogo
  pelo campo `fotos` (lista; a 1ª é a principal, as outras viram miniaturas no detalhe).
- **Produto:** quadrado, com o produto inteiro e os lados completados pela própria foto desfocada
  (as fotos são em pé e os sprays ocupam a altura toda). Dois tamanhos, `p16-1-360.webp` e
  `p16-1-720.webp`; no catálogo vai a base sem o tamanho (`fotos/p16-1`) e o navegador baixa só o que
  precisa (`srcset`). Na vitrine do celular vão só os de 360 (de 2 a 17 KB cada); o painel só recebe
  os de 360 (o `sync` não copia os de 720 para lá). As 63 fotos de 10/12 tinham 5,3 MB; tratadas, 1,1 MB.
- **Kit:** 4:3, 800x600, um arquivo só (`fotos/k7.webp`). Com foto: k3, k4, k7, k8, k9, k10 e k11, todos
  com a foto na sacola e a dos produtos fora dela.
- Com foto: 22 dos 25 produtos (frente e verso; o Lip Fresh em três cores). Sem foto, ainda
  desenhados: #4 Shine Gloss, #5 Golden Magic Gloss e #10 Sérum Hialurônico.
- Ângulos que sobraram (outra foto na sacola, verso das outras cores do Lip Fresh, lateral do rímel)
  ficam em `2026-12-10/extras/`.

## Atendimento e políticas (`/atendimento/`, desde 09/12/2026)
- O rodapé (`js/rodape.js`) e a página "Compre tranquila" leem os contatos do `js/contato.js`: o que
  estiver vazio não aparece. Instagram: `lojadalitha`. WhatsApp, cidade e horário ainda vazios.
- **Base legal, não muda:** defeito em produto não durável, 30 dias para reclamar (CDC art. 26); compra
  feita fora da loja (WhatsApp ou Instagram com entrega), 7 dias para desistir com o valor todo de volta
  (art. 49).
- **Escolhas da loja, escritas na página e a confirmar com a irmã:** produto devolvido por desistência
  volta sem uso e na embalagem original; kit de presente troca a opção (fragrância, sérum) em até 7 dias,
  lacrado, se tiver estoque; taxa de entrega sempre avisada antes do pagamento; dados do cliente só para o
  pedido, apagados se ele pedir. Mudou a política? Mude o texto na seção `#trocas` da página.
- O aviso contra golpe (`#pagamento`) diz que a loja só combina pagamento pelo WhatsApp dela e pelo
  Instagram oficial: se abrirem outro canal, atualize o aviso.

## Pop-up de saída e lista de e-mails (desde 13/12/2026)
- **O que é:** a história "Você é única", em três frases, e o pedido do e-mail para receber os
  achadinhos novos antes de todo mundo. Não promete cupom nem desconto, porque a loja não tem.
  HTML, CSS e script no `loja/index.html` (procure "Pop-up de saída").
- **Quando aparece:** só depois de 8 s na página.
  - No computador: o mouse sai pela parte de cima da janela.
  - No celular (`hover: none`): depois de passar de 45% da página, uma rolada de 500 px para cima em
    até 0,6 s.
  - No máximo uma vez a cada 7 dias (`localStorage` `dalitha-saida`). Nunca com a sacolinha ou um
    produto aberto, e nunca mais para quem enviou (`dalitha-email` = `ok`).
  - Para testar rolagem por código, use `behavior: 'instant'`: a loja tem `scroll-behavior: smooth`,
    que espalha a rolada no tempo e não dispara o gatilho; o dedo de verdade não passa por isso.
- **Para onde vai:** `POST /api/contato` grava em `dalitha:emails`, com o e-mail como campo (repetir
  não duplica). Tem campo escondido contra robô e trava de 50 mil e-mails. A lista nunca sai pela loja.
- **No painel:** quadro "Lista de e-mails" no Resumo, com "Copiar e-mails" (separados por vírgula, para
  colar no "Cco") e "Baixar CSV". "Tirar da lista" atende quem pedir para sair (LGPD).
- A página `/atendimento/#privacidade` diz para que serve o e-mail e que dá para sair quando quiser.
- Mande só novidade e achadinho: foi o que o pop-up prometeu.

## Publicar na Vercel
**No ar desde 09/12/2026**, os dois publicam sozinhos a cada push na `main`:
- Loja: **https://dalitha-loja.vercel.app** (projeto `dalitha-loja`, Root Directory `loja/`).
- Painel: **https://dalitha-painel.vercel.app** (projeto `dalitha-painel`, Root Directory `painel/`,
  variável `PAINEL_SENHA`, o mesmo valor do `.env.local`).
- Banco: Upstash `upstash-kv-emerald-magnet` (plano Free, região iad1, um banco só por conta), ligado aos
  dois projetos com o prefixo `KV`. Testado em 09/12/2026: venda no painel baixa o estoque da loja na hora;
  a venda de teste foi desfeita e o banco começou vazio.
- Variável nova ou banco novo só valem depois de **Redeploy** do deploy de Production.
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

## Imagens e artes de venda
Toda imagem de venda ou de marca (post, story, status, card de kit, banner, prompt de IA) segue a skill
**`imagens-dalitha`** (`.claude/skills/imagens-dalitha/SKILL.md`, incluída em 09/12/2026). O Claude Code
só lista a skill quando a sessão é aberta nesta pasta.
- 10 personas de compradoras em `references/personas.md` (uma persona por arte).
- Modelos `post-oferta`, `story-oferta`, `kit-presente` → `npm run arte -- <modelo> <dados.json> [saida.png]`.
  Neste notebook roda sem instalar nada: usa o `playwright-core` da pasta da Theatrum (o Node sobe as
  pastas procurando `node_modules`) e o Chrome instalado. Em outra máquina:
  `npm i -D playwright && npx playwright install chromium`, ou `CHROME_PATH`.
- Reels e vídeo de status a partir das artes de story: `npm run reel -- <saida.mp4> <arte.png>...`
  (MP4 mudo; a música entra no Instagram). O MP4 fica fora do git (`.gitignore`); a receita vai num JSON.
- Artes prontas em `materiais/artes/` (PNG + JSON com o mesmo nome). Primeira campanha: Natal, 09/12/2026
  (seis stories, um Reels e os textos em `2026-12-09-textos-campanha-natal.md`).
- Imagem do produto: a foto tratada em `shared/fotos/` primeiro; sem ela, o desenho 2D de
  `materiais/desenhos-2d/` (desde 09/12/2026 com fundo transparente, para assentar no fundo da arte; a
  loja não usa esses PNG, ela desenha os produtos sozinha).
- Preço e estoque sempre verdadeiros (catálogo e painel); produto nunca inventado por IA.

## Convenções de código
- HTML, CSS e JS puros, sem build. Um `index.html` por app; funções Node (ESM) em `api/`.
- Interface em português do Brasil.
- Tudo o que vem da API vai para a tela escapado (`esc()`) ou por `textContent`.
- **Loja sem seleção nem cópia de texto** (pedido de 09/12/2026): `loja/js/protecao.js`, cópia do motor
  que a Theatrum usa nos sites de cliente. Também bloqueia o botão direito, arrastar imagem e os atalhos
  de ver código. A busca continua digitável e o "Copiar pedido" da sacolinha continua funcionando. É
  atrito, não barreira: quem quiser vê o código pelo menu do navegador. O painel fica sem, porque é
  ferramenta de trabalho (tem "Copiar planilha").
- Antes de entregar uma mudança, teste com `npm run dev:loja` e `npm run dev:painel`.

## Pendências
- [ ] **Embalagem dos kits:** todas as fotos mostram sacola transparente com alça, laço vermelho e papel
      de Natal; o catálogo ainda diz celofane, kraft, caixa VIP ou sem embalagem nos k1 a k7 (os k8 a k11 já estão como `pvc`). Confirmar a
      embalagem real de cada um e o custo da sacola transparente (hoje R$ 2,50 estimado no `pvc`).
- [ ] Fotos de k1, k2, k5 e k6 e dos produtos #4 Shine Gloss, #5 Golden Magic Gloss e #10 Sérum
      Hialurônico.
- [ ] O lápis batom está "9,99 cd" na etiqueta da loja e R$ 10,00 no catálogo.
- [ ] Número do WhatsApp da loja, @ do TikTok, link do grupo, cidade e horário → `loja/js/contato.js`
      (o Instagram já está). QR codes, botões e a página de atendimento se ajustam sozinhos.
- [ ] Confirmar as escolhas da loja na política de trocas (ver "Atendimento e políticas").
- [ ] `og:image` com URL absoluta depois do domínio (prévia do link no WhatsApp).
- [ ] Importar as vendas anotadas na planilha (`materiais/planilha/`) e/ou no controle do claude.ai para o Redis.
- [ ] Domínio próprio + painel em subdomínio.

## Versões atuais no claude.ai (antes da Vercel)
- Catálogo: https://claude.ai/artifact/Goj8UtXJr1hvedXF2q344Y
- Controle: https://claude.ai/artifact/N1tfBuUqt29J7iub4N2T1x
- Cópias do HTML em `materiais/artefatos-claude-ai/`.
