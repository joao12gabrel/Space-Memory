/* Space Memory v19 — auditoria autónoma: correções + pesquisa internet a sério.
   - Cartão Voz dentro da aba Vídeo (não na navegação)
   - Lições unificadas (estudo autónomo entra mesmo no contexto/Harness)
   - Pesquisa web com fontes: Wikipedia PT/EN (pesquisa+extratos) + DuckDuckGo,
     com data de consulta; respostas fundamentadas, sem inventar fontes.
   - Exportações de treino com guarda de vazio; acessibilidade/foco; design limpo. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* versão visível correta */
document.querySelectorAll('.small').forEach(el => {
  if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
});

/* design/a11y: foco visível, alvos de toque, menos ruído */
const css = document.createElement('style');
css.textContent = `
:focus-visible{outline:3px solid var(--lime);outline-offset:2px;border-radius:8px}
.feedback button{min-width:44px;min-height:44px}
nav button{min-height:52px}
.msg{overflow-wrap:anywhere}
.msg a{color:var(--lime)}
#smVoiceCard textarea{width:100%;border-radius:14px;border:1px solid var(--line);background:#111;color:#fff;padding:12px;font:inherit}
.srcList{font-size:13px;line-height:1.7;margin-top:8px}
.srcList a{color:var(--lime);text-decoration:none}
.srcList a:hover{text-decoration:underline}`;
document.head.appendChild(css);

/* Voz: garantir cartão na aba Vídeo e botão parar */
(function fixVoice() {
  const card = $('smVoiceCard'), video = $('video');
  if (card && video && card.parentElement !== video) video.appendChild(card);
  if (card && !$('smVoiceStop')) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.id = 'smVoiceStop'; b.textContent = '⏹️ Parar voz';
    b.onclick = () => { try { speechSynthesis.cancel(); } catch (e) {} };
    card.appendChild(b);
  }
  const q = $('smVoiceQueue');
  if (q && !q.dataset.v19) {
    q.dataset.v19 = '1';
    const orig = q.onclick;
    q.onclick = () => {
      const t = ($('smVoiceText') || {}).value || '';
      if (!t.trim()) { $('smVoiceText').focus(); $('smVoiceText').placeholder = 'Escreve primeiro o texto para narrar…'; return; }
      if (orig) orig();
    };
  }
})();

/* Lições unificadas: sm_lessons + sm_learnings -> sm_harness_lessons (lidas no prompt) */
function unifyLessons() {
  const harness = load('sm_harness_lessons', []);
  const seen = new Set(harness.map(l => (l.text || l).toString()));
  let added = 0;
  const push = (text, source) => {
    const t = String(text || '').trim();
    if (t && !seen.has(t)) { harness.unshift({ text: t.slice(0, 400), source: source || 'estudo', at: new Date().toISOString() }); seen.add(t); added++; }
  };
  load('sm_lessons', []).forEach(l => push((l.theme ? l.theme + ': ' : '') + (l.text || ''), l.source));
  load('sm_learnings', []).forEach(l => push(l.text || l, 'aprendizagem'));
  if (added) save('sm_harness_lessons', harness.slice(0, 80));
  return added;
}
unifyLessons();
setInterval(unifyLessons, 60 * 1000);

