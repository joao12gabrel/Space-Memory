// lista-ux-teste-passo-v343: correções do teste passo a passo (v336 servido).
// Pesquisa na conversa: ocorrências navegáveis anterior/seguinte com
// destaque, em vez de só filtrar a lista. Botões: estado evidente.
// Câmara da pré-visualização: zoom alto aproxima (realisticCameraFraming),
// por isso zoom herdado >1.45 punha a cabeça gigante a tapar o jogo.

export interface SearchHit { messageId: string; occurrence: number }
export function conversationSearchHits(
  messages: Array<{ id: string; content: string }>,
  query: string,
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = [];
  for (const m of messages || []) {
    const text = (m.content || '').toLowerCase();
    let from = 0; let occurrence = 0;
    for (;;) {
      const at = text.indexOf(q, from);
      if (at < 0) break;
      hits.push({ messageId: m.id, occurrence });
      occurrence += 1;
      from = at + Math.max(1, q.length);
    }
  }
  return hits;
}
/** Índice seguinte/anterior com volta ao início/fim. -1 sem ocorrências. */
export function stepSearchHit(current: number, total: number, dir: 1 | -1): number {
  if (total <= 0) return -1;
  if (current < 0 || current >= total) return dir === 1 ? 0 : total - 1;
  return (current + dir + total) % total;
}
/** Parte o texto em segmentos para destacar a ocorrência ativa. */
export function highlightSegments(
  text: string,
  query: string,
  activeOccurrence: number,
): Array<{ text: string; hit: boolean; active: boolean }> {
  const q = query.trim();
  if (!q) return [{ text, hit: false, active: false }];
  const lower = text.toLowerCase(); const needle = q.toLowerCase();
  const out: Array<{ text: string; hit: boolean; active: boolean }> = [];
  let from = 0; let occurrence = 0;
  for (;;) {
    const at = lower.indexOf(needle, from);
    if (at < 0) break;
    if (at > from) out.push({ text: text.slice(from, at), hit: false, active: false });
    out.push({ text: text.slice(at, at + q.length), hit: true, active: occurrence === activeOccurrence });
    occurrence += 1;
    from = at + Math.max(1, q.length);
  }
  if (from < text.length) out.push({ text: text.slice(from), hit: false, active: false });
  return out.length ? out : [{ text, hit: false, active: false }];
}

/** Enviar: desativado nunca verde; ativo evidente. */
export function sendButtonState(hasContent: boolean, thinking: boolean): 'disabled' | 'ready' | 'busy' {
  if (thinking) return 'busy';
  return hasContent ? 'ready' : 'disabled';
}
export function internetButtonLabel(enabled: boolean): string {
  return enabled ? 'Internet ligada' : 'Internet desligada';
}

/** Zoom de 3ª pessoa na pré-visualização: teto para não tapar o jogo. */
export function previewCameraZoom(zoom: number | undefined, firstPerson: boolean): number {
  if (firstPerson) return 0.22;
  const z = Number.isFinite(zoom) && (zoom as number) > 0 ? (zoom as number) : 1.35;
  return Math.max(0.7, Math.min(1.45, z));
}

export function validateUxStepFixes(): boolean {
  const msgs = [
    { id: 'a', content: 'gato e outro Gato' },
    { id: 'b', content: 'sem nada' },
    { id: 'c', content: 'gato' },
  ];
  const hits = conversationSearchHits(msgs, 'gato');
  const seg = highlightSegments('gato e gato', 'gato', 1);
  return hits.length === 3 && hits[1].messageId === 'a' && hits[1].occurrence === 1
    && stepSearchHit(2, 3, 1) === 0 && stepSearchHit(0, 3, -1) === 2
    && stepSearchHit(-1, 0, 1) === -1
    && seg.filter((s) => s.hit).length === 2 && seg.some((s) => s.active && s.text === 'gato')
    && sendButtonState(false, false) === 'disabled'
    && sendButtonState(true, false) === 'ready'
    && sendButtonState(true, true) === 'busy'
    && internetButtonLabel(true) === 'Internet ligada'
    && previewCameraZoom(2.05, false) === 1.45
    && previewCameraZoom(1.12, false) === 1.12
    && previewCameraZoom(1.35, true) === 0.22;
}
