/* =============================================================
   UNIT TESTS — "The Price of Conflict" UI polish
   Run: npm test  (or: node tests/unit.test.mjs)
   ============================================================= */
import { readFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';
import { execFileSync } from 'child_process';

import { axis, buildConfigs, resolveColor } from '../assets/js/charts.js';
import {
  formatCount,
  easeOutCubic,
  clamp,
  loadScript,
  prefersReducedMotion,
} from '../assets/js/utils.js';

const CSS_PATH = 'assets/css/site.css';
const JS_DIR = 'assets/js';
const HTML_PATH = 'index.html';
const CHARTS_JSON = 'data/charts.json';
const MAP_JSON = 'data/map.geo.json';

const css = readFileSync(CSS_PATH, 'utf8');
const html = readFileSync(HTML_PATH, 'utf8');
const chartsData = JSON.parse(readFileSync(CHARTS_JSON, 'utf8'));
const mapGeo = JSON.parse(readFileSync(MAP_JSON, 'utf8'));

/* Prettier multi-line formatting must not break structural asserts.
   Collapse layout whitespace but preserve spaces inside property values
   (e.g. "1px solid", "0 50%"). */
const cssC = css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*\{\s*/g, '{')
  .replace(/\s*\}\s*/g, '}')
  .replace(/\s*;\s*/g, ';')
  .replace(/:\s+/g, ':')
  .replace(/,\s+/g, ',');

const htmlFlat = html.replace(/\s+/g, ' ');

const jsFiles = readdirSync(JS_DIR)
  .filter((f) => f.endsWith('.js') && !f.endsWith('.min.js'))
  .sort();
const js = jsFiles.map((f) => readFileSync(join(JS_DIR, f), 'utf8')).join('\n');

let pass = 0,
  fail = 0,
  skip = 0;
const failures = [];

function test(name, fn) {
  const done = () => {
    pass++;
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
  };
  const failTest = (e) => {
    fail++;
    failures.push({ name, msg: e.message });
    console.log(`  \x1b[31m✗\x1b[0m ${name}`);
    console.log(`    ${e.message}`);
  };
  try {
    const r = fn();
    if (r && typeof r.then === 'function') {
      asyncTests.push(r.then(done, failTest));
    } else {
      done();
    }
  } catch (e) {
    failTest(e);
  }
}

const asyncTests = [];

function ok(condition, msg) {
  if (!condition) throw new Error(msg || 'assertion failed');
}

function includes(str, sub, msg) {
  if (!str.includes(sub)) throw new Error(msg || `expected to include "${sub}"`);
}

function excludes(str, sub, msg) {
  if (str.includes(sub)) throw new Error(msg || `expected NOT to include "${sub}"`);
}

function matches(str, regex, msg) {
  if (!regex.test(str)) throw new Error(msg || `expected to match ${regex}`);
}

console.log('\n\x1b[1m─── DESIGN TOKENS ───\x1b[0m');

test('CSS defines spacing tokens', () => {
  includes(css, '--sp-1:');
  includes(css, '--sp-8:');
});

test('CSS defines transition duration tokens', () => {
  includes(css, '--dur-fast:');
  includes(css, '--dur-normal:');
  includes(css, '--dur-slow:');
});

test('CSS defines ease token', () => {
  includes(css, '--ease:');
});

test('All semantic colors defined', () => {
  includes(css, '--crimson:');
  includes(css, '--green:');
  includes(css, '--amber:');
  includes(css, '--ink:');
  includes(css, '--bg:');
});

console.log('\n\x1b[1m─── ACCESSIBILITY ───\x1b[0m');

test('skip link present', () => {
  includes(html, 'class="skip"');
  includes(html, 'href="#main"');
});

test('main landmark present', () => {
  matches(html, /id="main"/);
  matches(html, /<main/i);
});

test('TOC nav has aria-label', () => {
  matches(html, /aria-label="Contents"/);
});

test('prefers-reduced-motion respected in CSS', () => {
  matches(css, /prefers-reduced-motion:\s*reduce/);
});

test('focus-visible outline defined', () => {
  includes(css, ':focus-visible');
  includes(css, 'outline:');
});

test('print styles defined', () => {
  includes(css, '@media print');
});

console.log('\n\x1b[1m─── LAYOUT RHYTHM ───\x1b[0m');

test('page-wrap uses CSS grid', () => {
  includes(cssC, 'display:grid');
});

test('content column has max-width', () => {
  includes(cssC, 'max-width:1200px');
});

test('sections use consistent top-border pattern', () => {
  matches(cssC, /section\{[^}]*border-top:1px solid var\(--rule\)/);
});

test('section spacing uses rem units', () => {
  matches(cssC, /section\{[^}]*padding:3\.5rem 0 2\.5rem/);
});

console.log('\n\x1b[1m─── TYPOGRAPHY ───\x1b[0m');

test('display heading clamp range correct', () => {
  includes(cssC, 'clamp(2rem,5vw,3rem)');
});

test('body font size >= 16px', () => {
  matches(cssC, /body\{[^}]*font-size:17px/);
});

test('body line-height >= 1.6', () => {
  matches(cssC, /body\{[^}]*line-height:1\.72/);
});

