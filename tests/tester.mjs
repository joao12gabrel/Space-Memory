/* Testador automático Space Memory (headless, sem dependências).
   Uso: node tests/tester.mjs [--out pasta]
   Testa: sintaxe de todos os app-v*.js, parser desenho gato+cão e outros
   casos, SVG válido, sanitização Ember, index/version/scripts, docs Meta.
   Escreve relatório JSON/MD + captura SVG do gato+cão. Sai 1 se falhar. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outArg = process.argv.indexOf('--out');
const outDir = outArg > -1 ? process.argv[outArg + 1] : path.join(root, 'tests', 'report');
fs.mkdirSync(outDir, {recursive: true});
const results = [];
const check = (name, ok, detail = '') => {
  results.push({name, ok: !!ok, detail});
  console.log((ok ? '✅ ' : '❌ ') + name + (detail ? ' — ' + detail : ''));
};

// 1) sintaxe de todos os scripts da app
const webDir = path.join(root, 'web');
const scripts = fs.readdirSync(webDir).filter(f => /^app-v\d+\.js$/.test(f)).sort();
let syntaxBad = [];
for (const f of scripts) {
  try { execFileSync(process.execPath, ['--check', path.join(webDir, f)], {stdio: 'pipe'}); }
  catch (e) { syntaxBad.push(f); }
}
check('Sintaxe JS (' + scripts.length + ' scripts)', !syntaxBad.length, syntaxBad.join(','));

// 2) index: versão atual + scripts ligados
const index = fs.readFileSync(path.join(webDir, 'index.html'), 'utf8');
const versions = [...index.matchAll(/app-v(\d+)\.js/g)].map(m => +m[1]);
const latest = Math.max(...versions);
check('Index liga a versão mais recente', index.includes('app-v' + latest + '.js?v=' + latest), 'v' + latest);
check('Chat composer presente', index.includes('id="composer"') && index.includes('id="text"'));
check('Galeria presente', index.includes('id="libGrid"') || index.includes('id="gallery"'));
check('Editor presente', index.includes('id="canvas"'));

// 3) desenho por código (v56) com stubs mínimos
const store = {};
const sandbox = {
  console, setInterval: () => 0, setTimeout,
  localStorage: {getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }},
  document: {getElementById: () => null, querySelectorAll: () => [], querySelector: () => null},
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const v of [56, 57]) {
  vm.runInContext(fs.readFileSync(path.join(webDir, 'app-v' + v + '.js'), 'utf8'), sandbox, {filename: 'app-v' + v + '.js'});
}
const A = sandbox.window.__smCodeArt, E = sandbox.window.__smEmber;
check('Parser desenho carregado', !!A);
const cases = [
  ['quero um gato e um cão', 'gato,cao'],
  ['gato laranja a brincar na praia', 'gato'],
  ['dois coelhos e uma borboleta na neve', 'coelho,coelho,borboleta'],
  ['menina e robô na cidade à noite', 'menina,robo'],
  ['três peixes a nadar', 'peixe,peixe,peixe'],
  ['um gato astronauta', 'gato'],
];
for (const [prompt, want] of cases) {
  const got = A.parse(prompt).subjects.map(s => s.kind).join();
  check('Desenha: ' + prompt, got === want, got);
}
const astro = A.buildSVG({w: 1024, h: 1024, prompt: 'um gato astronauta', text: '', seed: 7});
check('Gato astronauta espaco+capacete', astro.parsed.astronaut && astro.parsed.bg==='espaco' && astro.svg.includes('stroke="#f8fafc"') && !/NaN|undefined/.test(astro.svg));
const r = A.buildSVG({w: 1024, h: 1024, prompt: 'quero um gato e um cão a brincar', text: '', seed: 42});
check('SVG gato + cão válido', (r.svg.match(/sujeito-/g) || []).length === 2 && !/NaN|undefined/.test(r.svg),
  Math.round(r.svg.length / 1024) + ' KB');
fs.writeFileSync(path.join(outDir, 'captura-gato-cao.svg'), r.svg);

// 4) Ember: modelo, sanitização, fallback de erro
check('Ember modelo certo', E && E.MODEL === 'meta/muse-ember-1.1:free', E && E.MODEL);
const dirty = 'x <svg onload="alert(1)"><script>alert(2)</script><image href="https://x/y.png"/></svg>';
const clean = E.sanitizeSVG(dirty);
check('SVG Ember sanitizado', !/script|onload|<image/.test(clean));
let refused = false;
try { E.sanitizeSVG('sem svg'); } catch (e) { refused = true; }
check('SVG inválido recusado (fallback local)', refused);

// 6) v59 Recraft + regressões (painel v56, chaves duplicadas)
const v56 = fs.readFileSync(path.join(webDir, 'app-v56.js'), 'utf8');
check('Painel v56 lê campos no elemento (regressão)', v56.includes("d.querySelector('#v56preview')") && !v56.includes("$('v56format')"));
const v53 = fs.readFileSync(path.join(webDir, 'app-v53.js'), 'utf8');
check('Chaves só Definições colapsadas', v53.includes('#settingsSheet .sheet') && v53.includes('<details>') && !v53.includes('images.prepend(keysCard())'));
const v59 = fs.readFileSync(path.join(webDir, 'app-v59.js'), 'utf8');
check('Estúdio Recraft v59', ['O que vais criar?','v59composer','v59chips','Logo vetorial','v59big'].every(t=>v59.includes(t)));
check('Index liga v70', index.includes('app-v70.js?v=70'));
const v64=fs.readFileSync(path.join(root,'web','app-v64.js'),'utf8');
check('Cartao codigo v64', ['sm64card','Copiar','Editar','Testar','Descarregar','extract'].every(x=>v64.includes(x)));
check('Imagens unificada v64', v64.includes('v64mode')&&v64.includes('Desenho por código')&&v64.includes('#images>#v56code'));
const v60=fs.readFileSync(path.join(webDir,'app-v60.js'),'utf8');
check('Auditoria v60', ['prefers-reduced-motion','visualViewport','v60empty','aria-pressed'].every(t=>v60.includes(t)));

check('Router OVH>Kavel>Cloudflare', (()=>{const a=require=>0;const api=fs.readFileSync(path.join(root,'api','app.py'),'utf8');return api.indexOf('OVHcloud SDXL:')<api.indexOf('# Kavel:')&&api.indexOf('# Kavel:')<api.indexOf('if cf_account');})());
const v65=fs.readFileSync(path.join(webDir,'app-v65.js'),'utf8');
check('Painel objetivo v65', ['v65sec','collapseSettings','#v59chips','#imageFeedback','Google Flow'].every(x=>v65.includes(x)));
const v66=fs.readFileSync(path.join(webDir,'app-v66.js'),'utf8');
check('Estudio limpo v66', ['#images>*:not(#v59hero)','--sm66composer','scroll-padding-bottom','sm64sheet'].every(x=>v66.includes(x)));
const v67=fs.readFileSync(path.join(webDir,'app-v67.js'),'utf8');
check('Sem cartoes topo v67', ['#images>#v59hero{display:none','sm67edit','openEditorFor'].every(x=>v67.includes(x)));
const v68=fs.readFileSync(path.join(webDir,'app-v68.js'),'utf8');
check('Fluxo direto v68 sem rotas antigas', ['freeOnly:true','drawCode','saveShow','sm_gen_provider','OVH','Kavel'].every(x=>v68.includes(x)) && !v68.includes('cfToken') && !v68.includes('hfKey') && !v68.includes('alert('));
const api68=fs.readFileSync(path.join(root,'api','app.py'),'utf8');
check('Servidor freeOnly OVH/Kavel v68', api68.includes('freeOnly') && api68.includes('"version": 68') && api68.indexOf('freeOnly')<api68.indexOf('if cf_account'));
const v70=fs.readFileSync(path.join(webDir,'app-v70.js'),'utf8');
const kimiDoc=fs.readFileSync(path.join(root,'docs','KIMI-K3-STREAMING-V70.md'),'utf8');
check('Kimi K3 streaming v70 honesto', ['__smExpertCache','1,7 TB','26,5 s','v70kimi'].every(x=>v70.includes(x)) && ['Apache-2.0','licença Kimi K3','Não cabe no telemóvel'].every(x=>kimiDoc.includes(x)));
// 5) docs Meta
const metaDoc = path.join(root, 'docs', 'FERRAMENTAS-META.md');
const metaTxt = fs.existsSync(metaDoc) ? fs.readFileSync(metaDoc, 'utf8') : '';
check('Docs ferramentas Meta', ['Ember', 'SAM 2', 'DINOv2', 'Llama', 'Muse Image'].every(t => metaTxt.includes(t)));

const pass = results.filter(x => x.ok).length, fail = results.length - pass;
const report = {at: new Date().toISOString(), version: 'v' + latest, pass, fail, results};
fs.writeFileSync(path.join(outDir, 'relatorio.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(outDir, 'relatorio.md'),
  '# Teste automático Space Memory\n\n' + report.at + ' · v' + latest + ' · ✅ ' + pass + ' · ❌ ' + fail + '\n\n' +
  results.map(x => '- ' + (x.ok ? '✅' : '❌') + ' ' + x.name + (x.detail ? ' — ' + x.detail : '')).join('\n') + '\n');
console.log('\n' + (fail ? '⚠️ ' + fail + ' falha(s)' : '🎉 Tudo a funcionar') + ' · relatório em ' + outDir);
process.exit(fail ? 1 : 0);
