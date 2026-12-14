// Anti-loop de correção (v80): quando o utilizador diz que o código anterior
// não funciona, a nova resposta tem de ser materialmente diferente, usar o
// código/erro anteriores e, em jogos mobile, trazer controlos táteis reais.
import { extractCodeBlocks } from './codeVerifier';

const CORRECTION_RE = /\b(n[ãa]o funciona|n[ãa]o deu|continua (igual|a dar erro|sem funcionar)|mesmo erro|corrige|corrigir|arranja|conserta|bug|erro|falha|teclado|setas|telem[óo]vel|mobile|touch|t[áa]til|bot[õo]es|controlos?)\b/i;
const MOBILE_RE = /\b(telem[óo]vel|mobile|touch|t[áa]til|teclado|setas|bot[õo]es|controlos?|swipe|deslizar)\b/i;

export function isCodeCorrectionRequest(prompt: string, hasPreviousCode: boolean): boolean {
  return hasPreviousCode && CORRECTION_RE.test(prompt || '');
}

export function needsTouchControls(prompt: string, code = ''): boolean {
  return MOBILE_RE.test(prompt || '') || (/keydown|Arrow(Up|Down|Left|Right)|key(Code)?\s*[:=]/i.test(code) && /\b(jogo|game|snake|cobra)\b/i.test(`${prompt}\n${code.slice(0, 2000)}`));
}

