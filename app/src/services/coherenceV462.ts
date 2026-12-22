// coerencia-saudacao-v462: saudação/conversa normal responde conversa
// normal — nunca código nem tema antigo de outra conversa. Caso real
// (fotos Joao 2026-12-22): «Esta tudo bem??» numa conversa antiga de
// script Python recebeu 71 linhas de código não pedido.
export const COHERENCE_V462 = 'coerencia-saudacao-v462';

const GREETING = /^(oi+|ola|hey|alo|bom dia|boa tarde|boa noite|boas|esta tudo bem|ta tudo bem|tudo bem|como estas|como esta|como vai|como vais|como te sentes|que tal|entao|e ai)( contigo| consigo)?[?!.…\s]*$/;

export function isGreetingOnly(raw: string): boolean {
  const t = String(raw || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 40) return false;
  return GREETING.test(t);
}

/** Resposta a saudação com código = incoerente (guardrail de saída). */
export function greetingReplyLooksWrong(reply: string): boolean {
  return /```|#!\/|def\s+\w+\(|<html|function\s+\w+\(/.test(String(reply || ''));
}

export function validateCoherenceV462(): boolean {
  return COHERENCE_V462.includes('v462')
    && isGreetingOnly('Oi, tudo bem?')
    && isGreetingOnly('Esta tudo bem??')
    && isGreetingOnly('bom dia')
    && !isGreetingOnly('oi, faz um script python')
    && !isGreetingOnly('tudo bem com o código que pediste ontem? explica')
    && greetingReplyLooksWrong('```python\nprint(1)\n```')
    && !greetingReplyLooksWrong('Tudo bem por aqui! E contigo?');
}
