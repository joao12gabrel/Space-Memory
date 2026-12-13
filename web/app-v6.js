/* Space Memory v6: MODELO REAL no chat. Sem respostas por regra.
   - Texto: LLM7 (OpenAI-compatível, CORS *, quota anónima gratuita por IP,
     modelo gpt-oss:20b) -> reservas com chave do utilizador.
   - Imagem: geradores com chave gratuita + arte programada.
   - Vídeo: sem modelo gratuito sem chave verificado; o LLM refina prompt/
     storyboard e a ideia fica na fila (honesto, sem fingir geração).
   Regras só executam ações explícitas (guardar memória/referência/exportar);
   a confirmação é escrita pelo modelo quando ele responde. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
function load(k, fb) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
const HISTORY_KEY = 'sm_chat_v6';

function memoriesText() {
  const items = load('space-memory-items', []).slice(-12);
  const learned = load('sm_learned_web', []).slice(-5);
  const refs = load('sm_references', []).slice(-8);
  let t = '';
  if (items.length) t += '\nMemórias guardadas do João: ' + items.map(i => i.kind + ': ' + i.text).join(' | ');
  if (learned.length) t += '\nFactos aprendidos na web: ' + learned.map(l => l.query).join(' | ');
  if (refs.length) t += '\nReferências de vídeo na fila: ' + refs.map(r => (r.title || r.url) + (r.theme ? ' (' + r.theme + ')' : '')).join(' | ');
  const learn = load('sm_learnings', []).slice(-8);
  if (learn.length) t += '\nAprendizagens automáticas (usa-as): ' + learn.map(l => l.text || l).join(' | ');
  return t;
}
function systemPrompt(extra) {
  return 'És o Space Memory, assistente pessoal do João (27 anos, Portugal), com mascote robô branco de boné verde e lenço laranja. ' +
    'Responde SEMPRE em português europeu, natural, direto e caloroso, sem clichés nem texto de robô. Nunca digas que és um modelo de linguagem genérico; és o Space Memory. ' +
    'Capacidades reais nesta app: conversar contigo (modelo de IA), criar imagens no chat, pesquisar na internet com fontes, guardar memórias/tarefas, guardar referências de vídeos para aprender, preparar ideias de vídeo (geração de vídeo ainda em fila). ' +
    'Se o João pedir imagem sem dizer o quê, confirma que consegues e pergunta o tema com 2-3 sugestões curtas. Não inventes capacidades que não tens.' +
    memoriesText() + (extra || '');
}
/* Router multi-modelo v7: provedor escolhido nas Definições primeiro,
   depois gratuitos anónimos. Chaves só em localStorage do utilizador. */
function providerCfg(){ const c=load('sm_providers', {}); if(c.apiUrl===undefined) c.apiUrl='https://space-memory-api.onrender.com';
  /* v39: Ollama escolhido mas não detetado (telemóvel) nunca bloqueia:
     volta a Automático e mantém todas as chaves intactas. */
  if((c.provider==='nvidia'||(c.provider==='ollama' && localStorage.getItem('sm_ollama_detected')!=='1')) && (c.groqKey||c.openrouterKey)){
    c.provider=''; save('sm_providers',c); try{localStorage.setItem('sm_provider_migrated_v39','1')}catch(e){}
  }
  return c; }
