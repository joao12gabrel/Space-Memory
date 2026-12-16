// v296 IA NOS PONTOS CERTOS da criação de jogo (auditoria 2026-12-16).
// Antes: criação 100% local/determinística com return antes do router de
// IA, e passos «Gemini… Nemotron critica…» decorativos sem modelo real.
// Agora: criação confiante e limpa continua local instantânea (zero quota);
// a IA só entra onde o local falha — género ambíguo/híbrido novo, confiança
// baixa no plano, diagnóstico do híbrido com problemas, feedback «Não fixe»
// e visão da cena aplicada. Sem chave/modelo: fallback local honesto,
// nunca se inventa uma validação que não correu. Chaves só nas Definições
// do telemóvel (rotas existentes do aiRouter); híbrido interno, sem código
// para a pessoa copiar; texto só afirma o verificado.
import { callStructuredModel } from './aiRouter';
import type { AppSettings } from '../types/spaceMemory';
import type { Studio3DProject } from './studio3d';
import { diagnoseHybridFixes, type HybridFixSuggestion } from './hybridFix';
import { aiRolesNote } from './fpsLife'; // v298 papéis especializados
import { loadLearnedResearch } from './researchMemory'; // v302 pesquisa aprendida valida o plano
import { genreRuleNote } from './genreRules'; // v319 regras permanentes por categoria
import { gameDatabaseNote } from './gameDatabase'; // v323 base de dados de jogos/referências

export const aiGameValidationVersion = 'ia-pontos-certos-criacao-jogo-v296';

// ---------- decisão: quando vale a pena gastar quota ----------
export interface AiValidationNeed { needed: boolean; reasons: string[] }
const HYBRID_HINT = /(h[ií]brido|mistura|junto com|combinad|\+)/i;
const GENRE_WORDS = /(subway|endless|metro|fps|shooter|tiro|futebol|pesca|kart|corrida|plataforma|minecraft|voxel|luta|puzzle|aventura|sobreviv)/gi;

export function needsAiValidation(input: {
  prompt: string;
  confidence?: number; // confiança verificada local (0-100), se existir
  hybridProblems?: number; // nº de problemas do diagnóstico híbrido pós-criação
  feedbackDown?: boolean; // pessoa deu «Não fixe»
}): AiValidationNeed {
  const reasons: string[] = [];
  const genres = new Set((input.prompt.match(GENRE_WORDS) || []).map((g) => g.toLowerCase()));
  if (HYBRID_HINT.test(input.prompt) && genres.size >= 2) reasons.push('híbrido de géneros pedido');
  else if (genres.size >= 3) reasons.push('três ou mais géneros no pedido');
  if ((input.hybridProblems || 0) > 0) reasons.push(`híbrido detetou ${input.hybridProblems} problema(s) na cena`);
  if (input.feedbackDown) reasons.push('feedback «Não fixe» da pessoa');
  const learned = matchingFeedbackRules(input.prompt);
  if (learned.length) reasons.push('regra aprendida de feedback anterior aplica-se');
  // v296 (Joao): criação de jogo usa raciocínio Super sempre que houver
  // modelo. Só NÃO chama modelo quando a confiança já está verificada alta
  // por provas locais (classificação clara + fontes + diagnóstico limpo) —
  // nunca por defeito nem por percentagem inventada.
  if (!reasons.length && (typeof input.confidence !== 'number' || input.confidence < 85)) {
    reasons.push(`confiança verificada ainda não é alta (${typeof input.confidence === 'number' ? input.confidence + '%' : 'sem prova completa'}) — validação Super`);
  }
  return { needed: reasons.length > 0, reasons };
}

