# Formatos e tamanhos

| Uso | Tamanho (px) | Proporção | Modelo pronto | Zonas seguras |
|---|---|---|---|---|
| Post do feed (Instagram) | 1080 × 1350 | 4:5 | `post-oferta`, `kit-presente` | 64 px de margem lateral |
| Story / Status do WhatsApp / Reels capa | 1080 × 1920 | 9:16 | `story-oferta` | nada importante nos 250 px de cima e 340 px de baixo |
| Card do grupo e do catálogo | 1080 × 1080 | 1:1 | adaptar `post-oferta` (altura 1080) | 64 px |
| Foto de perfil / grupo | 1080 × 1080 | 1:1, recorte redondo | `materiais/marca/dalitha-grupo-whatsapp.png` | tudo dentro de um círculo de 900 px |
| Prévia de link (WhatsApp, site) | 1200 × 630 | 1,91:1 | `materiais/marca/dalitha-og-link.png` | 60 px |
| Banner do site | 1600 × 900 | 16:9 | — | texto à esquerda, produto à direita |
| Etiqueta / tag de presente | 600 × 900 | 2:3 | — | 5 mm de sangria para impressão |

## Nome dos arquivos
`materiais/artes/AAAA-MM-DD-<canal>-<tema>-<persona>.png`
Ex.: `materiais/artes/2026-12-09-story-splash-morango-ana.png`
Guarde junto o JSON usado (`.json` com o mesmo nome) para refazer a arte depois.

## Exportação
- PNG para artes com texto; JPG (qualidade 85) só para fotos sem texto.
- Sempre em 1× (1080 de largura real). O WhatsApp comprime: não use texto menor que 24 px.
