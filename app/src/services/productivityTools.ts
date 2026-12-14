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

function parseDue(text: string): string | undefined {
  const date = text.match(/\b(20\d{2})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (date) return `${date[1]}-${date[2]}-${date[3]}T${(date[4] || '09').padStart(2, '0')}:${date[5] || '00'}`;
  const time = text.match(/(?:às|as)\s*(\d{1,2})(?::(\d{2}))?/i);
  const base = new Date();
  if (/amanh[ãa]/i.test(text)) base.setDate(base.getDate() + 1);
  else if (!/hoje/i.test(text)) return undefined;
  base.setHours(Number(time?.[1] || 9), Number(time?.[2] || 0), 0, 0);
  const pad=(n:number)=>String(n).padStart(2,'0'); return `${base.getFullYear()}-${pad(base.getMonth()+1)}-${pad(base.getDate())}T${pad(base.getHours())}:${pad(base.getMinutes())}`;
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
  const due = parseDue(`${prompt} ${content}`);
  return items.map((text) => ({ text, due }));
}

export function extractAnswerChart(content: string): AnswerChart | null {
  const points: { label: string; value: number }[] = [];
  for (const line of content.replace(/```[\s\S]*?```/g, ' ').split(/\r?\n/)) {
    let label = ''; let raw = '';
    if (line.includes('|')) {
      const cells = line.split('|').map(clean).filter(Boolean);
      if (cells.length >= 2 && !/^[-: ]+$/.test(cells.join(''))) { label = cells[0]; raw = cells[cells.length - 1]; }
    } else {
      const m = line.match(/^\s*(?:[-*•]\s*)?([^:–—-]{2,48})\s*[:–—-]\s*([€$]?\s*-?\d+(?:[.,]\d+)?\s*%?)/);
      if (m) { label = clean(m[1]); raw = m[2]; }
    }
    const value = Number(raw.replace(/[€$%\s]/g, '').replace(',', '.'));
    if (label && Number.isFinite(value) && !/^(ano|data|total|fonte)$/i.test(label) && !points.some((p) => p.label === label)) {
      points.push({ label: clip(label, 42), value });
    }
    if (points.length >= 10) break;
  }
  return points.length >= 2 ? { title: 'Gráfico dos dados da resposta', points } : null;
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

export function createTasksIcs(title: string, tasks: AnswerTask[], whenLocal: string): Blob {
  const start = new Date(whenLocal);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const desc = tasks.map((t) => `- ${t.text}`).join('\\n');
  const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Space Memory//PT','BEGIN:VEVENT',
    `UID:${Date.now()}@space-memory`,`DTSTAMP:${fmt(new Date())}`,`DTSTART:${fmt(start)}`,`DTEND:${fmt(end)}`,
    `SUMMARY:${title.replace(/\n/g, ' ')}`,`DESCRIPTION:${desc}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
  return new Blob([ics], { type: 'text/calendar;charset=utf-8' });
}
