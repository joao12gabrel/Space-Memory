// personagens-opsis-leve-v475: fase 1 estilo Opsis em versão leve —
// personagem guardada no telemóvel (nome/@handle, traços fixos,
// looks, foto(s) de referência da Galeria, perfil/voz em texto) e
// @menção nos prompts de imagem/vídeo que expande para os traços em
// inglês sujeito-primeiro. Ideia/formato abertos inspirados no Opsis
// (Apache-2.0); código próprio, nada copiado. Sem foto de referência
// nunca se inventa um rosto: só traços de texto, dito honestamente.
export const CHARACTERS_V475 = 'personagens-opsis-leve-v475';
export const CHARACTERS_KEY = 'sm_characters_v475';
export const CHARACTERS_EVENT = 'sm-characters-changed';
// biblioteca-personagens-fotos-v475 (fase 1.1, ideia do Joao): fotos
// importadas guardadas no telemovel com nome/papel, para o sistema
// usar o que esta guardado em vez de inventar caras. Mesmo com
// fotos, o modelo imagina a partir da referencia: cara exata nao
// fica garantida, dito honestamente na UI.
export const CHARACTERS_LIBRARY_V475 = 'biblioteca-personagens-fotos-v475';
export const CHARACTERS_PHOTOS_EVENT = 'sm-character-photos-changed';
export const REFERENCE_ROLES = [
  { id: 'frente', label: 'Cara de frente' },
  { id: 'perfil', label: 'Perfil' },
  { id: 'corpo', label: 'Corpo inteiro' },
  { id: 'expressao', label: 'Expressão' },
  { id: 'pose', label: 'Pose' },
  { id: 'outra', label: 'Outra' },
] as const;
export type ReferenceRole = typeof REFERENCE_ROLES[number]['id'];
export const referenceRoleLabel = (role: string) =>
  REFERENCE_ROLES.find((r) => r.id === role)?.label || 'Outra';
export interface CharacterReference {
  id: string;
  role: ReferenceRole;
  label: string;
  source: 'galeria' | 'importada';
  galleryId?: string; // GalleryItem id
  photoId?: string; // foto importada em IndexedDB (so neste telemovel)
  primary: boolean;
  createdAt: number;
}

export interface CharacterLook {
  id: string;
  name: string; // ex.: praia -> @mia:praia
  descriptionPt: string;
  descriptionEn: string;
  referenceId?: string; // GalleryItem id, opcional
}
export interface Character {
  id: string;
  name: string;
  handle: string; // sem @, ex.: mia
  traitsPt: string;
  traitsEn: string; // fragmento sujeito-primeiro para o prompt final
  looks: CharacterLook[];
  referenceIds: string[]; // legado fase 1: GalleryItem ids (derivado)
  references: CharacterReference[]; // biblioteca-personagens-fotos-v475
  profileNote?: string; // personalidade/voz em texto, opcional
  updatedAt: number;
}

export const DEFAULT_CHARACTERS: Character[] = [
  {
    id: 'char_mia',
    name: 'Mia',
    handle: 'mia',
    traitsPt: '18 anos, cabelo ruivo longo ondulado, óculos redondos, sardas leves, realista, nunca anime',
    traitsEn: 'Mia, an 18-year-old young woman with long wavy red hair, round glasses and very light freckles, photorealistic, natural skin texture, never anime',
    looks: [
      { id: 'look_mia_praia', name: 'praia', descriptionPt: 'roupa de praia leve, luz de verão', descriptionEn: 'wearing a light summer beach outfit, bright summer light' },
    ],
    referenceIds: [],
    references: [],
    profileNote: '',
    updatedAt: 0,
  },
  {
    id: 'char_bigodes',
    name: 'Senhor Bigodes',
    handle: 'bigodes',
    // Traços só das folhas aprovadas pelo Joao (2026-12-26): bigode
    // enorme, boina, óculos redondos. Cara exata só com foto dele.
    traitsPt: 'bigode enorme, boina, óculos redondos, personagem cómica realista',
    traitsEn: 'Senhor Bigodes, a funny realistic man with a huge moustache, a flat cap beret and round glasses, photorealistic, natural skin texture',
    looks: [],
    referenceIds: [],
    references: [],
    profileNote: '',
    updatedAt: 0,
  },
];

