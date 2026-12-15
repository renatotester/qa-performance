// Mede Core Web Vitals com a biblioteca oficial do Google (web-vitals),
// injetada antes da página carregar, e o peso de tudo o que foi baixado.
const fs = require('fs');
const path = require('path');

const WEB_VITALS = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'web-vitals', 'dist', 'web-vitals.iife.js'), 'utf8');
const COLETOR = `
  window.__vitals = {};
  const guardar = (m) => { window.__vitals[m.name] = m.value; };
  const opcoes = { reportAllChanges: true };
  webVitals.onLCP(guardar, opcoes); webVitals.onFCP(guardar, opcoes);
  webVitals.onCLS(guardar, opcoes); webVitals.onINP(guardar, opcoes);
  webVitals.onTTFB(guardar, opcoes);
`;

// Perfis de rede e CPU (Chrome DevTools Protocol). "Celular" ≈ 4G e CPU 4x mais lenta,
// o mesmo perfil que o Lighthouse usa para simular um celular intermediário.
const PERFIS = {
  desktop: null,
  celular: { latencia: 150, downKbps: 1600, upKbps: 750, cpu: 4 },
};

async function aplicarPerfil(page, nomePerfil) {
  const p = PERFIS[nomePerfil];
  if (!p) return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: p.latencia,
    downloadThroughput: (p.downKbps * 1024) / 8, uploadThroughput: (p.upKbps * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
}

/** Abre a página do zero, interage e devolve as métricas. */
async function medir(page, { url, clicar, perfil }) {
  await page.addInitScript({ content: WEB_VITALS + COLETOR });
  await aplicarPerfil(page, perfil);
  await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForTimeout(1500); // deixa o LCP e mudanças de layout tardias acontecerem

  // INP só existe depois de uma interação: clica num elemento inofensivo da página.
  if (clicar) {
    const alvo = page.locator(clicar).filter({ visible: true }).first();
    if (await alvo.count()) {
      await page.on('download', (d) => d.cancel());
      await alvo.click({ timeout: 5000 }).catch(() => {});
    }
  }
  // Troca de aba "finaliza" LCP, CLS e INP (é assim que o navegador real reporta).
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(300);

  return page.evaluate(() => {
    const recursos = performance.getEntriesByType('resource');
    const nav = performance.getEntriesByType('navigation')[0];
    const kb = (n) => Math.round(n / 1024);
    const bytes = (r) => r.transferSize || r.encodedBodySize || 0;
    const js = recursos.filter((r) => r.initiatorType === 'script' || /\.m?js(\?|$)/.test(r.name));
    return {
      ...window.__vitals,
      totalKB: kb(recursos.reduce((s, r) => s + bytes(r), 0) + (nav ? bytes(nav) : 0)),
      jsKB: kb(js.reduce((s, r) => s + bytes(r), 0)),
      requisicoes: recursos.length + 1,
    };
  });
}

const mediana = (xs) => {
  const v = xs.filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

function salvar(resultado) {
  const pasta = path.join(__dirname, '..', 'resultados');
  fs.mkdirSync(pasta, { recursive: true });
  const nome = `${resultado.pagina}-${resultado.perfil}`.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-');
  fs.writeFileSync(path.join(pasta, `${nome}.json`), JSON.stringify(resultado, null, 2));
}

module.exports = { medir, mediana, salvar, PERFIS };
