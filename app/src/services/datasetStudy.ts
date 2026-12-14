import type { GalleryItem } from '../types/spaceMemory';
import { searchLicensedImages, type LicensedImageResult } from './imageWebSearch';

// v132: estudo automático de datasets licenciados, em segundo plano e limitado.
// - 1 conceito por dia (rotação), no máximo 4 imagens/dia, só com a app aberta.
// - SÓ Openverse/Wikimedia CC0/CC BY/CC BY-SA/domínio público (sem chave).
// - NUNCA bancos stock (Pexels/Pixabay/Unsplash): termos restringem treino IA.
// - Sem raspar Google Imagens/Bing. Atribuição guardada em cada imagem.
// dataset-study-v132

export const DATASET_STUDY_DAILY_LIMIT = 4;
export const DATASET_STUDY_SOURCES = ['Openverse', 'Wikimedia Commons'] as const;

export interface StudyConcept { query: string; labelPt: string; }
export const STUDY_CONCEPTS: StudyConcept[] = [
  { query: 'cat', labelPt: 'gato' }, { query: 'dog', labelPt: 'cão' },
  { query: 'Lisbon tram', labelPt: 'elétrico de Lisboa' }, { query: 'portrait natural light', labelPt: 'retrato luz natural' },
  { query: 'landscape sunset', labelPt: 'paisagem pôr do sol' }, { query: 'car street', labelPt: 'carro na rua' },
  { query: 'bird', labelPt: 'pássaro' }, { query: 'flower macro', labelPt: 'flor macro' },
  { query: 'architecture building', labelPt: 'arquitetura' }, { query: 'food plate', labelPt: 'comida' },
  { query: 'ocean wave', labelPt: 'mar/ondas' }, { query: 'forest trees', labelPt: 'floresta' },
  { query: 'horse', labelPt: 'cavalo' }, { query: 'bicycle city', labelPt: 'bicicleta cidade' },
  { query: 'mountain snow', labelPt: 'montanha neve' }, { query: 'coffee cup', labelPt: 'café' },
  { query: 'butterfly', labelPt: 'borboleta' }, { query: 'train station', labelPt: 'comboio/estação' },
  { query: 'beach Portugal', labelPt: 'praia Portugal' }, { query: 'old town street', labelPt: 'rua cidade antiga' },
  { query: 'fish underwater', labelPt: 'peixe' }, { query: 'guitar musician', labelPt: 'músico/guitarra' },
  { query: 'winter snow village', labelPt: 'aldeia neve' }, { query: 'market vegetables', labelPt: 'mercado' },
];

export interface DatasetStudyState {
  lastRunDay: string;      // YYYY-MM-DD (Europe/Lisbon)
  lastRunAt: number;
  conceptIndex: number;
  totalStudied: number;
  lastConcept: string;
  lastCount: number;
  lastError?: string;
}
const KEY = 'sm_dataset_study_v1';
export const EMPTY_STUDY_STATE: DatasetStudyState = { lastRunDay: '', lastRunAt: 0, conceptIndex: 0, totalStudied: 0, lastConcept: '', lastCount: 0 };

export function lisbonDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function loadDatasetStudyState(): DatasetStudyState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY_STUDY_STATE };
    return { ...EMPTY_STUDY_STATE, ...(JSON.parse(raw) as Partial<DatasetStudyState>) };
  } catch { return { ...EMPTY_STUDY_STATE }; }
}
export function saveDatasetStudyState(state: DatasetStudyState): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota: ignora */ }
}

/** Corre no máximo 1x/dia, só ligado, online e com espaço na galeria. */
export function shouldRunDatasetStudy(
  state: DatasetStudyState,
  opts: { enabled: boolean; autoLearnEnabled: boolean; online: boolean; galleryCount: number; now?: Date },
): boolean {
  if (!opts.enabled || !opts.autoLearnEnabled || !opts.online) return false;
  if (opts.galleryCount >= 230) return false; // proteger armazenamento do telemóvel
  return state.lastRunDay !== lisbonDay(opts.now);
}

export function nextConcept(state: DatasetStudyState): StudyConcept {
  return STUDY_CONCEPTS[((state.conceptIndex % STUDY_CONCEPTS.length) + STUDY_CONCEPTS.length) % STUDY_CONCEPTS.length];
}

/** Filtra stock/duplicados e limita — defesa dupla mesmo se a fonte mudar. */
export function buildStudyItems(
  results: LicensedImageResult[],
  concept: StudyConcept,
  projectId: string,
  existingSourceUrls: Set<string>,
  limit = DATASET_STUDY_DAILY_LIMIT,
): GalleryItem[] {
  const seen = new Set<string>();
  const items: GalleryItem[] = [];
  for (const r of results) {
    if (items.length >= limit) break;
    if (r.trainingExcluded) continue;                       // nunca stock no treino
    if (!(DATASET_STUDY_SOURCES as readonly string[]).includes(r.source)) continue;
    if (!r.imageUrl || existingSourceUrls.has(r.sourceUrl) || seen.has(r.sourceUrl)) continue;
    seen.add(r.sourceUrl);
    items.push({
      id: `img_study_${Date.now()}_${items.length}_${Math.random().toString(36).slice(2, 7)}`,
      projectId, prompt: r.title, mode: 'real',
      provider: `Estudo diário · ${r.source} · ${r.license}`,
      imageUrl: r.imageUrl, createdAt: Date.now(),
      width: r.width || 512, height: r.height || 512,
      sourceKind: 'imported', tags: Array.from(new Set([concept.labelPt, concept.query, ...(r.tags || [])])).slice(0, 10),
      description: r.attribution,
      context: `Estudo automático de dataset licenciado — conceito do dia: ${concept.labelPt} (${concept.query}). ${r.attribution}`,
      sourceUrl: r.sourceUrl, creator: r.creator, license: r.license, attribution: r.attribution,
      learningStatus: 'pending',
    });
  }
  return items;
}

export interface DatasetStudyOutcome { concept: StudyConcept; items: GalleryItem[]; errors: string[]; }

/** Busca o conceito do dia só em fontes CC. Não importa nada sozinho:
 *  quem chama guarda na galeria e manda a visão aprender. */
export async function fetchDailyStudyItems(
  state: DatasetStudyState,
  projectId: string,
  existingSourceUrls: Set<string>,
): Promise<DatasetStudyOutcome> {
  const concept = nextConcept(state);
  const { results, errors } = await searchLicensedImages(concept.query, {
    sources: [...DATASET_STUDY_SOURCES], limit: 12, keys: {},
  });
  return { concept, items: buildStudyItems(results, concept, projectId, existingSourceUrls), errors };
}

export function advanceStudyState(state: DatasetStudyState, concept: StudyConcept, count: number, error?: string): DatasetStudyState {
  return {
    lastRunDay: lisbonDay(), lastRunAt: Date.now(),
    conceptIndex: (state.conceptIndex + 1) % STUDY_CONCEPTS.length,
    totalStudied: state.totalStudied + count,
    lastConcept: `${concept.labelPt} (${concept.query})`, lastCount: count,
    lastError: error || undefined,
  };
}
