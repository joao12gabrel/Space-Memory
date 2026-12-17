import React, { useEffect, useState } from 'react';
import { LOCAL_LIGHT_DOWNLOAD_EVENT, type LocalLightDownloadRequest } from '../services/localLightImage';

// download-leve-inline-v401 — cartão inline Aceitar/Cancelar (sem
// window.confirm). Fica visível até a pessoa tocar; testável por data-testid.
export function LocalLightDownloadPrompt() {
  const [req, setReq] = useState<LocalLightDownloadRequest | null>(null);
  useEffect(() => {
    const on = (e: Event) => setReq((e as CustomEvent<LocalLightDownloadRequest>).detail);
    window.addEventListener(LOCAL_LIGHT_DOWNLOAD_EVENT, on);
    return () => window.removeEventListener(LOCAL_LIGHT_DOWNLOAD_EVENT, on);
  }, []);
  if (!req) return null;
  const answer = (ok: boolean) => { req.resolve(ok); setReq(null); };
  return (
    <div data-testid="download-leve-inline-v401" role="alertdialog" aria-label="Confirmar download do modelo leve"
      className="shrink-0 mx-3 mt-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-3">
      <p className="text-sm font-bold text-zinc-50">📱 Modelo leve no telemóvel</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-200">{req.message}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" data-testid="download-leve-aceitar" onClick={() => answer(true)}
          className="min-h-[48px] rounded-xl bg-emerald-500 px-3 text-sm font-black text-zinc-950">Aceitar download</button>
        <button type="button" data-testid="download-leve-cancelar" onClick={() => answer(false)}
          className="min-h-[48px] rounded-xl bg-white/10 px-3 text-sm font-black text-zinc-100">Cancelar</button>
      </div>
    </div>
  );
}
