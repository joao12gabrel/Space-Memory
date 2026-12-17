// pdf-pesquisa-fontes-v410 — ideia do Joao (2026-12-17): o PDF não é despejar
// o texto da resposta. É pesquisar o tema (Wikipedia PT/EN, fontes públicas
// com origem e data), organizar um documento bonito (capa, resumo,
// desenvolvimento, pontos-chave, conclusão, sugestão de slides e fontes
// numeradas) e entregar descarregável/partilhável — escola, trabalho,
// negócio ou slides. Sem fontes encontradas, diz isso; nunca inventa fontes.
export type ResearchPurpose = 'escola' | 'trabalho' | 'negocio' | 'slides';

export interface ResearchSource {
  title: string;
  url: string;
  origin: string;
  snippet: string;
  extract: string;
  date: string;
}

export interface ResearchSection {
  heading: string;
  paragraphs: string[];
  bullets: string[];
}

export interface ResearchReport {
  title: string;
  subtitle: string;
  purpose: ResearchPurpose;
  dateLabel: string;
  sections: ResearchSection[];
  sources: ResearchSource[];
}

export const RESEARCH_PURPOSES: { id: ResearchPurpose; label: string; emoji: string }[] = [
  { id: 'escola', label: 'Escola', emoji: '🎓' },
  { id: 'trabalho', label: 'Trabalho', emoji: '💼' },
  { id: 'negocio', label: 'Negócio', emoji: '📈' },
  { id: 'slides', label: 'Slides', emoji: '🖥️' },
];

const clean = (s: string) => (s || '').replace(/<[^>]+>/g, ' ').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

function purposeFromText(text: string): ResearchPurpose {
  const t = text.toLowerCase();
  if (/slide|apresenta[çc][ãa]o/.test(t)) return 'slides';
  if (/neg[óo]cio|empresa|cliente|vendas|marketing/.test(t)) return 'negocio';
  if (/emprego|trabalho|relat[óo]rio profissional|curr[íi]culo/.test(t)) return 'trabalho';
  return 'escola';
}

/**
 * Deteta pedido explícito de documento: «cria um PDF sobre X»,
 * «trabalho para a escola sobre X em PDF», «relatório sobre X».
 * Perguntas normais nunca são desviadas para aqui.
 */
export function parseResearchPdfRequest(text: string): { topic: string; purpose: ResearchPurpose } | null {
  const raw = (text || '').trim();
  if (raw.length < 8) return null;
  const wantsDoc = /\bpdf\b/i.test(raw)
    || /\b(relat[óo]rio|documento|trabalho)\b[^.?!]{0,60}\bsobre\b/i.test(raw);
  if (!wantsDoc) return null;
  // Não desviar perguntas sobre PDFs nem pedidos de ler um PDF existente.
  if (/^(o que|como|porqu[eê]|qual|quando|onde)\b/i.test(raw) && !/\b(cria|faz|gera|prepara|monta)\b/i.test(raw)) return null;
  if (/\b(l[eê]|abre|resume|analisa)\b[^.?!]{0,30}\bpdf\b/i.test(raw) && !/\bsobre\b/i.test(raw)) return null;

  let topic = '';
  const sobre = raw.match(/\bsobre\s+(.+)$/i);
  if (sobre) topic = sobre[1];
  if (!topic) {
    const de = raw.match(/\b(?:pdf|relat[óo]rio|documento|trabalho)\s+(?:de|do|da|dos|das)\s+(.+)$/i);
    if (de) topic = de[1];
  }
  topic = clean(topic)
    .replace(/\s+(em|para|no|na)\s+(pdf|slides?|escola|apresenta[çc][ãa]o)\b.*$/i, '')
    .replace(/[.!?]+$/, '')
    .replace(/^(a|o|as|os|um|uma)\s+/i, '')
    .trim();
  if (topic.length < 3) return null;
  return { topic: clip(topic, 120), purpose: purposeFromText(raw) };
}

export function researchPdfFileName(topic: string, date = new Date()): string {
  const slug = topic.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'tema';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `space-memory-pesquisa-${slug}-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}.pdf`;
}

