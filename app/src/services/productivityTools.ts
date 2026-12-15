import type { TutorialSuggestion, AnswerTask, AnswerChart, WebSource } from '../types/spaceMemory';

// v105/v106: ferramentas práticas no browser, sem dependências pagas.
// Tutoriais são links de pesquisa pública (não vídeos verificados um a um),
// checklist/gráfico derivam da resposta e o PDF é gerado localmente.
const clean = (s: string) => s.replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function buildTutorialSuggestions(prompt: string, content: string): TutorialSuggestion[] {
  const relevant = /como (fazer|criar|usar|configurar|aprender)|tutorial|passo a passo|aprender|c[óo]digo|programa|design|fotograf|v[íi]deo|marketing|treino|receita|consert|instalar|configurar|```/i.test(`${prompt} ${content}`);
  if (!relevant) return [];
  const topic = clip(clean(prompt)
    .replace(/^(como (posso|faço|fazer|criar|usar)|cria|faz|ensina-me a|quero aprender a|tutorial de)\s+/i, ''), 90) || 'tutorial';
  const q = encodeURIComponent(`${topic} tutorial português`);
  const raw = encodeURIComponent(topic);
  return [
    { kind: 'youtube', label: 'YouTube tutoriais', url: `https://www.youtube.com/results?search_query=${q}` },
    { kind: 'tiktok', label: 'TikTok', url: `https://www.tiktok.com/search?q=${raw}` },
    { kind: 'instagram', label: 'Instagram', url: `https://www.instagram.com/explore/search/keyword/?q=${raw}` },
    { kind: 'web', label: 'Vídeos na web', url: `https://www.google.com/search?tbm=vid&q=${q}` },
  ];
}

export function isValidLocalDateTime(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec((value || '').trim());
  if (!m) return false;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  if (h > 23 || mi > 59) return false;
  const dt = new Date(y, mo - 1, d, h, mi);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d && dt.getHours() === h && dt.getMinutes() === mi;
}
export function toLocalDateTimeValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function parseDue(text: string): string | undefined {
  const date = text.match(/\b(20\d{2})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (date) {
    const value = `${date[1]}-${date[2]}-${date[3]}T${(date[4] || '09').padStart(2, '0')}:${date[5] || '00'}`;
    return isValidLocalDateTime(value) ? value : undefined;
  }
  const time = text.match(/(?:às|as)\s*(\d{1,2})(?::(\d{2}))?/i);
  if (time && (Number(time[1]) > 23 || Number(time[2] || 0) > 59)) return undefined;
  const base = new Date();
  if (/amanh[ãa]/i.test(text)) base.setDate(base.getDate() + 1);
  else if (!/hoje/i.test(text)) return undefined;
  base.setHours(Number(time?.[1] || 9), Number(time?.[2] || 0), 0, 0);
  return toLocalDateTimeValue(base);
}

export function extractAnswerTasks(prompt: string, content: string): AnswerTask[] {
  const wanted = /tarefa|checklist|lista|plano|agenda|agendar|cronograma|passos|pr[óo]ximo passo|organiza/i.test(prompt)
    || /(^|\n)\s*(#{1,3}\s*)?(passos|checklist|tarefas|pr[óo]ximos passos)\b/i.test(content);
  if (!wanted) return [];
  const withoutCode = content.replace(/```[\s\S]*?```/g, ' ');
  const items: string[] = [];
  for (const line of withoutCode.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:[-*•]\s*(?:\[[ xX]\]\s*)?|\d+[.)]\s+)(.+)$/);
    if (!m) continue;
    const text = clip(clean(m[1]), 180);
    if (text.length >= 4 && !items.includes(text)) items.push(text);
    if (items.length >= 10) break;
  }
  const fallbackDue = parseDue(prompt);
  return items.map((text) => ({ text, due: parseDue(text) || fallbackDue }));
}

// v118: gráfico SÓ com dados reais. CSS/HTML/JS (ex.: margin: 0; height: 100%)
// nunca é dado: removemos blocos de código com e sem cerca, <style>/<script>
// e rejeitamos rótulos de código. Sem tabela de dados ou série rótulo:valor
// consistente, não há gráfico — mesmo que a resposta tenha muitos números.
const CODE_LABEL = /^(margin|padding|height|width|gap|outline|border|color|background|font|display|position|top|left|right|bottom|flex|grid|const|let|var|function|return|import|meta|charset|viewport|title|body|html|head|style|script|div|span|button|input|box-sizing|user-select|touch-action|align-items|justify-content|text-align|line-height|opacity|transform|transition|overflow|cursor|z-index|max-width|min-height|border-radius|font-size|font-weight|font-family)$/i;

export function stripCodeForData(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<!doctype html[\s\S]*?(?:<\/html>|$)/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .split(/\n---\n/)[0];
}

function isDataLabel(label: string): boolean {
  if (!label || label.length < 2 || label.length > 42) return false;
  if (CODE_LABEL.test(label.trim())) return false;
  if (/[<>{}();=]|::|\b(?:px|rem|em|vh|vw|charset|utf-8)\b/i.test(label)) return false;
  if (!/[a-zà-ÿ]/i.test(label)) return false;
  if (/^(ano|data|total|fonte|valor|quantidade)$/i.test(label.trim())) return false;
  return true;
}

