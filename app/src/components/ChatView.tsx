import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Code2,
  ExternalLink,
  FileText,
  Film,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  Lightbulb,
  Mic,
  MicOff,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Minus,
  ThumbsDown,
  ThumbsUp,
  X,
  Youtube,
  Zap,
  ShieldCheck,
  TriangleAlert,
  Handshake,
  ChevronDown,
  ChevronUp,
  MoreVertical,
  MessageSquarePlus,
  Trash2,
} from 'lucide-react';
import { transcribeAudioWithGroq } from '../services/aiRouter';
import { buildAnswerQuality } from '../services/answerQuality';
import { isChatErrorContent, stripToolCallLeaks } from '../services/chatSanitize';
import { buildPromptSuggestions } from '../services/promptSuggestions';
import { analyzeLocalVideoFile, getSessionVideoUrl } from '../services/webReader';
import { ChatAttachment, ChatMessage, Conversation, GalleryItem, Project, ReasoningMode, WebPreviewItem } from '../types/spaceMemory';
import { galleryItemLabel, normText } from '../services/chatGalleryTasks'; // chat-galeria-tarefas-v175
import { CodeBlockCard } from './CodeBlockCard';
import { ProductivityPanel } from './ProductivityPanel';
import { ResearchPdfModal } from './ResearchPdfModal'; // pdf-pesquisa-fontes-v410
import { parseResearchPdfRequest, type ResearchPurpose } from '../services/researchPdf'; // pdf-pesquisa-fontes-v410
import { getChatImageEngine, setChatImageEngine, nextChatImageEngine, CHAT_IMAGE_ENGINE_LABEL, type ChatImageEngine } from '../services/chatImageEngine'; // tres-modos-imagem-v417
import { getFluxQuota, FLUX_QUOTA_EVENT } from '../services/cloudflareImage'; // contador-flux-restantes-v425
import { buildImagePromptV467, parseChatSdRequest } from '../services/imageStudioSd'; // traduzir-prompt-v467 botão visível PT->EN
import { buildIdentityPrompt, isIdentityRequest } from '../services/identityPreserveV470'; // identidade-preservada-v470
import { loadCharacters, expandCharacterMentions, applyCharacterFragment, CHARACTERS_EVENT } from '../services/charactersV475'; // personagens-opsis-leve-v475
import { LinkVideoModal } from './LinkVideoModal';
import { Mascot } from './Mascot';
import BeforeAfterCompare, { ExactDownloadButtons } from './BeforeAfterCompare'; // antes-depois-download-exato-v182
import { ChatAudioCard } from './ChatAudioCard'; // chat-audio-v478
import { ChatVideoCard } from './ChatVideoCard'; // chat-video-estudio-v478
import { appendTimedStep, formatTaskSeconds, recordTaskEfficiency, stepSeconds, type TimedStep } from '../services/taskSteps'; // v193+v246 tempo por passo
import { MESSAGE_PHASES, parseMarkdownLink, phaseForStatus, phaseIndex, safeMessageText, trimUrlPunctuation } from '../services/messageFlow'; // fluxo-mensagem-formatacao-sem-fugas-v240
import { isDefaultProject, PROJECT_ICON_CHOICES, type ProjectSuggestion } from '../services/projectAuto'; // chat-limpo-projeto-automatico-v208 projetos-so-quando-existem-icone-v210
import { inspectUpload } from '../services/uploadGuard';
import { chatHeaderLabels } from '../services/designSystem';
import { conversationTitleEverywhere } from '../services/mobileUx'; // ux-telemovel-ecra-pequeno-v349
import { conversationSearchHits, stepSearchHit, highlightSegments, sendButtonState, internetButtonLabel } from '../services/uxStepFixes'; // lista-ux-teste-passo-v343 // v337 cabecalho claro // bloqueio-apk-executaveis-uploads-sandbox-v244
import { abDatasetJsonl, abPreferenceNote, loadAbChoices } from '../services/chatAb'; // chat-ab-dual-v409 ab-automatico-v417 sem botão
import { conversationToMarkdown, shareOrCopyText, speakText430, stopSpeaking430, extractPdfText, loadDraft430, saveDraft430, loadA11y430, saveA11y430, type ChatA11y } from '../services/chatV430'; // chat-melhorias-v430

interface ChatViewProps {
  userName: string;
  groqKey: string;
  projects: Project[];
  gallery: GalleryItem[]; // chat-galeria-tarefas-v175: @foto no compositor
  activeProject: Project;
  activeConversation: Conversation;
  activeRulesCount: number;
  lessonsCount: number;
  memoryFactsCount: number;
  webSearchEnabled: boolean;
  reasoningMode: ReasoningMode;
  onReasoningModeChange: (mode: ReasoningMode) => void;
  isThinking: boolean;
  thinkingStatus?: string;
  streamingMessage?: { content: string; providerLabel: string } | null;
  onToggleWebSearch: () => void;
  onStopThinking: () => void;
  onForceLocalNow?: () => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onUpdateProjectIcon?: (id: string, icon: string) => void;
  onSelectConversation: (convId: string) => void;
  onCreateConversation: (title?: string) => void;
  onRenameConversation: (convId: string, title: string) => void;
  onDeleteConversation: (convId: string) => void;
  onOpenGalleryImage: (imageId: string, projectId: string) => void;
  onOpenProjectImages: (projectId: string) => void;
  onEditGalleryImage: (imageId: string) => void;
  onSaveChatImage?: (msg: ChatMessage, candidateId: string, open: 'none' | 'gallery' | 'editor') => void; // v339
  onSendMessage: (text: string, attachments: ChatAttachment[], quote?: ChatMessage['quote']) => void;
  onSubmitFeedback: (messageId: string, vote: 'up' | 'mid' | 'down', note?: string) => void;
  onAbChoice?: (messageId: string, winner: 'single' | 'dual') => void; // chat-ab-dual-v409
  onBranchConversation?: (upToMessageId: string) => void; // chat-melhorias-v430
  onEditResend?: (messageId: string, text: string, attachments: ChatAttachment[], quote?: ChatMessage['quote']) => void; // chat-melhorias-v430
  onTogglePinMessage?: (messageId: string) => void; // chat-melhorias-v430
  projectSuggestion?: ProjectSuggestion | null; // v208
  onAcceptProjectSuggestion?: () => void;
  onDismissProjectSuggestion?: () => void;
}

interface ParsedSegment {
  type: 'text' | 'code';
  content: string;
  language?: string;
}

