// aprender-v155 (botão Aprender corrigido) · v95: aprender com imagens geradas fora da app (Meta AI ou outra fonte).
// A visão descreve a imagem e devolve um par imagem+prompt reutilizável para
// galeria, lições de estilo e dataset Kaggle. Sem modelo de visão a responder,
// o erro é honesto e a imagem fica guardada como pendente, nunca como aprendida.
import { sendChatMessage } from './aiRouter';
import type { AppSettings, GalleryItem, ObjectBox } from '../types/spaceMemory';
import { conceptForLabel, objectMemoryPromptHint } from './objectMemory';

export interface ImageLearningResult {
  title: string;
  meaning: string;
  description: string;
  recreationPrompt: string;
  tags: string[];
  style: string;
  composition: string;
  colors: string[];
  objects: string[];
  objectBoxes: ObjectBox[];
  context: string;
  visionProvider: string;
}

const clean = (value: unknown, max = 700): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

const cleanList = (value: unknown, maxItems = 12): string[] => {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;|]/) : [];
  return Array.from(new Set(raw.map((item) => clean(item, 60).toLowerCase()).filter(Boolean))).slice(0, maxItems);
};

export function parseObjectBoxes(raw: unknown): ObjectBox[] {
  if (!Array.isArray(raw)) return [];
  const num=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)?n:NaN;};
  return raw.slice(0,24).flatMap((entry)=>{
    if(!entry||typeof entry!=='object')return [];
    const e=entry as Record<string,unknown>; const b=(e.box||e.bbox||e) as Record<string,unknown>;
    let x=num(b.x??b.xmin),y=num(b.y??b.ymin),w=num(b.w??b.width),h=num(b.h??b.height); const x2=num(b.xmax??b.x2),y2=num(b.ymax??b.y2); if(Number.isNaN(w)&&!Number.isNaN(x2))w=x2-x; if(Number.isNaN(h)&&!Number.isNaN(y2))h=y2-y;
    if([x,y,w,h].some(Number.isNaN))return [];
    if(Math.max(x,y,w,h)>1.5){x/=1000;y/=1000;w/=1000;h/=1000;}
    x=Math.max(0,Math.min(.98,x));y=Math.max(0,Math.min(.98,y));w=Math.max(.02,Math.min(1-x,w));h=Math.max(.02,Math.min(1-y,h));
    const label=clean(e.label||e.name||e.objeto,60).toLowerCase(); if(!label)return [];
    const concept=conceptForLabel(label);
    return [{label,labelPt:clean(e.labelPt||e.label_pt,60)||concept?.label_pt,parts:cleanList(e.parts||e.partes,10).length?cleanList(e.parts||e.partes,10):concept?.parts_pt,colors:cleanList(e.colors||e.cores,6),confidence:Math.max(0,Math.min(1,num(e.confidence)||0))||undefined,layerRole:clean(e.layerRole||e.layer_role,40)||concept?.layer_role,box:{x,y,w,h}}];
  });
}
export function parseImageLearningResponse(text: string, visionProvider = ''): ImageLearningResult {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('O modelo de visão não devolveu JSON válido para aprender com a imagem.');
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    throw new Error('O modelo de visão devolveu JSON ilegível para aprender com a imagem.');
  }
  const description = clean(parsed.description || parsed.descricao || parsed.caption, 900);
  const recreationPrompt = clean(
    parsed.recreationPrompt || parsed.recreation_prompt || parsed.prompt || parsed.promptRecriacao,
    1200,
  );
  if (!description || !recreationPrompt) {
    throw new Error('A análise visual veio incompleta: faltou descrição ou prompt de recriação.');
  }
  return {
    title: clean(parsed.title || parsed.titulo || parsed.name || parsed.nome, 120) || description.slice(0, 80),
    meaning: clean(parsed.meaning || parsed.significado || parsed.interpretation || parsed.interpretacao, 700) || clean(parsed.context || parsed.contexto, 700),
    description,
    recreationPrompt,
    tags: cleanList(parsed.tags),
    style: clean(parsed.style || parsed.estilo, 240),
    composition: clean(parsed.composition || parsed.composicao, 420),
    colors: cleanList(parsed.colors || parsed.cores, 8),
    objects: cleanList(parsed.objects || parsed.objetos, 16),
    objectBoxes: parseObjectBoxes(parsed.objectBoxes || parsed.object_boxes || parsed.boxes),
    context: clean(parsed.context || parsed.contexto, 700),
    visionProvider,
  };
}

// v155 Aprender: foto original do telemóvel pode ter vários MB; enviar isso
// cru à visão estourava payload/timeout. Reduz cópia para <=1024px JPEG
// (a imagem guardada na galeria não muda).
export async function prepareVisionDataUrl(dataUrl: string, maxSide = 1024): Promise<string> {
  if (typeof document === 'undefined' || !dataUrl.startsWith('data:image/')) return dataUrl;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('imagem ilegível'));
      el.src = dataUrl;
    });
    const w = img.naturalWidth || 0; const h = img.naturalHeight || 0;
    if (!w || !h) return dataUrl;
    if (Math.max(w, h) <= maxSide && dataUrl.length < 900_000) return dataUrl;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const out = canvas.toDataURL('image/jpeg', 0.85);
    return out.length < dataUrl.length ? out : dataUrl;
  } catch { return dataUrl; }
}

