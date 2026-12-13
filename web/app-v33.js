/* Space Memory v33 — HOTFIX + novo gerador de imagem.
   Causa do congelamento v32: o clarify() do v27 reescrevia o mesmo texto
   ("sem URL") a cada mutação -> ciclo infinito de MutationObserver que
   congelava a página (menu/definições nunca apareciam, loading infinito).
   Corrigido na fonte (v27 idempotente) + guardas aqui.
   Gerador novo (sem o antigo, por pedido do Joao), qualidade primeiro,
   Android/browser:
   1) Nano Banana (Gemini 2.5 Flash Image) via Puter.js — sem chave,
      allowance grátis da conta Puter do utilizador; script carregado
      async com timeout (nunca bloqueia o arranque).
   2) NVIDIA SD3.5 Large (chave NVIDIA do Joao, protótipo grátis).
   3) Cloudflare Workers AI Leonardo Phoenix (conta+token, 10k Neurons/dia).
   4) Hugging Face SDXL (token, crédito mensal pequeno).
   5) Arte programada por código (sempre funciona, rotulada).
   Meta: Muse Image API é paga sem free tier -> não ligada (só grátis). */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- migrações de valores antigos ---------- */
try {
  const gp = localStorage.getItem('sm_gen_provider');
  if (gp && gp !== 'nano' && gp !== 'kaggle') localStorage.setItem('sm_gen_provider', 'nano');
  const p = load('sm_gen_params', {});
  if (p.model && p.model !== 'nano' && p.model !== 'sd35') { p.model = 'nano'; save('sm_gen_params', p); }
} catch (e) {}

/* ---------- UI restaurada: menu/gear visíveis, sem overlay preso ---------- */
const css = document.createElement('style');
css.textContent = [
  '#smMenuBtn,#gearBtn{display:flex!important;align-items:center;justify-content:center;z-index:60!important}',
  'body.sm-overlay-open #smMenuBtn,body.sm-overlay-open #gearBtn{display:none!important}',
  '#messages{padding-bottom:24px}',
  'main{padding-bottom:240px!important}',
  '@media(max-width:430px){main{padding-bottom:250px!important}}'
].join('\n');
document.head.appendChild(css);
function healUI() {
  const overlayOpen = document.querySelector('#imgModal.open,#settingsSheet.open') ||
    ($('smDrawer') && $('smDrawer').classList.contains('open'));
  if (!overlayOpen && document.body.classList.contains('sm-overlay-open')) document.body.classList.remove('sm-overlay-open');
  /* cartões de APIs dentro da folha visível das Definições */
  const body = $('sheetBody');
  if (body) ['v29card','v30apis','v31pair','v32meta','v33img'].forEach(id => {
    const el = $(id);
    if (el && el.parentElement !== body) body.appendChild(el);
  });
  /* 6.º botão no cartão de boas-vindas; nada de botões soltos no fluxo */
  const wk = $('sm-what-know'), chips = document.querySelector('.hero .chips');
  if (wk && chips && wk.parentElement !== chips) { wk.className = 'chip'; chips.appendChild(wk); }
  const nc = $('sm-new-chat'), menuMain = $('smMenuMain');
  if (nc && menuMain && nc.parentElement !== menuMain) { nc.className = 'smMenuItem'; menuMain.prepend(nc); }
  /* loading preso >90s vira erro honesto com retry */
  document.querySelectorAll('#messages .msg').forEach(m => {
    if (/^(A pensar|A gerar|A pesquisar|A criar|A ligar)/.test(m.textContent.trim())) {
      if (!m.dataset.smWait) m.dataset.smWait = Date.now();
      else if (Date.now() - +m.dataset.smWait > 90000 && !m.dataset.smStuck) {
        m.dataset.smStuck = '1';
        m.innerHTML = '😕 Isto demorou demasiado e parei de esperar. ' +
          '<button type="button" class="chip" onclick="location.reload()">🔄 Recarregar e tentar outra vez</button>';
      }
    }
  });
}
healUI();
setInterval(healUI, 1500);
document.addEventListener('click', () => setTimeout(healUI, 60), true);

/* ---------- gerador de imagem novo ---------- */
const genCache = new Map();
function toast(msg) {
  let t = $('smToast33');
  if (!t) { t = document.createElement('div'); t.id = 'smToast33';
    t.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(160px + env(safe-area-inset-bottom));z-index:97;background:#101a05;border:1px solid #84cc16;color:#fff;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.4';
    document.body.appendChild(t); }
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(() => { t.style.display = 'none'; }, 6000);
}
const withTimeout = (p, ms, label) => Promise.race([p,
  new Promise((_, rej) => setTimeout(() => rej(new Error(label + ' timeout')), ms))]);

