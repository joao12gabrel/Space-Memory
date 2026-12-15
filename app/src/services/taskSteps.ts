// passos-vivos-chat-v193: loading por passos com a IA/ferramenta de cada etapa.
export interface LiveTaskStep { label: string; tool: string; }
export const taskStepsVersion = 'passos-vivos-chat-v193';
export function toolForStatus(status: string): string {
  const s = status.toLowerCase();
  if (/gemini|gemma/.test(s)) return 'Gemini/Gemma';
  if (/openrouter|nemotron/.test(s)) return 'OpenRouter/Nemotron';
  if (/groq/.test(s)) return 'Groq';
  if (/nvidia/.test(s)) return 'NVIDIA';
  if (/slm/.test(s)) return 'SLM local';
  if (/pesquis|fontes|bibliotecas|openverse|wikimedia|pexels|pixabay|unsplash/.test(s)) return 'Pesquisa/fontes';
  if (/sandbox|verificar|crítico|fundir|dual/.test(s)) return 'Dual/sandbox';
  if (/galeria|foto|imagem|ambiente|fundo|editar|favorito/.test(s)) return 'Galeria/editor';
  if (/jogo|3d|sprite|textura|asset|cena|câmara|camera/.test(s)) return 'Estúdio 3D';
  if (/memória|memoria|regra|liç/.test(s)) return 'Memória';
  return 'Space Memory';
}
export function cleanStepLabel(status: string): string {
  return status.replace(/^[^\p{L}\p{N}]+/u, '').replace(/^Passo\s+\d+(?:\s*\/\s*\d+)?\s*[·:-]\s*/i, '').replace(/…$/, '').trim() || 'A trabalhar';
}
export function appendLiveStep(steps: LiveTaskStep[], status: string): LiveTaskStep[] {
  const label = cleanStepLabel(status || '');
  if (!label || label === 'A pensar') return steps.length ? steps : [{ label: 'A perceber o pedido', tool: 'Space Memory' }];
  const tool = toolForStatus(status);
  const last = steps[steps.length - 1];
  if (last && last.label === label && last.tool === tool) return steps;
  return [...steps, { label, tool }].slice(-8);
}
export function initialTaskSteps(kind: 'chat' | 'gallery' | 'game' = 'chat'): LiveTaskStep[] {
  if (kind === 'gallery') return [{ label: 'A perceber a tarefa da galeria', tool: 'Galeria/editor' }];
  if (kind === 'game') return [{ label: 'A perceber o jogo/cena 3D', tool: 'Estúdio 3D' }];
  return [{ label: 'A perceber o pedido e o contexto', tool: 'Memória' }];
}
