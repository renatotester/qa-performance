// Gera site/index.html com os resultados de resultados/*.json.
// O relatório completo do Playwright fica em site/playwright/.
const fs = require('fs');
const path = require('path');
const { METRICAS, PESO, classificar } = require('../support/orcamentos');
const { PAGINAS } = require('../support/paginas');

const RAIZ = path.join(__dirname, '..');
const PASTA = path.join(RAIZ, 'resultados');
const SAIDA = path.join(RAIZ, 'site');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ler = (pagina, perfil) => {
  const f = path.join(PASTA, `${pagina}-${perfil}`.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-') + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
};

const linhas = PAGINAS.map((p) => ({ ...p, desktop: ler(p.nome, 'desktop'), celular: ler(p.nome, 'celular') }))
  .filter((p) => p.desktop && p.celular);

const fmt = (m, v) => (v == null ? '—' : m === 'CLS' ? v.toFixed(2).replace('.', ',') : `${(v / 1000).toFixed(2).replace('.', ',')} s`);
const ROTULO = { bom: 'Bom', melhorar: 'Melhorar', ruim: 'Ruim', 'sem-dado': 'Sem dado' };
const ICONE = {
  bom: '<path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  melhorar: '<path d="M12 6.5v7M12 17v.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
  ruim: '<path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
  'sem-dado': '<path d="M8 12h8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
};
const selo = (m, v) => {
  const f = classificar(m, v);
  return `<span class="selo ${f}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/>${ICONE[f]}</svg>${fmt(m, v)}<span class="sr-only"> (${ROTULO[f]})</span></span>`;
};

const tabela = (perfil) => linhas.map((p) => {
  const r = p[perfil].metricas;
  return `<tr><th scope="row"><a href="${esc(p.url)}">${esc(p.nome)}</a></th>${['LCP', 'FCP', 'CLS', 'INP', 'TTFB'].map((m) => `<td>${selo(m, r[m])}</td>`).join('')}
    <td class="num">${r.totalKB} KB</td><td class="num">${r.requisicoes}</td></tr>`;
}).join('');

// Gráfico: LCP por página, desktop × celular, com a linha do orçamento (2,5 s). Um eixo só.
const COR = { desktop: '#257de0', celular: '#f47230' };
const L = 170, W = 820, BAR = 18, GAP = 2, GRUPO = 2 * BAR + GAP + 22, TOPO = 24;
const maxV = Math.max(METRICAS.LCP.ruim, ...linhas.flatMap((p) => [p.desktop.metricas.LCP || 0, p.celular.metricas.LCP || 0]));
const x = (v) => L + (v / maxV) * (W - L - 60);
const barras = linhas.map((p, i) => {
  const y = TOPO + i * GRUPO;
  const b = (perfil, dy) => {
    const v = p[perfil].metricas.LCP || 0;
    return `<g class="marca"><title>${esc(p.nome)} · ${perfil}: ${fmt('LCP', v)}</title>
      <rect x="${L}" y="${y + dy}" width="${Math.max(x(v) - L, 2)}" height="${BAR}" rx="4" fill="${COR[perfil]}"/>
      <text x="${x(v) + 6}" y="${y + dy + BAR / 2 + 4}" class="valor">${fmt('LCP', v)}</text></g>`;
  };
  return `<text x="${L - 10}" y="${y + BAR + 4}" text-anchor="end" class="rotulo">${esc(p.nome)}</text>${b('desktop', 0)}${b('celular', BAR + GAP)}`;
}).join('');
const alturaG = TOPO + linhas.length * GRUPO;
const xo = x(METRICAS.LCP.bom);
const grafico = `<svg viewBox="0 0 ${W} ${alturaG}" role="img" aria-labelledby="t-lcp">
  <line x1="${xo}" x2="${xo}" y1="14" y2="${alturaG - 6}" class="orcamento"/>
  <text x="${xo + 4}" y="12" class="rotulo-orc">orçamento 2,5 s</text>${barras}</svg>`;

const aprovadas = linhas.flatMap((p) => ['desktop', 'celular'].map((pf) => p[pf].metricas))
  .filter((r) => Object.keys(METRICAS).every((m) => classificar(m, r[m]) !== 'ruim') && Object.entries(PESO).every(([k, lim]) => r[k] <= lim)).length;
const piorLcpCel = Math.max(...linhas.map((p) => p.celular.metricas.LCP || 0));

const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Painel de performance · Core Web Vitals</title>
<meta name="description" content="Core Web Vitals medidos com Playwright em desktop e celular, com orçamento de performance.">
<style>
:root{--fundo:#f7f8fa;--card:#fff;--texto:#1d2330;--suave:#5a6375;--borda:#dde1e8}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--fundo);color:var(--texto);line-height:1.5}
header,main,footer{max-width:1040px;margin:0 auto;padding:1.5rem}header h1{margin:.2rem 0;font-size:1.8rem}header p{margin:0;color:var(--suave)}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:1rem;margin:1rem 0}
.kpi,.painel{background:var(--card);border:1px solid var(--borda);border-radius:12px;padding:1rem 1.25rem}
.kpi b{display:block;font-size:2rem}.kpi span{color:var(--suave)}.painel{margin:1rem 0}h2{font-size:1.15rem;margin:.2rem 0 .8rem}
svg{display:block}.painel>svg{width:100%;height:auto}.rotulo,.valor{font-size:13px;fill:var(--texto)}.valor{font-weight:600}
.orcamento{stroke:#5a6375;stroke-width:1.5;stroke-dasharray:4 4}.rotulo-orc{font-size:12px;fill:var(--suave)}
.marca:hover rect{stroke:var(--texto);stroke-width:2}
.legenda{display:flex;gap:1.2rem;list-style:none;padding:0;margin:0 0 .5rem;color:var(--suave);font-size:.9rem;flex-wrap:wrap}
.legenda i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:.4rem;vertical-align:-1px}
.tabela{overflow-x:auto;position:relative}table{border-collapse:collapse;width:100%;font-size:.9rem}th,td{text-align:left;padding:.5rem;border-bottom:1px solid var(--borda);white-space:nowrap}
thead th{color:var(--suave);font-weight:600}.num{text-align:right;font-variant-numeric:tabular-nums}a{color:#0b5cad}
.selo{display:inline-flex;align-items:center;gap:.35rem;font-variant-numeric:tabular-nums}.selo svg{width:1rem;height:1rem;flex:none}
.bom circle{fill:#1a7f37}.melhorar circle{fill:#9a6700}.ruim circle{fill:#b42318}.sem-dado circle{fill:#8a93a3}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.botao{display:inline-block;margin-top:.8rem;padding:.55rem 1rem;border-radius:8px;background:#0b5cad;color:#fff;text-decoration:none}
.casos td,.casos th{white-space:normal}footer{color:var(--suave);font-size:.9rem}small{color:var(--suave)}
</style></head><body>
<header>
  <p>Testes automatizados · Playwright + web-vitals (Google)</p>
  <h1>Painel de performance</h1>
  <p>Mediana de ${linhas[0]?.desktop.rodadas || 3} medições por página. Celular simulado: 4G (1,6 Mbps, 150 ms) e CPU 4× mais lenta. Atualizado em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.</p>
  <a class="botao" href="playwright/">Relatório completo dos testes</a>
</header>
<main>
  <section class="kpis" aria-label="Resumo">
    <div class="kpi"><b>${aprovadas}/${linhas.length * 2}</b><span>medições dentro do orçamento</span></div>
    <div class="kpi"><b>${fmt('LCP', piorLcpCel)}</b><span>pior LCP no celular (bom: até 2,5 s)</span></div>
    <div class="kpi"><b>−60%</b><span>LCP do FitConectGymr no celular depois das correções</span></div>
  </section>

  <section class="painel" aria-labelledby="t-lcp">
    <h2 id="t-lcp">Tempo até o conteúdo principal aparecer (LCP)</h2>
    <ul class="legenda"><li><i style="background:${COR.desktop}"></i>Desktop</li><li><i style="background:${COR.celular}"></i>Celular 4G</li><li>- - - orçamento</li></ul>
    ${grafico}
  </section>

  ${['desktop', 'celular'].map((pf) => `<section class="painel" aria-labelledby="t-${pf}">
    <h2 id="t-${pf}">Core Web Vitals · ${pf === 'desktop' ? 'Desktop' : 'Celular 4G'}</h2>
    <div class="tabela"><table><thead><tr><th>Página</th><th>LCP</th><th>FCP</th><th>CLS</th><th>INP</th><th>TTFB</th><th class="num">Peso</th><th class="num">Requisições</th></tr></thead>
    <tbody>${tabela(pf)}</tbody></table></div>
    <p><small>Faixas do Google: <b>Bom</b>, <b>Melhorar</b> ou <b>Ruim</b>. LCP bom até 2,5 s · CLS até 0,1 · INP até 200 ms · FCP até 1,8 s · TTFB até 0,8 s.</small></p>
  </section>`).join('')}

  <section class="painel" aria-labelledby="t-casos">
    <h2 id="t-casos">Problemas que estes testes acharam nos meus apps, e já corrigi</h2>
    <div class="tabela"><table class="casos"><thead><tr><th>App</th><th>Problema</th><th>Antes</th><th>Depois</th><th>Correção</th></tr></thead><tbody>
      <tr><td>FitConectGymr</td><td>Tailwind pelo CDN de desenvolvimento (compila o CSS no navegador) e biblioteca de IA carregada antes de ser usada</td><td>LCP celular 4,6 s</td><td>LCP celular 1,8 s</td><td><a href="https://github.com/renatotester/FITCONECTGYMR/commit/fa3b7ff">fa3b7ff</a></td></tr>
      <tr><td>FitConectGymr</td><td>Foto do post sem espaço reservado: a página "pulava" quando a imagem chegava</td><td>CLS 0,13</td><td>CLS 0,00</td><td><a href="https://github.com/renatotester/FITCONECTGYMR/commit/fa3b7ff">fa3b7ff</a></td></tr>
      <tr><td>FinaMoney</td><td>Gráfico sem altura reservada e aviso exibido depois da primeira pintura empurravam o conteúdo</td><td>CLS 0,13</td><td>CLS 0,00</td><td><a href="https://github.com/renatotester/finamoney/commit/367e0f9">367e0f9</a>, <a href="https://github.com/renatotester/finamoney/commit/bb8edaf">bb8edaf</a></td></tr>
    </tbody></table></div>
  </section>
</main>
<footer>Projeto <a href="https://github.com/renatotester/qa-performance">qa-performance</a> · Renato · QA</footer>
</body></html>`;

fs.mkdirSync(SAIDA, { recursive: true });
fs.writeFileSync(path.join(SAIDA, 'index.html'), html);
const rel = path.join(RAIZ, 'playwright-report');
if (fs.existsSync(rel)) fs.cpSync(rel, path.join(SAIDA, 'playwright'), { recursive: true });
console.log(`painel gerado em ${path.join(SAIDA, 'index.html')}`);
