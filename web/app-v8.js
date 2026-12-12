/* Space Memory v8: Estúdio/Biblioteca de imagens.
   Toda a imagem criada (chat ou estúdio) entra automaticamente na
   biblioteca local. Editor/compressor/SVG vivem em Ferramentas. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'sm_library';
const lib = () => load(KEY, []);
let style = '';

function addToLibrary(url, prompt, source) {
  if (!url || !/^https?:|^data:image/.test(url)) return null;
  const items = lib();
  if (items.some(i => i.url === url)) return null;
  const item = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), url, prompt: prompt || 'imagem', date: new Date().toISOString(), source: source || 'estúdio' };
  items.unshift(item);
  save(KEY, items.slice(0, 200));
  renderLibrary();
  return item;
}
window.__smAddToLibrary = addToLibrary;

function fmtDate(iso) {
  try { return new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' }) + ' · ' + new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return ''; }
}
function renderLibrary() {
  const grid = $('libGrid'); if (!grid) return;
  const q = ($('libSearch') ? $('libSearch').value : '').toLowerCase().trim();
  const items = lib().filter(i => !q || i.prompt.toLowerCase().includes(q));
  grid.innerHTML = '';
  items.forEach(item => {
    const b = document.createElement('button');
    b.className = 'libCard';
    b.innerHTML = '<img loading="lazy" alt="' + esc(item.prompt) + '" src="' + esc(item.url) + '">' +
      '<div class="cap"><b>' + esc(item.prompt) + '</b><span>' + fmtDate(item.date) + ' · ' + esc(item.source) + '</span></div>';
    b.onclick = () => openModal(item);
    grid.appendChild(b);
  });
  const empty = $('libEmpty');
  if (empty) empty.hidden = items.length > 0;
  const count = $('libCount');
  if (count) count.textContent = lib().length ? lib().length + ' imagens' : '';
}
window.__smRenderLibrary = renderLibrary;

/* ---------- modal ---------- */
let current = null;
function openModal(item) {
  current = item;
  $('modalImg').src = item.url;
  $('modalImg').alt = item.prompt;
  $('modalCap').textContent = item.prompt;
  $('modalMeta').textContent = fmtDate(item.date) + ' · via ' + item.source;
  $('modalDownload').href = item.url;
  $('imgModal').classList.add('open');
}
function closeModal() { $('imgModal').classList.remove('open'); current = null; }
if ($('modalClose')) $('modalClose').onclick = closeModal;
if ($('modalCopy')) $('modalCopy').onclick = () => {
  if (!current) return;
  const done = () => { $('modalCopy').textContent = 'Copiado ✅'; setTimeout(() => $('modalCopy').textContent = 'Copiar prompt', 1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(current.prompt).then(done).catch(done); else done();
};
if ($('modalDelete')) $('modalDelete').onclick = () => {
  if (!current) return;
  save(KEY, lib().filter(i => i.id !== current.id));
  closeModal(); renderLibrary();
};
if ($('modalRef')) $('modalRef').onclick = () => {
  if (!current) return;
  const refs = load('sm_references', []);
  refs.push({ url: current.url, title: current.prompt, theme: 'imagem', at: new Date().toISOString() });
  save('sm_references', refs);
  $('modalRef').textContent = 'Referência guardada 📌';
  setTimeout(() => $('modalRef').textContent = '📌 Usar como referência', 1800);
};
[['modalUp', 'up'], ['modalDown', 'down']].forEach(([id, k]) => {
  const el = $(id); if (!el) return;
  el.onclick = () => {
    const f = load('space-memory-feedback', { up: 0, down: 0 });
    f[k] = (f[k] || 0) + 1; save('space-memory-feedback', f);
    el.textContent = k === 'up' ? '👍✅' : '👎✅';
  };
});

/* ---------- criar no estúdio ---------- */
const STYLES = [['', '✨ Livre'], ['photorealistic, detailed', '📷 Realista'], ['cute cartoon style', '🎨 Cartoon'], ['neon cyberpunk style', '🌃 Neon'], ['cinematic poster style', '🎬 Poster'], ['anime style', '🌸 Anime']];
const chipsBox = $('styleChips');
if (chipsBox) STYLES.forEach(([v, label], i) => {
  const b = document.createElement('button');
  b.textContent = label; if (i === 0) b.className = 'sel';
  b.onclick = () => { style = v; chipsBox.querySelectorAll('button').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); };
  chipsBox.appendChild(b);
});
const EXAMPLES = ['um gato astronauta', 'Lisboa ao pôr do sol', 'robô mascote na Lua', 'castelo flutuante nas nuvens'];
const exBox = $('libExamples');
if (exBox) EXAMPLES.forEach(ex => {
  const b = document.createElement('button');
  b.className = 'chip'; b.textContent = ex;
  b.onclick = () => { $('libPrompt').value = ex; createImage(); };
  exBox.appendChild(b);
});
function pollinationsUrl(prompt, seed) {
  return 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
    '?width=768&height=768&seed=' + seed + '&nologo=true&model=turbo';
}
async function createImage() {
  const prompt = ($('libPrompt').value || '').trim();
  if (!prompt) { $('libPrompt').focus(); return; }
  const btn = $('libCreate');
  btn.disabled = true; btn.textContent = 'A criar… 🎨';
  const full = style ? prompt + ', ' + style : prompt;
  const url = pollinationsUrl(full, Math.floor(Math.random() * 99999));
  const ok = await new Promise(res => {
    const img = new Image();
    img.onload = () => res(true); img.onerror = () => res(false); img.src = url;
  });
  btn.disabled = false; btn.textContent = 'Criar';
  if (ok) {
    $('libPrompt').value = '';
    addToLibrary(url, prompt, 'estúdio');
    try { localStorage.setItem('sm_images_generated', String((parseInt(localStorage.getItem('sm_images_generated') || '0', 10) || 0) + 1)); } catch (e) {}
  } else {
    btn.textContent = 'Serviço ocupado — tenta outra vez';
    setTimeout(() => btn.textContent = 'Criar', 2500);
  }
}
if ($('libCreate')) $('libCreate').onclick = createImage;
if ($('libPrompt')) $('libPrompt').addEventListener('keydown', e => { if (e.key === 'Enter') createImage(); });
if ($('libSearch')) $('libSearch').addEventListener('input', renderLibrary);

/* ---------- chat -> biblioteca automática ---------- */
const msgs = $('messages');
if (msgs && window.MutationObserver) {
  new MutationObserver(muts => {
    muts.forEach(m => m.addedNodes.forEach(n => {
      if (!n.querySelectorAll) return;
      const imgs = n.tagName === 'IMG' ? [n] : n.querySelectorAll('img');
      imgs.forEach(img => {
        const prompt = (img.alt || '').replace(/^Imagem gerada:\s*/i, '') || 'imagem do chat';
        if (img.src) addToLibrary(img.src, prompt, 'chat');
      });
    }));
  }).observe(msgs, { childList: true, subtree: true });
}

/* ---------- ferramentas: recolher cartões soltos da aba Imagens ---------- */
const toolsExtra = $('toolsExtra'), imgSec = $('images');
if (toolsExtra && imgSec) {
  [...imgSec.children].forEach(el => {
    if (el.classList && el.classList.contains('card')) toolsExtra.appendChild(el);
  });
}
renderLibrary();
const st = $('status');
if (st) st.textContent = st.textContent.replace(/v\d+/, 'v8');
})();