const normHandle = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_-]/g, '').slice(0, 32);

function sanitizeCharacter(raw: unknown): Character | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const handle = normHandle(String(r.handle || ''));
  const name = String(r.name || '').trim().slice(0, 60);
  if (!handle || !name) return null;
  const looks = Array.isArray(r.looks) ? r.looks.slice(0, 12).map((l) => {
    const x = (l || {}) as Record<string, unknown>;
    return {
      id: String(x.id || `look_${Math.random().toString(36).slice(2, 8)}`),
      name: normHandle(String(x.name || '')),
      descriptionPt: String(x.descriptionPt || '').slice(0, 200),
      descriptionEn: String(x.descriptionEn || '').slice(0, 300),
      referenceId: x.referenceId ? String(x.referenceId).slice(0, 120) : undefined,
    } as CharacterLook;
  }).filter((l) => l.name) : [];
  const roleIds = new Set<string>(REFERENCE_ROLES.map((x) => x.id));
  let references: CharacterReference[] = Array.isArray(r.references) ? r.references.slice(0, 12).map((x): CharacterReference | null => {
    const y = (x || {}) as Record<string, unknown>;
    const galleryId = y.galleryId ? String(y.galleryId).slice(0, 120) : undefined;
    const photoId = y.photoId ? String(y.photoId).slice(0, 120) : undefined;
    if (!galleryId && !photoId) return null;
    return {
      id: String(y.id || `ref_${Math.random().toString(36).slice(2, 8)}`).slice(0, 80),
      role: (roleIds.has(String(y.role)) ? String(y.role) : 'outra') as ReferenceRole,
      label: String(y.label || '').slice(0, 80),
      source: photoId ? 'importada' as const : 'galeria' as const,
      galleryId, photoId,
      primary: !!y.primary,
      createdAt: Number(y.createdAt) || 0,
    };
  }).filter((x): x is CharacterReference => !!x) : [];
  if (!references.length && Array.isArray(r.referenceIds)) {
    references = r.referenceIds.map((x) => String(x).slice(0, 120)).filter(Boolean).slice(0, 6)
      .map((galleryId, i) => ({ id: `ref_gal_${galleryId}`, role: 'frente' as ReferenceRole, label: '', source: 'galeria' as const, galleryId, primary: i === 0, createdAt: 0 }));
  }
  if (references.length && !references.some((x) => x.primary)) references[0] = { ...references[0], primary: true };
  let seenPrimary = false;
  references = references.map((x) => { if (x.primary && seenPrimary) return { ...x, primary: false }; if (x.primary) seenPrimary = true; return x; });
  return {
    id: String(r.id || `char_${handle}`).slice(0, 80),
    name,
    handle,
    traitsPt: String(r.traitsPt || '').slice(0, 400),
    traitsEn: String(r.traitsEn || '').slice(0, 500),
    looks,
    referenceIds: references.filter((x) => x.galleryId).map((x) => x.galleryId as string),
    references,
    profileNote: String(r.profileNote || '').slice(0, 400),
    updatedAt: Number(r.updatedAt) || 0,
  };
}

export function loadCharacters(): Character[] {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(CHARACTERS_KEY);
    // videos-flow-biblioteca-v475: biblioteca comeca VAZIA para
    // utilizador novo — nomes nao vem pre-preenchidos (pedido do
    // Joao). Quem ja guardou personagens continua a ve-las.
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed) ? parsed.map(sanitizeCharacter).filter((c): c is Character => !!c) : [];
    return list.slice(0, 24);
  } catch {
    return [];
  }
}

