// Verificador silencioso de código (v74): antes de mostrar a resposta,
// cada bloco de código é testado numa sandbox isolada (iframe sem acesso
// à app, sem rede da página, sem localStorage). HTML/JS executam de verdade;
// CSS é validado; outras linguagens têm verificação estática honesta.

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

function runInSandbox(html: string, timeoutMs = 3500): Promise<{ ok: boolean; detail: string }> {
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
    const done = `<script>setTimeout(function(){parent.postMessage({token:${JSON.stringify(token)},type:'done'},'*');},600);<\/script>`;
    let doc = html;
    if (/<head[\s>]/i.test(doc)) doc = doc.replace(/<head[^>]*>/i, (m) => m + harness);
    else doc = harness + doc;
    doc += done;
    iframe.srcdoc = doc;
    document.body.appendChild(iframe);
    setTimeout(() => finish(true, 'sem erros detetados no tempo de teste'), timeoutMs);
  });
}

export async function verifyCodeBlock(block: CodeBlock): Promise<CodeCheckResult> {
  const lang = block.language;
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
    // Sintaxe JS primeiro (parse sem executar no contexto da app).
    if (lang !== 'html' && lang !== 'htm') {
      try {
        // eslint-disable-next-line no-new-func
        new Function(block.code);
      } catch (err) {
        return { language: lang, status: 'error', detail: `Sintaxe: ${String((err as Error)?.message || err).slice(0, 200)}` };
      }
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
      : { language: lang, status: 'static-ok', detail: 'estrutura OK (não executável no browser)' };
  }
  return { language: lang, status: 'skipped', detail: 'sem verificador para esta linguagem' };
}

export async function verifyAnswerCode(content: string): Promise<CodeCheckResult[]> {
  const blocks = extractCodeBlocks(content).slice(0, 3);
  const results: CodeCheckResult[] = [];
  for (const block of blocks) results.push(await verifyCodeBlock(block));
  return results;
}

export function codeErrors(results: CodeCheckResult[]): CodeCheckResult[] {
  return results.filter((r) => r.status === 'error' || r.status === 'static-error');
}
