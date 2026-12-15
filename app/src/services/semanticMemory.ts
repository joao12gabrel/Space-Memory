// memoria-semantica-recast-mapa-projeto-partilha-v238: memória semântica
// local (sem servidor, sem chave, sem download pesado). Embeddings leves
// próprios: tokens PT normalizados + sinónimos + trigramas de caracteres,
// projetados em 256 dimensões e comparados por cosseno. Não é um modelo
// neural grande — é honesto, instantâneo no Android e privado: os registos
// ficam no telemóvel (localStorage), nunca com segredos e nunca misturando
// projetos (projeto ativo + memória global apenas).
export const semanticMemoryVersion = 'memoria-semantica-recast-mapa-projeto-partilha-v238';
export const SEMANTIC_MEMORY_KEY = 'sm_semantic_memory_v238';
export const SEMANTIC_DIMS = 256;
export interface SemanticRecord {
  id: string; text: string; projectId?: string; scope: 'project' | 'global';
  kind: 'user' | 'decision' | 'feedback' | 'game' | 'note'; at: number;
}
export interface SemanticHit { record: SemanticRecord; score: number }

const STOP = new Set('a o e de da do das dos em no na nos nas um uma uns umas que para com por pelo pela pelos pelas se ao aos as os é ser ter como mais muito ja nao sim ou mas quando onde quem qual quais isso isto esse essa este esta meu minha teu tua nosso nossa quero queria pode podes fazer faz'.split(' '));
const SYNONYMS: Record<string, string[]> = {
  jogo: ['game', 'jogar', 'jogavel'], mapa: ['mundo', 'cenario', 'ambiente', 'terreno', 'planta'],
  personagem: ['heroi', 'boneco', 'jogador', 'avatar', 'skin'], musica: ['som', 'audio', 'banda', 'sonora'],
  casa: ['lar', 'habitacao', 'porta', 'interior'], inimigo: ['monstro', 'adversario', 'guarda', 'policia'],
  moeda: ['dinheiro', 'pontos', 'tesouro'], missao: ['objetivo', 'tarefa', 'quest'],
  agua: ['rio', 'lago', 'mar', 'oceano'], floresta: ['bosque', 'arvores', 'selva'],
  cidade: ['ruas', 'predios', 'urbano'], neve: ['gelo', 'inverno', 'frio'],
  deserto: ['dunas', 'areia', 'calor'], arma: ['pistola', 'espada', 'faca', 'tiro'],
  guardar: ['salvar', 'gravar', 'projeto'], partilhar: ['enviar', 'amigos', 'link', 'share'],
  telemovel: ['android', 'mobile', 'celular'], imagem: ['foto', 'fotografia', 'desenho'],
  rapido: ['veloz', 'velocidade', 'correr'], lento: ['devagar', 'calmo'],
};
const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, ' ');
export function semanticTokens(text: string): string[] {
  const raw = norm(text).split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  const out: string[] = [];
  for (const w of raw) {
    out.push(w);
    for (const [root, syns] of Object.entries(SYNONYMS)) {
      if (w === root || syns.includes(w)) out.push(root, ...syns);
    }
    // radical leve PT: tira terminações comuns para casar variantes
    const stem = w.replace(/(ando|endo|indo|ado|ada|ados|adas|ar|er|ir|ou|ei|es|s)$/,'');
    if (stem.length >= 4 && stem !== w) out.push(stem);
  }
  return [...new Set(out)].slice(0, 160);
}
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** Embedding local determinístico (tokens + trigramas), normalizado. */
export function embedSemanticText(text: string): Float32Array {
  const v = new Float32Array(SEMANTIC_DIMS);
  const add = (key: string, weight: number) => {
    const h = hash(key);
    v[h % SEMANTIC_DIMS] += weight * ((h >> 8) % 2 ? 1 : -1);
    v[(h >> 11) % SEMANTIC_DIMS] += weight * 0.5;
  };
  for (const token of semanticTokens(text)) {
    add(`t:${token}`, 1);
    const padded = `  ${token} `;
    for (let i = 0; i + 3 <= padded.length; i++) add(`g:${padded.slice(i, i + 3)}`, 0.32);
  }
  let len = 0; for (const x of v) len += x * x;
  len = Math.sqrt(len) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= len;
  return v;
}
export function semanticCosine(a: Float32Array, b: Float32Array): number {
  let s = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) s += a[i] * b[i];
  return s;
}
const SECRET_RE = /(api[\s_-]?key|password|palavra[-\s]?passe|senha|token|secret|bearer\s+\S+|AIza[0-9A-Za-z_-]{10,}|sk-(?:or-)?[0-9A-Za-z_-]{10,}|nvapi-[0-9A-Za-z_-]{10,}|gsk_[0-9A-Za-z_-]{10,}|hf_[0-9A-Za-z_-]{10,}|ghp_[0-9A-Za-z]{10,})/i;
export const semanticContainsSecret = (text: string) => SECRET_RE.test(text || '');