export async function analyzeExternalImage(params: {
  settings: AppSettings;
  dataUrl: string;
  fileName: string;
  userNote?: string;
  signal?: AbortSignal;
  onStatus?: (status: string) => void;
}): Promise<ImageLearningResult> {
  const { settings, fileName, userNote, signal, onStatus } = params;
  const dataUrl = await prepareVisionDataUrl(params.dataUrl);
  onStatus?.('A ver a imagem e a aprender contexto, estilo e prompt…');
  const askVision = (promptText: string) => sendChatMessage({
    prompt: promptText || [
      'Analisa esta imagem externa para aprendizagem visual da Space Memory.',
      'Responde APENAS com JSON válido, sem markdown e sem texto fora do JSON, neste formato:',
      '{"title":"título curto e claro em pt-PT, ex.: Gato cinzento a olhar para um aquário","meaning":"o que a imagem significa/mostra: sujeito principal, ação, relação entre elementos, emoção e leitura da cena, sem inventar","objectBoxes":[{"label":"cat","labelPt":"gato","parts":["olhos","orelhas","pelo","cauda"],"colors":["laranja"],"confidence":0.9,"layerRole":"foreground_object","box":{"x":100,"y":200,"w":400,"h":500}}],"description":"descrição fiel e MUITO detalhada em pt-PT: sujeito, cores exatas (pelo/olhos/roupa), pose, expressão, objetos, fundo, luz e enquadramento","recreationPrompt":"prompt COMPLETO e autónomo para recriar esta imagem: sujeito com cores/olhos/detalhes, ação/pose, objetos e posição, cenário/fundo, luz, câmara/enquadramento, estilo, qualidade e o que evitar","tags":["tag1","tag2"],"style":"estilo visual","composition":"composição e enquadramento","colors":["cor principal"],"objects":["objeto ou elemento visível"],"context":"contexto, ambiente, emoção e uso provável da imagem"}',
      objectMemoryPromptHint(),
      'Para cada objeto principal devolve objectBoxes com caixa x/y/w/h em escala 0-1000, partes visíveis, cores e confiança. Não inventes objetos.',
      'Não inventes texto, pessoas, marcas ou objetos que não estejam visíveis. Se houver texto visível, transcreve-o na descrição.',
      userNote ? `Nota do utilizador sobre a origem/contexto: ${userNote}` : '',
    ].filter(Boolean).join('\n'),
    history: [],
    attachments: [{
      id: `learn_${Date.now()}`,
      name: fileName,
      kind: 'image',
      mimeType: dataUrl.startsWith('data:image/png') ? 'image/png' : dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
      size: Math.round(dataUrl.length * 0.75),
      dataUrl,
    }],
    rules: [],
    lessons: [],
    // v155: só rotas com visão + JSON cru (sem crítico Dual a partir o parse).
    settings: { ...settings, providerPreference: 'auto', reasoningMode: 'medium', webSearchEnabled: false },
    signal,
    onStatus,
    visionJsonOnly: true,
  });
  const first = await askVision('');
  try {
    return parseImageLearningResponse(first.content, first.providerLabel);
  } catch (firstErr) {
    // Uma segunda tentativa curta: modelos free às vezes respondem prosa.
    onStatus?.('A visão respondeu sem JSON válido: a tentar outra vez, mais direto…');
    const second = await askVision([
      'Analisa a imagem anexada e responde APENAS com JSON válido, sem markdown:',
      '{"title":"título pt-PT","meaning":"significado da cena","description":"descrição detalhada pt-PT","recreationPrompt":"prompt completo para recriar","tags":["tag"],"style":"estilo","composition":"enquadramento","colors":["cor"],"objects":["objeto visível"],"objectBoxes":[],"context":"contexto"}',
      userNote ? `Origem: ${userNote}` : '',
    ].filter(Boolean).join('\n'));
    try {
      return parseImageLearningResponse(second.content, second.providerLabel);
    } catch {
      throw firstErr instanceof Error ? firstErr : new Error('A visão não devolveu JSON válido para aprender com a imagem.');
    }
  }
}

export function applyImageLearning(item: GalleryItem, result: ImageLearningResult): GalleryItem {
  return {
    ...item,
    // v134: não apagar o título/prompt original da fonte; nome do João manda.
    name: item.name || result.title || undefined,
    visionTitle: result.title || undefined,
    meaning: result.meaning || undefined,
    description: result.description,
    recreationPrompt: result.recreationPrompt,
    tags: result.tags,
    style: result.style,
    composition: result.composition,
    colors: result.colors,
    objects: result.objects,
    objectBoxes: result.objectBoxes,
    context: result.context,
    visionProvider: result.visionProvider,
    learnedAt: Date.now(),
    learningStatus: 'learned',
    learningError: undefined,
  };
}
