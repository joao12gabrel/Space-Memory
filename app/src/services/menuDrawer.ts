// v336 menu lateral profissional (capturas do Joao 2026-12-16):
// 9× «Nova conversa» sem título útil, 30 projetos de jogos com backups
// repetidos a encher, secções longas. Lógica pura e testável; os dados
// dele nunca são apagados nem renomeados à força — o título automático
// é só de apresentação, a partir da primeira mensagem.
export const menuDrawerVersion = 'menu-lateral-profissional-v336';

export interface MenuConversationLike {
  id: string;
  title: string;
  createdAt?: number;
  updatedAt?: number;
  messages: { role: string; content: string }[];
}
export interface MenuGameLike { id: string; name: string; folder?: string }

const GENERIC_TITLES = new Set([
  'nova conversa', 'conversa', 'nova', 'sem título', 'sem titulo',
  'untitled', 'new chat', 'chat',
]);

export function isGenericConversationTitle(title: string): boolean {
  return GENERIC_TITLES.has((title || '').trim().toLowerCase());
}

/** Limpa markdown/código e corta para título de lista. */
export function titleFromMessage(content: string, max = 44): string {
  const clean = (content || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`~\[\]()!|]/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '';
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 18 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function shortDate(ts?: number): string {
  if (!ts || !Number.isFinite(ts)) return '';
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Título a mostrar: o título próprio manda; título genérico ganha o
 * assunto da primeira mensagem do utilizador (nunca 9× «Nova conversa»).
 */
export function conversationDisplayTitle(conv: MenuConversationLike): string {
  const title = (conv.title || '').trim();
  if (title && !isGenericConversationTitle(title)) return title;
  const firstUser = (conv.messages || []).find((m) => m.role === 'user' && m.content?.trim());
  const fromUser = firstUser ? titleFromMessage(firstUser.content) : '';
  if (fromUser) return fromUser;
  const firstAny = (conv.messages || []).find((m) => m.content?.trim());
  const fromAny = firstAny ? titleFromMessage(firstAny.content) : '';
  if (fromAny) return fromAny;
  const date = shortDate(conv.createdAt || conv.updatedAt);
  return date ? `Conversa vazia · ${date}` : 'Conversa vazia';
}

export type ConversationDateGroup = 'Fixadas' | 'Hoje' | 'Ontem' | 'Esta semana' | 'Este mês' | 'Antigas';
export const CONVERSATION_GROUP_ORDER: ConversationDateGroup[] = ['Fixadas', 'Hoje', 'Ontem', 'Esta semana', 'Este mês', 'Antigas'];

export function conversationDateGroup(updatedAt: number | undefined, now = Date.now()): Exclude<ConversationDateGroup, 'Fixadas'> {
  const ts = updatedAt && Number.isFinite(updatedAt) ? updatedAt : 0;
  const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const today = startOfDay(now);
  if (ts >= today) return 'Hoje';
  if (ts >= today - 24 * 3600 * 1000) return 'Ontem';
  if (ts >= today - 7 * 24 * 3600 * 1000) return 'Esta semana';
  if (ts >= today - 30 * 24 * 3600 * 1000) return 'Este mês';
  return 'Antigas';
}

/** Agrupa por fixadas + data, mais recentes primeiro dentro do grupo. */
export function groupConversations<T extends MenuConversationLike>(
  conversations: T[],
  pinnedIds: string[] = [],
  now = Date.now(),
): { group: ConversationDateGroup; items: T[] }[] {
  const pinned = new Set(pinnedIds);
  const sorted = [...conversations].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const buckets = new Map<ConversationDateGroup, T[]>();
  for (const conv of sorted) {
    const group = pinned.has(conv.id) ? 'Fixadas' : conversationDateGroup(conv.updatedAt, now);
    buckets.set(group, [...(buckets.get(group) || []), conv]);
  }
  return CONVERSATION_GROUP_ORDER
    .filter((group) => (buckets.get(group) || []).length > 0)
    .map((group) => ({ group, items: buckets.get(group) as T[] }));
}

/** Backup de jogo: pasta Backups ou nome «… (backup …)». */
export function isBackupGame(game: MenuGameLike): boolean {
  return (game.folder || '').trim().toLowerCase() === 'backups'
    || /\(backup\b/i.test(game.name || '');
}

/** Jogos principais à vista; backups recolhidos à parte com contagem. */
export function splitSavedGames<T extends MenuGameLike>(games: T[]): { main: T[]; backups: T[] } {
  const main: T[] = [];
  const backups: T[] = [];
  for (const game of games) (isBackupGame(game) ? backups : main).push(game);
  return { main, backups };
}

/** Secções recolhíveis do menu lateral (pesquisa força tudo aberto). */
export const MENU_SECTIONS = ['memoria', 'conversas', 'projetos', 'jogos', 'sistema'] as const;
export type MenuSection = (typeof MENU_SECTIONS)[number];
export const MENU_SECTION_DEFAULTS: Record<MenuSection, boolean> = {
  memoria: true, conversas: true, projetos: true, jogos: true, sistema: true,
};

export function validateMenuDrawer(): boolean {
  const now = new Date('2026-12-16T18:00:00').getTime();
  const generic = { id: 'a', title: 'Nova conversa', createdAt: now, updatedAt: now, messages: [{ role: 'user', content: 'Cria um jogo de futebol puro' }] };
  const custom = { id: 'b', title: 'O meu plano', createdAt: now, updatedAt: now - 40 * 24 * 3600 * 1000, messages: [{ role: 'user', content: 'olá' }] };
  const empty = { id: 'c', title: 'Nova conversa', createdAt: now, updatedAt: now - 3600 * 1000, messages: [] };
  const groups = groupConversations([generic, custom, empty], ['b'], now);
  const split = splitSavedGames([
    { id: '1', name: 'Luta 3D', folder: 'Jogos' },
    { id: '2', name: 'Luta 3D (backup 16/12, 17:30)', folder: 'Backups' },
    { id: '3', name: 'Shooter FPS (backup 16/12)', folder: 'Jogos' },
  ]);
  return conversationDisplayTitle(generic) === 'Cria um jogo de futebol puro'
    && conversationDisplayTitle(custom) === 'O meu plano'
    && conversationDisplayTitle(empty).startsWith('Conversa vazia')
    && groups[0]?.group === 'Fixadas' && groups[0]?.items[0]?.id === 'b'
    && groups.some((g) => g.group === 'Hoje')
    && split.main.length === 1 && split.backups.length === 2
    && MENU_SECTIONS.length === 5;
}
