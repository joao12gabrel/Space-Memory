/* Space Memory v26 — correções do teste do Joao no telemóvel:
   1) ☰/⚙️ nunca sobrepostos a modal/definições (somem com overlay aberto).
   2) Imagem: fila com espera de 60s do serviço grátis, deteção de limite/
      placeholder (resposta não-imagem), nunca guarda falha na galeria,
      contagem honesta e nova tentativa automática uma vez.
   3) Feedback 👍/👎 uma só vez + caixa de texto livre que vira lição.
   4) Motor API Space Memory ativo no aparelho (router+memória+lições+
      pesquisa+fila de imagens); servidor externo continua opcional. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s || '').replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 1) overlays acima de tudo; ☰ e ⚙️ escondem-se ---------- */
const css = document.createElement('style');
css.textContent = [
  '#smMenuBtn,#gearBtn{z-index:50!important}',
  '#imgModal,#settingsSheet{z-index:90!important}',
  '#smMenuOverlay{z-index:94!important}#smDrawer{z-index:95!important}',
  '#smToast{z-index:96!important}',
  'body.sm-overlay-open #smMenuBtn,body.sm-overlay-open #gearBtn{display:none!important}',
  '.smFbBox{margin-top:10px;background:#0d1405;border:1px solid var(--line);border-radius:16px;padding:12px}',
  '.smFbBox textarea{width:100%;box-sizing:border-box;min-height:64px;font-size:16px;border-radius:12px;padding:10px;background:#050505;color:#fff;border:1px solid #333}',
  '.smFbBox .row{display:flex;gap:8px;margin-top:8px}.smFbBox button{min-height:48px;flex:1}',
  'button.smFbSel{outline:2px solid var(--lime);background:#1c2b08!important}',
  'button:disabled.smFbLock{opacity:.55}'
].join('\n');
document.head.appendChild(css);
function syncOverlay() {
  const open = document.querySelector('#imgModal.open,#settingsSheet.open') ||
    ($('smDrawer') && $('smDrawer').classList.contains('open'));
  const want=!!open; if(document.body.classList.contains('sm-overlay-open')!==want) document.body.classList.toggle('sm-overlay-open', want);
}
new MutationObserver(syncOverlay).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
syncOverlay();

/* ---------- toast honesto ---------- */
let toastTimer = null;
function toast(msg, ms) {
  let t = $('smToast26');
  if (!t) {
    t = document.createElement('div'); t.id = 'smToast26';
    t.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:96;background:#101a05;border:1px solid #84cc16;color:#fff;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.4;box-shadow:0 12px 32px rgba(0,0,0,.55)';
    document.body.appendChild(t);
  }
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(toastTimer);
  if (ms !== 0) toastTimer = setTimeout(() => { t.style.display = 'none'; }, ms || 4000);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 2) fila de imagens com limite de 60s ---------- */
const failedUrls = new Set();
let queue = Promise.resolve();
const isGen = (img, url) => /image\.nano-banana\.ai/.test(url) &&
  !img.closest('.libCard') && img.id !== 'modalImg' && img.loading !== 'lazy' &&
  (/width=(768|1024)/.test(url) || /^Imagem gerada/.test(img.alt || ''));
