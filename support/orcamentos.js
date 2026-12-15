// Orçamento de performance: o limite aceitável de cada métrica.
// Core Web Vitals: faixas "bom" e "ruim" definidas pelo Google (https://web.dev/articles/vitals).
const METRICAS = {
  LCP: { nome: 'Maior elemento visível (LCP)', unidade: 'ms', bom: 2500, ruim: 4000 },
  FCP: { nome: 'Primeiro conteúdo na tela (FCP)', unidade: 'ms', bom: 1800, ruim: 3000 },
  CLS: { nome: 'Estabilidade do layout (CLS)', unidade: '', bom: 0.1, ruim: 0.25 },
  INP: { nome: 'Resposta a um clique (INP)', unidade: 'ms', bom: 200, ruim: 500 },
  TTFB: { nome: 'Resposta do servidor (TTFB)', unidade: 'ms', bom: 800, ruim: 1800 },
};

// Orçamento de peso da página (o que o navegador baixa).
const PESO = { totalKB: 1500, jsKB: 400, requisicoes: 60 };

function classificar(metrica, valor) {
  const m = METRICAS[metrica];
  if (valor == null) return 'sem-dado';
  if (valor <= m.bom) return 'bom';
  if (valor <= m.ruim) return 'melhorar';
  return 'ruim';
}

module.exports = { METRICAS, PESO, classificar };
