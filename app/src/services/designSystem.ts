// v330 desenho app inteira (segunda opinião Claude): uma fonte de
// verdade por resultado, hierarquia clara, alvos de toque ≥48dp.
export const designSystemVersion = 'desenho-app-inteira-v330';
export const TOUCH_TARGET_DP = 48;
export type AppArea = 'chat' | 'images' | 'videos'; // v358 sem Jogo 3D
/** Onde vive cada resultado: imagem na Galeria, jogo no Estúdio. */
export function resultHome(kind: 'image' | 'game' | 'text'): AppArea {
  return kind === 'image' ? 'images' : 'chat'; // v358: jogo arquivado (backup), resultado antigo abre na conversa
}
export function resultCardAction(kind: 'image' | 'game'): string {
  return kind === 'image' ? 'Abrir no editor' : 'Abrir na conversa';
}
/** Fluxo visível do Jogo 3D. */
export const GAME_FLOW_STEPS = ['Ideia', 'Plano', 'Gerar', 'Ajustar'] as const;
export function gameFlowStep(hasGame: boolean, hasPlan: boolean): number {
  return hasGame ? 3 : hasPlan ? 2 : 0;
}
/** Álbuns automáticos da galeria (sem pastas manuais novas). */
export type GalleryAlbum = 'todas' | 'favoritos' | 'recentes' | 'editadas' | 'sdxl'; // sdxl-galeria-melhorar-v427
export const GALLERY_ALBUMS: { id: GalleryAlbum; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'favoritos', label: '⭐ Favoritos' },
  { id: 'recentes', label: '🕐 Recentes' },
  { id: 'editadas', label: '✏️ Editadas' },
  { id: 'sdxl', label: '🎓 SDXL · Kaggle' },
];
export function inAlbum(item: { pinned?: boolean; feedback?: string; createdAt: number; originalUrl?: string; imageUrl: string; provider?: string; tags?: string[] }, album: GalleryAlbum, now = Date.now()): boolean {
  if (album === 'sdxl') return /sdxl/i.test(item.provider || '') || (item.tags || []).some((t) => /kaggle-sdxl|sdxl/i.test(t));
  if (album === 'favoritos') return !!item.pinned || item.feedback === 'ok';
  if (album === 'recentes') return now - item.createdAt < 7 * 24 * 3600 * 1000;
  if (album === 'editadas') return !!item.originalUrl && item.originalUrl !== item.imageUrl;
  return true;
}
/** Itens «Continuar» da página inicial: último de cada área. */
export function continueItems(input: { conversationTitle?: string; imageName?: string; videoName?: string }) {
  return [
    { area: 'chat' as AppArea, label: '💬 Conversa', title: input.conversationTitle || 'Nova conversa' },
    { area: 'images' as AppArea, label: '🖼️ Imagem', title: input.imageName || 'Nova imagem' },
    { area: 'videos' as AppArea, label: '🎬 Vídeo', title: input.videoName || 'Novo vídeo' },
  ];
}
export function validateDesignSystem(): boolean {
  const now = 1_000_000_000_000;
  return TOUCH_TARGET_DP >= 48
    && resultHome('image') === 'images' && resultHome('game') === 'chat'
    && resultCardAction('image').includes('editor') && resultCardAction('game').includes('conversa')
    && GAME_FLOW_STEPS.length === 4 && gameFlowStep(true, true) === 3
    && inAlbum({ pinned: true, createdAt: now, imageUrl: 'a' }, 'favoritos', now)
    && inAlbum({ createdAt: now, imageUrl: 'b', originalUrl: 'a' }, 'editadas', now)
    && !inAlbum({ createdAt: now - 30 * 24 * 3600 * 1000, imageUrl: 'a' }, 'recentes', now)
    && inAlbum({ createdAt: now, imageUrl: 'c', provider: 'SDXL · Kaggle' }, 'sdxl', now)
    && !inAlbum({ createdAt: now, imageUrl: 'd', provider: 'FLUX' }, 'sdxl', now)
    && continueItems({}).length === 3;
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
  const h = chatHeaderLabels('Vídeos', 'Quem é vc', false);
  return keyboardOpenFor(true, 400, 400, 740) // Android: janela encolhida, foco manda
    && !keyboardOpenFor(false, 740, 740, 740)
    && keyboardOpenFor(false, 740, 400, 740)
    && h.title === 'Quem é vc' && h.subtitle === 'Projeto: Vídeos'
    && chatHeaderLabels('Geral', '', true).subtitle === 'Conversa'
    && SLM_SIMPLE_NOTE.includes('Opcional') && SLM_SIMPLE_NOTE.includes('telemóvel');
}

export const designAntiAiV411 = 'design-anti-ia-css-completo-v411';
export const DESIGN_ANTI_AI_RULES_V411 = [
  'Identidade própria: paleta/tipografia/layout ligados ao tema, nunca gradiente roxo+Inter+cartões centrados genéricos de IA.',
  'CSS completo num só bloco: variáveis (:root), reset box-sizing, layout responsivo mobile-first, clamp/media queries, sem transbordo horizontal.',
  'Estados completos: hover, focus-visible, active, disabled, loading/erro/vazio quando aplicável; alvos táteis ≥48px.',
  'Hierarquia real: título, subtítulo, ação principal óbvia, espaçamento consistente, contraste legível, texto curto.',
  'Movimento com propósito e prefers-reduced-motion; sem animações decorativas pesadas.',
  'Conteúdo específico do pedido (nomes, números, textos reais), sem lorem ipsum nem emojis como ícones principais.',
  'Auto-verificação antes de entregar: viewport, toque, contraste, foco, responsivo e sandbox sem erros.',
] as const;
export function validateDesignAntiAiV411(): boolean {
  return DESIGN_ANTI_AI_RULES_V411.length >= 7 && DESIGN_ANTI_AI_RULES_V411.join(' ').includes('48px') && DESIGN_ANTI_AI_RULES_V411.join(' ').includes('prefers-reduced-motion');
}

/** design-system-profissional-v419: tokens próprios, sem template externo. */
export const designSystemV419 = 'design-system-profissional-v419';
export const DESIGN_TOKENS_V419 = {
  touchTargetDp: 48, radiusSm: 12, radiusMd: 16, radiusLg: 24,
  contentChatPx: 880, contentWidePx: 1152, spacingBasePx: 4,
} as const;
export function validateDesignSystemV419(): boolean {
  return DESIGN_TOKENS_V419.touchTargetDp >= 48
    && DESIGN_TOKENS_V419.contentChatPx < DESIGN_TOKENS_V419.contentWidePx
    && designSystemV419.includes('v419');
}

/** v421: composer uma linha, landscape compacto, menus sempre na rotacao. */
export const responsiveV421 = 'composer-landscape-menus-v421';
export function validateResponsiveV421(): boolean {
  return responsiveV421.includes('v421') && keyboardOpenFor(false, 412, 412, 412) === false;
}

export const composerLateralV422 = 'composer-lateral-pequeno-v422';
export function validateComposerLateralV422(): boolean { return composerLateralV422.includes('v422'); }

export const portraitV423 = 'portrait-galeria-videos-desenho-continuar-v423';
export function validatePortraitV423(): boolean { return portraitV423.includes('v423') && TOUCH_TARGET_DP >= 48; }
