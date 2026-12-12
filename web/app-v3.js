/* Space Memory v3: feedback que treina a IA, painel de aprendizagem com XP,
   miniaturas reais na galeria, aba Vídeo (ideias guardadas) e polimento mobile. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const FB_KEY = 'sm_feedback_v3';
const IMG_KEY = 'sm_images_generated';
const VIDEO_KEY = 'sm_video_ideas';
const REASONS = ['Errado', 'Confuso', 'Não era isto', 'Outro'];
function load(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; } }
function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fbList() { const a = load(FB_KEY, []); return Array.isArray(a) ? a : []; }
function imagesGenerated() { return parseInt(localStorage.getItem(IMG_KEY) || '0', 10) || 0; }
function xpTotal() {
  let items = 0;
  try { items = store.all().length; } catch (e) {}
  return items * 10 + fbList().length * 5 + imagesGenerated() * 15;
}
function recordFeedback(kind, vote, context, reason) {
  const list = fbList();
  list.push({ kind: kind, vote: vote, context: String(context || '').slice(0, 300), reason: reason || '', at: new Date().toISOString() });
  save(FB_KEY, list.slice(-500));
  try { feedback.add(vote); } catch (e) {}
  renderPanel();
}
function askReason(container, done) {
  container.hidden = false;
  container.innerHTML = '';
  REASONS.forEach(r => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = r;
    b.onclick = () => { container.hidden = true; done(r); };
    container.appendChild(b);
  });
}
/* ---- Feedback nas respostas do assistente (com motivo) ---- */
function wireFeedback(msgEl) {
  if (!msgEl || msgEl.dataset.fbWired) return;
  const fb = msgEl.querySelector('.feedback');
  if (!fb) return;
  msgEl.dataset.fbWired = '1';
  const text = () => (msgEl.firstChild && msgEl.firstChild.textContent) || msgEl.textContent;
  const reason = document.createElement('span');
  reason.className = 'reason';
  reason.hidden = true;
  fb.appendChild(reason);
  const btns = fb.querySelectorAll('button');
  if (btns[0]) btns[0].onclick = () => { recordFeedback('resposta', 'up', text()); fb.remove(); };
  if (btns[1]) btns[1].onclick = () => askReason(reason, r => { recordFeedback('resposta', 'down', text(), r); fb.remove(); });
}
const prevAddMsg = window.addMsg;
window.addMsg = function (text, who) {
  const el = prevAddMsg(text, who);
  if (el && who !== 'user') wireFeedback(el);
  scrollChat();
  return el;
};
document.querySelectorAll('#messages .msg.assistant').forEach(wireFeedback);
/* ---- Scroll automático da conversa ---- */
function scrollChat() {
  requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }));
}
const messagesEl = $('messages');
if (messagesEl) new MutationObserver(() => { document.querySelectorAll('#messages .msg.assistant').forEach(wireFeedback); scrollChat(); }).observe(messagesEl, { childList: true });
/* ---- Apagar memória com confirmação ---- */
const wipe = $('wipeMemory');
if (wipe) wipe.onclick = () => {
  if (!confirm('Apagar memórias, tarefas e conversa guardadas neste aparelho?')) return;
  ['space-memory-items', 'sm_chat_v2'].forEach(k => localStorage.removeItem(k));
  location.reload();
};
/* ---- Explicação do modo local ---- */
const statusBtn = $('statusBtn');
if (statusBtn) statusBtn.onclick = () => { const e = $('localExplain'); if (e) e.hidden = !e.hidden; };
/* ---- Miniaturas reais da galeria ---- */
const prevRenderGallery = window.renderGallery;
window.renderGallery = function () {
  prevRenderGallery();
  const sceneInput = $('scene');
  const current = sceneInput.value;
  document.querySelectorAll('#gallery .thumb').forEach((thumb, i) => {
    const art = thumb.querySelector('.art');
    if (!art || typeof presets === 'undefined' || !presets[i]) return;
    const cv = document.createElement('canvas');
    cv.width = 360; cv.height = 360;
    sceneInput.value = presets[i][0];
    try { drawImage(cv, { bg: true, stars: true, mascot: true, legend: false }); } catch (e) { return; }
    const img = document.createElement('img');
    img.alt = 'Pré-visualização: ' + presets[i][0];
    img.src = cv.toDataURL('image/png');
    art.replaceWith(img);
  });
  sceneInput.value = current;
};
try { renderImages(false); } catch (e) {}
/* ---- Feedback na imagem gerada + contador ---- */
const makeBtn = $('makeImage');
if (makeBtn) makeBtn.addEventListener('click', () => {
  localStorage.setItem(IMG_KEY, String(imagesGenerated() + 1));
  renderPanel();
});
document.querySelectorAll('[data-imgfb]').forEach(b => {
  b.onclick = () => {
    const ctx = 'Imagem: ' + (($('scene') || {}).value || '');
    if (b.dataset.imgfb === 'up') { recordFeedback('imagem', 'up', ctx); $('imageFeedback').querySelector('.small').textContent = 'Obrigado pelo feedback! 👍'; }
    else askReason($('imageReason'), r => { recordFeedback('imagem', 'down', ctx, r); $('imageFeedback').querySelector('.small').textContent = 'Registado. Vou melhorar. 👎'; });
  };
});
/* ---- Painel de aprendizagem ---- */
function renderPanel() {
  let items = [];
  try { items = store.all(); } catch (e) {}
  const fb = fbList();
  const xp = xpTotal();
  const level = 1 + Math.floor(xp / 100);
  const inLevel = xp % 100;
  const levelCard = $('cardLevel');
  if (levelCard) levelCard.innerHTML = '<h3>⭐ Nível</h3><div class="big">Nível ' + level + '</div><p class="small">' + xp + ' XP · faltam ' + (100 - inLevel) + ' XP para o nível ' + (level + 1) + '<br>Memórias +10 XP · feedback +5 XP · imagens +15 XP</p><div class="bar"><i style="width:' + inLevel + '%"></i></div>';
  const up = fb.filter(f => f.vote === 'up').length;
  const down = fb.filter(f => f.vote === 'down').length;
  const reasons = {};
  fb.filter(f => f.reason).forEach(f => { reasons[f.reason] = (reasons[f.reason] || 0) + 1; });
  const topReasons = Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const fbCard = $('cardFeedback');
  if (fbCard) fbCard.innerHTML = '<h3>💬 Feedback</h3><div class="big">👍 ' + up + ' · 👎 ' + down + '</div><p class="small">' +
    (fb.length ? Math.round(up / fb.length * 100) + '% positivo' + (topReasons.length ? '<br>Motivos mais comuns: ' + topReasons.map(r => esc(r[0]) + ' (' + r[1] + ')').join(', ') : '') : 'Toca 👍 ou 👎 nas respostas e imagens: é assim que me treinas.') + '</p>';
  const recent = $('cardRecent');
  if (recent) recent.innerHTML = '<h3>🕘 Últimos itens</h3>' + (items.length
    ? '<ul>' + items.slice(-6).reverse().map(i => '<li>' + esc(i.kind) + ': ' + esc(i.text) + '</li>').join('') + '</ul>'
    : '<p class="small">Ainda nada guardado. Diz “lembra que…” na Conversa e começo a aprender.</p>');
  const learned = $('cardLearned');
  if (learned) {
    learned.innerHTML = '<h3>🧠 O que aprendi</h3>' + (items.length
      ? '<ul class="learned">' + items.map((i, idx) => '<li><span>' + esc(i.kind) + ': ' + esc(i.text) + '</span><button type="button" data-del="' + idx + '" aria-label="Apagar item">🗑️</button></li>').join('') + '</ul>'
      : '<p class="small">Ainda não aprendi nada. Conta-me o essencial na Conversa — onde vives, do que gostas, o que queres alcançar — ou usa “lembra que…”.</p>');
    learned.querySelectorAll('[data-del]').forEach(b => {
      b.onclick = () => {
        const all = store.all();
        all.splice(parseInt(b.dataset.del, 10), 1);
        localStorage.setItem('space-memory-items', JSON.stringify(all));
        try { renderAnalysis(); } catch (e) {}
        renderPanel();
      };
    });
  }
}
const analyzeBtn = $('analyze');
if (analyzeBtn) analyzeBtn.addEventListener('click', () => {
  setTimeout(() => {
    let items = [];
    try { items = store.all(); } catch (e) {}
    if (!items.length && !fbList().length) {
      $('analysisOut').textContent = 'Ainda estou no início, João 🌱\nPara eu aprender:\n• Diz “lembra que…” na Conversa\n• Cria tarefas, skills e regras\n• Dá 👍/👎 nas respostas e imagens\nDepois volta aqui e vê o nível a subir.';
    }
  }, 60);
});
/* ---- Exportar dados de treino ---- */
const exportBtn = $('exportTraining');
if (exportBtn) exportBtn.onclick = () => {
  const data = {
    exportedAt: new Date().toISOString(),
    items: load('space-memory-items', []),
    chat: load('sm_chat_v2', []),
    feedback: fbList(),
    feedbackCounts: load('space-memory-feedback', { up: 0, down: 0 }),
    imagesGenerated: imagesGenerated(),
    xp: xpTotal(),
    videoIdeas: load(VIDEO_KEY, [])
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'space-memory-treino.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
/* ---- Aba Vídeo: ideias guardadas ---- */
function renderVideoIdeas() {
  const box = $('videoIdeas');
  if (!box) return;
  const ideas = load(VIDEO_KEY, []);
  box.innerHTML = ideas.length ? '' : '<p class="small">Sem ideias ainda. Descreve o primeiro vídeo acima.</p>';
  ideas.forEach((idea, idx) => {
    const d = document.createElement('div');
    d.className = 'idea';
    d.innerHTML = '<span><b></b><br><span class="small">' + esc(idea.format) + ' · ' + esc(idea.duration) + '</span></span>';
    d.querySelector('b').textContent = idea.prompt;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '📋 Copiar';
    copy.onclick = async () => { try { await navigator.clipboard.writeText(idea.prompt + ' (' + idea.format + ', ' + idea.duration + ')'); copy.textContent = '✅ Copiado'; } catch (e) { copy.textContent = 'Seleciona e copia'; } };
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '🗑️';
    del.setAttribute('aria-label', 'Apagar ideia');
    del.onclick = () => { const a = load(VIDEO_KEY, []); a.splice(idx, 1); save(VIDEO_KEY, a); renderVideoIdeas(); };
    d.appendChild(copy);
    d.appendChild(del);
    box.appendChild(d);
  });
}
const saveIdea = $('saveVideoIdea');
if (saveIdea) saveIdea.onclick = () => {
  const prompt = $('videoPrompt').value.trim();
  if (!prompt) { $('videoPrompt').focus(); return; }
  const ideas = load(VIDEO_KEY, []);
  ideas.push({ prompt: prompt, format: $('videoFormat').value, duration: $('videoDuration').value, at: new Date().toISOString() });
  save(VIDEO_KEY, ideas);
  $('videoPrompt').value = '';
  renderVideoIdeas();
};
renderVideoIdeas();
const prevRenderAnalysis = window.renderAnalysis;
if (typeof prevRenderAnalysis === 'function') window.renderAnalysis = function () { prevRenderAnalysis(); renderPanel(); };
renderPanel();
setInterval(() => { if (document.body.dataset.tab === 'analysis') renderPanel(); }, 2000);
})();
