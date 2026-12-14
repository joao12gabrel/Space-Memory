// v95: aprender com imagens geradas fora da app (Meta AI ou outra fonte).
// A visão descreve a imagem e devolve um par imagem+prompt reutilizável para
// galeria, lições de estilo e dataset Kaggle. Sem modelo de visão a responder,
// o erro é honesto e a imagem fica guardada como pendente, nunca como aprendida.
import { sendChatMessage } from './aiRouter';
import type { AppSettings, GalleryItem } from '../types/spaceMemory';

export interface ImageLearningResult {
  description: string;
  recreationPrompt: string;
  tags: string[];
  style: string;
  composition: string;
  colors: string[];
  objects: string[];
  context: string;
  visionProvider: string;
}

const clean = (value: unknown, max = 700): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

const cleanList = (value: unknown, maxItems = 12): string[] => {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;|]/) : [];
  return Array.from(new Set(raw.map((item) => clean(item, 60).toLowerCase()).filter(Boolean))).slice(0, maxItems);
};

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
    description,
    recreationPrompt,
    tags: cleanList(parsed.tags),
    style: clean(parsed.style || parsed.estilo, 240),
    composition: clean(parsed.composition || parsed.composicao, 420),
    colors: cleanList(parsed.colors || parsed.cores, 8),
    objects: cleanList(parsed.objects || parsed.objetos, 16),
    context: clean(parsed.context || parsed.contexto, 700),
    visionProvider,
  };
}

export async function analyzeExternalImage(params: {
  settings: AppSettings;
  dataUrl: string;
  fileName: string;
  userNote?: string;
  signal?: AbortSignal;
  onStatus?: (status: string) => void;
}): Promise<ImageLearningResult> {
  const { settings, dataUrl, fileName, userNote, signal, onStatus } = params;
  onStatus?.('A ver a imagem externa e a aprender contexto, estilo e prompt…');
  const response = await sendChatMessage({
    prompt: [
      'Analisa esta imagem externa para aprendizagem visual da Space Memory.',
      'Responde APENAS com JSON válido, sem markdown e sem texto fora do JSON, neste formato:',
      '{"description":"descrição fiel e detalhada em português de Portugal","recreationPrompt":"prompt completo para recriar uma imagem semelhante, com sujeito, ação, cenário, luz, câmara, estilo e qualidade","tags":["tag1","tag2"],"style":"estilo visual","composition":"composição e enquadramento","colors":["cor principal"],"objects":["objeto ou elemento visível"],"context":"contexto, ambiente, emoção e uso provável da imagem"}',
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
    // Visão primeiro: Gemma/OpenRouter com imagem; nunca uma rota só-texto a fingir que viu.
    settings: { ...settings, providerPreference: 'auto', reasoningMode: 'medium', webSearchEnabled: false },
    signal,
    onStatus,
  });
  return parseImageLearningResponse(response.content, response.providerLabel);
}

export function applyImageLearning(item: GalleryItem, result: ImageLearningResult): GalleryItem {
  return {
    ...item,
    prompt: result.recreationPrompt,
    description: result.description,
    recreationPrompt: result.recreationPrompt,
    tags: result.tags,
    style: result.style,
    composition: result.composition,
    colors: result.colors,
    objects: result.objects,
    context: result.context,
    visionProvider: result.visionProvider,
    learnedAt: Date.now(),
    learningStatus: 'learned',
    learningError: undefined,
  };
}
