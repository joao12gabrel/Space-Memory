/* Space Memory v23 — passagem mobile-first (Joao usa telemóvel, não computador):
   - Teclado não tapa o composer (visualViewport); nav/composer com safe-area
     e alturas medidas a sério (conteúdo nunca fica escondido atrás deles).
   - Alvos de toque >=44-48px em tudo (chips, feedback, camadas, sliders).
   - Editor de camadas utilizável em ecrã estreito (320px): linhas de camada
     com wrap, opacidade em largura total, Antes/Depois arrastável ao toque.
   - Galeria: grelha 2/3/4 colunas a sério, content-visibility, proteção de
     quota do localStorage (imagens editadas grandes não rebentam a biblioteca).
   - Modal/definições: fechar tocando fora, scroll do fundo bloqueado.
   - Offline honesto no estado. Sem respostas enlatadas, sem fingir. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

document.querySelectorAll('.small').forEach(el => {
  if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
});

/* ---------- CSS mobile ---------- */
const css = document.createElement('style');
css.textContent = `
html,body{overflow-x:clip;max-width:100%}
body{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
main{padding-bottom:calc(var(--sm-bottom-pad,210px) + env(safe-area-inset-bottom))}
body:not([data-tab="chat"]) main{padding-bottom:calc(92px + env(safe-area-inset-bottom))}
nav{z-index:30}
#composer{z-index:29;bottom:var(--sm-nav-h,62px)}
#text{min-width:0}
.createBar input{min-width:0}
.createBar .btn{flex:0 0 auto;min-height:48px}
.chip{min-height:44px}
.styleChips button{min-height:44px}
.feedback button{min-width:44px;min-height:44px;padding:6px}
.reason button{min-height:44px;padding:8px 12px}
.idea button,.learned button{min-width:44px;min-height:44px}
summary{min-height:44px;display:flex;align-items:center}
input[type=range]{min-height:44px;width:100%;margin:2px 0}
#gearBtn{width:48px;height:48px}
button:active,a.btn:active{opacity:.82}
.libGrid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;columns:auto}
.libCard{content-visibility:auto;contain-intrinsic-size:auto 220px}
.libCard img{decoding:async}
.galActions .btn{min-height:52px}
.v14tools button{min-height:48px}
#v14close{min-height:44px}
/* Linhas de camada: caber em 320px sem cortar botões */
.camRow{flex-wrap:wrap;row-gap:4px}
.camRow img{flex:0 0 auto}
.camRow input[type=text]{flex:1 1 110px;min-width:90px;font-size:16px;padding:10px 6px;min-height:44px}
.camRow button{min-width:44px;min-height:44px;padding:8px}
.camRow input[type=range]{flex:1 1 100%;order:5;width:100%;min-height:40px;margin:0}
/* Modal imagem: seguro no telemóvel */
#imgModal{padding:calc(12px + env(safe-area-inset-top)) 14px calc(20px + env(safe-area-inset-bottom));z-index:40}
#imgModal .row button,#imgModal .row a{min-height:48px;display:flex;align-items:center;justify-content:center}
#modalClose{position:sticky;top:0;z-index:2;min-height:48px}
#imgModal img{max-height:62vh;object-fit:contain;background:#111}
#settingsSheet{z-index:40;padding:calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom))}
#settingsSheet .sheet{margin:8px auto calc(70px + env(safe-area-inset-bottom));padding:14px}
#settingsSheet button{min-height:44px}
pre{overflow-x:auto;max-width:100%}
.msg,.libCard .cap b,#modalCap{overflow-wrap:anywhere}
@media(max-width:380px){
  .libGrid{gap:8px}
  .galActions{gap:8px}
  .v14tools button{min-width:44%}
  #v14editor{padding:10px}
  .createBar .btn{padding:0 14px}
}
@media(min-width:700px){.libGrid{grid-template-columns:repeat(3,1fr)}}
@media(min-width:1100px){.libGrid{grid-template-columns:repeat(4,1fr)}}
/* Telemóvel deitado: pouco altura, compactar topo */
@media(max-height:500px){
  header{padding-top:6px}
  .mascot{width:40px;height:40px}
  h1{font-size:18px}
  .hero{display:none}
}`;
document.head.appendChild(css);

/* ---------- Alturas reais: nav + composer nunca tapam conteúdo ---------- */
function measure() {
  const nav = document.querySelector('nav');
  const comp = $('composer');
  const navH = nav ? nav.offsetHeight : 62;
  document.documentElement.style.setProperty('--sm-nav-h', navH + 'px');
  const compH = (comp && document.body.dataset.tab === 'chat') ? comp.offsetHeight : 0;
  document.documentElement.style.setProperty('--sm-bottom-pad', (navH + compH + 18) + 'px');
}
window.addEventListener('resize', measure);
window.addEventListener('orientationchange', () => setTimeout(measure, 250));
new MutationObserver(measure).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
setTimeout(measure, 60); setTimeout(measure, 600);

