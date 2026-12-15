// estilos-favoritos-v181: memória de como o João gosta de trabalhar.
// Uma "receita" guarda efeito + intensidade + opções avançadas +
// ajustes de luz/curvas do momento em que ele avaliou 👍 / guardou como
// favorito — no editor, no trace ou pelo chat. Reutilizável com um toque
// (editor → Efeitos → ⭐ Os meus favoritos) ou por linguagem natural no
// chat ("aplica o meu favorito Noite neon a @carro", "/favoritos").
// Fica no telemóvel (localStorage), sem chaves nem quota; a preferência
// também vira lição para a IA sugerir o estilo certo nas próximas fotos.
import type { EffectOptions } from './effectsGallery';
import type { ImageAdjustments } from '../types/spaceMemory';

export const favoriteStylesVersion = 'estilos-favoritos-v181';
export const FAVORITE_STYLES_KEY = 'sm_favorite_styles_v181';
export const FAVORITE_STYLES_MAX = 24;

export interface FavoriteStyle {
  id: string;
  /** Nome dado pelo João ou gerado (ex.: "Flash suave 70%"). */
  name: string;
  effectId: string;
  effectLabel: string;
  kind: 'code' | 'ai';
  /** Intensidade 20..100. */
  intensity: number;
  opts: Required<Omit<EffectOptions, 'intensity'>>;
  /** Ajustes de luz/curvas/nitidez guardados com a receita (opcional). */
  adjustments?: Partial<ImageAdjustments>;
  recipe?: string[]; // v254 efeito novo criado pelo chat
  source: 'editor' | 'chat' | 'trace';
  /** Avaliação do João: 👍 bom / 👎 mau (mau nunca vira favorito). */
  rating?: 'ok' | 'nok';
  uses: number;
  createdAt: number;
  lastUsedAt: number;
}

const clampNum = (v: unknown, mn: number, mx: number, def: number) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : def;
  return Math.max(mn, Math.min(mx, n));
};

