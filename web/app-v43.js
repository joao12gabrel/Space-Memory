/* Space Memory v43: código estilo Gemini (explicação em cima, cartão em
   baixo, Copiar/Editar/Testar) + Instruções e regras por projeto/chat,
   editáveis no menu/Definições e auto-adaptáveis a partir da conversa.
   As regras ativas entram no contexto do modelo via sm_learnings. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- estilos ---------- */
const css = document.createElement('style');
css.textContent = [
  '.smCodeEditor{display:none;padding:10px;background:#0c1407;border-top:1px solid #223817}',
  '.smCode.editing .smCodeEditor{display:block}',
  '.smCodeEditor textarea{width:100%;min-height:220px;box-sizing:border-box;background:#050805;color:#e8f5d8;border:1px solid #36541f;border-radius:12px;padding:12px;font:12.5px/1.55 ui-monospace,Menlo,Consolas,monospace}',
  '.smCodeEditor .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}',
  '#smRules{position:fixed;inset:0;z-index:230;background:rgba(0,0,0,.72);display:none;align-items:flex-end;justify-content:center}',
  '#smRules.open{display:flex}',
  '.smRulesSheet{background:#101010;color:#fff;width:min(680px,100%);max-height:92dvh;overflow:auto;border-radius:24px 24px 0 0;border:1px solid #2b4519;padding:18px 16px calc(18px + env(safe-area-inset-bottom))}',
  '.smRulesSheet h2{margin:0 40px 6px 0;font-size:20px}',
  '.smRulesSheet .sub{color:#b9c9ae;font-size:13.5px;line-height:1.45;margin:0 0 12px}',
  '.smRulesClose{float:right;min-width:44px;min-height:44px;border-radius:50%;border:1px solid #36541f;background:#18260d;color:#fff;font-size:17px;cursor:pointer}',
  '.smScopeTabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}',
  '.smScopeTabs button{min-height:44px;border:1px solid #36541f;background:#161616;color:#fff;border-radius:999px;padding:9px 13px;font-weight:800;cursor:pointer}',
  '.smScopeTabs button.active{background:#a6f750;color:#102006;border-color:#a6f750}',
  '.smRule{display:flex;gap:8px;align-items:flex-start;background:#161a12;border:1px solid #2b4519;border-radius:14px;padding:11px;margin:8px 0}',
  '.smRule.off{opacity:.45}',
  '.smRule p{flex:1;margin:0;line-height:1.45;font-size:14.5px}',
  '.smRule .tag{display:block;color:#a9bd96;font-size:11.5px;margin-top:4px}',
  '.smRule button{min-height:40px;border:1px solid #496b2d;background:#18260d;color:#eaffd0;border-radius:10px;padding:7px 9px;font-weight:800;cursor:pointer}',
  '#smRuleNew{width:100%;box-sizing:border-box;min-height:74px;background:#0b0f08;color:#fff;border:1px solid #36541f;border-radius:14px;padding:12px;font:inherit}',
  '.smRulesAdd{width:100%;min-height:50px;margin-top:8px;border:0;border-radius:14px;background:#a6f750;color:#102006;font-weight:900;font-size:15px;cursor:pointer}',
  '.smAutoRow{display:flex;gap:10px;align-items:center;background:#101a08;border:1px solid #2b4519;border-radius:14px;padding:12px;margin:12px 0;font-size:14px;line-height:1.4}',
  '.smAutoRow input{width:24px;height:24px;accent-color:#a6f750;flex:none}',
  '#smRulesToast{position:fixed;left:12px;right:12px;bottom:calc(160px + env(safe-area-inset-bottom));z-index:240;background:#101a05;border:1px solid #84cc16;color:#fff;border-radius:16px;padding:12px 14px;font-size:14px;display:none}'
].join('\n');
document.head.appendChild(css);
function toast(msg) {
  let t = $('smRulesToast');
  if (!t) { t = document.createElement('div'); t.id = 'smRulesToast'; document.body.appendChild(t); }
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(() => { t.style.display = 'none'; }, 4200);
}

