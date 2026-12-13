/* Space Memory v20 — segunda vaga da auditoria (galeria/editor/conversa):
   - Um só editor visível: editor antigo da mascote (.smed) e toolsBox escondidos
   - Treino/estudo saem da galeria (vão para Definições)
   - Lições entram mesmo no modelo: unificar também em sm_learnings (lido pelo v6)
   - Nova conversa / Apagar memória limpam o contexto do modelo (privacidade real)
   - Histórico sem bolhas "A pensar…" gravadas; Definições não desaparecem
   - Modal: variação não mata o modal; apagar pede confirmação */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

document.querySelectorAll('.small').forEach(el => {
  if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
});

/* 1) Um só editor: esconder editor da mascote e caixa de ferramentas antiga */
const css = document.createElement('style');
css.textContent = '.smed{display:none!important}#toolsBox{display:none!important}';
document.head.appendChild(css);

/* 2) Treino/estudo fora da galeria -> Definições (engrenagem) */
(function moveTraining() {
  const sheet = $('settingsSheet');
  ['trainStack', 'studyBtn'].forEach(id => {
    const el = $(id);
    if (el && sheet && !sheet.contains(el)) sheet.appendChild(el);
    else if (el && !sheet) el.style.display = 'none';
  });
})();

/* 3) Lições no modelo a sério: sm_harness_lessons + sm_lessons -> sm_learnings */
function lessonsToModel() {
  const cur = load('sm_learnings', []);
  const seen = new Set(cur.map(l => String(l.text || l)));
  let added = 0;
  const push = t => {
    t = String(t || '').trim().slice(0, 400);
    if (t && !seen.has(t)) { cur.push({ text: t, at: new Date().toISOString() }); seen.add(t); added++; }
  };
  load('sm_harness_lessons', []).forEach(l => push(l.text || l));
  load('sm_lessons', []).forEach(l => push((l.theme ? l.theme + ': ' : '') + (l.text || '')));
  if (added) save('sm_learnings', cur.slice(-50));
}
lessonsToModel();
setInterval(lessonsToModel, 60 * 1000);

/* 4) Privacidade real: nova conversa e apagar memória limpam contexto do modelo */
function clearModelContext(full) {
  ['sm_chat_v6'].forEach(k => localStorage.removeItem(k));
  if (full) ['sm_learnings', 'sm_harness_lessons', 'sm_lessons', 'sm_learned_web',
    'space-memory-items', 'space-memory-feedback', 'sm_feedback_v3']
    .forEach(k => localStorage.removeItem(k));
}
const newChat = $('sm-new-chat');
if (newChat && !newChat.dataset.v20) {
  newChat.dataset.v20 = '1';
  newChat.addEventListener('click', () => clearModelContext(false), true);
}
const wipe = $('wipeMemory');
if (wipe && !wipe.dataset.v20) {
  wipe.dataset.v20 = '1';
  wipe.textContent = '🗑️ Apagar memória';
  wipe.addEventListener('click', () => {
    if (confirm('Apagar memórias, lições e contexto aprendido? As chaves de API ficam.')) clearModelContext(true);
  }, true);
}

/* 5) Histórico sem "A pensar…" gravado */
(function cleanHistory() {
  const h = load('sm_chat_v2', null);
  if (Array.isArray(h)) {
    const clean = h.filter(m => !/^(A pensar|A gerar|A pesquisar|A criar)/.test(String(m.text || '')));
    if (clean.length !== h.length) save('sm_chat_v2', clean);
  }
})();

/* 6) Definições não desaparecem: guardar o cartão e repô-lo se a folha o destruir */
(function settingsRescue() {
  let card = $('settingsCard');
  if (!card) return;
  const stash = card; /* referência viva ao nó */
  new MutationObserver(() => {
    const sheet = $('settingsSheet');
    if (sheet && !document.contains(stash)) sheet.appendChild(stash);
    else if (sheet && sheet.classList.contains('open') && !sheet.contains(stash)) sheet.appendChild(stash);
  }).observe(document.body, { childList: true, subtree: true });
})();

/* 7) Modal: variação não mata o modal; apagar com confirmação */
(function modalFix() {
  const modal = $('imgModal');
  if (!modal) return;
  new MutationObserver(() => {
    if (modal.classList.contains('open') && modal.style.display === 'none') modal.style.display = '';
  }).observe(modal, { attributes: true, attributeFilter: ['class', 'style'] });
  const del = $('modalDelete');
  if (del && !del.dataset.v20) {
    del.dataset.v20 = '1';
    del.addEventListener('click', e => {
      if (!confirm('Apagar esta imagem da biblioteca?')) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
  }
})();

/* 8) Estado honesto no arranque */
const st = $('status');
if (st && /IA ligada/.test(st.textContent)) st.textContent = 'Pronto · modelo a confirmar na 1.ª resposta';
})();
