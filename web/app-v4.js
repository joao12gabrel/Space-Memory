/* Space Memory v4: chat que faz coisas — imagem real (Pollinations, grátis sem chave),
   pesquisa na internet (Wikipedia PT + DuckDuckGo) com fontes, aprendizagem automática
   em segundo plano (sem painel). Sem APIs pagas, sem chaves no código. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const LEARN_KEY = 'sm_learned_web';
function load(key, fb) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

/* ---------- intenções em linguagem natural ---------- */
function detectIntent(raw) {
  const t = norm(raw).trim();
  let m;
  if ((m = raw.match(/^imagem\s*:\s*(.+)/i))) return { type: 'image', prompt: m[1].trim() };
  if (/\b(cria|criar|gera|gerar|faz|fazer|desenha|desenhar|mostra|mostrar|quero|consegues|podes|da para|dá para)\b[^.?!]*\b(imagem|foto|desenho|ilustracao|ilustração)\b/.test(t) || /^(imagem|foto|desenho)\b/.test(t)) {
    let p = raw.replace(/^.*?\b(?:imagem|foto|desenho|ilustra[çc][ãa]o)\b\s*(?:de|do|da|com|:)?\s*/i, '').replace(/[?.!]+$/, '').trim();
    if (!p || /^(consegues|podes|criar|gera)/i.test(p)) p = 'mascote robô branco com boné verde e lenço laranja no espaço, cartoon fofo';
    return { type: 'image', prompt: p };
  }
  if ((m = raw.match(/^(?:pesquisa|procura|busca|google|investiga)(?:\s+(?:na internet|sobre|por))?\s*:?\s*(.+)/i))) return { type: 'search', query: m[1].replace(/[?.!]+$/, '').trim() };
  if ((m = raw.match(/^(?:o que é|o que e|quem é|quem e|quem foi|o que significa|explica(?:-me)?|fala-me (?:de|sobre)|conta-me (?:de|sobre))\s+(.+)/i))) return { type: 'search', query: m[1].replace(/[?.!]+$/, '').trim() };
  if (/\b(video|vídeo|reel|short)\b/.test(t) && /\b(cria|gera|faz|quero|ideia|consegues|podes)\b/.test(t)) {
    return { type: 'video', prompt: raw.replace(/[?.!]+$/, '').trim() };
  }
  if ((m = raw.match(/^(?:lembra(?:-te)?(?:\s+que)?|guarda(?:\s+que)?|memoriza(?:\s+que)?)\s*:?\s*(.+)/i)) && !/^lembra que/i.test(raw)) return { type: 'remember', text: m[1].trim() };
  if ((m = raw.match(/^(?:cria(?:r)?\s+(?:uma\s+)?tarefa|nova tarefa|tarefa)\s*:?\s*(.+)/i)) && !/^tarefa:/i.test(raw)) return { type: 'task', text: m[1].trim() };
  return null;
}

/* ---------- imagem real, grátis, sem chave ---------- */
function imageUrl(prompt, seed) {
  return 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
    '?width=768&height=768&seed=' + (seed || Math.floor(Math.random() * 99999)) + '&nologo=true&model=turbo';
}
function addImageMsg(prompt, waitEl) {
  const url = imageUrl(prompt);
  const img = new Image();
  img.alt = 'Imagem gerada: ' + prompt;
  img.style.cssText = 'width:100%;border-radius:16px;display:block;margin-top:8px';
  img.onload = () => {
    waitEl.firstChild.textContent = 'Aqui está 🖼️ “' + prompt + '”';
    waitEl.appendChild(img);
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Abrir / descarregar imagem';
    a.style.cssText = 'color:var(--lime);font-weight:700;display:inline-block;margin-top:8px';
    waitEl.appendChild(a);
    try { localStorage.setItem('sm_images_generated', String((parseInt(localStorage.getItem('sm_images_generated') || '0', 10) || 0) + 1)); } catch (e) {}
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };
  img.onerror = () => {
    // Fallback honesto: cena local da mascote, sem fingir geração IA.
    waitEl.firstChild.textContent = 'O serviço gratuito de imagem está ocupado ou offline agora, por isso não consegui gerar essa imagem. Deixo-te a cena local da mascote — tenta outra vez daqui a pouco.';
    try {
      const scene = $('scene'); if (scene) scene.value = prompt;
      if (typeof renderImages === 'function') renderImages(false);
      const cv = $('canvas');
      if (cv) { const im = document.createElement('img'); im.alt = 'Cena local da mascote'; im.style.cssText = img.style.cssText; im.src = cv.toDataURL('image/png'); waitEl.appendChild(im); }
    } catch (e) {}
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };
  img.src = url;
}

