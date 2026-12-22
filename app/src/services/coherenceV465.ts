// coerencia-v465 — teste real como convidado sem chaves (v464) falhou
// texto 5/5 com «modelos das tuas chaves» a quem não tem chaves.
// Honesto: não há rota conversacional verdadeiramente sem chaves no
// código (OVH/Puter/Pollinations removidos, não re-adicionar). Sem
// chaves, a app diz a verdade simples e dá o caminho direto para a
// chave gratuita — nunca resposta inventada, nunca «tuas chaves
// ocupadas» sem chaves. As chaves de cada pessoa ficam no telemóvel
// dela; ninguém precisa de pôr a sua API no lado de outra pessoa.
import type { AppSettings } from '../types/spaceMemory';
import { validateDirectPrompt } from './imageStudioSd';
import { EVAL_CASES, judgeEvalAnswer } from './evalToolV459';

export const COHERENCE_V465 = 'coerencia-v465 convidado-sem-chaves-v465 prompt-atributos-v465';

/** Há alguma rota de texto configurada neste aparelho? */
export function hasAnyChatKeyV465(settings: AppSettings): boolean {
  const keys = [
    settings.geminiKey, settings.groqKey, settings.openRouterKey,
    settings.sambaNovaKey, settings.cohereKey, settings.zroKey,
    settings.nvidiaKey, settings.customEndpointKey, settings.slmApiKey,
  ];
  if (keys.some((k) => !!k?.trim())) return true;
  // Endpoint próprio / SLM / Ollama locais também são rota real.
  return !!settings.customEndpointUrl?.trim()
    || !!(settings.slmEnabled && settings.slmEndpointUrl?.trim())
    || !!settings.ollamaUrl?.trim();
}

/** Mensagem verdadeira para convidado sem chaves, com caminho direto. */
export const NO_KEY_CHAT_MESSAGE_V465 =
  'Ainda não consigo conversar: neste aparelho não há nenhuma chave de IA guardada, e sem chave não tenho modelo para responder — não vou inventar uma resposta. '
  + 'Para ligar em 1 minuto: toca em ☰ → Definições → «Chaves API e Ligações» e cola uma chave gratuita do Google AI Studio (aistudio.google.com/apikey). '
  + 'A chave fica só neste telemóvel. Entretanto, o painel «⚡ Primeiro resultado sem chaves» e pedir uma imagem já funcionam sem chave.';

/** Falha de chat coerente com o estado real das chaves. */
export function chatFailureMessageV465(settings: AppSettings): string {
  return hasAnyChatKeyV465(settings)
    ? 'Os modelos das tuas chaves estão ocupados neste minuto. Não perdi a tua mensagem — espera uns segundos e toca em enviar outra vez.'
    : NO_KEY_CHAT_MESSAGE_V465;
}

export function validateCoherenceV465(): boolean {
  const empty = {
    geminiKey: '', groqKey: '', openRouterKey: '', sambaNovaKey: '',
    cohereKey: '', zroKey: '', nvidiaKey: '', customEndpointKey: '',
    slmApiKey: '', customEndpointUrl: '', slmEnabled: false,
    slmEndpointUrl: '', ollamaUrl: '',
  } as unknown as AppSettings;
  const withKey = { ...empty, geminiKey: 'x' } as AppSettings;
  // Bateria de coerência (sem gastar quota): casos de texto julgados
  // por código + atributos de imagem preservados no prompt final.
  const byId = (id: string) => EVAL_CASES.find((c) => c.id === id);
  const textOk = ['coerencia-saudacao', 'coerencia-oi-sem-imagem',
    'coerencia-conta-17-25', 'coerencia-slogan-padaria',
    'coerencia-facto-ponte', 'coerencia-codigo-pedido',
    'coerencia-codigo-nao-pedido'].every((id) => !!byId(id));
  const conta = byId('coerencia-conta-17-25');
  const gato = validateDirectPrompt('um gato laranja', 'a cute domestic cat, close-up portrait, soft natural light, photorealistic, highly detailed');
  const praia = validateDirectPrompt('um cão preto na praia ao pôr do sol, estilo anime', 'a cute domestic dog running');
  const lisboa = validateDirectPrompt('um elétrico amarelo em Lisboa à noite, aguarela', 'a Lisbon tram');
  return COHERENCE_V465.includes('v465')
    && !hasAnyChatKeyV465(empty) && hasAnyChatKeyV465(withKey)
    && chatFailureMessageV465(empty) === NO_KEY_CHAT_MESSAGE_V465
    && !/tuas chaves estão ocupados/.test(chatFailureMessageV465(empty))
    && /tuas chaves estão ocupados/.test(chatFailureMessageV465(withKey))
    && textOk && !!conta && judgeEvalAnswer(conta, '42').passed
    && !judgeEvalAnswer(conta, 'São 41.').passed
    && /orange cat|cat.*orange/i.test(gato.prompt)
    && /black dog|dog.*black/i.test(praia.prompt)
    && /beach/i.test(praia.prompt) && /sunset/i.test(praia.prompt)
    && /anime/i.test(praia.prompt)
    && /yellow/i.test(lisboa.prompt) && /lisbon/i.test(lisboa.prompt)
    && /night/i.test(lisboa.prompt) && /watercolor/i.test(lisboa.prompt);
}
