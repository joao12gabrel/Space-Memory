// Verificador silencioso de código (v74): antes de mostrar a resposta,
// cada bloco de código é testado numa sandbox isolada (iframe sem acesso
// à app, sem rede da página, sem localStorage). HTML/JS executam de verdade;
// CSS é validado; outras linguagens têm verificação estática honesta.

import { scanUploadedCode } from './uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244
export interface CodeBlock {
  language: string;
  code: string;
}

export interface CodeCheckResult {
  language: string;
  status: 'ok' | 'error' | 'static-ok' | 'static-error' | 'skipped';
  detail: string;
}

export function extractCodeBlocks(content: string): CodeBlock[] {
  const blocks: CodeBlock[] = [];
  const regex = /```([a-zA-Z0-9_+#-]*)[ \t]*\r?\n([\s\S]*?)(?:```|$)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content || '')) !== null) {
    const code = (match[2] || '').replace(/\r?\n$/, '');
    if (code.trim()) blocks.push({ language: (match[1] || 'txt').toLowerCase(), code });
    if (!match[0].endsWith('```')) break;
  }
  if (blocks.length === 0 && /<!doctype html|<html[\s>]/i.test(content || '')) {
    blocks.push({ language: 'html', code: content });
  }
  return blocks;
}

export const sandboxMultiV411 = 'sandbox-multi-design-rapido-v411';
const RUNNABLE = new Set(['html', 'htm', 'javascript', 'js', 'mjs', 'cjs']);
const STATIC_ONLY = new Set(['java', 'c', 'cpp', 'c++', 'csharp', 'c#', 'php', 'ruby', 'rb', 'go', 'rust', 'rs', 'sql', 'bash', 'sh', 'kotlin', 'kt', 'swift', 'dart']);
export function normalizeCodeLanguage(lang: string): string {
  const l=(lang||'txt').toLowerCase();
  return ({py:'python',js:'javascript',mjs:'javascript',cjs:'javascript',ts:'typescript',tsx:'typescript',jsx:'javascript',htm:'html','c++':'cpp','c#':'csharp',rb:'ruby',rs:'rust',kt:'kotlin',sh:'bash'} as Record<string,string>)[l]||l;
}
export function auditDesign(code: string): string[] {
  const issues:string[]=[]; const c=code||'';
  if(/<html/i.test(c)&&!/name=["']viewport["']/i.test(c)) issues.push('sem viewport mobile');
  if(/<html/i.test(c)&&!/<title>[^<]{2,}<\/title>/i.test(c)) issues.push('sem título');
  if(/<button/i.test(c)&&!/(min-height|min-width|height|width|padding)\s*:\s*(4[8-9]|[5-9]\d|\d{3,})px/i.test(c)&&!/sm-touch-controls/.test(c)) issues.push('botões podem ser <48px');
  if(/width\s*:\s*(\d{3,})px/i.test(c)&&!/max-width\s*:\s*100%|width\s*:\s*100%|100vw|box-sizing\s*:\s*border-box/i.test(c)) issues.push('largura fixa pode transbordar no telemóvel');
  if(/<canvas/i.test(c)&&!/touch-action\s*:\s*none|pointerdown|touchstart/i.test(c)) issues.push('canvas sem toque/swipe');
  if(/<img/i.test(c)&&!/<img[^>]+alt=/i.test(c)) issues.push('imagem sem alt');
  // anti-IA genérico v411
  if(/linear-gradient\([^)]*(#667eea|#764ba2|#6366f1|#8b5cf6|purple|violet)/i.test(c)) issues.push('gradiente roxo genérico de IA');
  if(/font-family\s*:\s*['"]?(Inter|Roboto|Arial|system-ui)/i.test(c)&&!/--font|@font-face|fonts\.googleapis/i.test(c)) issues.push('tipografia genérica sem identidade');
  if(/border-radius\s*:\s*(999|50)%|border-radius\s*:\s*(2[4-9]|3\d)px/i.test(c)&&/box-shadow/i.test(c)&&/text-align\s*:\s*center/i.test(c)) issues.push('cartões arredondados+centrados genéricos');
  if(/<style/i.test(c)&&!/--(bg|surface|text|accent|space|radius)/.test(c)) issues.push('CSS sem variáveis de design');
  if(/<style/i.test(c)&&!/:focus-visible|:hover|:active/.test(c)) issues.push('CSS sem estados hover/focus/active');
  if(/animation|transition/i.test(c)&&!/prefers-reduced-motion/.test(c)) issues.push('animação sem prefers-reduced-motion');
  if(/<html/i.test(c)&&!/box-sizing\s*:\s*border-box/.test(c)) issues.push('CSS sem box-sizing:border-box');
  if(/<html/i.test(c)&&!/@media|clamp\(|min\(|max\(|vw|%/.test(c)) issues.push('sem CSS responsivo');
  return issues;
}
function pythonStatic(code:string):string|null{
  const lines=code.split(/\r?\n/);
  for(let i=0;i<lines.length;i++){const line=lines[i];
    if(/^\t+ +|^ +\t/.test(line)) return `Python: mistura tabs/espaços na linha ${i+1}.`;
    if(/^\s*(def|class|if|elif|else|for|while|try|except|finally|with)\b[^#]*[^:\s]\s*(#.*)?$/.test(line)&&!/\(\s*$/.test(line)) return `Python: falta ':' no bloco da linha ${i+1}.`;
    if(/^\s*print\s+[^(]/.test(line)) return `Python: print sem parênteses na linha ${i+1} (Python 3).`;
  }
  return null;
}
function stripTypescript(code:string):string{
  return code.replace(/^\s*import[\s\S]*?;\s*$/gm,'').replace(/^\s*export\s+/gm,'')
   .replace(/interface\s+\w+\s*\{[\s\S]*?\n\}/g,'').replace(/type\s+\w+\s*=\s*[^;]+;/g,'')
   .replace(/:\s*(string|number|boolean|any|unknown|void|never|object)(\[\])?(?=\s*[,)=;{])/g,'')
   .replace(/\s+as\s+[A-Za-z_$][\w$<>[\]]*/g,'');
}
function staticLanguageCheck(lang:string,code:string):string|null{
  if(lang==='sql'&&!/\b(select|insert|update|delete|create|alter|drop)\b/i.test(code)) return 'SQL: sem comando SQL reconhecível.';
  if(lang==='java'&&!/class\s+\w+/.test(code)) return 'Java: falta class.';
  if((lang==='c'||lang==='cpp')&&!/\bmain\s*\(/.test(code)&&!/#include/.test(code)) return `${lang}: falta main/include.`;
  if(lang==='go'&&!/package\s+\w+/.test(code)) return 'Go: falta package.';
  if(lang==='rust'&&!/fn\s+\w+\s*\(/.test(code)) return 'Rust: falta fn.';
  if(lang==='php'&&!/^\s*<\?php/.test(code)) return 'PHP: falta <?php.';
  if(lang==='bash'&&/\brm\s+-rf\s+\/(\s|$)/.test(code)) return 'Bash: comando destrutivo bloqueado.';
  return null;
}
async function runPythonPyodide(code:string):Promise<{ok:boolean;detail:string;ran:boolean}>{
  if(typeof Worker==='undefined'||typeof document==='undefined') return {ok:true,ran:false,detail:'estrutura Python OK; Pyodide só no browser'};
  if(/\b(input|open|socket|requests|urllib|subprocess|os\.system|eval|exec|__import__)\b/.test(code)) return {ok:true,ran:false,detail:'estrutura Python OK; não executado (input/rede/ficheiros/sistema)'};
  const src=`importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');(async()=>{try{const py=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'});let out='';py.setStdout({batched:s=>out+=s+'\\n'});py.setStderr({batched:s=>out+=s+'\\n'});await py.runPythonAsync(${JSON.stringify(code)});postMessage({ok:true,detail:'Python executou em Pyodide isolado'+(out.trim()?': '+out.trim().slice(0,160):'')});}catch(e){postMessage({ok:false,detail:'Python: '+String(e&&e.message||e).slice(0,300)});}})();`;
  return new Promise(resolve=>{let url='';let worker:Worker|null=null;let settled=false;
    const finish=(ok:boolean,detail:string,ran:boolean)=>{if(settled)return;settled=true;try{worker?.terminate()}catch{} if(url)URL.revokeObjectURL(url);resolve({ok,detail,ran});};
    try{url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));worker=new Worker(url);}catch(e){finish(true,'estrutura Python OK; Pyodide indisponível',false);return;}
    worker.onmessage=(ev:MessageEvent)=>finish(!!ev.data?.ok,String(ev.data?.detail||'Python executou'),true);
    worker.onerror=()=>finish(true,'estrutura Python OK; Pyodide não arrancou (rede/CDN)',false);
    setTimeout(()=>finish(true,'estrutura Python OK; Pyodide excedeu 9s na 1ª carga — não confirmado por execução',false),9000);
  });
}
export function validateSandboxMultiV411():boolean{
  return normalizeCodeLanguage('py')==='python'&&normalizeCodeLanguage('c++')==='cpp'
   &&auditDesign('<html><body><canvas></canvas></body></html>').length>=2
   &&auditDesign('<html><head><title>Snake</title><meta name="viewport" content="width=device-width"><style>*{box-sizing:border-box}:root{--bg:#07111f;--accent:#22d3ee}body{width:100%}button{min-height:52px}button:focus-visible{outline:2px solid var(--accent)}canvas{touch-action:none}@media(max-width:600px){body{padding:12px}}</style></head><body><canvas></canvas><button>↑</button></body></html>').length===0
   &&!!pythonStatic('def f()\n print(1)')&&!pythonStatic('def f():\n    print(1)')
   &&stripTypescript('const x: number = 1;').includes('const x = 1');
}

function staticBalanceCheck(code: string): string | null {
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const stack: string[] = [];
  let quote: string | null = null;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '(' || ch === '[' || ch === '{') stack.push(ch);
    else if (pairs[ch]) {
      if (stack.pop() !== pairs[ch]) return `Parêntese/chaveta a fechar sem abrir: "${ch}" (posição ${i}).`;
    }
  }
  if (quote) return 'Aspas por fechar.';
  if (stack.length) return `Faltam fechar: ${stack.join(' ')}`;
  return null;
}

// v207: JS puro corre em Worker terminável (while(true) não congela a app);
// JS com DOM/canvas continua em iframe sandbox (precisa de documento).
function runJsInWorker(code: string, timeoutMs = 2000): Promise<{ ok: boolean; detail: string }> {
  return new Promise((resolve) => {
    if (typeof Worker === 'undefined') { resolve({ ok: false, detail: 'Worker indisponível — JS não executado' }); return; }
    const src = 'try{\n' + code + '\n;postMessage({ok:true});}catch(e){postMessage({ok:false,detail:String(e&&e.message||e).slice(0,300)});}'; // v242 sem eval
    let url = ''; let worker: Worker | null = null; let settled = false;
    const finish = (ok: boolean, detail: string) => {
      if (settled) return; settled = true;
      try { worker?.terminate(); } catch { /* morto */ }
      if (url) URL.revokeObjectURL(url);
      resolve({ ok, detail });
    };
    try {
      url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (e) { finish(false, `sandbox Worker falhou: ${String((e as Error)?.message || e)}`); return; }
    worker.onmessage = (ev: MessageEvent) => finish(!!ev.data?.ok, ev.data?.ok ? 'executou sem erros (Worker)' : String(ev.data?.detail || 'erro de execução'));
    worker.onerror = (ev) => finish(false, `Erro na sandbox: ${String((ev as ErrorEvent).message || 'desconhecido').slice(0, 240)}`);
    setTimeout(() => finish(false, 'sandbox excedeu o tempo e foi terminada (loop infinito? timeout não é sucesso)'), timeoutMs);
    // codigo ja vai no blob do worker isolado
  });
}

function runInSandbox(html: string, timeoutMs = 3000): Promise<{ ok: boolean; detail: string }> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve({ ok: false, detail: 'sem DOM para sandbox' });
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:-10px;top:-10px;';
    const token = `smv-${Math.random().toString(36).slice(2)}`;
    let settled = false;
    const finish = (ok: boolean, detail: string) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('message', onMessage);
      iframe.remove();
      resolve({ ok, detail });
    };
    const onMessage = (ev: MessageEvent) => {
      const data = ev.data as { token?: string; type?: string; message?: string } | null;
      if (!data || data.token !== token) return;
      if (data.type === 'error') finish(false, String(data.message || 'erro de execução').slice(0, 300));
      else if (data.type === 'done') finish(true, 'executou sem erros');
    };
    window.addEventListener('message', onMessage);
    const harness = `<script>
      window.addEventListener('error',function(e){parent.postMessage({token:${JSON.stringify(token)},type:'error',message:(e.message||'erro')+' (linha '+(e.lineno||'?')+')'},'*');});
      window.addEventListener('unhandledrejection',function(e){parent.postMessage({token:${JSON.stringify(token)},type:'error',message:'Promise rejeitada: '+String(e.reason&&e.reason.message||e.reason)},'*');});
    <\/script>`;
    const done = `<script>setTimeout(function(){
      try{
        ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].forEach(function(key){
          ['keydown','keyup'].forEach(function(type){
            var ev;try{ev=new KeyboardEvent(type,{key:key,code:key,bubbles:true,cancelable:true});}catch(e){ev=document.createEvent('Event');ev.initEvent(type,true,true);ev.key=key;ev.code=key;}
            document.dispatchEvent(ev);window.dispatchEvent(ev);
            var c=document.querySelector('canvas');if(c)c.dispatchEvent(ev);
          });
        });
        document.querySelectorAll('button').forEach(function(b){try{b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'touch'}));}catch(e){} try{b.click();}catch(e){}});
        var target=document.querySelector('canvas')||document.body;
        ['touchstart','touchend'].forEach(function(type){try{var t=new Touch({identifier:1,target:target,clientX:type==='touchstart'?40:110,clientY:80});target.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchstart'?[t]:[],changedTouches:[t]}));}catch(e){}});
      }catch(e){parent.postMessage({token:${JSON.stringify(token)},type:'error',message:'Interação teclado/toque falhou: '+(e&&e.message||e)},'*');return;}
      setTimeout(function(){parent.postMessage({token:${JSON.stringify(token)},type:'done'},'*');},180);
    },280);<\/script>`;
    let doc = html;
    if (/<head[\s>]/i.test(doc)) doc = doc.replace(/<head[^>]*>/i, (m) => m + harness);
    else doc = harness + doc;
    doc += done;
    iframe.srcdoc = doc;
    document.body.appendChild(iframe);
    setTimeout(() => finish(false, 'sandbox não confirmou execução no tempo de teste (iframe removido; timeout não é sucesso)'), timeoutMs);
  });
}

export interface VerifyOptions { requireTouchControls?: boolean }

export async function verifyCodeBlock(block: CodeBlock, options: VerifyOptions = {}): Promise<CodeCheckResult> {
  const lang = normalizeCodeLanguage(block.language);
  if (['javascript','typescript','python','html','bash','php'].includes(lang)) {
    const scan = scanUploadedCode(`codigo.${lang==='python'?'py':lang==='javascript'?'js':lang==='typescript'?'ts':lang}`, block.code); // v244 scan antes da sandbox
    if (!scan.ok) return { language: lang, status: 'error', detail: scan.reason + ' Sandbox nem arrancou.' };
  }
  const balance = staticBalanceCheck(block.code);
  if (lang === 'css') {
    if (balance) return { language: lang, status: 'static-error', detail: balance };
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(block.code);
      return { language: lang, status: 'ok', detail: 'CSS válido' };
    } catch (err) {
      return { language: lang, status: 'error', detail: String((err as Error)?.message || err).slice(0, 200) };
    }
  }
  if (lang === 'json') {
    try { JSON.parse(block.code); return { language: lang, status: 'ok', detail: 'JSON válido (parse real)' }; }
    catch (err) { return { language: lang, status: 'error', detail: `JSON inválido: ${String((err as Error)?.message || err).slice(0,200)}` }; }
  }
  if (lang === 'python') {
    const err = balance || pythonStatic(block.code);
    if (err) return { language: lang, status: 'static-error', detail: err };
    const run = await runPythonPyodide(block.code);
    return { language: lang, status: run.ran ? (run.ok ? 'ok' : 'error') : 'static-ok', detail: run.detail };
  }
  if (lang === 'typescript') {
    if (balance) return { language: lang, status: 'static-error', detail: balance };
    if (/<[A-Z][\w.]*[\s>]/.test(block.code)) return { language: lang, status: 'static-ok', detail: 'TSX/JSX: estrutura OK; componente não executado sem bundler' };
    const run = await runJsInWorker(stripTypescript(block.code));
    return { language: lang, status: run.ok ? 'ok' : /indisponível/.test(run.detail) ? 'static-ok' : 'error', detail: `TypeScript simples convertido e ${run.detail}` };
  }
  if (RUNNABLE.has(lang)) {
    // v242: sintaxe/execucao so no Worker/iframe sandbox, sem eval na app.
    if (options.requireTouchControls && (lang === 'html' || lang === 'htm') && !(/sm-touch-controls|touchstart|touchend|pointerdown|ontouch/i.test(block.code) || (/<button\b/i.test(block.code) && /(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|↑|↓|←|→)/i.test(block.code)))) {
      return { language: lang, status: 'error', detail: 'Sem controlos táteis para telemóvel: só teclado/setas não chega; adiciona botões no ecrã e/ou swipe.' };
    }
    const needsDom = lang === 'html' || lang === 'htm'
      || /\b(document|window|canvas|localStorage|navigator|requestAnimationFrame|addEventListener)\b/.test(block.code);
    if (!needsDom) {
      const run = await runJsInWorker(block.code);
      return { language: lang, status: run.ok ? 'ok' : 'error', detail: run.detail };
    }
    const html = lang === 'html' || lang === 'htm'
      ? block.code
      : `<!doctype html><html><body><script>\n${block.code.replace(/<\/script>/gi, '<\\/script>')}\n<\/script></body></html>`;
    const run = await runInSandbox(html);
    const design = auditDesign(html);
    return { language: lang, status: run.ok ? 'ok' : 'error', detail: design.length ? `${run.detail}; design: ${design.join(', ')}` : `${run.detail}; design mobile OK` };
  }
  if (STATIC_ONLY.has(lang)) {
    const err = balance || staticLanguageCheck(lang, block.code);
    return err
      ? { language: lang, status: 'static-error', detail: err }
      : { language: lang, status: 'static-ok', detail: `${lang}: estrutura verificada (sem compilador desta linguagem no browser; não fingimos execução)` };
  }
  return { language: lang, status: 'skipped', detail: 'sem verificador para esta linguagem' };
}

export async function verifyAnswerCode(content: string, options: VerifyOptions = {}): Promise<CodeCheckResult[]> {
  const blocks = extractCodeBlocks(content).slice(0, 3);
  return Promise.all(blocks.map((block) => verifyCodeBlock(block, options))); // v411 paralelo = rápido
}

export function codeErrors(results: CodeCheckResult[]): CodeCheckResult[] {
  return results.filter((r) => r.status === 'error' || r.status === 'static-error');
}
