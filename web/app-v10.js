/* Space Memory v10: inteligência dentro da inteligência.
   Crítico visual (pontos bons/maus/nota) + Melhorar sem mudar contexto
   + editor por camadas a partir da galeria + prompt refinado pelo modelo.
   Visão real só com chave do utilizador (Groq/OpenRouter/NVIDIA);
   sem chave, a crítica é só ao prompt e diz isso claramente. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cfg = () => load('sm_providers', {});
const lib = () => load('sm_library', []);

/* ---------- chamadas a modelos (chaves só do utilizador) ---------- */
async function oai(url, key, model, messages) {
  const h = { 'Content-Type': 'application/json' };
  if (key) h.Authorization = 'Bearer ' + key;
  const r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ model, messages }) });
  if (!r.ok) throw new Error(r.status);
  const j = await r.json();
  const t = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
  if (!t || !String(t).trim()) throw new Error('vazio');
  return String(t).trim();
}
async function textModel(messages) {
  const c = cfg(), tries = [
    () => c.groqKey && oai('https://api.groq.com/openai/v1/chat/completions', c.groqKey, 'llama-3.3-70b-versatile', messages),
    () => c.nvidiaKey && oai('https://integrate.api.nvidia.com/v1/chat/completions', c.nvidiaKey, 'meta/llama-3.3-70b-instruct', messages),
    () => c.openrouterKey && oai('https://openrouter.ai/api/v1/chat/completions', c.openrouterKey, 'meta-llama/llama-3.3-70b-instruct:free', messages),
    () => oai('https://api.llm7.io/v1/chat/completions', '', 'gpt-oss:20b', messages)
  ];
  for (const t of tries) { try { const r = await t(); if (r) return r; } catch (e) {} }
  return null;
}
/* Visão: devolve {text, model} ou null se não houver chave com visão */
async function visionModel(imageUrl, prompt) {
  const c = cfg();
  const msgs = [{ role: 'user', content: [
    { type: 'text', text: prompt },
    { type: 'image_url', image_url: { url: imageUrl } }
  ] }];
  const tries = [
    ['Groq visão (Llama 4 Scout)', () => c.groqKey && oai('https://api.groq.com/openai/v1/chat/completions', c.groqKey, 'meta-llama/llama-4-scout-17b-16e-instruct', msgs)],
    ['OpenRouter visão (Qwen VL free)', () => c.openrouterKey && oai('https://openrouter.ai/api/v1/chat/completions', c.openrouterKey, 'qwen/qwen2.5-vl-72b-instruct:free', msgs)],
    ['NVIDIA visão (Llama 3.2 Vision)', () => c.nvidiaKey && oai('https://integrate.api.nvidia.com/v1/chat/completions', c.nvidiaKey, 'meta/llama-3.2-90b-vision-instruct', msgs)]
  ];
  for (const [label, t] of tries) {
    try { const r = await t(); if (r) return { text: r, model: label }; } catch (e) {}
  }
  return null;
}
const hasVisionKey = () => { const c = cfg(); return !!(c.groqKey || c.openrouterKey || c.nvidiaKey); };

/* ---------- prompt refinado (pt -> en detalhado) ---------- */
async function refinePrompt(prompt, styleHint) {
  const out = await textModel([
    { role: 'system', content: 'You refine image-generation prompts. Reply ONLY with one detailed English prompt (subject, setting, lighting, composition, style, quality tags like "highly detailed, sharp focus"). Keep the exact same subject and context. No explanations.' },
    { role: 'user', content: prompt + (styleHint ? ' | style: ' + styleHint : '') }
  ]);
  return out && out.length > 10 ? out.replace(/^"|"$/g, '') : null;
}
const imgUrl = (prompt, seed) => 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
  '?width=1024&height=1024&seed=' + seed + '&nologo=true&model=turbo';
const loadImg = url => new Promise(res => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = url; });