/* ---------- Pesquisa internet com fontes ---------- */
async function wikiSearch(lang, query) {
  const base = 'https://' + lang + '.wikipedia.org/w/api.php';
  const s = await fetch(base + '?action=query&list=search&srsearch=' + encodeURIComponent(query) +
    '&srlimit=3&format=json&origin=*');
  if (!s.ok) throw new Error('wiki ' + s.status);
  const hits = ((await s.json()).query || {}).search || [];
  const out = [];
  for (const h of hits.slice(0, 2)) {
    try {
      const e = await fetch(base + '?action=query&prop=extracts|info&inprop=url&exintro&explaintext&exsentences=4&titles=' +
        encodeURIComponent(h.title) + '&format=json&origin=*');
      const pages = ((await e.json()).query || {}).pages || {};
      const p = Object.values(pages)[0] || {};
      if (p.extract) out.push({
        title: 'Wikipedia (' + lang.toUpperCase() + '): ' + h.title,
        url: p.fullurl || ('https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(h.title.replace(/ /g, '_'))),
        text: p.extract.replace(/\s+/g, ' ').trim().slice(0, 700),
        updated: p.touched || null
      });
    } catch (err) { /* fonte seguinte */ }
  }
  return out;
}
async function ddgSearch(query) {
  const r = await fetch('https://api.duckduckgo.com/?q=' + encodeURIComponent(query) + '&format=json&no_html=1&skip_disambig=1');
  if (!r.ok) return [];
  const d = await r.json(), out = [];
  if (d.AbstractText) out.push({ title: d.Heading || 'DuckDuckGo', url: d.AbstractURL || '', text: d.AbstractText.slice(0, 700) });
  (d.RelatedTopics || []).slice(0, 3).forEach(t => {
    if (t.Text && t.FirstURL) out.push({ title: 'DuckDuckGo', url: t.FirstURL, text: t.Text.slice(0, 300) });
  });
  return out;
}
async function searchWebV19(query) {
  const q = String(query || '').trim();
  const results = [];
  const jobs = [wikiSearch('pt', q), ddgSearch(q)];
  const settled = await Promise.allSettled(jobs);
  settled.forEach(s => { if (s.status === 'fulfilled') results.push(...s.value); });
  if (!results.length) {
    try { results.push(...await wikiSearch('en', q)); } catch (e) {}
  }
  const seen = new Set(), sources = results.filter(r => r.url && !seen.has(r.url) && seen.add(r.url)).slice(0, 5);
  const today = new Date().toLocaleDateString('pt-PT');
  if (!sources.length) return {
    text: 'Pesquisei na internet (' + today + ') e não encontrei fontes fiáveis para “' + q + '”. ' +
      'Tenta reformular, ou diz-me mais contexto. Não vou inventar uma resposta.',
    sources: []
  };
  /* guardar lição do que aprendeu (treino invisível, com fonte) */
  const lesson = 'Pesquisa “' + q + '” (' + today + '): ' + sources[0].text.slice(0, 240) + ' Fonte: ' + sources[0].url;
  const harness = load('sm_harness_lessons', []);
  if (!harness.some(l => (l.text || '') === lesson)) {
    harness.unshift({ text: lesson, source: sources[0].url, at: new Date().toISOString() });
    save('sm_harness_lessons', harness.slice(0, 80));
  }
  const body = sources.map((s, i) => '[' + (i + 1) + '] ' + s.text).join('\n\n');
  const refs = sources.map((s, i) => '[' + (i + 1) + '] ' + s.title + ' — ' + s.url).join('\n');
  return {
    text: '🔎 Pesquisei na internet (' + today + '):\n\n' + body + '\n\nFontes:\n' + refs,
    sources
  };
}
window.__smSearchWeb = searchWebV19;
window.smSearchWeb = searchWebV19;

/* Estudo autónomo corrigido: pesquisa real (não título exato) + lição no Harness */
async function studyTheme(theme) {
  const r = await searchWebV19(theme);
  return r.sources.length;
}
window.smStudyTheme = studyTheme;

/* Exportações de treino: avisar em vez de ficheiro vazio */
['expDspy', 'expUnsloth', 'expAxolotl'].forEach(id => {
  const b = $(id);
  if (b && !b.dataset.v19) {
    b.dataset.v19 = '1';
    const orig = b.onclick;
    b.onclick = () => {
      const chat = load('sm_chat_v6', []);
      const lessons = load('sm_harness_lessons', []);
      if (!chat.length && !lessons.length) {
        b.textContent = 'Sem dados ainda — conversa primeiro';
        setTimeout(() => { b.textContent = id.replace('exp', ''); }, 2600);
        return;
      }
      if (orig) orig();
    };
  }
});

/* Definições só na engrenagem: se o cartão de modelos estiver solto no chat, esconder */
(function settingsIsolation() {
  const card = $('settingsCard');
  const sheet = document.querySelector('#settingsSheet, .settingsSheet, [id*=ettings]');
  if (card && sheet && !sheet.contains(card)) sheet.appendChild(card);
})();
})();