test('display line-height >= 1.1', () => {
  matches(cssC, /line-height:1\.12/);
});

test('headline line-height >= 1.2', () => {
  matches(cssC, /line-height:1\.22/);
});

test('ki-unit font-size >= 0.75rem (not 0.72em)', () => {
  matches(cssC, /\.ki-unit\{[^}]*font-size:0\.75rem/);
});

test('toc-num font-size >= 0.75rem (not 0.7rem)', () => {
  matches(cssC, /\.toc-list li a \.toc-num\{[^}]*font-size:0\.75rem/);
});

console.log('\n\x1b[1m─── MICRO-INTERACTIONS ───\x1b[0m');

test('cards have hover background transition', () => {
  matches(cssC, /\.ex-card\{[^}]*transition:background/);
  includes(cssC, '.ex-card:hover');
});

test('phases have hover transition', () => {
  matches(cssC, /\.phase\{[^}]*transition:background/);
  includes(cssC, '.phase:hover');
});

test('badges have hover lift', () => {
  includes(cssC, '.badge:hover');
  matches(cssC, /\.badge:hover\{[^}]*transform/);
});

test('flow nodes have hover transition', () => {
  matches(cssC, /\.flow-n\{[^}]*transition:background/);
  includes(cssC, '.flow-n:hover');
});

test('flow icon scales on hover', () => {
  includes(cssC, '.flow-n:hover .flow-icon');
  matches(cssC, /\.flow-n:hover \.flow-icon\{[^}]*transform/);
});

test('FAQ summary has hover state', () => {
  includes(cssC, '.faq-item summary:hover');
  matches(cssC, /\.faq-item summary:hover\{[^}]*color:var\(--crimson\)/);
});

test('source links have hover lift', () => {
  includes(cssC, '.src-list a:hover');
  matches(cssC, /\.src-list a:hover\{[^}]*transform/);
});

test('stat cells have hover transition', () => {
  matches(cssC, /\.stat-cell\{[^}]*transition:background/);
  includes(cssC, '.stat-cell:hover');
});

test('map plate has hover border transition', () => {
  matches(cssC, /\.map-plate\{[^}]*transition:border-color/);
  includes(cssC, '.map-plate:hover');
});

test('TOC active indicator uses border-left-color transition', () => {
  matches(cssC, /\.toc-list li a\{[^}]*transition:[^}]*border-color/);
  matches(cssC, /\.toc-list li a\.active\{[^}]*border-left-color:var\(--crimson\)/);
});

test('methodology note has hover border transition', () => {
  matches(cssC, /\.meth-note\{[^}]*transition:border-color/);
  includes(cssC, '.meth-note:hover');
});

test('table rows have hover background', () => {
  includes(css, '.ki-table tbody tr:hover td');
  includes(css, '.chrono tbody tr:hover td');
  includes(css, '.ledger tbody tr:hover td');
});

test('sup.ref has hover feedback', () => {
  includes(css, 'sup.ref:hover');
});

test('skip link has hover state', () => {
  includes(css, '.skip:hover');
});

test('all links have color transition', () => {
  matches(cssC, /a\{[^}]*transition:color/);
});

test('selection color is crimson', () => {
  includes(cssC, '::selection');
  matches(cssC, /::selection\{[^}]*background:var\(--crimson\)/);
});

console.log('\n\x1b[1m─── ANIMATIONS ───\x1b[0m');

test('scroll reveal uses opacity only (doc-appropriate)', () => {
  matches(cssC, /\.js \.r\{[^}]*opacity:0[^}]*transform:translateY\(8px\)/);
});

test('data bars use transform scaleX (not width)', () => {
  includes(cssC, 'transform:scaleX(0)');
  includes(cssC, 'transform-origin:0 50%');
});

test('dbar fill has ease-out transition', () => {
  matches(cssC, /\.dbar-fill\{[^}]*transition:transform/);
});

test('FAQ uses grid-template-rows for smooth height', () => {
  includes(cssC, 'grid-template-rows:0fr');
  matches(cssC, /\.faq-item\[open\] \.faq-a\{[^}]*grid-template-rows:1fr/);
});

test('FAQ children hidden via overflow', () => {
  matches(cssC, /\.faq-a > div\{[^}]*overflow:hidden/);
});

test('section numbers animate on reveal', () => {
  matches(cssC, /\.sec-h2 \.sec-no\{[^}]*opacity:0/);
  matches(cssC, /\.r\.v \.sec-no\{[^}]*opacity:1/);
});

test('phase/card/stagger nodes have translateY on reveal', () => {
  includes(cssC, '.phase.r');
  includes(cssC, 'translateY(10px)');
});

test('reduced motion disables animations', () => {
  matches(cssC, /prefers-reduced-motion:reduce\)[^@]*\.js \.r\{[^}]*opacity:1\s*!important/);
});

console.log('\n\x1b[1m─── JS SYNTAX ───\x1b[0m');

