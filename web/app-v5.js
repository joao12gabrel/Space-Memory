/* Space Memory v5: aprendizagem com vídeos públicos de referência.
   Fila de referências: colar link (YouTube/Vimeo/…), metadados públicos via oEmbed
   (sem chave, CORS aberto), coleções por tema, exportação para destilação.
   Honesto: no browser guardamos metadados + miniatura + contexto do utilizador;
   "ver" o vídeo (legendas, frames, transcrição) é trabalho do worker backend/Kaggle
   — ver docs/APRENDIZAGEM-VIDEOS.md. Sem APIs pagas, sem chaves. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const REF_KEY = 'sm_references';
function load(key, fb) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

const URL_RE = /https?:\/\/[^\s<>"')]+/i;
function isVideoUrl(u) { return /(youtube\.com|youtu\.be|vimeo\.com|tiktok\.com|instagram\.com\/(reel|p)\/|dailymotion\.com|twitch\.tv)/i.test(u); }
function youtubeId(u) {
  const m = String(u).match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}
function detectRefIntent(raw) {
  const t = norm(raw).trim();
  const urlM = raw.match(URL_RE);
  let m;
  // "aprende com este vídeo: URL (tema: X)" / colar link de vídeo / "referência: URL"
  if (urlM && (isVideoUrl(urlM[0]) || /\b(aprende|referencia|referência|guarda|estuda|ve|vê)\b/.test(t))) {
    let theme = '';
    if ((m = raw.match(/tema\s*[:\-]\s*(.+)$/i))) theme = m[1].replace(/[?.!]+$/, '').trim();
    else if ((m = raw.match(/\bsobre\s+(.+?)(?:\s+https?:\/\/|$)/i)) && !/este v[ií]deo/i.test(m[1])) theme = m[1].trim();
    return { type: 'addRef', url: urlM[0].replace(/[.,;]+$/, ''), theme: theme };
  }
  if ((m = raw.match(/^(?:procura|busca|encontra|quero|arranja)(?:-me)?\s+(?:refer[êe]ncias|v[ií]deos|exemplos)(?:\s+(?:de|sobre|para))?\s*:?\s*(.+)/i)))
    return { type: 'findRefs', theme: m[1].replace(/[?.!]+$/, '').trim() };
  if ((m = raw.match(/^refer[êe]ncias(?:\s+(?:de|sobre))?\s*:?\s*(.+)/i)))
    return { type: 'listRefs', theme: m[1].replace(/[?.!]+$/, '').trim() };
  if (/^(?:as\s+)?minhas refer[êe]ncias\b/i.test(raw) || /^refer[êe]ncias$/i.test(raw.trim()))
    return { type: 'listRefs', theme: '' };
  if (/^exporta(?:r)?\s+(?:as\s+)?refer[êe]ncias/i.test(raw)) return { type: 'exportRefs' };
  return null;
}

/* ---------- metadados públicos (oEmbed, sem chave) ---------- */
async function fetchMeta(url) {
  const endpoints = [];
  if (/youtube\.com|youtu\.be/i.test(url)) endpoints.push('https://www.youtube.com/oembed?url=' + encodeURIComponent(url) + '&format=json');
  if (/vimeo\.com/i.test(url)) endpoints.push('https://vimeo.com/api/oembed.json?url=' + encodeURIComponent(url));
  endpoints.push('https://noembed.com/embed?url=' + encodeURIComponent(url));
  for (const ep of endpoints) {
    try {
      const r = await fetch(ep);
      if (!r.ok) continue;
      const j = await r.json();
      if (j && (j.title || j.author_name)) return { title: j.title || '', author: j.author_name || '', thumbnail: j.thumbnail_url || '' };
    } catch (e) {}
  }
  const id = youtubeId(url);
  return { title: '', author: '', thumbnail: id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '' };
}

function addReference(ref) {
  const list = load(REF_KEY, []);
  const existing = list.find(r => r.url === ref.url);
  if (existing) { if (ref.theme && !existing.theme) existing.theme = ref.theme; save(REF_KEY, list); return { ref: existing, dup: true }; }
  list.push(ref); save(REF_KEY, list.slice(-500));
  try { store.add('referencia', 'Vídeo: ' + (ref.title || ref.url) + (ref.theme ? ' (tema: ' + ref.theme + ')' : '')); } catch (e) {}
  return { ref: ref, dup: false };
}
function refsByTheme(theme) {
  const list = load(REF_KEY, []);
  if (!theme) return list;
  const t = norm(theme);
  return list.filter(r => norm(r.theme).includes(t) || norm(r.title).includes(t) || norm(r.notes).includes(t));
}
function refCardHtml(r) {
  return '<div style="margin-top:8px">' +
    (r.thumbnail ? '<img src="' + esc(r.thumbnail) + '" alt="" style="width:100%;border-radius:14px;display:block">' : '') +
    '<div style="margin-top:6px;font-weight:700">' + esc(r.title || r.url) + '</div>' +
    (r.author ? '<div class="small">por ' + esc(r.author) + '</div>' : '') +
    (r.theme ? '<div class="small">Tema: ' + esc(r.theme) + '</div>' : '') +
    '<a href="' + esc(r.url) + '" target="_blank" rel="noopener" style="color:var(--lime);font-weight:700">Abrir vídeo</a></div>';
}
function youtubeSearchUrl(theme) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(theme); }

