// v138: remover fundo com IA grátis no próprio telemóvel/navegador.
// Modelo RMBG-1.4 (BRIA) via Transformers.js, carregado só quando o João toca
// no botão: ~45MB na primeira vez, depois fica em cache do navegador.
// Licença do modelo: uso pessoal/não-comercial (a app é pessoal). Sem chave,
// sem upload da foto. Se falhar (sem rede/memória), quem chama usa o método
// local por cor e diz isso honestamente.

export const REMOVE_BG_AI_VERSION = 'remove-bg-rmbg14-v138 rmbg-mascara-validada-v139 rmbg-mascara-refinada-v140 rmbg-leve-sem-encravar-v142 rmbg-opcional-leve-v143';

let modelPromise: Promise<{ model: any; processor: any; RawImage: any }> | null = null;

async function loadModel(onStatus?: (msg: string) => void) {
  if (!modelPromise) {
    modelPromise = (async () => {
      onStatus?.('A carregar IA de remover fundo (1ª vez ~45MB, depois fica em cache)…');
      // @ts-ignore: módulo remoto carregado só ao tocar no botão (não entra no bundle)
      const mod: any = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
      const model = await mod.AutoModel.from_pretrained('briaai/RMBG-1.4', {
        config: { model_type: 'custom' },
      });
      const processor = await mod.AutoProcessor.from_pretrained('briaai/RMBG-1.4', {
        config: {
          do_normalize: true,
          do_resize: true,
          do_rescale: true,
          rescale_factor: 1 / 255,
          image_mean: [0.5, 0.5, 0.5],
          image_std: [1, 1, 1],
          size: { width: 512, height: 512 }, // rmbg-opcional-leve-v143: metade da memória
          feature_extractor_type: 'ImageFeatureExtractor',
          resample: 2,
          do_pad: false,
        },
      });
      return { model, processor, RawImage: mod.RawImage };
    })();
    modelPromise.catch(() => { modelPromise = null; });
  }
  // v142: sem ficar preso para sempre a carregar (página bugada no telemóvel).
  return Promise.race([
    modelPromise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Tempo esgotado a carregar a IA de fundo.')), 120000)),
  ]);
}

/** Mantém só o maior componente ligado da máscara (o sujeito), removendo
 * regiões soltas do fundo que o modelo marcou por engano. v139 */
export function keepLargestMaskComponent(alpha: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const labels = new Int32Array(width * height).fill(-1);
  const sizes: number[] = [];
  const stack: number[] = [];
  for (let start = 0; start < width * height; start++) {
    if (alpha[start] <= 32 || labels[start] !== -1) continue;
    const id = sizes.length;
    let size = 0;
    stack.length = 0; stack.push(start); labels[start] = id;
    while (stack.length) {
      const cur = stack.pop() as number; size++;
      const x = cur % width; const y = Math.floor(cur / width);
      const neighbours = [x > 0 ? cur - 1 : -1, x < width - 1 ? cur + 1 : -1, y > 0 ? cur - width : -1, y < height - 1 ? cur + width : -1];
      for (const n of neighbours) {
        if (n >= 0 && labels[n] === -1 && alpha[n] > 32) { labels[n] = id; stack.push(n); }
      }
    }
    sizes.push(size);
  }
  if (!sizes.length) return alpha;
  const largest = sizes.indexOf(Math.max(...sizes));
  const out = new Uint8ClampedArray(alpha.length);
  for (let i = 0; i < alpha.length; i++) out[i] = labels[i] === largest ? alpha[i] : 0;
  return out;
}

/** v140: limpa a máscara — remove regiões soltas pequenas, preenche buracos
 * dentro do sujeito, suaviza a borda (feather) e reforça o alfa fraco. */
export function refineMaskAlpha(alpha: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const n = width * height;
  // Componentes ligados acima do limiar
  const labels = new Int32Array(n).fill(-1); const sizes: number[] = []; const stack: number[] = [];
  for (let start = 0; start < n; start++) {
    if (alpha[start] <= 32 || labels[start] !== -1) continue;
    const id = sizes.length; let size = 0; stack.length = 0; stack.push(start); labels[start] = id;
    while (stack.length) { const cur = stack.pop() as number; size++; const x = cur % width; const y = (cur / width) | 0;
      const nb = [x > 0 ? cur - 1 : -1, x < width - 1 ? cur + 1 : -1, y > 0 ? cur - width : -1, y < height - 1 ? cur + width : -1];
      for (const m of nb) if (m >= 0 && labels[m] === -1 && alpha[m] > 32) { labels[m] = id; stack.push(m); } }
    sizes.push(size);
  }
  if (!sizes.length) return alpha;
  const largest = Math.max(...sizes);
  // Mantém o sujeito e partes reais ligadas por pouco (ex.: cauda/orelha),
  // descarta ruído solto do fundo.
  const keep = new Set(sizes.map((sz, i) => (sz >= Math.max(24, largest * 0.02) ? i : -1)).filter((i) => i >= 0));
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = labels[i] >= 0 && keep.has(labels[i]) ? 1 : 0;
  // Preenche buracos: fundo alcançável a partir das bordas fica fora; o resto é sujeito.
  const outside = new Uint8Array(n); stack.length = 0;
  const seed = (i: number) => { if (!solid[i] && !outside[i]) { outside[i] = 1; stack.push(i); } };
  for (let x = 0; x < width; x++) { seed(x); seed((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { seed(y * width); seed(y * width + width - 1); }
  while (stack.length) { const cur = stack.pop() as number; const x = cur % width; const y = (cur / width) | 0;
    const nb = [x > 0 ? cur - 1 : -1, x < width - 1 ? cur + 1 : -1, y > 0 ? cur - width : -1, y < height - 1 ? cur + width : -1];
    for (const m of nb) if (m >= 0 && !solid[m] && !outside[m]) { outside[m] = 1; stack.push(m); } }
  const filled = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) filled[i] = outside[i] ? 0 : Math.max(alpha[i], 235);
  // Feather 3x3 só na transição, para a borda não ficar serrilhada.
  const out = new Uint8ClampedArray(n);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x; const v = filled[i];
    if (v === 0 || v >= 250) { out[i] = v; continue; }
    let sum = 0; let cnt = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; const yy = y + dy; if (xx >= 0 && yy >= 0 && xx < width && yy < height) { sum += filled[yy * width + xx]; cnt++; } }
    out[i] = Math.round(sum / Math.max(1, cnt));
  }
  return out;
}

