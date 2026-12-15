// chat-limpo-projeto-automatico-v208: deteta tema de projeto na conversa e
// PROPÕE criar (Sim/Não). Nunca cria sozinho nem rouba conversa normal.
import { normText } from './chatGalleryTasks';

export interface ProjectSuggestion {
  topic: string; name: string; icon: string; color: string;
  skillSummary: string; keywords: string[];
}
const TOPICS: Array<ProjectSuggestion & { strong: RegExp; words: RegExp }> = [
  { topic: 'jogo-3d', name: 'Jogo 3D', icon: '🎮', color: '#10b981', keywords: ['jogo', '3d', 'personagem', 'glb', 'terreno'],
    skillSummary: 'Projeto de jogo 3D: personagens GLB com texturas/skinning, terreno vivo, física sem atravessar, controlos telemóvel/gamepad e preview fullscreen.',
    strong: /\b(jogo 3d|game studio|personagem glb|terreno do jogo|meu jogo|este jogo)\b/, words: /\b(jogo|glb|personagem|terreno|gamepad|sprite|fps|nivel|missao)\b/g },
  { topic: 'fotografia', name: 'Fotografia', icon: '📷', color: '#38bdf8', keywords: ['fotografia', 'foto', 'editor', 'luz', 'fundo'],
    skillSummary: 'Projeto de fotografia/edição: luz natural, fundos limpos sem blur, camadas nomeadas, antes/depois e exportação exata PNG/JPG.',
    strong: /\b(projeto de fotografia|sessao fotografica|editar (esta |a )?foto|fotografia)\b/, words: /\b(foto|fotografia|camara|luz|fundo|retrato|edicao)\b/g },
  { topic: 'imagem-ia', name: 'Imagens IA', icon: '🖼️', color: '#a78bfa', keywords: ['imagem', 'gerar', 'prompt', 'galeria'],
    skillSummary: 'Projeto de imagens: prompts detalhados, consistência de personagens/estilo, galeria organizada e feedback guardado como lição.',
    strong: /\b(gerar imagens|projeto de imagens|criar imagens|serie de imagens)\b/, words: /\b(imagem|prompt|gerar|galeria|desenho|ilustracao)\b/g },
  { topic: 'codigo', name: 'Código', icon: '💻', color: '#f59e0b', keywords: ['codigo', 'app', 'site', 'bug'],
    skillSummary: 'Projeto de código: respostas curtas com cartão de código, sandbox testada, correções completas sem repetir o mesmo erro e mobile-first.',
    strong: /\b(minha app|meu site|este codigo|projeto de codigo|programar)\b/, words: /\b(codigo|app|site|bug|funcao|javascript|html|css)\b/g },
  { topic: 'video', name: 'Vídeo', icon: '🎬', color: '#fb7185', keywords: ['video', 'cena', 'narracao', 'reel'],
    skillSummary: 'Projeto de vídeo: cenas curtas em sincronia com a narração, personagens consistentes, áudio limpo e revisão antes de enviar.',
    strong: /\b(meu video|serie de videos|projeto de video|reel|historia em video)\b/, words: /\b(video|cena|narracao|reel|episodio|personagem)\b/g },
  { topic: 'audio', name: 'Áudio', icon: '🎵', color: '#34d399', keywords: ['musica', 'som', 'audio', 'voz'],
    skillSummary: 'Projeto de áudio: sons/música por cena, perfil adaptativo guardado e reutilizado ao voltar ao projeto.',
    strong: /\b(projeto de audio|musica do jogo|sons do projeto|banda sonora)\b/, words: /\b(musica|som|audio|voz|efeito sonoro)\b/g },
  { topic: 'pesquisa', name: 'Pesquisa', icon: '🔎', color: '#facc15', keywords: ['pesquisa', 'fontes', 'estudo'],
    skillSummary: 'Projeto de pesquisa: fontes citadas, sem inventar; se houver dúvida, perguntar antes de afirmar.',
    strong: /\b(projeto de pesquisa|estudo sobre|pesquisa sobre)\b/, words: /\b(pesquisa|fontes|estudo|comparar|analisar)\b/g },
];

export function detectProjectSuggestion(userTexts: string[], existingNames: string[]): ProjectSuggestion | null {
  const texts = userTexts.slice(-6).map(normText).filter(Boolean);
  if (!texts.length) return null;
  const joined = texts.join(' \n ');
  let best: { topic: typeof TOPICS[number]; score: number } | null = null;
  for (const topic of TOPICS) {
    const hits = (joined.match(topic.words) || []).length;
    const strong = topic.strong.test(joined);
    const score = hits + (strong ? 4 : 0);
    // Sinal forte numa mensagem, ou tema repetido em várias: conversa
    // normal de uma pergunta solta nunca é roubada.
    if ((strong || (hits >= 3 && texts.length >= 2)) && (!best || score > best.score)) best = { topic, score };
  }
  if (!best) return null;
  const { strong: _s, words: _w, ...suggestion } = best.topic;
  if (existingNames.some((n) => normText(n) === normText(suggestion.name))) return null;
  return suggestion;
}

const DISMISSED_KEY = 'sm_project_suggestions_dismissed_v208';
export function isSuggestionDismissed(topic: string, conversationId: string): boolean {
  try {
    const raw = JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]');
    return Array.isArray(raw) && raw.includes(`${topic}:${conversationId}`);
  } catch { return false; }
}
export function dismissSuggestion(topic: string, conversationId: string): void {
  try {
    const raw = JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]');
    const list = Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [];
    localStorage.setItem(DISMISSED_KEY, JSON.stringify([...list, `${topic}:${conversationId}`].slice(-80)));
  } catch { /* sem storage: só esconde agora */ }
}
export const projectAutoVersion = 'chat-limpo-projeto-automatico-v208 projetos-so-quando-existem-icone-v210';
// projetos-so-quando-existem-icone-v210: o projeto base "Geral" é só o
// recipiente interno da conversa — não aparece como projeto até existir
// um projeto a sério criado/aceite pelo utilizador.
export function isDefaultProject(p: { id: string; name: string; topic?: string }): boolean {
  return !p.topic && (p.id === 'geral' || /^(geral|conversa geral|projeto|novo projeto)$/i.test(p.name.trim()));
}
export const PROJECT_ICON_CHOICES = ['🎮','📷','🖼️','💻','🎬','🎵','🔎','🚀','🏰','⚽','🐱','🌿','🔥','⭐','❤️','📁'];
/** "muda o ícone do projeto para 🚀" / "ícone do projeto: 🎮" — só imperativo claro. */
export function parseProjectIconCommand(text: string): string | null {
  const t = (text || '').trim();
  if (!/(ícone|icone|icon)/i.test(t) || !/projeto/i.test(t)) return null;
  if (/^(como|o que|qual|porqu)/i.test(t)) return null;
  const m = t.match(/(?:para|por|:|=)\s*(\S{1,8})\s*$/u) || t.match(/^(?:muda|troca|define|coloca|põe|poe)\b[^\p{Extended_Pictographic}]{0,40}(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u);
  const icon = m?.[1]?.replace(/[.!?]+$/u, '').trim();
  if (!icon || icon.length > 8 || /^(o|a|um|uma|este|esse|projeto)$/i.test(icon)) return null;
  return icon;
}
