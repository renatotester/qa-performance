// Cada página é medida 3 vezes em cada perfil (desktop e celular 4G) e vale a MEDIANA,
// para que uma medição ruim isolada (rede instável) não reprove o teste.
const { test, expect } = require('@playwright/test');
const { medir, mediana, salvar } = require('../support/medir');
const { METRICAS, PESO, classificar } = require('../support/orcamentos');
const { PAGINAS } = require('../support/paginas');

const RODADAS = Number(process.env.RODADAS || 3);

for (const perfil of ['desktop', 'celular']) {
  test.describe(`Core Web Vitals · ${perfil}`, () => {
    for (const pagina of PAGINAS) {
      test(`PERF ${pagina.nome} · ${perfil}`, async ({ browser }, testInfo) => {
        const rodadas = [];
        for (let i = 0; i < RODADAS; i++) {
          const ctx = await browser.newContext(perfil === 'celular'
            ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true }
            : { viewport: { width: 1366, height: 768 } });
          const page = await ctx.newPage();
          rodadas.push(await medir(page, { url: pagina.url, clicar: pagina.clicar, perfil }));
          await ctx.close();
        }

        const chaves = [...Object.keys(METRICAS), ...Object.keys(PESO)];
        const final = Object.fromEntries(chaves.map((k) => [k, mediana(rodadas.map((r) => r[k]))]));
        const resultado = { pagina: pagina.nome, url: pagina.url, perfil, data: new Date().toISOString(), rodadas: RODADAS, metricas: final };
        salvar(resultado);
        await testInfo.attach('metricas.json', { body: JSON.stringify({ ...resultado, todasAsRodadas: rodadas }, null, 2), contentType: 'application/json' });

        // Orçamento: Core Web Vitals não podem estar na faixa "ruim"; peso dentro do limite.
        for (const m of Object.keys(METRICAS)) {
          const faixa = classificar(m, final[m]);
          testInfo.annotations.push({ type: m, description: `${final[m] == null ? '—' : Math.round(final[m] * 1000) / 1000} (${faixa})` });
          expect.soft(faixa, `${m} = ${final[m]}`).not.toBe('ruim');
        }
        for (const [k, limite] of Object.entries(PESO)) {
          expect.soft(final[k], `${k} acima do orçamento (${limite})`).toBeLessThanOrEqual(limite);
        }
      });
    }
  });
}