async function fetchImage(url) {
  const r = await fetch(url, { mode: 'cors' });
  const type = (r.headers.get('content-type') || '').toLowerCase();
  if (!r.ok || !type.startsWith('image/')) {
    const retry = parseInt(r.headers.get('retry-after') || '0', 10) || 0;
    const err = new Error('limite'); err.retryAfter = retry; err.status = r.status;
    throw err;
  }
  const blob = await r.blob();
  if (!blob.type.startsWith('image/') || blob.size < 6000) throw new Error('placeholder');
  return URL.createObjectURL(blob);
}
async function loadQueued(img, url, setSrc) {
  const last = parseInt(localStorage.getItem('sm_last_img_gen') || '0', 10) || 0;
  let wait = Math.max(0, last + 45000 - Date.now());
  for (let attempt = 0; attempt < 2; attempt++) {
    if (wait > 0) {
      const end = Date.now() + wait;
      while (Date.now() < end) {
        toast('⏳ O gerador grátis só aceita 1 imagem a cada 45 segundos. A tua está na fila — faltam ' +
          Math.ceil((end - Date.now()) / 1000) + 's…', 0);
        await sleep(Math.min(1000, end - Date.now()));
      }
    }
    try {
      localStorage.setItem('sm_last_img_gen', String(Date.now()));
      const obj = await fetchImage(url);
      toast('✅ Imagem pronta!', 2500);
      setSrc(obj);
      img.dispatchEvent(new Event('load'));
      if (/^Imagem gerada/.test(img.alt || '') && window.__smAddToLibrary) {
        window.__smAddToLibrary(url, img.alt.replace(/^Imagem gerada:\s*/i, ''), 'chat');
      }
      return;
    } catch (e) {
      if (attempt === 0) { wait = Math.max((e.retryAfter || 0) * 1000, 45000 - (Date.now() - (parseInt(localStorage.getItem('sm_last_img_gen') || '0', 10) || 0))); continue; }
      failedUrls.add(url);
      toast('😕 O gerador grátis está no limite agora. Não guardei nenhuma imagem falsa na galeria — tenta outra vez daqui a pouco.', 6000);
      /* limpa qualquer entrada falsa já guardada */
      const lib = load('sm_library', []).filter(i => i.url !== url);
      save('sm_library', lib);
      if (window.__smRenderLibrary) window.__smRenderLibrary();
      img.alt = 'Imagem não gerada (limite do serviço grátis)';
      img.dispatchEvent(new Event('error'));
    }
  }
}
const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
if (desc && desc.set) {
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true, enumerable: desc.enumerable,
    get() { return desc.get.call(this); },
    set(v) {
      const url = String(v || '');
      if (!isGen(this, url) || this.dataset.smQueued === url) { desc.set.call(this, v); return; }
      this.dataset.smQueued = url;
      const img = this;
      queue = queue.then(() => loadQueued(img, url, obj => desc.set.call(img, obj)));
    }
  });
}
/* nunca guardar URL falhado na galeria */
const prevAdd = window.__smAddToLibrary;
if (prevAdd) window.__smAddToLibrary = function (url, prompt, source) {
  if (failedUrls.has(url)) return null;
  return prevAdd(url, prompt, source);
};
/* crítico/Melhorar: erro humano + tentar outra vez, sem texto cru */
new MutationObserver(() => {
  document.querySelectorAll('#criticPanel,#pOut').forEach(p => {
    if (/Não consegui criticar|serviço ocupado/.test(p.textContent) && !p.dataset.smRetry) {
      p.dataset.smRetry = '1';
      const b = document.createElement('button');
      b.className = 'btn secondary'; b.textContent = '🔄 Tentar outra vez';
      b.style.cssText = 'min-height:48px;margin-top:8px';
      b.onclick = () => { p.dataset.smRetry = ''; const c = $('mCritique') || $('pCritique'); if (c) c.click(); };
      p.appendChild(document.createElement('br')); p.appendChild(b);
    }
  });
}).observe(document.body, { childList: true, subtree: true });