export function saveCharacters(list: Character[]): Character[] {
  const clean = list.map(sanitizeCharacter).filter((c): c is Character => !!c).slice(0, 24);
  try { localStorage.setItem(CHARACTERS_KEY, JSON.stringify(clean)); } catch { /* quota: fica em memória */ }
  try { window.dispatchEvent(new Event(CHARACTERS_EVENT)); } catch { /* sem window (tester) */ }
  return clean;
}

export const primaryReference = (c: Character): CharacterReference | undefined =>
  c.references.find((r) => r.primary) || c.references[0];
/** Referencias ordenadas: principal primeiro, depois frente/perfil/
 *  corpo/expressao/pose. Maximo 4 para caminhos multi-imagem. */
export function orderedReferences(c: Character, max = 4): CharacterReference[] {
  const order: Record<string, number> = { frente: 0, perfil: 1, corpo: 2, expressao: 3, pose: 4, outra: 5 };
  return [...c.references].sort((a, b) =>
    Number(b.primary) - Number(a.primary) || (order[a.role] ?? 9) - (order[b.role] ?? 9) || a.createdAt - b.createdAt).slice(0, max);
}
const withRefs = (c: Character, references: CharacterReference[]): Character => {
  let refs = references.slice(0, 12);
  if (refs.length && !refs.some((r) => r.primary)) refs = refs.map((r, i) => i === 0 ? { ...r, primary: true } : r);
  return { ...c, references: refs, referenceIds: refs.filter((r) => r.galleryId).map((r) => r.galleryId as string) };
};
export const addCharacterReference = (c: Character, ref: Omit<CharacterReference, 'id' | 'createdAt' | 'primary'> & { primary?: boolean }): Character =>
  withRefs(c, [...c.references.map((r) => ref.primary ? { ...r, primary: false } : r),
    { ...ref, id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, primary: !!ref.primary || !c.references.length, createdAt: Date.now() }]);
export const removeCharacterReference = (c: Character, refId: string): Character =>
  withRefs(c, c.references.filter((r) => r.id !== refId));
export const setPrimaryReference = (c: Character, refId: string): Character =>
  withRefs(c, c.references.map((r) => ({ ...r, primary: r.id === refId })));
export const patchCharacterReference = (c: Character, refId: string, p: Partial<Pick<CharacterReference, 'role' | 'label'>>): Character =>
  withRefs(c, c.references.map((r) => r.id === refId ? { ...r, ...p } : r));
/** Origem registada no pedido de video/Biblioteca. */
export const mentionOrigin = (m: CharacterMention) => ({
  handle: m.character.handle, name: m.character.name,
  roles: m.references.map((r) => referenceRoleLabel(r.role)),
});

export interface CharacterMention {
  character: Character;
  look?: CharacterLook;
  referenceId?: string; // GalleryItem principal (legado fase 1)
  references: CharacterReference[]; // principal primeiro, max 4
}
export interface ExpandedMentions {
  /** Cena com @mia substituído pelo nome (para o resto do fluxo). */
  sceneText: string;
  /** Fragmento EN sujeito-primeiro para o prompt final ('' sem menções). */
  promptFragment: string;
  mentions: CharacterMention[];
  /** Notas honestas PT (sem foto = só traços, cara não garantida). */
  notes: string[];
}

const MENTION_RE = /@([a-zA-Z][a-zA-Z0-9_-]*)(?::([a-zA-Z][a-zA-Z0-9_-]*))?/g;

/** Expande @mia, @mia:praia, @bigodes (e duas juntas = elenco).
 *  Handles desconhecidos ficam como estão (ex.: @foto da galeria). */
