// v302 pesquisa ligada à IA + pesquisa que aprende (pedido do Joao
// 2026-12-16): o motor de busca dele (SerpApi, chave só nas Definições do
// telemóvel) entra no estudo/análise de cada jogo com consultas objetivas
// ligadas ao objetivo — género, regras, HUD essencial, controlos e o que
// NÃO pertence. O que a pesquisa acertou fica guardado por género; feedback
// «Fixe» confirma e reutiliza sem pesquisar tudo de novo, «Não fixe»
// invalida e força pesquisa/validação nova. Sem chave: fontes grátis
// atuais, dito honestamente. Nunca se inventa fonte nem se mostra a chave.
export const researchMemoryVersion = 'pesquisa-serpapi-ia-hud-essencial-aprende-v302';

export interface LearnedResearch {
  genre: string;
  at: number;
  queries: string[];
  sources: Array<{ title: string; url: string; origin: string; snippet?: string }>;
  confirmed: boolean; // feedback «Fixe» confirmou esta pesquisa
  failedNote?: string; // «Não fixe»: o que falhou, força pesquisa nova
  uses: number;
}
const KEY = 'space-memory-learned-research-v302';
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const GENRE_HINTS: Array<[RegExp, string]> = [
  [/sobreviv|ondas|zumbi/, 'survival'], [/fps|shooter|tiro|arena/, 'fps'],
  [/futebol|penalti|golo/, 'sports'], [/subway|endless|metro|comboio/, 'endless'],
  [/pesca|peixe|cais/, 'fishing'], [/kart|corrida|pista/, 'racing'],
  [/plataforma|saltar/, 'platform'], [/minecraft|voxel|blocos/, 'sandbox'],
  [/luta|ringue|boxe/, 'fighting'], [/puzzle|labirinto/, 'puzzle'],
  [/tower defense|defesa da torre|defender a base/, 'tower'], [/esconde[- ]?esconde|prop hunt|transformar.*objeto/, 'hide'], [/terror|horror|lanterna|assombrad|camaras da casa|casa abandonada/, 'horror'], // v332 hide/terror antes de fps generico
  [/cidade|transito|carros|mundo aberto/, 'city'], [/aventura|rpg/, 'adventure'],
];
export function guessResearchGenre(text: string): string {
  const t = norm(text);
  // v332 contexto manda: género do projeto aberto (1.ª palavra) ganha
  // ao título herdado — feedback da loja/skins nunca vira fps por
  // «Arena FPS» no nome; loja sem género cai em adventure, não fps.
  const first = t.trim().split(/\s+/)[0];
  const known = ['fps','survival','sports','endless','fishing','racing','platform','sandbox','fighting','puzzle','tower','horror','hide','city','adventure'];
  if (known.includes(first)) return first;
  if (/\b(loja|skins?|skate|hoverboard)\b/.test(t) && !/\b(fps|shooter|tiro)\b/.test(t.split(/\b(loja|skins?|skate)\b/)[0])) return 'adventure';
  return GENRE_HINTS.find(([re]) => re.test(t))?.[1] || 'adventure';
}

const GENRE_QUERY: Record<string, string> = {
  fps: 'FPS arena shooter regras HUD essencial vida munições mira controlos',
  survival: 'FPS sobrevivência ondas regras HUD onda inimigos restantes munições',
  sports: 'futebol jogo regras equipas golos HUD placar relógio controlos chutar passar',
  endless: 'endless runner metro regras 3 faixas moedas HUD pontos controlos deslizar',
  fishing: 'jogo pesca regras lançar recolher HUD peixes apanhados controlos',
  racing: 'kart corrida regras voltas checkpoints HUD posição volta tempo controlos',
  platform: 'plataformas 3D regras saltar checkpoint HUD estrelas controlos',
  sandbox: 'sandbox voxel blocos construir regras inventário HUD hotbar controlos',
  fighting: 'jogo luta 1 contra 1 regras rondas HUD barras de vida controlos soco',
  puzzle: 'puzzle labirinto regras meta HUD movimentos controlos',
  city: 'cidade mundo aberto trânsito semáforos peões carros NPC regras HUD minimapa',
  adventure: 'aventura 3D regras missões HUD vida inventário controlos',
  horror: 'jogo terror regras lanterna bateria chaves monstro patrulha HUD sanidade controlos escapar', // v316
  tower: 'tower defense regras caminho torres custo moedas ondas vidas base HUD controlos colocar melhorar vender', // v316
};
/** Géneros com base de estudo (v319/v316): o estudo periódico roda por aqui. */
export const RESEARCH_GENRES = ['fps', 'survival', 'sports', 'endless', 'fishing', 'racing', 'platform', 'sandbox', 'fighting', 'puzzle', 'city', 'adventure', 'horror', 'tower'];
/** Consultas objetivas: regras, HUD/exclusões e referência visual/YouTube. */
export function objectiveResearchQueries(prompt: string, genre?: string): string[] {
  const g = genre || guessResearchGenre(prompt);
  const base = GENRE_QUERY[g] || GENRE_QUERY.adventure;
  return [
    `${base} gameplay`,
    `${g} game HUD essential elements what to exclude genre rules`,
    `${g} game gameplay reference visual layout camera HUD video`,
  ];
}
const DAY = 86_400_000;
/** Precisa de estudo: sem pesquisa, falhada, por confirmar há >7d ou confirmada há >45d. */
export function researchNeedsStudy(genre: string, now = Date.now()): boolean {
  const r = loadLearnedResearch(genre);
  if (!r || r.failedNote || !r.sources.length) return true;
  return now - r.at > (r.confirmed ? 45 * DAY : 7 * DAY);
}
/** Próximo género a estudar (o mais antigo/sem pesquisa primeiro). */
export function nextGenreToStudy(now = Date.now()): string | null {
  const pending = RESEARCH_GENRES.filter((g) => researchNeedsStudy(g, now));
  if (!pending.length) return null;
  return pending.sort((a, b) => (loadLearnedResearch(a)?.at || 0) - (loadLearnedResearch(b)?.at || 0))[0];
}