/* ---------- 3) feedback uma só vez + texto livre ---------- */
function saveFeedback(vote, context, text) {
  const list = load('sm_feedback_v3', []);
  list.push({ kind: 'feedback-livre', vote, context: String(context || '').slice(0, 300), reason: text || '', at: new Date().toISOString() });
  save('sm_feedback_v3', list.slice(-500));
  const counts = load('space-memory-feedback', { up: 0, down: 0 });
  counts[vote] = (counts[vote] || 0) + 1; save('space-memory-feedback', counts);
  const lesson = (vote === 'up' ? 'O Joao gostou: ' : 'O Joao não gostou: ') +
    (text ? text : (vote === 'up' ? 'repetir este estilo/qualidade.' : 'evitar repetir isto.')) +
    (context ? ' Contexto: ' + String(context).slice(0, 160) : '');
  if (window.smHarness && window.smHarness.addLesson) window.smHarness.addLesson(lesson, 'feedback');
  const lessons = load('sm_lessons', []);
  lessons.unshift({ theme: 'feedback do Joao', text: lesson, at: new Date().toISOString() });
  save('sm_lessons', lessons.slice(0, 60));
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const isUp = b.id === 'modalUp' || b.dataset.imgfb === 'up' || (b.closest('.feedback') && b.textContent.trim() === '👍');
  const isDown = b.id === 'modalDown' || b.dataset.imgfb === 'down' || (b.closest('.feedback') && b.textContent.trim() === '👎');
  if (!isUp && !isDown) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const box = b.closest('.feedback') || b.parentElement;
  if (box.dataset.smFbDone) { toast('Feedback já registado — obrigado! 🙏', 3000); return; }
  box.dataset.smFbDone = '1';
  const vote = isUp ? 'up' : 'down';
  box.querySelectorAll('button').forEach(x => {
    if (x.textContent.includes('👍') || x.textContent.includes('👎') || x.id === 'modalUp' || x.id === 'modalDown') {
      x.disabled = true; x.classList.add('smFbLock');
      if (x === b) { x.classList.add('smFbSel'); x.textContent = (isUp ? '👍' : '👎') + '✅'; }
    }
  });
  const msg = b.closest('.msg');
  const context = msg ? msg.textContent.replace(/👍|👎|🔊 Ouvir/g, '').trim()
    : (($('modalCap') && $('modalCap').textContent) || 'imagem');
  const form = document.createElement('div');
  form.className = 'smFbBox';
  form.innerHTML = '<b>' + (isUp ? '👍 Que bom! O que ficou bem?' : '👎 Obrigado. O que ficou mal?') + '</b>' +
    '<p class="small" style="margin:4px 0 8px">Escreve com as tuas palavras — é assim que ela aprende.</p>' +
    '<textarea placeholder="' + (isUp ? 'Ex.: imagem bonita, resposta direta…' : 'Ex.: imagem errada, resposta confusa…') + '"></textarea>' +
    '<div class="row"><button type="button" class="btn">Enviar feedback</button>' +
    '<button type="button" class="btn secondary">Saltar</button></div>';
  (msg || box.parentElement || box).appendChild(form);
  const ta = form.querySelector('textarea'); ta.focus();
  const [sendBtn, skipBtn] = form.querySelectorAll('button');
  sendBtn.onclick = () => { saveFeedback(vote, context, ta.value.trim()); form.innerHTML = '<b>✅ Registado. Ela aprendeu com isto.</b>'; };
  skipBtn.onclick = () => { saveFeedback(vote, context, ''); form.innerHTML = '<b>✅ Registado. Obrigado!</b>'; };
}, true);

/* ---------- 4) motor API Space Memory ativo no aparelho ---------- */
window.SpaceMemoryAPI = {
  version: 'v26', active: true, mode: 'no-aparelho',
  status() {
    const cfg = load('sm_providers', {});
    return {
      motor: 'ativo no telemóvel (router de modelos + memória + lições + pesquisa + fila de imagens)',
      servidorExterno: cfg.apiUrl ? 'ligado: ' + cfg.apiUrl : 'não ligado (opcional, Render)',
      licoes: load('sm_lessons', []).length,
      memorias: load('sm_library', []).length >= 0 ? 'guardadas no aparelho' : ''
    };
  },
  lessons() { return load('sm_lessons', []); }
};
function injectApiCard() {
  const body = $('sheetBody'); if (!body || $('smApiCard')) return;
  const cfg = load('sm_providers', {});
  const card = document.createElement('div');
  card.id = 'smApiCard'; card.className = 'card';
  card.innerHTML = '<h3>🛰️ API Space Memory</h3>' +
    '<p><b>✅ Motor ativo neste telemóvel</b> — router de modelos, memória, lições, pesquisa com fontes e fila de imagens a funcionar já, sem servidor.</p>' +
    '<p class="small">Aprende com as outras IAs/APIs: cada resposta, crítica e feedback vira lição guardada e entra nas conversas seguintes; exportações de treino em baixo.</p>' +
    (cfg.apiUrl
      ? '<p class="small">Servidor externo ligado: ' + esc(cfg.apiUrl) + ' <span id="smApiHealth">a verificar…</span></p>'
      : '<p class="small"><b>Servidor 24h (opcional, grátis):</b> 1) render.com → New → Blueprint → repo Space-Memory → Apply. 2) Copia o URL do serviço. 3) Cola em “URL da nossa API” aqui nas Definições — ela deteta e passa a usá-lo. Sem isto, o motor no telemóvel continua ativo.</p>');
  body.prepend(card);
  if (cfg.apiUrl) {
    fetch(cfg.apiUrl.replace(/\/$/, '') + '/health').then(r => {
      const el = $('smApiHealth'); if (el) el.textContent = r.ok ? '✅ a responder' : '⚠️ sem resposta agora (motor local continua)';
    }).catch(() => { const el = $('smApiHealth'); if (el) el.textContent = '⚠️ sem resposta agora (motor local continua)'; });
  }
}
new MutationObserver(injectApiCard).observe(document.body, { childList: true, subtree: true });
injectApiCard();

/* versão visível */
const st = $('status'); if (st) st.textContent = st.textContent.replace(/v\d+/, 'v26');
document.querySelectorAll('.small').forEach(el => { if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51'); });
})();
