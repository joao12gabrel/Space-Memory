import {
  AppSettings,
  ChatAttachment,
  ChatMessage,
  LearnedLesson,
  MemoryProfile,
  Project,
  ReasoningMode,
  UserRule,
  WebPreviewItem,
  WebSource,
  AnswerQuality,
} from '../types/spaceMemory';
import { buildMemoryPromptBlock } from './memoryEngine';
import { buildSemanticPromptBlock } from './semanticMemory'; // memoria-semantica-recast-mapa-projeto-partilha-v238
import { buildSkillsPromptBlock, type SpaceSkill } from './skills';
import { buildAnswerQuality } from './answerQuality';
import { extractUrlsFromText, readLinkOrVideo } from './webReader';
import { verifyAnswerCode, codeErrors, extractCodeBlocks } from './codeVerifier';
import { gemmaShareToday, recordUsage, type UsageKind } from './usageCounters';
import { commitMetaImage, getMetaImageBudget, metaImageBudgetLabel, releaseMetaImageReservation, reserveMetaImage, META_IMAGE_MODEL } from './metaImageBudget';
import { commitCredits, releaseCredits, reserveCredits } from './creditsBudget'; // scene-document-commandbus-glb-preflight-credits-v203
import { answerSimilarity, cleanHistoryContent, cleanQuotedPrompt, extractToolSearchQuery, isChatErrorContent, isFollowUpPrompt, isToolCallOnly, stripToolCallLeaks } from './chatSanitize';
import { renderHeaders } from './renderAuth'; // xss-csp-cofre-chaves-token-pessoa-v242
import { isScreenshotErrorRequest, screenshotErrorContext, videoReferenceContext } from './videoReference'; // v247
import { searchGameReferenceSources } from './gameReferenceSources'; // v257 fontes jogos alem Wikipedia
import { searchSerpApiSources } from './serpApiResearch'; // v289 SerpApi opcional
import { searchGiantBombConcepts, searchWikidataGames } from './gameDataSources'; // v324 conceitos/mecanicas + factos CC0
import { searchLicensedImages } from './imageWebSearch'; // v273 fallback licenciado etiquetado
import { compactHistory, compactSourceText, rankAndDedupeSources } from './optimizationFlow'; // v259 fontes/tokens
import { buildAppIdentityBlock, capabilityAnswerIssues } from './appIdentity'; // v353 identidade/capacidades do chat
import { generateZImageTurbo } from './zImageTurbo'; // z-image-turbo-hf-space-v403 reserva qualidade honesta
import { hasTouchControls, injectMobileTouchControls, isCodeCorrectionRequest, isRepeatedAnswer, needsTouchControls, noveltyIssues, restyleAnswer } from './correctionLoop';


export interface ChatResponseResult {
  content: string;
  providerLabel: string;
  sources?: WebSource[];
  previews?: WebPreviewItem[];
  searchNote?: string;
  quality?: AnswerQuality;
}

const providerCooldownUntil = new Map<string, number>();
const webSearchCache = new Map<
  string,
  { sources: WebSource[]; previews: WebPreviewItem[]; note?: string; expiresAt: number }
>();

export function resetProviderCooldowns(): void {
  providerCooldownUntil.clear();
}

function isProviderCoolingDown(key: string): boolean {
  const until = providerCooldownUntil.get(key);
  if (!until) return false;
  if (Date.now() >= until) {
    providerCooldownUntil.delete(key);
    return false;
  }
  return true;
}

function markProviderFailed(key: string, cooldownMs = 120_000): void {
  providerCooldownUntil.set(key, Date.now() + cooldownMs);
}

function markProviderHealthy(key: string): void {
  providerCooldownUntil.delete(key);
}

export interface RealImageResult {
  imageUrl: string;
  provider: string;
  width: number;
  height: number;
  warning?: string;
  promptUsed?: string; // v393 prompt exato enviado ao modelo
  attribution?: string; sourceUrl?: string; licensedFallback?: boolean; // v273
}

export class RealImageError extends Error {
  details: string[];
  constructor(message: string, details: string[]) {
    super(message);
    this.details = details;
  }
}

function formatPtDate(date = new Date()): string {
  return date.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function redactSecrets(text: string, knownSecrets: string[] = []): string {
  let out = String(text || '');
  for (const secret of knownSecrets) {
    const value = (secret || '').trim();
    if (value.length >= 8) out = out.split(value).join('[chave omitida]');
  }
  return out
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[chave omitida]')
    .replace(/sk-(?:or-)?[0-9A-Za-z_-]{10,}/g, '[chave omitida]')
    .replace(/nvapi-[0-9A-Za-z_-]{10,}/g, '[chave omitida]')
    .replace(/gsk_[0-9A-Za-z_-]{10,}/g, '[chave omitida]')
    .replace(/hf_[0-9A-Za-z_-]{10,}/g, '[chave omitida]')
    .replace(/gh[pousr]_[0-9A-Za-z]{10,}/g, '[chave omitida]')
    .replace(/xox[baprs]-[0-9A-Za-z-]{10,}/g, '[chave omitida]')
    .replace(/\bBearer\s+[0-9A-Za-z._~+/-]{8,}=*/gi, 'Bearer [chave omitida]')
    .replace(/\b(api[_-]?key|apikey|access[_-]?token|token|secret|password|authorization)\b(\s*[:=]\s*)[^\s&,;"']+/gi, '$1$2[chave omitida]')
    .replace(/([?&](?:key|api_key|apikey|token|access_token)=)[^&\s"']+/gi, '$1[chave omitida]')
    .replace(/\beyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{5,}\b/g, '[chave omitida]');
}
/** Query de pesquisa minimizada: sem segredos, emails, código, citações
 * longas nem histórico — só os termos necessários (máx. ~160 chars). */
export function minimizeWebSearchQuery(raw: string, contextHint = ''): string {
  const stop = new Set('para com que uma uns umas dos das por pelo pela isto isso esse essa este esta mais detalhes continua explica sobre como qual quais quando onde quem porque the and for with from this that'.split(' '));
  const clean = (t: string) => redactSecrets(t)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, ' ')
    .replace(/\b(?:\+?\d[\s-]?){9,}\b/g, ' ')
    .replace(/^(pesquisa|procura na internet|procura|busca|diz-me sobre|pesquisar e verificar[^:]*:)\s+/i, '')
    .replace(/\s+/g, ' ').trim();
  let query = clean(raw);
  const vague = query.length < 24 || /^(isto|isso|aquilo|mais detalhes|continua|e depois|verifica( isto)?|pesquisa( isto)?)\b/i.test(query);
  if (vague && contextHint) {
    const terms = clean(contextHint).toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}-]{3,}/gu) || [];
    const picked: string[] = [];
    for (const term of terms) {
      if (stop.has(term) || picked.includes(term)) continue;
      picked.push(term);
      if (picked.length >= 8) break;
    }
    query = `${picked.join(' ')} ${query}`.trim();
  }
  return query.slice(0, 160).trim();
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 10000,
  externalSignal?: AbortSignal
): Promise<Response> {
  if (externalSignal?.aborted) {
    throw new DOMException('Pedido cancelado pelo utilizador.', 'AbortError');
  }
  const budget = Math.max(1, timeoutMs);
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, budget);
  const cleanup = () => { clearTimeout(timer); externalSignal?.removeEventListener('abort', onExternalAbort); };
  const timeoutError = () => new Error(`tempo limite excedido (${Math.max(1, Math.round(budget / 1000))}s) sem resposta`);
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    cleanup();
    if (timedOut && !externalSignal?.aborted) throw timeoutError();
    throw err;
  }
  // O prazo cobre também a leitura do corpo (json/text/blob), não só os
  // headers: um corpo que nunca chega não pode pendurar a app.
  const wrapBody = <T,>(read: () => Promise<T>): Promise<T> =>
    read().then(
      (value) => { cleanup(); return value; },
      (err) => { cleanup(); throw timedOut && !externalSignal?.aborted ? timeoutError() : err; }
    );
  return new Proxy(res, {
    get(target, prop) {
      if (prop === 'json') return () => wrapBody(() => target.json());
      if (prop === 'text') return () => wrapBody(() => target.text());
      if (prop === 'blob') return () => wrapBody(() => target.blob());
      if (prop === 'arrayBuffer') return () => wrapBody(() => target.arrayBuffer());
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler imagem gerada.'));
    reader.readAsDataURL(blob);
  });
}

function isTechnicalOrCodeQuery(prompt: string): boolean {
  return /(c[óo]digo|jogo|tiros|shooter|canvas|three\.?js|webgl|python|javascript|typescript|react|html|css|api|github|reposit[óo]rio|biblioteca|tutorial|documenta[çc][ãa]o|algoritmo|f[íi]sica|colis[õo]es|shader|svg|android|apk)/i.test(
    prompt
  );
}

export function shouldRunWebSearch(prompt: string): boolean {
  const text = prompt.trim();
  if (extractUrlsFromText(text).length > 0) return true;
  if (/^(ol[áa]|oi|bom dia|boa tarde|boa noite|obrigado|ok|fixe)[!. ]*$/i.test(text)) return false;
  // v108: pesquisa automática ampla — factos, atualidade, tutoriais,
  // bibliotecas/APIs, comparações e perguntas substantivas.
  return /(pesquisa|procura|busca|internet|na web|online|fontes|refer[êe]ncias|not[íi]cias|atual|hoje|agora|pre[çc]o|quem|o que|quando|onde|como|porqu[êe]|qual|quais|documenta[çc][ãa]o|tutorial|biblioteca|api|vers[ãa]o|lan[çc]amento|melhor|compar|diferen[çc]a|explica|ensina|aprende|estuda|verifica|confirma)/i.test(text) || text.includes('?') || text.length >= 48;
}
export function stripInternetDenial(text: string): string {
  return text
    .replace(/[^.\n]*(n[ãa]o tenho (acesso )?(à |a )?internet|n[ãa]o consigo (aceder|pesquisar|navegar)[^.\n]*internet|sem acesso [àa] internet|n[ãa]o posso pesquisar (na )?(web|internet))[^.\n]*\.?/gi,
      'A ferramenta de pesquisa da Space Memory está ativa; uso as fontes encontradas nesta resposta e, se nenhuma voltar, digo isso sem inventar.')
    .trim();
}

export async function searchWebWithSources(
  query: string,
  settings: AppSettings,
  signal?: AbortSignal
): Promise<{ sources: WebSource[]; previews: WebPreviewItem[]; note?: string }> {
  // Interruptor desligado = desligado a sério: nem pedidos explícitos,
  // links colados nem JSON de ferramenta disparam pesquisa/leitura web.
  if (!settings.webSearchEnabled) {
    return { sources: [], previews: [], note: 'Pesquisa web desligada nas Definições: não pesquisei nem li links desta vez.' };
  }
  const urlsForCache = extractUrlsFromText(query);
  const minimized = urlsForCache.length ? query : minimizeWebSearchQuery(query);
  const cacheKey = `${minimized.trim().toLowerCase()}::${settings.renderApiUrl.trim()}::rawg:${settings.rawgKey?.trim() ? 'on' : 'off'}::serpapi:${settings.serpApiKey?.trim() ? 'on' : 'off'}::v289`; // v289 SerpApi entra na cache sem guardar a chave
  const cached = webSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { sources: cached.sources, previews: cached.previews, note: cached.note };
  }

  const today = formatPtDate();
  const urls = urlsForCache;
  const cleanQuery = minimizeWebSearchQuery(query.replace(/https?:\/\/\S+/g, ''));

  const previews: WebPreviewItem[] = [];
  const tasks: Promise<WebSource[]>[] = [];

  // 1. Ler URLs colados no chat (sites, Google e vídeos do YouTube com transcrição)
  if (urls.length > 0) {
    tasks.push(
      Promise.all(urls.map((u) => readLinkOrVideo(u, settings, signal))).then((items) => {
        const sourcesFromLinks: WebSource[] = [];
        for (const item of items) {
          previews.push(item);
          sourcesFromLinks.push({
            title: item.title,
            url: item.url,
            snippet: item.extractedText.slice(0, 420),
            fullContent: item.extractedText,
            date: today,
            origin:
              item.kind === 'youtube'
                ? 'YouTube'
                : item.kind === 'google'
                  ? 'Google Web'
                  : item.authorOrDomain,
          });
        }
        return sourcesFromLinks;
      })
    );
  }

  if (cleanQuery.length >= 2) {
    // 2. Servidor Render próprio (se configurado e sem cooldown)
    if (settings.renderApiUrl.trim() && !isProviderCoolingDown('render_search')) {
      tasks.push(
        (async () => {
          try {
            const base = settings.renderApiUrl.trim().replace(/\/$/, '');
            const res = await fetchWithTimeout(
              `${base}/search?q=${encodeURIComponent(cleanQuery)}`,
              { headers: renderHeaders(settings) },
              4500,
              signal
            );
            if (!res.ok) {
              markProviderFailed('render_search', 180_000);
              return [];
            }
            const data = (await res.json()) as {
              results?: Array<{ title?: string; url?: string; snippet?: string }>;
            };
            return (data.results ?? []).slice(0, 3).map((item) => ({
              title: item.title || 'Resultado Web',
              url: item.url || base,
              snippet: (item.snippet || '').slice(0, 320),
              date: today,
              origin: 'Render Web',
            }));
          } catch {
            markProviderFailed('render_search', 180_000);
            return [];
          }
        })()
      );
    }

    // 2b. v257 fontes DE JOGO primeiro (FreeToGame sem chave, Openverse CC,
    // RAWG com chave própria): género/tags/screenshots de referência.
    tasks.push(searchGameReferenceSources(cleanQuery, { rawgKey: settings.rawgKey, signal })
      .then((rows) => rows.map((r) => ({ title: r.title, url: r.url, snippet: r.snippet, date: today, origin: r.origin, imageUrl: r.imageUrl, license: r.license, attribution: r.attribution })))
      .catch(() => []));
    // 2c. v289 SerpApi opcional (250 pesquisas/mês no plano grátis atual):
    // fontes web amplas para validar regras/géneros. Só com chave da pessoa;
    // query minimizada, direto do aparelho, sem chave em fontes/logs/backups.
    // 2d. v324 Giant Bomb concepts (mecanicas) so com chave dele +
    // Wikidata CC0 sem chave — alimentam regras/referencias por genero.
    if (settings.giantBombKey?.trim()) {
      tasks.push(searchGiantBombConcepts(cleanQuery, settings.giantBombKey, { signal })
        .then((rows) => rows.map((r) => ({ title: r.title, url: r.url, snippet: r.snippet, date: today, origin: r.origin, license: r.license }))).catch(() => []));
    }
    tasks.push(searchWikidataGames(cleanQuery, { signal })
      .then((rows) => rows.map((r) => ({ title: r.title, url: r.url, snippet: r.snippet, date: today, origin: r.origin, license: r.license }))).catch(() => []));
    if (settings.serpApiKey?.trim()) {
      tasks.push(searchSerpApiSources(cleanQuery, settings.serpApiKey, today, { signal }).catch(() => []));
    }
    // 3. Wikipedia PT + fallback EN (complemento, nunca fonte única de jogo)
    tasks.push(
      (async () => {
        for (const lang of ['pt', 'en']) {
          try {
            const wikiUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
              cleanQuery
            )}&srlimit=2&utf8=1&format=json&origin=*`;
            const res = await fetchWithTimeout(wikiUrl, {}, 4500, signal);
            if (!res.ok) continue;
            const data = (await res.json()) as {
              query?: { search?: Array<{ title: string; snippet: string; pageid: number }> };
            };
            const items = data.query?.search ?? [];
            if (items.length > 0) {
              return items.map((item) => ({
                title: item.title,
                url: `https://${lang}.wikipedia.org/?curid=${item.pageid}`,
                snippet: item.snippet.replace(/<[^>]+>/g, ''),
                date: today,
                origin: `Wikipedia ${lang.toUpperCase()}`,
              }));
            }
          } catch {
            // Próximo idioma
          }
        }
        return [];
      })()
    );

    // 4. GitHub + StackOverflow para referências técnicas, jogos e lógica de código
    if (isTechnicalOrCodeQuery(cleanQuery)) {
      tasks.push(
        (async () => {
          try {
            const headers: Record<string, string> = {
              Accept: 'application/vnd.github+json',
            };
            if (settings.githubToken.trim()) {
              headers.Authorization = `Bearer ${settings.githubToken.trim()}`;
            }
            const res = await fetchWithTimeout(
              `https://api.github.com/search/repositories?q=${encodeURIComponent(
                cleanQuery
              )}&sort=stars&per_page=2`,
              { headers },
              2500,
              signal
            );
            if (!res.ok) return [];
            const data = (await res.json()) as {
              items?: Array<{
                full_name: string;
                html_url: string;
                description?: string;
                language?: string;
              }>;
            };
            return (data.items ?? []).slice(0, 2).map((repo) => ({
              title: `${repo.full_name}${repo.language ? ` (${repo.language})` : ''}`,
              url: repo.html_url,
              snippet: (repo.description || 'Repositório de referência no GitHub').slice(0, 260),
              date: today,
              origin: 'GitHub',
            }));
          } catch {
            return [];
          }
        })()
      );

      tasks.push(
        (async () => {
          try {
            const res = await fetchWithTimeout(
              `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&site=stackoverflow&q=${encodeURIComponent(
                cleanQuery
              )}&pagesize=2`,
              {},
              2500,
              signal
            );
            if (!res.ok) return [];
            const data = (await res.json()) as {
              items?: Array<{ title: string; link: string; score?: number }>;
            };
            return (data.items ?? []).slice(0, 2).map((q) => ({
              title: q.title.replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
              url: q.link,
              snippet: `Discussão técnica verificada (${q.score ?? 0} votos).`,
              date: today,
              origin: 'StackOverflow',
            }));
          } catch {
            return [];
          }
        })()
      );
    }
  }

  const settled = await Promise.allSettled(tasks);
  const combined: WebSource[] = [];
  const seenUrls = new Set<string>();

  for (const res of settled) {
    if (res.status === 'fulfilled') {
      for (const src of res.value) {
        if (!seenUrls.has(src.url)) {
          seenUrls.add(src.url);
          combined.push(src);
        }
      }
    }
  }

  // v259: deduplicar e ordenar por relevancia/imagem/origem; Wikipedia complemento.
  const gameFirst = rankAndDedupeSources(combined, cleanQuery, 6);
  const finalResult =
    combined.length > 0 || previews.length > 0
      ? { sources: gameFirst, previews }
      : {
          sources: [],
          previews: [],
          note: `A pesquisa foi executada em ${today}, mas nenhuma fonte pública voltou desta vez; não invento fontes.`,
        };

  if (finalResult.sources.length || finalResult.previews.length) {
    if (webSearchCache.size >= 24) {
      const oldest = webSearchCache.keys().next().value;
      if (oldest) webSearchCache.delete(oldest);
    }
    webSearchCache.set(cacheKey, { ...finalResult, expiresAt: Date.now() + 5 * 60 * 1000 });
  }
  return finalResult;
}