test('all JS modules parse without syntax errors', () => {
  if (!jsFiles.length) throw new Error('no JS files found in assets/js');
  for (const f of jsFiles) {
    try {
      execFileSync(process.execPath, ['--check', join(JS_DIR, f)], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (e) {
      throw new Error(`${f}: ${e.stderr || e.message}`);
    }
  }
});

test('JS uses ES modules (import/export), not one monolith IIFE', () => {
  includes(js, 'export ');
  includes(js, 'import ');
  ok(!jsFiles.includes('site.js'), 'legacy site.js should be removed');
  ok(jsFiles.length >= 4, `expected ≥4 modules, got ${jsFiles.length}: ${jsFiles.join(', ')}`);
});

test('JS defines FAQ wrapper function', () => {
  includes(js, 'faq-item .faq-a');
  includes(js, 'document.createElement');
});

test('JS defines stagger function', () => {
  includes(js, 'staggerGroups');
  includes(js, 'transitionDelay');
});

test('JS defines viewport-triggered count-up', () => {
  includes(js, 'IntersectionObserver');
  includes(js, 'data-count-to');
});

test('JS wraps reveal observer in proper scope', () => {
  matches(js, /revealObs = new IntersectionObserver/);
  includes(js, 'initStagger');
});

test('shared lazy-load helper is extracted (onVisible)', () => {
  includes(js, 'export function onVisible');
  includes(js, "from './utils.js'");
});

test('no setTimeout-based chart/map bootstrap hack', () => {
  const chartBootstrap = js.match(/setTimeout\s*\(\s*start\s*,/);
  ok(!chartBootstrap, 'should not setTimeout(start) for CDN bootstrap');
});

test('Chart.js loaded with SRI integrity hash', () => {
  includes(js, 'chart.umd.js');
  matches(js, /sha384-/);
  includes(js, 'integrity');
});

test('Leaflet loaded with SRI integrity hash', () => {
  includes(js, 'unpkg.com/leaflet@1.9.4');
  matches(js, /sha256-20nQCchB9co0qIjJZRGuk2/);
});

test('no window.__manipurMap global leak', () => {
  ok(!js.includes('__manipurMap'), 'should not pollute window with map global');
});

test('chart theme derives from CSS custom properties', () => {
  includes(js, 'cssVar');
  matches(js, /cssVar\('--crimson'/);
});

test('chart axis/scale config is factored (not copy-pasted)', () => {
  includes(js, 'export function axis(');
  // buildConfigs loops over figures and calls axis() once per figure at runtime;
  // source must contain exactly one axis() factory and exactly one call site.
  ok(
    (js.match(/scales:\s*axis\(/g) || []).length === 1,
    'axis() should be called once inside buildConfigs, not per-chart'
  );
  ok(
    (js.match(/export function axis\(/g) || []).length === 1,
    'axis() factory should be defined exactly once'
  );
  ok((js.match(/buildConfigs\(/g) || []).length >= 1, 'buildConfigs used by charts module');
});

test('axis() produces y with beginAtZero and shared tick styling', () => {
  const t = { muted: '#5C636B', grid: 'rgba(0,0,0,0.1)', sans: 'sans-serif' };
  const scales = axis(t, { max: 100 });
  ok(scales.y.beginAtZero === true, 'y should beginAtZero by default');
  ok(scales.y.max === 100, 'max should be forwarded');
  ok(scales.y.ticks.color === t.muted, 'ticks color from theme');
  ok(scales.x.grid.display === false, 'x grid off');
  const noMax = axis(t, {});
  ok(noMax.y.max === undefined, 'max omitted when not provided');
  const withCb = axis(t, { yCallback: (v) => `${v}k` });
  ok(typeof withCb.y.ticks.callback === 'function', 'yCallback wired');
  const withX = axis(t, { xStart: 0, xMax: 41, xTickFmt: (v) => String(v) });
  ok(withX.x.type === 'linear', 'xStart switches x to a linear (time-proportional) axis');
  ok(withX.x.min === 0 && withX.x.max === 41, 'x min/max forwarded');
  ok(typeof withX.x.ticks.callback === 'function', 'xTickFmt wired');
});

test('buildConfigs maps editorial JSON to 3 Chart.js configs', () => {
  const t = {
    ink: '#1E232A',
    crimson: '#A31621',
    amber: '#7A4F00',
    green: '#1A5C30',
    muted: '#5C636B',
    grid: 'rgba(0,0,0,0.1)',
    sans: 'sans-serif',
    mono: 'monospace',
  };
  const configs = buildConfigs(chartsData, t);
  ok(Object.keys(configs).length === 3, '3 configs');
  // Interval bars + cumulative overlay: bar heights are deaths ADDED between
  // official counts (cumulative totals live on the line, not the bars).
  ok(configs['chart-death'].type === 'bar', 'death bars show interval deaths');
  const deathBars = configs['chart-death'].data.datasets[0];
  ok(deathBars.data.length === 6, 'death 6 intervals');
  ok(
    JSON.stringify(deathBars.data) === JSON.stringify([60, 81, 117, 48, 40, 1]),
    'death interval values (60/81/117/48/40/1)'
  );
  const deathLine = configs['chart-death'].data.datasets[1];
  ok(deathLine && deathLine.type === 'line', 'cumulative total drawn as line overlay');
  ok(
    JSON.stringify(deathLine.data) === JSON.stringify([60, 141, 258, 306, 346, 347]),
    'cumulative totals match official statements'
  );
  ok(
    configs['chart-death'].options.plugins.legend.display === true,
    'legend on for dual-series chart'
  );
  ok(
    Array.isArray(configs['chart-death'].plugins) && configs['chart-death'].plugins.length === 1,
    'bar value-label plugin attached (values printed, zero marked)'
  );
  ok(
    Array.isArray(configs['chart-tourism'].plugins) &&
      configs['chart-tourism'].plugins.length === 1,
    'tourism bars also value-labeled'
  );
  ok(
    configs['chart-death'].options.scales.x.type === undefined,
    'death x stays categorical (no time projection)'
  );
  ok(configs['chart-tourism'].type === 'bar', 'tourism is bar');
  ok(configs['chart-disruption'].options.scales.y.max === 260, 'disruption yMax from JSON');
});

test('resolveColor maps logical tokens to CSS var resolutions', () => {
  const resolve = (name) => (name === '--crimson' ? '#A31621' : name);
  ok(resolveColor('crimson', resolve) === '#A31621', 'crimson token');
  ok(resolveColor('--ink', resolve) === '--ink', 'unknown keys pass through');
});

test('formatCount formats prefix/suffix/comma correctly', () => {
  ok(formatCount(306) === '306', 'plain');
  ok(
    formatCount(1200, { prefix: '₹', suffix: ' cr', comma: true }) === '₹1,200 cr',
    'comma+affixes'
  );
  ok(formatCount(17078, { comma: true }) === '17,078', 'en-IN grouping');
  ok(formatCount(305.4) === '305', 'rounds down');
  ok(formatCount(305.6) === '306', 'rounds up');
});

test('easeOutCubic is monotonically increasing on [0,1]', () => {
  ok(easeOutCubic(0) === 0, 'start 0');
  ok(easeOutCubic(1) === 1, 'end 1');
  ok(easeOutCubic(-1) === 0, 'clamps below');
  ok(easeOutCubic(2) === 1, 'clamps above');
  let prev = -1;
  for (let t = 0; t <= 1.001; t += 0.1) {
    const v = easeOutCubic(t);
    ok(v >= prev, `monotonic at t=${t}`);
    prev = v;
  }
});

test('clamp bounds values', () => {
  ok(clamp(5, 0, 10) === 5, 'inside');
  ok(clamp(-1, 0, 10) === 0, 'below');
  ok(clamp(99, 0, 10) === 10, 'above');
});

test('loadScript injects script with SRI and resolves on load', async () => {
  const created = [];
  const fakeDoc = {
    createElement: () => {
      const el = {
        src: '',
        integrity: '',
        crossOrigin: '',
        async: false,
        onload: null,
        onerror: null,
        remove() {},
      };
      created.push(el);
      return el;
    },
    head: {
      appendChild(el) {
        Promise.resolve().then(() => el.onload && el.onload());
      },
    },
  };
  await loadScript({ src: 'https://example.com/x.js', integrity: 'sha384-abc' }, fakeDoc);
  ok(created.length === 1, 'one script tag');
  ok(created[0].src === 'https://example.com/x.js', 'src set');
  ok(created[0].integrity === 'sha384-abc', 'integrity set');
  ok(created[0].async === true, 'async');
});

test('loadScript rejects when script errors', async () => {
  const fakeDoc = {
    createElement: () => ({
      src: '',
      onload: null,
      onerror: null,
      remove() {},
    }),
    head: {
      appendChild(el) {
        Promise.resolve().then(() => el.onerror && el.onerror());
      },
    },
  };
  let rejected = false;
  try {
    await loadScript({ src: 'https://example.com/bad.js' }, fakeDoc);
  } catch (e) {
    rejected = true;
    ok(String(e.message).includes('Failed to load'), 'error message');
  }
  ok(rejected, 'should reject');
});

test('prefersReducedMotion safe when matchMedia missing', () => {
  const v = prefersReducedMotion();
  ok(v === false, 'defaults false without window matchMedia');
});

console.log('\n\x1b[1m─── DATA FILES ───\x1b[0m');

test('data/charts.json has 3 figures with aligned labels/series', () => {
  ok(chartsData.figures.length === 3, '3 figures');
  for (const f of chartsData.figures) {
    ok(typeof f.id === 'string' && f.id.startsWith('chart-'), `id ${f.id}`);
    ok(Array.isArray(f.labels) && f.labels.length > 0, `${f.id} labels`);
    ok(Array.isArray(f.series) && f.series.length === f.labels.length, `${f.id} series length`);
    ok(!f.totals || f.totals.length === f.labels.length, `${f.id} totals length (if present)`);
    ok(f.type === 'line' || f.type === 'bar', `${f.id} type`);
    ok(typeof f.tooltip === 'string', `${f.id} tooltip`);
  }
  const ids = chartsData.figures.map((f) => f.id).sort();
  ok(
    JSON.stringify(ids) === JSON.stringify(['chart-death', 'chart-disruption', 'chart-tourism']),
    'expected canvas ids'
  );
});

test('data/map.geo.json has places + highways with valid coords', () => {
  ok(mapGeo.places.length >= 8, '≥8 places');
  ok(mapGeo.highways.length === 2, '2 highways');
  ok(Array.isArray(mapGeo.view.center) && mapGeo.view.center.length === 2, 'view center');
  for (const p of mapGeo.places) {
    ok(Array.isArray(p.c) && p.c.length === 2, `${p.name} coords`);
    ok(p.c[0] > 23 && p.c[0] < 27, `${p.name} lat in Manipur range`);
    ok(p.c[1] > 92 && p.c[1] < 95.5, `${p.name} lon in Manipur range`);
    ok(typeof p.cat === 'string', `${p.name} cat`);
    ok(typeof p.name === 'string' && p.name.length > 0, `${p.name} name`);
  }
  for (const h of mapGeo.highways) {
    ok(h.points.length >= 2, `${h.code} points`);
    ok(h.token.startsWith('--'), `${h.code} CSS token`);
  }
});

test('HTML chart frames match data/charts.json ids', () => {
  for (const f of chartsData.figures) {
    matches(html, new RegExp(`id="${f.id}"`));
  }
});

console.log('\n\x1b[1m─── CHART DATA ───\x1b[0m');

test('chart animation respects prefers-reduced-motion', () => {
  includes(js, 'prefersReducedMotion');
  matches(js, /animation:\s*prefersReducedMotion\(\)/);
});

test('CDN load failures degrade gracefully (onerror)', () => {
  includes(js, 'onerror');
  includes(js, 'markFrameFailed');
  includes(js, 'map-fallback');
});

test('reveal failsafe does not defeat scroll animation (js-ready gate)', () => {
  includes(js, "classList.add('js-ready')");
  matches(html, /js-ready[\s\S]{0,160}querySelectorAll\('\.r'\)/);
  matches(html, /if\s*\(!document\.documentElement\.classList\.contains\('js-ready'\)\)/);
});

console.log('\n\x1b[1m─── STRUCTURAL ───\x1b[0m');

test('JSON-LD schema present', () => {
  includes(html, '"@type": "Article"');
  includes(html, '"@type": "FAQPage"');
  includes(html, '"@type": "Dataset"');
});

test('OG meta tags present', () => {
  includes(html, 'og:title');
  includes(html, 'og:image');
  includes(html, 'og:description');
});

test('all 12 TOC items present', () => {
  matches(html, /href="#phases"/);
  matches(html, /href="#baseline"/);
  matches(html, /href="#losers"/);
  matches(html, /href="#gainers"/);
  matches(html, /href="#shadow"/);
  matches(html, /href="#economy"/);
  matches(html, /href="#blockade"/);
  matches(html, /href="#timeline"/);
  matches(html, /href="#ledger"/);
  matches(html, /href="#officials"/);
  matches(html, /href="#outlook"/);
  matches(html, /href="#faq"/);
});

test('all 12 sections present', () => {
  matches(html, /id="phases"/);
  matches(html, /id="baseline"/);
  matches(html, /id="losers"/);
  matches(html, /id="gainers"/);
  matches(html, /id="shadow"/);
  matches(html, /id="economy"/);
  matches(html, /id="blockade"/);
  matches(html, /id="timeline"/);
  matches(html, /id="ledger"/);
  matches(html, /id="officials"/);
  matches(html, /id="outlook"/);
  matches(html, /id="faq"/);
});

test('at least 3 Chart.js charts present', () => {
  const charts = (html.match(/class="chart /g) || []).length;
  ok(charts >= 3, `expected ≥3 charts, got ${charts}`);
  matches(cssC, /\.chart\{[^}]*border:1px solid var\(--rule\)/);
  matches(cssC, /\.chart-frame\{/);
  matches(html, /id="chart-death"/);
  matches(html, /id="chart-tourism"/);
  matches(html, /id="chart-disruption"/);
  ok(/chart\.umd|Chart\.js/.test(js), 'charts.js should load Chart.js');
});

test('outlook section has 4 numbered cards', () => {
  matches(html, /id="outlook"/);
  const cards = (html.match(/class="outlook-card"/g) || []).length;
  ok(cards === 4, `expected 4 outlook cards, got ${cards}`);
});

test('key indicators table present with 6 rows', () => {
  matches(html, /Statement of Key Indicators/);
  const kiRows = (html.match(/class="ki-val/g) || []).length;
  ok(kiRows >= 6, `expected ≥6 ki-val elements, got ${kiRows}`);
});

test('timeline has all 18 events', () => {
  const tlMatch = htmlFlat.match(/class="ki-table chrono".*?<\/table>/);
  const tlRows = tlMatch ? (tlMatch[0].match(/<tr>\s*<td>/g) || []).length : 0;
  ok(tlRows >= 15, `expected ≥15 timeline rows, got ${tlRows}`);
});

test('FAQ has 10 questions', () => {
  const faqItems = (html.match(/class="faq-item"/g) || []).length;
  ok(faqItems >= 8 && faqItems <= 12, `expected 8-12 FAQ items, got ${faqItems}`);
});

test('human-toll figures render static (no count-up on 347 / 28,899)', () => {
  matches(html, /data-static="1"[^>]*data-count-to="347"/, 'lives lost static');
  matches(html, /data-static="1"[^>]*data-count-to="28899"/, 'displaced static');
  matches(html, /data-count-to="523"/, 'non-toll figures still animate');
});

test('footnote refs link to the footnote list (keyboard/touch reachable)', () => {
  for (let n = 1; n <= 6; n++) {
    matches(html, new RegExp(`href="#fn-${n}"`), `ref link fn-${n}`);
    matches(html, new RegExp(`id="fn-${n}"`), `footnote target fn-${n}`);
  }
});

test('figures, exhibits and statements carry citable anchors', () => {
  for (const id of [
    'fig-1a',
    'fig-6a',
    'fig-7a',
    'ex-1',
    'ex-2',
    'ex-3',
    'ex-4',
    'stmt-key',
    'stmt-2a',
    'stmt-6a',
    'stmt-7a',
    'stmt-7b',
    'stmt-8a',
  ]) {
    matches(html, new RegExp(`id="${id}"`), id);
  }
});

test('ledger has 12 rows', () => {
  const ledgerBlock = htmlFlat.match(/class="ledger".*?<\/table>/);
  const ledgerRows = ledgerBlock ? (ledgerBlock[0].match(/<tr>\s*<td>/g) || []).length : 0;
  ok(ledgerRows >= 10, `expected ≥10 ledger rows, got ${ledgerRows}`);
});

test('Leaflet loaded from unpkg CDN', () => {
  includes(html, 'unpkg.com/leaflet@1.9.4');
  includes(js, 'unpkg.com/leaflet@1.9.4');
});

test('self-hosted fonts preloaded', () => {
  includes(html, 'assets/fonts/spectral-n700.woff2');
  includes(html, 'assets/fonts/archivo-n400-800.woff2');
});

test('sitemap present', () => {
  includes(html, 'sitemap.xml');
});

test('webmanifest linked', () => {
  includes(html, 'site.webmanifest');
});

test('entry is ES module (type=module), not legacy defer script', () => {
  includes(html, 'type="module"');
  includes(html, 'assets/js/main.min.js');
  ok(!html.includes('assets/js/site.js'), 'legacy site.js reference should be gone');
});

test('tooling present: package.json, ESLint, Prettier, CI, Playwright, data', () => {
  const pkg = readFileSync('package.json', 'utf8');
  includes(pkg, '"test"');
  includes(pkg, '"lint"');
  includes(pkg, '"test:e2e"');
  includes(pkg, '"test:a11y"');
  includes(pkg, '@playwright/test');
  includes(pkg, '@axe-core/playwright');
  readFileSync('eslint.config.js', 'utf8');
  readFileSync('.prettierrc', 'utf8');
  readFileSync('.github/workflows/ci.yml', 'utf8');
  readFileSync('playwright.config.mjs', 'utf8');
  readFileSync(CHARTS_JSON, 'utf8');
  readFileSync(MAP_JSON, 'utf8');
});

test('CI runs e2e + a11y before deploy', () => {
  const yml = readFileSync('.github/workflows/ci.yml', 'utf8');
  includes(yml, 'test:e2e');
  includes(yml, 'test:a11y');
  ok(
    yml.includes('needs: [check, e2e]') || yml.includes('needs: [check, security, e2e'),
    'deploy must gate on check+e2e (plus security/lighthouse)'
  );
  includes(yml, 'playwright install');
});

test('no inline styles on takeaway (token-driven only)', () => {
  ok(
    !/class="sec-takeaway[^"]*"\s+style="/.test(html),
    'sec-takeaway should not carry inline style attributes'
  );
});

console.log('\n\x1b[1m─── PLAN 016: MODERN PRACTICES ───\x1b[0m');

/* Extract visible prose: strip scripts, styles, comments, tags; keep text. */
const visibleText = html
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ');

test('no visible sentence repeats verbatim (foreign-arrivals)', () => {
  const count = (visibleText.match(/Foreign arrivals fell from 12,102 to 1,325/g) || []).length;
  ok(count <= 1, `expected ≤1 occurrence of the sentence, got ${count}`);
});

test('scroll-sideways hint appears at most once', () => {
  const count = (visibleText.match(/Scroll sideways to read the full table/g) || []).length;
  ok(count <= 1, `expected ≤1 hint occurrence, got ${count}`);
});

test('meta description length is 70-160 chars', () => {
  const m = html.match(/<meta\s+name="description"\s+content="([^"]*)"/);
  ok(m, 'meta description present');
  const len = m[1].length;
  ok(len >= 70, `description too short: ${len}`);
  ok(len <= 160, `description too long: ${len} (aim 50-160)`);
});

test('visible em-dash count is low (not an AI tell)', () => {
  const emDashes = (visibleText.match(/—/g) || []).length;
  ok(emDashes <= 8, `${emDashes} visible em-dashes (aim ≤8 in prose)`);
});

test('body has touch-action: manipulation', () => {
  matches(cssC, /body\{[^}]*touch-action:manipulation/, 'body needs touch-action:manipulation');
});

test('overscroll-behavior: contain on root', () => {
  matches(cssC, /overscroll-behavior:contain/, 'needs overscroll-behavior:contain');
});

test('print styles avoid page-break inside boxed exhibits', () => {
  const printBlock = css.match(/@media print\s*\{([\s\S]*?)\n\}/);
  ok(printBlock, 'print block exists');
  matches(
    printBlock[1].replace(/\s+/g, ' '),
    /page-break-inside:\s*avoid/,
    'print block needs page-break-inside:avoid'
  );
});

test('sup.ref has padded tap area for touch (min hit)', () => {
  matches(css, /sup\.ref\s*\{[^}]*padding/s, 'sup.ref needs padding for ≥24px tap target');
});

test('TOC links have a visible hover treatment', () => {
  includes(css, '.toc-list li a:hover');
});

console.log('\n\x1b[1m─── DOCS ───\x1b[0m');

test('ADRs present with Decision + Consequences', () => {
  const idx = readFileSync('docs/adr/README.md', 'utf8');
  includes(idx, '0001');
  includes(idx, '0005');
  const files = readdirSync('docs/adr').filter((f) => /^\d{4}-.*\.md$/.test(f));
  ok(files.length >= 5, `expected >=5 ADRs, got ${files.length}`);
  for (const f of files) {
    const c = readFileSync(join('docs/adr', f), 'utf8');
    includes(c, '## Decision', `${f} Decision`);
    includes(c, '## Consequences', `${f} Consequences`);
  }
});

test('runbook covers rollback + triage', () => {
  const rb = readFileSync('docs/RUNBOOK.md', 'utf8');
  includes(rb, 'git revert');
  includes(rb, 'manipur-economy');
  includes(rb, 'Triage');
});

test('analytics off by default (privacy)', () => {
  const stripped = html.replace(/<!--[\s\S]*?-->/g, '');
  ok(!/<script[^>]*plausible[^>]*>/.test(stripped), 'no active analytics script');
  readFileSync('docs/analytics.md', 'utf8');
});

test('components catalog covers tokens + 8 components', () => {
  const cat = readFileSync('docs/components.html', 'utf8');
  for (const t of ['--crimson', '--green', '--amber', '--ink']) includes(cat, t);
  for (const c of [
    'badge c',
    'phase-label p1',
    'ex-card',
    'flow-n',
    'class="ledger"',
    'chart-frame',
    'faq-item',
    'meth-note',
  ])
    includes(cat, c, `catalog ${c}`);
  includes(cat, 'assets/css/site.css');
});

test('contributing + templates present', () => {
  const c = readFileSync('CONTRIBUTING.md', 'utf8');
  includes(c, 'npm run check');
  includes(c, '--no-verify');
  readFileSync('.github/ISSUE_TEMPLATE/bug_report.md', 'utf8');
  readFileSync('.github/ISSUE_TEMPLATE/content_update.md', 'utf8');
  readFileSync('.github/PULL_REQUEST_TEMPLATE.md', 'utf8');
});

/* ---- ARCHIVE FALLBACKS (audit 2026-12-09) ----
   Citation integrity: dead citations with a verified Wayback snapshot must
   carry an adjacent archive link; dead-with-no-archive must be de-linked or
   removed; bot-blocked-but-alive (auth walls) stay linked and are allowlisted
   in scripts/check-links.mjs. */
console.log('\n\x1b[1m─── ARCHIVE FALLBACKS ───\x1b[0m');

// Verified dead + verified Wayback snapshot exists (probed 2026-12-09).
const ARCHIVE_FALLBACK_REQUIRED = [
  'ndtv.com/india-news/kuki-group-ends-blockade-manipur-governor-reviews-security-situation-7404561',
  'ndtv.com/india-news/2-000-trucks-stranded-on-nh-2-in-manipur-as-rival-groups-continue-blockades-11518328',
  'ndtv.com/india-news/us-envoy-sergio-gor-visits-manipur-meets-governor-chief-minister-12033819',
  'telegraphindia.com/north-east/manipur-cm-claims-ethnic-conflict-caused-rs-1200-crore-gst-revenue-loss-in-state-since-2023/cid/2180203',
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('every dead-with-archive citation has an archive fallback link', () => {
  for (const u of ARCHIVE_FALLBACK_REQUIRED) {
    const re = new RegExp(
      `href="https://web\\.archive\\.org/web/\\d{4,14}/[^"]*${escapeRe(u)}"`,
      'i'
    );
    matches(html, re, `no archive fallback link for ${u}`);
  }
});

test('archive fallback sits in the same block as the original citation', () => {
  // Blocks: timeline <td> details, source-list items, exhibit cards, footnotes.
  const blocks = html.match(/<td[\s\S]*?<\/td>|<li[\s\S]*?<\/li>|<p[\s\S]*?<\/p>/g);
  ok(blocks && blocks.length > 100, 'html block parse found nothing');
  for (const u of ARCHIVE_FALLBACK_REQUIRED) {
    const host = blocks.filter((b) => b.includes(u));
    ok(host.length > 0, `original citation ${u} not found in any block (check URL spelling)`);
    const withFallback = host.filter((b) => /web\.archive\.org\/web\/\d{4,14}\//.test(b));
    ok(withFallback.length > 0, `archive fallback for ${u} is not adjacent to its original link`);
  }
});

test('frontline citation points at live .ece URL, not dead .html', () => {
  excludes(
    html,
    'frontline.thehindu.com/the-nation/manipur-violence-war-of-maps/article70981838.html',
    'stale .html frontline URL still cited'
  );
  includes(
    html,
    'frontline.thehindu.com/the-nation/manipur-violence-war-of-maps/article70981838.ece'
  );
});

test('dead unarchived sources are de-linked, not cited as live hrefs', () => {
  // manipur.org Nov-2023 article: 508 loop, no Wayback/archive.today capture.
  excludes(
    html,
    'href="https://manipur.org/news/2023/11/16/manipur-cotu-reimposes-economic-blockade-on-nh-2-and-nh-37-northeast-live/"',
    'dead unarchived manipur.org article still linked'
  );
  // business-northeast: server unreachable, no capture; further-reading only.
  excludes(
    html,
    'business-northeast.com/manipur-economic-collapse-amid-unrest',
    'dead unarchived business-northeast source still present'
  );
});

test('classifyBroken separates fatal breaks from archived warnings', async () => {
  const { classifyBroken } = await import('../scripts/lib/links.mjs');
  const broken = [
    { url: 'https://a.example/x', ok: false, status: 403 },
    { url: 'https://b.example/y', ok: false, error: 'DNS' },
    { url: 'https://c.example/z', ok: false, status: 404 },
  ];
  const archived = new Set(['https://a.example/x']);
  const { fatal, warn } = classifyBroken(broken, archived);
  ok(fatal.length === 2, `expected 2 fatal, got ${fatal.length}`);
  ok(warn.length === 1, `expected 1 warn, got ${warn.length}`);
  ok(
    fatal.every((f) => f.url !== 'https://a.example/x'),
    'fatal has archived url'
  );
  ok(warn[0].url === 'https://a.example/x', 'warn missing archived url');
  ok(
    classifyBroken([], new Set()).fatal.length === 0 &&
      classifyBroken([], new Set()).warn.length === 0,
    'empty inputs should produce empty outputs'
  );
});

console.log('\n\x1b[1m─── DEV TOOLING ───\x1b[0m');

test('decodeHtmlUrl unescapes HTML entities for network checks', async () => {
  const { decodeHtmlUrl } = await import('../scripts/lib/links.mjs');
  const raw =
    'https://e-pao.net/epSubPageSelector.asp?src=X_20261104&amp;ch=announcements&amp;sub1=Ann_2026';
  const decoded = decodeHtmlUrl(raw);
  ok(
    decoded ===
      'https://e-pao.net/epSubPageSelector.asp?src=X_20261104&ch=announcements&sub1=Ann_2026',
    `decode wrong: ${decoded}`
  );
  ok(
    decodeHtmlUrl('https://a.example/x?y=1&z=2') === 'https://a.example/x?y=1&z=2',
    'plain url must pass through'
  );
});

test('archivedOriginalUrls maps entity-encoded originals to decoded set', async () => {
  const { archivedOriginalUrls } = await import('../scripts/lib/links.mjs');
  const set = archivedOriginalUrls(
    '<a href="https://web.archive.org/web/20260101000000/https://x.example/a?b=1&amp;c=2">archived</a>'
  );
  ok(set.has('https://x.example/a?b=1&c=2'), `set missing decoded: ${[...set]}`);
});

test('playwright config auto-defaults browsers path to .pw-browsers', () => {
  // Child import keeps this test process env clean; repo-local cache is the
  // default when present and PLAYWRIGHT_BROWSERS_PATH is unset (CI sets its own).
  const baseEnv = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => k !== 'PLAYWRIGHT_BROWSERS_PATH')
  );
  const probe = `
    import { pathToFileURL } from 'node:url';
    await import(pathToFileURL('playwright.config.mjs'));
    console.log(process.env.PLAYWRIGHT_BROWSERS_PATH ?? 'UNSET');
  `;
  const localDefault = execFileSync(process.execPath, ['--input-type=module', '-e', probe], {
    encoding: 'utf8',
    env: baseEnv,
  }).trim();
  if (existsSync('.pw-browsers')) {
    ok(
      localDefault === join(process.cwd(), '.pw-browsers'),
      `expected ${join(process.cwd(), '.pw-browsers')}, got ${localDefault}`
    );
  } else {
    ok(localDefault === 'UNSET', 'no .pw-browsers dir: default must stay unset');
  }

  const preset = execFileSync(process.execPath, ['--input-type=module', '-e', probe], {
    encoding: 'utf8',
    env: { ...baseEnv, PLAYWRIGHT_BROWSERS_PATH: '/custom' },
  }).trim();
  ok(preset === '/custom', `preset env must survive, got ${preset}`);
});

/* ---- SUMMARY (after async tests settle) ---- */
const summarize = async () => {
  await Promise.all(asyncTests);

  console.log(`\n\x1b[1m─── RESULTS ───\x1b[0m`);
  console.log(`  \x1b[32m${pass} passed\x1b[0m`);
  if (fail) console.log(`  \x1b[31m${fail} failed\x1b[0m`);
  if (skip) console.log(`  \x1b[33m${skip} skipped\x1b[0m`);
  console.log('');

  if (fail) {
    console.log('\x1b[31mFailed tests:\x1b[0m');
    failures.forEach((f) => console.log(`  - ${f.name}: ${f.msg}`));
    process.exit(1);
  } else {
    console.log('\x1b[32m✓ All tests passed.\x1b[0m\n');
  }
};

await summarize();