async function oai(url, key, model, messages, label, timeoutMs){
  const h={'Content-Type':'application/json'}; if(key) h.Authorization='Bearer '+key;
  const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),timeoutMs||25000);
  let r; try{ r=await fetch(url,{method:'POST',headers:h,body:JSON.stringify({model:model,messages:messages,max_tokens:4096,temperature:0.7}),signal:ctl.signal}); }finally{ clearTimeout(to); }
  if(!r.ok) throw new Error(r.status);
  const j=await r.json();
  const txt=j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
  if(!txt||!txt.trim()) throw new Error('vazio');
  return {text:txt.trim(),model:label};
}
async function llm(messages) {
  const c=providerCfg(), tries=[];
  const P={
    nossaapi:async()=>{ if(!c.apiUrl) throw new Error('sem URL da nossa API');
      const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),45000); let r; try{ r=await fetch(c.apiUrl.replace(/\/$/,'')+'/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:messages}),signal:ctl.signal}); }finally{ clearTimeout(to); }
      if(!r.ok) throw new Error('API '+r.status); const j=await r.json();
      if(!j.text) throw new Error('vazio'); return {text:j.text,model:(j.model||'Space Memory API')}; },
    ollama:(m)=>oai('http://localhost:11434/v1/chat/completions','',c.ollamaModel||'llama3.2',messages,(c.ollamaModel||'llama3.2')+' (Ollama local)'),
    groq:(m)=>{if(!c.groqKey)throw new Error('sem chave');return oai('https://api.groq.com/openai/v1/chat/completions',c.groqKey,'llama-3.3-70b-versatile',m||messages,'Llama 3.3 70B (Groq)',65000);},
    openrouter:(m)=>{if(!c.openrouterKey)throw new Error('sem chave');return oai('https://openrouter.ai/api/v1/chat/completions',c.openrouterKey,'meta-llama/llama-3.3-70b-instruct:free',m||messages,'Llama 3.3 free (OpenRouter)',65000);},
    nemotron:(m)=>{if(!c.openrouterKey)throw new Error('sem chave OpenRouter');return oai('https://openrouter.ai/api/v1/chat/completions',c.openrouterKey,'nvidia/nemotron-3-ultra-550b-a55b:free',m||messages,'Nemotron 3 Ultra free (OpenRouter)',65000);},
    ember:(m)=>{if(!c.openrouterKey)throw new Error('sem chave OpenRouter');return oai('https://openrouter.ai/api/v1/chat/completions',c.openrouterKey,'meta/muse-ember-1.1:free',m||messages,'Muse Ember 1.1 free (OpenRouter)',90000);},
    cerebras:(m)=>{if(!c.cerebrasKey)throw new Error('sem chave');return oai('https://api.cerebras.ai/v1/chat/completions',c.cerebrasKey,'gpt-oss-120b',m||messages,'GPT-OSS 120B (Cerebras)');},
    sambanova:(m)=>{if(!c.sambanovaKey)throw new Error('sem chave');return oai('https://api.sambanova.ai/v1/chat/completions',c.sambanovaKey,'Meta-Llama-3.3-70B-Instruct',m||messages,'Llama 3.3 70B (SambaNova)');},
    mistral:(m)=>{if(!c.mistralKey)throw new Error('sem chave');return oai('https://api.mistral.ai/v1/chat/completions',c.mistralKey,'mistral-small-latest',m||messages,'Mistral Small (Mistral)');},
    gemini:(m)=>{if(!c.geminiKey)throw new Error('sem chave');return oai('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',c.geminiKey,'gemini-2.5-flash',m||messages,'Gemini 2.5 Flash (Google)');},
    huggingface:(m)=>{if(!c.hfKey)throw new Error('sem chave');return oai('https://router.huggingface.co/v1/chat/completions',c.hfKey,'meta-llama/Llama-3.3-70B-Instruct',m||messages,'Llama 3.3 70B (Hugging Face)');},
    together:(m)=>{if(!c.togetherKey)throw new Error('sem chave');return oai('https://api.together.xyz/v1/chat/completions',c.togetherKey,'meta-llama/Llama-3.3-70B-Instruct-Turbo',m||messages,'Llama 3.3 70B (Together)');},
    llm7:(m)=>oai('https://api.llm7.io/v1/chat/completions','','gpt-oss:20b',m||messages,'gpt-oss:20b (LLM7)'),
  };
  const ollamaReady=localStorage.getItem('sm_ollama_detected')==='1';
  const preferred=(c.provider==='ollama'&&!ollamaReady)?'':c.provider;
  const order=[preferred,'groq','ember','nemotron','openrouter','cerebras','sambanova','mistral','gemini','huggingface','together','llm7','ollama'].filter((v,i,a)=>v&&v!=='nossaapi'&&P[v]&&a.indexOf(v)===i);
  /* v45: corrida escalonada — Groq já, Nemotron/OpenRouter entram se
     demorar, reservas depois. Tarefa complicada/código não fica presa
     num provedor lento nem aborta aos 25s. Retry com contexto curto. */
  async function chain(names, msgs){
    const delays={groq:0,ember:2500,nemotron:4500,openrouter:6500,cerebras:14000,sambanova:18000,mistral:22000,gemini:26000,huggingface:30000,together:34000,llm7:38000,ollama:42000};
    let done=false;
    const jobs=names.map(name=>(async()=>{
      const d=delays[name]||0; if(d) await new Promise(r=>setTimeout(r,d));
      if(done) throw new Error('já respondido');
      try{ const out=await P[name](msgs); done=true; return out; }
      catch(e){ tries.push(name+':'+e.message); throw e; }
    })());
    return Promise.any(jobs);
  }
  /* v38: Render pode demorar ~38s a acordar. Nunca bloquear o chat:
     rota direta e nossa API correm em paralelo, ganha a primeira;
     o Render continua em fundo a acordar/aprender. */
  const started=Date.now();
  const progress=setInterval(()=>{
    const s=Math.round((Date.now()-started)/1000);
    if(s<3) return;
    const txt=s<6?'A pensar…':s<15?'A preparar a resposta…':s<30?'Ainda a trabalhar nisto…':'Quase lá — tarefas maiores demoram um pouco mais…';
    const st=$('status'); if(st) st.textContent='A pensar…';
    const waits=[...document.querySelectorAll('#messages .msg.assistant')].filter(el=>/^(A pensar|A preparar|Ainda a trabalhar|Quase lá|⏳)/.test(el.textContent.trim()));
    const w=waits[waits.length-1];
    if(w){ if(w.firstChild&&w.firstChild.nodeType===3) w.firstChild.textContent=txt; else w.textContent=txt; }
  },1000);
  try{
    const direct=chain(order);
    const render=c.apiUrl?P.nossaapi().catch(e=>{ tries.push('nossaapi:'+e.message); throw e; }):Promise.reject(new Error('sem API'));
    let winner;
    try{ winner=await Promise.any([direct,render]); }
    catch(e){
      /* última tentativa: contexto curto nos dois principais */
      const short=[messages[0],messages[messages.length-1]];
      winner=await chain(order.filter(n=>['groq','ember','nemotron','openrouter','llm7'].includes(n)),short);
    }
    if(winner && !/Space Memory API|Render/i.test(winner.model||'')){
      /* aprendizagem em fundo, sem travar a resposta */
      const lastUser=[...messages].reverse().find(m=>m.role==='user');
      if(c.apiUrl) fetch(c.apiUrl.replace(/\/$/,'')+'/learn',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
        body:JSON.stringify({kind:'conversa',text:'Pergunta: '+String(lastUser?lastUser.content:'').slice(0,500)+' | Resposta ('+winner.model+'): '+winner.text.slice(0,800)})}).catch(()=>{});
      render.catch(()=>{});
    }
    return winner;
  }catch(e){
    window.__smLastProviderErrors=tries;
    return null;
  }finally{ clearInterval(progress); }
}
async function askModel(userText, extraSystem) {
  const hist = load(HISTORY_KEY, []).slice(-10);
  const messages = [{ role: 'system', content: systemPrompt(extraSystem) }]
    .concat(hist).concat([{ role: 'user', content: userText }]);
  const out = await llm(messages);
  if (out) {
    hist.push({ role: 'user', content: userText }, { role: 'assistant', content: out.text });
    save(HISTORY_KEY, hist.slice(-30));
    const st = $('status'); if (st) st.textContent = 'IA ligada · ' + out.model;
  }
  return out;
}
const API_ERROR = 'Não consegui falar com o modelo de IA agora (serviço gratuito ocupado ou sem ligação). Não vou fingir uma resposta — tenta outra vez daqui a pouco. As ações locais (guardar memória, referências, exportar) continuam a funcionar.';

