// fluxo-mensagem-formatacao-sem-fugas-v240: fluxo inicial/profissional da
// mensagem, formatacao segura e testes de mensagens/galeria sem expor chaves.
import { redactSecrets, safeExternalUrl } from './securityAudit';

export const messageFlowVersion = 'fluxo-mensagem-formatacao-sem-fugas-v240';
export const MESSAGE_FLOW_KNOWLEDGE = 'FLUXO MENSAGEM v240 (fluxo-mensagem-formatacao-sem-fugas-v240): ao enviar, a app mostra Recebido -> Contexto/memoria -> IA/ferramenta -> Verificacao -> Resposta, com passos reais ao vivo, tempo decorrido e botao Parar; markdown profissional (titulos, listas com marcadores/checks, links seguros, tabelas, codigo em cartao) sem HTML cru; segredos/chaves sao removidos da apresentacao, historico e erros antes de sair; galeria testada por integridade sem mostrar chaves.';

export type MessagePhase = 'recebido' | 'contexto' | 'trabalho' | 'verificacao' | 'resposta';
export const MESSAGE_PHASES: Array<{ id: MessagePhase; label: string }> = [
  { id: 'recebido', label: 'Recebido' },
  { id: 'contexto', label: 'Contexto' },
  { id: 'trabalho', label: 'IA / ferramenta' },
  { id: 'verificacao', label: 'Verificação' },
  { id: 'resposta', label: 'Resposta' },
];

export function phaseForStatus(status: string, streaming = false): MessagePhase {
  if (streaming) return 'resposta';
  const s = (status || '').toLowerCase();
  if (/verific|sandbox|cr[ií]tico|dual|fundir|validar|testar|compilar/.test(s)) return 'verificacao';
  if (/mem[oó]ria|contexto|perceber|regra|liç|projeto|hist[oó]rico/.test(s)) return 'contexto';
  if (/recebid|a enviar|na fila/.test(s)) return 'recebido';
  return 'trabalho';
}

export function phaseIndex(phase: MessagePhase): number {
  return Math.max(0, MESSAGE_PHASES.findIndex((p) => p.id === phase));
}

/** Texto seguro para mostrar/guardar no historico: sem chaves nem HTML ativo. */
export function safeMessageText(text: string): string {
  return redactSecrets(String(text || ''))
    .replace(/<script[\s\S]*?<\/script>/gi, '[script removido]')
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, 'javascript removido:');
}

export interface MarkdownLink { label: string; url: string }
export function parseMarkdownLink(token: string): MarkdownLink | null {
  const m = token.match(/^\[([^\]]{1,160})\]\((https?:\/\/[^\s)]+)\)$/i);
  if (!m) return null;
  const url = safeExternalUrl(redactSecrets(m[2]));
  return url ? { label: safeMessageText(m[1]), url } : null;
}

export function trimUrlPunctuation(url: string): { url: string; tail: string } {
  const m = url.match(/^(.*?)([.,;:!?]+)?$/);
  return { url: m?.[1] || url, tail: m?.[2] || '' };
}

export interface GalleryIntegrityItem { id?: unknown; name?: unknown; imageUrl?: unknown; projectId?: unknown; prompt?: unknown }
export function validateGalleryIntegrity(items: GalleryIntegrityItem[]): { ok: boolean; detail: string } {
  const list = Array.isArray(items) ? items : [];
  const ids = new Set<string>();
  let broken = 0; let duplicates = 0; let secretText = 0;
  for (const item of list) {
    const id = String(item?.id || ''); const url = String(item?.imageUrl || '');
    if (!id || !url || !String(item?.projectId || '')) broken++;
    if (id && ids.has(id)) duplicates++; if (id) ids.add(id);
    const visible = `${String(item?.name || '')} ${String(item?.prompt || '')}`;
    if (redactSecrets(visible) !== visible) secretText++;
  }
  const ok = broken === 0 && duplicates === 0;
  return { ok, detail: `${list.length} imagens · ${broken} incompletas · ${duplicates} duplicadas · ${secretText} textos com segredo removido na apresentação` };
}

export function validateMessageFlow(): { ok: boolean; detail: string } {
  const secret = 'gsk_' + 'A'.repeat(24);
  const checks = [
    phaseForStatus('A perceber o pedido e o contexto (Memória)') === 'contexto',
    phaseForStatus('Sandbox a verificar o código') === 'verificacao',
    phaseForStatus('', true) === 'resposta',
    !safeMessageText(`chave ${secret}`).includes(secret),
    !safeMessageText('https://x.test/?api_key=segredo123456').includes('segredo123456'),
    !safeMessageText('<script>alert(1)</script>').includes('<script>'),
    parseMarkdownLink('[Fonte](https://example.com/a)')?.label === 'Fonte',
    parseMarkdownLink('[Mau](javascript:alert(1))') === null,
    trimUrlPunctuation('https://example.com/a.').tail === '.',
    validateGalleryIntegrity([{ id: '1', name: 'gato', imageUrl: 'data:image/png;base64,x', projectId: 'p' }]).ok,
    !validateGalleryIntegrity([{ id: '1', name: 'x', imageUrl: '', projectId: 'p' }]).ok,
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} verificações de fluxo/formatação/galeria sem fugas` };
}