// ---------- confiança verificada: só sobe com provas reais ----------
export interface VerifiedConfidence { score: number; parts: string[] }
export function verifiedConfidence(input: {
  prompt: string;
  genreKnown: boolean; // classificação local encontrou género (não genérico)
  relevantSources: number; // fontes do género validadas
  diagnosisClean: boolean | null; // null = ainda sem cena para diagnosticar
  aiVerdict?: AiValidationVerdict | null;
  visionRan?: boolean;
  /** v314 divergências nomeadas (herança título/HUD/objetos): baixam a confiança. */
  divergences?: string[];
}): VerifiedConfidence {
  const parts: string[] = [];
  let score = 20; parts.push('base local 20');
  const genres = new Set((input.prompt.match(GENRE_WORDS) || []).map((g) => g.toLowerCase()));
  const hybrid = HYBRID_HINT.test(input.prompt) && genres.size >= 2;
  if (input.genreKnown && !hybrid && genres.size <= 1) { score += 25; parts.push('género claro e único +25'); }
  else if (input.genreKnown) { score += 12; parts.push('género identificado (híbrido/ambíguo) +12'); }
  else parts.push('género incerto +0');
  if (input.relevantSources >= 2) { score += 15; parts.push(`${input.relevantSources} fontes do género +15`); }
  else if (input.relevantSources === 1) { score += 8; parts.push('1 fonte do género +8'); }
  else parts.push('sem fontes relevantes +0');
  if (input.diagnosisClean === true) { score += 25; parts.push('cena×plano sem problemas +25'); }
  else if (input.diagnosisClean === false) parts.push('diagnóstico com problemas +0');
  else parts.push('cena ainda por diagnosticar +0');
  if (input.aiVerdict) {
    if (input.aiVerdict.agrees) { const add = Math.round(20 * Math.max(0.4, input.aiVerdict.confidence / 100)); score += add; parts.push(`validação IA concorda +${add}`); }
    else parts.push('validação IA diverge +0');
  } else parts.push('validação IA não correu +0');
  if (input.visionRan && input.aiVerdict?.agrees) { score += 10; parts.push('visão da cena confirma +10'); }
  // v314: herança/divergência visível nunca convive com 70–85% otimista.
  const divergences = (input.divergences || []).filter(Boolean);
  if (divergences.length) {
    const penalty = Math.min(45, divergences.length * 15);
    score -= penalty;
    parts.push(`divergências −${penalty}: ${divergences.slice(0, 3).join('; ')}`);
  }
  return { score: Math.max(5, Math.min(97, score)), parts };
}
export function confidenceLine(c: VerifiedConfidence, aiNote: string): string {
  return `🎯 Confiança verificada: **${c.score}%** (${c.parts.join(' · ')}). ${aiNote}`;
}

// ---------- regras aprendidas do feedback (comportamento, não só lição) ----------
export interface FeedbackRule {
  id: string; at: number; vote: 'up' | 'down';
  trigger: string; // palavras do pedido que disparam a regra
  genre: string; note: string; hits: number;
}
const RULES_KEY = 'space-memory-feedback-rules-v296';
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const STOP = new Set('cria criar jogo um uma de do da com sem para que quero faz fazer ja agora por favor tipo estilo novo nova'.split(' '));
export function triggerWords(prompt: string): string[] {
  return Array.from(new Set(norm(prompt).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w)))).slice(0, 6);
}
export function loadFeedbackRules(): FeedbackRule[] {
  try { const raw = localStorage.getItem(RULES_KEY); const list = raw ? JSON.parse(raw) : []; return Array.isArray(list) ? list.filter((r) => r && r.trigger && r.note) : []; }
  catch { return []; }
}
function saveFeedbackRules(list: FeedbackRule[]) {
  try { localStorage.setItem(RULES_KEY, JSON.stringify(list.slice(0, 40))); } catch { /* quota: regra não guardada, sem fingir */ }
}
/** «Não fixe» com nota vira regra persistente visível; «Fixe» reforça padrão. */
export function learnFeedbackRule(vote: 'up' | 'down', note: string, prompt: string, genre: string): FeedbackRule | null {
  const clean = note.trim().slice(0, 240);
  if (vote === 'down' && !clean) return null; // sem nota não há regra inventada
  const trigger = triggerWords(prompt).join(' ');
  if (!trigger) return null;
  const list = loadFeedbackRules();
  const existing = list.find((r) => r.trigger === trigger && r.vote === vote);
  if (existing) { existing.hits += 1; existing.at = Date.now(); if (clean) existing.note = clean; saveFeedbackRules(list); return existing; }
  const rule: FeedbackRule = { id: `rule_${Date.now()}`, at: Date.now(), vote, trigger, genre, note: clean || 'padrão aprovado pela pessoa', hits: 1 };
  saveFeedbackRules([rule, ...list]);
  return rule;
}
export function matchingFeedbackRules(prompt: string): FeedbackRule[] {
  const words = new Set(triggerWords(prompt));
  return loadFeedbackRules().filter((r) => r.trigger.split(' ').some((w) => words.has(w)));
}
export function feedbackRulesNote(prompt: string): string {
  const rules = matchingFeedbackRules(prompt);
  if (!rules.length) return '';
  return rules.map((r) => r.vote === 'down'
    ? `🧠 Aprendi do teu feedback: em pedidos como este, evita — “${r.note}”.`
    : `🧠 Aprendi do teu feedback: padrão aprovado — “${r.note}”.`).join('\n');
}

