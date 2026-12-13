/* Space Memory v27 — passo 1 do Joao: chat + imagem primeiro.
   Chat: Groq = Llama 3.3 70B como motor principal nomeado (chave já guardada),
   reservas automáticas. Imagem: Nano Banana (fila 60s v26) -> Puter txt2img.
   Definições: estados claros (Nossa API local ativa; servidor sem URL é
   opcional, não é erro) + botão Render 1 toque. ☰ escondido nas Definições
   (v26) confirmado também aqui. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* Chat: com chave Groq, Llama 3.3 70B é o motor principal */
const cfg = load('sm_providers', {});
if (cfg.groqKey && cfg.provider !== 'groq' && !cfg.provider) { cfg.provider = 'groq'; save('sm_providers', cfg); }

/* Imagem reserva: se Nano Banana falhar (limite), Puter txt2img entra */
document.addEventListener('error', async e => {
  const img = e.target;
  if (!img || img.tagName !== 'IMG' || !img.dataset.smQueued || img.dataset.smPuter) return;
  img.dataset.smPuter = '1';
  const prompt = (img.alt || '').replace(/^Imagem gerada:\s*/i, '') ||
    (($('libPrompt') && $('libPrompt').value) || 'imagem');
  try {
    if (window.puter && puter.ai && puter.ai.txt2img) {
      const alt = await puter.ai.txt2img(prompt);
      alt.style.cssText = img.style.cssText || 'width:100%;border-radius:16px;display:block;margin-top:8px';
      alt.alt = 'Imagem gerada: ' + prompt;
      if (img.parentNode) img.parentNode.replaceChild(alt, img);
      if (window.__smAddToLibrary && alt.src) window.__smAddToLibrary(alt.src, prompt, 'chat (reserva)');
    }
  } catch (err) { /* mensagem honesta já mostrada pela fila v26 */ }
}, true);

/* Definições claras + Render 1 toque */
function clarify() {
  const sheet = $('settingsSheet'); if (!sheet) return;
  sheet.querySelectorAll('*').forEach(el => {
    if (el.children.length) return;
    const t = el.textContent.trim();
    if (t === 'Groq') el.textContent = 'Groq · Llama 3.3 70B (motor principal do chat)';
    if (t === 'Nossa API') el.textContent = 'Nossa API · motor local ativo ✅';
    if (/^(sem chave|sem URL)$/i.test(t) && /api/i.test(el.parentElement ? el.parentElement.textContent : '')) {
      el.textContent = 'servidor 24h opcional — sem URL (motor local ativo)';
    }
  });
  const card = $('smApiCard');
  if (card && !card.dataset.smRender) {
    card.dataset.smRender = '1';
    const a = document.createElement('a');
    a.href = 'https://render.com/deploy?repo=https://github.com/joao12gabrel/Space-Memory';
    a.target = '_blank'; a.rel = 'noopener'; a.className = 'btn';
    a.style.cssText = 'display:block;text-align:center;min-height:48px;line-height:48px;margin-top:10px;text-decoration:none';
    a.textContent = '🚀 Ligar servidor grátis no Render (1 toque)';
    card.appendChild(a);
    const p = document.createElement('p'); p.className = 'small';
    p.textContent = 'Abre o Render já com o nosso repo: é só entrares na tua conta e tocar Apply. Depois cola o URL em “URL da nossa API” — ela deteta sozinha. Não crio contas por ti.';
    card.appendChild(p);
  }
  /* ☰/⚙️ nunca por cima das Definições */
  if (sheet.classList.contains('open') && !document.body.classList.contains('sm-overlay-open')) document.body.classList.add('sm-overlay-open');
}
new MutationObserver(clarify).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
clarify();

/* Lições passo 1: chat e imagem bem feitos */
const lessons = load('sm_lessons', []);
[['chat Llama', 'Chat principal: Llama 3.3 70B via Groq quando há chave; respostas diretas em pt-PT, sem texto a mais, com memória e lições no contexto.'],
 ['imagem fiável', 'Imagem: respeitar fila de 60s do gerador grátis, nunca guardar placeholder/limite na galeria, reserva automática e mensagem honesta com contagem.']]
 .forEach(([theme, text]) => { if (!lessons.some(l => l.text === text)) lessons.unshift({ theme, text, at: new Date().toISOString() }); });
save('sm_lessons', lessons.slice(0, 60));

const st = $('status'); if (st) st.textContent = st.textContent.replace(/v\d+/, 'v27');
document.querySelectorAll('.small').forEach(el => { if (/· v\d+$/.test(el.textContent.trim())) el.textContent = '· v27'; });
if (window.SpaceMemoryAPI) window.SpaceMemoryAPI.version = 'v27';
})();