/* ---------- intenção de imagem robusta ---------- */
function imageIntent(raw) {
  const t = norm(raw).trim();
  let m;
  if ((m = raw.match(/^imagem\s*:\s*(.+)/i))) return { subject: m[1].trim() };
  const hasImg = /\b(imagem|imagens|foto|fotos|desenho|desenhos|ilustracao|ilustracoes|picture|image)\b/.test(t);
  const wants = /\b(cria|criar|crias|gera|gerar|geras|faz|fazer|fazes|desenha|desenhar|mostra|mostrar|quero|consegue|consegues|conseguir|podes|pode|da para|capaz|sabes)\b/.test(t);
  if (!hasImg || !wants) return null;
  let p = raw.replace(/^.*?\b(?:imag(?:em|ens)|foto(?:s)?|desenho(?:s)?|ilustra[çc][õo]es|ilustra[çc][ãa]o)\b\s*(?:de|do|da|dos|das|com|:)?\s*/i, '')
             .replace(/[?.!]+$/, '').trim();
  if (!p || /^(consegue|consegues|podes|criar|gera|faz)/i.test(p) || p.length < 3) return { subject: '' };
  return { subject: p };
}
function smGenUrl(prompt, seed, w, h) {
  return 'https://sm-gen.local/?p=' + encodeURIComponent(prompt) + '&seed=' + Math.floor(Math.random()*99999) + (w || 768) + '&height=' + (h || 768) + '&seed=' + seed + '&nologo=true&model=turbo';
}
async function generateImage(prompt, waitEl) {
  const url = smGenUrl(prompt, Math.floor(Math.random() * 99999));
  const ok = await new Promise(res => {
    const img = new Image();
    img.alt = 'Imagem gerada: ' + prompt;
    img.style.cssText = 'width:100%;border-radius:16px;display:block;margin-top:8px';
    img.onload = () => { waitEl.appendChild(img); res(true); };
    img.onerror = () => res(false);
    img.src = url;
  });
  if (ok) {
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Abrir / descarregar imagem';
    a.style.cssText = 'color:var(--lime);font-weight:700;display:inline-block;margin-top:8px';
    waitEl.appendChild(a);
    try { localStorage.setItem('sm_images_generated', String((parseInt(localStorage.getItem('sm_images_generated') || '0', 10) || 0) + 1)); } catch (e) {}
    return true;
  }
  return false;
}
function addChips(waitEl, labels) {
  const box = document.createElement('div');
  box.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px';
  labels.forEach(l => {
    const b = document.createElement('button');
    b.className = 'chip'; b.textContent = l;
    b.onclick = () => window.send('Cria uma imagem de ' + l);
    box.appendChild(b);
  });
  waitEl.appendChild(box);
}

