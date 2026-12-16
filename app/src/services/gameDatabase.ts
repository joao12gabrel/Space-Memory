// v323 base de dados de jogos/referências a alimentar a IA (pedido do
// Joao 2026-12-16): registo estruturado por categoria do que cada jogo
// é — regras, movimento, HUD sim/não, controlos, animações, acessórios,
// mapa/texturas, vida ambiente, assets licenciados e referências —
// mais exemplos do que resultou (Fixe) e correções (Não fixe).
// Alimenta validação Super, blueprint, híbrido e pesquisa aprendida;
// cresce com cada criação/feedback sem duplicar. Exportável no pacote
// de treino limpo (sem chaves nem dados pessoais) para Kaggle/Colab.
// Referências: fontes licenciadas/SerpApi com a chave dele em uso real;
// testes sem chave usam fixtures/fontes grátis. Nunca assets comerciais.
import { GENRE_RULES, genreRuleFor, loadGenreRuleCorrections } from './genreRules';
import { loadLearnedResearch } from './researchMemory';
import { loadVisualRefs } from './visualGameReferences';
import { ambientLifeFor } from './movementLife';

export const gameDatabaseVersion = 'base-dados-jogos-referencias-vida-assets-v323';

export interface LicensedAssetEntry {
  name: string; kind: 'glb' | 'texture' | 'audio' | 'reference';
  source: string; license: string; url: string; genres: string[];
}
/** Catálogo leve de assets licenciados reutilizáveis (fonte/licença
 *  guardadas; verificar por ficheiro antes de uso comercial). */
export const LICENSED_ASSET_CATALOG: LicensedAssetEntry[] = [
  { name: 'KayKit Knight/Barbarian/Mage/Rogue (GLB animado)', kind: 'glb', source: 'KayKit', license: 'CC0', url: 'https://kaylousberg.itch.io/kaykit-adventurers', genres: ['adventure', 'sandbox', 'tower', 'fighting', 'horror'] },
  { name: 'Kenney game assets (modelos/props)', kind: 'glb', source: 'Kenney', license: 'CC0', url: 'https://kenney.nl/assets', genres: ['city', 'racing', 'platform', 'sandbox', 'tower', 'hide'] },
  { name: 'three.js Xbot/Soldier (GLB animado)', kind: 'glb', source: 'three.js examples', license: 'MIT (código) / verificar modelo', url: 'https://threejs.org/examples/', genres: ['fps', 'survival', 'adventure'] },
  { name: 'Poly Haven texturas/HDRI/modelos', kind: 'texture', source: 'Poly Haven', license: 'CC0', url: 'https://polyhaven.com/', genres: ['city', 'adventure', 'sandbox', 'horror', 'racing'] },
  { name: 'Openverse imagens CC0/CC BY', kind: 'reference', source: 'Openverse', license: 'por imagem (CC0/CC BY)', url: 'https://openverse.org/', genres: ['*'] },
  { name: 'Wikimedia Commons imagens livres', kind: 'reference', source: 'Wikimedia Commons', license: 'por ficheiro', url: 'https://commons.wikimedia.org/', genres: ['*'] },
  { name: 'Quaternius packs low-poly animados (verificar licença por pack)', kind: 'glb', source: 'Quaternius', license: 'CC0 na maioria; QAL em kits recentes', url: 'https://quaternius.com/', genres: ['adventure', 'sandbox', 'city', 'horror', 'tower', 'hide'] },
  { name: 'OpenGameArt arte/áudio (só CC0/CC-BY com atribuição)', kind: 'reference', source: 'OpenGameArt', license: 'por item (evitar GPL/share-alike)', url: 'https://opengameart.org/', genres: ['*'] },
  { name: 'FreeToGame screenshots de referência', kind: 'reference', source: 'FreeToGame', license: 'referência apenas, nunca copiar', url: 'https://www.freetogame.com/', genres: ['*'] },
];
export function assetsForGenre(genre: string): LicensedAssetEntry[] {
  const g = genreRuleFor(genre)?.genre || genre;
  return LICENSED_ASSET_CATALOG.filter((a) => a.genres.includes('*') || a.genres.includes(g));
}

/** Vida ambiente por género: sons espaciais leves, rotinas simples e
 *  props vivos nomeados — sem efeitos constantes nem peso no Android. */