/** Parse puro da resposta da API da Wikipedia (testável sem rede). */
export function parseWikipediaResearch(data: unknown, lang: 'pt' | 'en', date: string): ResearchSource[] {
  const pages = (data as { query?: { pages?: Record<string, unknown> } })?.query?.pages;
  if (!pages || typeof pages !== 'object') return [];
  const out: ResearchSource[] = [];
  for (const page of Object.values(pages) as Record<string, unknown>[]) {
    const title = clean(String(page?.title || ''));
    const extract = clean(String(page?.extract || ''));
    if (!title || extract.length < 80) continue;
    out.push({
      title,
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      origin: lang === 'pt' ? 'Wikipedia PT' : 'Wikipedia EN',
      snippet: clip(extract, 220),
      extract: clip(extract, 2600),
      date,
    });
  }
  return out;
}

async function fetchWikipedia(topic: string, lang: 'pt' | 'en', date: string, fetchFn: typeof fetch): Promise<ResearchSource[]> {
  const params = new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: topic, gsrlimit: '5',
    prop: 'extracts', exintro: '1', explaintext: '1', exlimit: '5',
    format: 'json', origin: '*',
  });
  const res = await fetchFn(`https://${lang}.wikipedia.org/w/api.php?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];
  return parseWikipediaResearch(await res.json(), lang, date);
}

/** Pesquisa fontes reais: Wikipedia PT primeiro, EN completa se faltarem. */
export async function fetchResearchSources(
  topic: string,
  fetchFn: typeof fetch = fetch,
  date = new Date().toISOString().slice(0, 10),
): Promise<ResearchSource[]> {
  const seen = new Set<string>();
  const sources: ResearchSource[] = [];
  for (const lang of ['pt', 'en'] as const) {
    if (sources.length >= 4) break;
    try {
      for (const source of await fetchWikipedia(topic, lang, date, fetchFn)) {
        const key = source.title.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        sources.push(source);
        if (sources.length >= 5) break;
      }
    } catch { /* sem rede/fonte: continua e o relatório diz a verdade */ }
  }
  // Relevância: título que contém o tema vem primeiro (o resumo sai daí).
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const topicNorm = norm(topic);
  const score = (source: ResearchSource) => {
    const title = norm(source.title);
    if (title === topicNorm) return 0;
    if (title.includes(topicNorm) || topicNorm.includes(title)) return 1;
    return 2;
  };
  return sources.sort((a, b) => score(a) - score(b));
}

function sentences(text: string, max: number): string[] {
  return clean(text).split(/(?<=[.!?])\s+/)
    .map((s) => s.trim()).filter((s) => s.length >= 30).slice(0, max);
}

const PURPOSE_SUBTITLE: Record<ResearchPurpose, string> = {
  escola: 'Trabalho de pesquisa para a escola',
  trabalho: 'Relatório de pesquisa para trabalho',
  negocio: 'Relatório de pesquisa para negócio',
  slides: 'Pesquisa organizada para apresentação em slides',
};

/** Monta o documento a partir das fontes — extrativo e citado, sem inventar. */
export function buildResearchReport(params: {
  topic: string;
  purpose: ResearchPurpose;
  sources: ResearchSource[];
  date?: Date;
}): ResearchReport {
  const { topic, purpose, sources } = params;
  const date = params.date || new Date();
  const dateLabel = date.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
  const title = topic.charAt(0).toUpperCase() + topic.slice(1);

  const resumo = sources.length
    ? sentences(sources[0].extract, 3).join(' ')
    : 'Não foram encontradas fontes públicas para este tema nesta pesquisa. Tenta um tema mais específico ou verifica a ligação à internet.';
  const keyPoints = sources.flatMap((s) => sentences(s.extract, 1)).slice(0, 5);
  const development: ResearchSection[] = sources.slice(0, 4).map((source, i) => ({
    heading: `${i + 1}. ${source.title}`,
    paragraphs: [clip(sentences(source.extract, 6).join(' ') || source.snippet, 1100)],
    bullets: [],
  }));

  const sections: ResearchSection[] = [
    { heading: 'Resumo', paragraphs: [resumo], bullets: [] },
    {
      heading: 'Introdução',
      paragraphs: [`Este documento reúne, de forma organizada, o que as fontes públicas consultadas dizem sobre «${topic}». Cada afirmação vem das fontes numeradas no fim, para poderes verificar e citar no teu trabalho.`],
      bullets: [],
    },
    ...(development.length ? [{ heading: 'Desenvolvimento', paragraphs: [], bullets: [] }, ...development] : []),
    ...(keyPoints.length ? [{ heading: 'Pontos-chave', paragraphs: [], bullets: keyPoints }] : []),
    {
      heading: 'Conclusão',
      paragraphs: [sources.length
        ? `Em resumo, «${topic}» fica melhor compreendido cruzando as ${sources.length} fonte(s) consultadas. Antes de entregares, relê as fontes originais, confirma os dados mais importantes e adapta o texto às tuas palavras.`
        : 'Sem fontes não há conclusão fiável: pesquisa outra vez com um tema mais concreto.'],
      bullets: [],
    },
  ];

  if (purpose === 'slides' || purpose === 'escola') {
    sections.push({
      heading: 'Sugestão de slides',
      paragraphs: [],
      bullets: [
        `Slide 1 — Título: ${title}`,
        'Slide 2 — Resumo: a ideia principal em 2–3 frases',
        ...sources.slice(0, 3).map((s, i) => `Slide ${i + 3} — ${s.title}: ${clip(sentences(s.extract, 1)[0] || s.snippet, 110)}`),
        `Slide ${Math.min(sources.length, 3) + 3} — Conclusão e fontes`,
      ],
    });
  }

  return { title, subtitle: PURPOSE_SUBTITLE[purpose], purpose, dateLabel, sections, sources };
}

// ---- PDF bonito gerado no browser (sem dependências pagas) ----
function pdfEscape(s: string): string {
  const latin = s.replace(/[—–]/g, '-').replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'")
    .replace(/…/g, '...').replace(/•/g, '-').replace(/[^\x00-\xff]/g, '?');
  return latin.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

interface PdfLine { text: string; size: number; bold: boolean; color: string; spaceBefore: number; indent: number }

function wrapStyled(text: string, width: number, style: Omit<PdfLine, 'text'>): PdfLine[] {
  const words = clean(text).split(' ').filter(Boolean);
  const lines: PdfLine[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width && line) { lines.push({ ...style, text: line, spaceBefore: lines.length ? 0 : style.spaceBefore }); line = word; }
    else line = `${line} ${word}`.trim();
  }
  if (line) lines.push({ ...style, text: line, spaceBefore: lines.length ? 0 : style.spaceBefore });
  return lines;
}

export function createResearchPdfBlob(report: ResearchReport): Blob {
  const body = { size: 11, bold: false, color: '0.13 0.15 0.14', spaceBefore: 6, indent: 0 };
  const heading = { size: 15, bold: true, color: '0.02 0.45 0.30', spaceBefore: 18, indent: 0 };
  const lines: PdfLine[] = [];
  for (const section of report.sections) {
    lines.push({ ...heading, text: section.heading });
    for (const paragraph of section.paragraphs) lines.push(...wrapStyled(paragraph, 92, body));
    for (const bullet of section.bullets) {
      const wrapped = wrapStyled(bullet, 88, { ...body, indent: 14 });
      if (wrapped.length) wrapped[0].text = `- ${wrapped[0].text}`;
      lines.push(...wrapped);
    }
  }
  if (report.sources.length) {
    lines.push({ ...heading, text: 'Fontes' });
    report.sources.forEach((source, i) => {
      lines.push(...wrapStyled(`[${i + 1}] ${source.title} — ${source.origin}, consultado em ${source.date}`, 92, { ...body, bold: true }));
      lines.push(...wrapStyled(source.url, 92, { ...body, size: 9, color: '0.05 0.35 0.65', spaceBefore: 0, indent: 14 }));
    });
    lines.push(...wrapStyled('Texto da Wikipedia sob licença CC BY-SA; verifica sempre a fonte original antes de entregar.', 92, { ...body, size: 9, color: '0.4 0.42 0.4' }));
  }

  // Paginação simples por altura útil (A4, margens 48pt).
  const pages: PdfLine[][] = [];
  let page: PdfLine[] = [];
  let y = 640; // primeira página começa abaixo da capa
  for (const line of lines) {
    const need = line.spaceBefore + line.size * 1.45;
    if (y - need < 64 && page.length) { pages.push(page); page = []; y = 770; }
    page.push(line);
    y -= need;
  }
  if (page.length || !pages.length) pages.push(page);

  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 3 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  pages.forEach((pageLines, i) => {
    const contentId = pageIds[i] + 1;
    const ops: string[] = [];
    if (i === 0) {
      // Capa: faixa verde, título grande, subtítulo e data.
      ops.push('0.02 0.45 0.30 rg 0 668 595 174 re f');
      ops.push('0.10 0.75 0.50 rg 0 660 595 8 re f');
      let cy = 786;
      ops.push(`BT /F2 11 Tf 1 1 1 rg 48 ${cy} Td (SPACE MEMORY - PESQUISA COM FONTES) Tj ET`);
      cy -= 14;
      for (const titleLine of wrapStyled(report.title, 34, { size: 26, bold: true, color: '1 1 1', spaceBefore: 0, indent: 0 }).slice(0, 3)) {
        cy -= 32;
        ops.push(`BT /F2 26 Tf 1 1 1 rg 48 ${cy} Td (${pdfEscape(titleLine.text)}) Tj ET`);
      }
      cy -= 26;
      ops.push(`BT /F1 13 Tf 0.85 0.98 0.90 rg 48 ${cy} Td (${pdfEscape(report.subtitle)}) Tj ET`);
      cy -= 20;
      ops.push(`BT /F1 11 Tf 0.85 0.98 0.90 rg 48 ${cy} Td (${pdfEscape(`${report.dateLabel} - ${report.sources.length} fonte(s) consultadas`)}) Tj ET`);
    }
    let ly = i === 0 ? 640 : 770;
    for (const line of pageLines) {
      ly -= line.spaceBefore + line.size * 1.45;
      ops.push(`BT /${line.bold ? 'F2' : 'F1'} ${line.size} Tf ${line.color} rg ${48 + line.indent} ${Math.round(ly)} Td (${pdfEscape(line.text)}) Tj ET`);
    }
    ops.push(`BT /F1 9 Tf 0.45 0.47 0.45 rg 48 36 Td (${pdfEscape(`Space Memory - pesquisa com fontes - pagina ${i + 1} de ${pages.length}`)}) Tj ET`);
    const stream = ops.join('\n');
    objects[pageIds[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let i = 1; i < objects.length; i++) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objects.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
}

export function validateResearchPdf(): boolean {
  const parsed = parseResearchPdfRequest('cria um PDF para a escola sobre a fotossíntese');
  const normal = parseResearchPdfRequest('o que é a fotossíntese?');
  const sources = parseWikipediaResearch({
    query: { pages: { 1: { title: 'Fotossíntese', extract: 'A fotossíntese é o processo pelo qual as plantas produzem energia a partir da luz do sol, da água e do dióxido de carbono. É essencial para quase toda a vida na Terra e liberta oxigénio para a atmosfera.' } } },
  }, 'pt', '2026-12-17');
  const report = buildResearchReport({ topic: 'fotossíntese', purpose: 'escola', sources, date: new Date('2026-12-17T12:00:00') });
  const blob = createResearchPdfBlob(report);
  return parsed?.topic === 'fotossíntese' && parsed.purpose === 'escola' && normal === null
    && sources.length === 1 && sources[0].origin === 'Wikipedia PT'
    && report.sections.some((s) => s.heading === 'Pontos-chave')
    && report.sections.some((s) => s.heading === 'Sugestão de slides')
    && blob.type === 'application/pdf' && blob.size > 1200
    && researchPdfFileName('fotossíntese').startsWith('space-memory-pesquisa-fotossintese-');
}