/* ---------- galeria com imagens reais distintas ---------- */
const SCENES = [
  ['mascote no espaço com planetas', 'cute white robot mascot green cap orange scarf floating in space with colorful planets, cartoon, dark background, lime green accents, no text', 11],
  ['mascote na Lua', 'cute white robot mascot green cap orange scarf standing on the moon surface, Earth in sky, cartoon, no text', 22],
  ['mascote entre estrelas e cometas', 'cute white robot mascot green cap orange scarf among stars and comets, dreamy cartoon night sky, no text', 33],
  ['mascote a plantar uma árvore em Marte', 'cute white robot mascot green cap orange scarf planting a small green tree on red Mars soil, cartoon, no text', 44]
];
window.renderGallery = function () {
  const g = $('gallery'); if (!g) return;
  g.innerHTML = '';
  SCENES.forEach(([scene, prompt, seed]) => {
    const b = document.createElement('button');
    b.className = 'thumb' + (($('scene') && $('scene').value === scene) ? ' sel' : '');
    const img = document.createElement('img');
    img.loading = 'lazy'; img.alt = scene;
    img.style.cssText = 'width:100%;aspect-ratio:4/3;object-fit:cover;display:block';
    img.src = smGenUrl(prompt, seed, 512, 384);
    img.onerror = () => { img.remove(); const d = document.createElement('div'); d.className = 'art'; d.textContent = '🤖'; b.prepend(d); };
    const s = document.createElement('span');
    s.textContent = scene.replace('mascote ', '');
    b.appendChild(img); b.appendChild(s);
    b.onclick = () => { $('scene').value = scene; if (typeof renderImages === 'function') renderImages(false); };
    g.appendChild(b);
  });
};

