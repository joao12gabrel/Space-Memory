// texto-design-v440: ortografia garantida — imagem limpa gerada pelo
// modelo, texto composto por código (canvas) com design tipo Canva.
// O modelo nunca escreve letras; quem escreve é a ferramenta.
export type TextDesignStyle = 'editorial' | 'elegante' | 'moderno';
export interface TextDesignRequest { title: string; subtitle?: string; style: TextDesignStyle; cleanPromptSuffix: string; color?: string } // texto-so-pedido-v467

const QUOTED = /[«“"']([^«»“”"']{2,90})[»”"']/;
export function parseTextDesignRequest(text: string): TextDesignRequest | null {
  const t = text.trim();
  const wantsDesign = /(com (o )?texto|com (a )?frase|com design|cartaz|poster|t[íi]tulo|escreve|letra|canva)/i.test(t);
  if (!wantsDesign) return null;
  let title = '';
  const q = t.match(QUOTED);
  if (q) title = q[1].trim();
  if (!title) {
    const m = t.match(/(?:texto|frase|t[íi]tulo)\s*[:\-]?\s+(.+)$/i);
    if (m) title = m[1].replace(/[.!?]+$/, '').trim();
  }
  // texto-so-pedido-v467: «BOM DIA em letras amarelas» — o texto
  // composto é só «BOM DIA»; cor/estilo das letras é instrução de
  // design, nunca texto visível a mais (teste real v466).
  const colorMatch = t.match(/\b(?:letras?|texto)\s+(amarel[oa]s?|vermelh[oa]s?|azuis|azul|verdes?|branc[oa]s?|pret[oa]s?|dourad[oa]s?|rosa|rox[oa]s?|laranja)\b/i)
    || t.match(/\bem\s+(amarel[oa]|vermelh[oa]|azul|verde|branc[oa]|pret[oa]|dourad[oa]|rosa|rox[oa]|laranja)\b/i);
  const colorWord = (colorMatch?.[1] || '').toLowerCase();
  const color = /amarel/.test(colorWord) ? '#facc15' : /vermelh/.test(colorWord) ? '#ef4444'
    : /azul|azuis/.test(colorWord) ? '#38bdf8' : /verde/.test(colorWord) ? '#4ade80'
    : /pret/.test(colorWord) ? '#111111' : /dourad/.test(colorWord) ? '#e8c476'
    : /rosa/.test(colorWord) ? '#f9a8d4' : /rox/.test(colorWord) ? '#c084fc'
    : /laranja/.test(colorWord) ? '#fb923c' : undefined;
  title = title
    .replace(/\s+em\s+letras?\s+\w+.*$/i, '')
    .replace(/\s+com\s+letras?\s+\w+.*$/i, '')
    .replace(/\s+em\s+(amarel[oa]|vermelh[oa]|azul|verde|branc[oa]|pret[oa]|dourad[oa]|rosa|rox[oa]|laranja)\b.*$/i, '')
    .replace(/[.!?]+$/, '').trim();
  if (!title || title.length < 2) return null;
  const parts = title.split(/\s*[|—-]\s+/);
  const style: TextDesignStyle = /(elegante|cl[áa]ssico|serif)/i.test(t) ? 'elegante'
    : /(moderno|minimal|negrito)/i.test(t) ? 'moderno' : 'editorial';
  return { title: parts[0].slice(0, 90), subtitle: parts[1]?.slice(0, 90), style, color,
    cleanPromptSuffix: ', clean composition with calm empty space in the lower third for typography, absolutely no text, no letters, no words, no watermark, no logo' };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/); const lines: string[] = []; let cur = '';
  for (const w of words) { const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur); return lines.slice(0, 3);
}

export async function composeTextDesign(imageUrl: string, req: TextDesignRequest): Promise<string> {
  const img = new Image(); img.crossOrigin = 'anonymous';
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('imagem')); img.src = imageUrl; });
  const W = img.naturalWidth || 1024, H = img.naturalHeight || 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); if (!ctx) throw new Error('canvas');
  ctx.drawImage(img, 0, 0, W, H);
  const grad = ctx.createLinearGradient(0, H * 0.52, 0, H);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = grad; ctx.fillRect(0, H * 0.52, W, H * 0.48);
  // moldura fina
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(2, W * 0.003);
  const m = W * 0.035; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m);
  ctx.textAlign = 'center'; ctx.fillStyle = req.color || '#fff'; // texto-so-pedido-v467 cor pedida
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = W * 0.012;
  const font = req.style === 'elegante' ? `italic 600 ${W * 0.062}px Georgia, 'Times New Roman', serif`
    : req.style === 'moderno' ? `800 ${W * 0.058}px system-ui, sans-serif`
    : `600 ${W * 0.06}px Georgia, serif`;
  ctx.font = font;
  const title = req.style === 'moderno' ? req.title.toUpperCase() : req.title;
  const lines = wrap(ctx, title, W * 0.84);
  const lh = W * 0.075; let y = H - H * 0.16 - (lines.length - 1) * lh;
  for (const line of lines) { ctx.fillText(line, W / 2, y); y += lh; }
  // linha decorativa com losango
  const ly = y - lh * 0.45; ctx.shadowBlur = 0;
  ctx.strokeStyle = '#e8c476'; ctx.lineWidth = Math.max(2, W * 0.0035);
  ctx.beginPath(); ctx.moveTo(W * 0.36, ly); ctx.lineTo(W * 0.47, ly);
  ctx.moveTo(W * 0.53, ly); ctx.lineTo(W * 0.64, ly); ctx.stroke();
  ctx.save(); ctx.translate(W / 2, ly); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#e8c476'; const d = W * 0.011; ctx.fillRect(-d / 2, -d / 2, d, d); ctx.restore();
  if (req.subtitle) { ctx.font = `500 ${W * 0.03}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillText(req.subtitle, W / 2, ly + W * 0.055); }
  return c.toDataURL('image/jpeg', 0.92);
}
export function validateTextDesignV440(): boolean {
  const a = parseTextDesignRequest('cria uma imagem de Lisboa com o texto «Lisboa ao entardecer»');
  const b = parseTextDesignRequest('cria um gato');
  const c = parseTextDesignRequest('cria uma imagem de um cartaz de café com o texto BOM DIA em letras amarelas');
  return !!a && a.title === 'Lisboa ao entardecer' && b === null
    && !!c && c.title === 'BOM DIA' && c.color === '#facc15'; // texto-so-pedido-v467
}
