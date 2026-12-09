# 06 · Novo lote de mercadoria e ajustes de estoque

> **Feito em 09/12/2026** (aba Entradas do painel; regras no `CLAUDE.md`). Fica aqui como registro.

Leia o CLAUDE.md. Hoje o estoque inicial é fixo (lote de 07/12/2026) e o painel só registra vendas.

Quero no painel:
1. **Entrada de mercadoria**: registrar um novo lote (produto, quantidade, custo unitário com frete), somando ao estoque.
2. **Ajuste**: perda, brinde ou contagem errada, sempre com motivo.
3. **Novo produto**: cadastrar com nome, marca, categoria, preço, custo e foto, e ele aparece na loja.

Guarde entradas e ajustes no Redis (como as vendas) e recalcule o estoque como inicial + entradas − vendas ± ajustes. Só o painel com senha pode fazer isso. Mantenha o visual atual.