/* ---------- send: modelo em tudo, regras só para ações ---------- */
const prevSend = window.send; // v5 (referências) -> v4 -> base
window.send = async function (q) {
  q = String(q || ($('text') ? $('text').value : '') || '').trim();
  if (!q) return;
  // Referências de vídeo: ação explícita (v5 trata e guarda)
  if (window.__smDetectRefIntent && window.__smDetectRefIntent(q)) return prevSend(q);
  if ($('text')) $('text').value = '';
  window.addMsg(q, 'user');
  const wait = window.addMsg('A pensar… ✨');
  const setWait = t => { if (wait.firstChild) wait.firstChild.textContent = t; };
  const scroll = () => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });

  // Ações explícitas de guardar (executa local, confirma pelo modelo)
  const saveM = q.match(/^(lembra(?:-te)?\s+que|tarefa\s*:|skill\s*:|regra\s*:|ideia\s*:)\s*(.+)/i);
  if (saveM) {
    const kind = /tarefa/i.test(saveM[1]) ? 'tarefa' : /skill/i.test(saveM[1]) ? 'skill' : /regra/i.test(saveM[1]) ? 'regra' : /ideia/i.test(saveM[1]) ? 'ideia' : 'lembra';
    try { store.add(kind, saveM[2].trim()); } catch (e) {}
    const out = await askModel('Acabei de guardar isto na tua memória (' + kind + '): "' + saveM[2].trim() + '". Confirma-me de forma natural e curta, como o Space Memory.');
    setWait(out ? out.text : 'Guardado (' + kind + '): “' + saveM[2].trim() + '”');
    scroll(); return;
  }

  // Imagem
  const imgI = imageIntent(q);
  if (imgI) {
    if (!imgI.subject) {
      const out = await askModel(q);
      setWait(out ? out.text : API_ERROR);
      if (out) addChips(wait, ['um gato astronauta', 'Lisboa ao pôr do sol', 'a mascote na Lua']);
      scroll(); return;
    }
    setWait('A gerar a imagem… 🎨');
    const done = await generateImage(imgI.subject, wait);
    if (done) {
      const out = await askModel('Acabaste de gerar esta imagem para mim: "' + imgI.subject + '". Apresenta-a numa frase natural e pergunta se quero ajustes.');
      setWait(out ? out.text : 'Aqui está 🖼️ “' + imgI.subject + '”');
    } else {
      setWait('O serviço gratuito de imagem está ocupado/offline agora e não consegui gerar. Tenta outra vez daqui a pouco — não vou fingir uma imagem.');
    }
    scroll(); return;
  }

  // Vídeo: LLM refina prompt/storyboard, ideia entra na fila
  if (/\b(video|vídeo|reel|short)\b/i.test(norm(q)) && /\b(cria|gera|faz|quero|ideia|consegue|consegues|podes)\b/.test(norm(q))) {
    const ideas = load('sm_video_ideas', []);
    ideas.push({ prompt: q, format: '9:16', duration: '10s', at: new Date().toISOString() });
    save('sm_video_ideas', ideas);
    const out = await askModel(q, '\nO João pediu vídeo. A geração de vídeo ainda não está ligada (sem modelo gratuito sem chave verificado); a ideia ficou guardada na fila da aba Vídeo. Responde com: 1 frase honesta sobre isso, depois um prompt de vídeo refinado em inglês e um storyboard curto de 3 planos. Não digas que geraste o vídeo.');
    setWait(out ? out.text : API_ERROR + '\n(A ideia de vídeo ficou guardada na fila.)');
    scroll(); return;
  }

  // Pesquisa explícita: fontes reais + resposta do modelo fundamentada
  const searchM = q.match(/^(?:pesquisa|procura|busca|investiga)(?:\s+(?:na internet|sobre|por))?\s*:?\s*(.+)/i);
  if (searchM && window.__smSearchWeb) {
    setWait('A pesquisar na internet… 🔎');
    try {
      const r = await window.__smSearchWeb(searchM[1].replace(/[?.!]+$/, '').trim());
      const out = await askModel(q, '\nResultados da pesquisa web (usa só isto, cita que pesquisaste): ' + (r.answer || '(sem resposta direta)') + ' Fontes: ' + r.sources.map(s => s.title + ' ' + s.url).join(' ; '));
      setWait(out ? out.text : (r.answer || API_ERROR));
      if (r.sources.length) {
        const box = document.createElement('div');
        box.style.marginTop = '8px';
        box.innerHTML = '<span class="small">Fontes:</span><br>' + r.sources.map(s =>
          '<a href="' + s.url + '" target="_blank" rel="noopener" style="color:var(--lime);font-weight:650">' + s.title.replace(/</g, '&lt;') + '</a>').join('<br>');
        wait.appendChild(box);
      }
    } catch (e) { setWait(API_ERROR); }
    scroll(); return;
  }

  // Conversa normal: SEMPRE modelo
  const out = await askModel(q);
  setWait(out ? out.text : API_ERROR);
  scroll();
};

window.__smImageIntent = imageIntent;
window.__smAskModel = askModel;
window.__smLlm = llm;
/* galeria nova já no arranque */
try { window.renderGallery(); } catch (e) {}
const st = $('status'); if (st) st.textContent = 'IA ligada · modelo real';
})();