export const REASONING_PROFILES: Record<ReasoningMode,{label:string;deadlineMs:number;history:number;lessons:number;sourceChars:number;maxTokens:number;temperature:number;instruction:string}> = {
  basic:{label:'Básico',deadlineMs:20000,history:16,lessons:4,sourceChars:2200,maxTokens:900,temperature:0.35,instruction:'MODO BÁSICO: responde direto e curto. Uma ideia principal, sem rodeios. Só pesquisa/verifica se o pedido exigir factos atuais ou fontes.'},
  medium:{label:'Médio',deadlineMs:32000,history:24,lessons:8,sourceChars:3800,maxTokens:1250,temperature:0.5,instruction:'MODO MÉDIO: responde direto e profissional, normalmente 120-280 palavras salvo pedido detalhado/código. Começa pela resposta, sem repetir a pergunta nem dizer «como respondi antes». Usa títulos curtos/listas/tabela só quando clarifica; termina com próximo passo se útil.'},
  super:{label:'Super raciocínio',deadlineMs:45000,history:36,lessons:14,sourceChars:6500,maxTokens:2400,temperature:0.25,instruction:'MODO SUPER RACIOCÍNIO — pensamento crítico avançado: 1) define o problema e o objetivo real; 2) separa factos, pressupostos e incertezas; 3) procura contra-argumentos e alternativas; 4) compara fontes quando existirem e assinala conflitos; 5) avalia riscos, custos, limites e consequências; 6) faz auto-verificação de lógica, números, código e coerência antes de concluir; 7) apresenta conclusão, grau de confiança e próximo passo. Não inventes fontes nem certeza. Não mostres raciocínio interno bruto; mostra a análise útil e verificável.'},
};

// v87: verificador/anti-repetição escala com o modo (não gasta Super no Básico).
export const VERIFIER_BUDGET: Record<ReasoningMode,{maxTokens:number;timeoutMs:number}> = {
  basic:{maxTokens:1200,timeoutMs:9000},
  medium:{maxTokens:2000,timeoutMs:22000},
  super:{maxTokens:3200,timeoutMs:28000},
};

// v102: lições relevantes para o pedido entram antes das apenas recentes.
// Isto faz a lição diária de jogos mobile ser usada em pedidos de jogo/código
// mesmo quando já existem muitas lições mais novas no telemóvel.
export function selectLessonsForPrompt(
  lessons: LearnedLesson[],
  prompt: string,
  limit: number
): LearnedLesson[] {
  const normalize = (text: string) =>
    text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const promptText = normalize(prompt);
  const terms = Array.from(new Set(promptText.match(/[a-z0-9]{4,}/g) || []));
  const mobileGameRequest =
    /(jogo|game|cobra|snake|canvas|html|javascript|telemovel|mobile|android|touch|tatil|controlos|botoes)/.test(
      promptText
    );
  return lessons
    .map((lesson, index) => {
      const lessonText = normalize(`${lesson.summary} ${lesson.context || ''}`);
      let score = terms.reduce((total, term) => total + (lessonText.includes(term) ? 1 : 0), 0);
      if (
        mobileGameRequest &&
        lesson.id === 'seed_daily_2026_12_14_mobile_games'
      ) {
        score += 100;
      }
      if (
        /(remover fundo|tirar fundo|fundo transparente|contorno|franja|mascara|recorte|background)/.test(promptText) &&
        lesson.id === 'seed_daily_2026_12_15_remover_fundo_contorno'
      ) {
        score += 100;
      }
      return { lesson, index, score };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, limit))
    .map(({ lesson }) => lesson);
}

function buildSystemInstruction(
  userName: string,
  rules: UserRule[],
  lessons: LearnedLesson[],
  sources: WebSource[],
  memoryBlock: string,
  reasoningMode: ReasoningMode = 'medium',
  prompt = '',
  skills: SpaceSkill[] = [],
  imageGenerationEnabled = false
): string {
  const activeRules = rules.filter((r) => r.active).map((r) => `- (${r.scope}) ${r.text}`);
  const profile = REASONING_PROFILES[reasoningMode];
  const recentLessons = selectLessonsForPrompt(lessons, prompt, profile.lessons).map(
    (l) => `- [${l.sentiment}] ${l.summary}`
  );
  const sourceBlock =
    sources.length > 0
      ? `\nConteúdo real lido de sites, links ou vídeos (${formatPtDate()}):\n${compactSourceText(sources, profile.sourceChars)}` // v259 orcamento total, nao por fonte
      : '';

  return [
    userName.trim() ? `És a Space Memory, assistente pessoal do ${userName.trim()}.` : 'És a Space Memory, assistente pessoal desta pessoa.',
    buildAppIdentityBlock(imageGenerationEnabled), // v353
    'Responde sempre em português de Portugal (pt-PT), claro, direto e profissional. NÃO repitas nem reformules a pergunta, NÃO comeces com «Claro!»/«Como respondi…» e não faças texto longo sem necessidade. Primeira frase = resposta. Tabelas Markdown só com poucas linhas e células curtas.',
    'FERRAMENTAS: a pesquisa já foi executada pela app antes de te chamar. NUNCA devolvas JSON de ferramenta/função (ex.: {"tool":"search"...}), nunca simules uma chamada; responde diretamente com o que sabes e com as fontes fornecidas.',
    'CONTEXTO/FOLLOW-UP: pedidos como «mais detalhes», «continua» ou uma citação referem-se à mensagem citada/última resposta — desenvolve esse tema com informação NOVA, sem repetir a resposta anterior nem pedir o contexto outra vez.',
    'MEMÓRIA PERSISTENTE: usa histórico, factos, regras, lições e resumos de projetos/conversas antigas mesmo após mudança de assunto; quando o utilizador voltar a um tema de 20+ mensagens/chats atrás, retoma esse contexto sem pedir para repetir. Se houver conflito, a instrução mais recente vence.',
    'Usa a memória persistente abaixo para nunca fazeres perguntas repetidas sobre como o utilizador trabalha ou sobre o projeto atual.',
    'Quando forem fornecidos links, páginas web, vídeos do YouTube ou transcrições de vídeo abaixo, explica claramente o conteúdo completo do início ao fim com base nos factos extraídos.',
    'INTERNET/FONTES: tens uma ferramenta de pesquisa ativa na Space Memory. NUNCA digas que não tens internet, que não consegues pesquisar/navegar ou que o teu conhecimento está cortado. As fontes abaixo foram pesquisadas agora; cita-as. Se nenhuma fonte voltar, diz apenas que a pesquisa desta vez não devolveu fontes e responde com incerteza assinalada.',
    sources.length ? 'QUALIDADE/CITAÇÕES: quando usares factos das fontes abaixo, cita inline [1], [2] com o número exato da fonte. Separa factos verificados de suposições/incertezas e não inventes fontes, datas, preços ou certeza.' : 'QUALIDADE: sem fontes web nesta resposta, não apresentes conhecimento do modelo como facto verificado agora; assinala incerteza quando relevante.',
    profile.instruction,
    'SEMPRE que apresentares código (HTML, CSS, JS, Python, etc.): escreve uma explicação curta antes, coloca o código dentro de um bloco ```linguagem\n...\n``` com quebras de linha normais e termina com os passos objetivos em baixo.',
    memoryBlock ? `\n${memoryBlock}` : '',
    activeRules.length > 0 ? `\nRegras ativas do utilizador:\n${activeRules.join('\n')}` : '',
    recentLessons.length > 0 ? `\nLições aprendidas anteriormente:\n${recentLessons.join('\n')}` : '',
    buildSkillsPromptBlock(prompt, skills),
    sourceBlock,
  ]
    .filter(Boolean)
    .join('\n');
}

function isRemoteHttpsOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.protocol === 'https:' &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname)
  );
}