export function hasTouchControls(code: string): boolean {
  return /sm-touch-controls|touchstart|touchend|pointerdown|ontouch|addEventListener\(['"](?:touch|pointer)/i.test(code || '')
    || (/<button\b/i.test(code || '') && /(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|↑|↓|←|→|cima|baixo|esquerda|direita)/i.test(code || ''));
}

function tokens(text: string): Set<string> {
  return new Set((text || '').toLowerCase().replace(/[^a-z0-9_à-ÿ]+/gi, ' ').split(/\s+/).filter((t) => t.length > 1));
}

export function answerSimilarity(a: string, b: string): number {
  const codeA = extractCodeBlocks(a).map((x) => x.code).join('\n');
  const codeB = extractCodeBlocks(b).map((x) => x.code).join('\n');
  const left = tokens(codeA || a);
  const right = tokens(codeB || b);
  if (!left.size || !right.size) return 0;
  let common = 0;
  left.forEach((t) => { if (right.has(t)) common++; });
  return common / Math.max(left.size, right.size);
}

export function isRepeatedAnswer(previous: string, next: string, requireTouch = false): boolean {
  if (!previous.trim() || !next.trim()) return false;
  const nextCode = extractCodeBlocks(next).map((x) => x.code).join('\n');
  if (requireTouch && nextCode && !hasTouchControls(nextCode)) return true;
  return answerSimilarity(previous, next) >= 0.92;
}

const TOUCH_PATCH = `
<style>
#sm-touch-controls{position:fixed;right:14px;bottom:14px;z-index:99999;display:grid;grid-template-columns:52px 52px 52px;grid-template-rows:52px 52px 52px;gap:6px;touch-action:none;user-select:none;-webkit-user-select:none}
#sm-touch-controls button{border:1px solid rgba(255,255,255,.35);border-radius:16px;background:rgba(10,20,16,.72);color:#fff;font-size:24px;touch-action:none}
#sm-touch-controls button:active{background:rgba(16,185,129,.85)}
#sm-touch-up{grid-column:2}#sm-touch-left{grid-column:1;grid-row:2}#sm-touch-down{grid-column:2;grid-row:2}#sm-touch-right{grid-column:3;grid-row:2}
</style>
<div id="sm-touch-controls" aria-label="Controlos táteis">
<button id="sm-touch-up" type="button" aria-label="Cima">↑</button>
<button id="sm-touch-left" type="button" aria-label="Esquerda">←</button>
<button id="sm-touch-down" type="button" aria-label="Baixo">↓</button>
<button id="sm-touch-right" type="button" aria-label="Direita">→</button>
</div>
<script>
(function(){
  var keys={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
  function send(name){
    ['keydown','keyup'].forEach(function(type){
      var ev;
      try{ev=new KeyboardEvent(type,{key:keys[name],code:keys[name],bubbles:true,cancelable:true});}
      catch(e){ev=document.createEvent('Event');ev.initEvent(type,true,true);ev.key=keys[name];ev.code=keys[name];}
      document.dispatchEvent(ev);window.dispatchEvent(ev);
      var target=document.querySelector('canvas');if(target)target.dispatchEvent(ev);
    });
  }
  [['sm-touch-up','up'],['sm-touch-down','down'],['sm-touch-left','left'],['sm-touch-right','right']].forEach(function(pair){
    var el=document.getElementById(pair[0]);if(!el)return;
    var handler=function(e){e.preventDefault();e.stopPropagation();send(pair[1]);};
    el.addEventListener('pointerdown',handler,{passive:false});
    el.addEventListener('touchstart',handler,{passive:false});
    el.addEventListener('click',handler);
  });
  var sx=0,sy=0;
  document.addEventListener('touchstart',function(e){if(e.touches&&e.touches[0]){sx=e.touches[0].clientX;sy=e.touches[0].clientY;}},{passive:true});
  document.addEventListener('touchend',function(e){
    var t=e.changedTouches&&e.changedTouches[0];if(!t)return;
    var dx=t.clientX-sx,dy=t.clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
    send(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  },{passive:true});
})();
</script>`;

export function injectMobileTouchControls(answer: string): string {
  const blocks = extractCodeBlocks(answer);
  const html = blocks.find((b) => ['html', 'htm'].includes(b.language));
  if (!html || hasTouchControls(html.code)) return answer;
  const patched = /<\/body>/i.test(html.code)
    ? html.code.replace(/<\/body>/i, `${TOUCH_PATCH}\n</body>`)
    : `${html.code}\n${TOUCH_PATCH}`;
  return answer.replace(html.code, patched);
}

export function styleFingerprint(text: string): { title: string; colors: string[]; headings: string[] } {
  const title = (text.match(/<title>([^<]+)<\/title>/i)?.[1] || text.match(/^#\s+(.+)$/m)?.[1] || '').trim().toLowerCase();
  const colors = Array.from(new Set((text.match(/#[0-9a-f]{3,8}\b/gi) || []).map((c) => c.toLowerCase()))).slice(0, 12);
  const headings = Array.from(text.matchAll(/<h[12][^>]*>([^<]+)<\/h[12]>/gi)).map((m) => m[1].trim().toLowerCase()).filter(Boolean).slice(0, 6);
  return { title, colors, headings };
}

export function noveltyIssues(previous: string, next: string): string[] {
  if (!previous.trim() || !next.trim()) return [];
  const a = styleFingerprint(previous);
  const b = styleFingerprint(next);
  const issues: string[] = [];
  if (a.title && a.title === b.title) issues.push(`mesmo título (“${b.title}”)`);
  const sharedColors = a.colors.filter((c) => b.colors.includes(c));
  if (sharedColors.length >= 3) issues.push(`mesma paleta (${sharedColors.slice(0, 4).join(', ')})`);
  const sharedHeadings = a.headings.filter((h) => b.headings.includes(h));
  if (sharedHeadings.length >= 2) issues.push('mesmos títulos/textos de ecrã');
  if (answerSimilarity(previous, next) >= 0.88) issues.push('texto/código demasiado parecidos com a versão anterior');
  return issues;
}

const RESTYLES = [
  { name: 'Snake Neon Touch', bg: '#07111f', accent: '#22d3ee', accent2: '#a78bfa', font: 'Verdana, sans-serif', radius: '22px' },
  { name: 'Snake Arcade Solar', bg: '#1c1005', accent: '#f59e0b', accent2: '#ef4444', font: 'Georgia, serif', radius: '8px' },
  { name: 'Snake Jardim Digital', bg: '#06170f', accent: '#34d399', accent2: '#facc15', font: 'Trebuchet MS, sans-serif', radius: '28px' },
  { name: 'Snake Noite Elétrica', bg: '#12071f', accent: '#e879f9', accent2: '#38bdf8', font: 'Courier New, monospace', radius: '14px' },
];

export function restyleAnswer(answer: string, seedText = ''): string {
  const blocks = extractCodeBlocks(answer);
  const html = blocks.find((b) => ['html', 'htm'].includes(b.language));
  if (!html) return answer;
  let hash = 0;
  for (const ch of `${seedText}|${html.code.slice(0, 500)}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const style = RESTYLES[hash % RESTYLES.length];
  let code = html.code
    .replace(/Snake\s+T[áa]tico/gi, style.name)
    .replace(/<title>[^<]*<\/title>/i, `<title>${style.name}</title>`);
  const css = `<style>body{background:radial-gradient(circle at top,${style.accent2}33,${style.bg} 62%)!important;color:#f8fafc!important;font-family:${style.font}!important}canvas{border:3px solid ${style.accent}!important;border-radius:${style.radius}!important;box-shadow:0 0 28px ${style.accent}66!important}button{border-radius:${style.radius}!important}h1,h2{color:${style.accent}!important;letter-spacing:.04em}</style>`;
  code = /<\/head>/i.test(code) ? code.replace(/<\/head>/i, `${css}</head>`) : `${css}\n${code}`;
  // v89: o título repetido também pode estar fora do código (heading markdown
  // da explicação). Variar a resposta inteira, não só o bloco HTML.
  return answer
    .replace(html.code, code)
    .replace(/Snake\s+T[áa]tico/gi, style.name);
}
