/* Space Memory v2: memória de conversa persistente, respostas de vida sem repetir a saudação, estética exata do robô e editor de camadas Canvas com referências para Google Flow / Nano Banana (Gemini). */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const CHAT_KEY = 'sm_chat_v2';
const EDITOR_KEY = 'sm_editor_v2';
const origAddMsg = window.addMsg;
const origLocalReply = window.localReply;
let chat = [];
try { chat = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]'); } catch (e) { chat = []; }
if (!Array.isArray(chat)) chat = [];
chat = chat.filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.text);
function persistChat() { try { localStorage.setItem(CHAT_KEY, JSON.stringify(chat.slice(-120))); } catch (e) {} }
function stripGreeting(text) {
  let t = String(text || '').trim();
  t = t.replace(/^(olá|ola|oi|bom dia|boa tarde|boa noite)(\s*,?\s*(joão|joao))?\s*[!.,:—-]*\s*/i, '');
  t = t.replace(/^👋\s*/, '');
  if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
  return t;
}
function memories() { try { return store.all().filter(i => i.kind === 'lembra').map(i => i.text); } catch (e) { return []; } }
function extractFacts(text) {
  const t = String(text || '').trim();
  if (!t || t.endsWith('?')) return;
  const rules = [
    [/^(?:eu\s+)?gosto\s+(?:muito\s+)?de\s+(.+)/i, 'Gosta de $1'],
    [/^(?:eu\s+)?não gosto\s+de\s+(.+)/i, 'Não gosta de $1'],
    [/^(?:eu\s+)?adoro\s+(.+)/i, 'Adora $1'],
    [/^(?:eu\s+)?detesto\s+(.+)/i, 'Detesta $1'],
    [/^(?:eu\s+)?prefiro\s+(.+)/i, 'Prefere $1'],
    [/^(?:eu\s+)?(?:moro|vivo)\s+(?:em|no|na)\s+(.+)/i, 'Mora em $1'],
    [/^(?:eu\s+)?trabalho\s+como\s+(.+)/i, 'Trabalha como $1'],
    [/^(?:eu\s+)?trabalho\s+(?:em|no|na)\s+(.+)/i, 'Trabalha em $1'],
    [/^(?:eu\s+)?estudo\s+(.+)/i, 'Estuda $1'],
    [/^(?:eu\s+)?tenho\s+(\d{1,3})\s+anos/i, 'Tem $1 anos'],
    [/^o meu aniversário é\s+(.+)/i, 'Aniversário: $1'],
    [/^o meu nome é\s+(.+)/i, 'Nome: $1'],
    [/^a minha mãe chama-se\s+(.+)/i, 'A mãe chama-se $1'],
    [/^o meu pai chama-se\s+(.+)/i, 'O pai chama-se $1'],
    [/^tenho\s+(?:um filho|uma filha)\s+chamad[oa]\s+(.+)/i, 'Filho/a: $1'],
    [/^o meu objetivo é\s+(.+)/i, 'Objetivo: $1'],
    [/^(?:eu\s+)?quero\s+(ser|aprender|criar|construir|melhorar)\s+(.+)/i, 'Quer $1 $2'],
    [/^(?:eu\s+)?sou\s+(?:de|do|da)\s+(.+)/i, 'É de $1']
  ];
  const existing = memories().map(x => x.toLowerCase());
  for (const pair of rules) {
    const m = t.match(pair[0]);
    if (!m) continue;
    const fact = pair[1].replace('$1', m[1] || '').replace('$2', m[2] || '').replace(/[.!?]+$/, '').trim().slice(0, 160);
    if (fact && !existing.includes(fact.toLowerCase())) { try { store.add('lembra', fact); } catch (e) {} existing.push(fact.toLowerCase()); }
  }
}
function record(role, text) {
  const last = chat[chat.length - 1];
  if (last && last.role === role && last.text === text) return;
  chat.push({ role: role, text: text, ts: Date.now() });
  chat = chat.slice(-120);
  persistChat();
}
window.addMsg = function (text, who) {
  const role = who === 'user' ? 'user' : 'assistant';
  let t = String(text || '').trim();
  if (!t) return null;
  if (role === 'assistant') t = stripGreeting(t) || 'Estou aqui.';
  const el = origAddMsg(t, role);
  record(role, t);
  if (role === 'user') extractFacts(t);
  return el;
};
function relevantMemories(query) {
  const mem = memories();
  if (!mem.length) return [];
  const words = String(query).toLowerCase().split(/[^a-zà-ÿ0-9]+/).filter(w => w.length > 3);
  return mem.filter(m => words.some(w => m.toLowerCase().includes(w))).slice(0, 5);
}
function lastMood() {
  const all = chat.filter(m => m.role === 'user').map(m => m.text.toLowerCase()).join(' | ');
  const moods = [['cansado', /cansad|exaust|sem energia/], ['triste', /triste|em baixo|chorar/], ['ansioso', /ansios|stress|preocupad/], ['feliz', /feliz|contente|ótimo|optimo/], ['sem dormir bem', /dormi mal|insónia|insonia|sem dormir/]];
  for (const pair of moods) if (pair[1].test(all)) return pair[0];
  return '';
}
window.localReply = function (text) {
  const raw = String(text || '').trim();
  const t = raw.toLowerCase();
  if (/^(lembra que|tarefa:|skill:|regra:|ideia:|imagem:|análise)/.test(t)) return stripGreeting(origLocalReply(raw));
  const rel = relevantMemories(raw);
  const mem = memories();
  const mood = lastMood();
  if (/^(olá|ola|oi|bom dia|boa tarde|boa noite)[!., ]*$/.test(t) || /^olá[!., ]*quem és/.test(t)) return mood ? 'Estou aqui, João. Da última vez disseste que estavas ' + mood + '. Como estás agora?' : 'Estou aqui, João. Sou o Space Memory: guardo a nossa conversa e o que me pedes para lembrar. Como estás hoje — e o que queres fazer?';
  if (/como estás|tudo bem|como vai/.test(t)) return mood ? 'Estou pronto para te ajudar. E tu: continuas ' + mood + ', ou já estás melhor?' : 'Estou pronto para te ajudar. E tu, como estás hoje, a sério?';
  if (/o que sabes (sobre|de) mim|o que sabes da minha vida|quem sou eu/.test(t)) {
    if (mem.length) return 'Do que me disseste e guardei:\n• ' + mem.join('\n• ') + '\nSe alguma coisa mudou, diz-me e eu atualizo.';
    return 'Ainda não guardei factos sobre a tua vida. Conta-me o essencial — onde vives, o que fazes, do que gostas e o que queres alcançar — e eu memorizo.';
  }
  if (/o que falámos|o que falamos|lembras-te da conversa|resume.*conversa|resumo.*conversa/.test(t)) {
    const prev = chat.filter(m => m.role === 'user').slice(-7).map(m => m.text).filter(x => x.toLowerCase() !== t);
    return prev.length ? 'Na nossa conversa falaste disto:\n• ' + prev.join('\n• ') + '\nQueres continuar algum destes assuntos?' : 'Ainda falámos pouco nesta conversa. Diz-me por onde queres começar.';
  }
  if (/estou (muito )?(cansado|cansada|exausto|exausta)|sem energia/.test(t)) return 'Isso pesa, João. Antes de resolveres tudo: água, uma pausa curta sem ecrã e, se puderes, 20 minutos de descanso. O cansaço é mais do corpo, da cabeça ou de dormir mal?';
  if (/estou (muito )?(triste|em baixo|mal)|quero chorar|sinto-me mal/.test(t)) return 'Lamento que estejas assim. Não tens de carregar isso sozinho nem de explicar tudo de uma vez. Queres contar-me o que aconteceu, ou preferes que pensemos juntos num passo pequeno para hoje? Se alguma vez sentires que podes magoar-te, procura ajuda imediata junto de alguém de confiança ou dos serviços de emergência.';
  if (/ansioso|ansiosa|stress|stressado|preocupado|preocupada/.test(t)) return 'Vamos abrandar e separar as coisas: o que está sob o teu controlo hoje, e o que não está? Diz-me a preocupação principal numa frase e tratamos dela passo a passo.';
  if (/dormi mal|insónia|insonia|não consigo dormir|nao consigo dormir/.test(t)) return 'Dormir mal estraga o dia seguinte. Hoje tenta luz do dia, menos cafeína à tarde e ecrãs fora da cama. Há quanto tempo isto anda assim — e o que te mantém acordado?';
  if (/estou (muito )?(feliz|contente)|correu bem|consegui/.test(t)) return 'Boa, João. Isso merece ficar registado: o que correu bem e o que fizeste para isso acontecer? Assim repetimos a receita.';
  if (/sem motivação|sem motivacao|não me apetece nada|procrastin/.test(t)) return 'Motivação costuma vir depois de começar, não antes. Escolhe a versão de 5 minutos da tarefa e faz só isso. Qual é a tarefa que estás a adiar?';
  if (/não sei o que fazer|nao sei o que fazer|ajuda-me a decidir|devo ou não/.test(t)) return 'Vamos decidir com calma: diz-me as opções, o que ganhas e perdes em cada uma, e o que a tua vida precisa mais agora. Eu ajudo-te a pesar — a decisão continua tua.';
  if (/mudar de vida|melhorar a minha vida|hábitos|habitos|rotina/.test(t)) {
    const base = mem.length ? ' Tendo em conta o que sei de ti (' + mem.slice(0, 3).join('; ') + '),' : '';
    return 'Mudança que dura é pequena e repetida.' + base + ' escolhe uma área — sono, corpo, trabalho, dinheiro ou relações — e um hábito de 10 minutos por dia durante uma semana. Qual área atacamos primeiro?';
  }
  if (/trabalho|emprego|chefe|carreira/.test(t) && /cans|stress|mal|problema|mudar|deixar/.test(t)) return 'O trabalho está a custar-te. É a carga, as pessoas, o salário ou a falta de futuro? Se me disseres qual, pensamos num plano realista — sem decisões a quente.';
  if (/família|familia|mãe|pai|filho|filha/.test(t) && /problema|discuss|preocup|mal|saudade/.test(t)) return 'Assuntos de família mexem connosco. Queres desabafar, preparar uma conversa difícil ou encontrar uma solução prática? Conta-me o essencial.';
  if (/dinheiro|dívida|divida|poupar|gastar/.test(t)) return 'Com dinheiro, primeiro clareza: quanto entra, quanto sai e onde foge. Se me deres esses três números aproximados, monto contigo um plano simples de poupança.';
  if (/obrigado|obrigada|valeu/.test(t)) return 'De nada, João. Estou aqui para o próximo passo.';
  if (/adeus|até logo|ate logo/.test(t)) return 'Até já, João. A conversa e as memórias ficam guardadas para quando voltares.';
  if (rel.length) return 'Ligando ao que já sei de ti (' + rel.join('; ') + '): ' + (raw.endsWith('?') ? 'a minha leitura é que deves decidir pelo que serve o teu objetivo, não só pelo imediato.' : 'guardei o contexto e junto-o ao que já tinha.') + ' Queres que aprofunde, que faça um plano, ou que guarde isto como memória?';
  return stripGreeting(origLocalReply(raw));
};
window.send = async function (q) {
  q = String(q || ($('text') ? $('text').value : '') || '').trim();
  if (!q) return;
  if ($('text')) $('text').value = '';
  window.addMsg(q, 'user');
  const wait = origAddMsg('A pensar…', 'assistant');
  let reply = '';
  try {
    if (typeof API !== 'undefined' && API) {
      const r = await fetch(API + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: q, memories: store.all(), history: chat.slice(-12) }) });
      if (!r.ok) throw new Error('api');
      const data = await r.json();
      reply = data.reply || '';
    }
  } catch (e) { reply = ''; }
  if (!reply) reply = window.localReply(q);
  reply = stripGreeting(reply) || 'Estou aqui.';
  if (wait && wait.firstChild) wait.firstChild.textContent = reply;
  record('assistant', reply);
  try { speak(reply); } catch (e) {}
  const msg = $('messages');
  if (msg) msg.scrollTop = msg.scrollHeight;
};
const STYLE_LOCK = 'ESTÉTICA EXATA SPACE MEMORY, NÃO ALTERAR: mascote robô pequeno e redondo, cabeça e corpo brancos #FFFFFF num só bloco arredondado com contorno preto grosso e limpo, boné verde #65A30D com pala lima #A6F750, antena cinzenta fina com estrela lima #A6F750 na ponta, olhos pretos grandes e brilhantes com reflexo branco, bochechas rosa #FFB3A7, sorriso pequeno, lenço laranja #F58220 com sombra #D96C12 ao pescoço; fundo preto espacial #050505 com grelha subtil, estrelas brancas e lima e brilho lima suave; ilustração vetorial limpa, cores planas, proporções iguais às da referência, sem fotorealismo, sem 3D, sem personagens extra, sem texto extra, sem logótipos, sem marca de água.';
const STYLE_VARIANTS = { cartoon: 'estilo cartoon limpo', poster: 'estilo poster com contraste forte e formas grandes', neon: 'estilo neon com brilho lima e laranja sobre preto', pastel: 'estilo pastel suave mantendo exatamente as cores do mascote' };
window.__smReference = null;
window.buildPrompt = function () {
  const scene = ($('scene') || {}).value || 'mascote no espaço';
  const style = ($('style') || {}).value || 'cartoon';
  const format = ($('format') || {}).value || 'quadrado';
  const ref = window.__smReference;
  let p = scene + '. ' + (STYLE_VARIANTS[style] || STYLE_VARIANTS.cartoon) + ', formato ' + format + '. ' + STYLE_LOCK + ' Mascote centrado e grande, espaço livre em baixo.';
  if (ref) p += ' IMAGEM DE REFERÊNCIA ANEXA (' + ref.count + ' ficheiro(s), ' + ref.orientation + ', cores dominantes ' + ref.palette.join(', ') + '): usa-a como fonte visual principal — preserva exatamente a pose, proporções, boné, antena com estrela, lenço, cores, contorno e composição da referência; muda apenas o que a cena pede; não redesenhes o mascote noutro estilo.';
  const out = $('promptOut');
  if (out) out.textContent = 'Prompt exato para Google Flow / Nano Banana (Gemini) / AI Studio:\n"' + p + '"';
  if (window.__smSyncEditor) window.__smSyncEditor();
  return p;
};
const panel = $('images');
if (panel) {
  const styleEl = document.createElement('style');
  styleEl.textContent = '.smed{margin-top:18px;background:#0b0f0a;border:1px solid #26351f;border-radius:18px;padding:16px;color:#eef7e6}.smed h3{margin:0 0 4px;color:#a6f750}.smed p{color:#b9c9ae;font-size:14px}.smed canvas{width:100%;aspect-ratio:1;background:#050505;border:1px solid #33482a;border-radius:14px;touch-action:none;cursor:grab}.smed .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.smed button,.smed select,.smed input[type=text]{background:#14200f;color:#eef7e6;border:1px solid #3c5a2e;border-radius:10px;padding:9px 11px}.smed button.on{background:#a6f750;color:#0a1405;font-weight:700}.smed label{font-size:13px;color:#b9c9ae;display:flex;flex-direction:column;gap:4px;flex:1 1 130px}.smed input[type=range]{width:100%}.smed .layers{display:flex;flex-direction:column;gap:6px;margin:10px 0}.smed .layer{display:flex;gap:8px;align-items:center;background:#101a0c;border:1px solid #26351f;border-radius:10px;padding:8px 10px;cursor:pointer}.smed .layer.sel{border-color:#a6f750;background:#1a2b12}.smed .layer b{flex:1;font-size:14px}.smed .layer span{font-size:12px;color:#9db48f}.smed .ai{background:#0e1a12;border:1px dashed #3c5a2e;border-radius:12px;padding:12px;margin-top:12px}.smed a{color:#a6f750}.smed input[type=color]{width:54px;height:42px;padding:2px;background:#14200f;border:1px solid #3c5a2e;border-radius:10px}#sm-new-chat,#sm-what-know{background:#101a05;color:#a6f750;border:1px solid #84cc16;border-radius:999px;padding:9px 13px;font-weight:700;margin-right:8px}';
  document.head.appendChild(styleEl);
  const box = document.createElement('section');
  box.className = 'smed';
  box.innerHTML = '<h3>🎛️ Editor de camadas — Canvas</h3>'
    + '<p>Camadas como no Photoshop: seleciona, arrasta no canvas, muda ordem, opacidade, mistura, escala e rotação. Junta imagens de referência e usa o prompt exato na IA auxiliar (Google Flow / Nano Banana no Gemini).</p>'
    + '<div class="row"><button type="button" data-tool="move" class="on">✋ Mover</button><button type="button" data-tool="brush">🖌️ Pincel</button><button type="button" data-tool="erase">🧽 Borracha</button><input type="color" id="smed-brush-color" value="#a6f750" aria-label="Cor do pincel"><label style="flex:0 1 150px">Tamanho do pincel<input type="range" id="smed-brush-size" min="4" max="90" value="22"></label></div>'
    + '<canvas id="smed-canvas" width="1080" height="1080" aria-label="Canvas do editor de camadas"></canvas>'
    + '<div class="row"><button type="button" id="smed-add-ref">🖼️ + Referência</button><input type="file" id="smed-ref-file" accept="image/*" multiple hidden><button type="button" id="smed-add-text">T + Texto</button><button type="button" id="smed-add-draw">✏️ + Desenho</button><button type="button" id="smed-add-mascot">🤖 + Mascote</button><button type="button" id="smed-undo">↩️ Anular</button><button type="button" id="smed-redo">↪️ Refazer</button><button type="button" id="smed-export">⬇️ Exportar PNG</button><button type="button" id="smed-reset">♻️ Repor</button></div>'
    + '<div class="layers" id="smed-layers" aria-label="Camadas"></div>'
    + '<div class="row"><label>Nome da camada<input type="text" id="smed-name"></label><label>Texto da camada<input type="text" id="smed-text"></label><label>Cor do texto<input type="color" id="smed-color" value="#a6f750"></label></div>'
    + '<div class="row"><label>Opacidade<input type="range" id="smed-opacity" min="0" max="100" value="100"></label><label>Escala<input type="range" id="smed-scale" min="20" max="250" value="100"></label><label>Rotação<input type="range" id="smed-rotation" min="-180" max="180" value="0"></label><label>Modo de mistura<select id="smed-blend"><option value="source-over">Normal</option><option value="screen">Ecrã (clarear)</option><option value="overlay">Sobrepor</option><option value="multiply">Multiplicar (escurecer)</option><option value="lighten">Só mais claro</option><option value="soft-light">Luz suave</option></select></label></div>'
    + '<div class="row"><label>Brilho (referência)<input type="range" id="smed-bright" min="0" max="200" value="100"></label><label>Contraste<input type="range" id="smed-contrast" min="0" max="200" value="100"></label><label>Saturação<input type="range" id="smed-sat" min="0" max="200" value="100"></label></div>'
    + '<div class="row"><button type="button" id="smed-up">⬆️ Subir camada</button><button type="button" id="smed-down">⬇️ Descer camada</button><button type="button" id="smed-dup">📄 Duplicar</button><button type="button" id="smed-del">🗑️ Apagar</button><button type="button" id="smed-save">💾 Guardar projeto</button></div>'
    + '<div class="ai"><b>🤖 IA auxiliar com imagens de referência</b><p id="smed-ai-info">Ainda sem referência. Toca em «+ Referência»: analiso localmente as cores e o formato, junto a referência como camada e escrevo no prompt a ordem de preservar exatamente pose, proporções, boné, antena, lenço, cores e contorno.</p>'
    + '<div class="row"><button type="button" id="smed-copy-prompt">📋 Copiar prompt exato</button><button type="button" id="smed-use-ref">⬇️ Exportar composição p/ referência</button><a href="https://flow.google.com/" target="_blank" rel="noopener">Abrir Google Flow ↗</a><a href="https://gemini.google/" target="_blank" rel="noopener">Abrir Gemini (Nano Banana) ↗</a></div>'
    + '<p>Fluxo: exporta a composição, anexa-a (e a referência original) no Flow ou no Gemini, cola o prompt copiado e pede só a alteração da cena — a estética fica bloqueada pelo prompt.</p></div>';
  panel.appendChild(box);
  const cv = $('smed-canvas');
  const ctx = cv.getContext('2d');
  const W = 1080;
  const H = 1080;
  let seq = 1;
  const imgCache = {};
  function mk(type, name, extra) {
    return Object.assign({ id: 'l' + (seq++) + '_' + Date.now(), type: type, name: name, visible: true, opacity: 1, blend: 'source-over', x: W / 2, y: H / 2, scale: 1, rotation: 0, text: '', color: '#a6f750', src: null, strokes: [], bright: 100, contrast: 100, sat: 100 }, extra || {});
  }
  function defaults() {
    seq = 1;
    return [mk('bg', 'Fundo espacial', { x: 0, y: 0 }), mk('stars', 'Estrelas'), mk('mascot', 'Mascote robô', { y: 520, scale: 0.86 }), mk('legend', 'Legenda', { y: 955, text: 'SPACE MEMORY' }), mk('frame', 'Moldura e brilho', { x: 0, y: 0 })];
  }
  let layers = defaults();
  try { const saved = JSON.parse(localStorage.getItem(EDITOR_KEY) || 'null'); if (Array.isArray(saved) && saved.length) layers = saved; } catch (e) {}
  let selectedId = (layers.find(l => l.type === 'mascot') || layers[layers.length - 1]).id;
  let tool = 'move';
  let undoStack = [];
  let redoStack = [];
  const sel = () => layers.find(l => l.id === selectedId) || layers[layers.length - 1];
  function snapshot() { return JSON.stringify(layers); }
  function pushUndo() { undoStack.push(snapshot()); if (undoStack.length > 30) undoStack.shift(); redoStack = []; }
  function ensureImage(l) { if (l.type === 'reference' && l.src && !imgCache[l.id]) { const im = new Image(); im.onload = () => draw(); im.src = l.src; imgCache[l.id] = im; } }
  function restore(json) { layers = JSON.parse(json); if (!layers.find(l => l.id === selectedId)) selectedId = layers[layers.length - 1].id; layers.forEach(ensureImage); draw(); renderList(); syncControls(); }
  layers.forEach(ensureImage);
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function drawMascot(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = '#9ca3af'; c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -380); c.lineTo(0, -428); c.stroke();
    c.fillStyle = '#a6f750'; c.strokeStyle = '#111'; c.lineWidth = 7;
    c.beginPath();
    for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5; const rad = i % 2 ? 24 : 54; const px = Math.cos(ang) * rad; const py = -462 + Math.sin(ang) * rad; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.strokeStyle = '#111'; c.lineWidth = 13;
    rr(c, -235, -245, 470, 500, 150); c.fill(); c.stroke();
    c.fillStyle = '#65a30d';
    c.beginPath(); c.arc(0, -150, 235, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#a6f750'; rr(c, -270, -178, 540, 58, 29); c.fill(); c.stroke();
    c.fillStyle = '#111';
    c.beginPath(); c.ellipse(-92, -10, 42, 58, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(92, -10, 42, 58, 0, 0, 7); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(-78, -32, 15, 0, 7); c.fill();
    c.beginPath(); c.arc(106, -32, 15, 0, 7); c.fill();
    c.fillStyle = '#ffb3a7';
    c.beginPath(); c.ellipse(-158, 62, 44, 26, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(158, 62, 44, 26, 0, 0, 7); c.fill();
    c.strokeStyle = '#111'; c.lineWidth = 11;
    c.beginPath(); c.arc(0, 38, 58, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.fillStyle = '#f58220'; c.strokeStyle = '#111'; c.lineWidth = 10;
    c.beginPath(); c.moveTo(-215, 168); c.lineTo(215, 168); c.lineTo(160, 262); c.lineTo(-160, 262); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d96c12';
    c.beginPath(); c.moveTo(62, 248); c.lineTo(168, 248); c.lineTo(196, 398); c.lineTo(112, 398); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function layerBounds(l) {
    if (l.type === 'mascot') return { w: 560 * l.scale, h: 830 * l.scale };
    if (l.type === 'reference') { const im = imgCache[l.id]; const ar = im && im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1; return { w: 760 * l.scale, h: 760 * ar * l.scale }; }
    if (l.type === 'legend' || l.type === 'text') return { w: Math.max(260, (l.text || '').length * 34) * l.scale, h: 90 * l.scale };
    return { w: W, h: H };
  }
  function drawLayer(l) {
    if (!l.visible) return;
    ctx.save(); ctx.globalAlpha = l.opacity; ctx.globalCompositeOperation = l.blend || 'source-over';
    const variant = ($('style') || {}).value || 'cartoon';
    if (l.type === 'bg') {
      const g = ctx.createRadialGradient(540, 430, 80, 540, 540, 900);
      g.addColorStop(0, variant === 'pastel' ? '#23301c' : '#12240c'); g.addColorStop(0.55, '#050505'); g.addColorStop(1, '#000');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = variant === 'neon' ? 'rgba(166,247,80,.16)' : 'rgba(166,247,80,.07)'; ctx.lineWidth = 1;
      for (let i = 0; i <= W; i += 72) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke(); }
    } else if (l.type === 'stars') {
      let seed = 1234567;
      const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
      ctx.translate(l.x - 540, l.y - 540); ctx.scale(l.scale, l.scale);
      for (let i = 0; i < 170; i++) { const x = rnd() * W; const y = rnd() * H; const r = rnd() * 3.2 + 0.7; ctx.fillStyle = rnd() > 0.72 ? '#a6f750' : '#ffffff'; ctx.globalAlpha = l.opacity * (0.35 + rnd() * 0.65); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    } else if (l.type === 'reference') {
      const im = imgCache[l.id]; const b = layerBounds(l);
      ctx.translate(l.x, l.y); ctx.rotate(l.rotation * Math.PI / 180);
      ctx.filter = 'brightness(' + l.bright + '%) contrast(' + l.contrast + '%) saturate(' + l.sat + '%)';
      ctx.shadowColor = 'rgba(166,247,80,.45)'; ctx.shadowBlur = 36;
      if (im && im.complete && im.naturalWidth) { rr(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 28); ctx.save(); ctx.clip(); ctx.drawImage(im, -b.w / 2, -b.h / 2, b.w, b.h); ctx.restore(); }
      else { ctx.fillStyle = '#14200f'; rr(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 28); ctx.fill(); ctx.fillStyle = '#a6f750'; ctx.font = '700 34px system-ui'; ctx.textAlign = 'center'; ctx.fillText('referência a carregar…', 0, 0); }
    } else if (l.type === 'mascot') {
      ctx.translate(l.x, l.y); ctx.rotate(l.rotation * Math.PI / 180); drawMascot(ctx, 0, 0, l.scale);
    } else if (l.type === 'legend' || l.type === 'text') {
      ctx.translate(l.x, l.y); ctx.rotate(l.rotation * Math.PI / 180); ctx.scale(l.scale, l.scale);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let size = l.type === 'legend' ? 58 : 64;
      ctx.font = '900 ' + size + 'px system-ui,sans-serif';
      while (ctx.measureText(l.text || '').width > 940 && size > 22) { size -= 4; ctx.font = '900 ' + size + 'px system-ui,sans-serif'; }
      ctx.shadowColor = 'rgba(166,247,80,.65)'; ctx.shadowBlur = variant === 'neon' ? 42 : 24; ctx.fillStyle = l.color || '#a6f750';
      ctx.fillText(l.text || '', 0, 0);
    } else if (l.type === 'draw') {
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const o = off.getContext('2d');
      o.translate(l.x - 540, l.y - 540); o.lineCap = 'round'; o.lineJoin = 'round';
      for (const s of (l.strokes || [])) {
        o.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
        o.strokeStyle = s.color; o.lineWidth = s.size; o.beginPath();
        s.points.forEach((p, i) => { if (i) o.lineTo(p[0], p[1]); else o.moveTo(p[0], p[1]); });
        if (s.points.length === 1) o.lineTo(s.points[0][0] + 0.1, s.points[0][1]);
        o.stroke();
      }
      ctx.drawImage(off, 0, 0);
    } else if (l.type === 'frame') {
      ctx.strokeStyle = 'rgba(166,247,80,.85)'; ctx.lineWidth = 5; rr(ctx, 28, 28, W - 56, H - 56, 42); ctx.stroke();
      ctx.strokeStyle = '#f58220'; ctx.lineWidth = 10;
      [[28, 110, 28, 28, 110, 28], [970, 28, 1052, 28, 1052, 110], [1052, 970, 1052, 1052, 970, 1052], [110, 1052, 28, 1052, 28, 970]].forEach(p => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.stroke(); });
    }
    ctx.restore();
  }
  function draw(withSelection) {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, W, H);
    layers.forEach(drawLayer);
    if (withSelection !== false && tool === 'move') {
      const l = sel();
      if (l && ['mascot', 'reference', 'text', 'legend'].includes(l.type)) {
        const b = layerBounds(l);
        ctx.save(); ctx.strokeStyle = '#a6f750'; ctx.setLineDash([14, 10]); ctx.lineWidth = 3;
        ctx.translate(l.x, l.y); ctx.rotate(l.rotation * Math.PI / 180);
        ctx.strokeRect(-b.w / 2 - 12, -b.h / 2 - 12, b.w + 24, b.h + 24);
        ctx.restore();
      }
    }
  }
  function renderList() {
    const el = $('smed-layers');
    el.innerHTML = '';
    layers.slice().reverse().forEach(l => {
      const d = document.createElement('div');
      d.className = 'layer' + (l.id === selectedId ? ' sel' : '');
      const typePT={bg:'Fundo',stars:'Estrelas',mascot:'Mascote',legend:'Legenda',frame:'Moldura',reference:'Referência',text:'Texto',draw:'Desenho'}; d.innerHTML = '<b></b><span>' + (typePT[l.type]||l.type) + ' · ' + Math.round(l.opacity * 100) + '%</span>';
      d.querySelector('b').textContent = l.name;
      const eye = document.createElement('button');
      eye.type = 'button';
      eye.textContent = l.visible ? '👁️' : '🚫';
      eye.title = l.visible ? 'Ocultar camada' : 'Mostrar camada';
      eye.onclick = ev => { ev.stopPropagation(); pushUndo(); l.visible = !l.visible; draw(); renderList(); };
      d.appendChild(eye);
      d.onclick = () => { selectedId = l.id; draw(); renderList(); syncControls(); };
      el.appendChild(d);
    });
  }
  function syncControls() {
    const l = sel();
    if (!l) return;
    $('smed-name').value = l.name;
    $('smed-text').value = l.text || '';
    $('smed-color').value = l.color || '#a6f750';
    $('smed-opacity').value = Math.round(l.opacity * 100);
    $('smed-scale').value = Math.round(l.scale * 100);
    $('smed-rotation').value = l.rotation;
    $('smed-blend').value = l.blend || 'source-over';
    $('smed-bright').value = l.bright;
    $('smed-contrast').value = l.contrast;
    $('smed-sat').value = l.sat;
  }
  function changed() { draw(); renderList(); }
  box.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => { tool = b.dataset.tool; box.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); draw(); }; });
  [['smed-opacity', l => { l.opacity = $('smed-opacity').value / 100; }], ['smed-scale', l => { l.scale = $('smed-scale').value / 100; }], ['smed-rotation', l => { l.rotation = +$('smed-rotation').value; }], ['smed-bright', l => { l.bright = +$('smed-bright').value; }], ['smed-contrast', l => { l.contrast = +$('smed-contrast').value; }], ['smed-sat', l => { l.sat = +$('smed-sat').value; }]].forEach(pair => {
    $(pair[0]).addEventListener('input', () => { pair[1](sel()); draw(); });
    $(pair[0]).addEventListener('change', () => renderList());
  });
  $('smed-blend').onchange = () => { pushUndo(); sel().blend = $('smed-blend').value; changed(); };
  $('smed-name').oninput = () => { sel().name = $('smed-name').value; renderList(); };
  $('smed-text').oninput = () => { sel().text = $('smed-text').value; draw(); };
  $('smed-color').oninput = () => { sel().color = $('smed-color').value; draw(); };
  function moveLayer(dir) {
    const i = layers.findIndex(l => l.id === selectedId);
    const j = i + dir;
    if (j < 0 || j >= layers.length) return;
    pushUndo();
    const tmp = layers[i]; layers[i] = layers[j]; layers[j] = tmp;
    changed();
  }
  $('smed-up').onclick = () => moveLayer(1);
  $('smed-down').onclick = () => moveLayer(-1);
  $('smed-dup').onclick = () => {
    pushUndo();
    const srcLayer = sel();
    const c = JSON.parse(JSON.stringify(srcLayer));
    c.id = 'l' + (seq++) + '_' + Date.now();
    c.name += ' cópia'; c.x += 36; c.y += 36;
    layers.splice(layers.findIndex(l => l.id === selectedId) + 1, 0, c);
    if (imgCache[srcLayer.id]) imgCache[c.id] = imgCache[srcLayer.id];
    selectedId = c.id; changed(); syncControls();
  };
  $('smed-del').onclick = () => { if (layers.length <= 1) return; pushUndo(); layers = layers.filter(l => l.id !== selectedId); selectedId = layers[layers.length - 1].id; changed(); syncControls(); };
  $('smed-undo').onclick = () => { if (!undoStack.length) return; redoStack.push(snapshot()); restore(undoStack.pop()); };
  $('smed-redo').onclick = () => { if (!redoStack.length) return; undoStack.push(snapshot()); restore(redoStack.pop()); };
  $('smed-reset').onclick = () => { pushUndo(); layers = defaults(); selectedId = layers[2].id; window.__smReference = null; window.buildPrompt(); changed(); syncControls(); };
  $('smed-save').onclick = () => {
    try { localStorage.setItem(EDITOR_KEY, snapshot()); $('smed-ai-info').textContent = 'Projeto guardado neste aparelho, com camadas e referências.'; }
    catch (e) {
      try { localStorage.setItem(EDITOR_KEY, JSON.stringify(layers.map(l => Object.assign({}, l, { src: null })))); $('smed-ai-info').textContent = 'Projeto guardado sem os ficheiros de referência (demasiado grandes para o armazenamento local). Exporta o PNG para conservar a composição.'; } catch (e2) {}
    }
  };
  function addLayer(l) {
    pushUndo();
    const fi = layers.findIndex(x => x.type === 'frame');
    if (fi >= 0) layers.splice(fi, 0, l); else layers.push(l);
    selectedId = l.id; ensureImage(l); changed(); syncControls();
  }
  $('smed-add-text').onclick = () => addLayer(mk('text', 'Texto', { text: 'Novo texto', y: 820 }));
  $('smed-add-draw').onclick = () => addLayer(mk('draw', 'Desenho'));
  $('smed-add-mascot').onclick = () => addLayer(mk('mascot', 'Mascote extra', { x: 760, y: 620, scale: 0.55 }));
  function analyzeReference(im, count) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, 64, 64);
    let data;
    try { data = x.getImageData(0, 0, 64, 64).data; } catch (e) { return; }
    const buckets = {};
    let lum = 0; let n = 0;
    for (let i = 0; i < data.length; i += 16) {
      const r = data[i]; const g = data[i + 1]; const b = data[i + 2];
      lum += (r + g + b) / 3; n++;
      const k = [r >> 5, g >> 5, b >> 5].join(',');
      if (!buckets[k]) buckets[k] = { c: 0, r: 0, g: 0, b: 0 };
      const o = buckets[k]; o.c++; o.r += r; o.g += g; o.b += b;
    }
    const palette = Object.values(buckets).sort((a, b) => b.c - a.c).slice(0, 5).map(o => '#' + [o.r / o.c, o.g / o.c, o.b / o.c].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase());
    const orientation = im.naturalWidth === im.naturalHeight ? 'quadrada 1:1' : (im.naturalWidth > im.naturalHeight ? 'horizontal' : 'vertical');
    window.__smReference = { count: count, palette: palette, orientation: orientation };
    $('smed-ai-info').textContent = 'Referência analisada localmente: ' + im.naturalWidth + '×' + im.naturalHeight + ' (' + orientation + '), luminosidade média ' + Math.round(lum / n) + '/255, cores dominantes ' + palette.join(', ') + '. O prompt já manda a IA auxiliar preservar exatamente pose, proporções, boné, antena, lenço, cores e contorno desta referência.';
    window.buildPrompt();
  }
  $('smed-add-ref').onclick = () => $('smed-ref-file').click();
  $('smed-ref-file').onchange = ev => {
    const files = Array.from(ev.target.files);
    if (!files.length) return;
    files.forEach((f, idx) => {
      const rd = new FileReader();
      rd.onload = () => {
        const l = mk('reference', 'Referência: ' + f.name.slice(0, 28), { src: rd.result, x: 540 + idx * 40, y: 500 + idx * 40 });
        addLayer(l);
        const im = new Image();
        im.onload = () => { imgCache[l.id] = im; analyzeReference(im, files.length); draw(); };
        im.src = rd.result;
      };
      rd.readAsDataURL(f);
    });
    ev.target.value = '';
  };
  function exportPNG() {
    draw(false);
    cv.toBlob(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'space-memory-editor.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      draw();
    }, 'image/png');
  }
  $('smed-export').onclick = exportPNG;
  $('smed-use-ref').onclick = () => { window.buildPrompt(); exportPNG(); $('smed-ai-info').textContent = 'Composição exportada. Anexa esse PNG (e a referência original) no Google Flow ou no Gemini/Nano Banana e cola o prompt exato.'; };
  $('smed-copy-prompt').onclick = async () => {
    const p = window.buildPrompt();
    try { await navigator.clipboard.writeText(p); $('smed-copy-prompt').textContent = '✅ Prompt copiado'; }
    catch (e) { $('smed-copy-prompt').textContent = 'Prompt visível acima, pronto a copiar'; }
    setTimeout(() => { $('smed-copy-prompt').textContent = '📋 Copiar prompt exato'; }, 2500);
  };
  let drag = null;
  let stroke = null;
  function pos(ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; }
  cv.addEventListener('pointerdown', ev => {
    try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    const p = pos(ev); const x = p[0]; const y = p[1];
    if (tool === 'move') {
      const l = sel();
      if (l && l.type !== 'bg' && l.type !== 'frame') { pushUndo(); drag = { dx: l.x - x, dy: l.y - y }; }
    } else {
      let l = sel();
      if (!l || l.type !== 'draw') { l = mk('draw', 'Desenho'); addLayer(l); }
      pushUndo();
      stroke = { color: $('smed-brush-color').value, size: +$('smed-brush-size').value, erase: tool === 'erase', points: [[x - (l.x - 540), y - (l.y - 540)]] };
      l.strokes = l.strokes || [];
      l.strokes.push(stroke);
      draw();
    }
  });
  cv.addEventListener('pointermove', ev => {
    const p = pos(ev); const x = p[0]; const y = p[1];
    if (drag) { const l = sel(); l.x = Math.round(x + drag.dx); l.y = Math.round(y + drag.dy); draw(); }
    else if (stroke) { const l = sel(); stroke.points.push([x - (l.x - 540), y - (l.y - 540)]); draw(); }
  });
  ['pointerup', 'pointercancel'].forEach(e => cv.addEventListener(e, () => { drag = null; stroke = null; }));
  window.__smSyncEditor = function () { draw(); };
  ['scene', 'style', 'format'].forEach(id => { const el = $(id); if (el) { el.addEventListener('input', () => window.buildPrompt()); el.addEventListener('change', () => window.buildPrompt()); } });
  const makeBtn = $('makeImage');
  if (makeBtn) makeBtn.addEventListener('click', () => setTimeout(() => window.buildPrompt(), 0));
  draw(); renderList(); syncControls();
}
const messagesEl = $('messages');
if (messagesEl && origAddMsg) {
  messagesEl.innerHTML = '';
  if (chat.length) {
    chat.forEach(m => origAddMsg(m.role === 'assistant' ? (stripGreeting(m.text) || 'Estou aqui.') : m.text, m.role));
  } else {
    const t = 'Estou aqui, João. Diz-me o que queres guardar, perguntar ou criar.';
    origAddMsg(t, 'assistant');
    chat = [{ role: 'assistant', text: t, ts: Date.now() }];
    persistChat();
  }
  const tools = document.createElement('div');
  tools.className = 'row';
  tools.style.margin = '8px 0';
  tools.innerHTML = '<button type="button" id="sm-new-chat">🆕 Nova conversa</button><button type="button" id="sm-what-know">🧠 O que sabes de mim?</button>';
  messagesEl.parentNode.insertBefore(tools, messagesEl);
  $('sm-new-chat').onclick = () => {
    chat = []; persistChat(); messagesEl.innerHTML = '';
    const t = 'Nova conversa. As tuas memórias continuam guardadas — diz-me por onde começamos.';
    origAddMsg(t, 'assistant');
    chat = [{ role: 'assistant', text: t, ts: Date.now() }];
    persistChat();
  };
  $('sm-what-know').onclick = () => window.send('O que sabes da minha vida?');
}
window.buildPrompt();
})();
