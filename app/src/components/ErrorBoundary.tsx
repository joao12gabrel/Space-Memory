import React from 'react';

// error-boundary-v145: um erro no editor (ou na app) nunca mais deixa o
// ecrã todo preto — mostra o que falhou, guarda diagnóstico e dá saída.
interface Props {
  label: string;
  onClose?: () => void;
  children: React.ReactNode;
}
interface State {
  error: Error | null;
  copied: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, copied: false };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    try {
      const diag = {
        at: new Date().toISOString(),
        where: this.props.label,
        message: String(error?.message || error),
        stack: String(error?.stack || '').slice(0, 1500),
        componentStack: String(info?.componentStack || '').slice(0, 1500),
        url: location.href,
        ua: navigator.userAgent,
      };
      localStorage.setItem('sm_last_error_v145', JSON.stringify(diag));
    } catch { /* diagnóstico é best-effort */ }
  }

  private diagnosticsText(): string {
    try {
      return localStorage.getItem('sm_last_error_v145') || String(this.state.error?.message || 'erro desconhecido');
    } catch {
      return String(this.state.error?.message || 'erro desconhecido');
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="fixed inset-0 z-[90] bg-[#050706] text-zinc-100 flex items-center justify-center p-4 overflow-y-auto" role="alert">
        <div className="w-full max-w-md rounded-3xl border border-red-400/40 bg-[#120b0b] p-5 space-y-3">
          <p className="text-base font-black">⚠️ {this.props.label} falhou — mas a app está viva</p>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Em vez do ecrã preto, aqui está o erro. Os teus dados/chaves no telemóvel não foram apagados.
            Fecha e tenta outra vez; se repetir, copia o diagnóstico e manda ao Muse.
          </p>
          <pre className="max-h-36 overflow-auto rounded-xl bg-black/60 border border-white/10 p-2 text-[10px] leading-relaxed text-red-200 whitespace-pre-wrap break-words">
            {String(this.state.error.message || this.state.error)}
          </pre>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="min-h-[48px] rounded-2xl bg-emerald-500 text-zinc-950 text-xs font-black"
              onClick={() => { this.setState({ error: null, copied: false }); this.props.onClose?.(); }}
            >
              Fechar e voltar
            </button>
            <button
              type="button"
              className="min-h-[48px] rounded-2xl bg-white/10 border border-white/15 text-xs font-black"
              onClick={() => { this.setState({ error: null, copied: false }); }}
            >
              Tentar outra vez
            </button>
            <button
              type="button"
              className="min-h-[48px] rounded-2xl bg-white/10 border border-white/15 text-xs font-black"
              onClick={() => {
                const text = this.diagnosticsText();
                if (navigator.clipboard?.writeText) {
                  void navigator.clipboard.writeText(text).then(() => this.setState({ copied: true })).catch(() => undefined);
                }
              }}
            >
              {this.state.copied ? '✓ Diagnóstico copiado' : 'Copiar diagnóstico'}
            </button>
            <button
              type="button"
              className="min-h-[48px] rounded-2xl bg-white/10 border border-white/15 text-xs font-black"
              onClick={() => location.reload()}
            >
              Recarregar app
            </button>
          </div>
        </div>
      </div>
    );
  }
}