export type ProviderErrorKind = 'auth' | 'timeout' | 'http' | 'quota' | 'capacity' | 'model';
export function sanitizeProviderError(text: string): string {
  return redactSecrets(text).replace(/\s+/g, ' ').trim().slice(0, 360);
}
export function parseProviderError(status: number, raw: string, retryAfterHeader?: string | null): { kind: ProviderErrorKind; detail: string; retryAfterMs?: number } {
  let detail = '';
  let retryAfterMs: number | undefined;
  const headerSeconds = Number(retryAfterHeader);
  if (Number.isFinite(headerSeconds) && headerSeconds > 0) retryAfterMs = Math.round(headerSeconds * 1000);
  try {
    const data = JSON.parse(raw) as any;
    const err = data?.error ?? data;
    const parts: string[] = [];
    if (err?.status) parts.push(String(err.status));
    if (err?.code && String(err.code) !== String(status)) parts.push(String(err.code));
    if (err?.message) parts.push(String(err.message));
    const details = Array.isArray(err?.details) ? err.details : [];
    for (const d of details) {
      if (d?.quotaMetric) parts.push(`quotaMetric=${d.quotaMetric}`);
      if (d?.quotaId) parts.push(`quotaId=${d.quotaId}`);
      if (d?.retryDelay) {
        parts.push(`retryDelay=${d.retryDelay}`);
        const m = String(d.retryDelay).match(/([\d.]+)s/);
        if (m) retryAfterMs = Math.round(Number(m[1]) * 1000);
      }
      if (Array.isArray(d?.violations)) {
        for (const v of d.violations) {
          if (v?.quotaMetric) parts.push(`quotaMetric=${v.quotaMetric}`);
          if (v?.quotaId) parts.push(`quotaId=${v.quotaId}`);
        }
      }
    }
    detail = sanitizeProviderError(Array.from(new Set(parts)).join(' · '));
  } catch {
    detail = sanitizeProviderError(raw);
  }
  const kind: ProviderErrorKind = status === 401 || status === 402 || status === 403 ? 'auth'
    : status === 429 ? 'quota'
    : status === 503 || status === 500 || status === 502 || status === 504 ? 'capacity'
    : status === 400 || status === 404 ? 'model'
    : 'http';
  return { kind, detail, retryAfterMs };
}
export function describeGoogleAiError(label: string, status: number, detail = ''): string {
  const suffix = detail ? ` Detalhe Google: ${detail}.` : '';
  if (status === 503) return `${label}: HTTP 503 UNAVAILABLE — capacidade temporária da Google/modelo sobrecarregado; não prova chave errada nem quota esgotada. Retry/fallback automático.${suffix}`;
  if (status === 429) return `${label}: HTTP 429 RESOURCE_EXHAUSTED — limite/quota do projeto AI Studio (por projeto, não por chave; outra chave do mesmo projeto não resolve). Confirma Rate Limits do projeto e tenta depois do reset/retryDelay.${suffix}`;
  if (status === 401 || status === 403) return `${label}: HTTP ${status} — chave/projeto sem permissão, API não ativa ou restrição da chave. Confirma que a chave pertence ao projeto AI Studio certo.${suffix}`;
  if (status === 404) return `${label}: HTTP 404 — modelo não disponível para este projeto/região/chave. Fallback para outro modelo.${suffix}`;
  if (status === 400) return `${label}: HTTP 400 — pedido/modelo não aceite neste projeto. Fallback para outro modelo; se repetir em todos, confirma modelo e projeto no AI Studio.${suffix}`;
  if (status >= 500) return `${label}: HTTP ${status} — erro temporário do servidor Google. Retry/fallback automático.${suffix}`;
  if (!status) return `${label}: sem resposta direta (rede/CORS/timeout). Retry/fallback automático.`;
  return `${label}: HTTP ${status}.${suffix}`;
}
const sleepMs = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function extractMessageText(message: any): string {
  if (!message) return '';
  const c = message.content;
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map((part:any)=> typeof part==='string'?part:(part?.text||part?.content||'')).join('');
  if (typeof message.refusal === 'string') return message.refusal;
  return '';
}
function extractToolCallText(message: any): string {
  const calls = message?.tool_calls;
  if (!Array.isArray(calls) || !calls.length) return '';
  const fn = calls[0]?.function || calls[0];
  const name = fn?.name || 'search';
  const args = typeof fn?.arguments === 'string' ? fn.arguments : JSON.stringify(fn?.arguments || {});
  return `{"tool":"${name}","args":${args.startsWith('{')?args:JSON.stringify(args)}}`;
}
async function streamOpenAICompatibleChat(params: {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  providerLabel: string;
  connectTimeoutMs: number;
  deadlineMs?: number;
  signal?: AbortSignal;
  onPartialText?: (partial: string, providerLabel: string) => void;
  usageKind?: UsageKind;
}): Promise<{ ok: boolean; status: number; content?: string; errorKind?: ProviderErrorKind; errorDetail?: string; retryAfterMs?: number }> {
  const { url, headers, body, providerLabel, connectTimeoutMs, deadlineMs, signal, onPartialText, usageKind } = params;
  const usageModel = typeof body.model === 'string' ? body.model : '';
  const record = (ok:boolean, detail='') => { if (usageKind) recordUsage(usageKind, ok, detail, usageModel); };
  if (signal?.aborted) {
    throw new DOMException('Pedido cancelado pelo utilizador.', 'AbortError');
  }

  const ctrl = new AbortController();
  const onExternalAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  let firstByteReceived = false;
  let accumulatedText = '';
  let streamError = '';
  const streamStartedAt = Date.now();
  const totalDeadlineMs = Math.max(1000, deadlineMs ?? Math.max(connectTimeoutMs * 3, 20000));
  const totalLeft = () => totalDeadlineMs - (Date.now() - streamStartedAt);
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  const resetWatchdog = (ms: number) => {
    if (idleTimer) clearTimeout(idleTimer);
    // Prazo total duro: chunks a pingar não esticam o pedido para sempre.
    idleTimer = setTimeout(() => ctrl.abort(), Math.max(1, Math.min(ms, totalLeft())));
  };

  resetWatchdog(connectTimeoutMs);

  // v203 guarda de créditos: reserva antes de sair; bloqueia loops de
  // fallback/retry sem chamar o fornecedor. Rota local/própria = 0.
  const creditKind = JSON.stringify(body).includes('image_url') ? 'vision' as const : 'chat' as const;
  const credit = reserveCredits({
    kind: creditKind,
    provider: providerLabel,
    maxTokens: typeof body.max_tokens === 'number' ? body.max_tokens : undefined,
    label: usageModel,
  });
  if (!credit.ok) {
    if (idleTimer) clearTimeout(idleTimer);
    signal?.removeEventListener('abort', onExternalAbort);
    return { ok: false, status: 429, errorKind: 'quota', errorDetail: credit.message };
  }
  // Crédito só confirma com resposta aproveitável; falha/abort liberta.
  type StreamResult = { ok: boolean; status: number; content?: string; errorKind?: ProviderErrorKind; errorDetail?: string; retryAfterMs?: number };
  const succeed = (result: StreamResult): StreamResult => { commitCredits(credit.id); return result; };
  const fail = (result: StreamResult): StreamResult => { releaseCredits(credit.id); return result; };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...body, stream: true }),
      signal: ctrl.signal,
    });

    if (!res.ok) {
      if (idleTimer) clearTimeout(idleTimer);
      const rawError = await Promise.race([res.text().catch(() => ''), new Promise<string>((resolve) => setTimeout(() => resolve(''), Math.max(1, totalLeft())))]);
      const parsed = parseProviderError(res.status, rawError, res.headers.get('retry-after'));
      record(false, `HTTP ${res.status}${parsed.detail ? ` ${parsed.detail}` : ''}`);
      return fail({ ok: false, status: res.status, errorKind: parsed.kind, errorDetail: parsed.detail, retryAfterMs: parsed.retryAfterMs });
    }

    const ctype = res.headers.get('content-type') || '';
    if (!res.body || !ctype.includes('text/event-stream')) {
      if (idleTimer) clearTimeout(idleTimer);
      const data = (await Promise.race([res.json().catch(() => null), new Promise<null>((resolve) => setTimeout(() => resolve(null), Math.max(1, totalLeft())))])) as any;
      if (data?.error) {
        const parsed = parseProviderError(res.status, JSON.stringify(data));
        record(false, `HTTP ${res.status} ${parsed.detail}`.trim());
        return fail({ ok:false, status:res.status, errorKind:parsed.kind, errorDetail:parsed.detail || 'erro devolvido no corpo da resposta' });
      }
      const message = data?.choices?.[0]?.message;
      const content = extractMessageText(message) || extractToolCallText(message);
      if (content && content.trim()) {
        record(true); return succeed({ ok: true, status: res.status, content: content.trim() });
      }
      record(false, 'resposta vazia HTTP 200'); return fail({ ok: false, status: res.status, errorKind: 'http', errorDetail: 'resposta vazia (HTTP 200 sem texto) — a tentar outro modelo' });
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = accumulatedText;
    let lastEmitAt = 0;

    while (true) {
      resetWatchdog(firstByteReceived ? 7000 : connectTimeoutMs);
      const { value, done } = await reader.read();
      if (done) break;
      firstByteReceived = true;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        let parsed: any;
        try { parsed = JSON.parse(payload) as any; } catch { continue; }
        {
          if (parsed?.error) {
            // Erro SSE explícito nunca é engolido como linha parcial.
            streamError = sanitizeProviderError(typeof parsed.error === 'string' ? parsed.error : JSON.stringify(parsed.error)) || 'erro devolvido no stream';
            try { await reader.cancel(); } catch { /* já fechado */ }
            break;
          }
          const choice = parsed.choices?.[0];
          const chunk = extractMessageText(choice?.delta) || extractMessageText(choice?.message) || extractToolCallText(choice?.delta) || extractToolCallText(choice?.message);
          if (chunk) {
            accumulated += chunk; accumulatedText = accumulated;
            const now = Date.now();
            if (onPartialText && now - lastEmitAt >= 48) {
              lastEmitAt = now;
              onPartialText(accumulated, providerLabel);
            }
          }
        }
      }
      if (streamError) break;
    }

    // Última linha SSE pode vir sem newline final: não a perder.
    const tail = buffer.trim();
    if (!streamError && tail.startsWith('data:') && tail.slice(5).trim() !== '[DONE]') {
      try {
        const parsed = JSON.parse(tail.slice(5).trim()) as any;
        if (parsed?.error) streamError = sanitizeProviderError(typeof parsed.error === 'string' ? parsed.error : JSON.stringify(parsed.error)) || 'erro devolvido no stream';
        const choice = parsed.choices?.[0];
        const chunk = extractMessageText(choice?.delta) || extractMessageText(choice?.message) || extractToolCallText(choice?.delta) || extractToolCallText(choice?.message);
        if (chunk) { accumulated += chunk; accumulatedText = accumulated; }
      } catch { /* linha parcial */ }
    }
    if (idleTimer) clearTimeout(idleTimer);
    if (streamError) {
      record(false, streamError);
      return fail({ ok: false, status: 200, errorKind: 'http', errorDetail: streamError });
    }
    if (accumulated.trim()) {
      onPartialText?.(accumulated.trim(), providerLabel);
      record(true); return succeed({ ok: true, status: res.status, content: accumulated.trim() });
    }
    record(false, 'resposta vazia HTTP 200'); return fail({ ok: false, status: res.status, errorKind: 'http', errorDetail: 'resposta vazia (HTTP 200 sem texto) — a tentar outro modelo' });
  } catch (err) {
    if (idleTimer) clearTimeout(idleTimer);
    if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) {
      releaseCredits(credit.id);
      throw err;
    }
    if (err instanceof Error && err.message.startsWith('provider_error:') && !accumulatedText.trim()) {
      const detail = err.message.slice('provider_error:'.length);
      record(false, detail); return fail({ ok:false, status:200, errorKind:'http', errorDetail:detail || 'erro devolvido no stream' });
    }
    // v100: watchdog/idle depois de texto recebido não deita fora o rascunho
    // nem deixa o chat preso a tentar outra rota do zero.
    if (accumulatedText.trim() && !streamError) { record(true, 'stream parcial aproveitado'); onPartialText?.(accumulatedText.trim(), providerLabel); return succeed({ ok: true, status: 200, content: accumulatedText.trim() }); }
    record(false, streamError || 'sem resposta/timeout/CORS'); return fail({ ok: false, status: streamError ? 200 : 0, errorKind: streamError ? 'http' : 'timeout', errorDetail: streamError || undefined });
  } finally {
    if (idleTimer) clearTimeout(idleTimer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}


// --- v85: Gemma 4 principal -> OpenRouter crítico -> Groq terceira rota ---
export const GEMMA_AI_STUDIO_MODELS = ['gemma-4-31b-it','gemma-4-26b-a4b-it'] as const;
export const GEMMA_OPENROUTER_FREE_MODELS = ['google/gemma-4-31b-it:free','google/gemma-4-26b-a4b-it:free'] as const;
export const GEMMA_FALLBACK_CHAIN = ['gemma-4-31b-it','gemma-4-26b-a4b-it','gemini-3.5-flash-lite','google/gemma-4-31b-it:free','google/gemma-4-26b-a4b-it:free'] as const;
export function gemmaModelOrder(settings: AppSettings): string[] { const selected = GEMMA_AI_STUDIO_MODELS.includes(settings.gemmaModel as typeof GEMMA_AI_STUDIO_MODELS[number]) ? settings.gemmaModel : GEMMA_AI_STUDIO_MODELS[0]; return [selected, ...GEMMA_AI_STUDIO_MODELS.filter((m) => m !== selected)]; }
// v91/v93: NVIDIA Nemotron 3 Ultra. Direto opcional com chave NVIDIA do Joao;
// sem chave direta/falha, OpenRouter :free é o fallback com a chave já guardada.
// 550B MoE / 55B ativos, contexto 1M, text-only, OpenMDW-1.1.
// A API NVIDIA bloqueia chamadas diretas do browser (CORS), por isso a rota
// direta passa pelo nosso Render (/nvidia/chat), que não guarda a chave.
export const NEMOTRON_DIRECT_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b';
export const NEMOTRON_OPENROUTER_FREE_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';
// v99: a mesma chave nvapi- serve todo o catálogo trial NVIDIA. Modelos
// verificados no build.nvidia.com em 2026-12-14 (Free Endpoint/trial):
// texto/código, visão/código e omni. Se um falhar, troca automaticamente.
export const NVIDIA_DIRECT_MODELS = [
  { id:'nvidia/nemotron-3-ultra-550b-a55b', label:'NVIDIA Nemotron 3 Ultra 550B (texto/código)', vision:false },
  { id:'nvidia/nemotron-3.5-super-vl-120b-a12b', label:'NVIDIA Nemotron 3.5 Super VL 120B (visão/código)', vision:true },
  { id:'moonshotai/kimi-k3.1-pro', label:'NVIDIA Kimi K3.1 Pro (código/visão)', vision:true },
  { id:'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', label:'NVIDIA Nemotron 3 Nano Omni 30B (visão/omni)', vision:true },
] as const;
export function nvidiaModelOrder(settings: AppSettings, hasVision=false): typeof NVIDIA_DIRECT_MODELS[number][] {
  const compatible = NVIDIA_DIRECT_MODELS.filter((m)=>!hasVision || m.vision);
  const auto = hasVision
    ? ['nvidia/nemotron-3.5-super-vl-120b-a12b','moonshotai/kimi-k3.1-pro','nvidia/nemotron-3-nano-omni-30b-a3b-reasoning']
    : ['nvidia/nemotron-3-ultra-550b-a55b','moonshotai/kimi-k3.1-pro','nvidia/nemotron-3.5-super-vl-120b-a12b','nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'];
  const selected = settings.nvidiaModel && settings.nvidiaModel!=='auto' ? settings.nvidiaModel : '';
  const ids = Array.from(new Set([selected, ...auto].filter(Boolean)));
  return ids.map((id)=>compatible.find((m)=>m.id===id)).filter(Boolean) as typeof NVIDIA_DIRECT_MODELS[number][];
}
export function openRouterModelLabel(model:string):string{return model===NEMOTRON_OPENROUTER_FREE_MODEL?'OpenRouter Nemotron 3 Ultra 550B (free)':model.includes('gemma-4')?`OpenRouter Gemma 4 ${model.includes('26b')?'26B A4B':'31B'} (free)`:'OpenRouter';}
// v136: Llama 3.3/3.1 saíram do Groq free/developer (404 nas capturas);
// substitutos self-serve atuais são GPT-OSS 120B/20B.
export const GROQ_MODELS = ['openai/gpt-oss-120b','openai/gpt-oss-20b'] as const;
export function groqModelOrder(settings: AppSettings): string[] {
  const selected = settings.groqModel?.trim();
  const legacy = !selected || /^llama-3\.[13]-/.test(selected);
  return Array.from(new Set([...(legacy ? [] : [selected]), ...GROQ_MODELS]));
}
export const AUTO_PROVIDER_ORDER = ['gemini','gemma','openrouter','groq','ovh','sambanova','cohere','zro','nvidia','render','ollama','custom'] as const; // v399 ovh sem chave

// --- v88/v193: Dual AI / Gemini-Gemma 40-50%, outras IAs complementam sem limite artificial ---
export type DualAiTier = 'simple' | 'medium' | 'complex';
export type DualAiProvider = 'gemma' | 'openrouter' | 'groq' | 'gemini' | 'ovh' | 'sambanova' | 'cohere' | 'zro' | 'nvidia' | 'render' | 'ollama' | 'custom' | 'slm'; // v399 chat sem chave OVH anónimo // slm-api-v184
export const DUAL_AI_ECONOMY_ORDER: DualAiProvider[] = ['slm','gemini','groq','openrouter','ovh','sambanova','cohere','zro','nvidia','render','ollama','custom','gemma']; // passos-vivos-chat-v193: Gemini entra cedo; SLM simples se ligado
export const DUAL_AI_DEPRIORITIZED_ORDER: DualAiProvider[] = ['slm','groq','openrouter','ovh','sambanova','cohere','zro','nvidia','render','ollama','custom','gemini','gemma'];
export interface DualAiDecision { tier: DualAiTier; score: number; useGemmaFirst: boolean; order: DualAiProvider[]; reason: string; gemmaShare: number; }
export function classifyDualAiRoute(input: { prompt: string; reasoningMode: ReasoningMode; correctionRequest?: boolean; hasAttachments?: boolean; hasSources?: boolean; saveGemma?: boolean; gemmaShare?: number; totalRequests?: number }): DualAiDecision {
  const prompt = input.prompt || '';
  const share = input.gemmaShare ?? 0;
  const total = input.totalRequests ?? 0;
  let score = input.reasoningMode === 'super' ? 4 : input.reasoningMode === 'medium' ? 1 : 0;
  const code = Boolean(input.correctionRequest) || /c[óo]digo|html|css|javascript|typescript|python|script|jogo|programa|fun[çc][ãa]o|app|site|bug|erro|corrig/i.test(prompt);
  if (code) score += 4;
  if (input.hasAttachments) score += 3;
  if (input.hasSources) score += 2;
  if (prompt.length > 600) score += 2; else if (prompt.length > 240) score += 1;
  if (/analis|compar|estrat[ée]gia|plano|decis|importante|profund|investiga|explica.*detalhe|vantagens|desvantagens|risco/i.test(prompt)) score += 2;
  if (/\d|pre[çc]o|quando|quem|onde|lei|not[íi]cia|hoje|atual|fontes/i.test(prompt)) score += 1;
  const tier: DualAiTier = input.reasoningMode === 'super' || code || input.hasAttachments || score >= 4 ? 'complex' : score >= 2 ? 'medium' : 'simple';
  const save = input.saveGemma !== false;
  if (!save) return { tier, score, useGemmaFirst: true, order: [...AUTO_PROVIDER_ORDER], reason: 'Gemini Flash-Lite principal (funciona melhor), Gemma fallback.', gemmaShare: share };
  if (tier === 'complex') return { tier, score, useGemmaFirst: true, order: [...AUTO_PROVIDER_ORDER], reason: 'Complexo/importante/código/Super: Gemini Flash-Lite principal, Gemma fallback, OpenRouter/NVIDIA verifica (Dual).', gemmaShare: share };
  const overShare = total >= 10 && share > 50;
  if (tier === 'medium' && !overShare) return { tier, score, useGemmaFirst: true, order: [...AUTO_PROVIDER_ORDER], reason: `Médio: Gemini Flash-Lite principal, Gemma fallback (meta 40–50%; uso ${share}% hoje).`, gemmaShare: share };
  if (overShare) return { tier, score, useGemmaFirst: false, order: [...DUAL_AI_DEPRIORITIZED_ORDER], reason: `Gemini/Gemma já em ${share}% hoje (>50%): simples/médio vai primeiro às outras IAs; Google só como reserva final.`, gemmaShare: share };
  return { tier, score, useGemmaFirst: false, order: [...DUAL_AI_ECONOMY_ORDER], reason: 'Simples/Básico: SLM/Gemini/Groq/OpenRouter por função; Gemma fallback.', gemmaShare: share };
}
// v100: colaboração dual só onde compensa. Simples/médio sem código = 1 modelo
// (poupa quota/tempo); complexo/código/correção/Super/anexos = rascunho
// Gemma/Gemini (ou rota que responder) + crítico NVIDIA Nemotron/Groq + fusão.
export function shouldDualCollaborate(input:{prompt:string;reasoningMode:ReasoningMode;correctionRequest?:boolean;hasAttachments?:boolean;hasSources?:boolean}):boolean{
  if(input.reasoningMode==='super'||input.correctionRequest||input.hasAttachments) return true;
  const d=classifyDualAiRoute({...input,saveGemma:true});
  return d.tier==='complex';
}
export const DUAL_COLLABORATION_LABEL='Dual: rascunho + crítico/fusão';
export function gemmaRoute(settings: AppSettings, modelOverride?: string): {url:string;key:string;model:string;label:string;headers?:Record<string,string>}|null {
  if (!settings.geminiKey?.trim()) return null;
  const model = modelOverride && GEMMA_AI_STUDIO_MODELS.includes(modelOverride as typeof GEMMA_AI_STUDIO_MODELS[number]) ? modelOverride : gemmaModelOrder(settings)[0];
  return {url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',key:settings.geminiKey.trim(),model,label:`Gemma 4 ${model.includes('26b')?'26B A4B':'31B'} (AI Studio)`};
}
// --- v77: reservas grátis além de Groq/OpenRouter (Gemini/SambaNova/Cohere) ---
export type ReserveKind = 'gemini' | 'ovh' | 'sambanova' | 'cohere' | 'zro' | 'nvidia' | 'custom' | 'slm'; // slm-api-v184
// v399 chat normal sem chave: OVH AI Endpoints anónimo (sem conta/chave,
// 2 pedidos/min/IP/modelo, CORS aberto, modelos abertos). Rotação de
// modelos quando um bate 429. Limite honesto: não é ilimitado.
export const OVH_ANON_CHAT_MODELS = ['laguna-xs-2.1','nemotron3-nano-30b','Mistral-Small-3.2-24B-Instruct-2506','Meta-Llama-3_3-70B-Instruct','gpt-oss-20b','gemma-4-26b-a4b','gpt-oss-120b','qwen3.6-35b-a3b'] as const; // v402 chat-fluido-sem-429-v402: 8 modelos abertos, rotação aleatória
export const ovhAnonChatVersion = 'chat-sem-chave-ovh-v400';
export const ovhAnonChatVersionV399 = 'chat-sem-chave-ovh-v399';
export function validateOvhAnonChatV399(): boolean { return OVH_ANON_CHAT_MODELS.length>=3 && ovhAnonChatVersionV399.includes('v399'); }
export const chatFluidoV402Version='chat-fluido-sem-429-v402';
export function ovhAnonChatOrderV402(): string[] { const a=[...OVH_ANON_CHAT_MODELS]; const start=Math.floor(Math.random()*a.length); return [...a.slice(start),...a.slice(0,start)]; }
export function friendlyChatFailureV402(): string { return 'Os modelos gratuitos estão ocupados neste minuto. Não perdi a tua mensagem — espera uns segundos e toca em enviar outra vez. Se tiveres uma chave grátis tua nas Definições, o chat fica mais fluido.'; }
export function validateChatFluidoV402(): boolean { return OVH_ANON_CHAT_MODELS.length===8 && ovhAnonChatOrderV402().length===8 && !/HTTP|429/.test(friendlyChatFailureV402()) && chatFluidoV402Version.includes('v402'); }
export function reserveRouteHeaders(rr:{key:string;headers?:Record<string,string>}): Record<string,string> {
  // v400 OVH anónimo: Authorization Bearer anonymous dá 403; sem header é anónimo (429 se limite).
  return { 'Content-Type':'application/json', ...(rr.key ? { Authorization:`Bearer ${rr.key}` } : {}), ...(rr.headers||{}) };
}
export function validateOvhAnonChatV400(settings: AppSettings): boolean { const rr=reserveRoute(settings,'ovh'); return !!rr && rr.key==='' && !('Authorization' in reserveRouteHeaders(rr)) && ovhAnonChatVersion.includes('v400') && validateOvhAnonChatV399(); }
export function reserveRoute(settings: AppSettings, kind: ReserveKind, modelOverride?: string): {url:string;key:string;model:string;label:string;headers?:Record<string,string>}|null {
  if (kind==='ovh') { const model = OVH_ANON_CHAT_MODELS.includes(modelOverride as typeof OVH_ANON_CHAT_MODELS[number]) ? modelOverride! : OVH_ANON_CHAT_MODELS[0]; return {url:'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',key:'',model,label:`OVH ${model} grátis sem chave (2/min)`}; }
  if (kind==='gemini' && settings.geminiKey?.trim()) return {url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',key:settings.geminiKey.trim(),model:'gemini-3.5-flash-lite',label:'Gemini Flash-Lite'};
  if (kind==='sambanova' && settings.sambaNovaKey?.trim()) return {url:'https://api.sambanova.ai/v1/chat/completions',key:settings.sambaNovaKey.trim(),model:'gpt-oss-120b',label:'SambaNova GPT-OSS 120B'};
  if (kind==='cohere' && settings.cohereKey?.trim()) return {url:'https://api.cohere.ai/compatibility/v1/chat/completions',key:settings.cohereKey.trim(),model:'command-a-plus-05-2026',label:'Cohere Command A+'};
  // v92 Zro/MoonMath: free diário oficial só DeepSeek V4.1 Flash, CORS * verificado; free pode reter pedidos/logs.
  if (kind==='zro' && settings.zroKey?.trim()) return {url:'https://zro.moonmath.ai/v1/chat/completions',key:settings.zroKey.trim(),model:'deepseek-v4.1-flash',label:'Zro DeepSeek V4.1 Flash (free diário)'};
  // v93 NVIDIA direto opcional: chave nvapi- só no telemóvel; pedido passa pelo
  // nosso Render porque integrate.api.nvidia.com não envia CORS para browser.
  if (kind==='nvidia' && settings.nvidiaKey?.trim() && settings.renderApiUrl?.trim()) { const m=NVIDIA_DIRECT_MODELS.find((x)=>x.id===modelOverride) || nvidiaModelOrder(settings)[0]; return {url:`${settings.renderApiUrl.trim().replace(/\/$/,'')}/nvidia/chat`,key:settings.nvidiaKey.trim(),model:m.id,label:`${m.label} direto (trial)`,headers:renderHeaders(settings)}; }
  // v109 endpoint próprio OpenAI-compatível (ex.: FreeLLMAPI/LM Studio
  // self-hosted no PC/servidor do Joao). Só entra se ele preencher o URL;
  // nunca um proxy de terceiros por defeito. Chave só neste telemóvel.
  // v184 SLM local/API (ex.: SLM4ALL-v1 servido pelo Joao, OpenAI-compatível):
  // só entra ligado + com URL; chave só neste telemóvel, fora dos backups.
  // Nenhum modelo é descarregado para o aparelho.
  if (kind==='slm' && settings.slmEnabled && settings.slmEndpointUrl?.trim()) {
    const raw = settings.slmEndpointUrl.trim().replace(/\/$/,'');
    const url = /\/chat\/completions$/.test(raw) ? raw : /\/v1$/.test(raw) ? `${raw}/chat/completions` : `${raw}/v1/chat/completions`;
    return {url,key:settings.slmApiKey?.trim()||'space-memory-slm',model:settings.slmModel?.trim()||'SLM4ALL-v1',label:'SLM local/API (triagem simples)'};
  }
  if (kind==='custom' && settings.customEndpointUrl?.trim()) {
    const raw = settings.customEndpointUrl.trim().replace(/\/$/,'');
    const url = /\/chat\/completions$/.test(raw) ? raw : /\/v1$/.test(raw) ? `${raw}/chat/completions` : `${raw}/v1/chat/completions`;
    return {url,key:settings.customEndpointKey?.trim()||'space-memory-local',model:settings.customEndpointModel?.trim()||'auto',label:'Endpoint próprio (FreeLLMAPI/local)'};
  }
  return null;
}
export const RESERVE_KINDS: ReserveKind[] = ['gemini','ovh','sambanova','cohere','zro','nvidia','custom','slm'];

// --- v74: verificação silenciosa (sandbox + segundo modelo crítico) ---
async function callVerifierModel(settings: AppSettings, primaryLabel: string, system: string, user: string, timeoutMs: number, signal?: AbortSignal, temperature = 0.1, maxTokens = 2000): Promise<{text:string;label:string}|null> {
  // v100: orçamento TOTAL do crítico. Antes tentava 4 modelos NVIDIA +
  // OpenRouter + Groq + reservas em série (minutos de "a pensar").
  // Agora: NVIDIA Nemotron (1 modelo) -> OpenRouter Nemotron -> Groq,
  // cada tentativa limitada pelo tempo que resta; sem reservas extra.
  const deadline = Date.now() + Math.max(4000, timeoutMs);
  const left = () => deadline - Date.now();
  const attemptTimeout = () => Math.max(2500, Math.min(9000, left()));
  const primaryIsNemotron = /nemotron/i.test(primaryLabel);
  const primaryIsGroq = /groq/i.test(primaryLabel);

  const tryRoute = async (url:string,key:string,model:string,label:string,usageKind?:UsageKind,extraHeaders:Record<string,string>={}) => {
    if (left() < 2000) return null;
    const res = await streamOpenAICompatibleChat({
      url, headers:{'Content-Type':'application/json',...(key?{Authorization:`Bearer ${key}`}:{}),...extraHeaders},
      body:{model,temperature,max_tokens:maxTokens,messages:[{role:'system',content:system},{role:'user',content:user}]},
      providerLabel:label, connectTimeoutMs:attemptTimeout(), deadlineMs:Math.max(1000,left()), signal, usageKind,
    });
    return res.ok && res.content ? { text:res.content, label } : null;
  };

  // v110: crítico rápido primeiro — OpenRouter Nemotron :free, depois
  // Groq 8B instant, NVIDIA direto e reservas. Antes NVIDIA direto comia
  // o orçamento todo e o Dual ficava "indisponível" (rascunho Cohere).
  const orHeaders = {'HTTP-Referer':window.location.origin,'X-Title':'Space Memory'};
  if (!primaryIsNemotron && settings.openRouterKey.trim() && left() >= 2000) {
    const got = await tryRoute('https://openrouter.ai/api/v1/chat/completions',settings.openRouterKey.trim(),NEMOTRON_OPENROUTER_FREE_MODEL,'OpenRouter Nemotron 3 Ultra crítico (free)','openrouter',orHeaders);
    if (got) return got;
  }
  if (!primaryIsGroq && settings.groqKey.trim() && left() >= 2000) {
    const got = await tryRoute('https://api.groq.com/openai/v1/chat/completions',settings.groqKey.trim(),'openai/gpt-oss-20b','Groq GPT-OSS 20B crítico','groq');
    if (got) return got;
  }
  if (!primaryIsNemotron && left() >= 2000) {
    const nm = nvidiaModelOrder(settings)[0];
    const nv = nm ? reserveRoute(settings,'nvidia',nm.id) : null;
    if (nv) {
      const got = await tryRoute(nv.url,nv.key,nv.model,`${nv.label} crítico`,undefined,nv.headers||{});
      if (got) return got;
    }
  }
  if (settings.openRouterKey.trim() && left() >= 2000) {
    const got = await tryRoute('https://openrouter.ai/api/v1/chat/completions',settings.openRouterKey.trim(),'openrouter/free','OpenRouter crítico (modelo livre)','openrouter',orHeaders);
    if (got) return got;
  }
  // Reservas como crítico (se o rascunho não veio delas)
  for (const kind of ['ovh','gemini','sambanova','zro','custom'] as ReserveKind[]) {
    if (left() < 2000) break;
    const rr = reserveRoute(settings, kind);
    if (!rr || primaryLabel.toLowerCase().includes(kind)) continue;
    const got = await tryRoute(rr.url, rr.key, rr.model, `${rr.label} crítico`, kind === 'gemini' ? 'gemini' : undefined, rr.headers||{});
    if (got) return got;
  }
  return null;
}

// v296 chamada estruturada curta para validação de jogo (JSON), fora do
// chat completo: principal Gemini Flash-Lite (multimodal, mesma chave das
// Definições), crítico existente (Groq/Nemotron) ou juiz raro Gemini Flash
// não-Lite com a mesma chave. Sem chave/rota: null — quem chama faz
// fallback local honesto, nunca finge que o modelo correu.
export async function callStructuredModel(settings: AppSettings, input: {
  system: string; user: string; imageDataUrl?: string;
  timeoutMs?: number; prefer: 'gemini' | 'critic' | 'judge';
}): Promise<{ text: string; label: string } | null> {
  const timeoutMs = Math.max(4000, Math.min(20000, input.timeoutMs || 12000));
  if (input.prefer === 'critic') {
    return callVerifierModel(settings, 'Gemini Flash-Lite', input.system, input.user, timeoutMs, undefined, 0.1, 700);
  }
  const key = settings.geminiKey?.trim();
  if (!key) {
    // Sem chave Google: crítico existente ainda pode validar texto (sem visão).
    if (input.imageDataUrl) return null;
    return callVerifierModel(settings, '', input.system, input.user, timeoutMs, undefined, 0.1, 700);
  }
  const model = input.prefer === 'judge' ? 'gemini-3.5-flash' : 'gemini-3.5-flash-lite';
  const label = input.prefer === 'judge' ? 'Gemini Flash (juiz)' : 'Gemini Flash-Lite';
  const userContent = input.imageDataUrl
    ? [{ type: 'text', text: input.user }, { type: 'image_url', image_url: { url: input.imageDataUrl } }]
    : input.user;
  try {
    const res = await streamOpenAICompatibleChat({
      url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: { model, temperature: 0.1, max_tokens: 700, messages: [{ role: 'system', content: input.system }, { role: 'user', content: userContent }] },
      providerLabel: label, connectTimeoutMs: timeoutMs, deadlineMs: timeoutMs + 4000, usageKind: 'gemini',
    });
    if (res.ok && res.content) return { text: res.content, label };
  } catch { /* fallback abaixo */ }
  if (input.prefer === 'judge') return null; // juiz falhou: fica o veredito anterior, dito honestamente
  if (input.imageDataUrl) return null; // visão só em rota multimodal; não fingir
  return callVerifierModel(settings, label, input.system, input.user, timeoutMs, undefined, 0.1, 700);
}

export async function sendChatMessage(params: {
  prompt: string;
  quotedContext?: { role: 'user' | 'assistant'; content: string };
  history: ChatMessage[];
  attachments: ChatAttachment[];
  rules: UserRule[];
  lessons: LearnedLesson[];
  skills?: SpaceSkill[];
  settings: AppSettings;
  memoryProfile?: MemoryProfile;
  activeProject?: Project;
  allProjects?: Project[];
  signal?: AbortSignal;
  onStatus?: (status: string) => void;
  onPartialText?: (partial: string, providerLabel: string) => void;
  // v155 Aprender: só rotas COM visão, sistema mínimo e JSON cru sem
  // crítico Dual/notas a partir o parse. Nunca rota só-texto a fingir ver.
  visionJsonOnly?: boolean;
  // v159 SVG IA: só rotas COM visão, resposta crua (SVG), OpenRouter/NVIDIA primeiro.
  visionRawOnly?: boolean;
}): Promise<ChatResponseResult> {
  const {
    prompt: rawPrompt,
    quotedContext,
    history,
    attachments,
    rules,
    lessons,
    skills = [],
    settings,
    memoryProfile,
    activeProject,
    allProjects = [],
    signal,
    onStatus,
    onPartialText,
    visionJsonOnly = false,
    visionRawOnly = false,
  } = params;

  // v136: prompt real separado do wrapper de citação; classificação,
  // pesquisa e qualidade usam só o texto do utilizador.
  const prompt = cleanQuotedPrompt(rawPrompt);
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const reasoningMode = settings.reasoningMode || 'medium';
  // v155: JSON de visão detalhado precisa de mais tokens/tempo que o Médio
  // (1250 truncava descrição+prompt+caixas e o Aprender falhava no parse).
  const profile = visionRawOnly
    ? { ...REASONING_PROFILES.medium, deadlineMs: 120000, maxTokens: 7000, temperature: 0.25 }
    : visionJsonOnly
      ? { ...REASONING_PROFILES.medium, deadlineMs: 90000, maxTokens: 2400, temperature: 0.2 }
      : REASONING_PROFILES[reasoningMode];
  if (isOffline) throw new Error('Sem ligação à internet. Não vou inventar uma resposta local: volta a ligar e toca em enviar outra vez.');
  const sendStartedAt = Date.now();
  const visionUrlsAll: string[] = [];
  for (const a of attachments) {
    if (a.kind === 'image') {
      if (!a.dataUrl || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(a.dataUrl)) {
        throw new Error(`A imagem anexada “${a.name}” já não tem píxeis guardados, por isso nenhuma rota a pode ver. Anexa-a outra vez — não vou fingir que a vi.`);
      }
      visionUrlsAll.push(a.dataUrl);
    }
    if (a.kind === 'video' && a.videoFrames?.length) {
      a.videoFrames.slice(0, 4).forEach((f) => { if (/^data:image\//i.test(f.dataUrl)) visionUrlsAll.push(f.dataUrl); });
    }
  }
  let hasVisionAttachments = visionUrlsAll.length > 0; // v247 pode ganhar fotogramas YouTube apos leitura
  const knownSecrets = [settings.groqKey, settings.openRouterKey, settings.geminiKey, settings.sambaNovaKey, settings.cohereKey, settings.zroKey, settings.nvidiaKey, settings.metaImageKey, settings.customEndpointKey, settings.slmApiKey, settings.githubToken, settings.kaggleKey, settings.hfToken].filter(Boolean);

  const cleanedHistory = history
    .filter((m) => !isChatErrorContent(m.content, m.providerLabel))
    .map((m) => ({ role: m.role, content: cleanHistoryContent(m.content).slice(0, 6000) }))
    .filter((m) => m.content.trim().length > 0)
    .filter((m, i, arr) => i === 0 || !(m.role === arr[i-1].role && m.content === arr[i-1].content));
  let sources: WebSource[] = [];
  let previews: WebPreviewItem[] = [];
  let searchNote: string | undefined;
  const hasExplicitUrls = extractUrlsFromText(prompt).length > 0;

  const explicitResearch = /(pesquisa|procura|busca|internet|fontes|refer[êe]ncias|verifica|confirma)/i.test(prompt);
  if (!settings.webSearchEnabled) {
    if (hasExplicitUrls || explicitResearch) searchNote = 'Pesquisa web desligada nas Definições: não pesquisei nem li links desta vez.';
  } else if (hasExplicitUrls || explicitResearch || shouldRunWebSearch(prompt) || (reasoningMode === 'super' && prompt.trim().length >= 24)) {
    onStatus?.(
      hasExplicitUrls
        ? 'A ler o conteúdo completo do link / vídeo…'
        : reasoningMode === 'super' ? 'Super raciocínio: a pesquisar e comparar fontes…' : 'A pesquisar referências na internet…'
    );
    const followUpContext = quotedContext?.content || [...cleanedHistory].reverse().find((m)=>m.role==='assistant')?.content || '';
    const searchQuery = hasExplicitUrls ? prompt : minimizeWebSearchQuery(prompt, followUpContext);
    const searchCtrl = new AbortController();
    const onSearchAbort = () => searchCtrl.abort();
    signal?.addEventListener('abort', onSearchAbort, { once: true });
    const searchTimer = setTimeout(() => searchCtrl.abort(), Math.min(9000, Math.max(2500, profile.deadlineMs / 3)));
    try {
      const searchResult = await searchWebWithSources(searchQuery, settings, searchCtrl.signal);
      sources = searchResult.sources;
      previews = searchResult.previews;
      searchNote = searchResult.note;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
      searchNote = 'A pesquisa não terminou dentro do tempo; respondo sem fontes novas e assinalo a incerteza.';
    } finally {
      clearTimeout(searchTimer);
      signal?.removeEventListener('abort', onSearchAbort);
    }
  }

  for (const p of previews) if (p.kind === 'youtube' && p.frameUrls?.length) visionUrlsAll.push(...p.frameUrls.slice(0, 3)); // v247 fotogramas publicos leves
  hasVisionAttachments = visionUrlsAll.length > 0;

  const memoryBlock = [
    memoryProfile && activeProject
      ? buildMemoryPromptBlock(memoryProfile, activeProject, allProjects)
      : '',
    // v238: recordacao por significado (projeto ativo + global, sem segredos)
    buildSemanticPromptBlock(prompt, activeProject?.id),
  ].filter(Boolean).join('\n\n');

  let systemPrompt = buildSystemInstruction(
    settings.userName,
    rules,
    lessons,
    sources,
    memoryBlock,
    reasoningMode,
    prompt,
    skills,
    settings.imageGenerationEnabled === true
  );
  if (!settings.webSearchEnabled && !visionJsonOnly && !visionRawOnly) {
    systemPrompt += '\nPESQUISA DESLIGADA: o utilizador desligou a pesquisa web. Não afirmes que pesquisaste nem que leste links; responde só com o contexto da conversa e assinala limites.';
  }
  if (visionJsonOnly) {
    systemPrompt = 'És o módulo de visão da Space Memory. Vês a imagem anexada e respondes APENAS com JSON válido em português de Portugal, sem markdown, sem notas e sem texto fora do JSON. Não inventes objetos que não estejam visíveis.';
  }
  if (visionRawOnly) {
    systemPrompt = 'És o módulo SVG IA da Space Memory. Vês a imagem anexada e respondes APENAS com um SVG vetorial válido e completo, sem markdown, sem explicação, sem <image>, sem script e sem links externos.';
  }

  const previousCodeMessage = [...cleanedHistory].reverse().find((m)=>m.role==='assistant' && extractCodeBlocks(m.content).length>0);
  const quotedCode = extractCodeBlocks(prompt).length>0 ? prompt : '';
  const previousAnswer = previousCodeMessage?.content || quotedCode;
  const correctionRequest = isCodeCorrectionRequest(prompt, Boolean(previousAnswer));
  const touchRequired = correctionRequest && needsTouchControls(prompt, previousAnswer);
  const compacted = compactHistory(cleanedHistory, profile.history, reasoningMode==='super'?2600:reasoningMode==='medium'?1800:1200); // v259 menos tokens
  const olderSummary = compacted.olderCount ? `\n\n[RESUMO PERSISTENTE DE ${compacted.olderCount} MENSAGENS ANTIGAS — usa se o tema voltar]\n${compacted.summary}` : '';
  const formattedHistory = compacted.recent;
  const lastAssistantAnswer = [...cleanedHistory].reverse().find((m)=>m.role==='assistant')?.content || '';

  if (olderSummary) systemPrompt += `\n${olderSummary}`;
  const attachmentContext = attachments
    .map((a) => {
      if (a.kind === 'file' && a.textContent) {
        return `\n[Ficheiro anexado: ${a.name}]\n${a.textContent.slice(0, 4000)}`;
      }
      if (a.kind === 'video') {
        const dur = a.durationSec ? `${Math.round(a.durationSec)}s` : 'desconhecida';
        const frames = a.videoFrames?.map((f) => f.timeLabel).join(', ') || 'sem quadros';
        const trans = a.transcriptText
          ? `\nTranscrição completa da fala do vídeo:\n${a.transcriptText.slice(0, 4500)}`
          : '\n(Sem transcrição de áudio extraída)';
        return `\n[Vídeo anexado: ${a.name} · Duração: ${dur} · Cenas: ${frames}]${trans}`;
      }
      return '';
    })
    .filter(Boolean)
    .join('\n');

  const correctionContract = correctionRequest ? `\n\n[CORREÇÃO OBRIGATÓRIA — NÃO REPETIR A RESPOSTA ANTERIOR]\nProblema reportado pelo utilizador: ${prompt.slice(0,1200)}\nCódigo/resposta anterior completa:\n${previousAnswer.slice(0,12000)}\nDevolve código COMPLETO e materialmente diferente que corrige exatamente esse problema. Não devolvas o mesmo código, não digas apenas para usar teclado e não ignores o erro reportado.${touchRequired ? ' Como é para telemóvel, inclui obrigatoriamente botões táteis no ecrã e/ou swipe, além das setas do teclado; os botões têm de controlar o jogo.' : ''}` : '';
  const noveltyContract = previousAnswer && /c[óo]digo|html|jogo|site|app|design|snake|cobra/i.test(prompt) ? `\n\n[ANTI-TEMPLATE] Não repitas nome, título, textos, paleta, tipografia nem layout da versão anterior. Varia estilo/design conforme este pedido e contexto; mantém só a funcionalidade pedida.` : '';
  const quotedBlock = quotedContext?.content
    ? `[Mensagem citada (${quotedContext.role === 'user' ? 'do utilizador' : 'da Space Memory'}) — é a isto que o pedido se refere:\n«${cleanHistoryContent(quotedContext.content).slice(0, 3000)}»]\n\n`
    : '';
  const videoRefContext = [...previews.filter((p) => p.kind === 'youtube').map((p) => videoReferenceContext({ title: p.title, transcript: p.transcript, frameCount: p.frameUrls?.length || 0 })), ...attachments.filter((a) => a.kind === 'video').map((a) => videoReferenceContext({ title: a.name, transcript: a.transcriptText, frameCount: a.videoFrames?.length || 0, local: true }))].join('\n\n');
  const shotContext = isScreenshotErrorRequest(prompt, attachments.some((a) => a.kind === 'image' && !!a.dataUrl)) ? screenshotErrorContext(prompt) : '';
  const htmlMiniGameContract = /\b(snake|cobra|joguinho|mini[- ]?jogo|jogo simples|html|css|javascript)\b/i.test(prompt) && /\b(jogo|snake|cobra|html|css|javascript)\b/i.test(prompt) ? '\n\n[MINI-JOGO HTML v402] Se pedirem um jogo simples (ex.: cobra/snake), programa-o AQUI no chat: um único bloco ```html completo e jogável no telemóvel (canvas, botões táteis grandes + setas/swipe, pontuação, reiniciar), sem bibliotecas externas. Não digas que jogos saíram da app — o que saiu foi o estúdio 3D antigo; código HTML simples é conversa/código normal e a pré-visualização abre no cartão.' : '';
  const finalUserText = `${quotedBlock}${prompt}${htmlMiniGameContract}${correctionContract}${noveltyContract}${attachmentContext}${videoRefContext ? `\n\n${videoRefContext}` : ''}${shotContext ? `\n\n${shotContext}` : ''}`.trim(); // v247
  const failureReasons: string[] = [];
  const startedAt = sendStartedAt;
  const TOTAL_DEADLINE_MS = profile.deadlineMs + ((/c[óo]digo|html|javascript|jogo|programa/i.test(prompt) || reasoningMode==='super') ? 30000 : 0);
  const remainingTotalMs = () => TOTAL_DEADLINE_MS - (Date.now() - startedAt);
  const remainingBudget = (capMs: number) =>
    Math.max(0, Math.min(visionJsonOnly || visionRawOnly ? Math.max(capMs, 20000) : capMs, remainingTotalMs()));
  const isOutOfBudget = () => remainingTotalMs() <= 750;
  const verifierTimeout = () => Math.max(0, Math.min(VERIFIER_BUDGET[reasoningMode].timeoutMs, remainingTotalMs() - 500));
  const likelyCode = correctionRequest || /c[óo]digo|html|css|javascript|script|jogo|programa|fun[çc][ãa]o|python|app|site/i.test(prompt);
  const bufferedPartial = (likelyCode || reasoningMode === 'super' || !onPartialText) ? undefined
    : (partial: string, providerLabel: string) => { if (!isToolCallOnly(partial)) onPartialText(stripToolCallLeaks(partial), providerLabel); };

  const finalizeAnswer = async (rawContent: string, label: string): Promise<ChatResponseResult> => {
    // v155 Aprender: JSON cru da visão. Sem crítico Dual (só-texto, não viu a
    // imagem), sem notas/anti-repetição a colar texto ao JSON.
    if (visionJsonOnly || visionRawOnly) {
      const content = rawContent.replace(/```(?:json|svg|xml)?/gi, '').trim();
      return { content, providerLabel: label, sources: [], previews: [], quality: buildAnswerQuality({ prompt, content, sources: [], providerLabel: label, reasoningMode }) };
    }
    let content = redactSecrets(stripInternetDenial(rawContent), knownSecrets)
      .replace(/\n---\n[\s\S]*?(🤝|🧪|Dual:|sandbox[^\n]*(sem erros|ainda com erro))[\s\S]*$/i, '')
      .replace(/^\s*(claro[!.,]?\s*)?(como (já )?respondi[^.\n]*\.\s*)/i,'').trim();
    const notes: string[] = [];
    const collaborators: string[] = [];
    let sandboxState: 'ok' | 'error' | 'static' | null = null;
    // v136: JSON de ferramenta nunca chega ao utilizador. Se foi só isso,
    // executa a pesquisa pedida e pede a resposta real a outro modelo.
    if (isToolCallOnly(content)) {
      const query = minimizeWebSearchQuery(extractToolSearchQuery(content) || prompt, lastAssistantAnswer);
      onStatus?.('A pesquisar e a responder com fontes…');
      try {
        const found = settings.webSearchEnabled && !isOutOfBudget()
          ? await searchWebWithSources(query, settings, signal)
          : { sources: [], previews: [], note: settings.webSearchEnabled ? 'Sem tempo para pesquisar dentro do prazo.' : 'Pesquisa web desligada nas Definições.' };
        if (found.sources.length) { sources = found.sources; previews = found.previews; searchNote = undefined; }
        else if (!sources.length) searchNote = found.note;
      } catch { /* mantém fontes existentes */ }
      const answered = await callVerifierModel(settings, label,
        'Responde diretamente em português de Portugal ao pedido, usando o histórico e as fontes indicadas. NUNCA devolvas JSON de ferramenta/função. Primeira frase = resposta, sem repetir a resposta anterior.',
        `Pedido: ${prompt}\n\nContexto citado: ${quotedContext?.content?.slice(0,2000) || 'nenhum'}\n\nÚltima resposta (não repetir): ${lastAssistantAnswer.slice(0,3000)}\n\nFontes: ${sources.map((x,i)=>`[${i+1}] ${x.title} — ${x.url}: ${x.snippet}`).join('\n') || 'nenhuma fonte devolvida; assinala incerteza sem inventar.'}`,
        verifierTimeout(), signal, 0.35, VERIFIER_BUDGET[reasoningMode].maxTokens);
      if (answered && !isToolCallOnly(answered.text)) { content = stripToolCallLeaks(answered.text); collaborators.push(answered.label); }
      else content = 'A pesquisa foi executada, mas nenhum modelo devolveu uma resposta legível agora. Toca em enviar outra vez — o contexto desta conversa está guardado.';
    } else {
      content = stripToolCallLeaks(content);
    }
    // v353 identidade: negação de edição/desvio externo ou capacidades
    // incompletas nunca chegam ao utilizador — modelo real reescreve com
    // o bloco de capacidades; sem reescrita, mantém-se o rascunho (nunca
    // resposta enlatada local a fingir modelo).
    const identityIssues = capabilityAnswerIssues(prompt, content);
    if (identityIssues.length && !isOutOfBudget()) {
      onStatus?.('A corrigir a resposta com as capacidades reais da app…');
      const rewritten = await callVerifierModel(settings, label,
        `Reescreve a resposta em português de Portugal corrigindo estes problemas: ${identityIssues.join('; ')}.\n${buildAppIdentityBlock(settings.imageGenerationEnabled === true)}\nPrimeira frase = resposta. NUNCA devolvas JSON de ferramenta.`,
        `Pedido: ${prompt}\n\nRascunho a corrigir:\n${content.slice(0, 6000)}`,
        verifierTimeout(), signal, 0.35, VERIFIER_BUDGET[reasoningMode].maxTokens);
      if (rewritten && !isToolCallOnly(rewritten.text) && capabilityAnswerIssues(prompt, rewritten.text).length < identityIssues.length) {
        content = stripToolCallLeaks(rewritten.text); collaborators.push(rewritten.label);
      }
    }
    // v136 anti-repetição em follow-ups («mais detalhes» ≠ mesma resposta)
    if (!hasVisionAttachments && lastAssistantAnswer && (isFollowUpPrompt(prompt) || quotedContext) && answerSimilarity(lastAssistantAnswer, content) > 0.72) {
      onStatus?.('Resposta repetida detetada: a desenvolver com detalhes novos…');
      const developed = await callVerifierModel(settings, label,
        'Desenvolve o tema em português de Portugal com detalhes NOVOS e concretos que não estavam na resposta anterior. Não repitas frases nem a estrutura anterior. NUNCA devolvas JSON de ferramenta.',
        `Pedido: ${prompt}\n\nMensagem citada: ${quotedContext?.content?.slice(0,2000) || 'nenhuma'}\n\nResposta anterior (não repetir):\n${lastAssistantAnswer.slice(0,5000)}\n\nRascunho repetido rejeitado:\n${content.slice(0,4000)}`,
        verifierTimeout(), signal, 0.5, VERIFIER_BUDGET[reasoningMode].maxTokens);
      if (developed && !isToolCallOnly(developed.text) && answerSimilarity(lastAssistantAnswer, developed.text) <= 0.72) {
        content = stripToolCallLeaks(developed.text); collaborators.push(developed.label);
      }
    }
    const dualCollab = !hasVisionAttachments && shouldDualCollaborate({prompt,reasoningMode,correctionRequest,hasAttachments:attachments.length>0,hasSources:sources.length>0});
    const verifyOpts = { requireTouchControls: touchRequired };
    try {
      // 0) Anti-repetição: correção igual à anterior nunca passa como sucesso.
      if (correctionRequest && isRepeatedAnswer(previousAnswer, content, touchRequired)) {
        onStatus?.('Resposta repetida detetada: a gerar correção diferente…');
        const fixed = await callVerifierModel(settings, label,
          'És um engenheiro de correção. A resposta anterior falhou para o utilizador e foi repetida. Devolve uma resposta COMPLETA, com código materialmente diferente e funcional, corrigindo o problema reportado. Nunca devolvas o mesmo código. Português de Portugal.',
          `Problema reportado: ${prompt}\n\nCódigo anterior que falhou:\n${previousAnswer.slice(0,10000)}\n\nResposta repetida rejeitada:\n${content.slice(0,6000)}${touchRequired ? '\n\nObrigatório: botões táteis no ecrã e/ou swipe para telemóvel, além do teclado.' : ''}`,
          verifierTimeout(), signal, 0.45, VERIFIER_BUDGET[reasoningMode].maxTokens);
        if (fixed && !isRepeatedAnswer(previousAnswer, fixed.text, touchRequired)) { content = fixed.text; collaborators.push(fixed.label); }
        else if (touchRequired) content = injectMobileTouchControls(content);
      }
      const styleIssues = previousAnswer ? noveltyIssues(previousAnswer, content) : [];
      if (styleIssues.length >= 2) {
        onStatus?.('Estilo repetido detetado: a variar design e textos…');
        const varied = await callVerifierModel(settings, label,
          'És um designer/programador. Reescreve a resposta completa com nome, textos, paleta, tipografia e layout claramente diferentes da versão anterior, mantendo a funcionalidade e corrigindo o pedido. Nunca repitas o template anterior. Português de Portugal.',
          `Pedido: ${prompt}\nProblemas de novidade: ${styleIssues.join('; ')}\n\nVersão anterior:\n${previousAnswer.slice(0,7000)}\n\nResposta repetida a variar:\n${content.slice(0,8000)}`,
          verifierTimeout(), signal, 0.65, VERIFIER_BUDGET[reasoningMode].maxTokens);
        if (varied && noveltyIssues(previousAnswer, varied.text).length < styleIssues.length && !isRepeatedAnswer(previousAnswer, varied.text, touchRequired)) { content = varied.text; collaborators.push(varied.label); }
        else content = restyleAnswer(content, prompt);
        if (touchRequired) content = injectMobileTouchControls(content);
      }
      // 1) Sandbox silencioso com interação teclado/toque + reparação (máx. 2 voltas)
      let checks = await verifyAnswerCode(content, verifyOpts);
      let errors = codeErrors(checks);
      for (let attempt = 0; errors.length > 0 && attempt < 2; attempt++) {
        onStatus?.('A testar o código em sandbox e a corrigir…');
        const fixed = await callVerifierModel(settings, label,
          'És um verificador de código. Recebes uma resposta com código que falhou num teste real em sandbox. Devolve a resposta COMPLETA corrigida e diferente da anterior, no mesmo formato (explicação curta, bloco ```linguagem, passos), sem comentar o erro. Português de Portugal.',
          `Pedido/problema do utilizador: ${prompt}\n\nErros detetados no teste:\n${errors.map((e)=>`- ${e.language}: ${e.detail}`).join('\n')}\n\nCódigo anterior que falhou:\n${previousAnswer.slice(0,8000)}\n\nResposta a corrigir:\n${content.slice(0,9000)}${touchRequired ? '\n\nObrigatório: controlos táteis no ecrã e/ou swipe funcionais no telemóvel.' : ''}`,
          verifierTimeout(), signal, attempt ? 0.5 : 0.25, VERIFIER_BUDGET[reasoningMode].maxTokens);
        if (!fixed || isRepeatedAnswer(content, fixed.text, touchRequired)) {
          if (touchRequired) {
            const patched = injectMobileTouchControls(content);
            if (patched !== content) { content = patched; checks = await verifyAnswerCode(content, verifyOpts); errors = codeErrors(checks); }
          }
          break;
        }
        content = fixed.text; collaborators.push(fixed.label);
        checks = await verifyAnswerCode(content, verifyOpts);
        errors = codeErrors(checks);
      }
      if (touchRequired && errors.length > 0 && !hasTouchControls(extractCodeBlocks(content).map((b)=>b.code).join('\n'))) {
        const patched = injectMobileTouchControls(content);
        if (patched !== content) { content = patched; checks = await verifyAnswerCode(content, verifyOpts); errors = codeErrors(checks); }
      }
      if (checks.length > 0) {
        sandboxState = errors.length ? 'error' : checks.some((c)=>c.status==='static-ok') ? 'static' : 'ok';
        if (errors.length === 0) notes.push(touchRequired ? '🧪 Código testado em sandbox com setas, botões e toque: sem erros e diferente da versão anterior.' : checks.some((c)=>c.status==='static-ok') ? '🧪 Código verificado (estrutura; linguagem não executável no browser).' : '🧪 Código testado em sandbox: executou sem erros.');
        else notes.push(`⚠️ Código testado em sandbox e ainda com erro: ${errors[0].detail} — usa o botão Testar no cartão.`);
      }
      // 2) Colaboração dual v100: só complexo/código/correção/Super/anexos.
      // Rascunho (Gemma/Gemini ou rota que respondeu) + crítico NVIDIA
      // Nemotron/Groq funde a versão final. Simples/médio sem código fica
      // num só modelo para poupar quota e tempo.
      if (dualCollab && collaborators.length === 0) {
        onStatus?.(`Dual: ${label} fez o rascunho · crítico OpenRouter/Groq/NVIDIA a verificar e fundir…`);
        const critic = await callVerifierModel(settings, label,
          'És o segundo modelo de uma colaboração dual (crítico/fusão). Recebes o rascunho de outro modelo. Verifica factos, lógica, números, código, controlos e novidade face a versões anteriores. Devolve a versão FINAL FUNDIDA: mantém o que está bom no rascunho, corrige o que estiver mal, completa lacunas óbvias, sem repetir template anterior e sem inventar fontes. Se houver código, devolve código completo num bloco ```linguagem. Responde APENAS JSON válido: {"ok":true|false,"issues":["..."],"corrected":"resposta final fundida completa"}. Português de Portugal.',
          `Pedido/problema: ${prompt}\n\nCódigo anterior que falhou:\n${previousAnswer.slice(0,5000)}\n\nFontes: ${sources.map((x)=>x.title+' '+x.url).join(' | ') || 'nenhuma'}\n\nRascunho de ${label} a verificar/fundir:\n${content.slice(0,9000)}${touchRequired ? '\n\nObrigatório: controlos táteis no ecrã e/ou swipe funcionais no telemóvel.' : ''}`,
          verifierTimeout(), signal, 0.2, VERIFIER_BUDGET[reasoningMode].maxTokens);
        if (critic) {
          collaborators.push(critic.label);
          try {
            const jsonText = critic.text.slice(critic.text.indexOf('{'), critic.text.lastIndexOf('}') + 1);
            const verdict = JSON.parse(jsonText) as { ok?: boolean; issues?: string[]; corrected?: string };
            const merged = verdict.corrected?.trim() || '';
            if (merged.length > 40 && !isRepeatedAnswer(previousAnswer, merged, touchRequired)) {
              const mergedChecks = await verifyAnswerCode(merged, verifyOpts);
              const recheck = codeErrors(mergedChecks);
              if (recheck.length === 0 && (checks.length === 0 || extractCodeBlocks(merged).length > 0)) {
                content = merged; checks = mergedChecks; errors = recheck; sandboxState = checks.length ? (checks.some((c)=>c.status==='static-ok') ? 'static' : 'ok') : sandboxState;
                notes.push(`🤝 Dual: rascunho ${label} + crítico/fusão ${critic.label}${verdict.issues?.length ? ` (corrigiu: ${verdict.issues.slice(0,2).join('; ')})` : ' (sem erros detetados)'}.`);
                if (checks.length > 0 && !notes.some((n)=>n.includes('sandbox'))) notes.push('🧪 Versão fundida testada em sandbox: sem erros.');
              } else {
                notes.push(`🤝 Dual: rascunho ${label} mantido; fusão de ${critic.label} rejeitada no sandbox${verdict.issues?.length ? ` (${verdict.issues.slice(0,2).join('; ')})` : ''}.`);
              }
            } else if (verdict.issues?.length) {
              notes.push(`🤝 Dual: rascunho ${label} + crítico ${critic.label} alerta: ${verdict.issues.slice(0,2).join('; ')}`);
            } else {
              notes.push(`🤝 Dual: rascunho ${label} verificado por ${critic.label}: sem erros detetados.`);
            }
          } catch {
            notes.push(`🤝 Dual: rascunho ${label} revisto por ${critic.label} (veredito ilegível, rascunho mantido).`);
          }
        } else {
          notes.push(`🤝 Dual indisponível agora: só rascunho ${label} (crítico OpenRouter/Groq/NVIDIA/reservas sem resposta dentro do tempo; tenta outra vez ou Super).`);
        }
      } else if (dualCollab && collaborators.length > 0) {
        notes.push(`🤝 Dual: rascunho ${label} + reparação/fusão ${Array.from(new Set(collaborators)).join(' + ')} (sandbox).`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
    }
    content = redactSecrets(content, knownSecrets);
    if (notes.length) content = `${content}\n\n---\n${notes.join('\n')}`;
    const providerLabel = collaborators.length ? `Dual: ${label} + ${Array.from(new Set(collaborators)).join(' + ')}` : label;
    return { content, providerLabel, sources, previews, searchNote, quality: buildAnswerQuality({ prompt, content, sources, searchNote, providerLabel, reasoningMode, verification: { sandbox: sandboxState, dual: collaborators.length > 0, sourcesConsultedAt: sources.find((x) => x.date)?.date } }) };
  };

  type ProviderSlot = DualAiProvider;
  const balance = gemmaShareToday();
  const dualDecision = classifyDualAiRoute({ prompt, reasoningMode, correctionRequest, hasAttachments: attachments.length > 0, hasSources: sources.length > 0, saveGemma: settings.saveGemmaDualAi !== false, gemmaShare: balance.share, totalRequests: balance.total });
  if (settings.providerPreference === 'auto' || settings.providerPreference === 'local') onStatus?.(`Dual AI: ${dualDecision.reason}`);
  const autoOrder: ProviderSlot[] = dualDecision.order;
  const order: ProviderSlot[] = visionRawOnly
    ? (['openrouter', 'nvidia', 'gemini', 'gemma', 'ollama'] as ProviderSlot[])
    : visionJsonOnly
      ? (['gemini', 'gemma', 'openrouter', 'nvidia', 'ollama'] as ProviderSlot[])
      : settings.providerPreference === 'auto' || settings.providerPreference === 'local'
      ? autoOrder
        : [settings.providerPreference, ...autoOrder.filter((x) => x !== settings.providerPreference)];

  let googleGeminiAttempted = false;
  for (const candidate of order) {
    if (signal?.aborted) {
      throw new DOMException('Pedido cancelado pelo utilizador.', 'AbortError');
    }
    if (isOutOfBudget()) {
      failureReasons.push(`Limite do modo ${profile.label}`);
      break;
    }

    if (candidate === 'gemma' && !isProviderCoolingDown('gemma')) {
      const firstRoute = gemmaRoute(settings);
      if (firstRoute) {
        const visionUrls = [...visionUrlsAll]; // v247
        const userPayload = visionUrls.length > 0 ? [{type:'text',text:finalUserText || 'Analisa estas imagens/fotogramas em português de Portugal.'}, ...visionUrls.map((url)=>({type:'image_url',image_url:{url}}))] : finalUserText;
        let lastKind: ProviderErrorKind | undefined; let lastStatus = 0; let lastDetail = '';
        // v97: 503 é capacidade temporária Google, não chave/quota. Tenta modelo
        // escolhido -> outro Gemma (31B->26B) -> Gemini Flash-Lite mesma chave;
        // depois a ordem normal continua OpenRouter/Groq/reservas.
        for (const model of gemmaModelOrder(settings)) {
          const rr = gemmaRoute(settings, model)!;
          onStatus?.(model === gemmaModelOrder(settings)[0] ? `A ligar a ${rr.label} (principal)…` : `${describeGoogleAiError('Gemma anterior', lastStatus, lastDetail)} A tentar ${rr.label}…`);
          const res = await streamOpenAICompatibleChat({
            url: rr.url, headers:reserveRouteHeaders(rr),
            body:{model:rr.model,temperature:profile.temperature,max_tokens:profile.maxTokens,messages:[{role:'system',content:systemPrompt},...formattedHistory,{role:'user',content:userPayload}]},
            providerLabel:rr.label, connectTimeoutMs:remainingBudget(reasoningMode==='super'?20000:reasoningMode==='medium'?10000:5000), deadlineMs:Math.max(1000,remainingTotalMs()), signal, onPartialText:bufferedPartial, usageKind:'gemma',
          });
          if (res.ok && res.content) { markProviderHealthy('gemma'); return finalizeAnswer(res.content, rr.label); }
          lastKind = res.errorKind; lastStatus = res.status; lastDetail = res.errorDetail || '';
          failureReasons.push(describeGoogleAiError(rr.label, res.status, res.errorDetail));
          if (res.errorKind === 'auth') break;
          if (isOutOfBudget()) break;
        }
        if (lastKind !== 'auth' && !googleGeminiAttempted && !isOutOfBudget()) {
          const gr = reserveRoute(settings, 'gemini');
          if (gr) {
            googleGeminiAttempted = true;
            onStatus?.('Gemma indisponível agora: a tentar Gemini Flash-Lite com a mesma chave Google…');
            const res = await streamOpenAICompatibleChat({
              url: gr.url, headers:{'Content-Type':'application/json',Authorization:`Bearer ${gr.key}`},
              body:{model:gr.model,temperature:profile.temperature,max_tokens:profile.maxTokens,messages:[{role:'system',content:systemPrompt},...formattedHistory,{role:'user',content:userPayload}]},
              providerLabel:gr.label, connectTimeoutMs:remainingBudget(reasoningMode==='super'?16000:reasoningMode==='medium'?8000:4000), deadlineMs:Math.max(1000,remainingTotalMs()), signal, onPartialText:bufferedPartial, usageKind:'gemini',
            });
            if (res.ok && res.content) { markProviderHealthy('gemma'); markProviderHealthy('gemini'); return finalizeAnswer(res.content, gr.label); }
            failureReasons.push(describeGoogleAiError(gr.label, res.status, res.errorDetail));
          }
        }
        markProviderFailed('gemma', lastKind==='auth' ? 180_000 : lastKind==='capacity' ? 30_000 : 60_000);
      } else {
        failureReasons.push('Gemma 4 AI Studio sem chave Google guardada');
      }
    }

    if (candidate === 'groq' && !hasVisionAttachments && settings.groqKey.trim() && !isProviderCoolingDown('groq')) {
      onStatus?.('A ligar a Groq (streaming)…');
      const modelsToTry = groqModelOrder(settings);

      for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
        const model = modelsToTry[mIdx];
        if (mIdx > 0 && isOutOfBudget()) break;
        const label = `Groq (${model.includes('120b') ? 'GPT-OSS 120B' : model.includes('20b') ? 'GPT-OSS 20B' : model})`;
        const res = await streamOpenAICompatibleChat({
          url: 'https://api.groq.com/openai/v1/chat/completions',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${settings.groqKey.trim()}`,
          },
          body: {
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              ...formattedHistory,
              { role: 'user', content: finalUserText },
            ],
            temperature: profile.temperature,
            max_tokens: profile.maxTokens,
          },
          providerLabel: label,
          usageKind: 'groq',
          connectTimeoutMs: remainingBudget(mIdx === 0 ? (reasoningMode==='super'?16000:reasoningMode==='medium'?8000:4500) : (reasoningMode==='super'?12000:5000)), deadlineMs:Math.max(1000,remainingTotalMs()),
          signal,
          onPartialText: bufferedPartial,
        });

        if (res.ok && res.content) {
          markProviderHealthy('groq');
          return finalizeAnswer(res.content, label);
        }
        failureReasons.push(res.status ? `Groq HTTP ${res.status}${res.errorDetail ? ` — ${res.errorDetail}` : ''}` : 'Groq timeout');
        if (res.errorKind === 'auth') {
          markProviderFailed('groq', 180_000);
          break;
        }
        if (res.errorKind === 'timeout' && mIdx === modelsToTry.length - 1) markProviderFailed('groq', 30_000);
      }
    }

    if (candidate === 'openrouter' && settings.openRouterKey.trim() && !isProviderCoolingDown('openrouter')) {
      onStatus?.('A ligar a OpenRouter (streaming)…');
      const primaryOr = settings.openRouterModel || GEMMA_OPENROUTER_FREE_MODELS[0];
      const economyOpenRouter = !dualDecision.useGemmaFirst && settings.saveGemmaDualAi !== false;
      const legacyOr = /muse-ember/i.test(primaryOr);
      const orModels = visionRawOnly
        ? Array.from(new Set([...(legacyOr || primaryOr === NEMOTRON_OPENROUTER_FREE_MODEL ? [] : [primaryOr]), ...GEMMA_OPENROUTER_FREE_MODELS, 'openrouter/free']))
        : economyOpenRouter
          ? Array.from(new Set([NEMOTRON_OPENROUTER_FREE_MODEL, 'openrouter/free', ...(legacyOr ? [] : [primaryOr])]))
          : Array.from(new Set([...(legacyOr ? [] : [primaryOr]), ...GEMMA_OPENROUTER_FREE_MODELS, NEMOTRON_OPENROUTER_FREE_MODEL, 'openrouter/free']));

      for (let mIdx = 0; mIdx < orModels.length; mIdx++) {
        const model = orModels[mIdx];
        if (mIdx > 0 && isOutOfBudget()) break;

        const visionUrls = [...visionUrlsAll]; // v247
        // Com imagem só modelos de visão conhecidos; openrouter/free e
        // modelos arbitrários podem ser só-texto — nunca fingir que viu.
        if (visionUrls.length > 0 && !(GEMMA_OPENROUTER_FREE_MODELS as readonly string[]).includes(model) && !/vision|\bvl\b|gemma|llava|qwen.*vl/i.test(model)) continue;
        const userPayload =
          visionUrls.length > 0
            ? [
                {
                  type: 'text',
                  text: finalUserText || 'Analisa estas imagens/fotogramas do vídeo em português de Portugal.',
                },
                ...visionUrls.map((url) => ({
                  type: 'image_url',
                  image_url: { url },
                })),
              ]
            : finalUserText;

        const res = await streamOpenAICompatibleChat({
          url: 'https://openrouter.ai/api/v1/chat/completions',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${settings.openRouterKey.trim()}`,
            'HTTP-Referer': window.location.origin,
            'X-Title': 'Space Memory',
          },
          body: {
            model,
            max_tokens: profile.maxTokens,
            temperature: profile.temperature,
            messages: [
              { role: 'system', content: systemPrompt },
              ...formattedHistory,
              { role: 'user', content: userPayload },
            ],
          },
          providerLabel: openRouterModelLabel(model),
          usageKind: 'openrouter',
          connectTimeoutMs: remainingBudget(mIdx === 0 ? (reasoningMode==='super'?16000:reasoningMode==='medium'?8000:4500) : (reasoningMode==='super'?12000:5000)), deadlineMs:Math.max(1000,remainingTotalMs()),
          signal,
          onPartialText: bufferedPartial,
        });

        if (res.ok && res.content) {
          markProviderHealthy('openrouter');
          return finalizeAnswer(res.content, openRouterModelLabel(model));
        }
        failureReasons.push(res.status ? `OpenRouter HTTP ${res.status}${res.errorDetail ? ` — ${res.errorDetail}` : ''}` : 'OpenRouter lento/sem resposta');
        if (res.errorKind === 'auth') {
          markProviderFailed('openrouter', 180_000);
          break;
        }
        if (res.errorKind === 'timeout' && mIdx === orModels.length - 1) markProviderFailed('openrouter', 30_000);
      }
    }

    if ((candidate === 'gemini' || candidate === 'ovh' || candidate === 'sambanova' || candidate === 'cohere' || candidate === 'zro' || candidate === 'nvidia' || candidate === 'custom' || candidate === 'slm') && !(candidate === 'gemini' && googleGeminiAttempted) && !isProviderCoolingDown(candidate) && !(hasVisionAttachments && candidate !== 'gemini' && candidate !== 'nvidia')) {
      // v99 NVIDIA: mesma chave, vários modelos trial. Com imagem só modelos
      // de visão; se um falhar/quota, troca para o próximo automaticamente.
      const visionUrls = (candidate==='nvidia' || candidate==='gemini') ? [...visionUrlsAll] : []; // v247+v155 visao incl. fotogramas
      const routes = candidate==='nvidia'
        ? nvidiaModelOrder(settings, visionUrls.length>0).map((m)=>reserveRoute(settings,'nvidia',m.id)).filter(Boolean) as NonNullable<ReturnType<typeof reserveRoute>>[]
        : candidate==='ovh'
          ? ovhAnonChatOrderV402().map((m)=>reserveRoute(settings,'ovh',m)).filter(Boolean) as NonNullable<ReturnType<typeof reserveRoute>>[] // v399 rotação 429 sem chave
          : [reserveRoute(settings,candidate)].filter(Boolean) as NonNullable<ReturnType<typeof reserveRoute>>[];
      for (const rr of routes) {
        onStatus?.(candidate==='ovh' ? 'A responder…' : `A tentar reserva grátis ${rr.label}…`);
        const userPayload = visionUrls.length>0 ? [{type:'text',text:finalUserText||'Analisa estas imagens em português de Portugal.'},...visionUrls.map((url)=>({type:'image_url',image_url:{url}}))] : finalUserText;
        const res = await streamOpenAICompatibleChat({
          url: rr.url,
          headers: reserveRouteHeaders(rr),
          body: { model: rr.model, temperature: profile.temperature, max_tokens: profile.maxTokens,
            messages: [{ role: 'system', content: systemPrompt }, ...formattedHistory, { role: 'user', content: userPayload }] },
          providerLabel: rr.label,
          connectTimeoutMs: remainingBudget(reasoningMode==='super'?16000:reasoningMode==='medium'?8000:4500), deadlineMs:Math.max(1000,remainingTotalMs()),
          signal, onPartialText: bufferedPartial, usageKind: candidate === 'gemini' ? 'gemini' : undefined,
        });
        if (res.ok && res.content) { markProviderHealthy(candidate); return finalizeAnswer(res.content, rr.label); }
        if (candidate === 'gemini') googleGeminiAttempted = true;
        failureReasons.push(candidate === 'gemini' ? describeGoogleAiError(rr.label, res.status, res.errorDetail) : res.status ? `${rr.label} HTTP ${res.status}${res.errorDetail ? ` — ${res.errorDetail}` : ''}` : `${rr.label} sem resposta/CORS`);
        if ((res.errorKind==='auth' && candidate !== 'ovh') || isOutOfBudget()) break; // v400 OVH 403/429 roda modelos
      }
      if (routes.length) markProviderFailed(candidate, 30_000);
    }

    if (candidate === 'render' && !hasVisionAttachments && settings.renderApiUrl.trim() && !isProviderCoolingDown('render')) {
      onStatus?.('A contactar servidor Render…');
      const renderCredit = reserveCredits({ kind: 'chat', provider: 'API Render', maxTokens: profile.maxTokens });
      if (!renderCredit.ok) { failureReasons.push(renderCredit.message); break; }
      try {
        const base = settings.renderApiUrl.trim().replace(/\/$/, '');
        const res = await fetchWithTimeout(
          `${base}/chat`,
          {
            method: 'POST',
            headers: renderHeaders(settings, { 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              message: finalUserText,
              system: systemPrompt,
              history: formattedHistory,
              reasoningMode,
              maxTokens: profile.maxTokens,
              temperature: profile.temperature,
            }),
          },
          remainingBudget(reasoningMode==='super'?20000:reasoningMode==='medium'?8000:2400),
          signal
        );
        if (res.ok) {
          const data = (await res.json()) as { reply?: string; response?: string; content?: string };
          const text = data.reply || data.response || data.content;
          if (text) {
            commitCredits(renderCredit.id);
            markProviderHealthy('render');
            return finalizeAnswer(text, 'API Render');
          }
        }
        releaseCredits(renderCredit.id);
        failureReasons.push(`Render HTTP ${res.status}`);
        markProviderFailed('render', 180_000);
      } catch (err) {
        releaseCredits(renderCredit.id);
        if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
        failureReasons.push('Render a dormir/indisponível');
        markProviderFailed('render', 180_000);
      }
    }

    if (candidate === 'ollama' && settings.ollamaUrl.trim() && !isProviderCoolingDown('ollama') && !(hasVisionAttachments && !/vision|llava|moondream|bakllava|minicpm-v|qwen.*vl/i.test(settings.ollamaModel || ''))) {
      const base = settings.ollamaUrl.trim().replace(/\/$/, '');
      const isLocalTarget = /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(base);
      if (isRemoteHttpsOrigin() && isLocalTarget && settings.providerPreference === 'auto') {
        continue;
      }
      onStatus?.('A tentar Ollama local…');
      try {
        const imageBase64s = attachments
          .filter((a) => a.kind === 'image' && a.dataUrl)
          .map((a) => a.dataUrl!.split(',')[1])
          .filter(Boolean);

        const res = await fetchWithTimeout(
          `${base}/api/chat`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: settings.ollamaModel || 'llama3.2',
              stream: false,
              options: { temperature: profile.temperature, num_predict: profile.maxTokens },
              messages: [
                { role: 'system', content: systemPrompt },
                ...formattedHistory,
                {
                  role: 'user',
                  content: finalUserText,
                  ...(imageBase64s.length > 0 ? { images: imageBase64s } : {}),
                },
              ],
            }),
          },
          remainingBudget(reasoningMode==='super'?20000:8000),
          signal
        );
        if (res.ok) {
          const data = (await res.json()) as { message?: { content?: string } };
          if (data.message?.content) {
            markProviderHealthy('ollama');
            return finalizeAnswer(data.message.content, 'Ollama PC');
          }
        }
        markProviderFailed('ollama', 120_000);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
        markProviderFailed('ollama', 120_000);
      }
    }

  }
  if (hasVisionAttachments) failureReasons.unshift('nenhuma rota de visão respondeu (a imagem não foi enviada a modelos só-texto)');
  throw new Error(friendlyChatFailureV402()); // v402 nunca HTTP/429 visível ao Joao
}
/**
 * Transcrição de voz de alta precisão em português usando Groq Whisper gratuito (whisper-large-v3-turbo).
 */
export async function transcribeAudioWithGroq(audioBlob: Blob, groqKey: string): Promise<string> {
  const ext = audioBlob.type.includes('mp4') ? 'm4a' : 'webm';
  const form = new FormData();
  form.append('file', audioBlob, `voz.${ext}`);
  form.append('model', 'whisper-large-v3-turbo');
  form.append('language', 'pt');
  form.append(
    'prompt',
    'Transcrição literal e exata em português de Portugal, sem corrigir nem alterar palavras ditas: Space Memory.'
  );
  form.append('temperature', '0');
  form.append('response_format', 'json');

  const voiceCredit = reserveCredits({ kind: 'voice', provider: 'Groq Whisper', label: 'transcrição voz' });
  if (!voiceCredit.ok) throw new Error(voiceCredit.message);
  let res: Response;
  try {
    res = await fetchWithTimeout(
    'https://api.groq.com/openai/v1/audio/transcriptions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey.trim()}`,
      },
      body: form,
    },
    18000
    );
  } catch (err) {
    releaseCredits(voiceCredit.id);
    throw err;
  }
  recordUsage('groq', res.ok, res.ok ? '' : `HTTP ${res.status}`, 'whisper-large-v3-turbo');
  if (!res.ok) {
    releaseCredits(voiceCredit.id);
    throw new Error(`Groq Whisper HTTP ${res.status}`);
  }
  const data = (await res.json().catch(() => null)) as { text?: string } | null;
  const text = (data?.text || '').trim();
  if (!text) { releaseCredits(voiceCredit.id); throw new Error('Groq Whisper devolveu transcrição vazia.'); }
  commitCredits(voiceCredit.id);
  return text;
}

