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
