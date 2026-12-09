# 01 · Publicar loja e painel na Vercel

Leia o CLAUDE.md. Quero colocar a Dalitha no ar na Vercel.

1. Confira se `loja/` e `painel/` rodam com `npm run dev:loja` e `npm run dev:painel` (venda no painel tem que baixar o estoque da loja).
2. Faça commit e push para o repositório privado.
3. Me guie (ou use a Vercel CLI, se eu estiver logado) para criar **dois projetos**: `dalitha` com Root Directory `loja/` e `dalitha-painel` com Root Directory `painel/`. Sem framework, sem build.
4. Conecte o **mesmo** Upstash Redis aos dois projetos e crie `PAINEL_SENHA` no painel.
5. Depois do deploy, teste: abrir a loja, entrar no painel com a senha, dar baixa em 1 produto, desfazer, e confirmar que a loja acompanhou.
6. Atualize o `og:image` da loja para a URL absoluta do domínio final.
