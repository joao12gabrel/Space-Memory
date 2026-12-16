// ux-telemovel-ecra-pequeno-v349: correções do teste em ecrã pequeno
// (v336/v341 servidos), por cima da v343. Lógica pura e testável.
import { conversationDisplayTitle, type MenuConversationLike } from './menuDrawer';

export const mobileUxVersion = 'ux-telemovel-ecra-pequeno-v349';

/** Título da conversa em todo o lado: nunca «Nova conversa» numa antiga. */
export function conversationTitleEverywhere(conv: MenuConversationLike): string {
  return conversationDisplayTitle(conv);
}

/** Pesquisa do menu: explicação + contagem, um só botão claro de limpar. */
export function menuSearchSummary(query: string, results: number): string {
  const q = query.trim();
  if (!q) return 'Pesquisa por título ou mensagem — os resultados ficam destacados abaixo.';
  if (results === 0) return `Sem resultados para «${q}». Toca Limpar para ver tudo outra vez.`;
  return `${results} ${results === 1 ? 'resultado' : 'resultados'} para «${q}» — toca num resultado para abrir.`;
}

/** Álbum vazio é filtro, não galeria vazia. */
export function emptyAlbumNote(albumLabel: string, totalInGallery: number): string {
  if (totalInGallery <= 0) return 'A galeria ainda não tem imagens.';
  return `O álbum ${albumLabel} é um filtro e está vazio — as tuas ${totalInGallery} imagens continuam na galeria. Toca Todas para as ver.`;
}

/** Câmara inicial da pré-visualização: afastada, sem cabeça gigante.
 *  Zoom alto aproxima (realisticCameraFraming); teto inicial 1.2. */
export function initialPreviewZoom(zoom: number | undefined, firstPerson: boolean): number {
  if (firstPerson) return 0.22;
  const z = Number.isFinite(zoom) && (zoom as number) > 0 ? (zoom as number) : 1.15;
  return Math.max(0.7, Math.min(1.2, z));
}

/** Fundo da pré-visualização nunca preto ao primeiro toque. */
export const PREVIEW_SKY_BACKGROUND = 'linear-gradient(180deg,#1d6fd1 0%,#9fd3f2 55%,#cfe8d8 100%)';
export function previewBackgroundIsSky(bg: string): boolean {
  return bg.includes('linear-gradient') && !/#000\b|black/i.test(bg);
}

export function validateMobileUx(): boolean {
  const old = { id: 'a', title: 'Nova conversa', createdAt: 1, updatedAt: 2, messages: [{ role: 'user', content: 'Cria um jogo de pesca no lago' }] };
  const empty = { id: 'b', title: 'Nova conversa', createdAt: Date.UTC(2026, 11, 16), messages: [] };
  return conversationTitleEverywhere(old) === 'Cria um jogo de pesca no lago'
    && !conversationTitleEverywhere(empty).startsWith('Nova conversa')
    && menuSearchSummary('', 0).includes('destacados')
    && menuSearchSummary('gato', 3).includes('3 resultados')
    && menuSearchSummary('gato', 0).includes('Limpar')
    && emptyAlbumNote('⭐ Favoritos', 8).includes('filtro')
    && emptyAlbumNote('⭐ Favoritos', 0).includes('ainda não tem')
    && initialPreviewZoom(2.6, false) === 1.2
    && initialPreviewZoom(undefined, false) === 1.15
    && initialPreviewZoom(1.35, true) === 0.22
    && previewBackgroundIsSky(PREVIEW_SKY_BACKGROUND);
}
