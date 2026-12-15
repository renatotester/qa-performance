# Testes de performance · Core Web Vitals · Playwright

[![Performance](https://github.com/renatotester/qa-performance/actions/workflows/performance.yml/badge.svg)](https://github.com/renatotester/qa-performance/actions/workflows/performance.yml)

> **Portfólio QA · Projeto 4 de 5** · [ver todos](https://github.com/renatotester)
>
> **Nome:** Testes de performance (Core Web Vitals)  
> **Função:** Medir a velocidade dos apps no computador e no celular 4G, e reprovar qualquer mudança que deixe o site lento.  
> **Habilidades:** Core Web Vitals · orçamento de performance · simulação de rede e CPU · detecção de regressão · CI

Mede **LCP, FCP, CLS, INP e TTFB** dos meus apps no **desktop e no celular 4G** e reprova o teste quando uma métrica estoura o **orçamento de performance**.

**[▶ Abrir o painel de performance](https://renatotester.github.io/qa-performance/)**: gráfico, tabelas com as faixas do Google e o relatório completo do Playwright.

## O que este projeto mostra

- **Core Web Vitals reais**, medidos com a biblioteca oficial `web-vitals` do Google injetada pelo Playwright
- **Celular simulado de verdade:** 4G lento e CPU 4× mais lenta pelo Chrome DevTools Protocol, não só uma tela menor
- **Orçamento de performance** (`support/orcamentos.js`) para as 5 métricas, o peso da página, o JavaScript e o número de requisições
- **Resultados estáveis:** mediana de 3 medições, em série
- **Prova de que o teste funciona:** `regressao.spec.js` simula um deploy que deixou o CSS 3 s mais lento, e o orçamento reprova essa versão
- **Painel próprio** gerado pelo CI toda segunda-feira e a cada push

## Problemas que estes testes acharam nos meus apps, e já corrigi

| App | Problema | Antes | Depois |
|---|---|---|---|
| FitConectGymr | Tailwind pelo CDN de desenvolvimento, que compila o CSS no navegador, e biblioteca de IA de 290 KB carregada sem uso | LCP celular **4,6 s** (ruim) | **1,8 s** (bom) |
| FitConectGymr | Foto do post sem espaço reservado: a página "pulava" | CLS **0,13** | **0,00** |
| FinaMoney | Gráfico sem altura reservada e aviso exibido depois da primeira pintura | CLS **0,13** | **0,00** |

Correções: [FitConectGymr fa3b7ff](https://github.com/renatotester/FITCONECTGYMR/commit/fa3b7ff) · [FinaMoney 367e0f9](https://github.com/renatotester/finamoney/commit/367e0f9) · [FinaMoney bb8edaf](https://github.com/renatotester/finamoney/commit/bb8edaf)

## Documentação

- [Plano de teste](docs/PLANO-DE-TESTE.md): métricas, faixas, orçamento, perfis de rede e limites da medição de laboratório

## Estrutura

```
support/medir.js        injeta web-vitals, simula o celular, coleta métricas e peso
support/orcamentos.js   faixas do Google e orçamento de peso
support/paginas.js      páginas medidas
tests/                  Core Web Vitals (desktop × celular) e prova de regressão
scripts/                gerador do painel
```

## Como rodar

```bash
npm install
npx playwright install chromium
npm test               # mede tudo (3 rodadas por página)
RODADAS=1 npm test     # versão rápida
npm run relatorio      # gera o painel em site/index.html
```
