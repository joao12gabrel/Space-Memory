import React from 'react';
import { KeyRound, ShieldCheck, Sparkles, X } from 'lucide-react';

// auditoria-seguranca-boas-vindas-chaves-v239: primeira abertura sem
// chaves. Nao e lancamento publico: explica que cada pessoa usa as suas
// proprias chaves/quotas e que nada fica guardado num servidor nosso.
interface WelcomeKeysModalProps {
  open: boolean;
  onConfigureKeys: () => void;
  onContinueWithoutKeys: () => void;
}

const PROVIDERS = [
  { name: 'Groq', note: 'texto rápido', url: 'https://console.groq.com/keys' },
  { name: 'OpenRouter', note: 'modelos :free', url: 'https://openrouter.ai/settings/keys' },
  { name: 'Google AI Studio', note: 'Gemini/Gemma', url: 'https://aistudio.google.com/apikey' },
];

export const WelcomeKeysModal: React.FC<WelcomeKeysModalProps> = ({ open, onConfigureKeys, onContinueWithoutKeys }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3" role="dialog" aria-modal="true" aria-label="Boas-vindas: usa as tuas próprias chaves">
      <section className="sm-welcome w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl border border-emerald-400/25 bg-[#08100c] p-5 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-300 grid place-items-center shrink-0"><ShieldCheck className="w-6 h-6" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-black text-zinc-50">Bem-vindo à Space Memory</h2>
            <p className="text-sm leading-relaxed text-zinc-300">A ferramenta é tua neste aparelho. Para usar IA, traz as <b>tuas próprias chaves grátis</b> — cada pessoa usa as suas quotas.</p>
          </div>
          <button type="button" onClick={onContinueWithoutKeys} aria-label="Fechar boas-vindas" className="min-h-[44px] min-w-[44px] rounded-xl bg-white/6 text-zinc-200 grid place-items-center"><X className="w-5 h-5" /></button>
        </div>

        <ul className="space-y-2 text-sm leading-relaxed text-zinc-300">
          <li className="rounded-2xl bg-black/35 border border-white/8 p-3"><b className="text-zinc-50">🔑 Chaves só aqui:</b> ficam guardadas neste telemóvel/browser. Não vão para o GitHub, não entram nos backups e nunca as mandes no chat.</li>
          <li className="rounded-2xl bg-black/35 border border-white/8 p-3"><b className="text-zinc-50">🗂️ Dados locais:</b> conversas, memória, imagens e vídeos vivem neste aparelho. Exporta backup quando quiseres levar para outro.</li>
          <li className="rounded-2xl bg-black/35 border border-white/8 p-3"><b className="text-zinc-50">🌐 Servidor opcional:</b> nenhum servidor de outra pessoa vem ligado. Se um dia usares Render/Cloudflare, usa o teu.</li>
        </ul>

        <div className="space-y-2">
          <p className="text-xs font-black uppercase tracking-wide text-zinc-400">Criar chave grátis (conta tua)</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PROVIDERS.map((provider) => (
              <a key={provider.name} href={provider.url} target="_blank" rel="noopener noreferrer" className="min-h-[52px] rounded-2xl bg-white/6 hover:bg-emerald-500/15 border border-white/10 px-3 py-2 text-left">
                <span className="block text-sm font-black text-zinc-50">{provider.name} ↗</span>
                <span className="block text-[11px] text-zinc-400">{provider.note}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="sm-welcome-actions grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" onClick={onConfigureKeys} className="min-h-[52px] rounded-2xl bg-emerald-500 text-zinc-950 font-black flex items-center justify-center gap-2"><KeyRound className="w-5 h-5" /> Colar as minhas chaves</button>
          <button type="button" onClick={onContinueWithoutKeys} className="min-h-[52px] rounded-2xl bg-white/8 text-zinc-100 font-bold flex items-center justify-center gap-2"><Sparkles className="w-5 h-5" /> Continuar sem chaves</button>
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-500">Sem chaves já consegues um primeiro resultado real no chat: pesquisa com fonte e referências de imagens licenciadas (botões ⚡). Conversar e gerar com IA precisa da tua chave grátis — cola depois em ⚙️ Definições.</p>
      </section>
    </div>
  );
};
