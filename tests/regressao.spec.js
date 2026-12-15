// Prova de que o orçamento funciona: simulamos uma "regressão" (o CSS passa a demorar
// 3 segundos para chegar, como num deploy com um arquivo pesado ou um CDN lento)
// e o teste precisa perceber que o LCP saiu da faixa "bom".
const { test, expect } = require('@playwright/test');
const { medir } = require('../support/medir');
const { classificar } = require('../support/orcamentos');

const URL = 'https://renatotester.github.io/finamoney/';

test('PERF-REG o orçamento detecta uma regressão de performance', async ({ browser }, testInfo) => {
  const medirCom = async (atrasoMs) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    if (atrasoMs) {
      await page.route('**/style.css', async (route) => {
        await new Promise((r) => setTimeout(r, atrasoMs));
        await route.continue();
      });
    }
    const r = await medir(page, { url: URL, perfil: 'desktop' });
    await ctx.close();
    return r;
  };

  const normal = await test.step('versão atual', () => medirCom(0));
  const lenta = await test.step('versão com CSS 3 s mais lento', () => medirCom(3000));
  testInfo.annotations.push(
    { type: 'LCP normal', description: `${Math.round(normal.LCP)} ms (${classificar('LCP', normal.LCP)})` },
    { type: 'LCP com regressão', description: `${Math.round(lenta.LCP)} ms (${classificar('LCP', lenta.LCP)})` },
  );

  expect(classificar('LCP', normal.LCP)).toBe('bom');
  expect(classificar('LCP', lenta.LCP), 'o orçamento precisa reprovar a versão lenta').not.toBe('bom');
});
