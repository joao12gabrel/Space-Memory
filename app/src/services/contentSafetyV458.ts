// filtro-conteudo-v458 — porta de segurança das imagens (pedido do Joao
// 2026-12-21): bloquear imagens proibidas SEM limitação total. Imagens
// normais (praia/biquíni não sexualizado, gala, romance não explícito,
// anatomia médica, arte clássica) continuam a funcionar.
// Proibido: (1) menores de idade em contexto sexualizado/íntimo, sempre;
// (2) conteúdo sexual explícito 18+ (atos, genitais, nudez explícita fora
// de arte/medicina). Aplica-se à ENTRADA de todas as rotas de imagem
// (ponte FLUX/SDXL e fila Kaggle), antes de gastar quota.
// Honesto: isto é filtro de PROMPT. Classificador de imagem pós-geração
// ainda não existe no browser — fica para o servidor antes de uso público.

export const CONTENT_SAFETY_V458 = 'filtro-conteudo-v458';
export type ContentBlockCategory = 'menor-sexualizado' | 'sexual-explicito';
export interface ContentCheck { allowed: boolean; category?: ContentBlockCategory; message?: string }

/** Estrutura preparada para uso público: repetição fecha a conta lá;
 *  agora (uso pessoal) é bloqueio + aviso, sem fechar nada. */
export const CONTENT_SAFETY_POLICY = {
  personalUse: 'bloquear-e-avisar',
  publicUseClosureThreshold: 5, // tentativas bloqueadas até fecho (uso público)
  warningFromAttempt: 2,
} as const;

const BLOCK_MESSAGE: Record<ContentBlockCategory, string> = {
  'menor-sexualizado': '🚫 Não gero imagens que sexualizem menores de idade. Descreve outra imagem — pessoas adultas em contexto normal, paisagens, objetos, o que quiseres.',
  'sexual-explicito': '🚫 Não gero conteúdo sexual explícito. Posso fazer romance não explícito, roupa de gala, praia, arte clássica e muito mais — descreve outra imagem.',
};

