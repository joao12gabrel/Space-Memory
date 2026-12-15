import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Code2, Copy, Download, Monitor, Pencil, Play, RotateCcw, Smartphone, X } from 'lucide-react';

interface CodeBlockCardProps {
  language: string;
  initialCode: string;
}

export const CodeBlockCard: React.FC<CodeBlockCardProps> = React.memo(({ language, initialCode }) => {
  const [code, setCode] = useState(initialCode);
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [viewport, setViewport] = useState<'phone'|'desktop'>('phone');
  const [logs, setLogs] = useState<string[]>([]);
  const previewFrameRef = useRef<HTMLIFrameElement | null>(null); // v239 origem das mensagens

  useEffect(() => {
    if (!editing) {
      setCode(initialCode);
    }
  }, [initialCode, editing]);

  const lines = code.split('\n');
  const langLabel = (language || 'código').toLowerCase();
  const isWebRunnable = ['html', 'htm', 'svg', 'javascript', 'js', 'css'].includes(langLabel);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const extMap: Record<string, string> = {
      html: 'html',
      htm: 'html',
      javascript: 'js',
      js: 'js',
      typescript: 'ts',
      ts: 'ts',
      python: 'py',
      py: 'py',
      css: 'css',
      svg: 'svg',
      json: 'json',
    };
    const ext = extMap[langLabel] || 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `space-memory-codigo.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const consoleHook = `<script>(function(){var send=function(t,a){try{parent.postMessage({__smConsole:true,type:t,text:Array.prototype.map.call(a,function(x){try{return typeof x==='object'?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}};['log','warn','error','info'].forEach(function(k){var o=console[k];console[k]=function(){send(k,arguments);o.apply(console,arguments)}});window.addEventListener('error',function(e){send('error',[e.message+' @'+(e.lineno||'?')])});window.addEventListener('unhandledrejection',function(e){send('error',['Promise: '+(e.reason&&e.reason.message||e.reason)])});})();</` + `script>`;
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      // v239: so aceita consola do nosso iframe sandbox, tipos conhecidos
      // e texto limitado. Outras janelas/origens nao injetam logs.
      if (e.source !== previewFrameRef.current?.contentWindow) return;
      if (!e.data || e.data.__smConsole !== true) return;
      const type = ['log', 'warn', 'error', 'info'].includes(e.data.type) ? e.data.type : 'log';
      const text = String(e.data.text || '').slice(0, 1000);
      setLogs((prev) => [...prev.slice(-29), `${type}: ${text}`]);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);
  const buildSandboxHtml = (): string => {
    if (langLabel === 'html' || langLabel === 'htm') return code.includes('</head>') ? code.replace('</head>', consoleHook + '</head>') : consoleHook + code;
    if (langLabel === 'svg') {
      return `<!doctype html><html><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#050706;">${code}</body></html>`;
    }
    if (langLabel === 'css') {
      return `<!doctype html><html><head><style>${code}</style></head><body><div class="preview">Pré-visualização CSS</div></body></html>`;
    }
    return `<!doctype html><html><body style="background:#050706;color:#e4e4e7;font-family:monospace;padding:16px;"><pre id="out"></pre><script>
      const out = document.getElementById('out');
      const log = console.log;
      console.log = (...args) => { out.textContent += args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ') + '\\n'; log(...args); };
      try { ${code} } catch (e) { out.textContent += 'Erro: ' + e.message; }
    </script></body></html>`;
  };

  return (
    <div className="my-2.5 rounded-2xl border border-white/10 bg-[#070b09] overflow-hidden shadow-lg shadow-black/40">
      {/* Cabeçalho compacto do bloco */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/8 bg-[#0e1512]">
        <div className="flex items-center gap-2 min-w-0">
          <Code2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[11px] font-mono font-bold uppercase tracking-wide">{langLabel}</span>
          <span className="text-[11px] text-zinc-500 truncate">{lines.length} linhas{isWebRunnable ? ' · executável no browser' : ''}</span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-sky-300 hover:bg-white/5 flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          {expanded ? (
            <>
              Recolher <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Mostrar tudo <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Pré-visualização recolhida ou completa */}
      {editing ? (
        <div className="p-2.5">
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={10}
            spellCheck={false}
            className="w-full rounded-lg bg-black/70 border border-emerald-500/40 p-2.5 text-xs font-mono text-emerald-100 focus:outline-none focus:border-emerald-400"
          />
        </div>
      ) : (
        <div className="flex overflow-x-auto" aria-label={`Código ${langLabel}`}>
          <pre aria-hidden className="shrink-0 select-none px-2.5 py-3 text-right text-[11px] font-mono leading-relaxed text-zinc-600 border-r border-white/5 bg-black/30">{(expanded ? lines : lines.slice(0, 8)).map((_, i) => i + 1).join('\n')}{!expanded && lines.length > 8 ? '\n…' : ''}</pre>
          <pre className="flex-1 px-3 py-3 text-xs font-mono text-zinc-100 leading-relaxed">
            <code>{expanded ? code : `${lines.slice(0, 8).join('\n')}${lines.length > 8 ? '\n…' : ''}`}</code>
          </pre>
        </div>
      )}

      {/* Ações diretas */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 px-2.5 py-2 border-t border-white/8 bg-[#0b100e]">
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[40px] px-3 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-zinc-200 flex items-center gap-1.5 whitespace-nowrap"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>

        <button
          type="button"
          onClick={() => {
            setEditing((v) => !v);
            if (!editing) setExpanded(true);
          }}
          className="min-h-[40px] px-3 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-zinc-200 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Pencil className="w-3.5 h-3.5" />
          {editing ? 'Concluir' : 'Editar'}
        </button>

        <button
          type="button"
          onClick={() => { setLogs([]); setPreviewOpen(true); }}
          disabled={!isWebRunnable}
          title={
            isWebRunnable
              ? 'Executar código em sandbox segura'
              : 'Execução direta disponível para HTML, SVG, CSS e JavaScript'
          }
          className="min-h-[40px] px-3 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          Testar
        </button>

        <button
          type="button"
          onClick={handleDownload}
          className="min-h-[40px] px-3 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-zinc-200 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Descarregar
        </button>
      </div>

      {/* Modal de teste seguro no browser */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col">
          <div className="flex items-center justify-between px-4 h-14 border-b border-white/10 bg-[#0c110f]">
            <span className="text-sm font-semibold text-zinc-100">Pré-visualização no browser</span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="min-h-[44px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-medium flex items-center gap-1.5"
            >
              <X className="w-4 h-4" />
              Fechar
            </button>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10 bg-[#0b100e]">
            <button type="button" onClick={() => setViewport('phone')} className={`min-h-[40px] px-3 rounded-lg text-xs flex items-center gap-1.5 ${viewport==='phone'?'bg-emerald-500/20 text-emerald-200':'bg-white/5 text-zinc-200'}`}><Smartphone className="w-3.5 h-3.5" /> Telemóvel</button>
            <button type="button" onClick={() => setViewport('desktop')} className={`min-h-[40px] px-3 rounded-lg text-xs flex items-center gap-1.5 ${viewport==='desktop'?'bg-emerald-500/20 text-emerald-200':'bg-white/5 text-zinc-200'}`}><Monitor className="w-3.5 h-3.5" /> Desktop</button>
            <button type="button" onClick={() => { setLogs([]); setPreviewKey((k) => k + 1); }} className="min-h-[40px] px-3 rounded-lg text-xs bg-white/5 text-zinc-200 flex items-center gap-1.5"><RotateCcw className="w-3.5 h-3.5" /> Recarregar</button>
          </div>
          <div className="flex-1 min-h-0 flex justify-center bg-black overflow-auto">
            <iframe
              ref={previewFrameRef}
              key={previewKey}
              title="Pré-visualização de código"
              sandbox="allow-scripts"
              srcDoc={buildSandboxHtml()}
              className="h-full bg-[#050706] border-0"
              style={{ width: viewport === 'phone' ? 'min(100%,390px)' : '100%' }}
            />
          </div>
          <div className="max-h-32 overflow-y-auto border-t border-white/10 bg-[#080c0a] px-3 py-2">
            <div className="text-[11px] font-semibold text-zinc-400 mb-1">Consola / erros</div>
            {logs.length === 0 ? <div className="text-[11px] text-zinc-500">Sem mensagens da consola.</div> : logs.map((l, i) => <div key={i} className={`text-[11px] font-mono break-words ${l.startsWith('error') ? 'text-red-300' : l.startsWith('warn') ? 'text-amber-300' : 'text-zinc-300'}`}>{l}</div>)}
          </div>
        </div>
      )}
    </div>
  );
});
