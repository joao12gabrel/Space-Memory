import type { GalleryItem, LearnedLesson, Project, UserRule } from '../types/spaceMemory';

// v133: painel de evolução — só números reais guardados no telemóvel.
// Conceitos entendidos, contagens de dados, prontidão Kaggle honesta e
// fila offline (o que está pronto a exportar mas ainda não confirmado).
// Bancos stock (trainingExcluded) nunca contam para treino.
// evolution-panel-v133

export interface EvolutionStats {
  concepts: Array<{ label: string; count: number }>;
  conceptCount: number;
  images: number; learnedImages: number; pendingImages: number; errorImages: number;
  prompts: number; descriptions: number; lessons: number;
  feedbackOk: number; feedbackNok: number; captchaPoints: number; validations: number;
  trainableImages: number; stockExcluded: number; drawings: number;
  chatPairs: number; rules: number;
  textExamples: number; imagePairs: number;
  textReadinessPct: number; imageReadinessPct: number;
  stage: string; nextAction: string;
  offlineQueue: number;
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export function buildEvolutionStats(
  gallery: GalleryItem[], lessons: LearnedLesson[], projects: Project[], rules: UserRule[],
): EvolutionStats {
  const conceptMap = new Map<string, number>();
  const addConcept = (raw?: string) => {
    const label = norm(String(raw || ''));
    if (label.length < 3 || label.length > 40) return;
    conceptMap.set(label, (conceptMap.get(label) || 0) + 1);
  };
  let learnedImages = 0, pendingImages = 0, errorImages = 0, prompts = 0, descriptions = 0;
  let feedbackOk = 0, feedbackNok = 0, captchaPoints = 0, validations = 0;
  let trainableImages = 0, stockExcluded = 0, drawings = 0, imagePairs = 0;
  for (const g of gallery) {
    if (g.learningStatus === 'learned') learnedImages++;
    if (g.learningStatus === 'pending') pendingImages++;
    if (g.learningStatus === 'error') errorImages++;
    if (g.recreationPrompt?.trim()) prompts++;
    if (g.description?.trim()) descriptions++;
    if (g.feedback === 'ok') feedbackOk++;
    if (g.feedback === 'nok') feedbackNok++;
    captchaPoints += g.captchaAnnotations?.length || 0;
    if (g.visionValidation) validations++;
    if (g.trainingExcluded) stockExcluded++; else trainableImages++;
    if (/desenho|drawing|estúdio/i.test(g.provider || '')) drawings++;
    if (!g.trainingExcluded && (g.recreationPrompt?.trim() || g.description?.trim())) imagePairs++;
    (g.objects || []).forEach(addConcept);
    (g.objectBoxes || []).forEach((b) => addConcept(b.labelPt || b.label));
    (g.tags || []).forEach(addConcept);
    (g.captchaAnnotations || []).forEach((a) => addConcept(a.label));
  }
  const concepts = Array.from(conceptMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 24);

  let chatPairs = 0, messages = 0;
  for (const p of projects) for (const c of p.conversations || []) {
    messages += c.messages.length;
    for (let i = 0; i < c.messages.length - 1; i++) {
      if (c.messages[i].role === 'user' && c.messages[i + 1].role === 'assistant' && c.messages[i + 1].feedback?.vote !== 'down' && c.messages[i + 1].feedback?.vote !== 'mid') chatPairs++;
    }
  }
  const textExamples = lessons.length + chatPairs;
  // Metas honestas: texto LoRA começa ~500 exemplos bons; imagem estilo ~200 pares
  // (mínimo técnico 20 positivos no notebook). Percentagem é progresso, não treino feito.
  const textReadinessPct = Math.min(100, Math.round((textExamples / 500) * 100));
  const imageReadinessPct = Math.min(100, Math.round((imagePairs / 200) * 100));
  const stage = imagePairs >= 200 && textExamples >= 500 ? 'Pronto para LoRA texto + imagem no Kaggle'
    : imagePairs >= 20 || textExamples >= 100 ? 'A recolher dados — já dá para testes LoRA pequenos'
    : 'Início — a recolher lições, imagens e feedback';
  const nextAction = imagePairs < 20
    ? `Faltam ${20 - imagePairs} pares imagem+prompt aprendidos para o mínimo do LoRA de imagem (estudo diário CC + Aprender imagem ajudam).`
    : textExamples < 500
      ? `Texto: ${textExamples}/500 exemplos para LoRA forte; imagem: ${imagePairs}/200 pares. Continua conversas, feedback e estudo diário.`
      : 'Exporta/envia o pacote Kaggle e corre o notebook em GPU (T4) com checkpoints.';

  return {
    concepts, conceptCount: conceptMap.size,
    images: gallery.length, learnedImages, pendingImages, errorImages,
    prompts, descriptions, lessons: lessons.length,
    feedbackOk, feedbackNok, captchaPoints, validations,
    trainableImages, stockExcluded, drawings,
    chatPairs, rules: rules.length,
    textExamples, imagePairs, textReadinessPct, imageReadinessPct,
    stage, nextAction,
    offlineQueue: lessons.length + rules.length + trainableImages + messages,
  };
}
