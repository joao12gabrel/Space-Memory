import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel } from '../services/chatGalleryTasks';
import {
  loadCharacters, saveCharacters, exportCharactersJson, importCharactersJson,
  REFERENCE_ROLES, referenceRoleLabel, primaryReference, orderedReferences,
  addCharacterReference, removeCharacterReference, setPrimaryReference, patchCharacterReference,
  loadCharacterPhotos, getCharacterPhotoUrl, referenceImageUrl, importCharacterPhoto, deleteCharacterPhoto,
  CHARACTERS_PHOTOS_EVENT, type Character, type ReferenceRole,
} from '../services/charactersV475'; // personagens-opsis-leve-v475 + biblioteca-personagens-fotos-v475

/** Fase 1 personagens (estilo Opsis leve): lista/edição guardada no
 *  telemóvel, foto de referência escolhida da Galeria, looks e
 *  export/import JSON. Sem foto, a cara não é inventada — só traços. */
export function CharactersPanel({ open, gallery, onClose }: {
  open: boolean;
  gallery: GalleryItem[];
  onClose: () => void;
}) {
  const [list, setList] = useState<Character[]>(() => loadCharacters());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [photosTick, setPhotosTick] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [importing, setImporting] = useState('');
  const importRef = useRef<HTMLInputElement>(null);
  const photoRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => { if (open) { setList(loadCharacters()); setMsg(''); void loadCharacterPhotos().then(() => setPhotosTick((t) => t + 1)); } }, [open ]);
  useEffect(() => { const h = () => setPhotosTick((t) => t + 1); window.addEventListener(CHARACTERS_PHOTOS_EVENT, h); return () => window.removeEventListener(CHARACTERS_PHOTOS_EVENT, h); }, []);
  void photosTick;
  if (!open) return null;

  const persist = (next: Character[]) => setList(saveCharacters(next.map((c) => ({ ...c, updatedAt: Date.now() }))));
  const patch = (id: string, p: Partial<Character>) =>
    persist(list.map((c) => (c.id === id ? { ...c, ...p } : c)));

  const addCharacter = () => {
    const n = list.length + 1;
    const c: Character = {
      id: `char_${Date.now()}`, name: `Personagem ${n}`, handle: `personagem${n}`,
      traitsPt: '', traitsEn: '', looks: [], referenceIds: [], references: [], profileNote: '', updatedAt: Date.now(),
    };
    persist([...list, c]); setEditingId(c.id);
  };

  const exportJson = () => {
    const blob = new Blob([exportCharactersJson(list)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'space-memory-personagens.json'; a.click();
    setMsg('⬇️ Personagens exportadas em JSON (traços, looks, papéis e nomes das referências). As fotos importadas ficam neste telemóvel.');
  };

  const replaceChar = (next: Character) => persist(list.map((c) => (c.id === next.id ? next : c)));
  const importPhotos = async (c: Character, files: FileList | null) => {
    if (!files?.length) return;
    setImporting(c.id); setMsg('');
    let current = c; let ok = 0; const errors: string[] = [];
    for (const file of Array.from(files).slice(0, 12)) {
      try {
        const { photoId } = await importCharacterPhoto(file);
        const role: ReferenceRole = !current.references.length ? 'frente' : 'outra';
        current = addCharacterReference(current, { role, label: file.name.replace(/\.[^.]+$/, '').slice(0, 60), source: 'importada', photoId });
        ok += 1;
      } catch (e) { errors.push(e instanceof Error ? e.message : 'erro'); }
    }
    replaceChar(current); setPhotosTick((t) => t + 1); setImporting('');
    setMsg(ok ? `📸 ${ok} foto(s) importada(s) para @${c.handle} e guardada(s) neste telemóvel. Marca o papel de cada uma (frente/perfil/corpo…).${errors.length ? ` Falhou: ${errors.join(' ')}` : ''}`
      : `❌ Não importei: ${errors.join(' ') || 'sem fotos válidas.'}`);
  };
  const deleteRef = async (c: Character, refId: string) => {
    const ref = c.references.find((r) => r.id === refId);
    replaceChar(removeCharacterReference(c, refId)); setConfirmDelete(null);
    if (ref?.photoId) await deleteCharacterPhoto(ref.photoId);
    setMsg(ref?.source === 'importada' ? '🗑️ Foto importada apagada deste telemóvel.' : '🗑️ Referência desligada (a foto continua na Galeria).');
  };

  const inputCls = 'w-full min-h-[44px] px-3 rounded-xl bg-black/40 border border-white/10 text-sm text-zinc-100';
  const labelCls = 'block text-[11px] font-black text-zinc-300 mt-3 mb-1';

  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-3" role="dialog" aria-modal="true" aria-label="Personagens">
      <section className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-white/12 bg-[#0a100d] p-4 shadow-2xl" data-personagens="personagens-opsis-leve-v475 biblioteca-personagens-fotos-v475">
        <div className="flex items-center gap-2">
          <h2 className="flex-1 text-lg font-black text-zinc-50">🎭 Personagens</h2>
          <button type="button" onClick={onClose} aria-label="Fechar personagens" className="min-h-[44px] min-w-[44px] rounded-full bg-white/8 flex items-center justify-center text-zinc-200"><X className="w-5 h-5" /></button>
        </div>
        <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
          <b className="text-zinc-100">Biblioteca de Personagens:</b> importa as fotos de cada personagem (frente, perfil, corpo inteiro…) e ficam guardadas neste telemóvel com o nome dela.
          Escreve <b className="text-zinc-100">@mia</b> ou <b className="text-zinc-100">@bigodes</b> num pedido de imagem ou vídeo e uso as fotos guardadas + traços, em vez de inventar caras.
          <b className="text-zinc-100"> @mia:praia</b> junta o look. Honesto: o modelo imagina a partir da referência — a cara exata não fica garantida.
        </p>

        <div className="mt-3 space-y-2">
          {list.map((c) => {
            const primary = primaryReference(c);
            const refUrl = primary ? referenceImageUrl(primary, gallery) : undefined;
            const ref = refUrl ? { imageUrl: refUrl } : undefined;
            const editing = editingId === c.id;
            return (
              <article key={c.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-3">
                  {ref
                    ? <img src={ref.imageUrl} alt={c.name} referrerPolicy="no-referrer" className="w-12 h-12 rounded-xl object-cover border border-white/12 shrink-0" />
                    : <span className="w-12 h-12 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center text-xl shrink-0" aria-hidden>🎭</span>}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-zinc-50 truncate">{c.name} <span className="text-emerald-300">@{c.handle}</span></p>
                    <p className="text-[11px] leading-snug text-zinc-400 line-clamp-2">{c.traitsPt || 'Sem traços ainda — toca Editar.'}</p>
                    <p className="text-[10px] text-zinc-500">{c.references.length ? `📸 ${c.references.length} foto(s) guardada(s): ${orderedReferences(c, 12).map((r) => referenceRoleLabel(r.role)).join(' · ')}` : 'sem fotos — só traços de texto, cara não garantida'}{c.looks.length ? ` · looks: ${c.looks.map((l) => `@${c.handle}:${l.name}`).join(' ')}` : ''}</p>
                    {c.references.length > 1 && (
                      <span className="mt-1 flex flex-wrap gap-1" aria-label={`Fotos de ${c.name}`}>
                        {orderedReferences(c, 6).map((r) => { const u = referenceImageUrl(r, gallery); return u
                          ? <img key={r.id} src={u} alt={`${c.name} — ${referenceRoleLabel(r.role)}`} referrerPolicy="no-referrer" className={`w-8 h-8 rounded-lg object-cover border ${r.primary ? 'border-emerald-400' : 'border-white/12'}`} />
                          : <span key={r.id} className="w-8 h-8 rounded-lg bg-white/8 border border-white/10 flex items-center justify-center text-[10px]" title="Foto não está neste telemóvel">?</span>; })}
                      </span>
                    )}
                  </div>
                  <button type="button" onClick={() => setEditingId(editing ? null : c.id)} aria-expanded={editing}
                    className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white/8 border border-white/12 text-xs font-bold text-zinc-100">
                    {editing ? 'Fechar' : 'Editar'}
                  </button>
                </div>

                {editing && (
                  <div className="mt-1">
                    <label className={labelCls} htmlFor={`char-name-${c.id}`}>Nome</label>
                    <input id={`char-name-${c.id}`} className={inputCls} value={c.name} onChange={(e) => patch(c.id, { name: e.target.value })} />
                    <label className={labelCls} htmlFor={`char-handle-${c.id}`}>@handle (sem espaços)</label>
                    <input id={`char-handle-${c.id}`} className={inputCls} value={c.handle} autoCapitalize="none" autoCorrect="off"
                      onChange={(e) => patch(c.id, { handle: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })} />
                    <label className={labelCls} htmlFor={`char-traits-${c.id}`}>Traços fixos (português, para ti)</label>
                    <textarea id={`char-traits-${c.id}`} className={inputCls} rows={2} value={c.traitsPt}
                      onChange={(e) => patch(c.id, { traitsPt: e.target.value })} />
                    <label className={labelCls} htmlFor={`char-traits-en-${c.id}`}>Traços para o prompt (inglês, sujeito primeiro)</label>
                    <textarea id={`char-traits-en-${c.id}`} className={inputCls} rows={3} value={c.traitsEn}
                      placeholder="Ex.: Mia, an 18-year-old young woman with long wavy red hair…"
                      onChange={(e) => patch(c.id, { traitsEn: e.target.value })} />
                    <label className={labelCls} htmlFor={`char-profile-${c.id}`}>Perfil / voz (opcional)</label>
                    <textarea id={`char-profile-${c.id}`} className={inputCls} rows={2} value={c.profileNote || ''}
                      placeholder="Personalidade, maneira de falar, bordões…"
                      onChange={(e) => patch(c.id, { profileNote: e.target.value })} />

                    <p className={labelCls}>📸 Fotos da personagem (biblioteca — guardadas neste telemóvel)</p>
                    <button type="button" disabled={importing === c.id} data-importar-fotos="biblioteca-personagens-fotos-v475"
                      onClick={() => photoRefs.current[c.id]?.click()}
                      className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black disabled:opacity-50">
                      {importing === c.id ? '⏳ A guardar fotos…' : '⬆️ Importar fotos'}
                    </button>
                    <input ref={(el) => { photoRefs.current[c.id] = el; }} type="file" accept="image/*" multiple className="hidden"
                      aria-label={`Importar fotos de ${c.name}`}
                      onChange={(e) => { void importPhotos(c, e.target.files); e.target.value = ''; }} />
                    <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">Escolhe várias de uma vez: cara de frente, perfil, corpo inteiro, expressões. São reduzidas (máx. 1024px) para não encher o telemóvel, sem destruir a cara.</p>
                    {c.references.length ? (
                      <div className="mt-2 grid grid-cols-2 gap-2" aria-label={`Referências de ${c.name}`}>
                        {orderedReferences(c, 12).map((r) => {
                          const u = referenceImageUrl(r, gallery);
                          return (
                            <div key={r.id} className={`rounded-xl border p-2 ${r.primary ? 'border-emerald-400/60 bg-emerald-500/[0.06]' : 'border-white/10 bg-white/[0.03]'}`}>
                              {u
                                ? <img src={u} alt={`${c.name} — ${referenceRoleLabel(r.role)}${r.label ? ` (${r.label})` : ''}`} referrerPolicy="no-referrer" className="w-full h-24 rounded-lg object-cover border border-white/12" />
                                : <span className="w-full h-24 rounded-lg bg-white/8 border border-white/10 flex items-center justify-center text-[10px] text-zinc-400 text-center px-2">Foto não está neste telemóvel</span>}
                              <p className="mt-1 text-[10px] font-bold text-zinc-200">{r.primary ? '⭐ Principal · ' : ''}{r.source === 'importada' ? 'Importada' : 'Da Galeria'}</p>
                              <label className="block text-[10px] text-zinc-400 mt-1">Papel
                                <select value={r.role} aria-label={`Papel da foto ${r.label || referenceRoleLabel(r.role)}`}
                                  onChange={(e) => replaceChar(patchCharacterReference(c, r.id, { role: e.target.value as ReferenceRole }))}
                                  className="mt-0.5 w-full min-h-[44px] px-2 rounded-lg bg-black/40 border border-white/10 text-xs text-zinc-100">
                                  {REFERENCE_ROLES.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}
                                </select>
                              </label>
                              <input value={r.label} aria-label="Nome da foto" placeholder="Nome (ex.: folha frente)"
                                onChange={(e) => replaceChar(patchCharacterReference(c, r.id, { label: e.target.value }))}
                                className="mt-1 w-full min-h-[44px] px-2 rounded-lg bg-black/40 border border-white/10 text-xs text-zinc-100" />
                              <div className="mt-1 grid grid-cols-2 gap-1">
                                <button type="button" disabled={r.primary} onClick={() => replaceChar(setPrimaryReference(c, r.id))}
                                  className="min-h-[44px] rounded-lg bg-white/8 border border-white/12 text-[11px] font-bold text-zinc-100 disabled:opacity-40">
                                  {r.primary ? '⭐ Principal' : 'Tornar principal'}
                                </button>
                                {confirmDelete === r.id ? (
                                  <button type="button" data-confirmar-apagar-referencia="biblioteca-personagens-fotos-v475"
                                    onClick={() => void deleteRef(c, r.id)}
                                    className="min-h-[44px] rounded-lg bg-red-500 text-white text-[11px] font-black">Confirmar apagar</button>
                                ) : (
                                  <button type="button" onClick={() => setConfirmDelete(r.id)}
                                    className="min-h-[44px] rounded-lg bg-white/8 border border-white/12 text-[11px] font-bold text-zinc-100">Apagar</button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-zinc-400">Ainda sem fotos — importa as folhas da personagem ou escolhe da Galeria abaixo. Sem fotos, só traços de texto e a cara não fica garantida.</p>
                    )}
                    <p className={labelCls}>Ou escolher da Galeria (toca para juntar/tirar)</p>
                    {gallery.length ? (
                      <div className="flex flex-wrap gap-2 pb-1" aria-label="Escolher foto de referência da Galeria">
                        {gallery.slice(0, 24).map((g) => {
                          const active = c.references.some((r) => r.galleryId === g.id);
                          return (
                            <button key={g.id} type="button" aria-pressed={active} title={galleryItemLabel(g)}
                              onClick={() => {
                                const existing = c.references.find((r) => r.galleryId === g.id);
                                replaceChar(existing ? removeCharacterReference(c, existing.id)
                                  : addCharacterReference(c, { role: c.references.length ? 'outra' : 'frente', label: galleryItemLabel(g).slice(0, 60), source: 'galeria', galleryId: g.id }));
                              }}
                              className={`shrink-0 w-[64px] text-left rounded-xl ${active ? 'ring-2 ring-emerald-400' : ''}`}>
                              <img src={g.imageUrl} alt={galleryItemLabel(g)} referrerPolicy="no-referrer" className="w-[64px] h-12 rounded-xl object-cover border border-white/12" />
                              <span className="block mt-0.5 text-[9px] leading-tight text-zinc-300 truncate">{active ? '✓ ' : ''}{galleryItemLabel(g)}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-400">Galeria vazia — importa fotos com o botão verde acima.</p>
                    )}

                    <p className={labelCls}>Looks (@{c.handle}:nome)</p>
                    <div className="space-y-2">
                      {c.looks.map((look) => (
                        <div key={look.id} className="flex gap-2">
                          <input aria-label="Nome do look" className={`${inputCls} !w-28 shrink-0`} value={look.name} autoCapitalize="none" autoCorrect="off"
                            onChange={(e) => patch(c.id, { looks: c.looks.map((l) => l.id === look.id ? { ...l, name: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') } : l) })} />
                          <input aria-label="Descrição do look em inglês" className={inputCls} value={look.descriptionEn}
                            placeholder="wearing… (inglês p/ o prompt)"
                            onChange={(e) => patch(c.id, { looks: c.looks.map((l) => l.id === look.id ? { ...l, descriptionEn: e.target.value } : l) })} />
                        </div>
                      ))}
                      <button type="button" className="min-h-[44px] px-3 rounded-xl bg-white/8 border border-white/12 text-xs font-bold text-zinc-100"
                        onClick={() => patch(c.id, { looks: [...c.looks, { id: `look_${Date.now()}`, name: 'novo', descriptionPt: '', descriptionEn: '' }] })}>
                        ＋ Adicionar look
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {msg && <p className="mt-3 text-[12px] text-emerald-200" role="status">{msg}</p>}

        <div className="mt-4 grid grid-cols-3 gap-2">
          <button type="button" onClick={addCharacter} className="min-h-[48px] rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">＋ Nova</button>
          <button type="button" onClick={exportJson} className="min-h-[48px] rounded-xl bg-white/8 border border-white/12 text-xs font-bold text-zinc-100">⬇️ Exportar</button>
          <button type="button" onClick={() => importRef.current?.click()} className="min-h-[48px] rounded-xl bg-white/8 border border-white/12 text-xs font-bold text-zinc-100">⬆️ Importar</button>
        </div>
        <input ref={importRef} type="file" accept="application/json,.json" className="hidden" aria-label="Importar personagens em JSON"
          onChange={(e) => {
            const file = e.target.files?.[0]; e.target.value = '';
            if (!file) return;
            void file.text().then((text) => {
              const imported = importCharactersJson(text);
              if (imported) { setList(imported); setMsg(`⬆️ ${imported.length} personagem(ns) importada(s).`); }
              else setMsg('❌ Ficheiro inválido — não importei nada.');
            });
          }} />
        <p className="mt-3 text-[10px] leading-relaxed text-zinc-500">
          Guardado só neste telemóvel. Exportar leva traços/looks e os papéis/nomes das referências — as fotos importadas ficam neste telemóvel (não vão no JSON).
        </p>
      </section>
    </div>
  );
}
