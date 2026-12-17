// chat-melhorias-v430: ações por mensagem, exportar, rascunho
// persistente, PDF/áudio honestos e acessibilidade do chat.
import type { ChatMessage, Conversation } from '../types/spaceMemory';

export function conversationToMarkdown(conv: Conversation): string {
  const lines = [`# ${conv.title || 'Conversa'}`, '', `_Exportado do Space Memory · ${new Date().toLocaleString('pt-PT')}_`, ''];
  for (const m of conv.messages) {
    lines.push(m.role === 'user' ? '## Tu' : '## Space Memory', '');
    if (m.pinned) lines.push('📌 _Mensagem fixada_', '');
    lines.push(m.content.trim(), '');
    if (m.generatedImage?.prompt) lines.push(`> Prompt usado: ${m.generatedImage.prompt}`, '');
    if (m.attachments?.length) lines.push(`_Anexos: ${m.attachments.map((a) => a.name).join(', ')}_`, '');
    if (m.sources?.length) { lines.push('Fontes:'); m.sources.forEach((s, i) => lines.push(`${i + 1}. [${s.title}](${s.url})`)); lines.push(''); }
  }
  return lines.join('\n');
}

export async function shareOrCopyText(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) { await navigator.share({ title, text }); return 'shared'; }
  } catch { /* cancelado ou sem suporte: tenta copiar */ }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}

export function speakText430(text: string): boolean {
  try {
    if (!('speechSynthesis' in window)) return false;
    window.speechSynthesis.cancel();
    const clean = text.replace(/```[\s\S]*?```/g, ' código omitido. ').replace(/[#>*_`|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 4000);
    if (!clean) return false;
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'pt-PT';
    const voice = window.speechSynthesis.getVoices().find((v) => /^pt[-_]PT/i.test(v.lang)) || window.speechSynthesis.getVoices().find((v) => /^pt/i.test(v.lang));
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}
export function stopSpeaking430() { try { window.speechSynthesis?.cancel(); } catch { /* sem voz */ } }

// PDF: extração básica de texto (streams FlateDecode + Tj/TJ).
// Honesto: PDF digitalizado/sem texto devolve '' e a app diz isso.
export async function extractPdfText(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const raw = new TextDecoder('latin1').decode(buf);
  const chunks: string[] = [];
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m: RegExpExecArray | null;
  const collect = (s: string) => {
    const tj = s.match(/\((?:\\.|[^()\\])*\)\s*Tj/g) || [];
    for (const t of tj) chunks.push(t.slice(1, t.lastIndexOf(')')).replace(/\\([()\\])/g, '$1'));
    const tjArr = s.match(/\[(?:[^\]])*\]\s*TJ/g) || [];
    for (const a of tjArr) {
      const parts = a.match(/\((?:\\.|[^()\\])*\)/g) || [];
      chunks.push(parts.map((p) => p.slice(1, -1).replace(/\\([()\\])/g, '$1')).join(''));
    }
  };
  while ((m = streamRe.exec(raw)) !== null) {
    const body = m[1];
    if (/Tj|TJ/.test(body)) { collect(body); continue; }
    try {
      const bytes = new Uint8Array(body.length);
      for (let i = 0; i < body.length; i++) bytes[i] = body.charCodeAt(i) & 0xff;
      const ds = new DecompressionStream('deflate');
      const text = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).text();
      if (/Tj|TJ/.test(text)) collect(text);
    } catch { /* stream não comprimido ou imagem */ }
    if (chunks.join(' ').length > 200_000) break;
  }
  return chunks.join(' ').replace(/\s+/g, ' ').trim().slice(0, 200_000);
}

const DRAFT_PREFIX = 'sm-chat-draft-v430:';
export function loadDraft430(key: string): { input: string; quoted?: ChatMessage['quote'] } | null {
  try { const v = localStorage.getItem(DRAFT_PREFIX + key); return v ? JSON.parse(v) : null; } catch { return null; }
}
export function saveDraft430(key: string, input: string, quoted?: ChatMessage['quote']) {
  try {
    if (!input.trim() && !quoted) localStorage.removeItem(DRAFT_PREFIX + key);
    else localStorage.setItem(DRAFT_PREFIX + key, JSON.stringify({ input: input.slice(0, 20000), quoted }));
  } catch { /* armazenamento cheio/indisponível */ }
}

export interface ChatA11y { largeText: boolean; highContrast: boolean }
const A11Y_KEY = 'sm-chat-a11y-v430';
export function loadA11y430(): ChatA11y {
  try { return { largeText: false, highContrast: false, ...JSON.parse(localStorage.getItem(A11Y_KEY) || '{}') }; }
  catch { return { largeText: false, highContrast: false }; }
}
export function saveA11y430(v: ChatA11y) { try { localStorage.setItem(A11Y_KEY, JSON.stringify(v)); } catch { /* ok */ } }

export function validateChatV430(): boolean {
  const md = conversationToMarkdown({ id: 'c', title: 'T', createdAt: 0, updatedAt: 0, messages: [{ id: 'm', role: 'user', content: 'olá', createdAt: 0, pinned: true }] });
  return md.includes('# T') && md.includes('📌') && md.includes('olá');
}