/* ---------- crítico de qualidade ---------- */
async function critique(item) {
  const ask = 'És o crítico de qualidade de imagem do Space Memory. O pedido original foi: "' + item.prompt + '". ' +
    'Analisa a imagem e responde em português europeu, curto, neste formato exato:\n' +
    'NOTA: X/10\n✅ Pontos bons: ...\n❌ Pontos maus: ...\n🔧 Melhorar: (instruções concretas sem mudar o tema/contexto)';
  const vis = await visionModel(item.url, ask);
  if (vis) return { text: vis.text, real: true, model: vis.model };
  const txt = await textModel([{ role: 'user', content: ask + '\n(Não consegues ver a imagem; critica apenas o prompt e diz isso na primeira linha.)' }]);
  return { text: (hasVisionKey()
      ? '⚠️ O modelo de visão não respondeu agora; crítica só ao prompt.\n'
      : '⚠️ Sem chave com visão (Groq/OpenRouter/NVIDIA nas Definições), esta crítica é só ao prompt, não vi a imagem.\n') +
      (txt || 'Não consegui criticar agora — serviço ocupado.'), real: false, model: 'texto' };
}
async function improve(item, critiqueText, statusEl) {
  statusEl.textContent = 'A melhorar sem mudar o contexto… 🎨';
  const refined = await textModel([
    { role: 'system', content: 'Reply ONLY with one improved English image prompt. Same subject, same context, fix the listed flaws, add lighting/composition/quality detail.' },
    { role: 'user', content: 'Original request: ' + item.prompt + '\nCritique:\n' + (critiqueText || 'improve overall quality, detail and composition') }
  ]) || (item.prompt + ', highly detailed, sharp focus, beautiful lighting');
  const url = imgUrl(refined, Math.floor(Math.random() * 99999));
  if (!(await loadImg(url))) { statusEl.textContent = 'Serviço de imagem ocupado — tenta outra vez.'; return null; }
  const items = lib();
  const nu = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), url, prompt: item.prompt,
    refinedPrompt: refined, date: new Date().toISOString(), source: 'melhorada ✨', versionOf: item.id };
  items.unshift(nu); save('sm_library', items.slice(0, 200));
  if (window.__smRenderLibrary) window.__smRenderLibrary();
  statusEl.innerHTML = 'Versão melhorada guardada na biblioteca ✨<details><summary class="small">Prompt refinado</summary><p class="small">' + esc(refined) + '</p></details>';
  return nu;
}

/* ---------- botões no modal da galeria ---------- */
function modalItem() {
  const src = $('modalImg') && $('modalImg').src;
  return lib().find(i => i.url === src) || (src ? { url: src, prompt: $('modalCap').textContent } : null);
}
const modal = $('imgModal');
if (modal) {
  const box = document.createElement('div');
  box.innerHTML = '<div class="row"><button class="btn" id="mCritique">🧠 Analisar qualidade</button>' +
    '<button class="btn secondary" id="mImprove">✨ Melhorar</button>' +
    '<button class="btn secondary" id="mLayers">🎚️ Editar por camadas</button></div>' +
    '<div id="mCritiqueOut" style="white-space:pre-wrap;line-height:1.55;margin-top:12px"></div>';
  modal.appendChild(box);
  let lastCritique = '';
  $('mCritique').onclick = async () => {
    const item = modalItem(); if (!item) return;
    $('mCritiqueOut').textContent = 'O crítico está a olhar para a imagem… 🧠';
    const r = await critique(item);
    lastCritique = r.text;
    $('mCritiqueOut').textContent = r.text + '\n\n— ' + (r.real ? 'visão real: ' + r.model : 'sem visão real');
    const items = lib(); const it = items.find(i => i.id === item.id);
    if (it) { it.critique = r.text; save('sm_library', items); }
  };
  $('mImprove').onclick = async () => {
    const item = modalItem(); if (!item) return;
    const nu = await improve(item, lastCritique, $('mCritiqueOut'));
    if (nu) { $('modalImg').src = nu.url; $('modalDownload').href = nu.url; }
  };
  $('mLayers').onclick = () => { const item = modalItem(); if (item) openEditor(item); };
}

/* ---------- estúdio: criar já com prompt refinado + crítico ---------- */
const createBtn = $('libCreate');
if (createBtn) {
  const panel = document.createElement('div');
  panel.id = 'criticPanel';
  panel.style.cssText = 'white-space:pre-wrap;line-height:1.55;margin-top:10px';
  const grid = $('libGrid');
  if (grid && grid.parentNode) grid.parentNode.insertBefore(panel, grid);
  createBtn.onclick = async () => {
    const prompt = ($('libPrompt').value || '').trim();
    if (!prompt) { $('libPrompt').focus(); return; }
    createBtn.disabled = true; createBtn.textContent = 'A refinar prompt… 🧠';
    const refined = await refinePrompt(prompt) || (prompt + ', highly detailed, sharp focus');
    createBtn.textContent = 'A criar… 🎨';
    const url = imgUrl(refined, Math.floor(Math.random() * 99999));
    const ok = await loadImg(url);
    createBtn.disabled = false; createBtn.textContent = 'Criar';
    if (!ok) { panel.textContent = 'Serviço de imagem ocupado — tenta outra vez.'; return; }
    $('libPrompt').value = '';
    const item = window.__smAddToLibrary ? window.__smAddToLibrary(url, prompt, 'estúdio') : null;
    if (item) {
      const items = lib(); const it = items.find(i => i.id === item.id);
      if (it) { it.refinedPrompt = refined; save('sm_library', items); }
    }
    panel.innerHTML = 'Imagem criada e guardada na biblioteca ✅<details><summary class="small">Prompt refinado usado</summary><p class="small">' + esc(refined) + '</p></details>' +
      '<div class="row" style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="pCritique">🧠 Analisar qualidade</button>' +
      '<button class="btn secondary" id="pImprove">✨ Melhorar</button></div><div id="pOut" style="margin-top:8px"></div>';
    const cur = item || { url, prompt };
    let last = '';
    $('pCritique').onclick = async () => { $('pOut').textContent = 'O crítico está a olhar… 🧠'; const r = await critique(cur); last = r.text; $('pOut').textContent = r.text; };
    $('pImprove').onclick = async () => { await improve(cur, last, $('pOut')); };
  };
}

