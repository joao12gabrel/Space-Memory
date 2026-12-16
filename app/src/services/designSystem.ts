// v330 desenho app inteira (segunda opinião Claude): uma fonte de
// verdade por resultado, hierarquia clara, alvos de toque ≥48dp.
export const designSystemVersion = 'desenho-app-inteira-v330';
export const TOUCH_TARGET_DP = 48;
export type AppArea = 'chat' | 'images' | 'videos' | 'studio3d';
/** Onde vive cada resultado: imagem na Galeria, jogo no Estúdio. */
export function resultHome(kind: 'image' | 'game' | 'text'): AppArea {
  return kind === 'image' ? 'images' : kind === 'game' ? 'studio3d' : 'chat';
}
export function resultCardAction(kind: 'image' | 'game'): string {
  return kind === 'image' ? 'Abrir no editor' : 'Abrir no estúdio';
}
/** Fluxo visível do Jogo 3D. */
export const GAME_FLOW_STEPS = ['Ideia', 'Plano', 'Gerar', 'Ajustar'] as const;
export function gameFlowStep(hasGame: boolean, hasPlan: boolean): number {
  return hasGame ? 3 : hasPlan ? 2 : 0;
}
/** Álbuns automáticos da galeria (sem pastas manuais novas). */
export type GalleryAlbum = 'todas' | 'favoritos' | 'recentes' | 'editadas';
export const GALLERY_ALBUMS: { id: GalleryAlbum; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'favoritos', label: '⭐ Favoritos' },
  { id: 'recentes', label: '🕐 Recentes' },
  { id: 'editadas', label: '✏️ Editadas' },
];
export function inAlbum(item: { pinned?: boolean; feedback?: string; createdAt: number; originalUrl?: string; imageUrl: string }, album: GalleryAlbum, now = Date.now()): boolean {
  if (album === 'favoritos') return !!item.pinned || item.feedback === 'ok';
  if (album === 'recentes') return now - item.createdAt < 7 * 24 * 3600 * 1000;
  if (album === 'editadas') return !!item.originalUrl && item.originalUrl !== item.imageUrl;
  return true;
}
/** Itens «Continuar» da página inicial: último de cada área. */
export function continueItems(input: { conversationTitle?: string; imageName?: string; gameName?: string; videoName?: string }) {
  return [
    { area: 'chat' as AppArea, label: '💬 Conversa', title: input.conversationTitle || 'Nova conversa' },
    { area: 'images' as AppArea, label: '🖼️ Imagem', title: input.imageName || 'Nova imagem' },
    { area: 'videos' as AppArea, label: '🎬 Vídeo', title: input.videoName || 'Novo vídeo' },
    { area: 'studio3d' as AppArea, label: '🎮 Jogo', title: input.gameName || 'Novo jogo' },
  ];
}
export function validateDesignSystem(): boolean {
  const now = 1_000_000_000_000;
  return TOUCH_TARGET_DP >= 48
    && resultHome('image') === 'images' && resultHome('game') === 'studio3d'
    && resultCardAction('image').includes('editor') && resultCardAction('game').includes('estúdio')
    && GAME_FLOW_STEPS.length === 4 && gameFlowStep(true, true) === 3
    && inAlbum({ pinned: true, createdAt: now, imageUrl: 'a' }, 'favoritos', now)
    && inAlbum({ createdAt: now, imageUrl: 'b', originalUrl: 'a' }, 'editadas', now)
    && !inAlbum({ createdAt: now - 30 * 24 * 3600 * 1000, imageUrl: 'a' }, 'recentes', now)
    && continueItems({}).length === 4;
}

/** v334 responsivo Android: uma navegação por orientação; teclado não vira paisagem. */
export const responsiveVersion = 'responsivo-android-v334';
export function navForViewport(width: number, height: number, keyboardOpen: boolean): 'bottom' | 'side' | 'hidden' {
  if (keyboardOpen) return 'hidden';
  return width >= 600 && width > height && height <= 560 ? 'side' : 'bottom';
}
export function validateResponsiveLayout(): boolean {
  return navForViewport(360, 740, false) === 'bottom'
    && navForViewport(412, 400, true) === 'hidden' // teclado aberto em vertical nunca é paisagem
    && navForViewport(412, 400, false) === 'bottom' // largura de telemóvel vertical
    && navForViewport(800, 360, false) === 'side'
    && TOUCH_TARGET_DP >= 48;
}

/** v335 menus/pesquisa/botões do chat profissionais (pedido Joao). */
export const chatMenusVersion = 'menus-pesquisa-botoes-chat-v335';
export const CHAT_MENU_GROUPS = [
  { group: 'Conversa', items: ['Nova conversa', 'Renomear conversa', 'Pesquisar na conversa'] },
  { group: 'Projeto', items: ['Renomear projeto'] },
  { group: 'Ferramentas', items: ['Pesquisa na internet', 'Ideias e melhorar pedido'] },
] as const;
export const CHAT_BUTTONS = ['anexar','internet','ideias','raciocínio','microfone','enviar','parar','feedback'] as const;
export function validateChatMenus(): boolean {
  return TOUCH_TARGET_DP >= 48
    && CHAT_MENU_GROUPS.length === 3
    && CHAT_MENU_GROUPS.every(g => g.items.length >= 1)
    && CHAT_BUTTONS.length === 8
    && navForViewport(360, 740, false) === 'bottom';
}

/** v337 capturas v335: teclado Android, fluxo sem sobreposicao, SLM simples. */
export const layoutFixVersion = 'sem-sobreposicao-teclado-v337';
/** Teclado aberto: campo editavel focado manda (Android encolhe a janela,
 *  innerHeight-visualViewport da ~0 e a deteccao antiga desligava-se). */
export function keyboardOpenFor(editableFocused: boolean, innerHeight: number, visualHeight: number, baselineHeight: number): boolean {
  if (editableFocused) return true;
  const shrunk = baselineHeight > 0 && visualHeight > 0 && baselineHeight - visualHeight > 120;
  return innerHeight - visualHeight > 120 || shrunk;
}
/** Cabecalho da conversa: conversa primeiro, projeto identificado. */
export function chatHeaderLabels(projectName: string, conversationTitle: string, isDefault: boolean) {
  return {
    title: conversationTitle?.trim() || 'Nova conversa',
    subtitle: isDefault ? 'Conversa' : `Projeto: ${projectName}`,
  };
}
export const SLM_SIMPLE_NOTE = 'Opcional — só para quem tem um servidor próprio. Se usas só o telemóvel, ignora: a app funciona sem isto e não precisas de buscar nenhuma API.';
export function validateLayoutFix(): boolean {
  const h = chatHeaderLabels('Jogo 3D', 'Quem é vc', false);
  return keyboardOpenFor(true, 400, 400, 740) // Android: janela encolhida, foco manda
    && !keyboardOpenFor(false, 740, 740, 740)
    && keyboardOpenFor(false, 740, 400, 740)
    && h.title === 'Quem é vc' && h.subtitle === 'Projeto: Jogo 3D'
    && chatHeaderLabels('Geral', '', true).subtitle === 'Conversa'
    && SLM_SIMPLE_NOTE.includes('Opcional') && SLM_SIMPLE_NOTE.includes('telemóvel');
}
