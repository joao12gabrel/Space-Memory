// video-referencia-fotogramas-captura-erro-v247: referencia leve de video.
// YouTube: metadados + legendas publicas + 3 fotogramas publicos (URLs, sem
// descarregar/guardar o video). Video local: fotogramas extraidos no aparelho
// (webReader.analyzeLocalVideoFile), original nunca sobe para servidor nosso.
// Captura/foto de erro: a IA ve a imagem, liga ao contexto do projeto/jogo e
// corrige a causa indicada — sem fingir que viu o que nao esta visivel.
export const videoReferenceVersion = 'video-referencia-fotogramas-captura-erro-v247';

export function youtubeFrameUrls(videoId: string): string[] {
  const id = String(videoId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
  if (id.length < 6) return [];
  // 1/2/3.jpg sao fotogramas publicos do inicio/meio/fim gerados pelo YouTube.
  return [1, 2, 3].map((n) => `https://i.ytimg.com/vi/${id}/${n}.jpg`);
}

export function isVideoReferenceRequest(text: string): boolean {
  const t = String(text || '').toLowerCase();
  return /(youtube\.com|youtu\.be|v[ií]deo|reel|shorts)/.test(t)
    && /(jogo|gameplay|refer[êe]ncia|parecido|tipo|estilo|como funciona|regras|cria|faz|quero|olha|v[êe])/.test(t);
}

export function isScreenshotErrorRequest(text: string, hasImage: boolean): boolean {
  if (!hasImage) return false;
  const t = String(text || '').toLowerCase();
  return /(erro|errado|bug|falha|falhou|n[ãa]o funciona|n[ãa]o mexe|n[ãa]o anda|atravessa|preso|travou|preto|branco|deitado|virado|fora do ecr[ãa]|cortado|corrige|corrigir|arranja|resolve)/.test(t)
    && /(jogo|personagem|ecr[ãa]|captura|foto|imagem|app|site|menu|bot[ãa]o|horizontal|vertical|c[âa]mara|controlos?)/.test(t);
}

export function videoReferenceContext(opts: {
  title?: string; transcript?: string; frameCount?: number; local?: boolean;
}): string {
  const frames = Math.max(0, Math.min(4, opts.frameCount || 0));
  return [
    '[REFERÊNCIA DE VÍDEO LEVE v247]',
    opts.title ? `Vídeo: ${opts.title.slice(0, 160)}` : '',
    frames ? `Fotogramas visíveis anexados a este pedido: ${frames} (início/meio/fim). Analisa cenário, câmara, HUD, personagem, obstáculos e ritmo apenas do que está visível.` : 'Sem fotogramas utilizáveis: usa só metadados/legendas e diz o limite, sem fingir que viste o vídeo.',
    opts.transcript ? `Legendas/transcrição pública (resumo factual, não copiar texto longo): ${opts.transcript.replace(/\s+/g, ' ').slice(0, 1800)}` : 'Sem legendas públicas utilizáveis.',
    opts.local
      ? 'Vídeo local: fotogramas extraídos no aparelho; o ficheiro original não foi guardado no servidor.'
      : 'YouTube: nenhum vídeo foi descarregado nem guardado; só URLs públicas de fotogramas + metadados/legendas.',
    'Se for referência de jogo: extrai bases/regras/género e constrói versão própria jogável, sem copiar assets, nome comercial, música ou arte do vídeo. Se algo não estiver visível/legível, pergunta ou assinala incerteza.',
  ].filter(Boolean).join('\n');
}

export function screenshotErrorContext(text: string): string {
  return [
    '[CAPTURA DE ERRO v247]',
    `Problema indicado pela pessoa: ${String(text || '').slice(0, 600)}`,
    'Vê a captura/foto anexada e liga-a ao contexto atual (projeto/jogo/aba e conversa). Diz o que está visivelmente errado, a causa provável e corrige exatamente isso; não inventes elementos fora da imagem nem digas que testaste no telemóvel dela.',
    'Se for jogo/app nosso: propõe/aplica a correção pela rota própria (sandbox antes de aplicar quando houver código/lógica) e indica como confirmar no ecrã. Se a captura não chegar para diagnosticar, pede uma captura mais próxima do erro em vez de adivinhar.',
  ].join('\n');
}

export const VIDEO_REFERENCE_KNOWLEDGE = 'VIDEO REFERENCIA/CAPTURA ERRO v247 (video-referencia-fotogramas-captura-erro-v247): link YouTube ou video local viram referencia leve — metadados, legendas publicas quando existem e ate 3-4 fotogramas (URLs publicas YouTube ou extraidos no aparelho via Mediabunny+WebCodecs leve v248, fallback video+seek), sem descarregar/guardar video pesado nem no servidor. IA de visao analisa fotogramas+legendas, extrai bases/regras/genero e constroi versao propria sem copiar assets; sem fotogramas/legendas diz o limite. Captura/foto de erro do jogo/app: IA ve a imagem, liga ao projeto/aba/conversa, diagnostica o visivel e corrige a causa (sandbox antes de aplicar codigo/logica); se nao der para ver, pede captura mais proxima.';

export function validateVideoReference(): boolean {
  const frames = youtubeFrameUrls('abcdefghijk');
  return frames.length === 3
    && frames.every((u) => u.startsWith('https://i.ytimg.com/vi/abcdefghijk/'))
    && youtubeFrameUrls('!!').length === 0
    && isVideoReferenceRequest('olha este vídeo do YouTube, faz um jogo parecido')
    && !isVideoReferenceRequest('bom dia, como estás?')
    && isScreenshotErrorRequest('nesta captura o personagem do jogo está deitado, corrige', true)
    && !isScreenshotErrorRequest('nesta captura o personagem está deitado', false)
    && videoReferenceContext({ title: 'Jogo', frameCount: 3 }).includes('sem copiar assets')
    && screenshotErrorContext('botão cortado').includes('não inventes');
}