/* ---------- Editar código nos cartões v42 ---------- */
function cardCode(card) {
  if (card._smEdited != null) return card._smEdited;
  const code = card.querySelector('pre code');
  return code ? code.textContent : '';
}
function cardLang(card) {
  const el = card.querySelector('.smCodeLang');
  const label = el ? el.textContent.trim().toLowerCase() : '';
  return { html: 'html', css: 'css', javascript: 'js', svg: 'svg', python: 'py', json: 'json', terminal: 'sh' }[label] || 'txt';
}
function decorateCard(card) {
  if (!card || card.dataset.smEditWired) return;
  card.dataset.smEditWired = '1';
  const head = card.querySelector('.smCodeHead');
  if (!head) return;
  const editBtn = document.createElement('button');
  editBtn.type = 'button'; editBtn.className = 'smCodeBtn'; editBtn.textContent = '✏️ Editar';
  const previewBtn = head.querySelector('[data-sm-act="preview"]');
  head.insertBefore(editBtn, previewBtn || head.children[2] || null);
  const editor = document.createElement('div');
  editor.className = 'smCodeEditor';
  editor.innerHTML = '<textarea aria-label="Editar código" spellcheck="false"></textarea>' +
    '<div class="row"><button type="button" class="smCodeBtn primary" data-ed="save">💾 Guardar edição</button>' +
    '<button type="button" class="smCodeBtn" data-ed="test">▶ Testar edição</button>' +
    '<button type="button" class="smCodeBtn" data-ed="cancel">Cancelar</button></div>';
  card.appendChild(editor);
  const ta = editor.querySelector('textarea');
  editBtn.onclick = () => {
    ta.value = cardCode(card);
    card.classList.add('editing');
    card.classList.remove('collapsed');
    ta.focus();
  };
  editor.addEventListener('click', ev => {
    const b = ev.target.closest('[data-ed]'); if (!b) return;
    if (b.dataset.ed === 'cancel') { card.classList.remove('editing'); return; }
    card._smEdited = ta.value;
    const codeEl = card.querySelector('pre code');
    if (codeEl) codeEl.textContent = ta.value;
    const meta = card.querySelector('.smCodeMeta');
    if (meta) { const n = ta.value.split('\n').length; meta.textContent = n + ' linha' + (n === 1 ? '' : 's') + ' · editado por ti'; }
    if (b.dataset.ed === 'save') { card.classList.remove('editing'); toast('✏️ Edição guardada no cartão. Copiar/Testar/Descarregar usam já a tua versão.'); }
    if (b.dataset.ed === 'test') openPreview(ta.value, cardLang(card));
  });
}
function decorateCards() { document.querySelectorAll('.smCode').forEach(decorateCard); }

