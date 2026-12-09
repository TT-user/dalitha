# 04 · Importar as vendas feitas fora do sistema

Leia o CLAUDE.md. Antes do site ir ao ar, as vendas foram anotadas em dois lugares:

1. **Planilha** `materiais/planilha/Dalitha Controle de Estoque.xlsx`, aba **Vendas** (linha 8 em diante: Data, Produto ou kit, Qtd, Pagamento). O nome do item é exatamente o da coluna A da aba **Base**; as colunas F em diante da Base dizem quantas unidades de cada produto (#1…#25) aquele item usa.
2. **Controle no claude.ai** (se tiver alguma venda lá): vou te passar o CSV exportado.

Crie `scripts/importar-vendas.mjs` que leia a planilha (e/ou o CSV), converta cada linha para o formato de venda do CLAUDE.md (mesmos ids `p*`/`k*`, kits com a opção escolhida), mostre um resumo do que vai importar (quantas vendas, total em R$, unidades por produto) e **só grave no Redis depois que eu confirmar**. Não duplique vendas se eu rodar duas vezes (use um id estável por linha).