export function expandCharacterMentions(text: string, characters: Character[] = loadCharacters()): ExpandedMentions {
  const byHandle = new Map(characters.map((c) => [c.handle, c]));
  const mentions: CharacterMention[] = [];
  const sceneText = (text || '').replace(MENTION_RE, (whole, handleRaw: string, lookRaw?: string) => {
    const character = byHandle.get(normHandle(handleRaw));
    if (!character) return whole;
    const look = lookRaw ? character.looks.find((l) => l.name === normHandle(lookRaw)) : undefined;
    if (!mentions.some((m) => m.character.id === character.id && m.look?.id === look?.id)) {
      const refs = orderedReferences(character);
      const lookRef = look?.referenceId ? refs.find((r) => r.galleryId === look.referenceId) : undefined;
      const ordered = lookRef ? [lookRef, ...refs.filter((r) => r.id !== lookRef.id)] : refs;
      mentions.push({ character, look, references: ordered, referenceId: ordered.find((r) => r.galleryId)?.galleryId });
    }
    return character.name;
  });
  if (!mentions.length) return { sceneText, promptFragment: '', mentions, notes: [] };
  const parts = mentions.map(({ character, look, references }) => {
    const traits = character.traitsEn.trim() || character.name;
    const lookEn = look?.descriptionEn.trim() ? `, ${look.descriptionEn.trim()}` : '';
    const ref = references.length
      ? ', same face and identity as the reference photo of this character, recognizable as the same person'
      : '';
    return `${traits}${lookEn}${ref}`;
  });
  const promptFragment = mentions.length > 1
    ? `${parts.join(' together with ')}, both clearly visible in the center, correct anatomy, no merged faces`
    : `${parts[0]}, main subject clearly visible in the center`;
  const notes = mentions.map(({ character, references }) => references.length
    ? `🎭 @${character.handle}: ${references.length} foto(s) de referência guardada(s) (${references.map((r) => referenceRoleLabel(r.role)).join(', ')}) — a principal vai anexada nos caminhos que aceitam referência (Kaggle/img2img/vídeo); o FLUX e a fila Render geram do texto. O modelo imagina a partir da referência, a cara exata não fica garantida.`
    : `🎭 @${character.handle}: sem foto de referência guardada — uso só os traços de texto, a cara exata não fica garantida. Importa fotos em Personagens para fixar a cara.`);
  return { sceneText, promptFragment, mentions, notes };
}

/** Junta o fragmento da personagem ao prompt final, sujeito primeiro:
 *  a personagem abre o prompt, a cena vem a seguir. */
export function applyCharacterFragment(prompt: string, expanded: ExpandedMentions): string {
  if (!expanded.promptFragment) return prompt;
  const clean = (prompt || '').trim().replace(/[.\s]+$/, '');
  return clean ? `${expanded.promptFragment}, ${clean}`.slice(0, 700) : expanded.promptFragment;
}

export function exportCharactersJson(list: Character[] = loadCharacters()): string {
  return JSON.stringify({ app: 'space-memory', kind: 'personagens', version: CHARACTERS_LIBRARY_V475, nota: 'Metadados das referencias (papeis/nomes) vao no JSON; as fotos importadas ficam neste telemovel.', characters: list }, null, 1);
}

export function importCharactersJson(json: string): Character[] | null {
  try {
    const parsed = JSON.parse(json) as { characters?: unknown };
    const arr = Array.isArray(parsed?.characters) ? parsed.characters : Array.isArray(parsed) ? parsed : null;
    if (!arr) return null;
    const list = arr.map(sanitizeCharacter).filter((c): c is Character => !!c);
    return list.length ? saveCharacters(list) : null;
  } catch { return null; }
}

// videos-flow-biblioteca-v475: página de Vídeos estilo Google
// Flow/OpenArt a pedido do Joao — biblioteca de cartões com foto e
// nome no topo, tocar seleciona e insere o @nome no prompt, e
// «Adicionar imagem» importa a foto e pede o nome a dar. Reutiliza
// esta biblioteca (sem sistema duplicado): nome novo cria
// personagem, nome existente junta a foto como referência dela.
export const FLOW_LIBRARY_V475 = 'videos-flow-biblioteca-v475';
/** Nome dado pela pessoa -> @handle (ex.: "Senhor Bigodes" -> senhorbigodes). */
export const handleFromName = (name: string): string =>
  normHandle((name || '').trim().replace(/\s+/g, '')) || 'personagem';