/* ---------- coleções na aba Vídeo (sem painel de análise) ---------- */
function renderCollections() {
  const host = $('videoIdeas'); if (!host || $('refCollections')) return;
  const card = document.createElement('div');
  card.className = 'card'; card.id = 'refCollections';
  host.parentNode.insertBefore(card, host.nextSibling);
  paintCollections();
}
function paintCollections() {
  const card = $('refCollections'); if (!card) return;
  const list = load(REF_KEY, []);
  const themes = {};
  list.forEach(r => { const k = r.theme || 'Sem tema'; (themes[k] = themes[k] || []).push(r); });
  let html = '<h3 style="margin-top:0">📚 Referências para aprender</h3>' +
    '<p class="small">Cola um link de vídeo na Conversa (“aprende com este vídeo: … tema: …”) e ele entra nesta fila. O estudo profundo (legendas, frames, transcrição) corre depois no worker — aqui fica a coleção organizada por tema.</p>';
  if (!list.length) html += '<p class="small">Ainda sem referências. Experimenta: “procura referências de stickman viral”.</p>';
  Object.keys(themes).sort().forEach(k => {
    html += '<div style="margin-top:10px;font-weight:800;color:var(--lime)">' + esc(k) + ' (' + themes[k].length + ')</div>' +
      themes[k].map(r => '<div class="small" style="margin:4px 0">• <a href="' + esc(r.url) + '" target="_blank" rel="noopener" style="color:inherit">' + esc(r.title || r.url) + '</a>' + (r.author ? ' — ' + esc(r.author) : '') + '</div>').join('');
  });
  html += '<button class="btn secondary" id="exportRefs" style="margin-top:12px">Exportar referências + treino (JSON)</button>';
  card.innerHTML = html;
  const b = $('exportRefs'); if (b) b.onclick = exportDataset;
}
function exportDataset() {
  const data = {
    exportedAt: new Date().toISOString(),
    references: load(REF_KEY, []),
    items: load('space-memory-items', []),
    chat: load('sm_chat_v2', []),
    feedback: load('sm_feedback_v3', []),
    learnedFromWeb: load('sm_learned_web', []),
    videoIdeas: load('sm_video_ideas', [])
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'space-memory-referencias-treino.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- send com intenções de referência ---------- */
const prevSend = window.send;
window.send = async function (q) {
  q = String(q || ($('text') ? $('text').value : '') || '').trim();
  if (!q) return;
  const intent = detectRefIntent(q);
  if (!intent) return prevSend(q);
  if ($('text')) $('text').value = '';
  window.addMsg(q, 'user');
  if (intent.type === 'addRef') {
    const wait = window.addMsg('A guardar essa referência… 📚 Vou buscar os dados públicos do vídeo.');
    const meta = await fetchMeta(intent.url);
    const { ref, dup } = addReference({
      url: intent.url, title: meta.title, author: meta.author, thumbnail: meta.thumbnail,
      theme: intent.theme || '', notes: '', status: 'na fila para estudar',
      added: new Date().toISOString()
    });
    wait.firstChild.textContent = dup
      ? 'Essa referência já estava na fila 📚'
      : 'Referência guardada 📚 Entrou na fila de aprendizagem' + (ref.theme ? ' do tema “' + ref.theme + '”' : '') +
        '. Aqui guardo título, autor e miniatura; o estudo do conteúdo (legendas, contexto, ritmo) corre no worker de aprendizagem.';
    const box = document.createElement('div'); box.innerHTML = refCardHtml(ref); wait.appendChild(box);
    paintCollections();
  } else if (intent.type === 'findRefs') {
    const saved = refsByTheme(intent.theme);
    const msg = window.addMsg('Referências de “' + intent.theme + '” 🔎' +
      (saved.length ? ' Já tens ' + saved.length + ' guardada(s) neste tema:' : ' Ainda não tens nenhuma guardada neste tema.'));
    saved.slice(-5).forEach(r => { const b = document.createElement('div'); b.innerHTML = refCardHtml(r); msg.appendChild(b); });
    const box = document.createElement('div');
    box.style.marginTop = '8px';
    box.innerHTML = '<span class="small">Para descobrir mais: abre a pesquisa, escolhe os vídeos certos e cola-me os links — eu guardo e organizo por tema.</span><br>' +
      '<a href="' + youtubeSearchUrl(intent.theme) + '" target="_blank" rel="noopener" style="color:var(--lime);font-weight:700">Pesquisar no YouTube: ' + esc(intent.theme) + '</a>';
    msg.appendChild(box);
  } else if (intent.type === 'listRefs') {
    const saved = refsByTheme(intent.theme);
    if (!saved.length) {
      window.addMsg('Ainda não tens referências' + (intent.theme ? ' de “' + intent.theme + '”' : '') + '. Cola um link de vídeo ou diz “procura referências de <tema>”.');
    } else {
      const msg = window.addMsg('Tens ' + saved.length + ' referência(s)' + (intent.theme ? ' de “' + intent.theme + '”' : '') + ' na fila de aprendizagem 📚');
      saved.slice(-8).forEach(r => { const b = document.createElement('div'); b.innerHTML = refCardHtml(r); msg.appendChild(b); });
    }
  } else if (intent.type === 'exportRefs') {
    exportDataset();
    window.addMsg('Dataset exportado 📦 referências + memórias + feedback, pronto para destilação/treino.');
  }
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
};

/* exportação de treino passa a incluir referências */
const exportBtn = $('exportTraining');
if (exportBtn) exportBtn.onclick = exportDataset;

renderCollections();
window.__smDetectRefIntent = detectRefIntent;
window.__smRefsByTheme = refsByTheme;
window.__smYoutubeId = youtubeId;
})();
