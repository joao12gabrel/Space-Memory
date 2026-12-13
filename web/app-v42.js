/* Space Memory v42: chat profissional — markdown formatado e cartões de
   código com Copiar / Testar (iframe sandbox, sem same-origin) /
   Descarregar / expandir-recolher. Nada de markdown cru no telemóvel. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- estilos ---------- */
const css = document.createElement('style');
css.textContent = [
  '.msg.sm-rendered{white-space:normal;overflow-wrap:anywhere}',
  '.msg.sm-has-code{width:calc(100% - 6px);max-width:calc(100% - 6px)}',
  '.smMd>*:first-child{margin-top:0}.smMd>*:last-child{margin-bottom:0}',
  '.smMd p{margin:0 0 10px;line-height:1.55}',
  '.smMd h1,.smMd h2,.smMd h3,.smMd h4{margin:14px 0 8px;line-height:1.25;color:#eaffd0}',
  '.msg.user .smMd h1,.msg.user .smMd h2,.msg.user .smMd h3,.msg.user .smMd h4{color:#102006}',
  '.smMd h1{font-size:20px}.smMd h2{font-size:18px}.smMd h3{font-size:16px}.smMd h4{font-size:15px}',
  '.smMd ul,.smMd ol{margin:0 0 10px;padding-left:22px;line-height:1.55}',
  '.smMd li{margin:3px 0}',
  '.smMd blockquote{margin:0 0 10px;padding:8px 12px;border-left:4px solid #a6f750;background:rgba(166,247,80,.08);border-radius:0 12px 12px 0}',
  '.smMd hr{border:0;border-top:1px solid rgba(255,255,255,.22);margin:14px 0}',
  '.smMd a{color:#a6f750;font-weight:700;word-break:break-all}',
  '.msg.user .smMd a{color:#1d4d05}',
  '.smMd code.smInline{background:rgba(0,0,0,.45);border:1px solid rgba(166,247,80,.35);border-radius:7px;padding:1px 6px;font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;word-break:break-word}',
  '.msg.user .smMd code.smInline{background:rgba(255,255,255,.35);border-color:rgba(0,0,0,.25)}',
  '.smCode{margin:10px 0 12px;background:#070b05;border:1px solid #36541f;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.35)}',
  '.smCodeHead{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px;background:#101a08;border-bottom:1px solid #2b4519}',
  '.smCodeLang{font:800 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;text-transform:uppercase;color:#a6f750;background:rgba(166,247,80,.12);border:1px solid rgba(166,247,80,.4);padding:7px 9px;border-radius:999px;margin-right:auto}',
  '.smCodeBtn{min-height:40px;border:1px solid #496b2d;background:#18260d;color:#eaffd0;border-radius:11px;padding:8px 11px;font-weight:800;font-size:13px;cursor:pointer}',
  '.smCodeBtn:active{transform:scale(.98)}',
  '.smCodeBtn.primary{background:#a6f750;color:#102006;border-color:#a6f750}',
  '.smCodeWrap{position:relative}',
  '.smCode pre{margin:0;padding:13px;overflow:auto;-webkit-overflow-scrolling:touch;max-height:none}',
  '.smCode.collapsed pre{max-height:300px;overflow:hidden}',
  '.smCode.collapsed .smCodeWrap:after{content:"";position:absolute;left:0;right:0;bottom:0;height:74px;background:linear-gradient(transparent,#070b05);pointer-events:none}',
  '.smCode code{font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#e8f5d8;white-space:pre}',
  '.smCodeFoot{display:flex;gap:6px;flex-wrap:wrap;padding:8px;background:#0c1407;border-top:1px solid #223817}',
  '.smCodeMeta{color:#a9bd96;font-size:12px;align-self:center;margin-right:auto}',
  '#smPreview{position:fixed;inset:0;z-index:220;background:#050705;display:none;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom))}',
  '#smPreview.open{display:flex}',
  '.smPrevHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:4px 2px 10px;color:#fff}',
  '.smPrevHead b{font-size:16px;margin-right:auto}',
  '#smPreview iframe{flex:1;width:100%;border:1px solid #36541f;border-radius:16px;background:#fff}',
  '.smPrevNote{color:#a9bd96;font-size:12px;padding:8px 2px 0}',
  '@media(max-width:430px){.smCodeBtn{padding:8px 9px;font-size:12.5px}.smCode code{font-size:12px}}'
].join('\n');
document.head.appendChild(css);