export interface AmbientLifeEntry { sounds: string; routines: string; props: string }
const AMBIENT: Record<string, AmbientLifeEntry> = {
  fps: { sounds: 'passos e tiros espaciais, sem música constante', routines: 'inimigos patrulham entre coberturas', props: 'barris, caixas, cartazes da arena' },
  survival: { sounds: 'vento leve entre ondas, portão a abrir', routines: 'ondas entram pelo portão', props: 'reabastecimento, barreiras' },
  fighting: { sounds: 'público discreto, sino da ronda', routines: 'rival aquece entre rondas', props: 'saco de treino, cartazes' },
  sports: { sounds: 'multidão leve, apito', routines: 'jogadores aquecem, guarda-redes salta', props: 'bandeiras, banco, bolas suplentes' },
  fishing: { sounds: 'água, pássaros, bóia', routines: 'peixes saltam, barco balança', props: 'balde, lanternas, juncos' },
  endless: { sounds: 'comboios ao longe, moedas', routines: 'perseguidor no arranque/tropeço', props: 'cones, cartazes da estação' },
  racing: { sounds: 'motor e pneus, público na meta', routines: 'rivais na grelha', props: 'pneus, cones, bandeiras' },
  platform: { sounds: 'pássaros, vento leve', routines: 'animais vagueiam', props: 'flores, cogumelos, bandeira' },
  sandbox: { sounds: 'pássaros, madeira/pedra ao colocar', routines: 'animais vagueiam, monstro só se pedido', props: 'tochas, baú, mesa de trabalho' },
  city: { sounds: 'trânsito leve, buzinas raras, passos', routines: 'peões nos passeios, carros param no vermelho', props: 'lojas nomeadas, semáforos, comboio elevado' },
  adventure: { sounds: 'pássaros, rio, vento nas árvores', routines: 'NPCs com rotinas simples, animais', props: 'casas, fogueira, itens de missão' },
  puzzle: { sounds: 'eco leve, porta a abrir', routines: '—', props: 'tochas, chaves brilhantes' },
  horror: { sounds: 'madeira a ranger, respiração, sustos pontuais', routines: 'monstro patrulha entre salas', props: 'lanterna, pilhas, monitores' },
  tower: { sounds: 'torres a disparar, moedas', routines: 'monstros seguem o caminho', props: 'bandeiras da base, portão' },
  hide: { sounds: 'passos do caçador, relógio', routines: 'caçador procura sala a sala', props: 'objetos transformáveis nomeados' },
};
export function ambientLifeEntry(genre: string): AmbientLifeEntry {
  const g = genreRuleFor(genre)?.genre || genre;
  return AMBIENT[g] || AMBIENT.adventure;
}

export interface GameDatabaseRecord {
  genre: string; label: string;
  movement: string; winLose: string; hudOn: string[]; hudOff: string[];
  controls: string; animations: string; accessories: string; camera: string;
  mapTextures: string; ambientLife: AmbientLifeEntry & { birds: number; groundAnimals: number };
  assets: LicensedAssetEntry[];
  references: Array<{ title: string; url: string; origin: string; license?: string }>;
  confirmedExamples: string[]; corrections: string[];
  researchConfirmed: boolean; updatedAt: number;
}
const MAP_TEXTURES: Record<string, string> = {
  fps: 'arena fechada de betão, paredes/coberturas texturadas', survival: 'arena fechada, portão das ondas',
  fighting: 'ringue com lona/cordas/postes', sports: 'campo de relva com linhas, balizas com redes',
  fishing: 'lago/cais de madeira, água e juncos', endless: 'metro 3 faixas, comboios texturados, carris',
  racing: 'pista fechada asfalto/kerbs/checkpoints', platform: 'plataformas, escadas/rampas, meta',
  sandbox: 'mundo voxel, blocos texturados, base/castelo', city: 'ruas asfalto, passeios, lojas, semáforos',
  adventure: 'mundo aberto por biomas, casas', puzzle: 'labirinto fechado, portas/chaves',
  horror: 'casa/corredor escuro, saída trancada', tower: 'caminho em S, base, espaços de torres',
  hide: 'quarto com objetos transformáveis',
};

/** Exemplos/correções aprendidos por género (dedupe, teto curto). */
const KEY = 'sm_game_database_examples_v323';
interface Example { genre: string; kind: 'confirmed' | 'correction'; note: string; at: number }
function loadExamples(): Example[] {
  try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.genre && x.note) : []; } catch { return []; }
}
export function recordGameDatabaseExample(vote: 'up' | 'down' | 'mid', genre: string, note = ''): string {
  const r = genreRuleFor(genre); if (!r || vote === 'mid') return '';
  const clean = note.trim().slice(0, 200) || (vote === 'up' ? 'criação confirmada pelo feedback' : '');
  if (!clean) return '';
  const kind = vote === 'up' ? 'confirmed' : 'correction';
  const list = loadExamples().filter((e) => !(e.genre === r.genre && e.kind === kind && e.note === clean));
  list.unshift({ genre: r.genre, kind, note: clean, at: Date.now() });
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 120))); } catch { /* quota */ }
  return vote === 'up'
    ? `🗄️ Base de dados de ${r.label}: exemplo confirmado guardado — alimenta as próximas criações deste género.`
    : `🗄️ Base de dados de ${r.label}: correção guardada — não se repete nas próximas criações.`;
}