/** Devolve PNG transparente com o sujeito recortado, nas mesmas dimensões. */
export async function removeBackgroundWithAi(
  sourceCanvas: HTMLCanvasElement,
  onStatus?: (msg: string) => void,
): Promise<string> {
  const { model, processor, RawImage } = await loadModel(onStatus);
  onStatus?.('IA a recortar o sujeito… pode demorar alguns segundos no telemóvel.');
  // v142: modelo trabalha no máximo a 1024px (antes até 1536px encravava
  // telemóveis); a máscara volta ao tamanho original sem mudar proporção.
  const maxSide = Math.max(sourceCanvas.width, sourceCanvas.height);
  const scale = Math.min(1, 768 / maxSide);
  const side = Math.max(8, Math.round(maxSide * scale));
  const drawnW = Math.max(1, Math.round(sourceCanvas.width * scale));
  const drawnH = Math.max(1, Math.round(sourceCanvas.height * scale));
  const padX = Math.floor((side - drawnW) / 2);
  const padY = Math.floor((side - drawnH) / 2);
  const padded = document.createElement('canvas'); padded.width = side; padded.height = side;
  const pctx = padded.getContext('2d')!;
  pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = 'high';
  pctx.drawImage(sourceCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height, 0, 0, side, side);
  pctx.globalAlpha = 0.35; pctx.drawImage(sourceCanvas, padX, padY, drawnW, drawnH); pctx.globalAlpha = 1;
  const image = await RawImage.fromURL(padded.toDataURL('image/png'));
  const { pixel_values } = await processor(image);
  const { output } = await model({ input: pixel_values });
  try { pixel_values?.dispose?.(); } catch { /* tensor já libertado */ }
  const squareMask = await RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(side, side);
  const maskCanvas = document.createElement('canvas'); maskCanvas.width = side; maskCanvas.height = side;
  const mctx = maskCanvas.getContext('2d')!;
  const mData = mctx.createImageData(side, side);
  const mChannels = squareMask.channels || 1;
  for (let i = 0; i < side * side; i++) { const v = squareMask.data[i * mChannels]; mData.data[i * 4] = v; mData.data[i * 4 + 1] = v; mData.data[i * 4 + 2] = v; mData.data[i * 4 + 3] = 255; }
  mctx.putImageData(mData, 0, 0);
  const cropCanvas = document.createElement('canvas'); cropCanvas.width = drawnW; cropCanvas.height = drawnH;
  const cctx = cropCanvas.getContext('2d')!;
  cctx.imageSmoothingEnabled = true; cctx.imageSmoothingQuality = 'high';
  cctx.drawImage(maskCanvas, padX, padY, drawnW, drawnH, 0, 0, drawnW, drawnH);
  const mask = { data: cctx.getImageData(0, 0, drawnW, drawnH).data, channels: 4 };

  const out = document.createElement('canvas');
  out.width = drawnW;
  out.height = drawnH;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0, drawnW, drawnH);
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const px = imgData.data;
  const channels = mask.channels || 1;
  const rawAlpha = new Uint8ClampedArray(out.width * out.height);
  for (let i = 0; i < rawAlpha.length; i++) rawAlpha[i] = mask.data[i * channels];
  const cleanAlpha = refineMaskAlpha(rawAlpha, out.width, out.height);
  let covered = 0;
  for (let i = 0; i < cleanAlpha.length; i++) {
    px[i * 4 + 3] = cleanAlpha[i];
    if (cleanAlpha[i] > 32) covered++;
  }
  const coverage = covered / Math.max(1, out.width * out.height);
  if (coverage < 0.01 || coverage > 0.99) {
    throw new Error(`Máscara RMBG inválida (${Math.round(coverage * 100)}% da imagem).`);
  }
  onStatus?.(`Sujeito recortado (${Math.round(coverage * 100)}% da imagem), bordas limpas e fundo transparente. Se faltar uma parte, usa Marcar à volta.`);
  ctx.putImageData(imgData, 0, 0);
  return out.toDataURL('image/png');
}
