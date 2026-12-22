// identidade-preservada-v470: foto de pessoa anexada/referência +
// pedido simples em linguagem natural («põe-me numa praia», «muda a
// roupa») -> a app constrói sozinha o prompt completo profissional:
// manter exatamente o mesmo rosto/identidade/traços/idade, mudar só o
// pedido, fotorrealista, sem trocar a pessoa. Sem foto, não inventa
// rosto: devolve null e o fluxo normal segue.
export const IDENTITY_V470 = 'identidade-preservada-v470';

const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Pedido simples sobre a pessoa da foto (1ª pessoa ou edição direta). */
export function isIdentityRequest(text: string): boolean {
  const t = norm(text);
  return /\b(poe-me|coloca-me|mete-me|poe me|coloca me|muda-me|troca-me|vestir-me|comigo|eu numa|eu num|eu na|eu no)\b/.test(t)
    || /\b(muda|troca|transforma|poe|coloca|tira|remove|acrescenta)\b[^.]{0,40}\b(roupa|fundo|cenario|praia|cidade|noite|dia|ceu|estilo|cabelo|chapeu|oculos)\b/.test(t)
    || /\b(mesma pessoa|mesmo rosto|manter o rosto|sem trocar a pessoa|identidade)\b/.test(t);
}

const SCENES: Array<{ pt: RegExp; en: string }> = [
  { pt: /\bpraia\b/, en: 'on a sunny beach, sand and sea behind' },
  { pt: /\bcidade\b/, en: 'in a modern city street' },
  { pt: /\blisboa\b/, en: 'in Lisbon, Portugal, tram and old town behind' },
  { pt: /\bfloresta\b/, en: 'in a green forest' },
  { pt: /\bmontanha\b/, en: 'in the mountains' },
  { pt: /\bneve\b/, en: 'in the snow' },
  { pt: /\bnoite\b/, en: 'at night, city lights' },
  { pt: /por do sol/, en: 'at sunset, warm golden light' },
  { pt: /\bgala\b/, en: 'at an elegant gala event' },
  { pt: /\bcafe\b/, en: 'in a cosy café' },
  { pt: /\bparque\b/, en: 'in a green park' },
  { pt: /\broupa\b/, en: 'wearing a new stylish outfit' },
  { pt: /\bchapeu\b/, en: 'wearing a hat' },
  { pt: /\boculos\b/, en: 'wearing sunglasses' },
];

/** Prompt profissional completo. Só com foto: sem foto devolve null
 *  (nunca inventar um rosto/identidade). */
export function buildIdentityPrompt(request: string, hasPhoto: boolean): string | null {
  if (!hasPhoto) return null;
  const t = norm(request);
  const scene = SCENES.find((s) => s.pt.test(t))?.en;
  const change = scene || `with this change only: ${request.trim().slice(0, 160)}`;
  return [
    'the exact same person from the reference photo,',
    'preserve identity exactly: same face, same facial features, same age, same skin tone, same hair, recognizable as the same individual,',
    `change only what was asked: the person ${change},`,
    'everything else about the person unchanged, do not swap or replace the person, no different face, no younger or older version,',
    'photorealistic, natural skin texture, sharp focus, professional photography, natural light, correct anatomy, single person',
  ].join(' ');
}

export const IDENTITY_NEGATIVE =
  'different person, changed face, identity swap, younger, older, deformed hands, extra fingers, cartoon, illustration, blurry';

export function identityPromptNote(prompt: string): string {
  return `🪪 **Identidade preservada automaticamente** — construí o prompt completo a partir do teu pedido simples. Podes editá-lo e reenviar:\n\n\`cria uma imagem: ${prompt}\``;
}

export function validateIdentityV470(): boolean {
  const praia = buildIdentityPrompt('põe-me numa praia', true);
  const roupa = buildIdentityPrompt('muda a roupa', true);
  const semFoto = buildIdentityPrompt('põe-me numa praia', false);
  return isIdentityRequest('põe-me numa praia') && isIdentityRequest('muda a roupa')
    && !isIdentityRequest('cria uma imagem de um farol')
    && !!praia && praia.includes('same face') && praia.includes('preserve identity exactly')
    && praia.includes('beach') && praia.includes('photorealistic')
    && praia.includes('do not swap')
    && !!roupa && roupa.includes('outfit')
    && semFoto === null;
}