export function parseFavoriteStyles(raw: unknown): FavoriteStyle[] {
  if (!Array.isArray(raw)) return [];
  const out: FavoriteStyle[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const effectId = typeof r.effectId === 'string' ? r.effectId.slice(0, 48) : '';
    const name = typeof r.name === 'string' ? r.name.trim().slice(0, 48) : '';
    if (!effectId || !name) continue;
    const optsRaw = (r.opts && typeof r.opts === 'object' ? r.opts : {}) as Record<string, unknown>;
    out.push({
      id: typeof r.id === 'string' && r.id ? r.id.slice(0, 64) : `fav_${effectId}_${out.length}`,
      name,
      effectId,
      effectLabel: typeof r.effectLabel === 'string' ? r.effectLabel.slice(0, 60) : name,
      kind: r.kind === 'ai' ? 'ai' : 'code',
      intensity: Math.round(clampNum(r.intensity, 20, 100, 100)),
      opts: {
        light: clampNum(optsRaw.light, -60, 60, 0),
        contrast: clampNum(optsRaw.contrast, -60, 80, 0),
        saturation: clampNum(optsRaw.saturation, -80, 100, 0),
        warmth: clampNum(optsRaw.warmth, -60, 60, 0),
        split: clampNum(optsRaw.split, 0.1, 0.9, 0.5),
      },
      adjustments: r.adjustments && typeof r.adjustments === 'object'
        ? (r.adjustments as Partial<ImageAdjustments>) : undefined,
      recipe: Array.isArray(r.recipe) ? r.recipe.filter(x=>typeof x==='string').slice(0,4) : undefined,
      source: r.source === 'chat' || r.source === 'trace' ? r.source : 'editor',
      rating: r.rating === 'ok' || r.rating === 'nok' ? r.rating : undefined,
      uses: Math.max(0, Math.floor(clampNum(r.uses, 0, 9999, 0))),
      createdAt: clampNum(r.createdAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
      lastUsedAt: clampNum(r.lastUsedAt, 0, Number.MAX_SAFE_INTEGER, 0),
    });
    if (out.length >= FAVORITE_STYLES_MAX) break;
  }
  return sortFavoriteStyles(out);
}

/** Favoritos mais usados/recentes primeiro — o menu mostra o gosto dele. */
export function sortFavoriteStyles(list: FavoriteStyle[]): FavoriteStyle[] {
  return [...list].sort((a, b) =>
    (b.uses - a.uses) || (b.lastUsedAt - a.lastUsedAt) || (b.createdAt - a.createdAt));
}

export function loadFavoriteStyles(): FavoriteStyle[] {
  try { return parseFavoriteStyles(JSON.parse(localStorage.getItem(FAVORITE_STYLES_KEY) || '[]')); }
  catch { return []; }
}

export function saveFavoriteStyles(list: FavoriteStyle[]): boolean {
  try {
    localStorage.setItem(FAVORITE_STYLES_KEY, JSON.stringify(parseFavoriteStyles(list).slice(0, FAVORITE_STYLES_MAX)));
    return true;
  } catch { return false; }
}

/** Assinatura da receita: mesmo efeito+opções+ajustes = mesmo favorito. */
export function favoriteSignature(f: Pick<FavoriteStyle, 'effectId' | 'intensity' | 'opts' | 'adjustments' | 'recipe'>): string {
  const adj = f.adjustments || {};
  const adjKeys = ['brightness', 'contrast', 'saturation', 'temperature',
    'curveShadows', 'curveMidtones', 'curveHighlights', 'levelsBlack',
    'levelsWhite', 'levelsGamma', 'sharpness', 'effect', 'effectIntensity'] as const;
  return [
    f.effectId, (f.recipe||[]).join('+'), f.intensity,
    f.opts.light, f.opts.contrast, f.opts.saturation, f.opts.warmth,
    Math.round(f.opts.split * 100),
    ...adjKeys.map((k) => String((adj as Record<string, unknown>)[k] ?? '')),
  ].join('|');
}

export interface NewFavoriteInput {
  name?: string;
  effectId: string;
  effectLabel: string;
  kind?: 'code' | 'ai';
  intensity?: number;
  opts?: Partial<Required<Omit<EffectOptions, 'intensity'>>>;
  adjustments?: Partial<ImageAdjustments>;
  recipe?: string[];
  source?: FavoriteStyle['source'];
  rating?: 'ok' | 'nok';
}

/** Nome legível quando o João não dá um: "Flash 70% · luz -20". */
export function defaultFavoriteName(input: NewFavoriteInput): string {
  const bits: string[] = [];
  const intensity = Math.round(input.intensity ?? 100);
  if (intensity !== 100) bits.push(`${intensity}%`);
  const o = input.opts || {};
  if (o.light) bits.push(`luz ${o.light > 0 ? '+' : ''}${o.light}`);
  if (o.contrast) bits.push(`contraste ${o.contrast > 0 ? '+' : ''}${o.contrast}`);
  if (o.saturation) bits.push(`cor ${o.saturation > 0 ? '+' : ''}${o.saturation}`);
  if (o.warmth) bits.push(o.warmth > 0 ? 'quente' : 'frio');
  return (bits.length ? `${input.effectLabel} ${bits.join(' · ')}` : input.effectLabel).slice(0, 48);
}

/**
 * Guarda (ou atualiza) um favorito. 👎 nunca entra como favorito —
 * devolve null e a lista intacta, para não treinar o gosto ao contrário.
 */
export function upsertFavoriteStyle(
  list: FavoriteStyle[],
  input: NewFavoriteInput,
  now = Date.now(),
): { list: FavoriteStyle[]; saved: FavoriteStyle | null; updated: boolean } {
  if (input.rating === 'nok') return { list, saved: null, updated: false };
  const candidate: FavoriteStyle = {
    id: `fav_${input.effectId}_${now}`,
    name: (input.name?.trim() || defaultFavoriteName(input)).slice(0, 48),
    effectId: input.effectId,
    effectLabel: input.effectLabel,
    kind: input.kind === 'ai' ? 'ai' : 'code',
    intensity: Math.round(clampNum(input.intensity, 20, 100, 100)),
    opts: {
      light: clampNum(input.opts?.light, -60, 60, 0),
      contrast: clampNum(input.opts?.contrast, -60, 80, 0),
      saturation: clampNum(input.opts?.saturation, -80, 100, 0),
      warmth: clampNum(input.opts?.warmth, -60, 60, 0),
      split: clampNum(input.opts?.split, 0.1, 0.9, 0.5),
    },
    adjustments: input.adjustments,
    recipe: input.recipe?.slice(0,4),
    source: input.source || 'editor',
    rating: input.rating,
    uses: 0,
    createdAt: now,
    lastUsedAt: now,
  };
  const sig = favoriteSignature(candidate);
  const existing = list.find((f) => favoriteSignature(f) === sig);
  if (existing) {
    const merged: FavoriteStyle = {
      ...existing,
      name: input.name?.trim() ? candidate.name : existing.name,
      rating: input.rating || existing.rating,
      lastUsedAt: now,
    };
    return {
      list: sortFavoriteStyles(list.map((f) => (f.id === existing.id ? merged : f))),
      saved: merged,
      updated: true,
    };
  }
  return { list: sortFavoriteStyles([candidate, ...list]).slice(0, FAVORITE_STYLES_MAX), saved: candidate, updated: false };
}

/** Regista uma utilização: o favorito sobe no menu e a IA percebe o gosto. */
export function recordFavoriteUse(list: FavoriteStyle[], id: string, now = Date.now()): FavoriteStyle[] {
  return sortFavoriteStyles(list.map((f) =>
    f.id === id ? { ...f, uses: f.uses + 1, lastUsedAt: now } : f));
}

export function removeFavoriteStyle(list: FavoriteStyle[], id: string): FavoriteStyle[] {
  return list.filter((f) => f.id !== id);
}

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

/** Encontra um favorito pelo nome dito no chat ("o meu favorito noite"). */
export function findFavoriteStyle(list: FavoriteStyle[], query: string): FavoriteStyle | undefined {
  const q = norm(query);
  if (!q) return list[0];
  const exact = list.find((f) => norm(f.name) === q);
  if (exact) return exact;
  const scored = list
    .map((f) => {
      const name = norm(f.name);
      const label = norm(f.effectLabel);
      let score = 0;
      if (name.includes(q) || q.includes(name)) score += 80;
      if (label.includes(q) || q.includes(label)) score += 60;
      for (const word of q.split(' ')) {
        if (word.length > 2 && (name.includes(word) || label.includes(word))) score += 12;
      }
      return { f, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.f.uses - a.f.uses);
  return scored[0]?.f;
}

/** Resumo do gosto para lição/prompt: o que ele mais usa e aprovou. */
export function favoritePreferenceSummary(list: FavoriteStyle[]): string {
  if (!list.length) return '';
  const top = sortFavoriteStyles(list).slice(0, 5);
  return `Estilos favoritos do João (guardados por ele, reutilizar quando pedir "o meu estilo/favorito"): ${
    top.map((f) => `“${f.name}” (${f.effectLabel}, ${f.intensity}%, usado ${f.uses}×${f.rating === 'ok' ? ', avaliado 👍' : ''})`).join('; ')
  }.`;
}

/** Texto de lição ao guardar/avaliar: memória de como ele gosta de editar. */
export function favoriteStyleLesson(f: FavoriteStyle, action: 'guardado' | 'usado' | 'avaliado-bom'): string {
  const optsBits = [
    f.intensity !== 100 ? `intensidade ${f.intensity}%` : '',
    f.opts.light ? `luz ${f.opts.light}` : '',
    f.opts.contrast ? `contraste ${f.opts.contrast}` : '',
    f.opts.saturation ? `cor ${f.opts.saturation}` : '',
    f.opts.warmth ? `calor ${f.opts.warmth}` : '',
  ].filter(Boolean).join(', ');
  return `Estilo favorito ${action}: “${f.name}” = ${f.effectLabel}${optsBits ? ` (${optsBits})` : ''} via ${f.source}. É assim que o João gosta de editar; sugerir/reutilizar este estilo nas próximas fotos quando fizer sentido.`;
}
