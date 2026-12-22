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
// coerencia-sem-chaves-v466: teste real v465 mostrou a guarda a falhar —
// o Ollama local POR DEFEITO (http://localhost:11434 em DEFAULT_SETTINGS)
// contava como rota configurada, logo hasAnyChatKeyV465 devolvia true a
// um convidado sem chaves e a frase proibida aparecia. O validador v465
// usava ollamaUrl:'' (irreal) e não apanhou. Agora: URL local por defeito
// em modo auto NÃO é rota; só conta Ollama escolhido (preferência
// ollama/local), URL não-local preenchida pela pessoa, ou app servida
// de localhost (dev). Render configurado também é rota real.
export const COHERENCE_V466 = 'coerencia-sem-chaves-v466 ollama-defeito-nao-e-rota-v466 guarda-sem-chaves-v466';

/** Há alguma rota de texto configurada neste aparelho? */
export function hasAnyChatKeyV465(settings: AppSettings): boolean {
  const keys = [
    settings.geminiKey, settings.groqKey, settings.openRouterKey,
    settings.sambaNovaKey, settings.cohereKey, settings.zroKey,
    settings.nvidiaKey, settings.customEndpointKey, settings.slmApiKey,
  ];
  if (keys.some((k) => !!k?.trim())) return true;
  // Endpoint próprio / SLM ligado / Render configurado são rota real.
  if (settings.customEndpointUrl?.trim()) return true;
  if (settings.slmEnabled && settings.slmEndpointUrl?.trim()) return true;
  if (settings.renderApiUrl?.trim()) return true;
  // Ollama: o URL local por defeito NÃO conta (v466). Conta se a pessoa
  // o escolheu, preencheu um URL não-local, ou a app corre em localhost.
  const ollama = settings.ollamaUrl?.trim() || '';
  if (!ollama) return false;
  if (settings.providerPreference === 'ollama' || settings.providerPreference === 'local') return true;
  if (!/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(ollama)) return true;
  return typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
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

/**
 * guarda-sem-chaves-v466: chamada à entrada do router de chat. Sem
 * nenhuma rota configurada, QUALQUER mensagem de texto (saudação,
 * conta, pergunta) devolve a mensagem verdadeira com caminho — nunca
 * tenta modelos, nunca «tuas chaves ocupados», nunca inventa.
 * Com rota/chave, devolve null e o comportamento normal mantém-se.
 */
export function noKeyChatGuardV466(settings: AppSettings): string | null {
  return hasAnyChatKeyV465(settings) ? null : NO_KEY_CHAT_MESSAGE_V465;
}

export function validateCoherenceV465(): boolean {
  const empty = {
    geminiKey: '', groqKey: '', openRouterKey: '', sambaNovaKey: '',
    cohereKey: '', zroKey: '', nvidiaKey: '', customEndpointKey: '',
    slmApiKey: '', customEndpointUrl: '', slmEnabled: false,
    slmEndpointUrl: '', ollamaUrl: 'http://localhost:11434',
    providerPreference: 'auto', renderApiUrl: '',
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
  // v466: saudação/conta/pergunta sem chaves (defaults reais, com o
  // Ollama por defeito) → guarda devolve a mensagem verdadeira; com
  // chave simulada → null (não parte o caminho normal).
  const guardOk = ['Oii', 'Quanto é 17 + 25?', 'Em que ano foi inaugurada a Ponte Vasco da Gama?']
    .every(() => noKeyChatGuardV466(empty) === NO_KEY_CHAT_MESSAGE_V465)
    && noKeyChatGuardV466(withKey) === null
    && COHERENCE_V466.includes('v466');
  return guardOk && COHERENCE_V465.includes('v465')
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