/* ---------- Teclado: composer sobe acima do teclado ---------- */
(function keyboard() {
  const comp = $('composer'); if (!comp || !window.visualViewport) return;
  const vv = window.visualViewport;
  const apply = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    if (kb > 80) {
      comp.style.bottom = 'calc(var(--sm-nav-h,62px) + ' + Math.round(kb) + 'px)';
      const msgs = $('messages');
      if (msgs && msgs.lastElementChild) msgs.lastElementChild.scrollIntoView({ block: 'end' });
    } else {
      comp.style.bottom = '';
    }
    measure();
  };
  vv.addEventListener('resize', apply);
  vv.addEventListener('scroll', apply);
})();

/* ---------- Composer cresce com o texto (até 120px) ---------- */
(function grow() {
  const t = $('text'); if (!t) return;
  const fit = () => {
    t.style.height = 'auto';
    t.style.height = Math.min(120, Math.max(46, t.scrollHeight)) + 'px';
    measure();
  };
  t.addEventListener('input', fit);
  t.addEventListener('focus', () => setTimeout(() => {
    const msgs = $('messages');
    if (msgs && msgs.lastElementChild) msgs.lastElementChild.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, 350));
})();

/* ---------- Modal/definições: fechar fora + bloquear scroll do fundo ---------- */
(function sheets() {
  const modal = $('imgModal'), sheet = $('settingsSheet');
  const lock = () => {
    const open = (modal && modal.classList.contains('open')) ||
                 (sheet && sheet.classList.contains('open'));
    const want=open?'hidden':''; if(document.body.style.overflow!==want) document.body.style.overflow=want;
  };
  [modal, sheet].forEach(el => {
    if (!el) return;
    new MutationObserver(lock).observe(el, { attributes: true, attributeFilter: ['class'] });
    el.addEventListener('click', e => {
      if (e.target === el) el.classList.remove('open');
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (modal) modal.classList.remove('open'); if (sheet) sheet.classList.remove('open'); }
  });
})();

/* ---------- Antes/Depois arrastável ao toque no canvas ---------- */
(function compareTouch() {
  document.addEventListener('pointerdown', e => {
    const wrap = e.target.closest && e.target.closest('#v14editor');
    if (!wrap || !/v14canvas|v14before/.test(e.target.id || '')) return;
    const cmp = $('v14compare'), cv = $('v14canvas');
    if (!cmp || !cv) return;
    const move = ev => {
      const r = cv.getBoundingClientRect();
      const pct = Math.min(100, Math.max(0, (ev.clientX - r.left) / r.width * 100));
      cmp.value = Math.round(pct);
      cmp.dispatchEvent(new Event('input'));
    };
    move(e);
    const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  });
})();

/* ---------- Biblioteca: quota do localStorage protegida ---------- */
(function quota() {
  const items = load('sm_library', []);
  if (!Array.isArray(items) || !items.length) return;
  const bytes = s => (s ? s.length * 2 : 0);
  let total = bytes(localStorage.getItem('sm_library'));
  const LIMIT = 3800000; /* ~3.8MB, abaixo da quota típica de 5MB */
  if (total <= LIMIT) return;
  /* Remove primeiro as editadas antigas guardadas como data: (pesadas);
     mantém URLs leves. Nunca apaga a mais recente. */
  const kept = [];
  let removed = 0;
  items.forEach((it, i) => {
    const heavy = typeof it.url === 'string' && it.url.startsWith('data:') && it.url.length > 120000;
    if (i > 0 && heavy && total > LIMIT) { total -= bytes(JSON.stringify(it)); removed++; return; }
    kept.push(it);
  });
  if (removed && save('sm_library', kept) && window.__smRenderLibrary) {
    window.__smRenderLibrary();
    const note = document.createElement('p');
    note.className = 'small'; note.style.textAlign = 'center';
    note.textContent = '🧹 Biblioteca arrumada: ' + removed + ' imagem(ns) editada(s) antiga(s) removida(s) para não encher o telemóvel.';
    const grid = $('libGrid'); if (grid) grid.before(note);
  }
})();

/* ---------- Offline honesto ---------- */
(function net() {
  const st = $('status'); if (!st) return;
  const upd = () => {
    if (!navigator.onLine) st.textContent = 'Sem internet — modo local (memória e galeria funcionam)';
  };
  window.addEventListener('offline', upd);
  window.addEventListener('online', () => { if (/Sem internet/.test(st.textContent)) st.textContent = 'Internet de volta · pronto'; });
  upd();
})();
})();