/* ---------- pesquisa na internet com fontes ---------- */
async function searchWeb(query) {
  const sources = [];
  let answer = '';
  // Wikipedia PT (CORS com origin=*)
  try {
    const s = await fetch('https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=' + encodeURIComponent(query) + '&srlimit=3&format=json&origin=*');
    const sj = await s.json();
    const hits = (sj.query && sj.query.search) || [];
    if (hits.length) {
      const title = hits[0].title;
      const e = await fetch('https://pt.wikipedia.org/w/api.php?action=query&prop=extracts&exintro&explaintext&exsentences=4&titles=' + encodeURIComponent(title) + '&format=json&origin=*');
      const ej = await e.json();
      const pages = ej.query && ej.query.pages ? Object.values(ej.query.pages) : [];
      if (pages[0] && pages[0].extract) answer = pages[0].extract.trim();
      hits.forEach(h => sources.push({ title: 'Wikipedia: ' + h.title, url: 'https://pt.wikipedia.org/wiki/' + encodeURIComponent(h.title.replace(/ /g, '_')) }));
    }
  } catch (e) {}
  // DuckDuckGo Instant Answer (CORS *)
  try {
    const d = await fetch('https://api.duckduckgo.com/?q=' + encodeURIComponent(query) + '&format=json&no_html=1&skip_disambig=1');
    const dj = await d.json();
    if (!answer && dj.AbstractText) answer = dj.AbstractText;
    if (dj.AbstractURL) sources.push({ title: dj.AbstractSource || 'DuckDuckGo', url: dj.AbstractURL });
    (dj.RelatedTopics || []).slice(0, 3).forEach(r => { if (r.FirstURL && r.Text) sources.push({ title: r.Text.slice(0, 70), url: r.FirstURL }); });
  } catch (e) {}
  return { answer: answer, sources: sources.slice(0, 5) };
}
function learnFromSearch(query, answer, sources) {
  if (!answer) return;
  const list = load(LEARN_KEY, []);
  list.push({ query: query, fact: answer.slice(0, 500), sources: sources.map(s => s.url), at: new Date().toISOString() });
  save(LEARN_KEY, list.slice(-200));
  try { store.add('referencia', query + ': ' + answer.slice(0, 160)); } catch (e) {}
}

/* ---------- send com intenções ---------- */
const prevSend = window.send;
window.send = async function (q) {
  q = String(q || ($('text') ? $('text').value : '') || '').trim();
  if (!q) return;
  const intent = detectIntent(q);
  if (!intent) return prevSend(q);
  if ($('text')) $('text').value = '';
  window.addMsg(q, 'user');
  if (intent.type === 'image') {
    const wait = window.addMsg('A gerar a imagem… 🎨 (serviço gratuito, pode demorar uns segundos)');
    addImageMsg(intent.prompt, wait);
    return;
  }
  if (intent.type === 'search') {
    const wait = window.addMsg('A pesquisar na internet… 🔎');
    try {
      const r = await searchWeb(intent.query);
      if (r.answer) {
        wait.firstChild.textContent = r.answer;
        learnFromSearch(intent.query, r.answer, r.sources);
      } else {
        wait.firstChild.textContent = 'Pesquisei, mas não encontrei uma resposta direta para “' + intent.query + '”. Deixo-te as fontes para explorares — ou reformula a pergunta.';
      }
      if (r.sources.length) {
        const box = document.createElement('div');
        box.style.marginTop = '8px';
        box.innerHTML = '<span class="small">Fontes:</span><br>' + r.sources.map(s =>
          '<a href="' + s.url + '" target="_blank" rel="noopener" style="color:var(--lime);font-weight:650">' + s.title.replace(/</g, '&lt;') + '</a>').join('<br>');
        wait.appendChild(box);
      }
    } catch (e) {
      wait.firstChild.textContent = 'Não consegui ligar à internet agora. Verifica a ligação e tenta outra vez.';
    }
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    return;
  }
  if (intent.type === 'video') {
    const ideas = load('sm_video_ideas', []);
    ideas.push({ prompt: intent.prompt, format: '9:16', duration: '10s', at: new Date().toISOString() });
    save('sm_video_ideas', ideas);
    window.addMsg('Ideia de vídeo guardada na aba Vídeo 🎬 A geração de vídeo ainda está em breve — quando chegar, as tuas ideias estão prontas. Queres também uma imagem desta cena já agora? Diz “imagem: …”.');
    return;
  }
  if (intent.type === 'remember') { try { store.add('lembra', intent.text); } catch (e) {} window.addMsg('Guardado na memória 🧠 “' + intent.text + '”'); return; }
  if (intent.type === 'task') { try { store.add('tarefa', intent.text); } catch (e) {} window.addMsg('Tarefa criada ✅ “' + intent.text + '”'); return; }
  return prevSend(q);
};

/* exportar dados de treino (destilação) — vive nos detalhes de Imagens, sem painel */
const exportBtn = $('exportTraining');
if (exportBtn) exportBtn.onclick = () => {
  const data = {
    exportedAt: new Date().toISOString(),
    items: load('space-memory-items', []),
    chat: load('sm_chat_v2', []),
    feedback: load('sm_feedback_v3', []),
    learnedFromWeb: load(LEARN_KEY, []),
    imagesGenerated: parseInt(localStorage.getItem('sm_images_generated') || '0', 10) || 0,
    videoIdeas: load('sm_video_ideas', [])
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'space-memory-treino.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
window.__smDetectIntent = detectIntent;
window.__smImageUrl = imageUrl;
window.__smSearchWeb = searchWeb;
})();
