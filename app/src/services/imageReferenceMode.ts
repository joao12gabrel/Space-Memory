// interruptor-imagem-v444: a geração de imagem (FLUX professor, a nossa
// SDXL no Kaggle, Ambas) está LIGADA por defeito — era o comportamento
// real dos caminhos principais, mas o texto antigo do interruptor dizia
// «só referências» e vários caminhos ignoravam-no. Agora texto e
// comportamento coincidem: desligar nas Definições desliga a geração em
// TODOS os caminhos (chat, Imagens/estúdio, melhorar SDXL) e os pedidos
// passam a buscar REFERÊNCIAS licenciadas (Openverse/Wikimedia CC sem
// chave; Pexels/Pixabay/Unsplash só com chaves dele, stock nunca em
// treino; SerpApi só referência de terceiros). Sem scraping Google/Bing.
import type { AppSettings } from '../types/spaceMemory';
import type { ChatImageCandidate } from './chatImageCandidates';
import { searchLicensedImages, STOCK_IMAGE_SOURCES, type LicensedImageResult, type LicensedImageSource } from './imageWebSearch';

export function imageGenerationOn(settings: Pick<AppSettings, 'imageGenerationEnabled'>): boolean {
  return settings.imageGenerationEnabled === true;
}

/** interruptor-imagem-v444: aviso único quando a geração está desligada. */
export const IMAGE_GENERATION_OFF_NOTE = '🔎 Geração de imagem desligada nas Definições — não gerei nada nem gastei quota FLUX. Liga «Geração de imagem por IA» nas Definições para voltar a gerar (FLUX · a nossa · Ambas); desligada, os pedidos buscam referências licenciadas.';

export function referenceSourcesFor(settings: AppSettings): LicensedImageSource[] {
  const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
  if (settings.pexelsKey?.trim()) sources.push('Pexels');
  if (settings.pixabayKey?.trim()) sources.push('Pixabay');
  if (settings.unsplashKey?.trim()) sources.push('Unsplash');
  return sources;
}

export function candidateFromLicensed(hit: LicensedImageResult, prompt: string, index: number): ChatImageCandidate {
  const stock = STOCK_IMAGE_SOURCES.includes(hit.source);
  return {
    id: `ref_${Date.now()}_${index}`,
    url: hit.imageUrl,
    prompt,
    provider: `Referência licenciada ${hit.source} (não gerada) — ${hit.creator || 'autor na fonte'}, ${hit.license}`,
    width: hit.width || 768,
    height: hit.height || 768,
    licensedFallback: true,
    license: hit.license,
    attribution: hit.attribution,
    sourceUrl: hit.sourceUrl,
    // stock: fora de treino pelos termos; CC: pode alimentar dataset
    // licenciado com atribuição (datasetStudy), nunca como gerada.
    trainingExcluded: stock || !!hit.trainingExcluded,
  };
}

export async function searchImageReferenceCandidates(
  prompt: string,
  settings: AppSettings,
  want: number,
  opts: { onProgress?: (s: string) => void } = {},
): Promise<{ candidates: ChatImageCandidate[]; errors: string[] }> {
  const sources = referenceSourcesFor(settings);
  opts.onProgress?.(`A buscar referências licenciadas (${sources.join(' · ')})…`);
  const found = await searchLicensedImages(prompt, {
    sources,
    limit: Math.max(8, want * 3),
    keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey },
  });
  const seen = new Set<string>();
  const candidates: ChatImageCandidate[] = [];
  for (const hit of found.results) {
    if (!/^https:\/\//.test(hit.imageUrl) || seen.has(hit.imageUrl)) continue;
    seen.add(hit.imageUrl);
    candidates.push(candidateFromLicensed(hit, prompt, candidates.length));
    if (candidates.length >= want) break;
  }
  return { candidates, errors: found.errors };
}

export function validateImageReferenceMode(): boolean {
  const cc = candidateFromLicensed(
    { id: 'x', source: 'Openverse', title: 'Cão', thumbUrl: '', imageUrl: 'https://example.org/cao.jpg', sourceUrl: 'https://example.org/p', creator: 'Ana', license: 'CC BY', attribution: 'Ana · CC BY', tags: [], width: 800, height: 600 },
    'cão deitado', 0,
  );
  const stock = candidateFromLicensed(
    { id: 'y', source: 'Pexels', title: 'Gato', thumbUrl: '', imageUrl: 'https://example.org/gato.jpg', sourceUrl: 'https://example.org/g', creator: 'Bob', license: 'Pexels License', attribution: 'Bob · Pexels', tags: [] },
    'gato', 1,
  );
  return !imageGenerationOn({ imageGenerationEnabled: false })
    && imageGenerationOn({ imageGenerationEnabled: true })
    && cc.licensedFallback === true && /não gerada/.test(cc.provider)
    && cc.trainingExcluded === false && cc.license === 'CC BY' && !!cc.sourceUrl
    && stock.trainingExcluded === true
    && /Definições/.test(IMAGE_GENERATION_OFF_NOTE) && /referências licenciadas/.test(IMAGE_GENERATION_OFF_NOTE);
}

/** interruptor-imagem-v444: o interruptor manda em todos os caminhos. */
export function validateImageSwitchV444(): boolean {
  return imageGenerationOn({ imageGenerationEnabled: true })
    && !imageGenerationOn({ imageGenerationEnabled: false })
    && /não gerei nada/.test(IMAGE_GENERATION_OFF_NOTE);
}
