import React, { useEffect, useRef } from 'react';
import { Trash2, X } from 'lucide-react';

// popup-apagar-profissional-v160: substitui o window.confirm feio do
// navegador por um popup próprio da app (bottom-sheet no telemóvel,
// centrado em ecrãs maiores), com foco seguro em Cancelar.
export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open, title, message, detail, confirmLabel = 'Apagar', cancelLabel = 'Cancelar',
  danger = true, onConfirm, onCancel,
}) => {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-message">
      <button type="button" aria-label="Fechar sem apagar" onClick={onCancel}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px] cursor-default" />
      <div className="relative w-full max-w-sm rounded-3xl border border-white/12 bg-[#0c1210] shadow-2xl shadow-black/60 p-5 space-y-3">
        <div className="flex items-start gap-3">
          <span className={`shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center ${danger ? 'bg-red-500/15 border border-red-400/30 text-red-300' : 'bg-emerald-500/15 border border-emerald-400/30 text-emerald-300'}`}>
            <Trash2 className="w-5 h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-dialog-title" className="text-base font-black text-zinc-50 leading-snug">{title}</h2>
            <p id="confirm-dialog-message" className="mt-1 text-sm leading-relaxed text-zinc-300">{message}</p>
            {detail && <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{detail}</p>}
          </div>
          <button type="button" onClick={onCancel} aria-label="Cancelar"
            className="shrink-0 min-h-[40px] min-w-[40px] rounded-xl bg-white/6 border border-white/10 text-zinc-300 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button ref={cancelRef} type="button" onClick={onCancel}
            className="min-h-[48px] rounded-2xl bg-white/8 border border-white/14 text-zinc-100 text-sm font-bold">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm}
            className={`min-h-[48px] rounded-2xl text-sm font-black flex items-center justify-center gap-1.5 ${danger ? 'bg-red-500 text-white' : 'bg-emerald-500 text-zinc-950'}`}>
            <Trash2 className="w-4 h-4" />{confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
export const confirmDialogVersion = 'popup-apagar-profissional-v160';
