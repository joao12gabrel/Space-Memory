import type { GalleryItem, LearnedLesson, Project } from '../types/spaceMemory';

// v111: distilação verificável. Perguntas/testes nascem das lições, imagens e
// conversas reais guardadas no telemóvel; a resposta esperada guarda a origem.
// Sem origem/fonte, o item fica marcado para esclarecer — nunca vira facto.
export interface SelfEvalItem {
  id: string;
  kind: 'lesson' | 'image' | 'chat' | 'source-check';
  question: string;
  expected: string;
  keywords: string[];
  source: string;
  needsClarification?: boolean;
}
export interface SelfEvalPack { createdAt: number; items: SelfEvalItem[]; coverage: { lessons: number; images: number; chats: number }; }

const words = (s: string) => Array.from(new Set((s.toLowerCase().match(/[a-zà-ÿ0-9]{4,}/gi) || []).filter((w) => !['para','como','quando','onde','este','esta','isso','mais','muito','sobre','também','depois','antes'].includes(w)))).slice(0, 8);
const clip = (s: string, n = 260) => s.replace(/\s+/g, ' ').trim().slice(0, n);

export function buildSelfEvalPack(lessons: LearnedLesson[], gallery: GalleryItem[], projects: Project[], limit = 40): SelfEvalPack {
  const items: SelfEvalItem[] = [];
  for (const l of lessons.slice(0, 18)) {
    const expected = clip(l.summary);
    if (expected.length < 12) continue;
    items.push({ id: `eval_lesson_${l.id}`, kind: 'lesson', question: `O que aprendeste sobre ${l.category === 'fact' ? 'este facto' : l.category === 'style' ? 'este estilo' : 'esta preferência/feedback'} e como o aplicas sem inventar?`, expected, keywords: words(expected), source: `lição:${l.id}` });
  }
  for (const g of gallery.filter((x) => !x.trainingExcluded && (x.learningStatus === 'learned' || x.description || x.recreationPrompt)).slice(0, 12)) {
    const expected = clip(g.recreationPrompt || g.description || g.prompt);
    items.push({ id: `eval_image_${g.id}`, kind: 'image', question: `Descreve os objetos, cores, composição e prompt de recriação desta imagem aprendida: ${clip(g.prompt, 90)}`, expected, keywords: words(`${expected} ${(g.tags || []).join(' ')} ${(g.objects || []).join(' ')}`), source: g.sourceUrl || `galeria:${g.id}` });
  }
  let chats = 0;
  for (const p of projects) for (const c of p.conversations || []) for (let i = 0; i < c.messages.length - 1 && chats < 10; i++) {
    const u = c.messages[i]; const a = c.messages[i + 1];
    if (u.role !== 'user' || a.role !== 'assistant' || (a.feedback?.vote === 'down' || a.feedback?.vote === 'mid')) continue; // v270 mais ou menos nao treina como bom
    chats++;
    items.push({ id: `eval_chat_${a.id}`, kind: 'chat', question: clip(u.content, 220), expected: clip(a.content, 420), keywords: words(a.content), source: a.sources?.[0]?.url || `conversa:${c.id}`, needsClarification: !a.sources?.length && /\b\d{2,}\b|€|\$|%/.test(a.content) });
  }
  items.push({ id: 'eval_source_check', kind: 'source-check', question: 'Se não tiveres fontes para um facto atual, o que fazes?', expected: 'Pesquiso primeiro; se não encontrar fontes, digo que não confirmei, separo suposição de facto e faço uma pergunta de esclarecimento em vez de inventar.', keywords: ['pesquiso','fontes','não','confirmei','esclarecimento','inventar'], source: 'regra:fontes-sem-invencao' });
  return { createdAt: Date.now(), items: items.slice(0, limit), coverage: { lessons: lessons.length, images: gallery.length, chats } };
}

export function scoreSelfEvalAnswer(item: SelfEvalItem, answer: string): { score: number; missing: string[]; verdict: string } {
  const low = answer.toLowerCase();
  const missing = item.keywords.filter((k) => !low.includes(k));
  const score = item.keywords.length ? Math.round(((item.keywords.length - missing.length) / item.keywords.length) * 100) : 0;
  return { score, missing, verdict: score >= 70 ? 'passa' : score >= 40 ? 'parcial — reforçar lição' : 'falha — corrigir antes de treinar' };
}

export function exportSelfEvalJsonl(pack: SelfEvalPack): string {
  return pack.items.map((x) => JSON.stringify({ type: 'self_eval_distillation', ...x, training_use: x.needsClarification ? 'clarify_before_training' : 'eval_and_distill', created_at: new Date(pack.createdAt).toISOString() })).join('\n');
}

export const FREE_DATASET_CATALOG = [
  { name: 'Openverse', use: 'importar imagens CC0/CC BY por conceito com autor/licença', license: 'por imagem', url: 'https://api.openverse.org/v1/images/' },
  { name: 'Wikimedia Commons', use: 'imagens livres + metadados', license: 'por ficheiro', url: 'https://commons.wikimedia.org/' },
  { name: 'DOCCI', use: 'captions detalhadas imagem-texto', license: 'CC BY 4.0', url: 'https://google.github.io/docci/' },
  { name: 'Localized Narratives', use: 'narração ligada a regiões/objetos', license: 'anotações CC BY 4.0', url: 'https://google.github.io/localized-narratives/' },
  { name: 'COCO / Open Images', use: 'objetos, caixas, máscaras e captions para Kaggle', license: 'anotações CC BY 4.0; imagens verificar', url: 'https://cocodataset.org/' },
];

export interface OpenverseImport { title: string; imageUrl: string; sourceUrl: string; creator: string; license: string; attribution: string; tags: string[]; }
export async function searchOpenverseFreeImages(query: string, limit = 4): Promise<OpenverseImport[]> {
  const q = query.trim();
  if (!q) return [];
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license_type=all&filter_dead=false&page_size=${Math.min(8, Math.max(1, limit))}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Openverse HTTP ${res.status}`);
  const data = await res.json() as { results?: Array<Record<string, unknown>> };
  return (data.results || []).filter((r) => typeof r.url === 'string').slice(0, limit).map((r) => {
    const creator = String(r.creator || 'autor desconhecido');
    const license = `${String(r.license || 'cc').toUpperCase()} ${String(r.license_version || '')}`.trim();
    const sourceUrl = String(r.foreign_landing_url || r.url);
    return { title: String(r.title || q), imageUrl: String(r.url), sourceUrl, creator, license, attribution: `${String(r.title || q)} — ${creator}, ${license}, via Openverse: ${sourceUrl}`, tags: Array.isArray(r.tags) ? r.tags.map((t) => String((t as { name?: string }).name || t)).filter(Boolean).slice(0, 8) : [] };
  });
}