/** Tocar no cartão: seleciona insere @handle no prompt; tocar outra
 *  vez desseleciona e tira o @handle. Nunca duplica a menção. */
export function toggleMentionInPrompt(prompt: string, handle: string): { prompt: string; selected: boolean } {
  const h = normHandle(handle);
  const re = new RegExp(`(^|\\s)@${h}(?::[a-zA-Z][a-zA-Z0-9_-]*)?(?=\\s|$)`);
  if (re.test(prompt || '')) {
    return { prompt: (prompt || '').replace(re, ' ').replace(/\s{2,}/g, ' ').trim(), selected: false };
  }
  const base = (prompt || '').trim();
  return { prompt: base ? `${base} @${h} ` : `@${h} `, selected: true };
}
export const promptHasMention = (prompt: string, handle: string): boolean =>
  new RegExp(`(^|\\s)@${normHandle(handle)}(?::|\\s|$)`).test(prompt || '');
/** «Adicionar imagem» com nome: cria personagem nova com a foto como
 *  principal, ou junta a foto à personagem com esse @handle. */
export function addNamedPhotoCharacter(
  list: Character[], name: string, photoId: string, label = '',
): { list: Character[]; character: Character; created: boolean } {
  const cleanName = (name || '').trim().slice(0, 60) || 'Personagem';
  const handle = handleFromName(cleanName);
  const existing = list.find((c) => c.handle === handle);
  if (existing) {
    const updated = addCharacterReference(existing, { role: existing.references.length ? 'outra' : 'frente', label: label.slice(0, 60), source: 'importada', photoId });
    return { list: list.map((c) => (c.id === existing.id ? updated : c)), character: updated, created: false };
  }
  const character = addCharacterReference({
    id: `char_${handle}_${Date.now()}`, name: cleanName, handle,
    traitsPt: '', traitsEn: `${cleanName}, photorealistic, natural skin texture, never anime`,
    looks: [], referenceIds: [], references: [], profileNote: '', updatedAt: Date.now(),
  }, { role: 'frente', label: label.slice(0, 60), source: 'importada', photoId, primary: true });
  return { list: [...list, character].slice(0, 24), character, created: true };
}
export function validateFlowLibraryV475(): boolean {
  const sel = toggleMentionInPrompt('@mia:praia a dançar', 'bigodes');
  const desel = toggleMentionInPrompt(sel.prompt, 'bigodes');
  const semDup = toggleMentionInPrompt('@mia a dançar', 'mia');
  const nova = addNamedPhotoCharacter(DEFAULT_CHARACTERS, 'Dona Dolores', 'photo_teste_dolores', 'foto de teste');
  const junta = addNamedPhotoCharacter(nova.list, 'Mia', 'photo_teste_mia2');
  const exp = expandCharacterMentions('@donadolores e @mia a dançar', junta.list);
  return FLOW_LIBRARY_V475.includes('flow-biblioteca')
    && handleFromName('Senhor Bigodes') === 'senhorbigodes'
    && handleFromName('Mia') === 'mia' && handleFromName('  ') === 'personagem'
    && sel.selected && sel.prompt.includes('@bigodes') && sel.prompt.includes('@mia:praia')
    && !desel.selected && !desel.prompt.includes('@bigodes') && desel.prompt.includes('@mia:praia')
    && !semDup.selected && (semDup.prompt.match(/@mia/g) || []).length === 0
    && promptHasMention('@mia:praia a sorrir', 'mia') && !promptHasMention('@mariana a sorrir', 'mia')
    && nova.created && nova.character.handle === 'donadolores'
    && primaryReference(nova.character)?.photoId === 'photo_teste_dolores'
    && !junta.created && junta.character.handle === 'mia' && junta.character.references.length === 1
    && exp.mentions.length === 2 && exp.mentions.every((m) => m.references.length >= 1);
}