/* pré-visualização da edição (sandbox, sem same-origin) */
let prevEl = null;
function openPreview(code, lang) {
  if (!prevEl) {
    prevEl = document.createElement('div');
    prevEl.id = 'smPreview'; prevEl.setAttribute('role', 'dialog'); prevEl.setAttribute('aria-label', 'Testar código editado');
    prevEl.innerHTML = '<div class="smPrevHead"><b>▶ Testar edição</b>' +
      '<button type="button" class="smCodeBtn primary" data-edprev="close">✕ Fechar</button></div>' +
      '<iframe title="Pré-visualização do código editado" sandbox="allow-scripts"></iframe>' +
      '<p class="smPrevNote">Pré-visualização isolada (sandbox, sem acesso à tua conta nem aos dados da app).</p>';
    document.body.appendChild(prevEl);
    prevEl.querySelector('[data-edprev="close"]').onclick = () => {
      prevEl.classList.remove('open');
      const f = prevEl.querySelector('iframe'); f.removeAttribute('srcdoc'); f.src = 'about:blank';
      if (!document.querySelector('#imgModal.open,#settingsSheet.open,#smDrawer.open,#smRules.open')) document.body.classList.remove('sm-overlay-open');
    };
  }
  let doc = code;
  if (lang === 'css') doc = '<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + code + '</style></head><body><h1>Pré-visualização CSS</h1><p>Texto de exemplo.</p><button>Botão</button></body></html>';
  if (lang === 'js') doc = '<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui;padding:16px}</style></head><body><h1>Pré-visualização JavaScript</h1><div id="app"></div><script>' + code.replace(/<\/script>/gi, '<\\/script>') + '<\/script></body></html>';
  const frame = prevEl.querySelector('iframe');
  frame.removeAttribute('src'); frame.srcdoc = doc;
  prevEl.classList.add('open');
  document.body.classList.add('sm-overlay-open');
}
/* cartões editados: Copiar/Testar/Descarregar usam a versão do Joao */
document.addEventListener('click', ev => {
  const btn = ev.target.closest && ev.target.closest('[data-sm-act]');
  if (!btn) return;
  const card = btn.closest('.smCode');
  if (!card || card._smEdited == null) return;
  const act = btn.dataset.smAct;
  if (!['copy', 'preview', 'download'].includes(act)) return;
  ev.stopPropagation(); ev.preventDefault();
  const code = card._smEdited, lang = cardLang(card);
  if (act === 'preview') openPreview(code, lang);
  else if (act === 'copy') {
    const done = ok => { const old = btn.textContent; btn.textContent = ok ? '✓ Copiado' : 'Não consegui copiar'; setTimeout(() => { btn.textContent = old; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => done(true)).catch(() => done(false));
    else done(false);
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([code], { type: (lang === 'html' ? 'text/html' : 'text/plain') + ';charset=utf-8' }));
    a.download = 'space-memory-codigo.' + lang;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
}, true);

/* ---------- Instruções e regras ---------- */
const RULES_KEY = 'sm_instructions_v43';
function rulesState() {
  const s = load(RULES_KEY, null);
  if (s && typeof s === 'object') { s.global = s.global || []; s.projects = s.projects || {}; s.chat = s.chat || []; s.auto = s.auto !== false; return s; }
  return { global: [], projects: {}, chat: [], auto: true };
}
function saveRules(s) { save(RULES_KEY, s); syncContext(s); }
function activeProject() { try { return localStorage.getItem('sm_active_project') || ''; } catch (e) { return ''; } }
function scopeList(s, scope) {
  if (scope === 'global') return s.global;
  if (scope === 'chat') return s.chat;
  const p = activeProject() || 'Sem projeto';
  s.projects[p] = s.projects[p] || [];
  return s.projects[p];
}
function activeRulesText(s) {
  s = s || rulesState();
  const parts = [];
  const add = (label, list) => {
    const on = (list || []).filter(r => r.active !== false).map(r => r.text);
    if (on.length) parts.push(label + ': ' + on.join(' | '));
  };
  add('Regras gerais do João', s.global);
  const p = activeProject();
  if (p) add('Regras do projeto “' + p + '”', s.projects[p]);
  add('Regras desta conversa', s.chat);
  return parts.join('\n');
}
/* injeta no contexto: entrada única em sm_learnings (lida pelo prompt)
   + lição harness; estilo Gemini para código sempre presente */
const CODE_STYLE = 'Estilo de código (como o Gemini): explicação curta e clara em cima, depois o código completo num bloco cercado com a linguagem (cartão com Copiar/Editar/Testar na app), e no fim 2-4 passos curtos de como usar/testar. Nunca código solto sem explicação nem explicação gigante a tapar o código.';
function syncContext(s) {
  try {
    const rules = activeRulesText(s);
    const text = 'INSTRUÇÕES DO JOÃO (segue sempre): ' + CODE_STYLE + (rules ? '\n' + rules : '');
    let L = load('sm_learnings', []).filter(l => (l && l.kind) !== 'instrucoes-v43');
    L.push({ kind: 'instrucoes-v43', text: text.slice(0, 1600), source: 'instruções', at: new Date().toISOString() });
    save('sm_learnings', L.slice(-80));
    let H = load('sm_harness_lessons', []).filter(l => (l && l.source) !== 'instruções-v43');
    H.unshift({ text: text.slice(0, 700), source: 'instruções-v43', at: new Date().toISOString() });
    save('sm_harness_lessons', H.slice(0, 80));
  } catch (e) {}
}
function addRule(scope, text, source) {
  text = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 300);
  if (text.length < 4) return false;
  const s = rulesState();
  const list = scopeList(s, scope);
  if (list.some(r => r.text.toLowerCase() === text.toLowerCase())) return false;
  list.unshift({ id: 'r' + Date.now() + Math.floor(Math.random() * 999), text, source: source || 'manual', active: true, at: new Date().toISOString() });
  saveRules(s);
  return true;
}

/* UI: folha de instruções */
let rulesEl = null, currentScope = 'global';
function scopeLabel(scope) {
  if (scope === 'global') return '🌍 Geral';
  if (scope === 'chat') return '💬 Chat atual';
  return '📁 Projeto: ' + (activeProject() || 'Sem projeto');
}
function renderRules() {
  if (!rulesEl) return;
  const s = rulesState();
  rulesEl.querySelectorAll('[data-scope]').forEach(b => {
    b.classList.toggle('active', b.dataset.scope === currentScope);
    b.textContent = scopeLabel(b.dataset.scope);
  });
  const auto = rulesEl.querySelector('#smAutoAdapt');
  if (auto) auto.checked = s.auto !== false;
  const box = rulesEl.querySelector('#smRuleList');
  const list = scopeList(s, currentScope);
  box.innerHTML = list.length ? '' : '<p class="sub">Ainda sem regras aqui. Escreve a primeira em baixo — ou fala comigo normalmente e eu aprendo as tuas preferências.</p>';
  list.forEach(rule => {
    const row = document.createElement('div');
    row.className = 'smRule' + (rule.active === false ? ' off' : '');
    row.innerHTML = '<p>' + esc(rule.text) + '<span class="tag">' +
      (rule.source === 'auto' ? '🤖 aprendida da conversa' : '✍️ escrita por ti') +
      ' · ' + (rule.active === false ? 'desligada' : 'ativa') + '</span></p>' +
      '<button type="button" data-r="toggle">' + (rule.active === false ? 'Ligar' : 'Desligar') + '</button>' +
      '<button type="button" data-r="edit">Editar</button>' +
      '<button type="button" data-r="del" aria-label="Apagar regra">🗑️</button>';
    row.addEventListener('click', ev => {
      const b = ev.target.closest('[data-r]'); if (!b) return;
      const st = rulesState(); const l = scopeList(st, currentScope);
      const item = l.find(r => r.id === rule.id); if (!item) return;
      if (b.dataset.r === 'toggle') item.active = item.active === false ? true : false;
      if (b.dataset.r === 'del') { if (!confirm('Apagar esta regra?')) return; st[currentScope === 'project' ? 'projects' : currentScope] = currentScope === 'project' ? st.projects : l.filter(r => r.id !== rule.id); if (currentScope === 'project') st.projects[activeProject() || 'Sem projeto'] = l.filter(r => r.id !== rule.id); }
      if (b.dataset.r === 'edit') { const t = prompt('Editar regra:', item.text); if (!t || !t.trim()) return; item.text = t.trim().slice(0, 300); item.source = 'manual'; }
      saveRules(st); renderRules();
    });
    box.appendChild(row);
  });
}
function openRules(scope) {
  if (scope) currentScope = scope;
  if (!rulesEl) {
    rulesEl = document.createElement('div');
    rulesEl.id = 'smRules'; rulesEl.setAttribute('role', 'dialog'); rulesEl.setAttribute('aria-label', 'Instruções e regras');
    rulesEl.innerHTML = '<div class="smRulesSheet">' +
      '<button type="button" class="smRulesClose" aria-label="Fechar">✕</button>' +
      '<h2>📌 Instruções e regras</h2>' +
      '<p class="sub">Como no Gemini: diz-me como queres que eu trabalhe e eu sigo sempre. Regras gerais valem para tudo; as do projeto só nesse projeto; as do chat só nesta conversa. Podes editar, desligar ou apagar quando quiseres.</p>' +
      '<div class="smScopeTabs"><button type="button" data-scope="global"></button><button type="button" data-scope="project"></button><button type="button" data-scope="chat"></button></div>' +
      '<div id="smRuleList"></div>' +
      '<textarea id="smRuleNew" placeholder="Ex.: Responde curto e direto. Código sempre completo e testável. Sem emojis a mais."></textarea>' +
      '<button type="button" class="smRulesAdd">➕ Adicionar regra</button>' +
      '<label class="smAutoRow"><input type="checkbox" id="smAutoAdapt"><span><b>Aprender sozinho das conversas</b><br>Quando disseres “sempre…”, “nunca…”, “prefiro…” ou “quero que…”, guardo como regra automática. Podes desligar aqui.</span></label>' +
      '</div>';
    document.body.appendChild(rulesEl);
    rulesEl.querySelector('.smRulesClose').onclick = closeRules;
    rulesEl.addEventListener('click', ev => { if (ev.target === rulesEl) closeRules(); });
    rulesEl.querySelectorAll('[data-scope]').forEach(b => { b.onclick = () => { currentScope = b.dataset.scope; renderRules(); }; });
    rulesEl.querySelector('.smRulesAdd').onclick = () => {
      const ta = rulesEl.querySelector('#smRuleNew');
      if (addRule(currentScope, ta.value, 'manual')) { ta.value = ''; renderRules(); toast('📌 Regra guardada e já ativa nas respostas.'); }
      else toast('Escreve a regra primeiro (ou ela já existe).');
    };
    rulesEl.querySelector('#smAutoAdapt').onchange = ev => {
      const s = rulesState(); s.auto = ev.target.checked; saveRules(s);
      toast(ev.target.checked ? '🤖 Aprendizagem automática ligada.' : 'Aprendizagem automática desligada. As regras atuais ficam.');
    };
  }
  renderRules();
  rulesEl.classList.add('open');
  document.body.classList.add('sm-overlay-open');
}
function closeRules() {
  if (!rulesEl) return;
  rulesEl.classList.remove('open');
  if (!document.querySelector('#imgModal.open,#settingsSheet.open,#smDrawer.open,#smPreview.open')) document.body.classList.remove('sm-overlay-open');
}
window.__smOpenRules = openRules;

/* entradas no menu ☰ e nas Definições */
function wireEntries() {
  const main = $('smMenuMain');
  if (main && !$('smRulesMenuBtn')) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'smRulesMenuBtn'; b.className = 'smMenuItem';
    b.textContent = '📌 Instruções e regras';
    b.onclick = () => {
      const drawer = $('smDrawer'), overlay = $('smMenuOverlay');
      if (drawer) drawer.classList.remove('open');
      if (overlay) overlay.classList.remove('open');
      document.body.style.overflow = '';
      openRules(activeProject() ? 'project' : 'global');
    };
    main.appendChild(b);
  }
  const sheet = $('sheetBody');
  if (sheet && !$('v43rulesCard')) {
    const card = document.createElement('div');
    card.id = 'v43rulesCard'; card.className = 'card';
    card.innerHTML = '<h3>📌 Instruções e regras</h3>' +
      '<p class="small">Regras gerais, do projeto ativo e do chat — editáveis, com aprendizagem automática das conversas. Entram no contexto de cada resposta.</p>' +
      '<button type="button" class="btn secondary" style="width:100%;min-height:48px">📌 Abrir instruções e regras</button>';
    card.querySelector('button').onclick = () => openRules('global');
    sheet.appendChild(card);
  }
}

