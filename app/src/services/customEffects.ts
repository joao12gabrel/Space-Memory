// v254: chat cria efeitos novos (receita composta de operações reais de
// píxeis), aplica à foto e guarda como favorito reutilizável. Não fica
// limitado aos efeitos prontos do editor.
import { normText } from './chatGalleryTasks';
import { applyEffectToDataUrl, type EffectOptions } from './effectsGallery';

export const customEffectsVersion = 'chat-cria-efeitos-novos-help-v254';
export interface CustomEffectRecipe { name: string; steps: string[]; opts: Required<Omit<EffectOptions,'intensity'>>; description: string }
const RULES: Array<[RegExp,string,string]> = [
  [/neon\s*glow|glow\s*neon|brilho neon|neon com brilho/, 'neon-glow','brilho neon glow'],
  [/neon|brilho.*linha|contorno.*brilh/, 'neon-linhas','contornos neon'],
  [/anime|desenho japones/, 'anime','posterização animé'],
  [/cartoon|desenho animado/, 'cartoon','cor de desenho animado'],
  [/aguarela|aquarela/, 'aquarela','aguarela suave'],
  [/esboco|lapis|marcador/, 'esboco-marcador','traço de marcador'],
  [/mosaico|pixel/, 'mosaico','mosaico/pixel'],
  [/dourad|por do sol|sunset/, 'hora-dourada','luz dourada'],
  [/inverno|gelo|frio azul/, 'inverno','frio azulado'],
  [/noite|noturno|escuro cinematografico/, 'noite','noite'],
  [/vintage|antigo|retro|sepia/, 'vintage','vintage'],
  [/filme|pelicula|cinema/, 'filme-cor','película a cores'],
  [/preto e branco|monocromatico|\bpb\b/, 'filme-pb','preto e branco de filme'],
  [/duas cores|duotone/, 'duotone','duotone'],
  [/cromo|metal|prata liquida/, 'cromo','cromo'],
  [/flash/, 'flash','flash central'],
  [/suave|sonho|dream|glow/, 'foco-suave','brilho suave'],
  [/miniatura|tilt/, 'tilt-shift','miniatura'],
  [/cor seletiva|só uma cor|so uma cor/, 'cor-seletiva','cor seletiva'],
  [/nitid|detalhe|hd|sharp/, 'super-hd','nitidez HD'],
  [/estudio|limpo|profissional/, 'estudio','luz de estúdio'],
];
export function buildCustomEffectRecipe(instruction: string, name?: string): CustomEffectRecipe {
  const t = normText(instruction); const steps: string[] = []; const labels: string[] = [];
  for (const [re,id,label] of RULES) if (re.test(t) && !steps.includes(id)) { steps.push(id); labels.push(label); }
  if (!steps.length) { steps.push('auto-ajuste','hora-dourada'); labels.push('auto-ajuste','luz dourada'); }
  const opts = { light:/claro|brilhante|mais luz/.test(t)?18:/escuro|sombrio/.test(t)?-16:0,
    contrast:/contraste|dramatico|forte/.test(t)?28:/suave|pastel/.test(t)?-12:10,
    saturation:/cores vivas|vibrante|saturad/.test(t)?38:/pastel|desbotado|suave/.test(t)?-22:16,
    warmth:/quente|dourad|laranja/.test(t)?30:/frio|azul|gelo/.test(t)?-30:0, split:0.5 };
  const clean = (name || '').trim().slice(0,48);
  return { name: clean || `Efeito novo · ${labels.slice(0,2).join(' + ')}`, steps: steps.slice(0,4), opts,
    description: `${labels.join(' → ')} · luz ${opts.light} · contraste ${opts.contrast} · cor ${opts.saturation} · calor ${opts.warmth}` };
}
export async function applyCustomEffectRecipe(dataUrl: string, recipe: Pick<CustomEffectRecipe,'steps'|'opts'>): Promise<string> {
  let url = dataUrl;
  for (const id of recipe.steps.slice(0,4)) url = await applyEffectToDataUrl(url, id, { intensity:0.88, ...recipe.opts }, 1536);
  return url;
}
export function validateCustomEffects(): boolean {
  const r = buildCustomEffectRecipe('cria um efeito novo chamado Noite Neon Quente com neon, luz dourada, cores vivas e contraste dramatico','Noite Neon Quente');
  const glow = buildCustomEffectRecipe('cria um efeito novo chamado Neon Glow com neon glow nesta foto','Neon Glow');
  return glow.steps.includes('neon-glow') && r.name==='Noite Neon Quente' && r.steps.includes('neon-linhas') && r.steps.includes('hora-dourada') && r.opts.saturation>0 && r.opts.warmth>0;
}
export const IMAGE_HELP_V254 = '🆘 **Help imagem** (`/help`, `-help` ou botão Help no editor): `/myphotos` lista · `/search gato` importa licenciado · `@foto` escolhe · `-fundo noite` troca ambiente · “remove o fundo de @foto” · “aplica Animé a @foto” · **criar efeito novo:** “cria um efeito novo chamado Noite Neon com neon quente e cores vivas nesta foto” — invento a receita, aplico, guardo como favorito e reutilizas com “aplica o meu favorito Noite Neon a @foto”. Sem foto escolhida uso a última/anexada.';