/* ---------- chat: botão de crítico nas imagens geradas ---------- */
const msgs = $('messages');
if (msgs && window.MutationObserver) {
  new MutationObserver(muts => muts.forEach(m => m.addedNodes.forEach(n => {
    if (!n.querySelectorAll) return;
    n.querySelectorAll('img').forEach(img => {
      if (img.dataset.critic || !/^https?:/.test(img.src)) return;
      img.dataset.critic = '1';
      const b = document.createElement('button');
      b.className = 'btn secondary'; b.textContent = '🧠 Analisar qualidade';
      b.style.cssText = 'margin-top:8px;width:auto';
      const out = document.createElement('div');
      out.style.cssText = 'white-space:pre-wrap;line-height:1.55;margin-top:8px';
      b.onclick = async () => {
        out.textContent = 'O crítico está a olhar para a imagem… 🧠';
        const item = { url: img.src, prompt: (img.alt || '').replace(/^Imagem gerada:\s*/i, '') || 'imagem do chat' };
        const r = await critique(item);
        out.textContent = r.text;
        const imp = document.createElement('button');
        imp.className = 'btn'; imp.textContent = '✨ Melhorar esta imagem'; imp.style.cssText = 'margin-top:8px;width:auto';
        imp.onclick = async () => {
          const nu = await improve(item, r.text, out);
          if (nu) { const ni = document.createElement('img'); ni.src = nu.url; ni.alt = img.alt;
            ni.style.cssText = img.style.cssText; out.appendChild(ni); }
        };
        out.appendChild(document.createElement('br')); out.appendChild(imp);
      };
      img.after(out); img.after(b);
    });
  }))).observe(msgs, { childList: true, subtree: true });
}

