/* Space Memory v7: router de modelos (Definições), aprendizagem automática
   invisível, Estúdio de Reels (folha de estilo HyperFrames), fila Wan/Kaggle
   e Unlimited-SVG (Baidu, MIT). Sem painel de análise. Chaves só locais. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function download(name, obj) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- Definições de modelos ---------- */
const cfg = load('sm_providers', {});
const chatSec = $('chat');
if (chatSec) {
  const card = document.createElement('div'); card.className = 'card'; card.id = 'settingsCard';
  card.innerHTML = '<h3>⚙️ Modelos de IA <span class="small">v7</span></h3>' +
    '<p class="small">Escolhe quem responde. Grátis sem chave por omissão; Ollama corre no teu PC (Llama local); Groq/NVIDIA/OpenRouter usam a tua chave gratuita, guardada só neste aparelho.</p>' +
    '<label>Provedor principal</label><select id="provSel">' +
    [['', 'Automático grátis (LLM7 → Puter)'], ['ollama', 'Ollama local (Llama no meu PC)'], ['groq', 'Groq (Llama 3.3 70B)'], ['nvidia', 'NVIDIA NIM (Llama 3.3 70B)'], ['openrouter', 'OpenRouter free (Llama 3.3)'], ['llm7', 'LLM7 (gpt-oss:20b)'], ['puter', 'Puter (gpt-4o-mini)'], ['nossaapi', 'Nossa API (Space Memory)']]
      .map(([v, l]) => '<option value="' + v + '"' + (cfg.provider === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
    '<label>Chave Groq (grátis em console.groq.com)</label><input type="password" id="keyGroq" placeholder="gsk_…" value="' + esc(cfg.groqKey || '') + '">' +
    '<label>Chave NVIDIA NIM (grátis em build.nvidia.com)</label><input type="password" id="keyNvidia" placeholder="nvapi-…" value="' + esc(cfg.nvidiaKey || '') + '">' +
    '<label>Chave OpenRouter (modelos :free)</label><input type="password" id="keyOR" placeholder="sk-or-…" value="' + esc(cfg.openrouterKey || '') + '">' +
    '<label>URL da nossa API (Space Memory API no Render, opcional)</label><input id="apiUrl" placeholder="https://space-memory-api.onrender.com" value="' + esc(cfg.apiUrl || '') + '">' +
    '<p class="small">Chave NVIDIA grátis: 1) build.nvidia.com → Sign up; 2) escolhe um modelo (ex.: Llama 3.3 70B) → Get API Key; 3) cola a chave nvapi-… aqui em cima. Fica só neste aparelho. Nunca envies a chave por chat a ninguém.</p>' +
    '<label>Modelo Ollama</label><input id="ollamaModel" placeholder="llama3.2" value="' + esc(cfg.ollamaModel || '') + '">' +
    '<div class="actions"><button class="btn" id="saveProv">Guardar modelos</button><button class="btn secondary" id="testOllama">Detetar Ollama</button></div>' +
    '<p class="small" id="provStatus"></p>' +
    '<button class="btn secondary" id="exportAll">Exportar destilação completa (JSON)</button>';
  chatSec.appendChild(card);
  $('saveProv').onclick = () => {
    save('sm_providers', { provider: $('provSel').value, groqKey: $('keyGroq').value.trim(), nvidiaKey: $('keyNvidia').value.trim(), openrouterKey: $('keyOR').value.trim(), apiUrl: $('apiUrl').value.trim(), ollamaModel: $('ollamaModel').value.trim() });
    $('provStatus').textContent = 'Guardado neste aparelho ✅ A próxima resposta já usa este provedor (com reserva automática se falhar).';
  };
  $('testOllama').onclick = async () => {
    $('provStatus').textContent = 'A procurar Ollama em localhost:11434…';
    try {
      const r = await fetch('http://localhost:11434/api/tags');
      const j = await r.json();
      const names = (j.models || []).map(m => m.name);
      $('provStatus').textContent = names.length ? 'Ollama encontrado ✅ Modelos: ' + names.join(', ') : 'Ollama respondeu mas sem modelos. Corre: ollama pull llama3.2';
      if (names.length && !$('ollamaModel').value) $('ollamaModel').value = names[0];
    } catch (e) { $('provStatus').textContent = 'Ollama não detetado neste aparelho (normal no telemóvel). Instala em ollama.com no PC e permite origem web: OLLAMA_ORIGINS=*'; }
  };
  $('exportAll').onclick = () => download('space-memory-destilacao.json', {
    exportedAt: new Date().toISOString(), memories: load('space-memory-items', []),
    chat: load('sm_chat_v6', []), learnings: load('sm_learnings', []),
    references: load('sm_references', []), feedback: load('space-memory-feedback', {}),
    videoIdeas: load('sm_video_ideas', []), styleSheet: load('sm_style_sheet', {})
  });
}

/* ---------- Aprendizagem automática invisível ---------- */
let learnTimer = null, learning = false;
async function autoLearn(reason) {
  if (learning || !window.__smLlm) return;
  const last = +(localStorage.getItem('sm_last_learn') || 0);
  if (Date.now() - last < 60000) return;
  const hist = load('sm_chat_v6', []).slice(-12);
  if (hist.length < 4) return;
  learning = true;
  try {
    const out = await window.__smLlm([
      { role: 'system', content: 'Extrai no máximo 3 aprendizagens curtas e úteis sobre o João (gostos, projetos, estilo, factos) desta conversa e feedback. Uma por linha, sem numeração, em português europeu. Se não houver nada novo, responde só: NADA' },
      { role: 'user', content: 'Motivo: ' + reason + '\nConversa:\n' + hist.map(m => m.role + ': ' + m.content).join('\n') + '\nFeedback: ' + JSON.stringify(load('space-memory-feedback', {})) }
    ]);
    if (out && !/^\s*NADA\s*$/i.test(out.text)) {
      const cur = load('sm_learnings', []);
      out.text.split('\n').map(s => s.replace(/^[-•\d.\s]+/, '').trim()).filter(s => s.length > 8)
        .forEach(t => { if (!cur.some(l => (l.text || l) === t)) cur.push({ text: t, at: new Date().toISOString(), reason }); });
      save('sm_learnings', cur.slice(-50));
    }
    localStorage.setItem('sm_last_learn', String(Date.now()));
  } catch (e) {} finally { learning = false; }
}
function scheduleLearn(reason) { clearTimeout(learnTimer); learnTimer = setTimeout(() => autoLearn(reason), 8000); }
const prevSend7 = window.send;
window.send = async function (q) { const r = await prevSend7(q); scheduleLearn('conversa'); return r; };
document.addEventListener('click', e => {
  if (e.target.closest('.feedback button,[data-imgfb]')) scheduleLearn('feedback');
  if (e.target.id === 'saveVideoIdea' || e.target.id === 'makeImage') scheduleLearn('criação');
});

/* ---------- Unlimited-SVG (Baidu, MIT) na aba Imagens ---------- */
const imgSec = $('images');
if (imgSec) {
  const c = document.createElement('div'); c.className = 'card';
  c.innerHTML = '<h3>✒️ Foto → SVG editável (Unlimited-SVG)</h3>' +
    '<p class="small">Tecnologia do Reel: modelo aberto da Baidu (MIT) que redesenha uma imagem como SVG em camadas nomeadas e editáveis — mover, recolorir, apagar peças e ampliar sem perder nitidez. Corre com GPU (Kaggle/PC) ou na demo gratuita.</p>' +
    '<div class="actions"><a class="btn" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://huggingface.co/spaces/akhaliq/Unlimited-SVG-ZeroGPU">Abrir demo grátis</a>' +
    '<a class="btn secondary" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://github.com/baidu/Unlimited-SVG">Código (MIT)</a></div>' +
    '<p class="small">Fotos viram ilustração; gráficos e desenhos técnicos ficam muito fiéis. Sem GPU aqui no browser — honesto, sem fingir conversão local.</p>';
  imgSec.appendChild(c);
}

/* ---------- Estúdio de Reels + fila Wan/Kaggle na aba Vídeo ---------- */
const vidSec = $('video');
if (vidSec) {
  const st = load('sm_style_sheet', { captionColor: '#a6f750', captionPos: 'baixo', rhythm: 'cortes a cada 2-3s', transitions: 'corte seco' });
  const c = document.createElement('div'); c.className = 'card';
  c.innerHTML = '<h3>🎞️ Estúdio de Reels (folha de estilo)</h3>' +
    '<p class="small">Estilo aprendido dos teus Reels de referência, aplicado sempre (ideia HyperFrames: animar por código + legendas sincronizadas). Cola as legendas, uma frase por linha, e pré-visualiza.</p>' +
    '<label>Cor das legendas</label><input type="color" id="stColor" value="' + esc(st.captionColor) + '">' +
    '<label>Posição</label><select id="stPos"><option value="baixo">Baixo</option><option value="centro">Centro</option><option value="topo">Topo</option></select>' +
    '<label>Ritmo</label><input id="stRhythm" value="' + esc(st.rhythm) + '">' +
    '<label>Transições</label><input id="stTrans" value="' + esc(st.transitions) + '">' +
    '<label>Legendas (uma frase por linha)</label><textarea id="stCaps" rows="4" style="width:100%;border-radius:14px;border:1px solid var(--line);background:#111;color:#fff;padding:12px;font:inherit" placeholder="Primeira frase forte&#10;Segunda frase&#10;Chamada final"></textarea>' +
    '<div id="stPreview" style="aspect-ratio:9/16;max-height:420px;margin:12px auto;border-radius:20px;background:linear-gradient(180deg,#0a1400,#000);display:flex;padding:18px;text-align:center"></div>' +
    '<div class="actions"><button class="btn" id="stPlay">▶ Pré-visualizar</button><button class="btn secondary" id="stSave">Guardar estilo</button></div>' +
    '<h3 style="margin-top:18px">🎬 Fila Wan 2.2 / Kaggle</h3>' +
    '<p class="small">Sem modelo de vídeo grátis sem chave credível no browser. Exporta ideias + referências e gera no Kaggle (GPU T4 grátis) com Wan 2.2 quantizado (Apache 2.0).</p>' +
    '<button class="btn secondary" id="exportWan">Exportar fila para Kaggle (JSON)</button>';
  vidSec.appendChild(c);
  $('stPos').value = st.captionPos || 'baixo';
  const renderCap = txt => {
    const p = $('stPreview');
    p.style.alignItems = $('stPos').value === 'topo' ? 'flex-start' : $('stPos').value === 'centro' ? 'center' : 'flex-end';
    p.innerHTML = '<div style="width:100%;font-weight:900;font-size:26px;line-height:1.25;color:' + $('stColor').value + ';text-shadow:0 2px 10px #000">' + esc(txt) + '</div>';
  };
  renderCap('As tuas legendas aqui');
  $('stPlay').onclick = () => {
    const lines = $('stCaps').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (!lines.length) { renderCap('Escreve legendas primeiro'); return; }
    let i = 0; renderCap(lines[0]);
    const iv = setInterval(() => { i++; if (i >= lines.length) { clearInterval(iv); return; } renderCap(lines[i]); }, 1600);
  };
  $('stSave').onclick = () => {
    save('sm_style_sheet', { captionColor: $('stColor').value, captionPos: $('stPos').value, rhythm: $('stRhythm').value, transitions: $('stTrans').value });
    scheduleLearn('folha de estilo'); renderCap('Estilo guardado ✅');
  };
  $('exportWan').onclick = () => download('space-memory-fila-wan-kaggle.json', {
    model: 'Wan 2.2 quantizado (Apache 2.0)', runtime: 'Kaggle GPU T4 (grátis, ~30h/semana)',
    ideas: load('sm_video_ideas', []), references: load('sm_references', []),
    styleSheet: load('sm_style_sheet', {}), learnings: load('sm_learnings', [])
  });
}
const stEl = $('status'); if (stEl && !/v7/.test(stEl.textContent)) stEl.textContent = 'IA ligada · modelo real · v7';
})();
/* v7b: FreeVideo (Reel) + compressor de imagem local */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const vid = $('video');
if (vid) {
  const c = document.createElement('div'); c.className = 'card';
  c.innerHTML = '<h3>💻 FreeVideo — vídeo pesado em PC comum</h3>' +
    '<p class="small">Tecnologia do Reel: motor aberto (Apache 2.0) que corre o MiniMax H3 com só 8 GB de VRAM + 16 GB RAM, carregando os pesos aos poucos (streaming + quantização int8/FP8) em vez do modelo inteiro. Precisa de RTX 30+ ou Mac Apple Silicon.</p>' +
    '<p class="small">⚠️ Atenção honesta: o código é livre, mas os pesos do H3 têm licença comunitária com restrições territoriais que excluem a UE. Por isso a nossa rota principal continua Wan 2.2 (Apache 2.0, sem restrição) no Kaggle; FreeVideo fica como referência técnica de baixo consumo de memória.</p>' +
    '<a class="btn secondary" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://github.com/FlashML-org/FreeVideo">Ver FreeVideo (GitHub)</a>';
  vid.appendChild(c);
}
const img = $('images');
if (img) {
  const c = document.createElement('div'); c.className = 'card';
  c.innerHTML = '<h3>🗜️ Comprimir imagem (leve, neste aparelho)</h3>' +
    '<p class="small">Reduz tamanho e peso antes de enviar/publicar: redimensiona até 1600px e converte para JPEG/WebP aqui no browser, sem servidor.</p>' +
    '<input type="file" id="cmpFile" accept="image/*">' +
    '<label>Qualidade</label><input type="range" id="cmpQ" min="40" max="95" value="80">' +
    '<p class="small" id="cmpInfo"></p><div id="cmpOut"></div>';
  img.appendChild(c);
  $('cmpFile').onchange = () => {
    const f = $('cmpFile').files[0]; if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(im.width, im.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(im.width * scale); cv.height = Math.round(im.height * scale);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      cv.toBlob(b => {
        const kb = n => Math.round(n / 1024) + ' KB';
        $('cmpInfo').textContent = 'Original: ' + im.width + '×' + im.height + ' · ' + kb(f.size) + ' → Comprimida: ' + cv.width + '×' + cv.height + ' · ' + kb(b.size) + ' (' + Math.max(0, Math.round(100 - b.size / f.size * 100)) + '% menor)';
        $('cmpOut').innerHTML = '';
        const out = document.createElement('img');
        out.src = URL.createObjectURL(b); out.style.cssText = 'width:100%;border-radius:16px;display:block;margin:8px 0';
        const a = document.createElement('a'); a.className = 'btn'; a.style.cssText = 'display:block;text-align:center;text-decoration:none';
        a.href = out.src; a.download = 'space-memory-comprimida.jpg'; a.textContent = 'Descarregar comprimida';
        $('cmpOut').appendChild(out); $('cmpOut').appendChild(a);
      }, 'image/jpeg', $('cmpQ').value / 100);
    };
    im.src = url;
  };
}
})();