export function validateCharactersV475(): boolean {
  const chars = DEFAULT_CHARACTERS;
  const mia = expandCharacterMentions('cria uma imagem de @mia na praia ao pôr do sol', chars);
  const look = expandCharacterMentions('@mia:praia a sorrir', chars);
  const both = expandCharacterMentions('@mia e @bigodes a dançar em Lisboa', chars);
  const foto = expandCharacterMentions('edita @foto com mais luz', chars);
  const semFoto = expandCharacterMentions('@bigodes no café', chars);
  const comFoto = expandCharacterMentions('@mia no café', [{ ...chars[0], referenceIds: ['img_ref_mia'], references: [{ id: 'r1', role: 'frente', label: '', source: 'galeria', galleryId: 'img_ref_mia', primary: true, createdAt: 1 }] }]);
  const applied = applyCharacterFragment('on the beach at sunset, photorealistic', mia);
  const roundTrip = (() => {
    const json = exportCharactersJson(chars);
    const parsed = JSON.parse(json) as { characters: unknown[] };
    return parsed.characters.length === 2 && json.includes('@') === false && json.includes('mia');
  })();
  return CHARACTERS_V475.includes('v475')
    && mia.mentions.length === 1 && mia.sceneText.includes('Mia') && !mia.sceneText.includes('@mia')
    && /long wavy red hair/.test(mia.promptFragment) && /round glasses/.test(mia.promptFragment)
    && /light freckles/.test(mia.promptFragment) && /never anime/.test(mia.promptFragment)
    && /^Mia,/.test(mia.promptFragment) // sujeito primeiro
    && look.mentions[0]?.look?.name === 'praia' && /beach outfit/.test(look.promptFragment)
    && both.mentions.length === 2 && /huge moustache/.test(both.promptFragment)
    && /flat cap/.test(both.promptFragment) && /together with/.test(both.promptFragment)
    && foto.mentions.length === 0 && foto.sceneText.includes('@foto') // @foto galeria intacto
    && semFoto.notes.some((n) => /sem foto de referência/.test(n) && /não fica garantida/.test(n))
    && !/reference photo/.test(semFoto.promptFragment) // sem foto não inventa cara
    && comFoto.mentions[0]?.referenceId === 'img_ref_mia' && /same face/.test(comFoto.promptFragment)
    && applied.startsWith('Mia,') && /on the beach/.test(applied)
    && roundTrip;
}

export function validateCharactersLibraryV475(): boolean {
  const base = DEFAULT_CHARACTERS[0];
  let mia = addCharacterReference(base, { role: 'frente', label: 'foto de teste frente', source: 'importada', photoId: 'photo_teste_1' });
  mia = addCharacterReference(mia, { role: 'perfil', label: 'foto de teste perfil', source: 'importada', photoId: 'photo_teste_2' });
  mia = addCharacterReference(mia, { role: 'corpo', label: '', source: 'galeria', galleryId: 'img_corpo' });
  const principalAuto = primaryReference(mia)?.photoId === 'photo_teste_1';
  mia = setPrimaryReference(mia, mia.references[1].id);
  const principalTrocada = primaryReference(mia)?.role === 'perfil'
    && mia.references.filter((r) => r.primary).length === 1;
  mia = patchCharacterReference(mia, mia.references[0].id, { role: 'expressao', label: 'sorriso' });
  const exp = expandCharacterMentions('@mia a dançar', [mia]);
  const anexaPrincipal = exp.mentions[0]?.references[0]?.role === 'perfil'
    && exp.mentions[0]?.references.length === 3
    && exp.mentions[0]?.referenceId === 'img_corpo'
    && /3 foto\(s\) de referência/.test(exp.notes[0] || '')
    && /cara exata não fica garantida/.test(exp.notes[0] || '');
  const origem = mentionOrigin(exp.mentions[0]);
  const origemOk = origem.handle === 'mia' && origem.roles.includes('Perfil') && origem.roles.includes('Corpo inteiro');
  const semPrincipal = removeCharacterReference(mia, primaryReference(mia)!.id);
  const apagarPromove = semPrincipal.references.length === 2 && !!primaryReference(semPrincipal)
    && semPrincipal.references.filter((r) => r.primary).length === 1;
  const legado = expandCharacterMentions('@mia no café', [{ ...base, referenceIds: ['img_legado'], references: [] }]);
  // legado fase 1 migra em sanitize via save/load simulado por JSON
  const json = exportCharactersJson([mia]);
  const metaOk = json.includes('biblioteca-personagens-fotos-v475') && json.includes('Perfil') === false
    && json.includes('"role": "perfil"') && json.includes('photo_teste_1') && json.includes('ficam neste telemovel');
  return CHARACTERS_LIBRARY_V475.includes('biblioteca-personagens')
    && principalAuto && principalTrocada && anexaPrincipal && origemOk && apagarPromove && metaOk
    && legado.mentions.length === 1;
}