// ---------- validação estruturada por modelo ----------
export interface AiValidationVerdict {
  genre: string;
  agrees: boolean; // modelo concorda com o género/sistemas locais
  confidence: number; // 0-100, do modelo
  systemsOn: string[]; systemsOff: string[];
  missing: string[]; divergent: string[];
  summary: string;
}
export interface AiValidationResult {
  ran: boolean; model: string; ms: number; verdict: AiValidationVerdict | null;
  criticModel?: string; judgeModel?: string; note: string;
}

export function parseAiValidationJson(text: string): AiValidationVerdict | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const raw = JSON.parse(match[0]) as Record<string, unknown>;
    const arr = (v: unknown) => Array.isArray(v) ? v.map(String).filter(Boolean).slice(0, 8) : [];
    const genre = String(raw.genre || '').trim();
    if (!genre) return null;
    return {
      genre,
      agrees: raw.agrees === true,
      confidence: Math.max(0, Math.min(100, Number(raw.confidence) || 0)),
      systemsOn: arr(raw.systemsOn), systemsOff: arr(raw.systemsOff),
      missing: arr(raw.missing), divergent: arr(raw.divergent),
      summary: String(raw.summary || '').trim().slice(0, 300),
    };
  } catch { return null; }
}

function sceneSummary(project: Studio3DProject): string {
  const names = project.objects.filter((o) => o.visible !== false).map((o) => o.name);
  return `Cena aplicada: ${project.objects.length} objetos. Nomes: ${names.slice(0, 40).join(', ')}${names.length > 40 ? '…' : ''}`;
}

