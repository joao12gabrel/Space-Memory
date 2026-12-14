// v122: ideias a partir dos projetos passados do João (galeria, pastas,
// feedback, estilos aprendidos) + sugestões de edição por imagem.
// Local e honesto: deriva do que ele já fez/aprovou/rejeitou, sem inventar.
import type { GalleryItem, Project } from '../types/spaceMemory';

export interface ProjectIdea {
  id: string;
  title: string;
  why: string;
  prompt: string;
  mode: 'real' | 'code';
  projectId?: string;
}

const short = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export function buildProjectIdeas(gallery: GalleryItem[], projects: Project[]): ProjectIdea[] {
  const ideas: ProjectIdea[] = [];
  const approved = gallery.filter((g) => g.feedback === 'ok' || g.pinned);
  const rejected = gallery.filter((g) => g.feedback === 'nok' && g.feedbackNote);
  const learned = gallery.filter((g) => g.learningStatus === 'learned' && g.recreationPrompt);

  // 1) Continuar o que ele aprovou (mesma estética, cena nova).
  for (const item of approved.slice(0, 3)) {
    ideas.push({
      id: `idea_aprovada_${item.id}`,
      title: `Continuar: ${short(item.prompt, 48)}`,
      why: item.pinned ? 'Fixaste esta estética ★' : 'Aprovaste esta imagem ✓',
      prompt: `Nova cena no mesmo estilo desta imagem aprovada: ${item.recreationPrompt || item.prompt}. Muda só o momento/pose; mantém cara, roupa, paleta e luz.`,
      mode: item.mode,
      projectId: item.projectId,
    });
  }

  // 2) Pastas com mais imagens: próximo capítulo do projeto.
  const byProject = new Map<string, GalleryItem[]>();
  for (const g of gallery) {
    const k = g.projectId || 'geral';
    byProject.set(k, [...(byProject.get(k) || []), g]);
  }
  const folders = [...byProject.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 2);
  for (const [pid, items] of folders) {
    if (items.length < 2) continue;
    const proj = projects.find((p) => p.id === pid);
    const themes = Array.from(new Set(items.flatMap((i) => i.tags || []))).slice(0, 4);
    ideas.push({
      id: `idea_pasta_${pid}`,
      title: `Próxima imagem da pasta “${proj?.name || 'Geral'}”`,
      why: `${items.length} imagem(ns) nesta pasta${themes.length ? ' · temas: ' + themes.join(', ') : ''}`,
      prompt: `Continua o projeto “${proj?.name || 'Geral'}” (${themes.join(', ') || short(items[0].prompt, 60)}): uma imagem nova que combine com as anteriores, mesmo estilo e paleta, cena diferente.`,
      mode: 'real',
      projectId: pid,
    });
  }

  // 3) Estilo aprendido por visão: recriar com variação.
  for (const item of learned.slice(0, 2)) {
    if (approved.some((a) => a.id === item.id)) continue;
    ideas.push({
      id: `idea_aprendida_${item.id}`,
      title: `Variação do estilo aprendido`,
      why: `A visão aprendeu: ${short(item.style || item.description || item.prompt, 70)}`,
      prompt: `Recria com variação: ${item.recreationPrompt}. Mantém o estilo (${item.style || 'o mesmo'}), muda o enquadramento.`,
      mode: 'real',
      projectId: item.projectId,
    });
  }

  // 4) Corrigir padrão rejeitado (aprender com o "não").
  for (const item of rejected.slice(0, 2)) {
    ideas.push({
      id: `idea_corrigir_${item.id}`,
      title: `Refazer sem o erro: ${short(item.feedbackNote || '', 44)}`,
      why: 'Rejeitaste uma imagem por isto ✗',
      prompt: `${item.recreationPrompt || item.prompt}. Evita especificamente: ${item.feedbackNote}.`,
      mode: item.mode,
      projectId: item.projectId,
    });
  }

  // 5) Desenho manual: próximo passo.
  const drawing = gallery.find((g) => (g.tags || []).includes('desenho-manual'));
  if (drawing) {
    ideas.push({
      id: `idea_desenho_${drawing.id}`,
      title: 'Transformar o teu desenho em imagem real',
      why: `Desenhaste à mão: ${drawing.drawingGuess || short(drawing.prompt, 50)}`,
      prompt: `Transforma este esboço desenhado à mão (${drawing.drawingGuess || drawing.prompt}) numa imagem real detalhada, mantendo a composição.`,
      mode: 'real',
      projectId: drawing.projectId,
    });
  }

  if (!ideas.length) {
    ideas.push({
      id: 'idea_primeira',
      title: 'Primeira imagem do estúdio',
      why: 'Ainda sem histórico: aprova/rejeita imagens e as ideias passam a nascer dos teus projetos.',
      prompt: 'Um gato astronauta em Lisboa ao pôr do sol, estilo cinematográfico, vertical',
      mode: 'real',
    });
  }
  return ideas.slice(0, 8);
}

export function buildEditSuggestions(item: GalleryItem): string[] {
  const out: string[] = [];
  const note = (item.feedbackNote || '').toLowerCase();
  if (/escur|dark|sombra/.test(note)) out.push('mais luz e contraste');
  if (/clar|brilho|estourad/.test(note)) out.push('um pouco mais escuro e suave');
  if (/cor|apagad|sem vida/.test(note)) out.push('cores mais vivas');
  if (/quente|amarelad/.test(note)) out.push('mais frio');
  if (/frio|azulad/.test(note)) out.push('mais quente e dourado');
  if (item.feedback === 'nok' && !out.length) out.push('ajusta automaticamente para ficar profissional');
  if (item.mode === 'real') out.push('mais contraste e cores vivas', 'tom quente de pôr do sol', 'preto e branco com vinheta');
  else out.push('cores mais vivas', 'mais contraste');
  if ((item.objects || []).length) out.push('mais luz no sujeito e vinheta suave');
  return Array.from(new Set(out)).slice(0, 4);
}
export const projectIdeasVersion = 'project-ideas-v122';