export function extractAnswerChart(content: string, prompt = ''): AnswerChart | null {
  const text = stripCodeForData(content);
  // Resposta de código sem pedido de dados/gráfico: nunca inventar gráfico.
  const codeAnswer = /```|<!doctype html|<html[\s>]/i.test(content);
  const wantsData = /gr[áa]fico|dados|estat[íi]stica|compara|evolu[çc][ãa]o|vendas|valores|percentag/i.test(prompt);
  if (codeAnswer && !wantsData) return null;

  // 1) Tabela Markdown de dados: cabeçalho + separador + linhas numéricas.
  const lines = text.split(/\r?\n/);
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!lines[i].includes('|')) continue;
    const sep = lines[i + 1].split('|').map((c) => c.trim()).filter(Boolean);
    if (!sep.length || !sep.every((c) => /^:?-{3,}:?$/.test(c))) continue;
    const points: { label: string; value: number }[] = [];
    for (let j = i + 2; j < lines.length && lines[j].includes('|'); j++) {
      const cells = lines[j].split('|').map(clean).filter(Boolean);
      if (cells.length < 2) continue;
      const value = Number(cells[cells.length - 1].replace(/[€$%\s]/g, '').replace(',', '.'));
      if (isDataLabel(cells[0]) && Number.isFinite(value) && !points.some((p) => p.label === cells[0])) {
        points.push({ label: clip(cells[0], 42), value });
      }
      if (points.length >= 10) break;
    }
    if (points.length >= 2) return { title: 'Gráfico dos dados da resposta', points };
  }

  // 2) Série explícita "Rótulo: valor" — pelo menos 3 pontos consistentes,
  // sem ponto e vírgula de CSS e sem unidades de código (px/rem/% de layout).
  const points: { label: string; value: number }[] = [];
  for (const line of lines) {
    if (/[;{}]/.test(line)) continue;
    const m = line.match(/^\s*(?:[-*•]\s*)?([^:–—-]{2,42})\s*[:–—-]\s*([€$]?\s*-?\d+(?:[.,]\d+)?)\s*(%|€|\$|kg|km|unidades?|pessoas?|vendas?)?\s*\.?\s*$/i);
    if (!m) continue;
    const label = clean(m[1]);
    const value = Number(m[2].replace(/[€$\s]/g, '').replace(',', '.'));
    if (isDataLabel(label) && Number.isFinite(value) && !points.some((p) => p.label === label)) {
      points.push({ label: clip(label, 42), value });
    }
    if (points.length >= 10) break;
  }
  return points.length >= 3 ? { title: 'Gráfico dos dados da resposta', points } : null;
}

function pdfEscape(s: string): string {
  const latin = s.replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/•/g, '-').replace(/✅/g, '[OK]').replace(/❌/g, '[X]').replace(/[^\x00-\xff]/g, '?');
  return latin.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
function wrap(text: string, width = 92): string[] {
  const out: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const words = clean(paragraph).split(' ').filter(Boolean);
    if (!words.length) { out.push(''); continue; }
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > width) { out.push(line); line = word; }
      else line = `${line} ${word}`.trim();
    }
    if (line) out.push(line);
  }
  return out;
}

export function createAnswerPdfBlob(params: {
  title: string; content: string; sources?: WebSource[]; tasks?: AnswerTask[];
}): Blob {
  const lines = [
    ...wrap(params.title, 72), '',
    ...wrap(params.content.replace(/```(\w*)\n/g, '\nCódigo $1:\n').replace(/```/g, '')),
  ];
  if (params.tasks?.length) lines.push('', 'Checklist', ...params.tasks.flatMap((t) => wrap(`[ ] ${t.text}`)));
  if (params.sources?.length) lines.push('', 'Fontes', ...params.sources.flatMap((s, i) => wrap(`[${i + 1}] ${s.title} — ${s.url}`)));
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += 46) pages.push(lines.slice(i, i + 46));
  if (!pages.length) pages.push(['Space Memory']);

  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 3 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  pages.forEach((page, i) => {
    const contentId = pageIds[i] + 1;
    const stream = ['BT /F1 11 Tf 48 800 Td 15 TL', ...page.map((line, j) =>
      `${j ? 'T* ' : ''}(${pdfEscape(line || ' ')}) Tj`), 'ET'].join('\n');
    objects[pageIds[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> >> >> /Contents ${contentId} 0 R >>`;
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
  // WinAnsi/latin1 bytes preservam acentos portugueses comuns.
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}
function icsFold(line: string): string {
  // RFC 5545: linhas <= 75 octetos, continuação com espaço inicial.
  const out: string[] = [];
  let rest = line;
  while (new TextEncoder().encode(rest).length > 75) {
    let cut = 70;
    while (cut > 0 && new TextEncoder().encode(rest.slice(0, cut)).length > 74) cut--;
    out.push(rest.slice(0, cut));
    rest = ` ${rest.slice(cut)}`;
  }
  out.push(rest);
  return out.join('\r\n');
}
export function createTasksIcs(title: string, tasks: AnswerTask[], whenLocal: string): Blob {
  if (!isValidLocalDateTime(whenLocal)) throw new RangeError('Data/hora inválida para agendar. Escolhe uma data real.');
  const start = new Date(whenLocal); // datetime-local = hora local do telemóvel
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const desc = tasks.map((t) => `- ${t.text}`).join('\n');
  const uid = `sm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@space-memory`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Space Memory//PT', 'BEGIN:VEVENT',
    `UID:${uid}`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
    `SUMMARY:${icsEscape(title)}`, `DESCRIPTION:${icsEscape(desc)}`, 'END:VEVENT', 'END:VCALENDAR'];
  return new Blob([lines.map(icsFold).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
}