function loadAll(): LearnedResearch[] {
  try { const raw = localStorage.getItem(KEY); const list = raw ? JSON.parse(raw) : []; return Array.isArray(list) ? list.filter((r) => r && r.genre) : []; }
  catch { return []; }
}
function saveAll(list: LearnedResearch[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 24))); } catch { /* quota: sem fingir que guardou */ }
}
export function loadLearnedResearch(genre: string): LearnedResearch | null {
  return loadAll().find((r) => r.genre === genre) || null;
}
/** Reutilizar só pesquisa confirmada por «Fixe» e com fontes reais. */
export function reusableResearch(genre: string): LearnedResearch | null {
  const r = loadLearnedResearch(genre);
  return r && r.confirmed && !r.failedNote && r.sources.length >= 1 ? r : null;
}
export function recordResearch(genre: string, queries: string[], sources: LearnedResearch['sources']): LearnedResearch {
  const prev = loadLearnedResearch(genre);
  const entry: LearnedResearch = {
    genre, at: Date.now(), queries: queries.slice(0, 3),
    sources: sources.filter((s) => /^https:\/\//.test(s.url)).slice(0, 6),
    confirmed: !!(prev?.confirmed && !prev.failedNote && sources.length),
    uses: prev?.uses || 0,
  };
  saveAll([entry, ...loadAll().filter((r) => r.genre !== genre)]);
  return entry;
}
export function markResearchReused(genre: string): void {
  const list = loadAll(); const r = list.find((x) => x.genre === genre);
  if (r) { r.uses += 1; saveAll(list); }
}
/** «Fixe» confirma a pesquisa do género; «Não fixe» invalida e força nova. */
export function applyFeedbackToResearch(vote: 'up' | 'down', genre: string, note = ''): string {
  const list = loadAll(); const r = list.find((x) => x.genre === genre);
  if (!r) return '';
  if (vote === 'up') { r.confirmed = true; r.failedNote = undefined; saveAll(list); return `🔎 Pesquisa do género ${genre} confirmada pelo teu «Fixe» — reutilizo-a nas próximas criações sem pesquisar tudo de novo.`; }
  r.confirmed = false; r.failedNote = note.trim().slice(0, 200) || 'feedback Não fixe'; saveAll(list);
  return `🔎 Pesquisa do género ${genre} marcada como falhada pelo teu «Não fixe» — na próxima criação pesquiso e valido de novo.`;
}
export function researchNote(input: { genre: string; reused: boolean; serpApiOn: boolean; sources: number; serpApiQueries?: number; budgetNote?: string }): string {
  if (input.reused) return `🔎 Reutilizei a pesquisa aprendida de ${input.genre} (confirmada pelo teu feedback anterior) — sem gastar pesquisa nova; só pesquiso lacunas/variantes.`;
  const used = input.serpApiOn
    ? ` — pesquisei agora com SerpApi (${input.serpApiQueries ?? 1} consulta(s) objetiva(s) do género) junto às fontes grátis${input.budgetNote ? `; ${input.budgetNote}` : ''}`
    : ' — sem chave SerpApi nas Definições, só fontes grátis atuais';
  return `🔎 Pesquisei agora com consultas objetivas do género ${input.genre} (regras, HUD essencial, controlos, referências visuais, o que não pertence)${used}; ${input.sources} fonte(s) relevantes, fracas/irrelevantes fora, validadas pelo principal/crítico Super. Dá «Fixe» se acertou: fica aprendida para reutilizar.`;
}

export function validateResearchMemory(): boolean {
  const q = objectiveResearchQueries('cria um FPS de sobrevivência por ondas');
  const q2 = objectiveResearchQueries('jogo de futebol puro', 'sports');
  return q[0].includes('sobrevivência') && q[0].includes('HUD') && q.length === 3 && q[2].includes('visual')
    && q2[0].includes('futebol') && guessResearchGenre('pesca no cais') === 'fishing' && guessResearchGenre('hide Esconde-Esconde') === 'hide' && guessResearchGenre('horror Terror — Posto de Câmaras') === 'horror' && guessResearchGenre('loja de skins e skate') !== 'fps' // v332 feedback pelo contexto certo
    && RESEARCH_GENRES.length === 14 && researchNeedsStudy('__genero-sem-pesquisa__')
    && researchNote({ genre: 'fps', reused: true, serpApiOn: false, sources: 2 }).includes('Reutilizei')
    && researchNote({ genre: 'fps', reused: false, serpApiOn: true, sources: 3, serpApiQueries: 2 }).includes('pesquisei agora com SerpApi (2 consulta');
}