// --- Fotos importadas: IndexedDB proprio (sobrevive a fechar/abrir),
// comprimidas no telemovel (max 1024px JPEG) sem destruir a cara.
// Nunca saem do telemovel sem o utilizador gerar/exportar.
const PHOTOS_DB = 'space-memory-personagens-v475';
const photoCache = new Map<string, string>();
let photosLoaded = false;
function photosDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(PHOTOS_DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('photos')) req.result.createObjectStore('photos', { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}
export async function loadCharacterPhotos(): Promise<Map<string, string>> {
  if (photosLoaded) return photoCache;
  const db = await photosDb();
  if (db) await new Promise<void>((resolve) => {
    try {
      const req = db.transaction('photos', 'readonly').objectStore('photos').getAll();
      req.onsuccess = () => { (req.result || []).forEach((r: { id: string; dataUrl: string }) => { if (r?.id && r?.dataUrl) photoCache.set(r.id, r.dataUrl); }); resolve(); };
      req.onerror = () => resolve();
    } catch { resolve(); }
  });
  photosLoaded = true;
  return photoCache;
}
export const getCharacterPhotoUrl = (photoId?: string): string | undefined =>
  photoId ? photoCache.get(photoId) : undefined;
/** Resolve a imagem de uma referencia (galeria ou importada). */
export function referenceImageUrl(ref: CharacterReference, gallery: { id: string; imageUrl: string }[]): string | undefined {
  if (ref.photoId) return getCharacterPhotoUrl(ref.photoId);
  return ref.galleryId ? gallery.find((g) => g.id === ref.galleryId)?.imageUrl : undefined;
}
async function compressPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url;
    });
    const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas indisponível');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}
/** Importa uma foto: comprime, guarda em IndexedDB e devolve o id.
 *  Erro honesto se nao couber — nunca finge que guardou. */
export async function importCharacterPhoto(file: File): Promise<{ photoId: string; dataUrl: string }> {
  if (!file.type.startsWith('image/')) throw new Error('Só imagens (JPG/PNG/WebP).');
  const dataUrl = await compressPhoto(file);
  const photoId = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const db = await photosDb();
  if (!db) throw new Error('Base local indisponível neste navegador — foto não guardada.');
  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction('photos', 'readwrite');
      tx.objectStore('photos').put({ id: photoId, dataUrl, name: file.name.slice(0, 80), createdAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Sem espaço no telemóvel para guardar a foto.'));
      tx.onabort = () => reject(new Error('Sem espaço no telemóvel para guardar a foto.'));
    } catch { reject(new Error('Não consegui guardar a foto.')); }
  });
  photoCache.set(photoId, dataUrl); photosLoaded = true;
  try { window.dispatchEvent(new Event(CHARACTERS_PHOTOS_EVENT)); } catch { /* tester */ }
  return { photoId, dataUrl };
}
export async function deleteCharacterPhoto(photoId: string): Promise<void> {
  photoCache.delete(photoId);
  const db = await photosDb(); if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction('photos', 'readwrite');
      tx.objectStore('photos').delete(photoId);
      tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); tx.onabort = () => resolve();
    } catch { resolve(); }
  });
  try { window.dispatchEvent(new Event(CHARACTERS_PHOTOS_EVENT)); } catch { /* tester */ }
}
