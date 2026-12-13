/* Space Memory v45 — espera estilo chatbot (pedido do Joao):
   bolha "A pensar…" com mascote, pontos animados e brilho suave.
   Sem jargão de servidor/rota. Feedback e Ouvir só depois da resposta.
   Etapas calmas só se demorar (v6 muda o texto). */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

document.querySelectorAll('#statusBtn .small').forEach(el => {
  if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
});
const st0 = $('status');
if (st0 && /servidor|rota direta/i.test(st0.textContent)) st0.textContent = 'IA ligada';

const css = document.createElement('style');
css.textContent = [
  '.msg.assistant.smThinking{position:relative;overflow:hidden;color:#d8e8c8;padding-left:52px;min-height:54px;display:flex;align-items:center;flex-wrap:wrap;gap:2px}',
  '.msg.assistant.smThinking::before{content:"🤖";position:absolute;left:12px;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#2c4a16,#16260c);border:1px solid #496b2d;display:flex;align-items:center;justify-content:center;font-size:17px;animation:smBob 1.6s ease-in-out infinite}',
  '.msg.assistant.smThinking::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(166,247,80,.07) 50%,transparent 70%);transform:translateX(-100%);animation:smShimmer 1.8s ease-in-out infinite;pointer-events:none}',
  '@keyframes smBob{0%,100%{transform:translateY(-54%)}50%{transform:translateY(-42%)}}',
  '@keyframes smShimmer{to{transform:translateX(100%)}}',
  '.smThinkDots{display:inline-flex;gap:4px;margin-left:8px;vertical-align:middle}',
  '.smThinkDots i{width:7px;height:7px;border-radius:50%;background:var(--lime,#a6f750);opacity:.25;animation:smDot 1.2s ease-in-out infinite}',
  '.smThinkDots i:nth-child(2){animation-delay:.18s}.smThinkDots i:nth-child(3){animation-delay:.36s}',
  '@keyframes smDot{0%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-4px)}}',
  /* nada de feedback/ouvir/copiar enquanto pensa */
  '.msg.assistant.smThinking .feedback,.msg.assistant.smThinking .msgCopy,.msg.assistant.smThinking button.chip,.msg.assistant.smThinking br{display:none!important}',
  '@media (prefers-reduced-motion:reduce){.msg.assistant.smThinking::before,.msg.assistant.smThinking::after,.smThinkDots i{animation:none}}'
].join('\n');
document.head.appendChild(css);

const THINKING = /^(A pensar|A preparar a resposta|Ainda a trabalhar nisto|Quase lá|A gerar a imagem|A pesquisar na internet|A guardar essa referência|A pesquisar…|⏳)/;
function decorate(msg) {
  if (!msg || !msg.classList || !msg.classList.contains('assistant')) return;
  const text = (msg.firstChild && msg.firstChild.nodeType === 3)
    ? msg.firstChild.textContent.trim() : msg.textContent.trim();
  if (THINKING.test(text)) {
    if (!msg.classList.contains('smThinking')) msg.classList.add('smThinking');
    if (!msg.querySelector('.smThinkDots')) {
      const d = document.createElement('span');
      d.className = 'smThinkDots'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<i></i><i></i><i></i>';
      const fb = msg.querySelector('.feedback');
      if (fb) msg.insertBefore(d, fb); else msg.appendChild(d);
    }
  } else if (msg.classList.contains('smThinking')) {
    msg.classList.remove('smThinking');
    const d = msg.querySelector('.smThinkDots'); if (d) d.remove();
  }
}
function scan() { document.querySelectorAll('#messages .msg.assistant').forEach(decorate); }
const box = $('messages');
if (box) new MutationObserver(scan).observe(box, { childList: true, subtree: true, characterData: true });
scan();

/* ensino v45 */
try {
  if (localStorage.getItem('sm_curriculum_v45') !== '1') {
    const lesson = 'Espera estilo chatbot: enquanto penso mostro só "A pensar…" com mascote e pontos animados, etapas calmas se demorar, nunca jargão de servidor/rota nem botões de feedback antes da resposta. Tarefas complicadas/código: Groq responde já, Nemotron/OpenRouter entram em corrida se demorar, timeout longo e retry com contexto curto — nunca bolha presa.';
    ['sm_learnings', 'sm_harness_lessons'].forEach(k => {
      const arr = load(k, []);
      if (!arr.some(l => String(l.text || l) === lesson)) {
        arr.unshift({ text: lesson, source: 'currículo v45', at: new Date().toISOString() });
        save(k, arr.slice(0, 90));
      }
    });
    localStorage.setItem('sm_curriculum_v45', '1');
  }
} catch (e) {}
window.__smThinkingScan = scan;
})();