export function loadSemanticMemory(): SemanticRecord[] {
  try {
    const raw = localStorage.getItem(SEMANTIC_MEMORY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list.filter((r) => r && typeof r.text === 'string' && !semanticContainsSecret(r.text))
      .slice(0, 600).map((r) => ({
        id: String(r.id || `sem_${r.at || 0}`), text: String(r.text).slice(0, 500),
        projectId: r.projectId ? String(r.projectId) : undefined,
        scope: r.scope === 'global' ? 'global' as const : 'project' as const,
        kind: ['user','decision','feedback','game','note'].includes(r.kind) ? r.kind : 'note',
        at: Number(r.at) || 0,
      }));
  } catch { return []; }
}
export function persistSemanticMemory(list: SemanticRecord[]): boolean {
  try { localStorage.setItem(SEMANTIC_MEMORY_KEY, JSON.stringify(list.slice(0, 600))); return true; }
  catch {
    try { localStorage.setItem(SEMANTIC_MEMORY_KEY, JSON.stringify(list.slice(0, 220))); return true; }
    catch { return false; }
  }
}
/** Guarda sem duplicar e sem segredos. Devolve a lista nova. */
export function rememberSemantic(
  list: SemanticRecord[], text: string,
  opts: { projectId?: string; scope?: 'project' | 'global'; kind?: SemanticRecord['kind'] } = {},
): SemanticRecord[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (clean.length < 10 || semanticContainsSecret(clean)) return list;
  const scope = opts.scope || (opts.projectId ? 'project' : 'global');
  const dup = list.findIndex((r) => r.text.toLowerCase() === clean.toLowerCase() && r.projectId === opts.projectId);
  const rec: SemanticRecord = {
    id: dup >= 0 ? list[dup].id : `sem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text: clean, projectId: opts.projectId, scope, kind: opts.kind || 'user', at: Date.now(),
  };
  return [rec, ...list.filter((_, i) => i !== dup)].slice(0, 600);
}
export function rememberSemanticNow(text: string, opts: { projectId?: string; scope?: 'project' | 'global'; kind?: SemanticRecord['kind'] } = {}): boolean {
  const before = loadSemanticMemory();
  const after = rememberSemantic(before, text, opts);
  return after === before ? false : persistSemanticMemory(after);
}
/** Procura só no projeto ativo + global — nunca vaza outros projetos. */
export function searchSemanticMemory(
  list: SemanticRecord[], query: string,
  opts: { projectId?: string; limit?: number; minScore?: number } = {},
): SemanticHit[] {
  const q = embedSemanticText(query);
  const now = Date.now();
  return list
    .filter((r) => r.scope === 'global' || !r.projectId || r.projectId === opts.projectId)
    .map((record) => {
      const base = semanticCosine(q, embedSemanticText(record.text));
      const projectBoost = record.projectId && record.projectId === opts.projectId ? 0.08 : 0;
      const ageDays = Math.max(0, (now - record.at) / 86400000);
      const recency = 0.03 * Math.exp(-ageDays / 45);
      return { record, score: base + projectBoost + recency };
    })
    .filter((h) => h.score >= (opts.minScore ?? 0.16))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 6);
}
export function buildSemanticPromptBlock(query: string, projectId?: string): string {
  if (!query || semanticContainsSecret(query)) return '';
  const hits = searchSemanticMemory(loadSemanticMemory(), query, { projectId, limit: 6, minScore: 0.2 });
  if (!hits.length) return '';
  return `MEMÓRIA SEMÂNTICA LOCAL v238 (recordações relevantes deste projeto/global, ordenadas por significado; usa só se ajudarem e nunca inventes a partir delas):\n${hits.map((h) => `- [${h.record.kind}] ${h.record.text}`).join('\n')}`;
}
export function parseSemanticMemoryCommand(text: string): { query: string } | null {
  const t = (text || '').trim();
  const slash = t.match(/^\/(?:memoria|memória|lembra)\s*(.*)$/i);
  if (slash) return { query: slash[1].trim() || 'projeto jogo' };
  const ask = t.match(/^(?:o que (?:te )?lembras|lembras-te|recordas|o que sabes)\s+(?:sobre|de|do|da|acerca de)?\s*(.+?)\??$/i);
  if (ask?.[1]) return { query: ask[1].trim() };
  return null;
}
export function semanticMemorySummary(query: string, projectId?: string): string {
  const list = loadSemanticMemory();
  const hits = searchSemanticMemory(list, query, { projectId, limit: 8, minScore: 0.08 });
  if (!hits.length) return `🧠 Memória semântica local: ainda não tenho recordações ligadas a “${query}” neste projeto (${list.length} registos guardados no telemóvel). Diz “lembra-te que …” e eu guardo sem segredos.`;
  return `🧠 **Memória semântica — “${query}”** (${list.length} registos locais, sem servidor)\n${hits.map((h) => `• ${h.record.text} _(${Math.round(Math.min(1, h.score) * 100)}% · ${h.record.scope === 'global' ? 'global' : 'este projeto'})_`).join('\n')}`;
}
export function validateSemanticMemory(): { ok: boolean; detail: string } {
  let list: SemanticRecord[] = [];
  list = rememberSemantic(list, 'O jogo da praia tem moedas, um cão e música calma ao pôr do sol', { projectId: 'p1', kind: 'game' });
  list = rememberSemantic(list, 'Prefiro respostas diretas em português de Portugal', { scope: 'global' });
  list = rememberSemantic(list, 'segredo de outro projeto sobre vulcão e lava', { projectId: 'p2', kind: 'game' });
  const before = list.length;
  list = rememberSemantic(list, 'a minha api key é sk-1234567890abcdef', { projectId: 'p1' });
  const hits = searchSemanticMemory(list, 'mapa de areia com dinheiro e animal', { projectId: 'p1' });
  const leak = searchSemanticMemory(list, 'vulcão lava', { projectId: 'p1' }).some((h) => h.record.projectId === 'p2');
  const ok = hits[0]?.record.projectId === 'p1' && !leak && list.length === before
    && semanticCosine(embedSemanticText('jogo de moedas'), embedSemanticText('game com dinheiro')) > 0.1;
  return { ok, detail: `hits=${hits.length} top=${hits[0]?.score.toFixed(2) || '0'} leak=${leak} registos=${list.length}` };
}
export const SEMANTIC_MEMORY_KNOWLEDGE = 'MEMORIA SEMANTICA v238 (memoria-semantica-recast-mapa-projeto-partilha-v238): memoria local por significado (tokens PT+sinonimos+trigramas, cosseno), privada no telemovel, sem servidor/chave/download pesado; recorda decisoes/feedback/jogos do projeto ativo + global, nunca outros projetos nem segredos. Chat: /memoria X, «o que lembras sobre X?», «lembra-te que ...».';