export function gameDatabaseRecord(genre: string): GameDatabaseRecord | null {
  const rule = genreRuleFor(genre); if (!rule) return null;
  const research = loadLearnedResearch(rule.genre);
  const visual = loadVisualRefs(rule.genre);
  const refs = new Map<string, GameDatabaseRecord['references'][number]>();
  for (const s of research?.sources || []) if (/^https:\/\//.test(s.url)) refs.set(s.url, { title: s.title, url: s.url, origin: s.origin });
  for (const v of visual?.refs || []) if (/^https:\/\//.test(v.url)) refs.set(v.url, { title: v.title, url: v.url, origin: v.origin, license: v.license });
  const examples = loadExamples().filter((e) => e.genre === rule.genre);
  const life = ambientLifeFor(undefined, rule.genre);
  return {
    genre: rule.genre, label: rule.label, movement: rule.movement, winLose: rule.winLose,
    hudOn: rule.hudOn, hudOff: rule.hudOff, controls: rule.controls, animations: rule.animations,
    accessories: rule.accessories, camera: rule.camera,
    mapTextures: MAP_TEXTURES[rule.genre] || 'mapa do género com texturas próprias',
    ambientLife: { ...ambientLifeEntry(rule.genre), birds: life.birds, groundAnimals: life.groundAnimals },
    assets: assetsForGenre(rule.genre),
    references: [...refs.values()].slice(0, 8),
    confirmedExamples: examples.filter((e) => e.kind === 'confirmed').map((e) => e.note).slice(0, 4),
    corrections: [...new Set([...examples.filter((e) => e.kind === 'correction').map((e) => e.note), ...loadGenreRuleCorrections(rule.genre)])].slice(0, 4),
    researchConfirmed: !!research?.confirmed,
    updatedAt: Math.max(research?.at || 0, visual?.at || 0, examples[0]?.at || 0),
  };
}
export function gameDatabaseAll(): GameDatabaseRecord[] {
  return GENRE_RULES.map((r) => gameDatabaseRecord(r.genre)!).filter(Boolean);
}
/** Nota compacta para validação Super/blueprint/híbrido. */
export function gameDatabaseNote(genre: string): string {
  const d = gameDatabaseRecord(genre); if (!d) return '';
  return `🗄️ Base de dados ${d.label}: mapa/texturas — ${d.mapTextures}. Vida ambiente — ${d.ambientLife.routines}; sons: ${d.ambientLife.sounds}; props: ${d.ambientLife.props}. Assets licenciados reutilizáveis: ${d.assets.map((a) => `${a.name} (${a.license})`).join(' · ')}. Referências guardadas: ${d.references.length}${d.researchConfirmed ? ' (pesquisa confirmada)' : ''}.${d.confirmedExamples.length ? ` Resultou (Fixe): ${d.confirmedExamples.join(' | ')}.` : ''}${d.corrections.length ? ` Corrigir (Não fixe): ${d.corrections.join(' | ')}.` : ''}`;
}
/** Export limpo para Kaggle/Colab: sem chaves, sem dados pessoais. */
export function exportGameDatabaseJsonl(): string {
  return gameDatabaseAll().map((d) => JSON.stringify({
    type: 'game_database_genre', version: gameDatabaseVersion, genre: d.genre, label: d.label,
    movement: d.movement, win_lose: d.winLose, hud_on: d.hudOn, hud_off: d.hudOff,
    controls: d.controls, animations: d.animations, accessories: d.accessories, camera: d.camera,
    map_textures: d.mapTextures, ambient_life: d.ambientLife,
    assets: d.assets.map((a) => ({ name: a.name, kind: a.kind, source: a.source, license: a.license, url: a.url })),
    references: d.references, confirmed_examples: d.confirmedExamples, corrections: d.corrections,
    research_confirmed: d.researchConfirmed, training_use: 'genre_knowledge',
  })).join('\n');
}
export function validateGameDatabase(): boolean {
  const all = gameDatabaseAll();
  const endless = gameDatabaseRecord('endless')!;
  const jsonl = exportGameDatabaseJsonl();
  return all.length === 15
    && all.every((d) => d.mapTextures && d.ambientLife.sounds && d.assets.length >= 2 && d.assets.every((a) => a.license && /^https:\/\//.test(a.url)))
    && endless.hudOff.includes('barra de vida') && endless.mapTextures.includes('comboios')
    && assetsForGenre('city').some((a) => a.source === 'Kenney')
    && gameDatabaseNote('fps').includes('Base de dados')
    && jsonl.includes('game_database_genre') && !/api[_-]?key|serpapiKey|password/i.test(jsonl);
}