function verifyImageElementLoads(
  url: string,
  timeoutMs = 16000,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Geração cancelada.', 'AbortError'));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('timeout ao carregar imagem'));
    }, timeoutMs);
    const onAbort = () => {
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      reject(new DOMException('Geração cancelada.', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    img.onload = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (img.naturalWidth > 0) resolve();
      else reject(new Error('imagem vazia'));
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      reject(new Error('erro ao carregar imagem'));
    };
    img.src = url;
  });
}

async function generateRealImageFreeOnly(
  rawPrompt: string,
  settings: AppSettings,
  onProgress?: (status: string) => void,
  signal?: AbortSignal,
  skipEnhance = false // v393: prompt já validado não é re-melhorado (sujeito não muda)
): Promise<RealImageResult> {
  const errors: string[] = [];
  // v326: API de texto melhora o prompt (curto, opcional); sem modelo ou
  // falha, o prompt original segue intacto — nunca bloqueia a geração.
  let prompt = rawPrompt;
  try {
    if (skipEnhance) throw new Error('skip');
    const { IMAGE_ENHANCE_SYSTEM } = await import('./imageAssist');
    const enhanced = await Promise.race([
      callStructuredModel(settings, { system: IMAGE_ENHANCE_SYSTEM, user: rawPrompt.slice(0, 500), timeoutMs: 8000, prefer: 'gemini' }),
      new Promise<null>((r) => setTimeout(() => r(null), 8500)),
    ]);
    const text = enhanced?.text?.trim();
    if (text && text.length > 10 && text.length < 600) { prompt = text; onProgress?.('Prompt melhorado pela IA de texto antes de gerar a imagem real.'); }
  } catch { /* prompt original */ }
  let imageCreditId: string | undefined;
  let imageCreditSettled = false;
  if (settings.imagePriority.length) {
    const imageCredit = reserveCredits({ kind: 'image-free', provider: 'Imagem real grátis', label: prompt.slice(0, 60) });
    if (!imageCredit.ok) throw new RealImageError(imageCredit.message, ['Guarda de créditos local — ajusta em Definições → Uso hoje ou espera.']);
    imageCreditId = imageCredit.id;
  }
  const imageDone = <T,>(value: T): T => { if (!imageCreditSettled) { imageCreditSettled = true; commitCredits(imageCreditId); } return value; };
  signal?.addEventListener('abort', () => { if (!imageCreditSettled) { imageCreditSettled = true; releaseCredits(imageCreditId); } }, { once: true });
  const encodedPrompt = encodeURIComponent(prompt.slice(0, 420));
  const seed = Math.floor(Math.random() * 999999);

  // v272 fila de imagem: sem espera duplicada Kavel+Render (mesmo servidor),
  // progresso com tempo decorrido e prazos por motor — nunca silêncio longo.
  let engines = settings.imagePriority.filter((e, i, all) => !(e === 'render' && all.includes('kavel')) && all.indexOf(e) === i);
  if (skipEnhance) { // v393 rota direta: OVH primeiro, AI Horde reserva sempre presente
    engines = ['ovh', 'zimage', ...engines.filter((e) => e !== 'ovh' && e !== 'zimage' && e !== 'aihorde'), 'aihorde']; // v403 OVH -> Z-Image qualidade -> reservas
  }
  const queueStarted = Date.now();
  const queueNote = (label: string) => onProgress?.(`${label} · há ${Math.round((Date.now() - queueStarted) / 1000)}s na fila grátis (podes cancelar; se falhar digo o erro, sem desenho programado)`);
  for (const engine of engines) {
    if (signal?.aborted) {
      throw new DOMException('Geração cancelada.', 'AbortError');
    }

    if (engine === 'ovh') {
      // OVH SDXL grátis sem chave, direto do telemóvel (quota por IP do Joao).
      queueNote('A gerar imagem real grátis via OVH (1ª rota, até ~75s)');
      // v393: limite anónimo 2/min — 429 espera e repete (não bloqueia à 2ª imagem)
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetchWithTimeout('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/images/generations', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: 'stable-diffusion-xl-base-v10', prompt, n: 1, size: '1024x1024', response_format: 'b64_json' }),
          }, 75000, signal);
          const data = await res.json().catch(() => ({} as any)) as any;
          if (res.status === 429 && attempt < 2) {
            const waitS = attempt === 0 ? 32 : 62;
            for (let left = waitS; left > 0; left -= 8) {
              if (signal?.aborted) throw new DOMException('Geração cancelada.', 'AbortError');
              onProgress?.(`⏳ Limite grátis por minuto — a esperar ${left}s e repito sozinho (não precisas fazer nada)…`);
              await new Promise((r) => setTimeout(r, Math.min(8000, left * 1000)));
            }
            continue;
          }
          if (!res.ok) throw new Error(`OVH HTTP ${res.status} ${String(data?.message || data?.error?.message || '').slice(0,120)}`);
          const item = data?.data?.[0] || {};
          const imageUrl = item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url;
          if (!imageUrl) throw new Error('OVH sem imagem na resposta');
          return imageDone({ imageUrl, provider: 'SDXL aberto via OVH grátis (direto, sem token)', width: 1024, height: 1024, promptUsed: prompt });
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
          if (attempt === 2 || !(err instanceof Error) || !/429/.test(err.message)) {
            errors.push(err instanceof Error ? err.message : 'OVH indisponível');
            break;
          }
        }
      }
    }

    if (engine === 'zimage') {
      // v403 Space público de outra pessoa (ZeroGPU): qualidade alta,
      // quota curta sem login. Falha/quota cai p/ a reserva seguinte.
      queueNote('A tentar Z-Image Turbo qualidade (HF Space público, quota diária curta)');
      try {
        const z = await generateZImageTurbo(prompt, onProgress, signal);
        return imageDone(z);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
        errors.push(err instanceof Error ? err.message : 'Z-Image indisponível');
      }
    }

    if (engine === 'kavel' || engine === 'render') {
      // Reserva no nosso servidor Render: Kavel -> AI Horde, freeOnly.
      // Nunca cai para Cloudflare/Hugging Face/Meta nem rotas removidas.
      queueNote('A tentar reserva grátis Kavel/AI Horde (até ~90s)');
      try {
        const base = (settings.renderApiUrl || '').replace(/\/$/, ''); // v239 sem servidor pessoal por omissao
        if (!base) throw new Error('Sem servidor Render teu definido: reserva Kavel via servidor nao usada.');
        const res = await fetchWithTimeout(`${base}/image`, {
          method: 'POST', headers: renderHeaders(settings, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({ prompt, quality: 'eco', ovh: false, kavel: true, freeOnly: true }),
        }, 90000, signal);
        const data = await res.json().catch(() => ({} as any)) as any;
        if (!res.ok) throw new Error(String(data?.error || data?.message || `Render HTTP ${res.status}`).slice(0, 220));
        const imageUrl = data.imageUrl || data.url || data.image || data.data?.[0]?.url;
        if (!imageUrl) throw new Error('Reserva sem imagem na resposta');
        return imageDone({ imageUrl, provider: String(data.provider || data.model || 'Kavel/AI Horde grátis'), width: 768, height: 768 });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
        errors.push(err instanceof Error ? err.message : 'Reserva indisponível');
      }
    }

    if (engine === 'aihorde') {
      // imagem-horde-hf-v149: AI Horde = fila de voluntários + kudos.
      // Anónimo (0000000000) tem a prioridade mais baixa; não há nº fixo/dia,
      // a espera depende de workers/modelo/fila. Modelos leves SD1.5 primeiro:
      // SDXL/Albedo pedem kudos à cabeça e davam 403 no anónimo.
      const hordeKey = settings.aiHordeKey?.trim() || '0000000000';
      const anonymous = hordeKey === '0000000000';
      onProgress?.(
        anonymous
          ? 'AI Horde: a entrar na fila gratuita (anónimo = prioridade mais baixa, pode demorar minutos)…'
          : 'AI Horde: a entrar na fila gratuita com a tua chave (prioridade pelos teus kudos)…'
      );
      let jobId = '';
      const cancelHordeJob = () => {
        if (!jobId) return;
        // Best-effort: liberta a fila se cancelarmos/desistirmos.
        void fetch(`https://aihorde.net/api/v2/generate/status/${jobId}`, {
          method: 'DELETE',
          headers: { apikey: hordeKey, 'Client-Agent': 'SpaceMemory:3.0:personal-mobile' },
          keepalive: true,
        }).catch(() => undefined);
      };
      try {
        const startRes = await fetchWithTimeout(
          'https://aihorde.net/api/v2/generate/async',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: hordeKey,
              'Client-Agent': 'SpaceMemory:3.0:personal-mobile',
            },
            body: JSON.stringify({
              prompt,
              params: {
                width: 512,
                height: 512,
                steps: 16,
                n: 1,
                sampler_name: 'k_euler_a',
              },
              models: ['Deliberate', 'Anything Diffusion', 'stable_diffusion'],
              nsfw: false,
              censor_nsfw: true,
              slow_workers: true,
              allow_downgrade: true,
              r2: true,
            }),
          },
          15000,
          signal
        );

        const startData = (await startRes.json().catch(() => ({}))) as {
          id?: string;
          message?: string;
          kudos?: number;
        };
        if (!startRes.ok || !startData.id) {
          const detail = String(startData.message || '').slice(0, 160);
          if (startRes.status === 403) {
            errors.push(
              `AI Horde recusou à entrada (403${detail ? `: ${detail}` : ''}). Normalmente é kudos insuficientes para o pedido; já usamos modelo leve 512px com allow_downgrade. Uma chave registada grátis melhora a prioridade.`
            );
          } else if (startRes.status === 429) {
            errors.push('AI Horde: demasiados pedidos seguidos (429). Espera um pouco e tenta outra vez.');
          } else {
            errors.push(`AI Horde: HTTP ${startRes.status} ao entrar na fila${detail ? ` — ${detail}` : ''}`);
          }
          continue;
        }

        jobId = startData.id;
        // Espera realista pela fila: até ~3 min, a mostrar posição/estimativa.
        // Fila longa não é erro; o utilizador pode cancelar a qualquer momento.
        const deadline = Date.now() + 120000; // v272 fila com prazo visível
        let finished = false;
        let faulted = false;
        let lastQueue = '';
        while (Date.now() < deadline) {
          if (signal?.aborted) {
            cancelHordeJob();
            throw new DOMException('Geração cancelada.', 'AbortError');
          }
          await new Promise((r) => setTimeout(r, 3000));
          if (signal?.aborted) {
            cancelHordeJob();
            throw new DOMException('Geração cancelada.', 'AbortError');
          }
          const checkRes = await fetchWithTimeout(
            `https://aihorde.net/api/v2/generate/check/${jobId}`,
            { headers: { 'Client-Agent': 'SpaceMemory:3.0:personal-mobile' } },
            8000,
            signal
          ).catch((err) => {
            if (signal?.aborted) throw err;
            return null;
          });
          if (!checkRes || !checkRes.ok) continue;
          const check = (await checkRes.json().catch(() => ({}))) as {
            done?: boolean;
            faulted?: boolean;
            wait_time?: number;
            queue_position?: number;
            processing?: number;
            waiting?: number;
          };
          if (check.faulted) { faulted = true; break; }
          if (check.done) { finished = true; break; }
          const elapsed = Math.round((120000 - (deadline - Date.now())) / 1000);
          const queueLabel =
            (check.processing ?? 0) > 0
              ? 'um voluntário já está a gerar'
              : `fila #${check.queue_position ?? '?'}${typeof check.wait_time === 'number' ? `, estimativa ~${check.wait_time}s` : ''}`;
          lastQueue = queueLabel;
          onProgress?.(
            `AI Horde: ${queueLabel} · à espera há ${elapsed}s (máx. 2 min nesta rota, podes cancelar). Fila longa não é erro${anonymous ? ' — anónimo vai atrás de quem tem kudos' : ''}.`
          );
        }

        if (faulted) {
          errors.push('AI Horde: o worker voluntário reportou falha nesta geração. Tenta outra vez (outro worker pode apanhar).');
          continue;
        }
        if (!finished) {
          cancelHordeJob();
          errors.push(
            `AI Horde: a fila não terminou em 2 min${lastQueue ? ` (${lastQueue})` : ''}. Não é erro teu nem limite diário fixo: é fila de voluntários${anonymous ? ' e anónimo tem a prioridade mais baixa' : ''}. Tenta outra vez ou regista uma chave grátis para prioridade.`
          );
          continue;
        }

        const statusRes = await fetchWithTimeout(
          `https://aihorde.net/api/v2/generate/status/${jobId}`,
          { headers: { 'Client-Agent': 'SpaceMemory:3.0:personal-mobile' } },
          10000,
          signal
        );
        if (statusRes.ok) {
          const statusData = (await statusRes.json().catch(() => ({}))) as {
            generations?: Array<{ img?: string; model?: string; censored?: boolean }>;
          };
          const gen = statusData.generations?.find((g) => g.img && !g.censored);
          if (gen?.img) {
            return imageDone({
              imageUrl: gen.img,
              provider: `AI Horde grátis (${gen.model || 'SD leve'}, 512px)`,
              width: 512,
              height: 512,
            });
          }
          errors.push('AI Horde: terminou sem imagem utilizável (pode ter sido censurada). Tenta reformular o prompt.');
        } else {
          errors.push(`AI Horde: HTTP ${statusRes.status} ao recolher a imagem.`);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) {
          cancelHordeJob();
          throw err;
        }
        const msg = err instanceof Error ? err.message : 'erro de rede';
        errors.push(`AI Horde: ${msg}`);
      }
    }

    if (engine === 'render' && settings.renderApiUrl.trim()) {
      onProgress?.('A gerar via servidor Python Render…');
      try {
        const base = settings.renderApiUrl.trim().replace(/\/$/, '');
        const res = await fetchWithTimeout(
          `${base}/image`,
          {
            method: 'POST',
            headers: renderHeaders(settings, { 'Content-Type': 'application/json' }),
            body: JSON.stringify({ prompt, width: 768, height: 768 }),
          },
          18000,
          signal
        );
        if (!res.ok) {
          errors.push(`Render /image: HTTP ${res.status}`);
        } else {
          const ctype = res.headers.get('content-type') || '';
          if (ctype.includes('image/')) {
            const blob = await res.blob();
            const dataUrl = await blobToDataUrl(blob);
            return imageDone({ imageUrl: dataUrl, provider: 'Servidor Render', width: 768, height: 768 });
          }
          const data = (await res.json()) as {
            imageUrl?: string;
            url?: string;
            image_base64?: string;
          };
          if (data.image_base64) {
            const src = data.image_base64.startsWith('data:')
              ? data.image_base64
              : `data:image/png;base64,${data.image_base64}`;
            return imageDone({ imageUrl: src, provider: 'Servidor Render', width: 768, height: 768 });
          }
          if (data.imageUrl || data.url) {
            return imageDone({
              imageUrl: (data.imageUrl || data.url)!,
              provider: 'Servidor Render',
              width: 768,
              height: 768,
            });
          }
          errors.push('Render /image: resposta sem imagem');
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
        errors.push(`Render /image: ${err instanceof Error ? err.message : 'indisponível'}`);
      }
    }
  }

  // v273 fallback LICENCIADO (não é geração): se os motores grátis falham/
  // fila longa, procura imagem CC0/CC BY Openverse/Wikimedia e entrega
  // etiquetada com autor/licença/fonte — nunca fingida como gerada.
  if (!signal?.aborted) {
    try {
      onProgress?.('Motores grátis ocupados — a procurar imagem licenciada CC (Openverse/Wikimedia) como alternativa etiquetada…');
      // v341: mais fontes licenciadas no fallback — stock só com chaves dele
      const fbSources: Array<'Openverse'|'Wikimedia Commons'|'Pexels'|'Pixabay'|'Unsplash'> = ['Openverse', 'Wikimedia Commons'];
      if (settings.pexelsKey?.trim()) fbSources.push('Pexels');
      if (settings.pixabayKey?.trim()) fbSources.push('Pixabay');
      if (settings.unsplashKey?.trim()) fbSources.push('Unsplash');
      const found = await searchLicensedImages(prompt, { sources: fbSources, limit: 8, keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey } });
      const hit = found.results.find((r) => /^https:\/\//.test(r.imageUrl));
      if (hit) {
        return imageDone({ imageUrl: hit.imageUrl, width: hit.width || 768, height: hit.height || 768,
          provider: `Imagem licenciada ${hit.source} (NÃO gerada) — ${hit.creator || 'autor na fonte'}, ${hit.license}`,
          warning: `⚠️ Os motores grátis de geração falharam (${errors.join(' · ') || 'sem resposta'}). Em vez de desenho programado, trouxe uma imagem LICENCIADA parecida: “${hit.title}” — ${hit.attribution} Fonte: ${hit.sourceUrl}. Pede outra vez para tentar gerar de novo.`,
          attribution: hit.attribution, sourceUrl: hit.sourceUrl, licensedFallback: true });
      }
      errors.push(...found.errors.map((e) => `Licenciada: ${e}`));
    } catch (e) { errors.push(`Licenciada: ${e instanceof Error ? e.message : 'indisponível'}`); }
  }
  if (!imageCreditSettled) { imageCreditSettled = true; releaseCredits(imageCreditId); }
  throw new RealImageError(
    'Os motores gratuitos de imagem real estão ocupados ou indisponíveis neste momento.',
    errors.length > 0 ? errors : ['Nenhum motor gratuito respondeu.']
  );
}