/* ---------- auto-adaptação a partir da conversa ---------- */
const seenUser = new WeakSet();
function learnFromUserText(raw) {
  const s = rulesState();
  if (s.auto === false) return;
  const t = String(raw || '').trim();
  if (t.length < 8 || t.length > 400) return;
  const patterns = [
    /^(?:regra|instru[cç][aã]o)\s*:\s*(.+)/i,
    /\b(?:quero que|preciso que|tens de|deves)\s+(.{6,160})/i,
    /\b(?:sempre|nunca)\s+(.{6,160})/i,
    /\b(?:prefiro|gosto mais de|não gosto de|nao gosto de|odeio)\s+(.{4,140})/i,
    /\b(?:responde|fala|escreve|faz|cria|gera)\s+(?:sempre\s+)?(curto|direto|detalhado|simples|completo|em portugu[eê]s[^,.]*|sem emojis[^,.]*|com exemplos[^,.]*)/i
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (!m) continue;
    let rule = (re.source.startsWith('^(?:regra') ? m[1] : t).trim().replace(/\s+/g, ' ');
    if (rule.length > 220) rule = rule.slice(0, 220);
    const scope = activeProject() ? 'project' : 'global';
    if (addRule(scope, rule, 'auto')) {
      toast('📌 Aprendi uma regra tua e já a estou a seguir. Vê em ☰ → Instruções e regras.');
    }
    return;
  }
}
function scanUserMsgs() {
  document.querySelectorAll('#messages .msg.user').forEach(el => {
    if (seenUser.has(el)) return;
    seenUser.add(el);
    const md = el.querySelector('.smMd');
    learnFromUserText(el._smRaw != null ? el._smRaw : (md ? md.textContent : el.textContent));
  });
}

/* ---------- arrancar ---------- */
let queued = false;
function queue() {
  if (queued) return; queued = true;
  requestAnimationFrame(() => { queued = false; decorateCards(); wireEntries(); scanUserMsgs(); });
}
new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
decorateCards(); wireEntries();
syncContext(rulesState());
document.querySelectorAll('#statusBtn .small').forEach(el => { el.textContent!== '· v51' && (el.textContent='· v51'); });
try {
  if (!localStorage.getItem('sm_v43_lesson')) {
    const text = 'v43: código estilo Gemini (explicação em cima, cartão em baixo, Copiar/Editar/Testar/Descarregar) e Instruções e regras por projeto/chat editáveis no menu/Definições, auto-adaptáveis da conversa e injetadas no contexto.';
    const L = load('sm_learnings', []); L.push({ kind: 'instrucoes', text, source: 'v43', at: new Date().toISOString() }); save('sm_learnings', L.slice(-80));
    localStorage.setItem('sm_v43_lesson', '1');
    syncContext(rulesState());
  }
} catch (e) {}
window.__smRules = { addRule, rulesState, activeRulesText, openRules, learnFromUserText };
})();