function parseMessageSegments(content: string, allowUnclosedCode = false): ParsedSegment[] {
  const segments: ParsedSegment[] = [];
  const raw = content || '';
  // v118: HTML completo SEM cerca (modelo esqueceu ```) também é código:
  // entra no cartão Copiar/Editar/Testar em vez de texto cru na conversa
  // (era isso que fazia aparecer gráfico/PDF/confiança web no código).
  if (!raw.includes('```')) {
    const htmlMatch = raw.match(/<!doctype html[\s\S]*?(?:<\/html>|$)/i) || raw.match(/<html[\s>][\s\S]*?(?:<\/html>|$)/i);
    if (htmlMatch && htmlMatch.index !== undefined && htmlMatch[0].length > 80) {
      const before = raw.slice(0, htmlMatch.index).trim();
      const after = raw.slice(htmlMatch.index + htmlMatch[0].length).trim();
      if (before) segments.push({ type: 'text', content: before });
      segments.push({ type: 'code', language: 'html', content: htmlMatch[0].trim() });
      if (after) segments.push({ type: 'text', content: after });
      return segments;
    }
  }
  const regex = /```([a-zA-Z0-9_-]*)[ \t]*\r?\n([\s\S]*?)(?:```|$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const before = raw.slice(lastIndex, match.index).trim();
      if (before) segments.push({ type: 'text', content: before });
    }
    const codeContent = match[2] ? match[2].replace(/\r?\n$/, '') : '';
    if (codeContent) {
      segments.push({
        type: 'code',
        language: match[1] || 'txt',
        content: codeContent,
      });
    }
    lastIndex = regex.lastIndex;
    if (match[0].endsWith('```')) {
      // fechado corretamente
    } else {
      break;
    }
  }

  if (lastIndex < raw.length) {
    const rest = raw.slice(lastIndex).trim();
    if (rest) {
      // Se ainda contiver um bloco de código pendente no final
      const openFence = rest.match(/```([a-zA-Z0-9_-]*)[ \t]*\r?\n([\s\S]*)$/);
      if (openFence && openFence.index !== undefined) {
        const before = rest.slice(0, openFence.index).trim();
        if (before) segments.push({ type: 'text', content: before });
        segments.push({
          type: 'code',
          language: openFence[1] || 'txt',
          content: openFence[2].replace(/\r?\n$/, ''),
        });
      } else {
        segments.push({ type: 'text', content: rest });
      }
    }
  }

  return segments.length > 0 ? segments : [{ type: 'text', content: raw }];
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = safeMessageText(text).split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*|_[^_]+_|`[^`]+`|https?:\/\/[^\s)]+|\[\d+\])/g); // v240
  return tokens.map((tok, i) => {
    const mdLink = parseMarkdownLink(tok);
    if (mdLink) return <a key={i} href={mdLink.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="text-sky-300 underline underline-offset-2 decoration-sky-400/50 break-words">{mdLink.label}</a>;
    if ((tok.startsWith('**') || tok.startsWith('__')) && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('~~') && tok.endsWith('~~') && tok.length > 4) return <s key={i} className="text-zinc-400">{tok.slice(2,-2)}</s>;
    if (((tok.startsWith('*') && !tok.startsWith('**')) || (tok.startsWith('_') && !tok.startsWith('__'))) && tok.length > 2) {
      return <em key={i} className="text-zinc-200">{tok.slice(1, -1)}</em>;
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md bg-white/8 text-emerald-300 font-mono text-[13px]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (/^\[\d+\]$/.test(tok)) {
      return <sup key={i} className="ml-0.5 px-1 py-px rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold align-super">{tok.slice(1,-1)}</sup>;
    }
    if (/^https?:\/\//.test(tok)) {
      const { url, tail } = trimUrlPunctuation(tok);
      return <React.Fragment key={i}><a href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="text-sky-400 underline underline-offset-2 break-all">{url}</a>{tail}</React.Fragment>;
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function splitTableRow(line: string): string[] {
  return line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
}
function isTableSeparator(line: string): boolean {
  const cells = splitTableRow(line);
  return cells.length > 1 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

// copiar-prompt-chat-v428: tocar no bloco do prompt copia; botão
// Copiar prompt; selecionar só parte do texto continua a funcionar
// (clique só copia se não houver seleção ativa).
export async function copyText428(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch { return false; }
  }
}
const PromptCopyBlock: React.FC<{ prompt: string }> = ({ prompt }) => {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => { if (await copyText428(prompt)) { setCopied(true); window.setTimeout(() => setCopied(false), 1800); } };
  return (
    <div data-copy-prompt="copiar-prompt-chat-v428" role="button" tabIndex={0} aria-label="Prompt — toca para copiar"
      onClick={() => { if (!window.getSelection()?.toString()) void copy(); }}
      onKeyDown={(e) => { if (e.key === 'Enter') void copy(); }}
      className="my-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/8 px-3.5 py-3 cursor-pointer select-text">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-black uppercase tracking-wide text-emerald-300">Prompt</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); void copy(); }} className="min-h-[40px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-black select-none">{copied ? '✓ Copiado' : '📋 Copiar prompt'}</button>
      </div>
      <p className="text-[14px] leading-relaxed text-emerald-100 font-mono break-words select-text">{prompt}</p>
      <p className="mt-1 text-[10px] text-zinc-500 select-none">{copied ? '✓ Copiado para a área de transferência' : 'Toca no bloco para copiar · pressiona para selecionar só parte'}</p>
    </div>
  );
};

const RichMarkdownBlock: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let listBuffer: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listBuffer) return;
    if (listBuffer.ordered) {
      nodes.push(
        <ol key={`${keyPrefix}_ol`} className="space-y-1.5 my-2">
          {listBuffer.items.map((item, idx) => (
            <li key={idx} className="flex gap-2.5 leading-relaxed text-[15px] text-zinc-100">
              <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center justify-center">{idx + 1}</span>
              <span className="min-w-0">{renderInlineMarkdown(item)}</span>
            </li>
          ))}
        </ol>
      );
    } else {
      nodes.push(
        <ul key={`${keyPrefix}_ul`} className="space-y-1.5 my-2">
          {listBuffer.items.map((item, idx) => (
            <li key={idx} className="flex gap-2.5 leading-relaxed text-[15px] text-zinc-100">
              <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center justify-center">{/^\[[xX]\]\s/.test(item) ? '✓' : /^\[ \]\s/.test(item) ? '○' : '•'}</span>
              <span className={`min-w-0 ${/^\[[xX]\]\s/.test(item) ? 'text-zinc-400 line-through' : ''}`}>{renderInlineMarkdown(item.replace(/^\[[ xX]\]\s/, ''))}</span>
            </li>
          ))}
        </ul>
      );
    }
    listBuffer = null;
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty_${idx}`);
      continue;
    }

    // Tabela Markdown -> tabela profissional responsiva (nunca pipes crus).
    if (line.includes('|') && idx + 1 < lines.length && isTableSeparator(lines[idx + 1])) {
      flushList(`table_${idx}`);
      const headers = splitTableRow(line);
      const rows: string[][] = [];
      idx += 2;
      while (idx < lines.length && lines[idx].trim().includes('|')) { rows.push(splitTableRow(lines[idx])); idx++; }
      idx--;
      nodes.push(
        <figure key={`table_${idx}`} className="my-2.5 overflow-hidden rounded-2xl border border-white/10 bg-[#0a100d] shadow-lg shadow-black/30"><div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-[13px] leading-snug tabular-nums">
            <thead className="bg-emerald-500/12 text-emerald-200 uppercase tracking-wide text-[11px]"><tr>{headers.map((h, i) => <th key={i} className="px-3 py-2 font-semibold align-top">{renderInlineMarkdown(h)}</th>)}</tr></thead>
            <tbody>{rows.map((row, r) => <tr key={r} className={r % 2 ? 'bg-white/[0.025]' : ''}>{headers.map((_, c) => { const numeric = /^-?[\d.,]+\s*(%|€|\$|pts)?$/i.test((row[c] || '').trim()); return <td key={c} className={`px-3 py-2 align-top text-zinc-200 border-t border-white/5 ${numeric ? 'text-right font-semibold text-zinc-50 whitespace-nowrap' : ''}`}>{renderInlineMarkdown(row[c] || '')}</td>; })}</tr>)}</tbody>
          </table></div>
          {headers.length > 3 && <figcaption className="px-3 py-1.5 text-[10px] text-zinc-500 border-t border-white/5">Desliza para ver todas as colunas →</figcaption>}
        </figure>
      );
      continue;
    }
    if (/^(---+|___+|\*\*\*+)$/.test(line)) { flushList(`hr_${idx}`); nodes.push(<hr key={`hr_${idx}`} className="my-2 border-white/10" />); continue; }

    if (/^\*{0,2}prompt usado:?\*{0,2}\s*(.*)$/i.test(line)) {
      flushList(`prompt_${idx}`);
      const first = line.replace(/^\*{0,2}prompt usado:?\*{0,2}\s*/i, '').replace(/^`+|`+$/g, '').trim();
      const parts = first ? [first] : [];
      while (idx + 1 < lines.length && lines[idx + 1].trim()) { idx++; parts.push(lines[idx].trim().replace(/^`+|`+$/g, '')); }
      const promptText = parts.join(' ').replace(/\s{2,}/g, ' ').trim();
      if (promptText) nodes.push(<PromptCopyBlock key={`prompt_${idx}`} prompt={promptText} />);
      continue;
    }
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/); // v240
    if (headingMatch) {
      flushList(`h_${idx}`);
      const level = headingMatch[1].length;
      nodes.push(
        <p
          key={`h_${idx}`}
          className={`font-display font-bold text-white tracking-tight flex items-center gap-2 ${
            level === 1 ? 'text-[17px] mt-3' : level === 2 ? 'text-[15px] mt-2.5' : 'text-sm mt-2 text-emerald-200'
          }`}
        >
          {level <= 2 && <span className="w-1 h-4 rounded-full bg-emerald-400 shrink-0" aria-hidden />}{renderInlineMarkdown(headingMatch[2])}
        </p>
      );
      continue;
    }

    const ulMatch = line.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      if (listBuffer && listBuffer.ordered) flushList(`switch_${idx}`);
      if (!listBuffer) listBuffer = { ordered: false, items: [] };
      listBuffer.items.push(ulMatch[1]);
      continue;
    }

    const olMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      if (listBuffer && !listBuffer.ordered) flushList(`switch_${idx}`);
      if (!listBuffer) listBuffer = { ordered: true, items: [] };
      listBuffer.items.push(olMatch[1]);
      continue;
    }

    if (line.startsWith('> ')) {
      flushList(`q_${idx}`);
      nodes.push(<blockquote key={`q_${idx}`} className="my-2 rounded-r-2xl border-l-[3px] border-sky-400 bg-sky-500/8 px-3.5 py-2.5 text-[15px] leading-relaxed text-zinc-100">{renderInlineMarkdown(line.slice(2))}</blockquote>);
      continue;
    }
    flushList(`p_${idx}`);
    nodes.push(
      <p key={`p_${idx}`} className="text-[15px] leading-[1.65] text-zinc-100 break-words">
        {renderInlineMarkdown(line)}
      </p>
    );
  }

  flushList('end');
  return <div className="space-y-2">{nodes}</div>;
};


// v124: notas internas (Dual/sandbox) nunca são parágrafos longos na
// resposta — saem do texto e viram uma linha compacta expansível.
export interface AnswerMetaNote { kind: 'dual' | 'sandbox-ok' | 'sandbox-error'; text: string }
export function extractAnswerMeta(content: string): { clean: string; notes: AnswerMetaNote[] } {
  // Só o bloco final depois do último --- conta como notas da app;
  // texto do modelo a meio a dizer "🧪 sandbox sem erros" não forja selo.
  const raw = content || '';
  const sep = raw.lastIndexOf('\n---\n');
  if (sep < 0) return { clean: raw.trim(), notes: [] };
  const tail = raw.slice(sep + 5).trim();
  const lines = tail.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length || !lines.every((l) => /^(🤝|⚠️|🧪)\s/.test(l) || /^Dual (indisponível|:)/.test(l))) {
    return { clean: raw.trim(), notes: [] };
  }
  const notes = lines.map((l) => ({
    kind: (/ainda com erro/.test(l) ? 'sandbox-error' : /sandbox/.test(l) ? 'sandbox-ok' : 'dual') as AnswerMetaNote['kind'],
    text: l.replace(/^(🤝|⚠️|🧪)\s*/, ''),
  }));
  return { clean: raw.slice(0, sep).trim(), notes };
}
export function compactProviderLabel(label?: string): string {
  if (!label) return 'Space Memory';
  return label.replace(/\s*\(free\)/gi, '').replace(/crítico\/fusão\s*/gi, '').replace(/\s+/g, ' ').trim();
}

const STARTER_CARDS = [
  {
    title: 'Conversar',
    subtitle: 'Memória e contexto',
    prompt: 'Quem és tu e o que já aprendeste comigo?',
    icon: Sparkles,
    accent: 'text-emerald-400',
  },
  {
    title: 'Criar código',
    subtitle: 'HTML, Python ou JS',
    prompt: 'Cria uma página HTML simples com um contador interativo.',
    icon: Code2,
    accent: 'text-sky-400',
  },
  {
    title: 'Pesquisa com fontes',
    subtitle: 'Fontes com data',
    prompt: 'Pesquisa sobre inteligência artificial open source.',
    icon: Globe,
    accent: 'text-emerald-300',
  },
  {
    title: 'Definir uma regra',
    subtitle: 'Para próximas respostas',
    prompt: 'Quero que respondas sempre de forma direta e prática.',
    icon: Check,
    accent: 'text-sky-300',
  },
];

// banner-chat-galeria-v179: novidade a largura total por baixo dos 4 cartões
const CHAT_GALLERY_EXAMPLES = [
  { label: '📸 /myphotos', prompt: '/myphotos' },
  { label: '✒️ Trace da foto', prompt: '/trace' }, // cv-visivel-v482 anexa foto e escreve trace
  { label: '✨ Editar @foto', prompt: 'Quero editar uma imagem: aplica Animé a @foto e guarda na galeria.' },
  { label: '🌃 -fundo noite', prompt: '-fundo noite' },
  { label: '🌐 /search praia', prompt: '/search praia' },
  { label: '🎬 Criar vídeo', prompt: 'Faz um vídeo de um gato a dançar na rua' },
  { label: '🖼️ Imagem → Vídeo', prompt: 'Anima esta imagem: movimento suave de câmara' },
  { label: '🎞️ Biblioteca de vídeos', prompt: 'Onde ficam os vídeos gerados na app?' },
  { label: '❓ Como funciona?', prompt: '/ajuda' },
];

const QUICK_CHIPS = [
  { label: 'Quem és tu?', prompt: 'Quem és tu e o que guardas na memória?' },
  { label: 'Guardar regra', prompt: 'Prefiro exemplos práticos e passos curtos.' },
  { label: 'Script Python', prompt: 'Escreve um script Python para registar notas com data.' },
];

interface SpeechAlternativeLike {
  transcript?: string;
  confidence?: number;
}

interface SpeechResultLike {
  isFinal: boolean;
  length?: number;
  [index: number]: SpeechAlternativeLike | undefined;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: (event: {
    resultIndex: number;
    results: ArrayLike<SpeechResultLike>;
  }) => void;
  onerror: (e: { error?: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | undefined {
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition;
}

function normalizePtTranscript(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/\bespaço memory\b/gi, 'Space Memory')
    .trim();
}

function pickBestPtTranscript(result: SpeechResultLike): string {
  const count = Math.min(result.length ?? 1, 3);
  let bestText = result[0]?.transcript || '';
  let bestScore = -Infinity;

  for (let idx = 0; idx < count; idx++) {
    const alt = result[idx];
    const txt = (alt?.transcript || '').trim();
    if (!txt) continue;

    let score = typeof alt?.confidence === 'number' ? alt.confidence * 10 : 5 - idx * 0.4;
    if (/[áàâãéêíóôõúç]/i.test(txt)) score += 0.6;
    if (/\b(?:não|para|com|que|uma|isto|aqui|agora|fazer|imagem|código)\b/i.test(txt)) {
      score += 0.5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestText = txt;
    }
  }

  return normalizePtTranscript(bestText);
}

function smartAppendTranscript(prev: string, nextSegment: string): string {
  const clean = normalizePtTranscript(nextSegment);
  if (!clean) return prev;
  if (!prev.trim()) return clean;

  const prevWords = prev.trim().split(/\s+/);
  const nextWords = clean.split(/\s+/);

  // Evita repetição de frases quando o Android Chrome reinicia o reconhecimento após uma pausa
  const overlapMax = Math.min(4, prevWords.length, nextWords.length);
  let overlapCount = 0;
  for (let k = overlapMax; k >= 1; k--) {
    const tail = prevWords.slice(-k).join(' ').toLowerCase();
    const head = nextWords.slice(0, k).join(' ').toLowerCase();
    if (tail === head) {
      overlapCount = k;
      break;
    }
  }

  const trimmedSegment = nextWords.slice(overlapCount).join(' ');
  if (!trimmedSegment) return prev;

  const needsSpace = !/[\s\n]$/.test(prev) && !/^[,.!?;:]/.test(trimmedSegment);
  return `${prev}${needsSpace ? ' ' : ''}${trimmedSegment}`;
}

// chat-melhorias-v430: menu de ações por mensagem (sem clutter)
const MessageActions430: React.FC<{ msg: ChatMessage; disabled?: boolean; onEdit?: () => void; onRegenerate?: () => void; onBranch?: () => void; onTogglePin?: () => void }> = ({ msg, disabled, onEdit, onRegenerate, onBranch, onTogglePin }) => {
  const [open, setOpen] = React.useState(false);
  const [note, setNote] = React.useState('');
  const [speaking, setSpeaking] = React.useState(false);
  const item = "w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-2.5 disabled:opacity-40";
  const done = (t: string) => { setNote(t); window.setTimeout(() => { setNote(''); setOpen(false); }, 1400); };
  return (
    <span className="relative inline-flex" data-chat-actions="chat-melhorias-v430">
      <button type="button" aria-label="Ações da mensagem" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="min-h-[40px] min-w-[40px] rounded-lg text-zinc-500 hover:bg-white/8 hover:text-zinc-100 flex items-center justify-center"><MoreVertical className="w-4 h-4" /></button>
      {msg.pinned && <span className="self-center text-[11px]" aria-label="Mensagem fixada">📌</span>}
      {open && (<>
        <button type="button" aria-label="Fechar ações" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
        <span role="menu" aria-label="Ações da mensagem" className="absolute right-0 bottom-[calc(100%+4px)] z-50 w-[min(240px,calc(100vw-24px))] rounded-2xl border border-white/12 bg-[#0d1310] shadow-2xl shadow-black/70 p-1.5 block">
          <button type="button" role="menuitem" className={item} onClick={async () => done(await copyText428(msg.content) ? '✓ Copiado' : 'Não consegui copiar')}>📋 Copiar</button>
          <button type="button" role="menuitem" className={item} onClick={async () => { const r = await shareOrCopyText('Space Memory', msg.content); done(r === 'shared' ? '✓ Partilhado' : r === 'copied' ? '✓ Copiado para partilhar' : 'Não consegui partilhar'); }}>↗ Partilhar</button>
          {msg.role === 'assistant' && <button type="button" role="menuitem" className={item} onClick={() => { if (speaking) { stopSpeaking430(); setSpeaking(false); setOpen(false); } else if (speakText430(msg.content)) { setSpeaking(true); done('🔊 A ler em voz alta'); } else done('Voz indisponível neste navegador'); }}>{speaking ? '⏹ Parar de ouvir' : '🔊 Ouvir resposta'}</button>}
          <button type="button" role="menuitem" className={item} onClick={() => { onTogglePin?.(); done(msg.pinned ? '📌 Desfixada' : '📌 Fixada no topo'); }}>{msg.pinned ? '📌 Desfixar' : '📌 Fixar mensagem'}</button>
          {msg.role === 'user' && onEdit && <button type="button" role="menuitem" disabled={disabled} className={item} onClick={() => { setOpen(false); onEdit(); }}>✏️ Editar pergunta</button>}
          {msg.role === 'assistant' && onRegenerate && <button type="button" role="menuitem" disabled={disabled} className={item} onClick={() => { setOpen(false); onRegenerate(); }}>↻ Regenerar resposta</button>}
          {onBranch && <button type="button" role="menuitem" disabled={disabled} className={item} onClick={() => { setOpen(false); onBranch(); }}>🌿 Ramificar daqui</button>}
          {note && <span role="status" className="block px-3 py-1.5 text-xs font-bold text-emerald-300">{note}</span>}
        </span>
      </>)}
    </span>
  );
};

interface MemoMessageBubbleProps {
  msg: ChatMessage;
  inlineYoutubeIds: Record<string, boolean>;
  isFeedbackOpen: boolean;
  feedbackVote: 'up' | 'mid' | 'down' | null;
  feedbackNote: string;
  onPlayInlineYoutube: (previewId: string) => void;
  onOpenViewer: (item: WebPreviewItem, tab: 'visual' | 'text') => void;
  onOpenGalleryImage: (imageId: string, projectId: string) => void;
  onOpenProjectImages: (projectId: string) => void;
  onEditGalleryImage: (imageId: string) => void;
  onSaveChatImage?: (msg: ChatMessage, candidateId: string, open: 'none' | 'gallery' | 'editor') => void; // v339
  onStartFeedback: (msgId: string, vote: 'up' | 'mid' | 'down') => void;
  onAbChoice?: (messageId: string, winner: 'single' | 'dual') => void; // chat-ab-dual-v409
  onChangeFeedbackNote: (note: string) => void;
  onCancelFeedback: () => void;
  onSaveFeedback: (msgId: string, vote: 'up' | 'mid' | 'down', note?: string) => void;
  onQuoteMessage: (msg: ChatMessage) => void;
  onEditMessage430?: (msg: ChatMessage) => void;
  onRegenerate430?: (msg: ChatMessage) => void;
  onBranch430?: (msg: ChatMessage) => void;
  onTogglePin430?: (msg: ChatMessage) => void;
  onFollowUp: (text: string, msg: ChatMessage) => void;
  followUpDisabled: boolean;
  searchQuery?: string; // v343 destaque ocorrências
  searchActiveOccurrence?: number; // -1 nenhuma ativa nesta mensagem
  searchActive?: boolean;
}

const MemoMessageBubble: React.FC<MemoMessageBubbleProps> = React.memo(({
  msg,
  inlineYoutubeIds,
  isFeedbackOpen,
  feedbackVote,
  feedbackNote,
  onPlayInlineYoutube,
  onOpenViewer,
  onOpenGalleryImage,
  onOpenProjectImages,
  onEditGalleryImage,
  onSaveChatImage,
  onStartFeedback,
  onAbChoice,
  onChangeFeedbackNote,
  onCancelFeedback,
  onSaveFeedback,
  onQuoteMessage,
  onEditMessage430,
  onRegenerate430,
  onBranch430,
  onTogglePin430,
  onFollowUp,
  followUpDisabled,
  searchQuery = '',
  searchActiveOccurrence = -1,
  searchActive = false,
}) => {
  const isUser = msg.role === 'user';
  const meta = useMemo(() => (isUser ? { clean: msg.content, notes: [] as AnswerMetaNote[] } : extractAnswerMeta(stripToolCallLeaks(msg.content))), [isUser, msg.content]);
  const segments = useMemo(
    () => (isUser ? null : parseMessageSegments(meta.clean)),
    [isUser, meta.clean]
  );
  const showTools = !isUser && msg.content.trim().length >= 80 && !isChatErrorContent(msg.content, msg.providerLabel) && msg.providerLabel !== 'Space Memory'; // v136 erro nunca tem confiança/esclarecimento
  const hasCode = !!segments?.some((seg) => seg.type === 'code');
  const quality = useMemo(() => {
    if (!showTools) return null;
    // v118: código recalcula qualidade (sandbox/Dual) e ignora extras
    // guardados de versões antigas (gráfico de CSS, tarefas, PDF, tutoriais).
    if (hasCode) return buildAnswerQuality({ prompt: 'código', content: msg.content, sources: msg.sources, providerLabel: msg.providerLabel });
    const stored = msg.quality;
    if (!stored) return buildAnswerQuality({ prompt: '', content: msg.content, sources: msg.sources, searchNote: msg.searchNote, providerLabel: msg.providerLabel });
    const bogusClarification = stored.needsClarification && /utilizador está a responder|não consegui obter resposta|antes de eu afirmar/i.test(stored.clarificationQuestion || '');
    return bogusClarification ? { ...stored, needsClarification: false, clarificationQuestion: undefined, confidence: Math.max(stored.confidence, 58), level: stored.confidence >= 78 ? stored.level : 'média' as const } : stored;
  }, [showTools, msg, hasCode]);
  const extrasRelevant = !hasCode && !!quality && (!!quality.tasks?.length || !!quality.chart?.points?.length);
  // v343: durante a pesquisa, texto com ocorrências destacadas (ativa forte)
  const highlighted = (text: string) => highlightSegments(text, searchQuery, searchActiveOccurrence).map((seg, i) =>
    seg.hit
      ? <mark key={i} className={seg.active ? 'bg-amber-300 text-zinc-950 rounded px-0.5 font-bold' : 'bg-amber-300/30 text-amber-100 rounded px-0.5'}>{seg.text}</mark>
      : <React.Fragment key={i}>{seg.text}</React.Fragment>);

  return (
    <div data-message-id={msg.id} data-search-hit={searchActive ? 'active' : undefined} className={`flex ${isUser ? 'justify-end' : 'justify-start'} ${searchActive ? 'rounded-2xl ring-2 ring-amber-300/70 bg-amber-300/5 px-2 py-1 -mx-2' : ''}`}>
      <div
        className={`${isUser ? 'max-w-[88%] sm:max-w-[75%] rounded-[22px] px-4 py-2.5 bg-white/10 text-zinc-50' : 'w-full min-w-0 text-zinc-100'} select-text sm-chat-message`}
      >
        {msg.quote && (
          <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-black/40 border-l-2 border-sky-400 text-[11px] text-zinc-400 line-clamp-2">
            ↩ {msg.quote.role === 'user' ? 'Tu' : 'Space Memory'}: {msg.quote.excerpt}
          </div>
        )}
        {msg.attachments && msg.attachments.length > 0 && (
          <div className="flex flex-col gap-2 mb-2.5">
            {msg.attachments.map((att) => {
              if (att.kind === 'image' && att.dataUrl) {
                return (
                  <img
                    key={att.id}
                    src={att.dataUrl}
                    alt={att.name}
                    referrerPolicy="no-referrer"
                    className="max-h-44 max-w-full w-auto h-auto rounded-xl border border-white/10 object-contain self-start"
                  />
                );
              }
              if (att.kind === 'video') {
                const liveUrl = getSessionVideoUrl(att.id);
                return (
                  <div
                    key={att.id}
                    className="rounded-xl bg-black/50 border border-white/10 p-2 space-y-2"
                  >
                    {liveUrl ? (
                      <video
                        src={liveUrl}
                        controls
                        playsInline
                        className="w-full max-h-52 rounded-lg bg-black"
                      />
                    ) : att.videoFrames && att.videoFrames.length > 0 ? (
                      <div className="grid grid-cols-4 gap-1">
                        {att.videoFrames.map((fr, idx) => (
                          <div key={idx} className="relative rounded overflow-hidden">
                            <img
                              src={fr.dataUrl}
                              alt={`Cena ${fr.timeLabel}`}
                              className="w-full h-14 object-cover"
                            />
                            <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-[10px] font-mono text-zinc-200">
                              {fr.timeLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-300">
                      <span className="flex items-center gap-1.5 truncate">
                        <Film className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate">{att.name}</span>
                      </span>
                      {att.transcriptText && (
                        <span className="text-emerald-300 shrink-0">Fala transcrita</span>
                      )}
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={att.id}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-zinc-300 self-start"
                >
                  <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="truncate max-w-[180px]">{att.name}</span>
                </div>
              );
            })}
          </div>
        )}

        {isUser ? (
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {searchQuery ? highlighted(safeMessageText(msg.content)) : safeMessageText(msg.content)}
          </p>
        ) : (
          <div className="space-y-2.5">
            {segments?.map((seg, idx) =>
              seg.type === 'code' ? (
                <CodeBlockCard
                  key={`${msg.id}_code_${idx}`}
                  language={seg.language || 'txt'}
                  initialCode={seg.content}
                />
              ) : (
                searchQuery
                  ? <p key={`${msg.id}_txt_${idx}`} className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{highlighted(seg.content)}</p>
                  : <RichMarkdownBlock key={`${msg.id}_txt_${idx}`} text={seg.content} />
              )
            )}
          </div>
        )}

        {!isUser && msg.abTest && (
          <div className="mt-2 space-y-2" data-ab="chat-ab-dual-v409">
            {!msg.abTest.winner ? (
              ([
                { mode: 'single' as const, title: 'A · Uma IA (rápida)', side: msg.abTest.a },
                { mode: 'dual' as const, title: 'B · Dual (principal + crítico)', side: msg.abTest.b },
              ]).map(({ mode, title, side }) => (
                <div key={mode} className="rounded-2xl border border-violet-400/35 bg-black/35 p-3 space-y-2">
                  <p className="text-xs font-black text-violet-200">{title} <span className="font-semibold text-zinc-500">· {compactProviderLabel(side.providerLabel)}</span></p>
                  <RichMarkdownBlock text={side.content} />
                  <button type="button" onClick={() => onAbChoice?.(msg.id, mode)} className="w-full min-h-[52px] rounded-xl bg-violet-400 text-zinc-950 text-sm font-black">👍 Esta é melhor ({mode === 'single' ? 'A' : 'B'})</button>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/8 px-3 py-2 space-y-1.5">
                <p className="text-xs font-bold text-emerald-200">⚖️ Escolheste {msg.abTest.winner === 'dual' ? 'B · Dual' : 'A · uma IA'} — preferência registada. {abPreferenceNote(msg.abTest.tier)}</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => onAbChoice?.(msg.id, msg.abTest!.winner === 'dual' ? 'single' : 'dual')} className="min-h-[48px] px-3 rounded-lg bg-white/8 border border-white/12 text-xs font-bold text-zinc-100">Trocar para {msg.abTest.winner === 'dual' ? 'A · uma IA' : 'B · Dual'}</button>
                  <button type="button" onClick={() => { const b = new Blob([abDatasetJsonl()], { type: 'application/jsonl' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'preferencia-chat-ab-dual.jsonl'; a.click(); }} className="min-h-[48px] px-3 rounded-lg bg-white/8 border border-white/12 text-xs font-bold text-zinc-100">⬇ Dataset preferência ({loadAbChoices().length})</button>
                </div>
              </div>
            )}
          </div>
        )}

        {!isUser && msg.generatedImage && (() => {
          const gi = msg.generatedImage;
          const cands = gi.candidates && gi.candidates.length ? gi.candidates : [{ id: gi.id, url: gi.url, prompt: gi.prompt, provider: gi.provider || msg.providerLabel || 'Motor real', width: gi.width || 768, height: gi.height || 768, licensedFallback: gi.licensedFallback, saved: gi.saved, best: true }];
          const save = (id: string, open: 'none' | 'gallery' | 'editor') => onSaveChatImage ? onSaveChatImage(msg, id, open) : (open === 'editor' ? onEditGalleryImage(id) : onOpenGalleryImage(id, gi.projectId));
          return (
          <div className="mt-3 w-full max-w-[420px] rounded-2xl overflow-hidden bg-black/50 border border-white/10" aria-label="Imagem gerada no chat" aria-busy={gi.state==='gerando'}>
            {gi.state==='gerando' || !gi.url ? (
              <div className="aspect-square w-full bg-zinc-800/80 animate-pulse flex flex-col items-center justify-center gap-2 px-4 text-center" role="status"><span className="text-3xl" aria-hidden>🎨</span><span className="text-sm font-black text-zinc-100">{gi.queueRequestId ? '🎓 SDXL na fila Kaggle…' : 'A criar imagem…'}</span>{gi.queueRequestId && <span className="text-[11px] text-zinc-400">Aparece aqui no chat quando chegar</span>}<span className="text-xs text-zinc-400 line-clamp-2">“{gi.prompt}”</span></div>
            ) : gi.originalUrl ? (
              <div className="p-2.5 pb-0"><BeforeAfterCompare beforeUrl={gi.originalUrl} afterUrl={gi.url} name={gi.prompt} download /></div>
            ) : cands.length > 1 ? (
              <div className="grid grid-cols-2 gap-1.5 p-1.5">
                {cands.map((c) => (
                  <figure key={c.id} className={`min-w-0 rounded-xl overflow-hidden border ${c.best ? 'border-amber-300 ring-2 ring-amber-300/50' : 'border-white/10'}`}>
                    <img src={c.url} alt={c.prompt} referrerPolicy="no-referrer" className="w-full aspect-[4/3] max-h-[26dvh] object-cover bg-zinc-800" />
                    <figcaption className="p-1.5 space-y-1 bg-[#0a0f0d]">
                      <span className="block text-[10px] leading-tight text-zinc-300">{c.best ? '⭐ Melhor candidata · ' : ''}{c.width}×{c.height} · {c.provider}{c.licensedFallback ? ' · licenciada, não gerada' : ''}{c.tags?.length ? ` · 🏷️ ${c.tags.join(', ')}` : ''}{c.validation ? ` · ${c.validation.status === 'matches' ? '✅ condiz' : c.validation.status === 'mismatch' ? '⚠️ não condiz bem' : '◐ por validar'}` : ''}</span>
                      <span className="flex flex-wrap gap-1">
                        <button type="button" onClick={() => save(c.id, 'none')} className="min-h-[48px] px-2 rounded-lg bg-emerald-500 text-zinc-950 text-[11px] font-bold">{c.saved ? '✓ Na Galeria' : 'Guardar na Galeria'}</button>
                        <button type="button" onClick={() => save(c.id, 'editor')} className="min-h-[48px] px-2 rounded-lg bg-white/10 text-zinc-100 text-[11px] font-semibold">Abrir no editor</button>
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <img src={gi.url} alt={gi.prompt} referrerPolicy="no-referrer" loading="lazy" decoding="async" className="w-full aspect-square max-h-[52dvh] object-cover bg-zinc-800" />
            )}
            <div className="px-2.5 pt-2 bg-[#0a0f0d] select-text"><p className="text-[10px] font-black uppercase tracking-wide text-emerald-300">Prompt usado</p><p className="text-[12px] leading-snug text-zinc-300 font-mono break-words select-text">{gi.prompt}</p></div>
            <div className="p-2.5 flex flex-wrap items-center gap-1.5 bg-[#0a0f0d]">
              <span className="text-[11px] text-emerald-300 font-medium mr-auto">
                {gi.state==='gerando' ? (gi.queueRequestId ? '⏳ SDXL pendente · aparece aqui + Galeria' : '⏳ A gerar · miniatura a caminho') : gi.state==='erro' ? '❌ Não gerou · toca Gerar outra' : cands.some((c) => c.saved) ? `📁 Guardada na Galeria · ${gi.folderName || 'Galeria'}` : '🖼️ No chat · escolhe guardar na Galeria'}{cands.find((c) => c.best)?.tags?.length ? ` · 🏷️ ${cands.find((c) => c.best)!.tags!.join(', ')}` : ''}{cands.find((c) => c.best)?.validation ? ` · ${cands.find((c) => c.best)!.validation!.status === 'matches' ? '✅ condiz com o pedido' : cands.find((c) => c.best)!.validation!.status === 'mismatch' ? '⚠️ não condiz bem' : '◐ por validar'}` : ''}
              </span>
              <button type="button" data-copy-prompt="copiar-prompt-chat-v428" onClick={(e) => { const b = e.currentTarget; void copyText428(gi.prompt).then((ok) => { if (ok) { b.textContent = '✓ Copiado'; window.setTimeout(() => { b.textContent = '📋 Copiar prompt'; }, 1800); } }); }} className="min-h-[48px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-semibold select-none">📋 Copiar prompt</button>
              {gi.state!=='gerando' && gi.url && !gi.originalUrl && <ExactDownloadButtons url={gi.url} name={gi.prompt} compact />}
              {cands.length === 1 && gi.state!=='gerando' && gi.url && !gi.originalUrl && (
                <>
                  <button type="button" onClick={() => save(gi.id, 'none')} className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" /> {gi.saved ? '✓ Na Galeria' : 'Guardar na Galeria'}</button>
                  <button type="button" onClick={() => save(gi.id, 'editor')} className="min-h-[48px] px-3 rounded-xl bg-sky-500/18 text-sky-300 text-xs font-semibold flex items-center gap-1"><Pencil className="w-3.5 h-3.5" /> Abrir no editor</button>
                </>
              )}
              {!gi.originalUrl && (
                <button type="button" disabled={followUpDisabled} onClick={() => onFollowUp(`Gera outra imagem de ${gi.prompt}`, msg)} className="min-h-[48px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-semibold disabled:opacity-40">↻ Gerar outra</button>
              )}
            </div>
          </div>
          );
        })()}

        {!isUser && msg.generatedAudio && <ChatAudioCard audio={msg.generatedAudio} />}
        {!isUser && msg.generatedVideo && <ChatVideoCard video={msg.generatedVideo} />}

        {!isUser && msg.projectAction && (
          <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FolderKanban className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-semibold text-emerald-200 truncate">
                {msg.projectAction.action === 'created'
                  ? `Projeto criado: ${msg.projectAction.projectName}`
                  : `Projeto aberto: ${msg.projectAction.projectName}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenProjectImages(msg.projectAction!.projectId)}
              className="min-h-[34px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold shrink-0"
            >
              Abrir Imagens
            </button>
          </div>
        )}

        {!isUser && msg.providerLabel?.startsWith('Erro') && msg.suggestions?.[0] && (
          <button type="button" data-chat-retry="chat-retry-v420" disabled={followUpDisabled} onClick={() => onFollowUp(msg.suggestions![0], msg)} className="mt-3 min-h-[48px] px-4 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black disabled:opacity-40">↻ Tentar outra vez</button>
        )}
        {!isUser && msg.suggestions && msg.suggestions.length > 0 && !msg.providerLabel?.startsWith('Erro') && (
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Ideias seguintes — toca para executar">
            {msg.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={followUpDisabled}
                onClick={() => onFollowUp(suggestion, msg)}
                className="min-h-[40px] px-3 rounded-full bg-amber-400/10 border border-amber-300/35 text-[11px] font-bold text-amber-100 disabled:opacity-40"
              >
                💡 {suggestion}
              </button>
            ))}
          </div>
        )}

        {!isUser && msg.galleryTask && (
          <div className="mt-3 p-2.5 rounded-2xl bg-sky-500/8 border border-sky-400/25 space-y-2" aria-label="Camada de tarefa chat galeria">
            <p className="text-[11px] font-bold text-sky-300">📸 {msg.galleryTask.title}</p>
            {msg.galleryTask.items.length === 1 && msg.galleryTask.items[0].originalUrl && !msg.generatedImage && (
              <BeforeAfterCompare beforeUrl={msg.galleryTask.items[0].originalUrl} afterUrl={msg.galleryTask.items[0].url} name={msg.galleryTask.items[0].name} download />
            )}
            {msg.galleryTask.items.length > 0 && (
              <div className="grid grid-cols-4 gap-1.5">
                {msg.galleryTask.items.slice(0, 12).map((item) => (
                  <div key={item.id} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenGalleryImage(item.id, item.projectId)}
                      className="block w-full rounded-xl overflow-hidden border border-white/12 active:scale-[0.98]"
                      aria-label={`Abrir ${item.name} na galeria`}
                    >
                      <img src={item.url} alt={item.name} referrerPolicy="no-referrer" className="w-full h-16 object-contain bg-black/60" />
                    </button>
                    <p className="mt-0.5 text-[9px] leading-tight text-zinc-400 truncate">@{item.name}</p>
                    <button
                      type="button"
                      onClick={() => onEditGalleryImage(item.id)}
                      className="text-[9px] font-bold text-emerald-300"
                    >
                      Editar
                    </button>
                  </div>
                ))}
              </div>
            )}
            {msg.galleryTask.suggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Próximos pedidos">
                {msg.galleryTask.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={followUpDisabled}
                    onClick={() => onFollowUp(suggestion, msg)}
                    className="min-h-[36px] px-2.5 rounded-full bg-white/6 border border-sky-400/30 text-[11px] text-sky-200 disabled:opacity-40"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {msg.previews && msg.previews.length > 0 && (
          <div className="mt-3 space-y-2.5">
            {msg.previews.map((prev) => {
              const isYt = prev.kind === 'youtube';
              const isPlayingInline = Boolean(inlineYoutubeIds[prev.id]);
              return (
                <div
                  key={prev.id}
                  className="rounded-2xl overflow-hidden bg-black/45 border border-white/12"
                >
                  {isYt && prev.embedUrl && (
                    <div className="relative w-full aspect-video bg-black">
                      {isPlayingInline ? (
                        <iframe
                          title={prev.title}
                          src={`${prev.embedUrl}&autoplay=1`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPlayInlineYoutube(prev.id)}
                          className="relative w-full h-full group"
                          aria-label={`Reproduzir vídeo ${prev.title}`}
                        >
                          {prev.thumbnailUrl && (
                            <img
                              src={prev.thumbnailUrl}
                              alt={prev.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                            />
                          )}
                          <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <span className="w-14 h-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xl">
                              <Play className="w-6 h-6 fill-current ml-0.5" />
                            </span>
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="p-3 space-y-2 bg-[#0a0f0d]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                          {isYt ? (
                            <Youtube className="w-4 h-4 text-red-400 shrink-0" />
                          ) : (
                            <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                          )}
                          <span className="truncate">{prev.title}</span>
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {prev.authorOrDomain} · {prev.transcript ? 'transcrição guardada · ' : ''}{' '}
                          {prev.readStatus === 'full'
                            ? 'Leitura completa'
                            : prev.readStatus === 'partial'
                              ? 'Resumo extraído'
                              : 'Metadados'}
                        </p>
                      </div>
                    </div>

                    {(prev.contextSummary || prev.extractedText) && <p className="text-[11px] leading-relaxed text-zinc-400 line-clamp-3">{prev.contextSummary || prev.extractedText.slice(0,320)}</p>}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenViewer(prev, 'visual')}
                        className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1.5"
                      >
                        {isYt ? (
                          <Play className="w-3.5 h-3.5" />
                        ) : (
                          <Globe className="w-3.5 h-3.5" />
                        )}
                        {isYt ? 'Abrir vídeo' : 'Visualizar página'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenViewer(prev, 'text')}
                        className="min-h-[48px] px-3 rounded-xl bg-sky-500/18 text-sky-300 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Texto lido
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isUser && quality && !hasCode && quality.needsClarification && quality.clarificationQuestion && quality.confidence < 45 && (
          <p className="mt-2 rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-xs leading-relaxed text-amber-100">❓ {quality.clarificationQuestion}</p>
        )}
        {!isUser && quality && hasCode && (
          <details className="mt-2 group" aria-label="Verificação da resposta">
            <summary className="min-h-[36px] flex flex-wrap items-center gap-1.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${quality.level === 'alta' ? 'bg-emerald-500/15 text-emerald-300' : quality.level === 'média' ? 'bg-amber-500/15 text-amber-300' : 'bg-red-500/15 text-red-300'}`}>
                {quality.level === 'baixa' ? <TriangleAlert className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />} Confiança {quality.level} · {quality.confidence}%
              </span>
              {meta.notes.some((n) => n.kind === 'dual') && <span className="px-2.5 py-1 rounded-full bg-sky-500/12 text-sky-300 text-[11px] font-semibold flex items-center gap-1"><Handshake className="w-3.5 h-3.5" /> Dual</span>}
              {meta.notes.some((n) => n.kind === 'sandbox-ok') && <span className="px-2.5 py-1 rounded-full bg-white/5 text-zinc-300 text-[11px] font-semibold">Sandbox ✓</span>}
              {meta.notes.some((n) => n.kind === 'sandbox-error') && <span className="px-2.5 py-1 rounded-full bg-red-500/15 text-red-300 text-[11px] font-bold">Sandbox: erro por corrigir</span>}
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-1.5 rounded-xl border border-white/8 bg-black/30 px-3 py-2 space-y-1">
              <p className="text-[11px] leading-relaxed text-zinc-400">{quality.basis}</p>
              {meta.notes.map((n, i) => <p key={i} className={`text-[11px] leading-relaxed ${n.kind === 'sandbox-error' ? 'text-red-300' : 'text-zinc-500'}`}>{n.text}</p>)}
            </div>
          </details>
        )}
        {!isUser && !hasCode && meta.notes.length > 0 && (
          <details className="mt-2 group" aria-label="Verificação Dual">
            <summary className="min-h-[36px] flex items-center gap-1.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[11px] font-semibold text-sky-300">
              <Handshake className="w-3.5 h-3.5" /> Dual verificou esta resposta <ChevronDown className="w-3.5 h-3.5 text-zinc-500 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-1.5 rounded-xl border border-white/8 bg-black/30 px-3 py-2 space-y-1">
              {meta.notes.map((n, i) => <p key={i} className="text-[11px] leading-relaxed text-zinc-500">{n.text}</p>)}
            </div>
          </details>
        )}
        {!isUser && quality && hasCode && !!msg.sources?.length && (
          <details className="mt-2 rounded-xl bg-black/35 border border-white/8 px-3 py-1.5">
            <summary className="min-h-[32px] flex items-center cursor-pointer text-[11px] font-semibold text-sky-300">Fontes ({msg.sources.length})</summary>
            <div className="pb-2 space-y-1">{msg.sources.map((src, i) => (<a key={`${src.url}_${i}`} href={src.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-zinc-300 hover:bg-white/5 min-w-0"><span className="shrink-0 w-5 h-5 rounded-md bg-sky-500/15 text-sky-300 font-bold flex items-center justify-center">{i + 1}</span><span className="truncate">{src.title}</span><span className="shrink-0 text-zinc-500">{src.origin || (()=>{try{return new URL(src.url).hostname.replace(/^www\./,'')}catch{return 'Web'}})()}</span></a>))}</div>
          </details>
        )}
        {!isUser && quality && !hasCode && (
          <details open={extrasRelevant} className="mt-2 rounded-xl border border-white/8 bg-black/25 px-3 py-1" aria-label="Detalhes da resposta">
            <summary className="min-h-[40px] flex flex-wrap items-center gap-1.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${quality.level === 'alta' ? 'bg-emerald-500/15 text-emerald-300' : quality.level === 'média' ? 'bg-amber-500/15 text-amber-300' : 'bg-red-500/15 text-red-300'}`}>Confiança {quality.level} · {quality.confidence}%</span>
              {!!msg.sources?.length && <span className="px-2.5 py-1 rounded-full bg-sky-500/12 text-sky-300 text-[11px] font-semibold">{msg.sources.length} fonte(s)</span>}
              {!!quality.tasks?.length && <span className="px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-300 text-[11px] font-semibold">{quality.tasks.length} tarefa(s)</span>}
              {!!quality.chart?.points?.length && <span className="px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 text-[11px] font-semibold">Gráfico</span>}
              <span className="ml-auto text-[11px] font-semibold text-zinc-500">Detalhes</span>
            </summary>
          <div className="pb-2.5 pt-1 space-y-2.5" aria-label="Qualidade da resposta">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`min-h-[28px] px-2.5 rounded-full text-[11px] font-bold flex items-center ${quality.level === 'alta' ? 'bg-emerald-500/15 text-emerald-300' : quality.level === 'média' ? 'bg-amber-500/15 text-amber-300' : 'bg-red-500/15 text-red-300'}`}>
                Confiança {quality.level} · {quality.confidence}%
              </span>
              <span className="text-[11px] text-zinc-500">{quality.basis}</span>
            </div>
            <details className="rounded-xl bg-black/35 border border-white/8 px-3 py-2">
              <summary className="min-h-[36px] flex items-center cursor-pointer text-xs font-semibold text-sky-300">Factos vs suposições</summary>
              <div className="pb-2 space-y-2 text-xs leading-relaxed">
                <div><p className="font-bold text-emerald-300">Factos / base</p><ul className="list-disc pl-4 text-zinc-300">{quality.facts.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
                <div><p className="font-bold text-amber-300">Suposições / limites</p><ul className="list-disc pl-4 text-zinc-300">{quality.assumptions.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
              </div>
            </details>
            {msg.sources && msg.sources.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-sky-300">Fontes e citações · consultadas em {msg.sources[0].date}</p>
                {msg.sources.map((src, i) => (
                  <a key={`${src.url}_${i}`} href={src.url} target="_blank" rel="noopener noreferrer" className="flex gap-2 rounded-xl bg-white/4 border border-white/6 px-2.5 py-2 text-xs text-zinc-300 hover:text-sky-300 min-w-0">
                    <span className="font-bold text-sky-400 shrink-0">[{i + 1}]</span>
                    <span className="min-w-0"><span className="block truncate font-medium">{src.title}</span><span className="block truncate text-[11px] text-zinc-500">{src.origin || (()=>{try{return new URL(src.url).hostname}catch{return 'Web'}})()} · consultada em {src.date}</span>{src.snippet && <span className="block text-[11px] text-zinc-400 line-clamp-2 mt-0.5">{src.snippet}</span>}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-sky-400 mt-0.5" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-zinc-500">{msg.searchNote || 'Sem fontes web nesta resposta.'}</p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {quality.needsClarification && quality.clarificationQuestion && quality.confidence >= 45 && <p className="w-full rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-xs leading-relaxed text-amber-100">❓ {quality.clarificationQuestion}</p>}
              <button type="button" disabled={followUpDisabled} onClick={() => onFollowUp(quality.researchPrompt, msg)} className="min-h-[40px] px-3 rounded-xl bg-sky-500 text-zinc-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"><Search className="w-3.5 h-3.5" /> Pesquisar e verificar</button>
              {quality.followUps.map((x) => (
                <button key={x} type="button" disabled={followUpDisabled} onClick={() => onFollowUp(x, msg)} className="min-h-[40px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 disabled:opacity-40">{x}</button>
              ))}
            </div>
          </div>
          <ProductivityPanel msg={{ ...msg, quality }} />
          </details>
        )}
        <div className="mt-1 flex justify-end items-center gap-0.5">
          {!isUser && <button type="button" onClick={() => onQuoteMessage(msg)} className="min-h-[40px] px-2.5 rounded-lg text-zinc-500 hover:bg-sky-500/15 hover:text-sky-300 text-[11px] font-semibold">↩ Responder</button>}
          <MessageActions430 msg={msg} disabled={followUpDisabled} onEdit={onEditMessage430 ? () => onEditMessage430(msg) : undefined} onRegenerate={onRegenerate430 ? () => onRegenerate430(msg) : undefined} onBranch={onBranch430 ? () => onBranch430(msg) : undefined} onTogglePin={onTogglePin430 ? () => onTogglePin430(msg) : undefined} />
        </div>
        {!isUser && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-zinc-500 truncate max-w-[72%]" title={msg.providerLabel || undefined}>
              {compactProviderLabel(msg.providerLabel)} ·{' '}
              {new Date(msg.createdAt).toLocaleTimeString('pt-PT', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>

            {msg.feedback ? (
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {msg.feedback.vote === 'up' ? 'Fixe (aprendido)' : msg.feedback.vote === 'mid' ? 'Mais ou menos (aprendido)' : 'Não fixe (aprendido)'}
              </span>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Fixe"
                  onClick={() => onStartFeedback(msg.id, 'up')}
                  title="Fixe" className="min-h-[48px] min-w-[48px] rounded-lg hover:bg-white/8 text-zinc-500 hover:text-emerald-300 flex items-center justify-center transition-colors"
                >
<ThumbsUp className="w-4 h-4" />
                </button>
                <button type="button" aria-label="Mais ou menos" onClick={() => onStartFeedback(msg.id, 'mid')} title="Mais ou menos" className="min-h-[48px] px-2 rounded-lg hover:bg-white/8 text-zinc-500 hover:text-amber-200 flex items-center justify-center gap-1 text-[11px] font-bold"><Minus className="w-4 h-4" /> Mais ou menos</button>
                <button
                  type="button"
                  aria-label="Não fixe"
                  onClick={() => onStartFeedback(msg.id, 'down')}
                  title="Não fixe" className="min-h-[48px] min-w-[48px] rounded-lg hover:bg-white/8 text-zinc-500 hover:text-amber-300 flex items-center justify-center transition-colors"
                >
<ThumbsDown className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {!isUser && isFeedbackOpen && feedbackVote && (
          <div ref={(el)=>{el?.scrollIntoView({block:'nearest',behavior:'smooth'})}} className="mt-2.5 p-2.5 rounded-xl bg-black/50 border border-white/10 space-y-2 scroll-mb-40">
            <input
              type="text"
              value={feedbackNote}
              onChange={(e) => onChangeFeedbackNote(e.target.value)}
              placeholder={
                feedbackVote === 'up'
                  ? 'O que esteve fixe? (opcional)'
                  : feedbackVote === 'mid'
                    ? 'O que ficou mais ou menos? O que falta para ficar fixe?'
                    : 'O que devo melhorar para ficar fixe?'
              }
              className="w-full min-h-[48px] px-3 rounded-lg bg-[#090d0b] border border-white/10 text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onCancelFeedback}
                className="min-h-[44px] px-3 rounded-lg text-xs text-zinc-400 hover:text-zinc-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => onSaveFeedback(msg.id, feedbackVote, feedbackNote.trim() || undefined)}
                className="min-h-[44px] px-3.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-semibold"
              >
                Guardar nota (voto já guardado)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export const ChatView: React.FC<ChatViewProps> = ({
  userName,
  groqKey,
  projects,
  gallery,
  activeProject,
  activeConversation,
  activeRulesCount,
  lessonsCount,
  memoryFactsCount,
  webSearchEnabled,
  reasoningMode,
  onReasoningModeChange,
  isThinking,
  thinkingStatus,
  streamingMessage,
  onToggleWebSearch,
  onStopThinking,
  onForceLocalNow,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onUpdateProjectIcon,
  onSelectConversation,
  onCreateConversation,
  onRenameConversation,
  onDeleteConversation,
  onOpenGalleryImage,
  onOpenProjectImages,
  onEditGalleryImage,
  onSaveChatImage,
  onSendMessage,
  onBranchConversation,
  onEditResend,
  onTogglePinMessage,
  onSubmitFeedback,
  onAbChoice,
  projectSuggestion,
  onAcceptProjectSuggestion,
  onDismissProjectSuggestion,
}) => {
  type ConvDraft = { input: string; quoted?: ChatMessage['quote']; attachments: ChatAttachment[] };
  const [drafts, setDrafts] = useState<Record<string, ConvDraft>>({});
  const [editingFromId, setEditingFromId] = useState<string | null>(null); // chat-melhorias-v430
  const [a11y, setA11y] = useState<ChatA11y>(() => loadA11y430()); // chat-melhorias-v430
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const draftKey = `${activeProject.id}:${activeConversation.id}`;
  const draft = drafts[draftKey] || { input: '', attachments: [] };
  const input = draft.input;
  const quoted = draft.quoted;
  const attachments = draft.attachments;
  const patchDraft = useCallback((patch: Partial<ConvDraft> | ((prev: ConvDraft) => Partial<ConvDraft>)) => {
    setDrafts((prev) => {
      const current = prev[draftKey] || { input: '', attachments: [] };
      const next = { ...current, ...(typeof patch === 'function' ? patch(current) : patch) };
      const copy = { ...prev, [draftKey]: next };
      const keys = Object.keys(copy);
      if (keys.length > 24) delete copy[keys.find((k) => k !== draftKey) || keys[0]];
      return copy;
    });
  }, [draftKey]);
  const setInput = useCallback((value: string | ((prev: string) => string)) => {
    patchDraft((prev) => ({ input: typeof value === 'function' ? value(prev.input) : value }));
  }, [patchDraft]);
  const setQuoted = useCallback((value: ChatMessage['quote']) => patchDraft({ quoted: value }), [patchDraft]);
  const setAttachments = useCallback((value: ChatAttachment[] | ((prev: ChatAttachment[]) => ChatAttachment[])) => {
    patchDraft((prev) => ({ attachments: typeof value === 'function' ? value(prev.attachments) : value }));
  }, [patchDraft]);
  // chat-melhorias-v430: rascunho persistente por conversa (texto+citação;
  // anexos não persistem para não encher o armazenamento)
  useEffect(() => {
    if (drafts[draftKey]) return;
    const saved = loadDraft430(draftKey);
    if (saved && (saved.input || saved.quoted)) setDrafts((prev) => prev[draftKey] ? prev : { ...prev, [draftKey]: { input: saved.input || '', quoted: saved.quoted, attachments: [] } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);
  useEffect(() => { const t = window.setTimeout(() => saveDraft430(draftKey, input, quoted), 400); return () => window.clearTimeout(t); }, [draftKey, input, quoted]);
  const [attachError, setAttachError] = useState('');
  const [liveSteps, setLiveSteps] = useState<TimedStep[]>([]); const liveStepsRef = useRef<TimedStep[]>([]); // v193+v246
  const [thinkingSeconds, setThinkingSeconds] = useState(0); // fluxo-mensagem-formatacao-sem-fugas-v240
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [composerMenuOpen, setComposerMenuOpen] = useState(false); // menu-compositor-v455: um so botao com dropdown
  const [imageEngine, setImageEngine] = useState<ChatImageEngine>(() => getChatImageEngine()); // chat-motor-imagem-v416
  const [fluxLeft, setFluxLeft] = useState(() => getFluxQuota().remainingImages); // contador-flux-restantes-v425
  useEffect(() => { const h = () => setFluxLeft(getFluxQuota().remainingImages); h(); window.addEventListener(FLUX_QUOTA_EVENT, h); window.addEventListener('storage', h); window.addEventListener('focus', h); return () => { window.removeEventListener(FLUX_QUOTA_EVENT, h); window.removeEventListener('storage', h); window.removeEventListener('focus', h); }; }, []); // contador-flux-real-v472
  const [pdfOpen, setPdfOpen] = useState(false); // pdf-pesquisa-fontes-v410
  const [pdfTopic, setPdfTopic] = useState('');
  const [pdfPurpose, setPdfPurpose] = useState<ResearchPurpose>('escola');
  const [searchOpen, setSearchOpen] = useState(false);
  const [confirmDeleteConv, setConfirmDeleteConv] = useState(false); // v337 apagar conversa atual facil de encontrar
  const [chatMenuOpen, setChatMenuOpen] = useState(false); // v335 menu ⋯ profissional
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHitIndex, setSearchHitIndex] = useState(-1); // v343 anterior/seguinte
  const [composerNotice, setComposerNotice] = useState(''); // v343 feedback visível Anexos/Raciocínio/Internet
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [renameConvOpen, setRenameConvOpen] = useState(false);
  const [renameConvText, setRenameConvText] = useState('');
  const [viewerState, setViewerState] = useState<{
    item: WebPreviewItem;
    tab: 'visual' | 'text';
  } | null>(null);
  const [inlineYoutubeIds, setInlineYoutubeIds] = useState<Record<string, boolean>>({});
  const [videoAnalyzingText, setVideoAnalyzingText] = useState('');

  // Estado de microfone contínuo PT-PT + opção Groq Whisper
  const [listening, setListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'whisper' | 'speech' | null>(null);
  const [preferredVoiceEngine, setPreferredVoiceEngine] = useState<'speech' | 'whisper'>(() =>
    getSpeechRecognitionCtor() ? 'speech' : 'whisper'
  );
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceInterim, setVoiceInterim] = useState('');
  const [voiceError, setVoiceError] = useState('');

  const [feedbackDraftId, setFeedbackDraftId] = useState<string | null>(null);
  const [feedbackDraftVote, setFeedbackDraftVote] = useState<'up' | 'mid' | 'down' | null>(null);
  const [feedbackNote, setFeedbackNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const prevConvRef = useRef(activeConversation.id);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListeningRef = useRef(false);
  const committedIndexesRef = useRef<Set<number>>(new Set());
  const lastFinalRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const restartTimerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const handlePlayInlineYoutube = useCallback((previewId: string) => {
    setInlineYoutubeIds((p) => ({ ...p, [previewId]: true }));
  }, []);

  const handleOpenViewer = useCallback((item: WebPreviewItem, tab: 'visual' | 'text') => {
    setViewerState({ item, tab });
  }, []);

  const handleStartFeedback = useCallback((msgId: string, vote: 'up' | 'mid' | 'down') => {
    // v272: voto guarda JÁ localmente (sem chave/backend); nota é opcional depois.
    onSubmitFeedback(msgId, vote);
    setFeedbackDraftId(msgId);
    setFeedbackDraftVote(vote);
    setFeedbackNote('');
  }, [onSubmitFeedback]);

  const handleCancelFeedback = useCallback(() => {
    setFeedbackDraftId(null);
    setFeedbackDraftVote(null);
  }, []);

  const handleSaveFeedback = useCallback(
    (msgId: string, vote: 'up' | 'mid' | 'down', note?: string) => {
      onSubmitFeedback(msgId, vote, note);
      setFeedbackDraftId(null);
      setFeedbackDraftVote(null);
      setFeedbackNote('');
    },
    [onSubmitFeedback]
  );

  useEffect(() => { // v240 tempo real do fluxo, sem percentagem inventada
    if (!isThinking) { setThinkingSeconds(0); return; }
    const started = Date.now(); setThinkingSeconds(0);
    const timer = window.setInterval(() => setThinkingSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [isThinking]);
  useEffect(() => { // v193+v246: checklist viva com tempo por passo
    if (!isThinking) {
      if (liveStepsRef.current.length) recordTaskEfficiency(liveStepsRef.current);
      liveStepsRef.current = []; setLiveSteps([]); return;
    }
    setLiveSteps((prev) => { const next = appendTimedStep(prev, thinkingStatus || 'A perceber o pedido'); liveStepsRef.current = next; return next; });
  }, [isThinking, thinkingStatus]);

  // scroll-imagem-inteira-v466 (ver efeito de scroll abaixo)
  const scrollChatToLatestV466 = (behavior: ScrollBehavior) => {
    const box = scrollRef.current;
    if (!box) return;
    const last = activeConversation.messages[activeConversation.messages.length - 1];
    const lastEl = last ? box.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(last.id)}"]`) : null;
    if (lastEl && last?.generatedImage && lastEl.offsetHeight > box.clientHeight * 0.92) {
      const top = box.scrollTop + (lastEl.getBoundingClientRect().top - box.getBoundingClientRect().top) - 8;
      box.scrollTo({ top: Math.max(0, top), behavior });
      return;
    }
    box.scrollTo({ top: box.scrollHeight - box.clientHeight, behavior });
  };
  const prevMsgCountRef = useRef(activeConversation.messages.length);
  const lastMsg = activeConversation.messages[activeConversation.messages.length - 1];
  const lastMsgKey = lastMsg ? `${lastMsg.id}:${lastMsg.content.length}:${lastMsg.generatedImage?.state || ''}` : '';
  useEffect(() => {
    const convChanged = prevConvRef.current !== activeConversation.id;
    prevConvRef.current = activeConversation.id;
    const countChanged = prevMsgCountRef.current !== activeConversation.messages.length;
    prevMsgCountRef.current = activeConversation.messages.length;
    // scroll-nova-mensagem-v465: mensagem nova (tua ou resposta) desce
    // sempre — teste v464 ficou no início após gerar imagem. Streaming
    // e teclado só descem se já estavas perto do fundo (ler histórico
    // não é interrompido a cada palavra).
    if (convChanged || countChanged || nearBottomRef.current) {
      // scroll-imagem-inteira-v466: scrollIntoView() alinhava o marcador
      // final ao TOPO e cortava o topo da imagem. Agora desce exatamente
      // ao fundo do contentor (imagem inteira acima do respiro pb-32);
      // se a última mensagem for mais alta que o ecrã, alinha o topo
      // dela para a imagem se ver desde o início.
      requestAnimationFrame(() => scrollChatToLatestV466(convChanged || streamingMessage ? 'auto' : 'smooth'));
      nearBottomRef.current = true;
    }
  }, [activeConversation.id, activeConversation.messages.length, lastMsgKey, isThinking, streamingMessage]);

  // v117: teclado abre/fecha -> manter última mensagem visível acima do compositor.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => { if (nearBottomRef.current) requestAnimationFrame(() => scrollChatToLatestV466('auto')); };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(144, Math.max(48, el.scrollHeight))}px`;
  }, [input]);

  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignora fecho
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // v109 lâmpada contextual: sugestões enquanto escreve + melhorar prompt.
  const promptSuggestions = useMemo(
    () => buildPromptSuggestions({ draft: input, projectName: activeProject.name, messages: activeConversation.messages }),
    [input, activeProject.name, activeConversation.messages]
  );
  // chat-galeria-tarefas-v175: escrever @ mostra as fotos da galeria para
  // escolher com miniatura; -/* mostra os atalhos da camada de tarefa.
  const mentionTail = input.match(/@([\p{L}\p{N}_:.-]*)$/u); // personagens-opsis-leve-v475 @mia:praia
  const [characters, setCharacters] = useState(() => loadCharacters());
  useEffect(() => { const sync = () => setCharacters(loadCharacters()); window.addEventListener(CHARACTERS_EVENT, sync); return () => window.removeEventListener(CHARACTERS_EVENT, sync); }, []);
  const characterCandidates = mentionTail
    ? characters.filter((c) => !mentionTail[1] || normText(c.handle).startsWith(normText(mentionTail[1].split(':')[0])) || normText(c.name).includes(normText(mentionTail[1])))
    : [];
  const mentionCandidates = mentionTail
    ? gallery
        .filter((g) => !mentionTail[1] || normText(galleryItemLabel(g)).includes(normText(mentionTail[1])) ||
          normText((g.tags || []).join(' ')).includes(normText(mentionTail[1])))
        .slice(0, 8)
    : [];
  const applyMention = (item: GalleryItem) => {
    setInput((prev) => prev.replace(/@([\p{L}\p{N}_:.-]*)$/u, `@"${galleryItemLabel(item)}" `));
    requestAnimationFrame(() => textareaRef.current?.focus());
  };
  const applyCharacterMention = (handle: string) => { // personagens-opsis-leve-v475
    setInput((prev) => prev.replace(/@([\p{L}\p{N}_:.-]*)$/u, `@${handle} `));
    requestAnimationFrame(() => textareaRef.current?.focus());
  };
  const showGalleryCommands = /^[-*/]/.test(input.trim()) && !mentionTail; // slash-aliases-camada-v176

  const applySuggestion = (text: string, append = false) => {
    setInput((prev) => {
      if (!append) return text;
      // v468: o chip junta uma frase natural, com pontuação certa.
      const clean = text.replace(/^…/, '').trim();
      const base = prev.trim();
      if (!base) return clean;
      return `${base}${/[.!?…]$/.test(base) ? ' ' : '. '}${clean}`;
    });
    setIdeaOpen(false);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  // v343: pesquisa não esconde a conversa; navega ocorrências com destaque
  const filteredMessages = activeConversation.messages;
  const searchHits = useMemo(
    () => (searchOpen ? conversationSearchHits(activeConversation.messages, searchQuery) : []),
    [searchOpen, activeConversation.messages, searchQuery],
  );
  const activeHit = searchHitIndex >= 0 ? searchHits[searchHitIndex] : undefined;
  const goSearchHit = (dir: 1 | -1) => {
    const next = stepSearchHit(searchHitIndex, searchHits.length, dir);
    setSearchHitIndex(next);
    const hit = next >= 0 ? searchHits[next] : undefined;
    if (hit) requestAnimationFrame(() => {
      document.querySelector(`[data-message-id="${CSS.escape(hit.messageId)}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const processFiles430 = async (files: File[]) => {
    const errors: string[] = [];
    try {
      if (files.length === 0) return;
      const slots = Math.max(0, 4 - attachments.length);
      if (files.length > slots) errors.push(`Máximo 4 anexos por mensagem: ${files.length - slots} ficheiro(s) não entraram.`);
      const loaded: ChatAttachment[] = [];
      let totalChars = attachments.reduce((n, a) => n + (a.dataUrl?.length || 0) + (a.textContent?.length || 0), 0);
      for (const file of files.slice(0, slots)) {
        const scan = await inspectUpload(file, 'chat'); // v244 APK/executavel nunca entra
        if (!scan.ok) { errors.push(scan.reason); continue; }
        if (scan.warnings.length) errors.push(scan.reason);
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        const isAudio = file.type.startsWith('audio/');
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
        const limit = isImage ? 8 * 1024 * 1024 : isVideo ? 60 * 1024 * 1024 : isAudio ? 24 * 1024 * 1024 : isPdf ? 12 * 1024 * 1024 : 1024 * 1024;
        if (file.size > limit) {
          errors.push(`${file.name}: ${Math.round(file.size / 1024 / 1024)} MB passa o limite de ${Math.round(limit / 1024 / 1024)} MB.`);
          continue;
        }
        if (isImage && !/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
          errors.push(`${file.name}: formato de imagem não suportado (${file.type || 'desconhecido'}).`);
          continue;
        }
        try {
          if (isImage) {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(new Error('leitura falhou'));
              reader.readAsDataURL(file);
            });
            if (totalChars + dataUrl.length > 14 * 1024 * 1024) { errors.push(`${file.name}: anexos demasiado grandes no total.`); continue; }
            totalChars += dataUrl.length;
            const dims = await new Promise<{ width: number; height: number }>((resolve) => {
              const img = new Image();
              img.onload = () => resolve({ width: img.width, height: img.height });
              img.onerror = () => resolve({ width: 0, height: 0 });
              img.src = dataUrl;
            });
            loaded.push({ id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name: file.name, kind: 'image', mimeType: file.type, size: file.size, dataUrl, width: dims.width, height: dims.height });
          } else if (isVideo) {
            setVideoAnalyzingText(`A processar vídeo ${file.name}…`);
            try {
              loaded.push(await analyzeLocalVideoFile(file, groqKey, transcribeAudioWithGroq, (msg) => setVideoAnalyzingText(msg)));
            } finally { setVideoAnalyzingText(''); }
          } else if (isPdf) {
            const textContent = await extractPdfText(file).catch(() => '');
            if (!textContent) { errors.push(`${file.name}: PDF sem texto extraível (pode ser digitalizado/imagem) — não invento o conteúdo.`); continue; }
            totalChars += textContent.length;
            loaded.push({ id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name: file.name, kind: 'file', mimeType: 'application/pdf', size: file.size, textContent: `[PDF ${file.name} — texto extraído]\n${textContent}` });
          } else if (isAudio) {
            if (!groqKey.trim()) { errors.push(`${file.name}: áudio precisa da chave Groq (Whisper) nas Definições para transcrever — sem ela não ouço o ficheiro.`); continue; }
            setVideoAnalyzingText(`A transcrever áudio ${file.name}…`);
            try {
              const transcriptText = await transcribeAudioWithGroq(file, groqKey);
              if (!transcriptText.trim()) { errors.push(`${file.name}: transcrição vazia.`); continue; }
              totalChars += transcriptText.length;
              loaded.push({ id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name: file.name, kind: 'file', mimeType: file.type, size: file.size, transcriptText, textContent: `[Áudio ${file.name} — transcrição Whisper]\n${transcriptText}` });
            } finally { setVideoAnalyzingText(''); }
          } else {
            const textContent = (await file.text().catch(() => '')).slice(0, 200_000);
            if (!textContent) { errors.push(`${file.name}: não consegui ler texto deste ficheiro.`); continue; }
            totalChars += textContent.length;
            loaded.push({ id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name: file.name, kind: 'file', mimeType: file.type || 'text/plain', size: file.size, textContent });
          }
        } catch {
          errors.push(`${file.name}: falhou a processar.`);
        }
      }
      if (loaded.length) setAttachments((prev) => [...prev, ...loaded].slice(0, 4));
    } finally {
      setAttachError(errors.join(' '));
    }
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { const files = Array.from(e.target.files || []); e.target.value = ''; void processFiles430(files); };

  const stopVoiceCapture = () => {
    wantListeningRef.current = false;
    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (voiceMode === 'whisper' && mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setListening(false);
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Já terminado
      }
      recognitionRef.current = null;
    }
    setListening(false);
    setVoiceInterim('');
    setVoiceMode(null);
  };

  const startWebSpeechSession = () => {
    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) {
      setVoiceError('Reconhecimento de voz contínuo indisponível neste navegador.');
      wantListeningRef.current = false;
      setListening(false);
      return false;
    }

    committedIndexesRef.current.clear();
    const rec = new SpeechRec();
    rec.lang = 'pt-PT';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onresult = (event) => {
      const newlyFinalized: string[] = [];
      const interimParts: string[] = [];

      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (!res) continue;

        if (res.isFinal) {
          if (!committedIndexesRef.current.has(i)) {
            committedIndexesRef.current.add(i);
            const best = pickBestPtTranscript(res);
            const now = Date.now();
            if (
              best &&
              !(
                now - lastFinalRef.current.time < 1800 &&
                best.toLowerCase() === lastFinalRef.current.text.toLowerCase()
              )
            ) {
              lastFinalRef.current = { text: best, time: now };
              newlyFinalized.push(best);
            }
          }
        } else {
          const interimText = normalizePtTranscript(res[0]?.transcript || '');
          if (interimText) interimParts.push(interimText);
        }
      }

      if (newlyFinalized.length > 0) {
        const combinedFinal = newlyFinalized.join(' ');
        setInput((prev) => smartAppendTranscript(prev, combinedFinal));
      }
      setVoiceInterim(interimParts.join(' '));
    };

    rec.onerror = (e) => {
      const code = e.error || '';
      // Ignora pausas temporárias para manter escuta contínua sem cortar palavras
      if ((code === 'no-speech' || code === 'aborted') && wantListeningRef.current) {
        return;
      }
      wantListeningRef.current = false;
      setListening(false);
      setVoiceInterim('');
      setVoiceMode(null);
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setVoiceError('Permissão do microfone negada. Autoriza o microfone no navegador.');
      } else if (code === 'audio-capture') {
        setVoiceError('Nenhum microfone detetado neste aparelho.');
      } else if (code && code !== 'no-speech' && code !== 'aborted') {
        setVoiceError(`Erro do microfone (${code}).`);
      }
    };

    rec.onend = () => {
      recognitionRef.current = null;
      setVoiceInterim('');
      if (wantListeningRef.current) {
        if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = window.setTimeout(() => {
          if (wantListeningRef.current) {
            startWebSpeechSession();
          }
        }, 160);
      } else {
        setListening(false);
        setVoiceMode(null);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      return true;
    } catch {
      wantListeningRef.current = false;
      setListening(false);
      setVoiceMode(null);
      setVoiceError('Não foi possível iniciar a escuta contínua. Toca novamente.');
      return false;
    }
  };

  const startWhisperCapture = async () => {
    if (!groqKey.trim() || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 400) {
          setVoiceError('Áudio muito curto. Toca no microfone, fala e depois pára.');
          setVoiceMode(null);
          return;
        }
        setTranscribing(true);
        try {
          const text = await transcribeAudioWithGroq(blob, groqKey);
          if (text) {
            setInput((prev) => smartAppendTranscript(prev, text));
          } else {
            setVoiceError('Não detetei fala no áudio gravado.');
          }
        } catch (err) {
          setVoiceError(
            err instanceof Error ? `Erro na transcrição: ${err.message}` : 'Erro ao transcrever voz.'
          );
        } finally {
          setTranscribing(false);
          setVoiceMode(null);
        }
      };

      mediaRecorderRef.current = recorder;
      setVoiceMode('whisper');
      setRecordSeconds(0);
      setListening(true);
      recorder.start(250);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
      return true;
    } catch {
      setVoiceError('Permissão de microfone negada ou indisponível neste ecrã.');
      return false;
    }
  };

  const handleVoiceToggle = async (forcedEngine?: 'speech' | 'whisper') => {
    setVoiceError('');

    if (listening && !forcedEngine) {
      stopVoiceCapture();
      return;
    }

    if (listening && forcedEngine) {
      stopVoiceCapture();
    }

    const engine =
      forcedEngine ||
      (preferredVoiceEngine === 'whisper' && groqKey.trim()
        ? 'whisper'
        : getSpeechRecognitionCtor()
          ? 'speech'
          : 'whisper');

    if (engine === 'speech' && getSpeechRecognitionCtor()) {
      wantListeningRef.current = true;
      setVoiceMode('speech');
      setListening(true);
      const started = startWebSpeechSession();
      if (started) return;
    }

    if (groqKey.trim()) {
      const startedWhisper = await startWhisperCapture();
      if (startedWhisper) return;
    }

    if (!getSpeechRecognitionCtor() && !groqKey.trim()) {
      setVoiceError('Microfone indisponível neste navegador sem chave Groq.');
    }
  };

  const lastSendAtRef = useRef(0);
  const handleSend = () => {
    // enviar-primeiro-toque-v465: pointerdown + click não duplicam.
    const now = Date.now();
    if (now - lastSendAtRef.current < 600) return;
    lastSendAtRef.current = now;
    const trimmed = input.trim();
    if ((!trimmed && attachments.length === 0) || isThinking) return;
    if (listening) stopVoiceCapture();
    // pdf-pesquisa-fontes-v410: pedido claro de documento executa a ação
    // (pesquisar fontes + montar PDF), não vira resposta de texto despejada.
    const pdfRequest = attachments.length === 0 ? parseResearchPdfRequest(trimmed) : null;
    if (pdfRequest) {
      setPdfTopic(pdfRequest.topic);
      setPdfPurpose(pdfRequest.purpose);
      setPdfOpen(true);
      setComposerNotice(`📄 PDF de pesquisa sobre «${pdfRequest.topic}»: vou pesquisar fontes e montar o documento bonito.`);
      setQuoted(undefined);
      setInput('');
      setVoiceError('');
      return;
    }
    if (editingFromId && onEditResend) onEditResend(editingFromId, trimmed || 'Analisa este anexo.', attachments, quoted);
    else onSendMessage(trimmed || 'Analisa este anexo.', attachments, quoted);
    setEditingFromId(null);
    setQuoted(undefined);
    setInput('');
    setAttachments([]);
    setVoiceError('');
  };

  const handleRenameProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = renameText.trim();
    if (!name) return;
    onRenameProject(activeProject.id, name);
    setRenameOpen(false);
    setRenameText('');
  };

  const handleRenameConversationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = renameConvText.trim();
    if (!clean) return;
    onRenameConversation(activeConversation.id, clean);
    setRenameConvOpen(false);
    setRenameConvText('');
  };

  const formatTimer = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      {/* chat-limpo-projeto-automatico-v208: cabeçalho profissional sem
          chips/duplicados — projeto ativo, nova conversa, pesquisa. */}
      <div className="sm-chat-header w-full max-w-[880px] mx-auto px-3 pt-1.5 pb-1 flex items-center gap-1.5 min-w-0">
        {/* v337: conversa primeiro, projeto identificado — nunca «Jogo 3D» solto no topo */}
        <button type="button" onClick={() => { if (!isDefaultProject(activeProject)) { setRenameOpen((v) => !v); setRenameText(activeProject.name); } }}
          aria-label={isDefaultProject(activeProject) ? 'Conversa atual' : 'Renomear projeto atual'} title={isDefaultProject(activeProject) ? undefined : 'Toca para renomear o projeto'}
          className="flex-1 min-w-0 min-h-[48px] px-2 rounded-xl flex items-center gap-2 text-left hover:bg-white/6">
          <span className="shrink-0 w-7 h-7 rounded-lg grid place-items-center text-sm" style={{ background: `${activeProject.color || '#10b981'}26`, border: `1px solid ${activeProject.color || '#10b981'}55` }}>{isDefaultProject(activeProject) ? '💬' : activeProject.icon || '📁'}</span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-zinc-100">{chatHeaderLabels(activeProject.name, conversationTitleEverywhere(activeConversation), isDefaultProject(activeProject)).title}</span>
            <span className="block truncate text-[10px] text-zinc-500">{chatHeaderLabels(activeProject.name, conversationTitleEverywhere(activeConversation), isDefaultProject(activeProject)).subtitle}</span>
          </span>
        </button>
        <button type="button" onClick={() => onCreateConversation()} aria-label="Nova conversa" title="Nova conversa" className="min-h-[48px] min-w-[48px] rounded-xl text-zinc-300 hover:bg-white/8 flex items-center justify-center shrink-0"><Plus className="w-5 h-5" /></button>
        <button type="button" onClick={() => { setSearchOpen((v) => !v); setSearchQuery(''); setChatMenuOpen(false); }} aria-label="Pesquisar na conversa" aria-pressed={searchOpen}
          className="min-h-[48px] min-w-[48px] rounded-xl text-zinc-300 hover:bg-white/8 hover:text-white flex items-center justify-center shrink-0">
          {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
        </button>
        <div className="relative shrink-0">
          <button type="button" onClick={() => setChatMenuOpen((v) => !v)} aria-label="Mais opções da conversa" aria-haspopup="menu" aria-expanded={chatMenuOpen}
            className="min-h-[48px] min-w-[48px] rounded-xl text-zinc-300 hover:bg-white/8 hover:text-white flex items-center justify-center">
            <MoreVertical className="w-5 h-5" />
          </button>
          {chatMenuOpen && (
            <>
              <button type="button" aria-label="Fechar menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setChatMenuOpen(false)} />
              <div role="menu" aria-label="Opções da conversa" className="absolute right-0 top-[calc(100%+6px)] z-50 w-[min(280px,calc(100vw-24px))] rounded-2xl border border-white/12 bg-[#0d1310] shadow-2xl shadow-black/70 p-2 space-y-1">
                <p className="px-3 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Conversa</p>
                <button type="button" role="menuitem" className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { setChatMenuOpen(false); onCreateConversation(); }}><MessageSquarePlus className="w-4 h-4 text-emerald-400 shrink-0" /> Nova conversa</button>
                <button type="button" role="menuitem" className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { setChatMenuOpen(false); setRenameConvText(conversationTitleEverywhere(activeConversation)); setRenameConvOpen(true); }}><Pencil className="w-4 h-4 text-sky-400 shrink-0" /> Renomear conversa</button>
                <button type="button" role="menuitem" className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { setChatMenuOpen(false); setSearchOpen(true); }}><Search className="w-4 h-4 text-sky-400 shrink-0" /> Pesquisar na conversa</button>
                <button type="button" role="menuitem" data-export-conv="chat-melhorias-v430" className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { setChatMenuOpen(false); const b = new Blob([conversationToMarkdown(activeConversation)], { type: 'text/markdown' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${(activeConversation.title || 'conversa').replace(/[^\wÀ-ÿ -]/g, '').trim() || 'conversa'}.md`; a.click(); window.setTimeout(() => URL.revokeObjectURL(a.href), 4000); }}>⬇ Exportar conversa (.md)</button>
                <button type="button" role="menuitem" className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={async () => { setChatMenuOpen(false); await shareOrCopyText(activeConversation.title || 'Conversa', conversationToMarkdown(activeConversation)); }}>↗ Partilhar conversa</button>
                <button type="button" role="menuitem" aria-pressed={a11y.largeText} className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { const v = { ...a11y, largeText: !a11y.largeText }; setA11y(v); saveA11y430(v); }}>🔠 Texto maior <span className="ml-auto text-xs font-bold text-zinc-400">{a11y.largeText ? 'Ligado' : 'Desligado'}</span></button>
                <button type="button" role="menuitem" aria-pressed={a11y.highContrast} className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { const v = { ...a11y, highContrast: !a11y.highContrast }; setA11y(v); saveA11y430(v); }}>◐ Contraste alto <span className="ml-auto text-xs font-bold text-zinc-400">{a11y.highContrast ? 'Ligado' : 'Desligado'}</span></button>
                {!isDefaultProject(activeProject) && (<>
                  <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 border-t border-white/8">Projeto</p>
                  <button type="button" role="menuitem" className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { setChatMenuOpen(false); setRenameText(activeProject.name); setRenameOpen(true); }}><FolderKanban className="w-4 h-4 text-amber-400 shrink-0" /> Renomear projeto</button>
                </>)}
                <button type="button" role="menuitem" className="w-full min-h-[48px] px-3 rounded-xl hover:bg-red-500/10 text-left text-sm text-red-300 flex items-center gap-3" onClick={() => { setChatMenuOpen(false); setConfirmDeleteConv(true); }}><Trash2 className="w-4 h-4 shrink-0" /> Apagar conversa atual</button>
                <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 border-t border-white/8">Ferramentas</p>
                <button type="button" role="menuitem" aria-pressed={webSearchEnabled} className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { onToggleWebSearch(); setChatMenuOpen(false); }}><Globe className="w-4 h-4 text-sky-400 shrink-0" /> Pesquisa na internet <span className="ml-auto text-xs font-bold text-zinc-400">{webSearchEnabled ? 'Ligada' : 'Desligada'}</span></button>
                <button type="button" role="menuitem" aria-pressed={ideaOpen} className="w-full min-h-[48px] px-3 rounded-xl hover:bg-white/8 text-left text-sm text-zinc-100 flex items-center gap-3" onClick={() => { setIdeaOpen((v) => !v); setChatMenuOpen(false); }}><Lightbulb className="w-4 h-4 text-amber-400 shrink-0" /> Ideias e melhorar pedido</button>
              </div>
            </>
          )}
        </div>
      </div>

      {confirmDeleteConv && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/70" role="alertdialog" aria-modal="true" aria-label="Confirmar apagar conversa atual" onClick={() => setConfirmDeleteConv(false)}>
          <div className="w-full max-w-[360px] rounded-2xl border border-red-500/40 bg-[#14100f] p-4 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-bold text-red-100">Apagar a conversa atual?</p>
            <p className="text-xs text-zinc-400">«{conversationTitleEverywhere(activeConversation)}» e as suas mensagens são apagadas. Isto não dá para desfazer.</p>
            <div className="flex gap-2">
              <button type="button" autoFocus className="flex-1 min-h-[48px] rounded-xl bg-red-500 text-white text-sm font-black" onClick={() => { setConfirmDeleteConv(false); onDeleteConversation(activeConversation.id); }}>Apagar de vez</button>
              <button type="button" className="flex-1 min-h-[48px] rounded-xl bg-white/10 text-zinc-100 text-sm font-bold" onClick={() => setConfirmDeleteConv(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {renameConvOpen && (
        <form onSubmit={handleRenameConversationSubmit} className="w-full max-w-[880px] mx-auto px-3 py-2 flex items-center gap-2">
          <input
            type="text"
            value={renameConvText}
            onChange={(e) => setRenameConvText(e.target.value)}
            placeholder="Nome da conversa…"
            autoFocus
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-xl bg-sky-400 text-zinc-950 text-xs font-semibold whitespace-nowrap"
          >
            Guardar
          </button>
        </form>
      )}

      {renameOpen && !isDefaultProject(activeProject) && (
        <div className="w-full max-w-[880px] mx-auto px-3 py-2 space-y-2">
        <form onSubmit={handleRenameProjectSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={renameText}
            onChange={(e) => setRenameText(e.target.value)}
            placeholder="Novo nome do projeto…"
            autoFocus
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-xl bg-sky-400 text-zinc-950 text-xs font-semibold whitespace-nowrap"
          >
            Renomear
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Ícone do projeto">
          <span className="text-[11px] text-zinc-500 mr-1">Ícone:</span>
          {PROJECT_ICON_CHOICES.map((ic) => (
            <button key={ic} type="button" aria-label={`Usar ícone ${ic}`} onClick={() => onUpdateProjectIcon?.(activeProject.id, ic)} className={`min-h-[48px] min-w-[48px] rounded-lg text-base ${activeProject.icon === ic ? 'bg-emerald-500/25 border border-emerald-400/50' : 'bg-white/6'}`}>{ic}</button>
          ))}
          <span className="text-[11px] text-zinc-500">ou diz “muda o ícone do projeto para 🚀”</span>
        </div>
        </div>
      )}


      {searchOpen && (
        <div className="w-full max-w-[880px] mx-auto px-3 py-2" role="search" aria-label="Pesquisar na conversa">
          <label className="flex items-center gap-2 min-h-[48px] px-3 rounded-2xl bg-black/60 border border-sky-400/40 focus-within:border-sky-400">
            <Search className="w-5 h-5 text-sky-400 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setSearchHitIndex(-1); }}
              placeholder="Procurar mensagens nesta conversa…"
              aria-label="Procurar mensagens nesta conversa"
              autoFocus
              className="flex-1 min-w-0 bg-transparent text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            {searchQuery && <span className="shrink-0 text-xs font-semibold text-zinc-400" aria-live="polite">{searchHits.length ? `${searchHitIndex + 1}/${searchHits.length}` : '0'} {searchHits.length === 1 ? 'resultado' : 'resultados'}</span>}
            {searchQuery && <button type="button" disabled={!searchHits.length} onClick={() => goSearchHit(-1)} aria-label="Ocorrência anterior" className="min-h-[48px] min-w-[48px] rounded-xl text-zinc-300 hover:text-white disabled:opacity-40 flex items-center justify-center shrink-0"><ChevronUp className="w-5 h-5" /></button>}
            {searchQuery && <button type="button" disabled={!searchHits.length} onClick={() => goSearchHit(1)} aria-label="Ocorrência seguinte" className="min-h-[48px] min-w-[48px] rounded-xl text-zinc-300 hover:text-white disabled:opacity-40 flex items-center justify-center shrink-0"><ChevronDown className="w-5 h-5" /></button>}
            {searchQuery && <button type="button" onClick={() => { setSearchQuery(''); setSearchHitIndex(-1); }} aria-label="Limpar pesquisa" className="min-h-[48px] min-w-[48px] -mr-2 rounded-xl text-zinc-400 hover:text-white flex items-center justify-center shrink-0"><X className="w-5 h-5" /></button>}
          </label>
          {searchQuery && searchHits.length === 0 && <p className="px-2 pt-2 text-xs text-zinc-500">Sem mensagens com “{searchQuery}” nesta conversa. Limpa a pesquisa para veres tudo outra vez.</p>}
        </div>
      )}

      <div ref={scrollRef} data-a11y="chat-melhorias-v430" onScroll={(e) => { const el = e.currentTarget; nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 160; }} className={`flex-1 min-h-0 overflow-y-auto ${a11y.largeText ? 'sm-a11y-large' : ''} ${a11y.highContrast ? 'sm-a11y-contrast' : ''}`} style={{scrollPaddingBottom:'24px'}}><div className="sm-chat-scroll w-full max-w-[880px] mx-auto px-4 sm:px-5 pt-4 pb-32 space-y-6">
        {activeConversation.messages.some((m) => m.pinned) && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1" aria-label="Mensagens fixadas">
            {activeConversation.messages.filter((m) => m.pinned).map((m) => (
              <button key={m.id} type="button" onClick={() => document.querySelector(`[data-message-id="${CSS.escape(m.id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} className="shrink-0 min-h-[44px] max-w-[220px] px-3 rounded-full bg-amber-400/12 border border-amber-400/35 text-[11px] font-semibold text-amber-100 truncate">📌 {m.content.replace(/\s+/g, ' ').slice(0, 60)}</button>
            ))}
          </div>
        )}
        {filteredMessages.length === 0 ? (
          <div className="sm-chat-home w-full max-w-xl mx-auto pt-[8vh] sm:pt-[14vh] text-center">
            <div className="flex flex-col items-center gap-2.5">
              <div className="p-1.5 rounded-xl bg-[#0c1411] border border-white/10 shrink-0">
                <Mascot size={30} />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-[22px] leading-tight sm:text-2xl font-semibold text-zinc-50 tracking-tight truncate">
                  Olá, {userName}
                </h1>
                <p className="mt-0.5 text-[11px] leading-snug text-zinc-400 truncate">
                  {!isDefaultProject(activeProject) && <>{activeProject.icon || '📁'} {activeProject.name} · </>}{activeRulesCount}{' '}
                  {activeRulesCount === 1 ? 'regra ativa' : 'regras ativas'} · {memoryFactsCount}{' '}
                  {memoryFactsCount === 1 ? 'memória' : 'memórias'} · {lessonsCount}{' '}
                  {lessonsCount === 1 ? 'lição' : 'lições'}
                </p>
                {activeProject.memorySummary && (
                  <p className="mt-0.5 text-[11px] leading-snug text-emerald-300/90 line-clamp-1">
                    {activeProject.memorySummary}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 mb-2 rounded-2xl border border-white/8 bg-[#0c120f] px-3 py-2.5 text-left" data-message-flow="fluxo-mensagem-formatacao-sem-fugas-v240">
              <p className="text-[11px] font-bold text-zinc-100">Como funciona: escreves → vês cada passo → recebes e fica guardado</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">As tuas chaves ficam só neste aparelho e nunca aparecem nas mensagens.</p>
            </div>
            <p className="mt-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Começar</p>
            <div className="grid grid-cols-2 gap-2">
              {STARTER_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => onSendMessage(card.prompt, [])}
                    className="min-h-[62px] p-2.5 rounded-xl bg-[#0c120f] border border-white/8 hover:border-emerald-500/35 text-left flex items-start gap-2 transition-colors"
                  >
                    <div className={`mt-0.5 shrink-0 ${card.accent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] leading-tight font-semibold text-zinc-100">{card.title}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-zinc-400 line-clamp-2">{card.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* primeiro-resultado-sem-chaves-v460: resultado real em <1 min,
                sem chaves nem contas — pesquisa com fonte e referências CC. */}
            <section className="mt-2 w-full rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-left" aria-label="Primeiro resultado sem chaves">
              <h2 className="text-[15px] font-bold leading-tight text-zinc-50">⚡ Primeiro resultado sem chaves</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-300">Sem contas nem chaves: toca e recebe já pesquisa real com fonte ou referências de imagens licenciadas. Para conversar e gerar com IA, cola uma chave grátis em ⚙️ Definições.</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: '🔎 Pesquisar um tema (com fonte)', prompt: 'Pesquisa sem chaves: Ponte Vasco da Gama' },
                  { label: '🖼️ Referências de imagens CC', prompt: 'Referências sem chaves: farol ao pôr do sol' },
                  { label: '🌋 Pesquisar ciência', prompt: 'Pesquisa sem chaves: como se forma um vulcão' },
                ].map((item) => (
                  <button key={item.label} type="button" onClick={() => onSendMessage(item.prompt, [])} className="min-h-[44px] px-3 rounded-full bg-black/35 border border-emerald-400/40 text-[11px] font-semibold text-zinc-100">
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            {/* banner-chat-galeria-v179 */}
            <section className="mt-2 w-full rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 via-sky-500/10 to-violet-500/15 p-3.5 text-left">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">Novidade</p>
              <h2 className="mt-1 text-[15px] font-bold leading-tight text-zinc-50">📸 Chat ↔ Galeria — controla o estúdio pelo chat</h2>
              <p className="mt-1.5 text-[12px] leading-relaxed text-zinc-300">
                Não precisas de saber códigos: fala em linguagem natural — “quero editar esta imagem…” — e a IA percebe e faz.
                Os códigos são atalhos: <b className="text-zinc-100">/myphotos</b> mostra as tuas fotos, <b className="text-zinc-100">@nome</b> escolhe uma foto,
                <b className="text-zinc-100"> /search praia</b> procura nas bibliotecas licenciadas e <b className="text-zinc-100">-fundo noite</b> troca o ambiente.
                Edita imagens e pede vídeos aqui mesmo: “faz um vídeo de…” ou anima uma foto — o rascunho fica em <b className="text-zinc-100">Vídeos → Rascunhos</b> e o clipe gerado na <b className="text-zinc-100">Biblioteca</b>.
                Usa a tua mente e sê criativo: testa agora a nossa ferramenta!
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {CHAT_GALLERY_EXAMPLES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onSendMessage(item.prompt, [])}
                    className="min-h-[44px] px-3 rounded-full bg-black/35 border border-white/15 hover:border-emerald-400/50 text-[11px] font-semibold text-zinc-100 transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-4 pb-0.5">
              {QUICK_CHIPS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSendMessage(item.prompt, [])}
                  className="min-h-[44px] px-3 rounded-full bg-white/4 border border-white/8 hover:border-sky-400/40 text-[11px] font-medium text-zinc-300 whitespace-nowrap shrink-0 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isFeedbackOpen = feedbackDraftId === msg.id;
            return (
              <MemoMessageBubble
                key={msg.id}
                msg={msg}
                inlineYoutubeIds={inlineYoutubeIds}
                isFeedbackOpen={isFeedbackOpen}
                feedbackVote={isFeedbackOpen ? feedbackDraftVote : null}
                feedbackNote={isFeedbackOpen ? feedbackNote : ''}
                onPlayInlineYoutube={handlePlayInlineYoutube}
                onOpenViewer={handleOpenViewer}
                onOpenGalleryImage={onOpenGalleryImage}
                onOpenProjectImages={onOpenProjectImages}
                onEditGalleryImage={onEditGalleryImage}
                onSaveChatImage={onSaveChatImage}
                onEditMessage430={(m) => { setEditingFromId(m.id); setInput(m.content); setAttachments(m.attachments || []); setComposerNotice('✏️ A editar a pergunta — ao enviar, a conversa continua a partir daqui (respostas seguintes são substituídas).'); requestAnimationFrame(() => textareaRef.current?.focus()); }}
                onRegenerate430={(m) => { const msgs = activeConversation.messages; const idx = msgs.findIndex((x) => x.id === m.id); const prevUser = [...msgs.slice(0, idx)].reverse().find((x) => x.role === 'user'); if (prevUser && onEditResend && !isThinking) onEditResend(prevUser.id, prevUser.content, prevUser.attachments || [], prevUser.quote); }}
                onBranch430={onBranchConversation ? (m) => onBranchConversation(m.id) : undefined}
                onTogglePin430={onTogglePinMessage ? (m) => onTogglePinMessage(m.id) : undefined}
                onQuoteMessage={(m) => { setQuoted({ id: m.id, role: m.role, excerpt: m.content.replace(/\s+/g, ' ').slice(0, 240), content: m.content.slice(0, 16000) }); textareaRef.current?.focus(); }}
                followUpDisabled={isThinking}
                searchQuery={searchOpen ? searchQuery.trim() : ''}
                searchActiveOccurrence={activeHit && activeHit.messageId === msg.id ? activeHit.occurrence : -1}
                searchActive={!!activeHit && activeHit.messageId === msg.id}
                onFollowUp={(text, m) => { if (!isThinking) onSendMessage(text, [], { id: m.id, role: m.role, excerpt: m.content.replace(/\s+/g, ' ').slice(0, 240), content: m.content.slice(0, 16000) }); }}
                onStartFeedback={handleStartFeedback}
                onAbChoice={onAbChoice}
                onChangeFeedbackNote={setFeedbackNote}
                onCancelFeedback={handleCancelFeedback}
                onSaveFeedback={handleSaveFeedback}
              />
            );
          })
        )}

        {isThinking && streamingMessage ? (
          <div className="flex flex-col items-start">
            <div className="max-w-[94%] sm:max-w-[84%] w-full sm:w-auto rounded-2xl px-4 py-3 bg-[#0c120f] border border-emerald-500/30 text-zinc-100 space-y-2.5">
              <div className="space-y-2.5">
                {parseMessageSegments(safeMessageText(streamingMessage.content), true).map((seg, idx) =>
                  seg.type === 'code' ? (
                    <CodeBlockCard
                      key={`stream_code_${idx}`}
                      language={seg.language || 'txt'}
                      initialCode={seg.content}
                    />
                  ) : (
                    <RichMarkdownBlock key={`stream_txt_${idx}`} text={seg.content} />
                  )
                )}
              </div>
              <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                <span className="text-[11px] text-emerald-300">
                  'a escrever…'
                </span>
                <button
                  type="button"
                  onClick={onStopThinking}
                  className="min-h-[30px] px-2.5 rounded-lg bg-white/8 hover:bg-red-500/20 text-zinc-300 hover:text-red-200 text-[11px] font-semibold"
                >
                  Parar
                </button>
              </div>
            </div>
          </div>
        ) : (
          isThinking && (
            <div className="flex items-center gap-2.5 px-1 py-2" data-loading="loading-simples-v461" aria-live="polite" aria-label="A preparar a resposta">
              <Mascot size={48} state="working" />
              <div className="rounded-2xl rounded-bl-md bg-white/6 border border-white/8 px-3.5 py-2.5">
                <p className="text-sm text-zinc-200">a pensar<span className="sm-loading-dots" /></p>
                <div className="mt-1.5 h-1 w-28 rounded-full bg-white/8 overflow-hidden"><div className="h-full w-1/2 rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 animate-thinking-bar" /></div>
              </div>
              <button type="button" onClick={onStopThinking} className="min-h-[36px] px-3 rounded-full bg-white/8 text-zinc-300 text-[11px] font-semibold">Parar</button>
            </div>
          )
        )}
        <div ref={endRef} />
      </div></div>

      {/* Compositor flutuante: escondido quando renomear/pesquisar está aberto (sem sobrepor com teclado) */}
      <div className="shrink-0 px-3 pt-1 pb-2 bg-[#050706]">
        <div className="w-full max-w-[880px] mx-auto space-y-1.5">
          {(listening || transcribing || voiceInterim || voiceError) && (
            <div className="px-3.5 py-2 rounded-2xl bg-[#0e1512]/95 border border-sky-400/35 text-xs flex items-center justify-between gap-2">
              {voiceError ? (
                <span className="text-red-300 flex-1">{voiceError}</span>
              ) : transcribing ? (
                <span className="text-sky-300 flex-1">A transcrever áudio literal em PT-PT…</span>
              ) : (
                <div className="min-w-0 flex-1">
                  <p className="text-emerald-300 truncate">
                    {voiceMode === 'whisper'
                      ? `A gravar PT-PT (${formatTimer(recordSeconds)}) · toca em Parar para transcrever`
                      : voiceInterim || 'Escuta contínua PT-PT ativa… podes falar normalmente'}
                  </p>
                </div>
              )}
              <div className="flex items-center gap-1.5 shrink-0">
                {listening && groqKey.trim() && getSpeechRecognitionCtor() && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextEngine = voiceMode === 'speech' ? 'whisper' : 'speech';
                      setPreferredVoiceEngine(nextEngine);
                      void handleVoiceToggle(nextEngine);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/8 text-sky-300 font-medium"
                  >
                    {voiceMode === 'speech' ? 'Groq Whisper' : 'Contínuo PT-PT'}
                  </button>
                )}
                {listening && (
                  <button
                    type="button"
                    onClick={stopVoiceCapture}
                    className="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-200 font-semibold"
                  >
                    Parar
                  </button>
                )}
              </div>
            </div>
          )}

          {videoAnalyzingText && (
            <div className="px-3.5 py-2 rounded-2xl bg-[#0e1512]/95 border border-emerald-400/35 text-xs text-emerald-300">
              {videoAnalyzingText}
            </div>
          )}

          {attachError && <p role="alert" className="text-xs text-amber-300 px-1">{attachError}</p>}
          {composerNotice && <p role="status" aria-live="polite" className="text-xs font-semibold text-sky-200 px-1">{composerNotice}</p>}
          {attachments.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-1">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#101714] border border-white/12 text-xs text-zinc-200 shrink-0"
                >
                  {att.kind === 'image' && att.dataUrl ? (
                    <img src={att.dataUrl} alt={att.name} className="w-6 h-6 rounded object-cover" />
                  ) : att.kind === 'video' ? (
                    <Film className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <FileText className="w-4 h-4 text-sky-400" />
                  )}
                  <span className="max-w-[110px] truncate">{att.name}</span>
                  <button
                    type="button"
                    aria-label="Remover anexo"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                    className="p-0.5 text-zinc-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {editingFromId && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-100">
              <span className="flex-1">✏️ A editar pergunta — enviar substitui a partir daqui.</span>
              <button type="button" aria-label="Cancelar edição" onClick={() => { setEditingFromId(null); setInput(''); setAttachments([]); }} className="shrink-0 min-h-[36px] px-2 font-bold">Cancelar</button>
            </div>
          )}
          {quoted && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-[11px] text-zinc-300">
              <span className="flex-1 truncate">↩ A responder a: {quoted.excerpt}</span>
              <button type="button" aria-label="Cancelar citação" onClick={() => setQuoted(undefined)} className="text-zinc-400 hover:text-white shrink-0"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          {ideaOpen && (
            <div className="p-3 rounded-2xl bg-[#101613]/97 border border-white/12 space-y-2" aria-label="Sugestões para o teu pedido" data-sugestoes="sugestoes-chips-v468">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Melhorar o meu pedido</p>
              <button type="button" onClick={() => applySuggestion(promptSuggestions.improved)} className="w-full text-left min-h-[44px] px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[13px] leading-relaxed text-zinc-100">
                {promptSuggestions.improved}
              </button>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Próximos pedidos neste tema</p>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {promptSuggestions.nextPrompts.map((t) => (
                  <button key={t} type="button" title={t} onClick={() => applySuggestion(t)} className="h-9 shrink-0 max-w-[240px] truncate px-3 rounded-full bg-white/[0.04] border border-white/12 text-[12.5px] text-zinc-300 text-left">{t}</button>
                ))}
              </div>
            </div>
          )}

          {!ideaOpen && !mentionTail && !showGalleryCommands && promptSuggestions.completions.length > 0 && (
            <div className="flex flex-nowrap gap-1.5 px-0.5 max-w-full overflow-x-auto no-scrollbar" aria-label="Completar o que estás a escrever" data-sugestoes="sugestoes-chips-v468">
              {promptSuggestions.completions.map((chip) => (
                <button key={chip.label} type="button" onClick={() => applySuggestion(chip.append, true)} className="h-9 shrink-0 whitespace-nowrap px-3 rounded-full bg-white/[0.04] border border-white/12 text-[12.5px] font-medium text-zinc-300 active:bg-white/10">{chip.label}</button>
              ))}
            </div>
          )}

          {mentionTail && (
            <div className="p-2 rounded-2xl bg-[#0e1512]/95 border border-sky-400/30" aria-label="Escolher foto da galeria">
              <p className="px-1 pb-1.5 text-[11px] font-semibold text-sky-300">🎭 Personagens e 📸 @foto da galeria — toca para escolher</p>
              {characterCandidates.length > 0 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2" aria-label="Personagens" data-personagens="personagens-opsis-leve-v475">
                  {characterCandidates.map((c) => (
                    <button key={c.id} type="button" onClick={() => applyCharacterMention(c.handle)}
                      className="shrink-0 min-h-[44px] px-3 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[12px] font-bold text-emerald-200">
                      🎭 @{c.handle}
                    </button>
                  ))}
                  {characterCandidates.flatMap((c) => c.looks.map((l) => (
                    <button key={l.id} type="button" onClick={() => applyCharacterMention(`${c.handle}:${l.name}`)}
                      className="shrink-0 min-h-[44px] px-3 rounded-full bg-white/6 border border-white/14 text-[12px] font-semibold text-zinc-200">
                      @{c.handle}:{l.name}
                    </button>
                  )))}
                </div>
              )}
              {mentionCandidates.length ? (
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {mentionCandidates.map((item) => (
                    <button key={item.id} type="button" onClick={() => applyMention(item)} className="shrink-0 w-[72px] text-left active:scale-[0.98]">
                      <img src={item.imageUrl} alt={galleryItemLabel(item)} referrerPolicy="no-referrer" className="w-[72px] h-14 rounded-xl object-cover border border-white/12" />
                      <span className="block mt-0.5 text-[9px] leading-tight text-zinc-300 truncate">@{galleryItemLabel(item)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="px-1 text-[11px] text-zinc-400">{characterCandidates.length ? 'Ou escolhe uma foto da galeria com outro nome.' : 'Sem fotos com esse nome. Usa /search ' + (mentionTail[1] || 'gato') + ' para importar das bibliotecas.'}</p>
              )}
            </div>
          )}
          {showGalleryCommands && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar px-0.5" aria-label="Comandos da galeria">
              {['/myphotos', '/search gato', '-fundo noite', '-fotos', '-buscar gato', '/ajuda'].map((cmd) => (
                <button key={cmd} type="button" onClick={() => { setInput(cmd === '-buscar gato' ? '-buscar ' : cmd === '/search gato' ? '/search ' : cmd === '-fundo noite' ? '-fundo ' : cmd); requestAnimationFrame(() => textareaRef.current?.focus()); }} className="shrink-0 min-h-[36px] px-3 rounded-full bg-sky-500/12 border border-sky-400/30 text-[11px] font-semibold text-sky-200">
                  {cmd}
                </button>
              ))}
            </div>
          )}

          {projectSuggestion && (
            <div className="p-3 rounded-2xl bg-[#0e1a14]/97 border border-emerald-400/35 shadow-xl" role="status">
              <p className="text-[13px] leading-snug text-zinc-100">
                <span className="mr-1.5">{projectSuggestion.icon}</span>
                Estamos a falar do projeto <b>{projectSuggestion.name}</b>. Queres que eu o adicione ao painel e guarde a memória/skill para continuarmos sem começar do zero?
              </p>
              <div className="mt-2.5 flex gap-2">
                <button type="button" onClick={onAcceptProjectSuggestion} className="min-h-[44px] flex-1 rounded-xl bg-emerald-400 text-zinc-950 text-sm font-black">Sim, adicionar</button>
                <button type="button" onClick={onDismissProjectSuggestion} className="min-h-[44px] flex-1 rounded-xl bg-white/8 border border-white/12 text-sm font-bold text-zinc-200">Não</button>
              </div>
            </div>
          )}

          <div className="sm-composer flex flex-col gap-0.5 p-2 rounded-[26px] bg-[#101613]/95 backdrop-blur-md border border-white/12 shadow-2xl shadow-black/60" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const files = Array.from(e.dataTransfer?.files || []); if (files.length) { e.preventDefault(); void processFiles430(files); } }}>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,audio/*,.pdf,.txt,.md,.json,.js,.ts,.tsx,.py,.html,.css,.csv"
              onChange={handleFileChange}
              className="hidden"
            />

            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" aria-label="Tirar foto com a câmara" />
            <textarea
              ref={textareaRef}
              onPaste={(e) => { const files = Array.from(e.clipboardData?.files || []); if (files.length) { e.preventDefault(); void processFiles430(files); } }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={1}
              lang="pt-PT"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="sentences"
              spellCheck={false}
              placeholder="Escreve aqui…"
              className="sm-composer-input w-full max-h-36 min-h-[48px] py-2 px-2 bg-transparent text-[15px] leading-snug text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none" aria-label="Mensagem"
            />
            <div className="sm-composer-bar flex items-center gap-1 max-w-full">
            {/* menu-compositor-v455: Internet/ideias/raciocinio/imagens/foto
                juntos num unico botao com menu dropdown, nas duas
                orientacoes, para libertar espaco no compositor. */}
            <div className="relative shrink-0">
              <button type="button" onClick={() => setComposerMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={composerMenuOpen} aria-label="Opções do compositor: anexar, câmara, internet, ideias, raciocínio e imagens" className={`min-h-[48px] px-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-black border transition-colors ${composerMenuOpen ? 'bg-emerald-500 text-zinc-950 border-emerald-300' : 'bg-white/6 text-zinc-100 border-white/12'}`}>☰ Opções</button>
              {composerMenuOpen && (
                <div role="menu" aria-label="Opções do compositor" className="sm-composer-menu absolute bottom-[calc(100%+8px)] left-0 z-50 w-[280px] max-w-[86vw] rounded-2xl border border-white/14 bg-[#121a16] shadow-2xl shadow-black/70 p-1.5">
                  <button type="button" role="menuitem" className="sm-composer-menu-item" onClick={() => { setComposerMenuOpen(false); setComposerNotice('📎 Anexos: imagem, vídeo, PDF, áudio ou ficheiro (máx. 4). Também podes colar/arrastar.'); fileInputRef.current?.click(); }}><span>📎 Anexar ficheiro</span><span className="sm-composer-menu-state">imagem · vídeo · PDF</span></button>
                  <button type="button" role="menuitem" className="sm-composer-menu-item" onClick={() => { setComposerMenuOpen(false); cameraInputRef.current?.click(); }}><span>📷 Tirar foto</span><span className="sm-composer-menu-state">câmara</span></button>
                  <button type="button" role="menuitem" aria-pressed={webSearchEnabled} aria-label={internetButtonLabel(webSearchEnabled)} className="sm-composer-menu-item" onClick={() => { onToggleWebSearch(); setComposerNotice(webSearchEnabled ? '🌐 Internet desligada: respostas sem pesquisa web.' : '🌐 Internet ligada: pesquisa web automática com fontes.'); }}><span>🌐 Internet</span><span className="sm-composer-menu-state">{webSearchEnabled ? 'ligada ✓' : 'desligada'}</span></button>
                  <button type="button" role="menuitem" aria-pressed={ideaOpen} className="sm-composer-menu-item" onClick={() => { setComposerMenuOpen(false); setIdeaOpen((v) => !v); }}><span>💡 Ideias e melhorar pedido</span><span className="sm-composer-menu-state">{ideaOpen ? 'aberto ✓' : 'abrir'}</span></button>
                  <button type="button" role="menuitem" data-traduzir-prompt="traduzir-prompt-v467" aria-label="Melhorar e traduzir o prompt da imagem para inglês" className="sm-composer-menu-item" onClick={() => { setComposerMenuOpen(false); const asked = input.trim(); if (asked.length < 3) { setComposerNotice('✨ Escreve primeiro o pedido da imagem (ex.: cria uma imagem de um farol à noite) e depois toca aqui para traduzir/melhorar.'); return; } const scene = parseChatSdRequest(asked)?.prompt || asked; const hasPhoto = attachments.some((a) => a.kind === 'image' && a.dataUrl); /* personagens-opsis-leve-v475 */ const charExp = expandCharacterMentions(asked); const en = applyCharacterFragment((hasPhoto && isIdentityRequest(asked) ? buildIdentityPrompt(asked, true) : null) || buildImagePromptV467(expandCharacterMentions(scene).sceneText), charExp); setInput(`cria uma imagem: ${en}`); setComposerNotice('✨ Prompt traduzido/melhorado para inglês (sujeito primeiro) — revê e envia quando quiseres.'); requestAnimationFrame(() => textareaRef.current?.focus()); }}><span>✨ Melhorar/traduzir prompt</span><span className="sm-composer-menu-state">imagem PT→EN</span></button>
                  <button type="button" role="menuitem" aria-label="Modo de raciocínio" className="sm-composer-menu-item" onClick={() => { const next = reasoningMode === 'basic' ? 'medium' : reasoningMode === 'medium' ? 'super' : 'basic'; onReasoningModeChange(next); setComposerNotice(`🧠 Raciocínio: ${{basic:'⚡ Básico (rápido)',medium:'🧠 Médio (Dual verifica)',super:'🔬 Super (máximo, mais lento)'}[next]}`); }}><span>🧠 Raciocínio</span><span className="sm-composer-menu-state">{{basic:'⚡ Básico',medium:'🧠 Médio',super:'🔬 Super'}[reasoningMode]} ›</span></button>
                  <button type="button" role="menuitem" data-image-engine="tres-modos-imagem-v417" aria-label="Quem faz as imagens: FLUX, a nossa Kaggle ou Ambas" className="sm-composer-menu-item" onClick={() => { const next = nextChatImageEngine(imageEngine); setImageEngine(next); setChatImageEngine(next); setComposerNotice(next === 'flux' ? `🎨 Imagens: só FLUX (professor, rápido). Restam ${getFluxQuota().remainingImages}/57 hoje (${getFluxQuota().sourceLabel}).` : next === 'kaggle' ? '🎨 Imagens: só a nossa (SDXL no Kaggle, aluno, sem gastar FLUX).' : `🎨 Imagens: Ambas — FLUX já (restam ${getFluxQuota().remainingImages}/57 hoje, ${getFluxQuota().sourceLabel}) + SDXL na fila Kaggle.`); }}><span>🎨 Quem faz as imagens</span><span className="sm-composer-menu-state">{CHAT_IMAGE_ENGINE_LABEL[imageEngine]} ›</span></button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleVoiceToggle()}
              disabled={transcribing}
              aria-label={listening ? 'Parar ditado' : 'Ditar por voz'}
              className={`sm-composer-mic ml-auto min-h-[48px] min-w-[48px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                listening
                  ? 'bg-red-500 text-white'
                  : transcribing
                    ? 'bg-sky-500/30 text-sky-200'
                    : 'bg-white/6 hover:bg-white/12 text-zinc-300'
              }`}
            >
              {listening ? (
                voiceMode === 'whisper' ? (
                  <Square className="w-4 h-4 fill-current" />
                ) : (
                  <MicOff className="w-5 h-5" />
                )
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); handleSend(); }}
              onClick={handleSend}
              disabled={sendButtonState(!!input.trim() || attachments.length > 0, isThinking) !== 'ready'}
              aria-label={sendButtonState(!!input.trim() || attachments.length > 0, isThinking) === 'busy' ? 'A responder…' : 'Enviar mensagem'}
              title={sendButtonState(!!input.trim() || attachments.length > 0, isThinking) === 'disabled' ? 'Escreve ou anexa algo para enviar' : 'Enviar mensagem'}
              className={`sm-composer-send min-h-[48px] min-w-[48px] rounded-full flex items-center justify-center shrink-0 transition-colors ${sendButtonState(!!input.trim() || attachments.length > 0, isThinking) === 'ready' ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950' : 'bg-white/8 text-zinc-600 cursor-not-allowed'}`}
            >
              <ArrowUp className="w-5 h-5 stroke-[2.5]" />
            </button>
            </div>
          </div>
          <p className="kb-hide text-center text-[10px] text-zinc-600 pt-0.5">Space Memory pode errar · {memoryFactsCount} factos · {lessonsCount} lições · {activeRulesCount} {activeRulesCount === 1 ? 'regra' : 'regras'}</p>
        </div>
      </div>

      <ResearchPdfModal open={pdfOpen} initialTopic={pdfTopic} initialPurpose={pdfPurpose} onClose={() => setPdfOpen(false)} />
      <LinkVideoModal
        item={viewerState?.item ?? null}
        initialTab={viewerState?.tab ?? 'visual'}
        onClose={() => setViewerState(null)}
      />
    </div>
  );
};
