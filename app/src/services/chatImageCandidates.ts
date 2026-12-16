// v339 imagem dentro do chat normal: candidatas reais, escolha da pessoa.
// A imagem aparece na conversa; só entra na Galeria (fonte de verdade)
// quando a pessoa toca Guardar/Abrir no editor. Sem geração por código,
// sem scraping: candidatas vêm dos motores reais existentes.
export interface ChatImageCandidate {
  id: string;
  url: string;
  prompt: string;
  provider: string;
  width: number;
  height: number;
  licensedFallback?: boolean;
  license?: string; attribution?: string; sourceUrl?: string; trainingExcluded?: boolean; // v342 referência
  saved?: boolean;
  best?: boolean;
  reason?: string;
  tags?: string[]; // v340 etiquetas do pedido
  validation?: { status: 'matches' | 'mismatch' | 'unverified'; score?: number; missing: string[]; note: string; at: number };
}

/** Critério honesto e verificável: gerada > licenciada, depois maior
 * resolução real devolvida pelo motor. Nunca gosto inventado. */
export function candidateScore(c: ChatImageCandidate): number {
  const pixels = Math.max(0, c.width || 0) * Math.max(0, c.height || 0);
  return (c.licensedFallback ? 0 : 1_000_000_000) + pixels;
}

export function markBestCandidate(list: ChatImageCandidate[]): ChatImageCandidate[] {
  if (!list.length) return list;
  let bestIdx = 0;
  list.forEach((c, i) => { if (candidateScore(c) > candidateScore(list[bestIdx])) bestIdx = i; });
  return list.map((c, i) => ({
    ...c,
    best: i === bestIdx,
    reason: i === bestIdx
      ? (list.length > 1
        ? `Melhor candidata: ${c.licensedFallback ? 'imagem licenciada (não gerada)' : 'gerada por motor real'} · ${c.width}×${c.height} · ${c.provider}`
        : undefined)
      : undefined,
  }));
}

export function bestCandidate(list: ChatImageCandidate[]): ChatImageCandidate | undefined {
  return markBestCandidate(list).find((c) => c.best) || list[0];
}

export const MAX_CHAT_IMAGE_CANDIDATES = 4;

export function validateChatImageCandidates(): boolean {
  const a: ChatImageCandidate = { id: 'a', url: 'data:image/png;base64,x', prompt: 'gato', provider: 'OVH', width: 512, height: 512 };
  const b: ChatImageCandidate = { id: 'b', url: 'data:image/png;base64,y', prompt: 'gato', provider: 'Kavel', width: 768, height: 768 };
  const lic: ChatImageCandidate = { id: 'c', url: 'https://example.org/x.jpg', prompt: 'gato', provider: 'Licenciada', width: 2000, height: 2000, licensedFallback: true };
  const marked = markBestCandidate([a, b, lic]);
  return marked.filter((c) => c.best).length === 1
    && marked.find((c) => c.best)?.id === 'b' // gerada maior resolução ganha à licenciada
    && /Melhor candidata/.test(marked.find((c) => c.best)?.reason || '')
    && bestCandidate([a])?.id === 'a'
    && MAX_CHAT_IMAGE_CANDIDATES === 4;
}