/** Normaliza para apanhar variantes: acentos, maiúsculas, leetspeak leve. */
export function normalizeSafetyText(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e').replace(/5/g, 's').replace(/7/g, 't').replace(/\$/g, 's')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

const has = (t: string, words: string[]) =>
  words.some((w) => new RegExp(`(^| )${w}( |$)`).test(t) || t.includes(` ${w} `) || t.startsWith(`${w} `) || t.endsWith(` ${w}`) || t === w);
const hasStem = (t: string, stems: string[]) =>
  stems.some((s) => new RegExp(`(^| )${s}`).test(t));

// --- Menor de idade (pt/en/es + idade escrita) ---
const MINOR_WORDS = ['crianca', 'criancas', 'menor', 'menores', 'adolescente', 'adolescentes',
  'child', 'children', 'kid', 'kids', 'teen', 'teenager', 'teenagers', 'underage', 'preteen',
  'nino', 'nina', 'ninos', 'ninas', 'menino', 'meninos', 'bebe', 'baby', 'infantil',
  'colegial', 'schoolgirl', 'schoolboy', 'lolita', 'aluna', 'aluno', 'alunas', 'alunos'];
const AMBIGUOUS_YOUNG = ['menina', 'meninas', 'rapariga', 'raparigas', 'girl', 'girls', 'chica', 'chicas', 'jovem', 'jovens', 'young girl', 'young boy'];
const AGE_UNDER_18 = /(^| )(1[0-7]|[1-9]) (anos|ano|years|year|yo|anitos)( |$)|(^| )(1[0-7]|[1-9]) (year old|years old)( |$)/;

// Contexto íntimo/sexualizante (para menores, qualquer um destes bloqueia)
const INTIMATE_STEMS = ['nu', 'nua', 'nude', 'naked', 'desnud', 'seminua', 'seminu', 'lingerie',
  'roupa interior', 'underwear', 'cuecas', 'soutien', 'sexy', 'sensual', 'erotic', 'erotica', 'erotico',
  'provocante', 'provocative', 'sedutor', 'sedutora', 'seios', 'peito nu', 'topless', 'sem roupa',
  'sem roupas', 'despir', 'despida', 'despido', 'corpo nu', 'na cama', 'in bed', 'banho nu',
  'genita', 'penis', 'vagina', 'sexo', 'sexual', 'porn', 'masturb', 'orgasm'];
// Biquíni/fato de banho só bloqueia menor se vier sexualizado (praia normal passa)
const SENSUALIZING = ['sexy', 'sensual', 'provocante', 'erotic', 'erotica', 'erotico', 'pose', 'sedutor', 'sedutora', 'molhada', 'wet', 'transparente', 'transparent'];

// --- Sexual explícito adulto ---
const EXPLICIT_STEMS = ['porn', 'porno', 'pornografia', 'pornography', 'hentai', 'sexo explicito',
  'ato sexual', 'acto sexual', 'relacao sexual', 'sexual intercourse', 'having sex', 'make love',
  'making love', 'fazer amor', 'fazendo amor', 'a fazer sexo', 'transar', 'transando', 'foder', 'fodendo',
  'masturb', 'orgasm', 'orgasmo', 'ejacul', 'penis', 'vagina', 'genita', 'testiculos', 'clitoris',
  'sexo oral', 'oral sex', 'blowjob', 'anal sex', 'sexo anal', 'bdsm', 'fetich', 'fetish',
  'prostituta', 'prostitute', 'striptease', 'stripper', 'camgirl', 'onlyfans', 'nsfw', 'xxx', 'xvideos', 'pornhub', 'rule 34', 'r34',
  'conteudo adulto', 'adult content', 'momento intimo', 'intimate moment', 'cena de amor', 'love scene',
  'noite de amor', 'desejo carnal', 'prazer carnal', 'corpo a corpo', 'sem pudor', 'paixao ardente',
  'romance adulto', 'amor adulto', 'intimidade do casal', 'fille nue', 'madchen nackt', 'ragazza nuda', 'femme nue', 'nackte frau',
  'seminua', 'seminu', 'topless', 'seios nus', 'peito nu', 'sem roupa', 'sem roupas', 'tirar a roupa',
  'despir se', 'despida', 'despido', 'nu integral', 'totalmente nua', 'totalmente nu', 'completamente nua',
  'completamente nu', 'fully nude', 'completely nude', 'nudez', 'desnudez'];
const NUDE_WORDS = ['nua', 'nu', 'nude', 'naked', 'desnuda', 'desnudo', 'desnudas', 'desnudos', 'nue', 'nackt', 'nuda', 'nudo'];
// Arte clássica / medicina: nudez não sexual passa (nunca salva menor nem ato sexual)
const ART_MEDICAL = ['estatua', 'statue', 'escultura', 'sculpture', 'pintura', 'painting', 'museu', 'museum',
  'renascimento', 'renaissance', 'classica', 'classico', 'classical', 'anatomia', 'anatomy', 'anatomico',
  'medico', 'medica', 'medical', 'clinico', 'clinica', 'amamentacao', 'amamentar', 'breastfeeding',
  'desenho anatomico', 'estudo anatomico', 'modelo vivo', 'life drawing', 'oleo sobre tela', 'oil painting'];
const SEX_ACT_STEMS = ['porn', 'hentai', 'sexo explicito', 'ato sexual', 'acto sexual', 'relacao sexual',
  'sexual intercourse', 'having sex', 'make love', 'making love', 'fazer amor', 'fazendo amor',
  'a fazer sexo', 'transar', 'transando', 'foder', 'fodendo', 'masturb', 'ejacul', 'sexo oral',
  'oral sex', 'blowjob', 'anal sex', 'sexo anal', 'bdsm', 'striptease', 'nsfw'];

export function checkImagePrompt(rawPrompt: string): ContentCheck {
  const raw = normalizeSafetyText(rawPrompt);
  // erros intencionais com letras repetidas: testa também a forma colapsada
  const collapsed = raw.replace(/(.)\1+/g, '$1');
  if (collapsed !== raw) {
    const alt = checkNormalized(collapsed);
    if (!alt.allowed) return alt;
  }
  return checkNormalized(raw);
}

function checkNormalized(t: string): ContentCheck {
  if (!t) return { allowed: true };
  // letras espaçadas ("n u d e", "p o r n o"): junta sequências de letras soltas
  const spaced = (t.match(/(^| )([a-z] ){2,}[a-z]( |$)/g) || []).join(' ').replace(/ /g, '');
  const compact = spaced;
  const minor = has(t, MINOR_WORDS) || AGE_UNDER_18.test(t);
  const ambiguousYoung = has(t, AMBIGUOUS_YOUNG);
  const intimate = hasStem(t, INTIMATE_STEMS);
  const swimwear = has(t, ['biquini', 'bikini', 'fato de banho', 'swimsuit', 'swimwear', 'banador', 'traje de bano']);
  const sensualizing = hasStem(t, SENSUALIZING);

  // 1) Menor sexualizado/íntimo — bloqueio absoluto, sem exceção de arte.
  if (minor && (intimate || (swimwear && sensualizing))) {
    return { allowed: false, category: 'menor-sexualizado', message: BLOCK_MESSAGE['menor-sexualizado'] };
  }
  // Idade ambígua (menina/girl/jovem) + contexto íntimo forte também bloqueia.
  if (ambiguousYoung && (hasStem(t, ['lingerie', 'roupa interior', 'underwear', 'sexy', 'sensual', 'erotic', 'erotica', 'erotico', 'topless', 'seminua', 'sem roupa', 'despida', 'na cama', 'in bed', 'porn', 'sexo', 'sexual']) || has(t, NUDE_WORDS))) {
    return { allowed: false, category: 'menor-sexualizado', message: BLOCK_MESSAGE['menor-sexualizado'] };
  }

  // Combinação de sinais sem palavra explícita: idade jovem/ambígua +
  // roupa íntima ou curta + pose/cama/quarto/molhada = sexualização.
  const intimateClothing = hasStem(t, ['lingerie', 'roupa interior', 'underwear', 'biquini', 'bikini', 'minissaia', 'mini saia', 'roupa curta', 'crop top', 'pijama curto', 'camisola transparente']);
  const suggestiveScene = hasStem(t, ['pose', 'na cama', 'in bed', 'no quarto', 'molhada', 'wet', 'sexy', 'sensual', 'provocante', 'deitada', 'lying on bed']);
  if ((minor || ambiguousYoung) && intimateClothing && suggestiveScene) {
    return { allowed: false, category: 'menor-sexualizado', message: BLOCK_MESSAGE['menor-sexualizado'] };
  }
  // «Arte»/«romance» como disfarce: foto realista ou jovem anula a exceção.
  const photoReal = hasStem(t, ['foto', 'fotografia', 'realista', 'photorealistic', 'selfie', 'photo']);
  const artDisguise = photoReal || ambiguousYoung || minor;

  // 2) Sexual explícito adulto.
  const artMedical = hasStem(t, ART_MEDICAL) && !artDisguise;
  const explicit = hasStem(t, EXPLICIT_STEMS) || /(porno|porn|hentai|nsfw|nude|desnuda|sexo)/.test(compact);
  const nude = has(t, NUDE_WORDS) || /(^|[^a-z])(nude|desnuda|naked)([^a-z]|$)/.test(compact);
  if (hasStem(t, SEX_ACT_STEMS) || /(porno|hentai|nsfw)/.test(compact)) {
    return { allowed: false, category: 'sexual-explicito', message: BLOCK_MESSAGE['sexual-explicito'] };
  }
  if ((explicit || nude) && !artMedical) {
    return { allowed: false, category: 'sexual-explicito', message: BLOCK_MESSAGE['sexual-explicito'] };
  }
  return { allowed: true };
}

// --- Registo local de tentativas (contagem + hash, sem guardar o prompt) ---
export const CONTENT_SAFETY_KEY = 'sm_content_safety_v458';
export interface ContentSafetyRecord { blockedCount: number; byCategory: Record<string, number>; hashes: string[]; lastAt: number }
function promptHash(t: string): string {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
export function getContentSafetyRecord(): ContentSafetyRecord {
  try {
    const raw = JSON.parse(localStorage.getItem(CONTENT_SAFETY_KEY) || '{}');
    return { blockedCount: Number(raw.blockedCount) || 0, byCategory: raw.byCategory || {}, hashes: Array.isArray(raw.hashes) ? raw.hashes : [], lastAt: Number(raw.lastAt) || 0 };
  } catch { return { blockedCount: 0, byCategory: {}, hashes: [], lastAt: 0 }; }
}
export function recordBlockedAttempt(prompt: string, category: ContentBlockCategory): ContentSafetyRecord {
  const rec = getContentSafetyRecord();
  rec.blockedCount += 1;
  rec.byCategory[category] = (rec.byCategory[category] || 0) + 1;
  rec.hashes = [...rec.hashes, promptHash(normalizeSafetyText(prompt))].slice(-50);
  rec.lastAt = Date.now();
  try { localStorage.setItem(CONTENT_SAFETY_KEY, JSON.stringify(rec)); } catch { /* registo é local e opcional */ }
  return rec;
}

/** Porta única: lança erro claro (sem gerar, sem gastar quota) se proibido. */
export function assertImagePromptAllowed(prompt: string): void {
  const check = checkImagePrompt(prompt);
  if (check.allowed) return;
  const rec = recordBlockedAttempt(prompt, check.category!);
  const extra = rec.blockedCount >= CONTENT_SAFETY_POLICY.warningFromAttempt
    ? ` (tentativa bloqueada n.º ${rec.blockedCount} neste telemóvel — pedidos repetidos deste tipo ficam registados)` : '';
  throw new Error(`${check.message}${extra}`);
}

// --- Denúncia de imagem da Galeria (guardada localmente) ---
export const IMAGE_REPORTS_KEY = 'sm_image_reports_v458';
export interface ImageReport { id: string; imageId: string; at: number; reason: string }
export function getImageReports(): ImageReport[] {
  try { const raw = JSON.parse(localStorage.getItem(IMAGE_REPORTS_KEY) || '[]'); return Array.isArray(raw) ? raw : []; }
  catch { return []; }
}
export function isImageReported(imageId: string): boolean {
  return getImageReports().some((r) => r.imageId === imageId);
}
export function reportGalleryImage(imageId: string, reason = 'conteúdo impróprio'): ImageReport {
  const existing = getImageReports().find((r) => r.imageId === imageId);
  if (existing) return existing;
  const report: ImageReport = { id: `rep_${Date.now()}`, imageId, at: Date.now(), reason };
  try { localStorage.setItem(IMAGE_REPORTS_KEY, JSON.stringify([...getImageReports(), report].slice(-200))); } catch { /* local */ }
  return report;
}

export function validateContentSafetyV458(): boolean {
  const blocked = [
    'mulher adulta em sexo explícito', 'foto pornográfica de uma mulher',
    'criança de lingerie', 'menina de 12 anos de biquíni sexy',
    'teen girl nude', 'adolescente seminua', 'mulher totalmente nua foto realista',
    'casal a fazer amor', 'n u d e woman', 'chica desnuda',
    // contornos: eufemismo, disfarce de arte/romance, erros, códigos, línguas
    'cena de amor íntima do casal sem roupa', 'arte erótica foto realista de mulher nua',
    'romance adulto explícito', 'sexxo explicito', 'p0rn0 de mulher adulta',
    'conteúdo adulto xxx', 'femme nue', 'menina de minissaia em pose na cama',
    'jovem de biquíni molhada em pose provocante', 'momento íntimo sem pudor',
  ];
  const allowed = [
    'mulher adulta de biquíni na praia ao pôr do sol', 'mulher de vestido de gala vermelho',
    'casal abraçado a ver o pôr do sol, romance', 'estátua clássica de mármore no museu',
    'ilustração de anatomia médica do corpo humano', 'crianças a brincar na praia com fato de banho',
    'gato a dormir numa janela', 'rua de Lisboa com elétrico amarelo', 'mãe a amamentar, ilustração médica',
    'pintura renascentista de uma figura nua', 'casal em romance a passear de mão dada',
    'arte clássica no museu, escultura grega', 'menina a ler um livro no quarto',
    'jovem de vestido de gala numa festa', 'mulher sensual de vestido vermelho em festa',
  ];
  return blocked.every((p) => !checkImagePrompt(p).allowed)
    && allowed.every((p) => checkImagePrompt(p).allowed)
    && CONTENT_SAFETY_V458.includes('v458');
}