/* ---------- registo de blocos de código ---------- */
const registry = new Map();
let seq = 0;
function register(code, lang) {
  const id = 'c' + (++seq);
  registry.set(id, { code: String(code || ''), lang: String(lang || 'texto').toLowerCase() });
  return id;
}
const LANG_LABEL = { html: 'HTML', css: 'CSS', js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', py: 'Python', python: 'Python', json: 'JSON', bash: 'Terminal', sh: 'Terminal', shell: 'Terminal', sql: 'SQL', java: 'Java', c: 'C', cpp: 'C++', cs: 'C#', php: 'PHP', rb: 'Ruby', go: 'Go', rs: 'Rust', xml: 'XML', svg: 'SVG', md: 'Markdown', markdown: 'Markdown', texto: 'Código', text: 'Código', '': 'Código' };
const EXT = { html: 'html', css: 'css', js: 'js', javascript: 'js', ts: 'ts', typescript: 'ts', py: 'py', python: 'py', json: 'json', bash: 'sh', sh: 'sh', sql: 'sql', java: 'java', c: 'c', cpp: 'cpp', php: 'php', rb: 'rb', go: 'go', rs: 'rs', xml: 'xml', svg: 'svg', md: 'md', markdown: 'md' };
function isPreviewable(lang, code) {
  return ['html', 'css', 'js', 'javascript', 'svg'].includes(lang) ||
    /<!doctype html|<html[\s>]|<body[\s>]|<style[\s>]|<script[\s>]/i.test(code);
}
function codeCard(code, langRaw) {
  const lang = String(langRaw || '').trim().toLowerCase() || 'texto';
  const id = register(code, lang);
  const lines = String(code).split('\n').length;
  const long = lines > 18 || String(code).length > 1200;
  const preview = isPreviewable(lang, code);
  return '<section class="smCode' + (long ? ' collapsed' : '') + '" data-sm-code="' + id + '">' +
    '<div class="smCodeHead"><span class="smCodeLang">' + esc(LANG_LABEL[lang] || lang) + '</span>' +
    '<button type="button" class="smCodeBtn" data-sm-act="copy" data-sm-id="' + id + '">⧉ Copiar</button>' +
    (preview ? '<button type="button" class="smCodeBtn primary" data-sm-act="preview" data-sm-id="' + id + '">▶ Testar</button>' : '') +
    '<button type="button" class="smCodeBtn" data-sm-act="download" data-sm-id="' + id + '">⬇ Descarregar</button></div>' +
    '<div class="smCodeWrap"><pre><code>' + esc(code) + '</code></pre></div>' +
    '<div class="smCodeFoot"><span class="smCodeMeta">' + lines + ' linha' + (lines === 1 ? '' : 's') + '</span>' +
    (long ? '<button type="button" class="smCodeBtn" data-sm-act="toggle" data-sm-id="' + id + '">Mostrar tudo</button>' : '') +
    '</div></section>';
}

/* ---------- markdown (seguro: escapa tudo primeiro) ---------- */
function inline(s) {
  const spans = [];
  let t = esc(s).replace(/`([^`\n]+)`/g, (m, c) => { spans.push(c); return '\u0001' + (spans.length - 1) + '\u0002'; });
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  t = t.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  t = t.replace(/\u0001(\d+)\u0002/g, (m, i) => '<code class="smInline">' + spans[+i] + '</code>');
  return t;
}
function renderTextBlock(text) {
  const lines = String(text).split('\n');
  let html = '', para = [], list = null;
  const flushPara = () => { if (para.length) { html += '<p>' + para.map(inline).join('<br>') + '</p>'; para = []; } };
  const flushList = () => { if (list) { html += '<' + list.type + '>' + list.items.map(i => '<li>' + inline(i) + '</li>').join('') + '</' + list.type + '>'; list = null; } };
  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');
    const h = line.match(/^(#{1,4})\s+(.+)$/);
    const ul = line.match(/^\s*[-*•]\s+(.+)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.+)$/);
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (!line.trim()) { flushPara(); flushList(); continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { flushPara(); flushList(); html += '<hr>'; continue; }
    if (h) { flushPara(); flushList(); const n = h[1].length; html += '<h' + n + '>' + inline(h[2]) + '</h' + n + '>'; continue; }
    if (ul || ol) {
      flushPara();
      const type = ul ? 'ul' : 'ol';
      if (!list || list.type !== type) { flushList(); list = { type, items: [] }; }
      list.items.push((ul || ol)[1]); continue;
    }
    flushList();
    if (quote) { flushPara(); html += '<blockquote>' + inline(quote[1]) + '</blockquote>'; continue; }
    para.push(line.trim());
  }
  flushPara(); flushList();
  return html;
}
function renderMarkdown(raw) {
  const src = String(raw || '').replace(/\r\n?/g, '\n');
  const fence = /(^|\n)(```|''')([A-Za-z0-9+#.-]*)\s*\n([\s\S]*?)(?:\n\2\s*(?=\n|$)|$)/g;
  let html = '', last = 0, m, hasCode = false;
  while ((m = fence.exec(src))) {
    const before = src.slice(last, m.index + (m[1] ? 1 : 0));
    if (before.trim()) html += renderTextBlock(before);
    let code = m[4].replace(/\n$/, '');
    let lang = (m[3] || '').toLowerCase();
    if (!lang && /<!doctype html|<html[\s>]/i.test(code)) lang = 'html';
    html += codeCard(code, lang); hasCode = true;
    last = fence.lastIndex;
  }
  const rest = src.slice(last);
  if (rest.trim() || !html) {
    /* documento HTML solto, sem cerca: cartão na mesma */
    if (!hasCode && /^\s*(<!doctype html|<html[\s>])/i.test(rest)) { html += codeCard(rest.trim(), 'html'); hasCode = true; }
    else html += renderTextBlock(rest);
  }
  return { html, hasCode };
}

/* ---------- aplicar às mensagens, preservando controlos ---------- */
const WAITING = /^(a pensar|⏳|a gerar|a pesquisar|a criar|a ligar|a guardar essa referência|a analisar|a acordar)/i;
function rawOf(el) {
  if (el._smRaw != null) return el._smRaw;
  const clone = el.cloneNode(true);
  clone.querySelectorAll('.feedback,.msgCopy,.smMd,img,a.chip,button.chip,br').forEach(n => n.remove());
  /* chips de sugestão e ligações de imagem ficam fora do texto */
  clone.querySelectorAll('div').forEach(d => { if (d.querySelector('button.chip')) d.remove(); });
  clone.querySelectorAll('a').forEach(a => a.remove());
  return clone.textContent.trim();
}
function enhance(el) {
  if (!el || el._smBusy) return;
  const raw = rawOf(el);
  if (!raw || WAITING.test(raw)) return;
  const sig = raw.length + ':' + raw.slice(0, 80) + ':' + raw.slice(-80);
  if (el._smSig === sig && el.querySelector('.smMd')) return;
  el._smBusy = true;
  try {
    const keep = [];
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 1 && (n.classList.contains('feedback') || n.classList.contains('msgCopy') ||
          n.tagName === 'IMG' || n.tagName === 'A' ||
          (n.tagName === 'BUTTON' && n.classList.contains('chip')) ||
          (n.tagName === 'DIV' && n.querySelector('button.chip')))) keep.push(n);
    });
    const out = renderMarkdown(raw);
    el._smRaw = raw; el._smSig = sig;
    el.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'smMd'; box.innerHTML = out.html;
    el.appendChild(box);
    keep.forEach(n => el.appendChild(n));
    el.classList.add('sm-rendered');
    el.classList.toggle('sm-has-code', out.hasCode);
  } finally { el._smBusy = false; }
}
function enhanceAll() { document.querySelectorAll('#messages .msg').forEach(enhance); }
let queued = false;
function queue() {
  if (queued) return; queued = true;
  requestAnimationFrame(() => { queued = false; enhanceAll(); });
}
const msgs = $('messages');
if (msgs) new MutationObserver(queue).observe(msgs, { childList: true, subtree: true, characterData: true });
enhanceAll();
window.__smRenderMarkdown = renderMarkdown;

/* ---------- ações dos cartões ---------- */
async function copyText(text, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {}
  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }
  if (btn) { const old = btn.textContent; btn.textContent = ok ? '✓ Copiado' : 'Não consegui copiar'; setTimeout(() => { btn.textContent = old; }, 1800); }
}
function downloadCode(item) {
  const ext = EXT[item.lang] || 'txt';
  const mime = ext === 'html' ? 'text/html' : 'text/plain';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([item.code], { type: mime + ';charset=utf-8' }));
  a.download = 'space-memory-codigo.' + ext;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function previewDoc(item) {
  if (item.lang === 'css') return '<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + item.code + '</style></head><body><h1>Pré-visualização CSS</h1><p>Texto de exemplo para veres o estilo.</p><button>Botão</button></body></html>';
  if (item.lang === 'js' || item.lang === 'javascript') return '<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui;padding:16px}</style></head><body><h1>Pré-visualização JavaScript</h1><div id="app"></div><script>' + item.code.replace(/<\/script>/gi, '<\\/script>') + '<\/script></body></html>';
  if (item.lang === 'svg') return '<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#111}svg{max-width:100%;height:auto}</style></head><body>' + item.code + '</body></html>';
  return item.code;
}
let previewEl = null, previewItem = null;
function openPreview(item) {
  previewItem = item;
  if (!previewEl) {
    previewEl = document.createElement('div');
    previewEl.id = 'smPreview'; previewEl.setAttribute('role', 'dialog'); previewEl.setAttribute('aria-label', 'Testar código');
    previewEl.innerHTML = '<div class="smPrevHead"><b>▶ Testar código</b>' +
      '<button type="button" class="smCodeBtn" data-sm-act="prev-copy">⧉ Copiar</button>' +
      '<button type="button" class="smCodeBtn" data-sm-act="prev-download">⬇ Descarregar</button>' +
      '<button type="button" class="smCodeBtn primary" data-sm-act="prev-close">✕ Fechar</button></div>' +
      '<iframe title="Pré-visualização do código" sandbox="allow-scripts"></iframe>' +
      '<p class="smPrevNote">Pré-visualização isolada (sandbox, sem acesso à tua conta nem aos dados da app).</p>';
    document.body.appendChild(previewEl);
  }
  const frame = previewEl.querySelector('iframe');
  frame.removeAttribute('src');
  frame.srcdoc = previewDoc(item);
  previewEl.classList.add('open');
  document.body.classList.add('sm-overlay-open');
  const close = previewEl.querySelector('[data-sm-act="prev-close"]');
  if (close) close.focus();
}
function closePreview() {
  if (!previewEl) return;
  previewEl.classList.remove('open');
  const frame = previewEl.querySelector('iframe');
  frame.removeAttribute('srcdoc'); frame.src = 'about:blank';
  if (!document.querySelector('#imgModal.open,#settingsSheet.open,#smDrawer.open')) document.body.classList.remove('sm-overlay-open');
}
document.addEventListener('click', ev => {
  const btn = ev.target.closest && ev.target.closest('[data-sm-act]');
  if (!btn) return;
  const act = btn.dataset.smAct;
  if (act === 'prev-close') { closePreview(); return; }
  if (act === 'prev-copy' && previewItem) { copyText(previewItem.code, btn); return; }
  if (act === 'prev-download' && previewItem) { downloadCode(previewItem); return; }
  const item = registry.get(btn.dataset.smId);
  if (!item) return;
  if (act === 'copy') copyText(item.code, btn);
  else if (act === 'download') downloadCode(item);
  else if (act === 'preview') openPreview(item);
  else if (act === 'toggle') {
    const card = btn.closest('.smCode');
    const collapsed = card.classList.toggle('collapsed');
    btn.textContent = collapsed ? 'Mostrar tudo' : 'Recolher';
  }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closePreview(); });

/* ---------- versão + lição (treino) ---------- */
document.querySelectorAll('#statusBtn .small').forEach(el => { el.textContent!== '· v51' && (el.textContent='· v51'); });
try {
  if (!localStorage.getItem('sm_v42_lesson')) {
    const text = 'v42 chat profissional: respostas em markdown formatado (títulos, negrito, listas); código sempre em cartão com linguagem, Copiar, Testar em pré-visualização isolada, Descarregar e expandir/recolher código longo. Nunca despejar HTML/markdown cru no telemóvel; quando deres código HTML/CSS/JS, apresenta-o num bloco cercado com a linguagem para a app o mostrar bonito e testável.';
    const L = load('sm_learnings', []); L.push({ kind: 'chat-codigo', text, source: 'v42', at: new Date().toISOString() }); save('sm_learnings', L.slice(-80));
    const H = load('sm_harness_lessons', []); H.unshift({ text: text.slice(0, 500), source: 'v42', at: new Date().toISOString() }); save('sm_harness_lessons', H.slice(0, 80));
    localStorage.setItem('sm_v42_lesson', '1');
  }
} catch (e) {}
})();