export async function validateGameWithAi(settings: AppSettings, input: {
  prompt: string; localGenre: string; localLabel: string;
  project?: Studio3DProject; problems?: HybridFixSuggestion[];
  imageDataUrl?: string; // foto da cena (visão), se capturada
}): Promise<AiValidationResult> {
  const started = Date.now();
  const rules = matchingFeedbackRules(input.prompt);
  const system = 'És o validador de jogos do Space Memory. Responde SÓ com JSON válido, sem markdown: {"genre":"género correto","agrees":true/false,"confidence":0-100,"systemsOn":[],"systemsOff":[],"missing":[],"divergent":[],"summary":"frase curta pt-PT"}. Género autêntico: sistemas de outro género são divergência (futebol sem armas/morte; Subway puro sem tiros; pesca sem inimigos). Híbrido só quando pedido explicitamente. Não inventes objetos que não estejam na cena descrita/imagem.';
  const user = [
    `Pedido da pessoa: “${input.prompt.slice(0, 400)}”`,
    `Classificação local: género=${input.localGenre} (${input.localLabel}).`,
    input.project ? sceneSummary(input.project) : 'Sem cena aplicada ainda (validação do plano).',
    input.problems?.length ? `Problemas do diagnóstico híbrido local: ${input.problems.map((p) => p.title).join(' · ')}` : 'Diagnóstico híbrido local: sem problemas.',
    genreRuleNote(input.localGenre), // v319 o que este estilo tem de ter, sem perguntar nem herdar
    gameDatabaseNote(input.localGenre), // v323 mapa/texturas, vida ambiente, assets licenciados, referências e exemplos/correções
    rules.length ? `Regras aprendidas do feedback da pessoa: ${rules.map((r) => `${r.vote === 'down' ? 'evitar' : 'manter'}: ${r.note}`).join(' | ')}` : '',
    (() => { const r = loadLearnedResearch(input.localGenre); return r?.sources.length ? `Pesquisa ${r.confirmed ? 'confirmada pelo feedback' : 'recente'} do género (fontes reais, resumir e descartar fracas): ${r.sources.slice(0, 4).map((x) => `${x.title} (${x.origin})`).join(' · ')}. HUD só o essencial do género — elemento fora do género é divergência.` : ''; })(), // v302
    input.imageDataUrl ? 'A imagem é uma fotografia da cena aplicada: confirma se o que se vê bate com o género pedido e lista divergências visíveis — incluindo formas placeholder sem função/textura (círculos/bolas/quadrados genéricos no meio da cena), parede/chão sem a textura do género (betão na arena, relva no campo, asfalto na cidade, lona no ringue) e personagem virado de lado/ao contrário.' : '', // v301 formas/texturas na visão
  ].filter(Boolean).join('\n');

  // Perfil Super na criação de jogo (pedido do Joao): principal + crítico
  // sempre que houver modelo, deadline de jogo; o seletor do chat não muda.
  const primary = await callStructuredModel(settings, { system, user, imageDataUrl: input.imageDataUrl, timeoutMs: 20000, prefer: 'gemini' });
  if (!primary) {
    return { ran: false, model: '', ms: Date.now() - started, verdict: null,
      note: `Validação IA: não — sem modelo/chave disponível agora; ficou a validação local (dados × plano), sem fingir visão nem modelo. ${aiRolesNote({})}` };
  }
  let verdict = parseAiValidationJson(primary.text);
  let criticModel = ''; let judgeModel = '';
  // Super: crítico confirma sempre (quando há rota); juiz só em discordância.
  if (verdict) {
    const critic = await callStructuredModel(settings, {
      system, timeoutMs: 15000, prefer: 'critic',
      user: `${user}\nVeredito do modelo principal (${primary.label}): ${JSON.stringify(verdict)}. Confirma ou corrige com o mesmo formato JSON.`,
    });
    if (critic) {
      criticModel = critic.label;
      const criticVerdict = parseAiValidationJson(critic.text);
      if (criticVerdict && criticVerdict.genre !== verdict.genre) {
        // Discordância difícil: juiz raro Gemini Flash (não-Lite), mesma chave.
        const judge = await callStructuredModel(settings, {
          system, timeoutMs: 12000, prefer: 'judge',
          user: `${user}\nPrincipal: ${JSON.stringify(verdict)}\nCrítico: ${JSON.stringify(criticVerdict)}\nDecide o género/sistemas corretos no mesmo formato JSON.`,
        });
        const judgeVerdict = judge ? parseAiValidationJson(judge.text) : null;
        if (judge && judgeVerdict) { judgeModel = judge.label; verdict = judgeVerdict; }
        else verdict = criticVerdict;
      } else if (criticVerdict) verdict = criticVerdict;
    }
  }
  const ms = Date.now() - started;
  if (!verdict) {
    return { ran: true, model: primary.label, ms, verdict: null, criticModel, judgeModel,
      note: `Validação IA: sim (${primary.label}, ${(ms / 1000).toFixed(1)}s) mas a resposta não veio em JSON válido — não apliquei nada dela; ficou a validação local.` };
  }
  return { ran: true, model: primary.label, ms, verdict, criticModel, judgeModel,
    note: `Validação IA: sim, perfil Super na criação de jogo (o seletor do chat fica como está) — ${primary.label}${criticModel ? ` + crítico ${criticModel}` : ' (crítico sem rota disponível)'}${judgeModel ? ` + juiz ${judgeModel}` : ''} (${(ms / 1000).toFixed(1)}s). ${aiRolesNote({ primary: primary.label, critic: criticModel || undefined, vision: !!input.imageDataUrl, judge: judgeModel || undefined })} ${verdict.agrees ? 'Concorda com a classificação local' : `Diverge: género certo seria ${verdict.genre}`} (confiança do modelo ${verdict.confidence}%).${verdict.missing.length ? ` Falta: ${verdict.missing.join(', ')}.` : ''}${verdict.divergent.length ? ` Divergente: ${verdict.divergent.join(', ')}.` : ''}` };
}