/* ---------- editor por camadas ---------- */
let ed = null;
function openEditor(item) {
  if (!ed) {
    ed = document.createElement('div');
    ed.id = 'layerEditor';
    ed.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.96);z-index:30;overflow:auto;padding:16px;display:none';
    ed.innerHTML = '<button class="btn secondary" id="edClose" style="width:auto;margin-bottom:10px">✕ Fechar editor</button>' +
      '<h3 style="margin:4px 0">🎚️ Editar por camadas</h3><p class="small">Base = a tua imagem. Ajusta, junta texto/sticker/desenho/moldura e guarda como nova versão — mesmo contexto.</p>' +
      '<canvas id="edCanvas" width="768" height="768" style="width:100%;border-radius:16px;touch-action:none;background:#111"></canvas>' +
      ['Brilho|brightness|50|150|100', 'Contraste|contrast|50|150|100', 'Saturação|saturate|0|200|100', 'Desfoque|blur|0|8|0']
        .map(s => { const [l, k, mn, mx, v] = s.split('|');
          return '<label class="small">' + l + ' <input type="range" id="ed_' + k + '" min="' + mn + '" max="' + mx + '" value="' + v + '" style="width:100%"></label>'; }).join('') +
      '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
      '<input id="edText" placeholder="Texto da camada…" style="flex:2;min-width:140px;padding:12px;border-radius:12px">' +
      '<button class="btn secondary" id="edAddText" style="flex:1">＋ Texto</button></div>' +
      '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
      ['⭐', '❤️', '🔥', '✨', '🎬'].map(e => '<button class="btn secondary edSticker" data-e="' + e + '" style="flex:1;font-size:20px">' + e + '</button>').join('') + '</div>' +
      '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
      '<button class="btn secondary" id="edDraw" style="flex:1">✏️ Desenhar: OFF</button>' +
      '<button class="btn secondary" id="edFrame" style="flex:1">🖼️ Moldura lima</button>' +
      '<button class="btn secondary" id="edUndo" style="flex:1">↩️ Desfazer camada</button></div>' +
      '<button class="btn" id="edSave" style="margin-top:12px">💾 Guardar como nova versão</button>' +
      '<p class="small" id="edMsg"></p>';
    document.body.appendChild(ed);
    $('edClose').onclick = () => { ed.style.display = 'none'; };
  }
  ed.style.display = 'block';
  const cv = $('edCanvas'), ctx = cv.getContext('2d');
  const layers = []; let drawing = false, drawMode = false;
  const base = new Image(); base.crossOrigin = 'anonymous';
  const adj = () => 'brightness(' + $('ed_brightness').value + '%) contrast(' + $('ed_contrast').value +
    '%) saturate(' + $('ed_saturate').value + '%) blur(' + $('ed_blur').value + 'px)';
  function render() {
    ctx.filter = adj();
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 768, 768);
    if (base.complete && base.naturalWidth) {
      const s = Math.max(768 / base.naturalWidth, 768 / base.naturalHeight);
      const w = base.naturalWidth * s, h = base.naturalHeight * s;
      ctx.drawImage(base, (768 - w) / 2, (768 - h) / 2, w, h);
    }
    ctx.filter = 'none';
    layers.forEach(l => {
      if (l.type === 'text') { ctx.font = 'bold 54px system-ui'; ctx.textAlign = 'center';
        ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(l.text, l.x, l.y);
        ctx.fillStyle = '#a6f750'; ctx.fillText(l.text, l.x, l.y); }
      if (l.type === 'sticker') { ctx.font = '90px system-ui'; ctx.textAlign = 'center'; ctx.fillText(l.text, l.x, l.y); }
      if (l.type === 'frame') { ctx.lineWidth = 26; ctx.strokeStyle = '#a6f750'; ctx.strokeRect(13, 13, 742, 742); }
      if (l.type === 'stroke') { ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = '#a6f750';
        ctx.beginPath(); l.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
    });
  }
  base.onload = render;
  base.onerror = () => { $('edMsg').textContent = 'Não consegui carregar a imagem base (serviço). Tenta outra imagem.'; };
  base.src = item.url;
  ['brightness', 'contrast', 'saturate', 'blur'].forEach(k => { $('ed_' + k).oninput = render; });
  $('edAddText').onclick = () => { const t = $('edText').value.trim(); if (!t) return;
    layers.push({ type: 'text', text: t, x: 384, y: 700 }); $('edText').value = ''; render(); };
  ed.querySelectorAll('.edSticker').forEach(b => b.onclick = () => {
    layers.push({ type: 'sticker', text: b.dataset.e, x: 120 + Math.random() * 520, y: 160 + Math.random() * 300 }); render(); });
  $('edFrame').onclick = () => { layers.push({ type: 'frame' }); render(); };
  $('edUndo').onclick = () => { layers.pop(); render(); };
  $('edDraw').onclick = () => { drawMode = !drawMode; $('edDraw').textContent = '✏️ Desenhar: ' + (drawMode ? 'ON' : 'OFF'); };
  const pos = e => { const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * 768 / r.width, (e.clientY - r.top) * 768 / r.height]; };
  cv.onpointerdown = e => { if (!drawMode) return; drawing = true;
    layers.push({ type: 'stroke', pts: [pos(e)] }); };
  cv.onpointermove = e => { if (!drawing) return;
    layers[layers.length - 1].pts.push(pos(e)); render(); };
  cv.onpointerup = cv.onpointerleave = () => { drawing = false; };
  $('edSave').onclick = () => {
    try {
      const small = document.createElement('canvas'); small.width = small.height = 640;
      small.getContext('2d').drawImage(cv, 0, 0, 640, 640);
      const data = small.toDataURL('image/jpeg', 0.85);
      const items = lib();
      items.unshift({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), url: data,
        prompt: item.prompt, date: new Date().toISOString(), source: 'editada 🎚️', versionOf: item.id || null });
      save('sm_library', items.slice(0, 200));
      if (window.__smRenderLibrary) window.__smRenderLibrary();
      $('edMsg').textContent = 'Guardada na biblioteca como nova versão ✅ (mesmo contexto)';
    } catch (e) {
      $('edMsg').textContent = 'O browser bloqueou a exportação desta imagem (CORS). Descarrega-a primeiro e edita a cópia.';
    }
  };
  render();
}
const st = $('status');
if (st) st.textContent = st.textContent.replace(/v\d+/, 'v10');
})();
