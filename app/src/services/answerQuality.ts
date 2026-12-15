import type { AnswerQuality, ReasoningMode, WebSource } from '../types/spaceMemory';
import { buildTutorialSuggestions, extractAnswerChart, extractAnswerTasks } from './productivityTools';
import { cleanQuotedPrompt, isChatErrorContent, isFollowUpPrompt, stripToolCallLeaks } from './chatSanitize';

// v104: qualidade da resposta visível e honesta. Não inventa certeza:
// confiança deriva de fontes reais, citações, verificação dual/sandbox e
// linguagem de incerteza. Factos/suposições são extraídos da própria
// resposta; sem fontes, isso fica explícito em vez de parecer verificado.
const clean = (s: string) => s.replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
const clip = (s: string, n = 180) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function sentences(content: string): string[] {
  const withoutCode = content
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\n---\n/)[0]
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '');
  return (withoutCode.match(/[^.!?\n]{18,}[.!?]?/g) || [])
    .map(clean)
    .filter((s) => s.length >= 18 && !/^(claro|certo|ok|pronto)\b/i.test(s));
}

export interface AnswerVerification {
  sandbox?: 'ok' | 'error' | 'static' | null;
  dual?: boolean;
  sourcesConsultedAt?: string;
}
export function buildAnswerQuality(params: {
  prompt: string;
  content: string;
  sources?: WebSource[];
  searchNote?: string;
  providerLabel?: string;
  reasoningMode?: ReasoningMode;
  // Só a app pode afirmar sandbox/Dual — texto do modelo a dizer
  // "sandbox sem erros / Dual:" não conta (não forjável).
  verification?: AnswerVerification;
}): AnswerQuality {
  const sources = params.sources || [];
  const content = stripToolCallLeaks(params.content || '');
  const userPrompt = cleanQuotedPrompt(params.prompt || '');
  const lines = sentences(content);
  const cited = lines.filter((s) => /\[\d+\]/.test(s));
  const factual = lines.filter((s) =>
    /\[\d+\]|\b\d{2,}\b|€|\$|%|\b(?:19|20)\d{2}\b/.test(s)
  );
  const assumptions = lines.filter((s) =>
    /\b(talvez|provavelmente|pode ser|é possível|suponho|assumo|pressuposto|incerto|não é garantido|depende)\b/i.test(s)
  );

  // v118: em código, a confiança vem do sandbox + Dual, NUNCA de pesquisa
  // web (código simples não precisa de fontes). Sem fontes não baixa código.
  const isCodeAnswer = /```|<!doctype html|<html[\s>]/i.test(content)
    || (/c[óo]digo|html|css|javascript|script|python|jogo|programa|fun[çc][ãa]o/i.test(userPrompt)
      && /[{};]|function|const |def |<div|<button/i.test(content));
  const sandboxOk = params.verification?.sandbox === 'ok';
  const sandboxError = params.verification?.sandbox === 'error';
  const sandboxStatic = params.verification?.sandbox === 'static';
  const dualOk = params.verification?.dual === true;

  let score: number;
  let basis: string;
  if (isCodeAnswer) {
    if (sandboxError) score = dualOk ? 52 : 45;
    else if (sandboxOk && dualOk) score = 92;
    else if (sandboxOk) score = 84;
    else if (sandboxStatic && dualOk) score = 80;
    else if (sandboxStatic) score = 72;
    else if (dualOk) score = 76;
    else score = 62;
    basis = sandboxError
      ? 'Sandbox detetou erro por corrigir (usa Testar no cartão)'
      : [sandboxOk ? 'Código testado em sandbox: sem erros' : sandboxStatic ? 'Estrutura do código verificada' : '',
         dualOk ? 'verificado por segundo modelo (Dual)' : ''].filter(Boolean).join(' · ')
        || 'Código sem verificação sandbox/Dual registada';
  } else {
    score = sources.length ? 58 + Math.min(24, sources.length * 6) : 58; // v136 conhecimento geral = média, não alarmista
    if (cited.length) score += Math.min(8, cited.length * 3);
    if (dualOk) score += 6;
    if (params.searchNote) score -= 8;
    if (assumptions.length >= 2) score -= 6;
    if (/não sei|não consegui confirmar/i.test(content)) score -= 10;
    if (params.reasoningMode === 'super' && sources.length) score += 3;
    const consultedAt = params.verification?.sourcesConsultedAt || sources.find((x) => /^\d{2}\/\d{2}\/\d{4}$/.test(x.date || ''))?.date || '';
    basis = sources.length
      ? `${sources.length} fonte(s) consultada(s)${consultedAt ? ` em ${consultedAt}` : ''}${cited.length ? ` · ${cited.length} afirmação(ões) citada(s)` : ' · citações inline limitadas'}`
      : params.searchNote
        ? 'Pesquisa tentada sem fontes públicas retornadas'
        : 'Sem pesquisa web nesta resposta';
  }
  score = Math.max(20, Math.min(96, Math.round(score)));
  const level = score >= 78 ? 'alta' : score >= 55 ? 'média' : 'baixa';

  const facts = isCodeAnswer
    ? [basis]
    : (cited.length ? cited : factual).slice(0, 3).map((s) => clip(s));
  if (!isCodeAnswer && !facts.length && sources.length) {
    facts.push(`Baseado nas fontes: ${sources.slice(0, 2).map((s) => clip(s.title, 90)).join(' · ')}`);
  }
  if (!facts.length) facts.push('Nenhum facto externo verificado foi citado nesta resposta.');

  const assumptionList = isCodeAnswer
    ? [sandboxError ? 'Há um erro de sandbox por corrigir antes de usar.' : 'Testa no teu telemóvel/browser: sandbox não cobre todos os aparelhos.']
    : assumptions.slice(0, 3).map((s) => clip(s));
  if (!isCodeAnswer && !sources.length) {
    assumptionList.unshift('Sem fontes web: trata o conteúdo como conhecimento do modelo, não como facto verificado agora.');
  } else if (!isCodeAnswer && !assumptionList.length) {
    assumptionList.push('Sem suposições explícitas detetadas; confirma detalhes críticos nas fontes.');
  }

  const isCode = isCodeAnswer;
  const followUps = isCode
    ? [
        'Testa e corrige isto no telemóvel, sem repetir a versão anterior.',
        'Explica o código passo a passo, de forma simples.',
        'Melhora o design e a experiência mobile disto.',
      ]
    : sources.length
      ? [
          'Compara as fontes e diz onde concordam ou divergem.',
          'Resume isto em 5 pontos práticos.',
          'Qual é o próximo passo concreto que recomendas?',
        ]
      : [
          'Pesquisa isto com fontes e verifica a resposta.',
          'Dá um exemplo prático disto.',
          'Resume isto num plano passo a passo.',
        ];

  // v136: esclarecimento só quando falta mesmo contexto. NUNCA sobre
  // erros, citações/wrappers, follow-ups nem só porque não houve fontes.
  const isError = isChatErrorContent(content, params.providerLabel);
  const quotedOrFollowUp = userPrompt !== (params.prompt || '').trim() || isFollowUpPrompt(userPrompt);
  const ambiguous = !quotedOrFollowUp && userPrompt.trim().length < 28 && /^\s*(isto|isso|aquilo|ele|ela|lá|aí|esse|essa)\b[^?]*\??\s*$/i.test(userPrompt);
  const currentFactWithoutSources = !sources.length && Boolean(params.searchNote) && /(hoje|agora|atual|not[íi]cia|pre[çc]o|quanto custa|últim[oa])/i.test(userPrompt) && factual.length > 0 && score < 55;
  const needsClarification = !isCodeAnswer && !isError && (ambiguous || currentFactWithoutSources);
  const clarificationQuestion = needsClarification
    ? (ambiguous ? 'Para não responder ao lado: a que é que te referes exatamente?' : `A pesquisa não devolveu fontes sobre “${clip(clean(userPrompt), 100)}”. Queres que tente outra vez com outros termos?`)
    : undefined;
  return {
    confidence: score,
    level,
    basis,
    facts,
    assumptions: assumptionList.slice(0, 3),
    followUps,
    needsClarification,
    clarificationQuestion,
    researchPrompt: `Pesquisa com fontes atuais, cita [1], [2] nas afirmações e verifica esta resposta anterior sobre: ${clip(clean(userPrompt), 240)}`,
    tutorials: isCodeAnswer ? [] : buildTutorialSuggestions(userPrompt, content),
    tasks: isCodeAnswer ? [] : extractAnswerTasks(userPrompt, content),
    chart: extractAnswerChart(content, userPrompt),
  };
}
