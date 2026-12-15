// v138: remover fundo com IA grátis no próprio telemóvel/navegador.
// Modelo RMBG-1.4 (BRIA) via Transformers.js, carregado só quando o João toca
// no botão: ~45MB na primeira vez, depois fica em cache do navegador.
// Licença do modelo: uso pessoal/não-comercial (a app é pessoal). Sem chave,
// sem upload da foto. Se falhar (sem rede/memória), quem chama usa o método
// local por cor e diz isso honestamente.

export const REMOVE_BG_AI_VERSION = 'remove-bg-rmbg14-v138 rmbg-mascara-validada-v139';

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
          size: { width: 1024, height: 1024 },
          feature_extractor_type: 'ImageFeatureExtractor',
          resample: 2,
          do_pad: false,
        },
      });
      return { model, processor, RawImage: mod.RawImage };
    })();
    modelPromise.catch(() => { modelPromise = null; });
  }
  return modelPromise;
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

/** Devolve PNG transparente com o sujeito recortado, nas mesmas dimensões. */
export async function removeBackgroundWithAi(
  sourceCanvas: HTMLCanvasElement,
  onStatus?: (msg: string) => void,
): Promise<string> {
  const { model, processor, RawImage } = await loadModel(onStatus);
  onStatus?.('IA a recortar o sujeito… pode demorar alguns segundos no telemóvel.');
  const url = sourceCanvas.toDataURL('image/png');
  const image = await RawImage.fromURL(url);
  const { pixel_values } = await processor(image);
  const { output } = await model({ input: pixel_values });
  const mask = await RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(
    sourceCanvas.width,
    sourceCanvas.height,
  );

  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const px = imgData.data;
  const channels = mask.channels || 1;
  const rawAlpha = new Uint8ClampedArray(out.width * out.height);
  for (let i = 0; i < rawAlpha.length; i++) rawAlpha[i] = mask.data[i * channels];
  const cleanAlpha = keepLargestMaskComponent(rawAlpha, out.width, out.height);
  let covered = 0;
  for (let i = 0; i < cleanAlpha.length; i++) {
    px[i * 4 + 3] = cleanAlpha[i];
    if (cleanAlpha[i] > 32) covered++;
  }
  const coverage = covered / Math.max(1, out.width * out.height);
  if (coverage < 0.01 || coverage > 0.99) {
    throw new Error(`Máscara RMBG inválida (${Math.round(coverage * 100)}% da imagem).`);
  }
  onStatus?.(`Sujeito identificado pela IA (${Math.round(coverage * 100)}% da imagem); fundo transparente.`);
  ctx.putImageData(imgData, 0, 0);
  return out.toDataURL('image/png');
}