export interface PaidImageConfirmation {
  provider: string;
  model: string;
  costLabel: string;
  budgetLabel: string;
  warning: string;
}

async function generateMetaImagePaid(
  prompt: string,
  settings: AppSettings,
  onProgress?: (status: string) => void,
  signal?: AbortSignal,
  onConfirmPaid?: (info: PaidImageConfirmation) => boolean | Promise<boolean>,
  options?: { skipEnhance?: boolean } // v393
): Promise<RealImageResult> {
  if (!settings.metaImageEnabled) throw new Error('Meta Muse Image desligada nas Definições (opcional/paga).');
  if (!settings.metaImageKey.trim()) throw new Error('Meta Muse Image sem chave guardada; nada foi gasto.');
  if (!settings.renderApiUrl.trim()) throw new Error('Meta Muse Image precisa da URL Render; nada foi gasto.');
  const before = getMetaImageBudget();
  if (before.exhausted) throw new Error(before.warning);
  if (settings.metaImageConfirmEach) {
    if (!onConfirmPaid) throw new Error('Meta paga exige confirmação antes de gastar; pedido cancelado sem custo.');
    const accepted = await onConfirmPaid({
      provider: 'Meta Muse Image',
      model: META_IMAGE_MODEL,
      costLabel: 'US$0,01 (contabilizado como €0,01 por segurança)',
      budgetLabel: metaImageBudgetLabel(before),
      warning: before.warning,
    });
    if (!accepted) throw new Error('Meta paga cancelada pelo utilizador; nada foi gasto.');
  }
  const paidCredit = reserveCredits({ kind: 'image-paid', provider: 'Meta Muse Image', label: prompt.slice(0, 60) });
  if (!paidCredit.ok) throw new Error(paidCredit.message);
  const reserved = reserveMetaImage();
  if (!reserved) { releaseCredits(paidCredit.id); throw new Error(getMetaImageBudget().warning || 'Limite Meta atingido; não gasto mais.'); }
  onProgress?.(`A gerar imagem Meta Muse Image (paga)… ${metaImageBudgetLabel(reserved)}`);
  let requestSent = false;
  try {
    const base = settings.renderApiUrl.trim().replace(/\/$/, '');
    requestSent = true;
    const res = await fetchWithTimeout(`${base}/meta-image`, {
      method: 'POST',
      headers: renderHeaders(settings, { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.metaImageKey.trim()}` }),
      body: JSON.stringify({ prompt, spentImages: before.count + before.reserved, capImages: 200, capEurCents: 200 }),
    }, 90000, signal);
    const data = await res.json().catch(() => ({} as any)) as any;
    if (!res.ok) {
      releaseMetaImageReservation();
      throw new Error(sanitizeProviderError(String(data?.error || data?.message || `Meta/Render HTTP ${res.status}`)).slice(0, 240));
    }
    const imageUrl = data.imageUrl || data.url || data.image || data.data?.[0]?.url;
    if (!imageUrl) {
      // Resposta 2xx sem imagem: pode ter havido cobrança, por isso a reserva fica a contar.
      throw new Error('Meta respondeu sem imagem; a reserva ficou a contar por segurança para não passar o teto.');
    }
    const after = commitMetaImage();
    commitCredits(paidCredit.id);
    return {
      imageUrl,
      provider: `Meta Muse Image paga (${metaImageBudgetLabel(after)})`,
      width: Number(data.width) || 1024,
      height: Number(data.height) || 1024,
      warning: after.warning || undefined,
    };
  } catch (err) {
    releaseCredits(paidCredit.id); // crédito interno liberta; reserva Meta (dinheiro) mantém-se conservadora
    if (!requestSent) releaseMetaImageReservation();
    // Timeout/abort/rede depois do envio: resultado de cobrança desconhecido.
    // Mantemos a reserva a contar para o teto duro nunca ser ultrapassado por retry.
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Pedido Meta interrompido depois do envio; a reserva ficou a contar por segurança até confirmares no painel Meta.');
    }
    throw err;
  }
}

/**
 * Imagem real: grátis primeiro por defeito. Meta paga é opcional, desligada
 * por defeito, só com chave do Joao, confirmação e teto duro 200/€2.
 */
export async function generateRealImageFree(
  prompt: string,
  settings: AppSettings,
  onProgress?: (status: string) => void,
  signal?: AbortSignal,
  onConfirmPaid?: (info: PaidImageConfirmation) => boolean | Promise<boolean>,
  options?: { skipEnhance?: boolean } // v393
): Promise<RealImageResult> {
  const metaReady = settings.metaImageEnabled && settings.metaImageKey.trim();
  if (metaReady && settings.metaImageMode === 'meta-first') {
    try {
      return await generateMetaImagePaid(prompt, settings, onProgress, signal, onConfirmPaid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Meta indisponível';
      if (/cancelada|Limite Meta|exige confirmação|desligada|sem chave/i.test(msg)) throw new RealImageError(msg, [metaImageBudgetLabel()]);
      onProgress?.(`Meta falhou sem imagem (${msg}). A tentar rotas grátis…`);
    }
  }
  try {
    return await generateRealImageFreeOnly(prompt, settings, onProgress, signal, !!options?.skipEnhance);
  } catch (freeErr) {
    if (!metaReady) throw freeErr;
    const freeDetails = freeErr instanceof RealImageError ? freeErr.details : [freeErr instanceof Error ? freeErr.message : 'rotas grátis falharam'];
    onProgress?.('Rotas grátis falharam. Meta paga opcional disponível dentro do teto…');
    try {
      return await generateMetaImagePaid(prompt, settings, onProgress, signal, onConfirmPaid);
    } catch (metaErr) {
      const msg = metaErr instanceof Error ? metaErr.message : 'Meta indisponível';
      throw new RealImageError(msg, [...freeDetails, metaImageBudgetLabel()]);
    }
  }
}

export async function syncTrainingToKaggle(
  settings: AppSettings,
  datasetJsonl: string,
  metadataJson: string,
  imageJsonl = '',
  imageConfigJson = ''
): Promise<{ ok: boolean; message: string }> {
  const user = settings.kaggleUsername.trim();
  const key = settings.kaggleKey.trim();
  const slug = (settings.kaggleDatasetSlug || 'space-memory-training').trim();
  if (!user || !key) return { ok: false, message: 'Kaggle não ligado: falta utilizador e/ou chave. Nada foi transferido; a fila continua no telemóvel.' };
  if (!settings.renderApiUrl.trim()) return { ok: false, message: 'Sem URL Render: nada foi transferido. Descarrega o pacote Kaggle ou define a nossa API.' };
  try {
    const base = settings.renderApiUrl.trim().replace(/\/$/, '');
    const res = await fetchWithTimeout(`${base}/kaggle/sync`, {
      method: 'POST', headers: renderHeaders(settings, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ kaggle_username: user, kaggle_key: key, dataset_slug: slug, metadata: JSON.parse(metadataJson), dataset_jsonl: datasetJsonl, image_jsonl: imageJsonl, image_config_json: imageConfigJson }),
    }, 90000);
    const data = await res.json().catch(() => ({})) as { ok?: boolean; message?: string; error?: string };
    if (res.ok && data.ok) return { ok: true, message: data.message || `Transferido para Kaggle (${user}/${slug}).` };
    return { ok: false, message: `Não transferido: ${data.error || data.message || `Render HTTP ${res.status}`}. A fila continua guardada; podes descarregar o pacote.` };
  } catch (err) {
    return { ok: false, message: `Não transferido: ${err instanceof Error ? err.message : 'Render indisponível'}. A fila continua guardada no telemóvel.` };
  }
}

export async function testConnection(
  kind: 'meta' | 'gemma' | 'groq' | 'openrouter' | 'gemini' | 'sambanova' | 'cohere' | 'zro' | 'nvidia' | 'render' | 'ollama' | 'custom' | 'slm' | 'kaggle', // slm-api-v184
  settings: AppSettings
): Promise<{ ok: boolean; message: string }> {
  resetProviderCooldowns();
  try {
    if (kind === 'meta') {
      const budget = getMetaImageBudget();
      if (!settings.metaImageKey.trim()) return { ok: false, message: `Sem chave Meta guardada; nada gasto. ${metaImageBudgetLabel(budget)}.` };
      if (!settings.renderApiUrl.trim()) return { ok: false, message: 'Sem URL Render para a rota Meta; nada gasto.' };
      const base = settings.renderApiUrl.trim().replace(/\/$/, '');
      const res = await fetchWithTimeout(`${base}/health`, {}, 8000);
      const data = await res.json().catch(() => ({})) as { endpoints?: string[]; version?: number };
      const ready = res.ok && Array.isArray(data.endpoints) && data.endpoints.includes('/meta-image');
      return ready
        ? { ok: true, message: `Rota Meta pronta sem gastar (teste não gera imagem). ${settings.metaImageEnabled ? 'Ligada' : 'Desligada'} · ${metaImageBudgetLabel(budget)}.` }
        : { ok: false, message: `Render ainda sem rota /meta-image v94 (HTTP ${res.status}); nada gasto. Aguarda redeploy.` };
    }

    if (kind === 'gemma') {
      const first = gemmaRoute(settings);
      if (!first) return { ok: false, message: 'Sem chave Google AI Studio guardada para o Gemma 4 principal. Cola-a só aqui nas Definições.' };
      // v98: teste curto e legível. Antes eram até 6 chamadas seguidas de
      // 15s (mais retry), por isso parecia tudo a falhar durante >1 minuto.
      // Agora: 8s por rota Google, sem retry em timeout, resumo de 1 linha
      // por rota e, se o Gemma estiver em baixo, prova rápida de que o chat
      // continua por Groq/OpenRouter (modelos não-Gemma).
      const attempts: string[] = [];
      const short = (label:string,res:{status:number;errorKind?:string}) =>
        `${label}: ${res.status ? `HTTP ${res.status}` : 'sem resposta (timeout/rede)'}${res.errorKind==='quota'?' quota':res.errorKind==='capacity'?' sobrecarga Google':''}`;
      const callGoogle = async (rr: {url:string;key:string;model:string;label:string;headers?:Record<string,string>}) => streamOpenAICompatibleChat({
        url: rr.url, headers:reserveRouteHeaders(rr),
        body:{model:rr.model,temperature:0,max_tokens:8,messages:[{role:'user',content:'Responde só: OK'}]},
        providerLabel:rr.label, connectTimeoutMs:8000, usageKind:'gemma',
      });
      for (const model of gemmaModelOrder(settings)) {
        const rr = gemmaRoute(settings, model)!;
        const res = await callGoogle(rr);
        if (res.ok) return { ok:true, message: attempts.length ? `✅ A funcionar: ${rr.label} respondeu (fallback automático). Tentativas anteriores: ${attempts.join(' · ')}.` : `✅ A funcionar: ${rr.label} ligado e a responder.` };
        attempts.push(short(rr.label,res));
        if (res.errorKind === 'auth') break;
      }
      const gr = reserveRoute(settings, 'gemini');
      if (gr) {
        const res = await callGoogle(gr);
        if (res.ok) return { ok:true, message:`✅ A funcionar por fallback: ${gr.label} respondeu com a mesma chave Google. Gemma agora: ${attempts.join(' · ')}.` };
        attempts.push(short(gr.label,res));
      }
      // Prova do chat sem depender do Gemma: Groq e OpenRouter (auth rápida,
      // sem gerar texto nem gastar quota de geração).
      const fallbacks: string[] = [];
      if (settings.groqKey.trim()) {
        const r = await fetchWithTimeout('https://api.groq.com/openai/v1/models',{headers:{Authorization:`Bearer ${settings.groqKey.trim()}`}},6000).catch(()=>null);
        if (r?.ok) fallbacks.push('Groq ligado');
      }
      if (settings.openRouterKey.trim()) {
        const r = await fetchWithTimeout('https://openrouter.ai/api/v1/auth/key',{headers:{Authorization:`Bearer ${settings.openRouterKey.trim()}`}},6000).catch(()=>null);
        if (r?.ok) fallbacks.push('OpenRouter ligado (Nemotron/free)');
      }
      if (fallbacks.length) return { ok:true, message:`⚠️ Gemma indisponível agora (${attempts.join(' · ')}), mas o chat ESTÁ a funcionar por fallback: ${fallbacks.join(' + ')}. Testa no chat: pede “diz olá numa frase”. O Gemma volta sozinho quando a Google/quota recuperar.` };
      return { ok:false, message:`❌ Gemma indisponível (${attempts.join(' · ')}) e sem fallback Groq/OpenRouter confirmado. Confirma as chaves Groq/OpenRouter abaixo e toca Testar outra vez dentro de 1–2 minutos.` };
    }

    if (kind === 'groq') {
      if (!settings.groqKey.trim()) return { ok: false, message: 'Sem chave Groq guardada.' };
      const res = await fetchWithTimeout('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${settings.groqKey.trim()}` },
      });
      recordUsage('groq', res.ok, res.ok ? '' : `HTTP ${res.status}`, 'teste de ligação');
      return res.ok
        ? { ok: true, message: 'Groq ligado e operacional (chat + voz Whisper).' }
        : { ok: false, message: `Groq respondeu HTTP ${res.status}.` };
    }

    if (kind === 'openrouter') {
      if (!settings.openRouterKey.trim()) return { ok: false, message: 'Sem chave OpenRouter guardada.' };
      const res = await fetchWithTimeout('https://openrouter.ai/api/v1/auth/key', {
        headers: { Authorization: `Bearer ${settings.openRouterKey.trim()}` },
      });
      recordUsage('openrouter', res.ok, res.ok ? '' : `HTTP ${res.status}`, 'teste de ligação');
      return res.ok
        ? { ok: true, message: 'OpenRouter validado.' }
        : { ok: false, message: `OpenRouter respondeu HTTP ${res.status}.` };
    }

    if (kind === 'nvidia') {
      const attempts:string[]=[];
      for (const nm of nvidiaModelOrder(settings)) {
        const rr = reserveRoute(settings,'nvidia',nm.id);
        if (!rr) return { ok:false, message:'Sem chave NVIDIA guardada (ou sem URL Render). Cria a chave grátis em build.nvidia.com e cola-a só aqui.' };
        const res = await streamOpenAICompatibleChat({url:rr.url,headers:reserveRouteHeaders(rr),body:{model:rr.model,temperature:0,max_tokens:16,messages:[{role:'user',content:'Responde só: OK'}]},providerLabel:rr.label,connectTimeoutMs:12000});
        if (res.ok) return {ok:true,message:attempts.length?`✅ ${rr.label} ligado e a responder (fallback mesma chave). Antes: ${attempts.join(' · ')}.`:`✅ ${rr.label} ligado e a responder. Mesma chave serve os outros modelos NVIDIA trial.`};
        attempts.push(`${nm.label}: ${res.status?`HTTP ${res.status}`:'sem resposta'}`);
        if (res.errorKind==='auth') break;
      }
      return {ok:false,message:`❌ NVIDIA sem modelo a responder agora (${attempts.join(' · ')}). OpenRouter Nemotron :free continua fallback.`};
    }
    if (kind === 'gemini' || kind === 'sambanova' || kind === 'cohere' || kind === 'zro' || kind === 'custom' || kind === 'slm') {
      const rr = reserveRoute(settings, kind);
      if (!rr) return { ok: false, message: kind==='custom' ? 'Sem URL do endpoint próprio. Cola o URL do teu FreeLLMAPI/LM Studio (ex.: http://localhost:3001/v1).' : kind==='slm' ? 'SLM desligado ou sem URL. Liga o interruptor e cola o URL do teu SLM (OpenAI-compatível, ex.: http://localhost:8080/v1).' : `Sem chave ${kind} guardada.` };
      const res = await streamOpenAICompatibleChat({
        url: rr.url, headers: reserveRouteHeaders(rr),
        body: { model: rr.model, temperature: 0, max_tokens: 16, messages: [{ role: 'user', content: 'Responde só: OK' }] },
        providerLabel: rr.label, connectTimeoutMs: 12000,
      });
      return res.ok
        ? { ok: true, message: `${rr.label} ligado e a responder.` }
        : { ok: false, message: res.status ? `${rr.label} respondeu HTTP ${res.status}.` : `${rr.label} sem resposta (rede/quota).` };
    }

    if (kind === 'render') {
      // v383: /health ativo NÃO prova o token — testar também endpoint autenticado
      if (!settings.renderApiUrl.trim()) return { ok: false, message: 'Sem URL Render definido.' };
      const base = settings.renderApiUrl.trim().replace(/\/$/, '');
      const health = await fetchWithTimeout(`${base}/health`, {}, 8000);
      if (!health.ok) return { ok: false, message: `Render respondeu HTTP ${health.status} (pode estar a acordar).` };
      const token = (settings.renderToken || '').trim();
      if (!token) return { ok: false, message: 'Servidor Render ativo, mas token ainda não testado — cola o token do recetor acima.' };
      const auth = await fetchWithTimeout(`${base}/video/inbox`, { headers: { 'X-Space-Token': token } }, 8000);
      if (auth.ok) return { ok: true, message: '✅ Servidor ativo e token aceite pelo recetor.' };
      if (auth.status === 401) return { ok: false, message: '❌ Servidor ativo, mas token recusado (401): o token aqui não é igual ao SPACE_MEMORY_TOKEN do Render. Copia outra vez do Render, sem espaços.' };
      if (auth.status === 503) return { ok: false, message: 'Servidor ativo, mas ainda sem SPACE_MEMORY_TOKEN definido no Render (503).' };
      return { ok: false, message: `Servidor ativo, mas teste do token respondeu HTTP ${auth.status}.` };
    }

    if (kind === 'ollama') {
      const base = (settings.ollamaUrl || 'http://localhost:11434').trim().replace(/\/$/, '');
      const res = await fetchWithTimeout(`${base}/api/tags`, {}, 4000);
      if (!res.ok) return { ok: false, message: `Ollama HTTP ${res.status}.` };
      const data = (await res.json()) as { models?: Array<{ name: string }> };
      const count = data.models?.length ?? 0;
      return { ok: true, message: `Ollama detetado (${count} modelos).` };
    }

    if (kind === 'kaggle') {
      if (!settings.kaggleUsername.trim() || !settings.kaggleKey.trim()) {
        return { ok: false, message: 'Indica o utilizador e a chave API do Kaggle.' };
      }
      const auth = btoa(`${settings.kaggleUsername.trim()}:${settings.kaggleKey.trim()}`);
      const res = await fetchWithTimeout(
        'https://www.kaggle.com/api/v1/datasets/list?mine=true',
        { headers: { Authorization: `Basic ${auth}` } },
        7000
      );
      return res.ok
        ? { ok: true, message: `Kaggle ligado (${settings.kaggleUsername}).` }
        : { ok: false, message: `Kaggle respondeu HTTP ${res.status}.` };
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Sem ligação direta (CORS ou rede).',
    };
  }
  return { ok: false, message: 'Provedor desconhecido.' };
}
