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
  const regex = /```([a-zA-Z0-9_-]*)[ \t]*\r?\n([\s\S]*?)(?:```|$)/g;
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

const RUNNABLE = new Set(['html', 'htm', 'javascript', 'js', 'mjs']);
const STATIC_ONLY = new Set(['python', 'py', 'java', 'c', 'cpp', 'csharp', 'php', 'ruby', 'go', 'rust', 'sql', 'bash', 'sh', 'typescript', 'ts', 'tsx', 'jsx']);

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
function runJsInWorker(code: string, timeoutMs = 3000): Promise<{ ok: boolean; detail: string }> {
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

function runInSandbox(html: string, timeoutMs = 4500): Promise<{ ok: boolean; detail: string }> {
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
      setTimeout(function(){parent.postMessage({token:${JSON.stringify(token)},type:'done'},'*');},350);
    },650);<\/script>`;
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
  const lang = block.language;
  if (['javascript','js','mjs','typescript','ts','tsx','jsx','python','py','html','htm'].includes(lang)) {
    const scan = scanUploadedCode(`codigo.${lang}`, block.code); // v244 scan antes da sandbox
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
    return { language: lang, status: run.ok ? 'ok' : 'error', detail: run.detail };
  }
  if (STATIC_ONLY.has(lang)) {
    return balance
      ? { language: lang, status: 'static-error', detail: balance }
      : { language: lang, status: 'static-ok', detail: 'estrutura OK; Python não executa na app/servidor — só análise/sandbox isolada' };
  }
  return { language: lang, status: 'skipped', detail: 'sem verificador para esta linguagem' };
}

export async function verifyAnswerCode(content: string, options: VerifyOptions = {}): Promise<CodeCheckResult[]> {
  const blocks = extractCodeBlocks(content).slice(0, 3);
  const results: CodeCheckResult[] = [];
  for (const block of blocks) results.push(await verifyCodeBlock(block, options));
  return results;
}

export function codeErrors(results: CodeCheckResult[]): CodeCheckResult[] {
  return results.filter((r) => r.status === 'error' || r.status === 'static-error');
}
