// pagina-login-entrada-v433: página principal de login à entrada,
// como um site normal. Convidado entra sem castigo e a escolha fica
// lembrada. Senha nunca é guardada — só vai no pedido HTTPS ao Supabase.
import { useState } from 'react';
import { Mascot } from './Mascot';
import {
  requestPasswordReset, resendConfirmation, updatePasswordAfterRecovery,
  saveGuestEntry, signInWithPassword, signUpWithPassword,
  type AccountSession,
} from '../services/account';
import { APP_VERSION_LABEL } from '../services/appVersion';

export function LoginPage({ onGuest, onLoggedIn, recovery = false }: {
  onGuest: () => void;
  onLoggedIn: (session: AccountSession) => void;
  recovery?: boolean;
}) {
  const [mode, setMode] = useState<'entrar' | 'criar'>('entrar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [needsConfirm, setNeedsConfirm] = useState(false); // v439 reenviar só após criar conta/email por confirmar

  const submit = async () => {
    if (busy) return;
    setBusy(true); setNotice('');
    const r = mode === 'entrar'
      ? await signInWithPassword(email, password)
      : await signUpWithPassword(email, password);
    setPassword('');
    setBusy(false);
    if (r.session) onLoggedIn(r.session);
    else { setNotice(r.message); if (mode === 'criar' || /confirmar/.test(r.message)) setNeedsConfirm(true); }
  };

  return (
    <div data-login-page="pagina-login-entrada-v433 backend-real-visitas-admin-v434" className="w-full bg-[#050706] text-zinc-100 flex flex-col overflow-y-auto" style={{ height: '100dvh' }}>
      <main className="sm-login-main flex-1 w-full max-w-md mx-auto px-5 py-8 flex flex-col justify-center gap-5">
        <div className="text-center space-y-2">
          <div className="flex justify-center"><Mascot size={64} /></div>
          <h1 className="font-display text-3xl font-black">Space Memory</h1>
          <p className="text-sm text-zinc-400">Conversa, imagens e vídeos — com a tua galeria e o teu histórico em qualquer telemóvel.</p>
        </div>

        {recovery && (
          <form className="space-y-3" data-recovery="recuperar-conta-nova-senha-v437" onSubmit={async (e) => { e.preventDefault(); if (busy) return; setBusy(true); const r = await updatePasswordAfterRecovery(password); setPassword(''); setBusy(false); setNotice(r.message); if (r.ok) onGuest(); }}>
            <p className="text-sm text-zinc-300">Voltaste do link de recuperação. Define a nova senha para restaurares a sessão — os dados da conta ficam intactos.</p>
            <label htmlFor="sm-new-password" className="text-xs font-bold text-zinc-300">Nova senha (mínimo 8 caracteres)</label>
            <input id="sm-new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="A tua nova senha"
              className="w-full min-h-[56px] px-4 rounded-2xl bg-black/60 border border-emerald-400/35 text-base text-zinc-100" />
            <button type="submit" disabled={busy} className="w-full min-h-[56px] rounded-2xl bg-emerald-500 text-zinc-950 text-base font-black disabled:opacity-60">
              {busy ? 'Aguarda…' : 'Guardar nova senha e entrar'}
            </button>
            <button type="button" data-recovery-button="recuperar-conta-nova-senha-v437"
          className="w-full min-h-[52px] rounded-2xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-sm font-black"
          onClick={async () => { const r = await requestPasswordReset(email); setNotice(r.message); }}>
          Esqueci a senha / Recuperar conta
        </button>

        {notice && <p role="status" className="text-sm leading-relaxed text-zinc-100 rounded-2xl border border-white/15 bg-white/5 p-3">{notice}</p>}
          </form>
        )}

        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/5 border border-white/10" role="tablist" aria-label="Entrar ou criar conta">
          {(['entrar', 'criar'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setNotice(''); }}
              className={`min-h-[48px] rounded-xl text-sm font-black ${mode === m ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-300'}`}>
              {m === 'entrar' ? 'Entrar' : 'Criar conta'}
            </button>
          ))}
        </div>

        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <div className="space-y-1.5">
            <label htmlFor="sm-login-email" className="text-xs font-bold text-zinc-300">Email</label>
            <input id="sm-login-email" type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="o-teu@email.pt"
              className="w-full min-h-[56px] px-4 rounded-2xl bg-black/60 border border-emerald-400/35 text-base text-zinc-100" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sm-login-password" className="text-xs font-bold text-zinc-300">Senha{mode === 'criar' ? ' (mínimo 8 caracteres)' : ''}</label>
            <div className="relative">
              <input id="sm-login-password" type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'criar' ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder="A tua senha"
                className="w-full min-h-[56px] px-4 pr-24 rounded-2xl bg-black/60 border border-emerald-400/35 text-base text-zinc-100" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1 min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>
          <button type="submit" disabled={busy}
            className="w-full min-h-[56px] rounded-2xl bg-emerald-500 text-zinc-950 text-base font-black disabled:opacity-60">
            {busy ? 'Aguarda…' : mode === 'entrar' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <button type="button" data-recovery-button="recuperar-conta-nova-senha-v437 login-simples-v439"
          className="w-full min-h-[48px] rounded-2xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-sm font-black"
          onClick={async () => { const r = await requestPasswordReset(email); setNotice(r.message); }}>
          Esqueci a senha / Recuperar conta
        </button>
        {needsConfirm && (
          <button type="button" className="w-full min-h-[48px] rounded-2xl bg-white/5 border border-white/15 text-zinc-200 text-sm font-black" onClick={async () => { const r = await resendConfirmation(email); setNotice(r.message); }}>
            Reenviar confirmação
          </button>
        )}

        {notice && <p role="status" className="text-sm leading-relaxed text-zinc-100 rounded-2xl border border-white/15 bg-white/5 p-3">{notice}</p>}

        <div className="flex items-center gap-3 text-[11px] font-black text-zinc-500" aria-hidden="true">
          <span className="flex-1 h-px bg-white/10" />OU<span className="flex-1 h-px bg-white/10" />
        </div>
        <button type="button" onClick={() => { saveGuestEntry(); onGuest(); }}
          className="sm-login-guest w-full min-h-[56px] rounded-2xl bg-white/10 border border-white/15 text-base font-black text-zinc-50">
          Continuar como convidado
        </button>
        <p className="text-center text-[11px] leading-relaxed text-zinc-500">
          Sem conta nada fica bloqueado. As tuas chaves API nunca saem deste telemóvel. · {APP_VERSION_LABEL}
        </p>
      </main>
    </div>
  );
}
