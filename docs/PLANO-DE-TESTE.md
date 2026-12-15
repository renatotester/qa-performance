# Plano de teste: performance

## Objetivo
Garantir que os meus apps carreguem rápido e sem "pulos" de layout, no computador e no celular, e impedir que uma mudança futura piore a performance sem ninguém perceber.

## Métricas e orçamento

| Métrica | O que mede | Bom | Ruim (reprova) |
|---|---|---|---|
| LCP | tempo até o maior conteúdo visível aparecer | ≤ 2,5 s | > 4 s |
| FCP | tempo até o primeiro conteúdo aparecer | ≤ 1,8 s | > 3 s |
| CLS | quanto o layout "pula" durante o carregamento | ≤ 0,1 | > 0,25 |
| INP | tempo de resposta a um clique | ≤ 200 ms | > 500 ms |
| TTFB | tempo de resposta do servidor | ≤ 0,8 s | > 1,8 s |
| Peso total | tudo o que o navegador baixa | | > 1.500 KB |
| JavaScript | peso só dos scripts | | > 400 KB |
| Requisições | quantidade de arquivos | | > 60 |

As faixas de LCP, CLS e INP são as do Google ([web.dev/vitals](https://web.dev/articles/vitals)).

## Como é medido
- **Biblioteca oficial `web-vitals` do Google**, injetada na página antes do carregamento (`addInitScript`): mede como o Chrome do usuário real mediria.
- **Dois perfis:** desktop (1366×768) e celular (412×915, 4G de 1,6 Mbps com 150 ms de latência e CPU 4× mais lenta, via Chrome DevTools Protocol). É o perfil que o Lighthouse usa para um celular intermediário.
- **Mediana de 3 medições** por página e perfil, em série (`workers: 1`), para uma medição ruim isolada não reprovar o teste.
- **INP:** o teste clica num elemento da página, porque o INP só existe depois de uma interação.
- **Prova de detecção:** `regressao.spec.js` atrasa o CSS em 3 s com `page.route` e confirma que o orçamento reprova essa versão.

## Limites
Medição de laboratório (sintética). Ela não substitui dados de usuários reais (RUM / Chrome UX Report), mas pega regressões antes de chegar ao usuário.
