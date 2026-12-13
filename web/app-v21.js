/* Space Memory v21 — passagem profunda (pedido do Joao 2026-12-13):
   - Tipografia menor e responsiva: topo, meio e todo o lado; qualquer aparelho
     (telemóvel pequeno/grande, tablet, desktop) sem overflow.
   - Ensino: currículo de lições gerais (sem factos pessoais inventados) que
     entra mesmo no contexto do modelo (sm_learnings + Harness).
   - Estudo autónomo diário por temas rotativos com pesquisa real e fontes,
     para a IA não ficar parada (só APIs públicas, sem scraping/paywalls).
   - Robustez: botão Nova conversa garantido; versão v21 consistente. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

document.querySelectorAll('.small').forEach(el => {
  if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
});

/* ---------- Tipografia + responsivo ---------- */
const css = document.createElement('style');
css.textContent = `
html{font-size:15px;-webkit-text-size-adjust:100%}
body{font-size:15px;line-height:1.45;overflow-x:hidden}
img,canvas,video,svg{max-width:100%}
header{padding:14px 56px 4px}
.mascot{width:clamp(56px,18vw,84px);height:clamp(56px,18vw,84px)}
h1{font-size:clamp(20px,6vw,26px);margin:4px 0 3px;line-height:1.15}
body:not([data-tab="chat"]) header{padding:8px 48px 0}
body:not([data-tab="chat"]) .mascot{width:44px;height:44px}
body:not([data-tab="chat"]) h1{font-size:19px;margin:1px 0}
.sub{font-size:12px;padding:4px 10px;max-width:92vw;white-space:normal;text-align:center}
main{padding:6px 12px 200px}
.card{border-radius:18px;padding:14px;margin:10px 0}
.hero h2{font-size:19px;margin:0 0 5px;line-height:1.25}
.hero p{font-size:14px;line-height:1.45}
.card h3{font-size:15px}
.studioHead h2{font-size:19px}
.big{font-size:22px}
.msg{font-size:15px;line-height:1.45;padding:10px 13px;border-radius:18px;max-width:92%}
.chip{font-size:13px;padding:8px 11px;min-height:40px}
.chips{gap:7px;margin-top:10px}
nav{padding:5px 8px calc(5px + env(safe-area-inset-bottom))}
nav button{font-size:12.5px;padding:5px 2px;min-height:48px}
nav button .ico{font-size:18px}
#composer{bottom:62px;padding:8px 10px}
#text{min-height:46px;padding:11px 14px;font-size:16px;border-radius:23px}
.icon{width:46px;height:46px;font-size:18px}
.btn{padding:11px 14px;border-radius:14px;font-size:15px;min-height:46px}
input,select,textarea{font-size:16px;padding:11px 12px;border-radius:12px}
.createBar input{padding:11px 14px}
.createBar .btn{padding:0 16px}
.styleChips button{padding:7px 12px;font-size:13px;min-height:38px}
.libCard .cap{padding:7px 9px}
.libCard .cap b{font-size:12.5px}
.thumb .art{height:60px;font-size:26px}
.thumb img{height:60px}
.small{font-size:12px;line-height:1.45}
pre{font-size:13px;padding:11px}
.feedback button{font-size:16px}
button,a{touch-action:manipulation}
@media(max-width:380px){
  html{font-size:14.5px}
  main{padding-left:9px;padding-right:9px}
  .card{padding:12px}
  .chips{grid-template-columns:1fr}
  .actions,.layers{grid-template-columns:1fr}
  .msg{max-width:96%}
  header{padding-left:44px;padding-right:44px}
}
@media(min-width:700px){
  main{max-width:860px}
  #composerRow,.hint{max-width:860px}
  .libGrid{columns:3}
  .gallery{grid-template-columns:repeat(4,1fr)}
  .chips{grid-template-columns:repeat(3,1fr)}
}
@media(min-width:1100px){
  main{max-width:980px}
  #composerRow,.hint{max-width:980px}
  .libGrid{columns:4}
}`;
document.head.appendChild(css);