let puterLoading = null;
function loadPuter() {
  if (window.puter && window.puter.ai) return Promise.resolve(window.puter);
  if (!puterLoading) puterLoading = withTimeout(new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://js.puter.com/v2/'; s.async = true;
    s.onload = () => res(window.puter); s.onerror = rej;
    document.head.appendChild(s);
  }), 10000, 'Puter').catch(e => { puterLoading = null; throw e; });
  return puterLoading;
}
async function viaPuter(prompt) {
  const puter = await loadPuter();
  const img = await withTimeout(
    puter.ai.txt2img(prompt, { model: 'google/gemini-2.5-flash-image' }), 90000, 'Nano Banana');
  const src = img && (img.src || img);
  if (!src || typeof src !== 'string') throw new Error('sem imagem');
  return src;
}
async function viaNvidia(prompt, key) {
  const r = await withTimeout(fetch(
    'https://ai.api.nvidia.com/v1/genai/stabilityai/stable-diffusion-3.5-large',
    { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key, Accept: 'application/json' },
      body: JSON.stringify({ prompt, mode: 'text-to-image', aspect_ratio: '1:1', seed: Math.floor(Math.random() * 99999), steps: 28, cfg_scale: 4.5 }) }),
    90000, 'NVIDIA');
  if (!r.ok) throw new Error('NVIDIA ' + r.status);
  const d = await r.json();
  const b64 = d.image || (d.artifacts && d.artifacts[0] && d.artifacts[0].base64);
  if (!b64) throw new Error('NVIDIA sem imagem');
  return 'data:image/jpeg;base64,' + b64;
}
async function viaCloudflare(prompt, cfg) {
  const r = await withTimeout(fetch(
    'https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(cfg.cfAccount) +
    '/ai/run/@cf/leonardo/phoenix-1.0',
    { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.cfToken },
      body: JSON.stringify({ prompt, num_steps: 25 }) }), 90000, 'Cloudflare');
  if (!r.ok) throw new Error('Cloudflare ' + r.status);
  const blob = await r.blob();
  return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
}
async function viaHF(prompt, key) {
  const r = await withTimeout(fetch(
    'https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-xl-base-1.0',
    { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ inputs: prompt }) }), 90000, 'HF');
  if (!r.ok) throw new Error('HF ' + r.status);
  const blob = await r.blob();
  return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
}
function programmedArt(prompt, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 768;
  const x = c.getContext('2d'); let s = (+seed || 42) % 2147483647; if (s <= 0) s += 2147483646;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const g = x.createLinearGradient(0, 0, 768, 768);
  g.addColorStop(0, 'hsl(' + (rnd() * 360) + ',70%,18%)'); g.addColorStop(1, 'hsl(' + (rnd() * 360) + ',80%,8%)');
  x.fillStyle = g; x.fillRect(0, 0, 768, 768);
  for (let i = 0; i < 160; i++) { x.fillStyle = 'hsla(' + (rnd() * 360) + ',90%,75%,.8)';
    x.beginPath(); x.arc(rnd() * 768, rnd() * 768, 1 + rnd() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 14; i++) { x.fillStyle = 'hsla(' + (90 + rnd() * 80) + ',85%,60%,.35)';
    x.beginPath(); x.arc(rnd() * 768, rnd() * 768, 30 + rnd() * 130, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; x.font = 'bold 34px system-ui'; x.textAlign = 'center';
  const words = String(prompt || 'Space Memory').split(' '); let line = '', y = 640;
  words.forEach(wd => { if ((line + ' ' + wd).length > 26) { x.fillText(line, 384, y); y += 42; line = wd; } else line = line ? line + ' ' + wd : wd; });
  x.fillText(line, 384, y);
  x.font = '20px system-ui'; x.fillStyle = '#a6f750';
  x.fillText('arte programada · Space Memory', 384, 730);
  return c.toDataURL('image/png');
}
async function generate(prompt, seed) {
  const cfg = load('sm_providers', {});
  const routes = [['Nano Banana', () => viaPuter(prompt)]];
  if (cfg.nvidiaKey) routes.push(['NVIDIA SD3.5', () => viaNvidia(prompt, cfg.nvidiaKey)]);
  if (cfg.cfAccount && cfg.cfToken) routes.push(['Cloudflare Leonardo', () => viaCloudflare(prompt, cfg)]);
  if (cfg.hfKey) routes.push(['Hugging Face SDXL', () => viaHF(prompt, cfg.hfKey)]);
  const errors = [];
  for (const [name, fn] of routes) {
    try { toast('🎨 A criar com ' + name + '…'); const url = await fn();
      toast('✅ Imagem criada com ' + name); return url; }
    catch (e) { errors.push(name); }
  }
  toast('😕 Geradores ocupados (' + errors.join(', ') + '). Mostro arte programada — tenta outra vez daqui a pouco.');
  return programmedArt(prompt, seed);
}
window.__smGenerateImage = generate;

/* intercepta URLs sm-gen.local de todos os fluxos antigos */
const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
if (desc && desc.set) {
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true, enumerable: desc.enumerable,
    get() { return desc.get.call(this); },
    set(v) {
      const url = String(v || '');
      if (!url.startsWith('https://sm-gen.local/')) { desc.set.call(this, v); return; }
      const img = this;
      let prompt = 'imagem', seed = '';
      try { const u = new URL(url); prompt = u.searchParams.get('p') || prompt; seed = u.searchParams.get('seed') || ''; } catch (e) {}
      if (img.loading === 'lazy') { desc.set.call(img, programmedArt(prompt, seed)); return; }
      generate(prompt, seed).then(real => {
        genCache.set(url, real);
        img.dataset.smRealUrl = real;
        desc.set.call(img, real);
      }).catch(() => img.dispatchEvent(new Event('error')));
    }
  });
}
/* biblioteca guarda a imagem real, nunca o token */
const prevAdd = window.__smAddToLibrary;
if (prevAdd) window.__smAddToLibrary = function (url, prompt, source) {
  const real = genCache.get(url) || url;
  if (String(real).startsWith('https://sm-gen.local/')) return null;
  return prevAdd(real, prompt, source);
};

/* Definições: cartão do gerador + campos Cloudflare */
function injectImgCard() {
  const body = $('sheetBody'); if (!body || $('v33img')) return;
  const cfg = load('sm_providers', {});
  const card = document.createElement('div');
  card.id = 'v33img'; card.className = 'card';
  card.style.cssText = 'border:2px solid var(--lime)';
  card.innerHTML = '<h3>🎨 Gerador de imagem (novo)</h3>' +
    '<p class="small"><b>Principal: Nano Banana</b> (Gemini 2.5 Flash Image via Puter) — qualidade alta, sem chave, allowance grátis da tua conta Puter, funciona no Android. Reservas: NVIDIA SD3.5 (tua chave), Cloudflare Leonardo Phoenix (10.000 Neurons/dia grátis), Hugging Face SDXL, arte programada.</p>' +
    '<p class="small">Meta: a API de imagem da Meta é paga sem plano grátis, por isso não está ligada — só usamos grátis.</p>' +
    '<label>Cloudflare Account ID <input id="cfAccount" placeholder="account id" value="' + (cfg.cfAccount || '') + '"></label>' +
    '<label>Cloudflare Workers AI Token <input id="cfToken" type="password" placeholder="token…" value="' + (cfg.cfToken || '') + '"></label>' +
    '<button class="btn" id="v33save" style="width:100%;min-height:52px">Guardar Cloudflare</button>' +
    '<p class="small">Grátis em dash.cloudflare.com → Workers AI → Use REST API. Chaves só neste aparelho.</p>';
  body.appendChild(card);
  $('v33save').onclick = () => {
    const c = load('sm_providers', {});
    c.cfAccount = $('cfAccount').value.trim(); c.cfToken = $('cfToken').value.trim();
    save('sm_providers', c); $('v33save').textContent = '✅ Guardado neste aparelho';
  };
}
injectImgCard();
setInterval(injectImgCard, 1500);

/* versão + SW: atualizar sem ficar preso */
document.querySelectorAll('.small').forEach(el => { if (/· v\d+$/.test(el.textContent.trim())) el.textContent = '· v33'; });
const st = $('status'); if (st) st.textContent = st.textContent.replace(/v\d+/, 'v33');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistration().then(r => { if (r) r.update(); }).catch(() => {});
}
const lessons = load('sm_lessons', []);
if (!lessons.some(l => l.src === 'v33')) {
  lessons.push({ t: 'Gerador imagem: Nano Banana via Puter principal; NVIDIA SD3.5, Cloudflare Leonardo, HF SDXL reservas; arte programada sempre. Meta image API paga, nao ligar.', at: Date.now(), src: 'v33' });
  save('sm_lessons', lessons.slice(-80));
}
})();