// ---------- visão da cena aplicada ----------
/** Fotografa o canvas 3D visível, reduzido (só no momento da verificação). */
export function captureSceneImage(maxSide = 512): string | null {
  try {
    const canvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('canvas[data-scene-canvas="1"]'));
    const canvas = canvases.find((c) => c.width > 50 && c.getBoundingClientRect().width > 50) || canvases[0];
    if (!canvas || !canvas.width) return null;
    const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(canvas.width * scale));
    out.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
    const url = out.toDataURL('image/jpeg', 0.72);
    return url.length > 2000 ? url : null; // vazio/preto minúsculo não é visão
  } catch { return null; }
}

/** Problemas atuais do híbrido para decidir/apresentar (atalho honesto). */
export function currentHybridProblems(project: Studio3DProject): HybridFixSuggestion[] {
  try { return diagnoseHybridFixes(project); } catch { return []; }
}

export function validateAiGameValidation(): boolean {
  const hybrid = needsAiValidation({ prompt: 'cria Minecraft + futebol + shooter' });
  const clean = needsAiValidation({ prompt: 'cria um jogo de futebol', confidence: 90, hybridProblems: 0 });
  const low = needsAiValidation({ prompt: 'cria um jogo estranho', confidence: 50 });
  const proven = verifiedConfidence({ prompt: 'cria um jogo de futebol', genreKnown: true, relevantSources: 3, diagnosisClean: true });
  const unproven = verifiedConfidence({ prompt: 'cria um jogo de futebol', genreKnown: true, relevantSources: 0, diagnosisClean: null });
  const withAi = verifiedConfidence({ prompt: 'cria um jogo de futebol', genreKnown: true, relevantSources: 3, diagnosisClean: true, aiVerdict: { genre: 'futebol', agrees: true, confidence: 90, systemsOn: [], systemsOff: [], missing: [], divergent: [], summary: '' }, visionRan: true });
  const parsed = parseAiValidationJson('lixo {"genre":"futebol","agrees":false,"confidence":82,"systemsOn":["equipas"],"systemsOff":["armas"],"missing":["balizas"],"divergent":["pistola"],"summary":"ok"} fim');
  const bad = parseAiValidationJson('sem json nenhum');
  const divergent = verifiedConfidence({ prompt: 'cria um jogo de pesca', genreKnown: true, relevantSources: 3, diagnosisClean: false, divergences: ['título «Shooter FPS» herdado num jogo fishing', 'vida/corações no HUD de fishing'] }); // v314
  return hybrid.needed && !clean.needed && low.needed
    && proven.score === 85 && unproven.score === 45 && withAi.score > proven.score && withAi.score <= 97
    && divergent.score < 55 && divergent.parts.some((p) => p.includes('divergências'))
    && parsed?.genre === 'futebol' && parsed.agrees === false && parsed.missing[0] === 'balizas'
    && bad === null && triggerWords('cria um jogo de futebol na praia').includes('futebol');
}
