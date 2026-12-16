// v338 falhas do teste no telemóvel (v334/v335): causas únicas partilhadas.
// Banner: dispensar e verificar usavam chaves diferentes (com/sem hash),
// por isso o aviso voltava. Lições: contadores liam comprimentos crus
// (estado >120, duplicados) em ecrãs diferentes. Menu do jogo: controlos
// ficavam atrás do menu. Criação: resposta tem de ficar na conversa.
export function updateDismissKey(version: number, hash: string): string {
  return `sm-update-dismissed-${version}-${hash || 'sem-hash'}`;
}
export function lessonsCountOf(lessons: Array<{ id?: string }>): number {
  const ids = new Set<string>();
  for (const l of lessons || []) if (l?.id) ids.add(l.id);
  const n = ids.size || (lessons || []).length;
  return Math.min(120, n); // teto guardado no telemóvel: uma só fonte
}
export function capLessons<T extends { id: string }>(lessons: T[]): T[] {
  const seen = new Set<string>(); const out: T[] = [];
  for (const l of lessons || []) { if (!l?.id || seen.has(l.id)) continue; seen.add(l.id); out.push(l); if (out.length >= 120) break; }
  return out;
}
/** Controlos táteis só quando o menu do jogo está fechado. */
export function gameControlsVisible(menuOpen: boolean): boolean { return !menuOpen; }
/** Endless/Subway nasce de dia: noite herdada = cena preta ao abrir. */
export function previewTimeOfDay(profileId: string, timeOfDay: string | undefined): string {
  if (profileId === 'endless' && timeOfDay === 'night') return 'day';
  return timeOfDay || 'day';
}
export function validatePhoneTestFixes(): boolean {
  return updateDismissKey(338, 'abc') === 'sm-update-dismissed-338-abc'
    && lessonsCountOf(Array.from({ length: 130 }, (_, i) => ({ id: `l${i}` }))) === 120
    && lessonsCountOf([{ id: 'a' }, { id: 'a' }, { id: 'b' }]) === 2
    && capLessons(Array.from({ length: 130 }, (_, i) => ({ id: `l${i}` }))).length === 120
    && gameControlsVisible(true) === false && gameControlsVisible(false) === true
    && previewTimeOfDay('endless', 'night') === 'day'
    && previewTimeOfDay('horror', 'night') === 'night';
}