/* ---------- Currículo de ensino (lições gerais, sem inventar factos pessoais) ---------- */
const CURRICULUM = [
  'Comunicação: responder em português europeu natural, direto e caloroso; frases curtas; sem clichés nem linguagem de robô.',
  'Honestidade: nunca inventar factos, fontes ou capacidades; se não souber ou não houver fonte, dizer claramente e oferecer alternativa.',
  'Pesquisa: para factos atuais ou verificáveis, pesquisar na internet, citar fontes com links e data de consulta, e distinguir facto de opinião.',
  'Memória: guardar só o que o utilizador pedir ou confirmar; usar memórias guardadas com naturalidade, sem as recitar como lista.',
  'Feedback: quando o utilizador disser que algo ficou bom ou mau, registar a lição concreta (o quê e porquê) e aplicá-la nas próximas criações.',
  'Imagem — prompt: descrever sujeito, ação, cenário, luz, estilo e formato; manter contexto e identidade quando melhorar uma imagem existente.',
  'Imagem — crítica: avaliar composição, luz, anatomia (mãos/dedos), texto legível, coerência e qualidade; dizer pontos bons, pontos maus e como corrigir sem mudar o tema.',
  'Imagem — camadas: fundo, assunto, texto e desenho são editáveis em separado; remover texto/objeto é aproximação no aparelho, perfeito pede GPU.',
  'Vídeo/Reels: gancho nos primeiros 2 segundos, um conflito por episódio, tensão → pico → cliffhanger, reações contidas, cortes secos, nunca esticar clips.',
  'Vídeo — continuidade: manter personagens, roupa, lugar e voz consistentes entre cenas; imagens em sincronia com o que está a ser dito.',
  'Marketing de criador: mostrar prova real do trabalho, título limpo por projeto, sem legendas sobrepostas, chamada para ação só no fim.',
  'Voz: narração natural e pausada em pt-PT; clonagem de voz corre em PC/Kaggle com motores de licença livre, nunca fingir no browser.',
  'Treino: lições e feedback alimentam o Harness e as exportações DSPy/Unsloth/Axolotl; treino de pesos corre no Kaggle gratuito.',
  'Limites: vídeo gerado fica em fila Wan/Kaggle; serviços gratuitos têm quotas — usar reservas e avisar com honestidade quando falharem.'
];
(function seedCurriculum() {
  if (localStorage.getItem('sm_curriculum_v21') === '1') return;
  const learn = load('sm_learnings', []);
  const seen = new Set(learn.map(l => String(l.text || l)));
  CURRICULUM.forEach(t => {
    if (!seen.has(t)) { learn.push({ text: t, at: new Date().toISOString(), source: 'currículo v21' }); seen.add(t); }
  });
  save('sm_learnings', learn.slice(-60));
  const harness = load('sm_harness_lessons', []);
  const hseen = new Set(harness.map(l => String(l.text || l)));
  CURRICULUM.forEach(t => {
    if (!hseen.has(t)) harness.unshift({ text: t, source: 'currículo v21', at: new Date().toISOString() });
  });
  save('sm_harness_lessons', harness.slice(0, 90));
  localStorage.setItem('sm_curriculum_v21', '1');
})();

/* ---------- Estudo autónomo diário (não ficar parada) ---------- */
const STUDY_THEMES = [
  'edição de vídeo vertical para redes sociais',
  'storytelling visual em vídeos curtos',
  'composição fotográfica regra dos terços',
  'prompt engineering para geração de imagem',
  'animação stickman viral',
  'marketing de conteúdo para criadores',
  'inteligência artificial generativa',
  'design de interfaces móveis'
];
async function dailyStudy() {
  if (localStorage.getItem('sm_study_auto') === '0') return; /* ligado por omissão; botão desliga */
  const today = new Date().toISOString().slice(0, 10);
  if (localStorage.getItem('sm_study_day') === today) return;
  if (typeof window.__smSearchWeb !== 'function') return;
  const day = Math.floor(Date.now() / 86400000);
  const theme = STUDY_THEMES[day % STUDY_THEMES.length];
  try {
    const r = await window.__smSearchWeb(theme);
    if (r && r.sources && r.sources.length) {
      localStorage.setItem('sm_study_day', today);
      localStorage.setItem('sm_last_learn', JSON.stringify({ theme, at: new Date().toISOString() }));
    }
  } catch (e) { /* tenta amanhã; sem fingir */ }
}
setTimeout(dailyStudy, 4000);
window.smDailyStudy = dailyStudy;

/* ---------- Robustez: Nova conversa garantida ---------- */
(function ensureNewChat() {
  if ($('sm-new-chat')) return;
  const chat = $('chat'); if (!chat) return;
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'sm-new-chat'; b.className = 'chip';
  b.textContent = '🆕 Nova conversa';
  b.onclick = () => {
    localStorage.removeItem('sm_chat_v6');
    const msgs = $('messages'); if (msgs) msgs.innerHTML = '';
  };
  chat.prepend(b);
})();
})();
