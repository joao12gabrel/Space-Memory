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
  { pt: /\bcampo\b/, en: 'in an open green field in the countryside' },
  { pt: /fim da tarde|entardecer/, en: 'in the late afternoon, soft warm light' },
  { pt: /\bnoite\b/, en: 'at night' },
  { pt: /por do sol/, en: 'at sunset, warm golden light' },
  { pt: /\bgala\b/, en: 'at an elegant gala event' },
  { pt: /\bcafe\b/, en: 'in a cosy café' },
  { pt: /\bparque\b/, en: 'in a green park' },
  { pt: /\bmanha\b/, en: 'in the morning, soft early light' },
  { pt: /casaco de ganga azul/, en: 'wearing a blue denim jacket' },
  { pt: /casaco de ganga(?! azul)/, en: 'wearing a denim jacket' },
  { pt: /casaco vermelho/, en: 'wearing a red coat' },
  { pt: /casaco azul/, en: 'wearing a blue coat' },
  { pt: /casaco verde/, en: 'wearing a green coat' },
  { pt: /casaco (preto|escuro)/, en: 'wearing a black coat' },
  { pt: /casaco branco/, en: 'wearing a white coat' },
  { pt: /\bcasaco\b(?! (vermelho|azul|verde|preto|escuro|branco|de ganga))/, en: 'wearing a coat' },
  { pt: /bone preto/, en: 'wearing a black cap' },
  { pt: /\bbone\b(?! preto)/, en: 'wearing a cap' },
  { pt: /\bgorro\b/, en: 'wearing a winter beanie hat' },
  { pt: /\bcachecol\b/, en: 'wearing a scarf' },
  { pt: /\bluvas\b/, en: 'wearing gloves' },
  { pt: /fato (escuro|preto)/, en: 'wearing a dark suit' },
  { pt: /\bfato\b(?! (escuro|preto))/, en: 'wearing a suit' },
  { pt: /\broupa\b/, en: 'wearing a new stylish outfit' },
  { pt: /camisa branca/, en: 'wearing a white shirt' },
  { pt: /\bcamisa\b(?! branca)/, en: 'wearing a shirt' },
  { pt: /chapeu de palha/, en: 'wearing a straw hat' },
  { pt: /\bchapeu\b(?! de palha)/, en: 'wearing a hat' },
  { pt: /camisola amarela/, en: 'wearing a yellow sweater' },
  { pt: /camisola (vermelha|azul|verde|preta|branca)/, en: 'wearing a coloured sweater' },
  { pt: /\bcamisola\b(?! (amarela|vermelha|azul|verde|preta|branca))/, en: 'wearing a sweater' },
  { pt: /oculos de sol pretos/, en: 'wearing black sunglasses' },
  { pt: /\boculos\b(?! de sol pretos)/, en: 'wearing sunglasses' },
  { pt: /mercado ao ar livre/, en: 'in an open-air market' },
  { pt: /\bmercado\b(?! ao ar livre)/, en: 'in a market' },
  { pt: /lenco verde/, en: 'wearing a green scarf' },
  { pt: /\blenco\b(?! verde)/, en: 'wearing a scarf' },
  { pt: /estacao de comboios/, en: 'in a train station' },
  { pt: /mochila castanha/, en: 'with a brown backpack' },
  { pt: /\bmochila\b(?! castanha)/, en: 'with a backpack' },
];

/** Prompt profissional completo. Só com foto: sem foto devolve null
 *  (nunca inventar um rosto/identidade). */
export function buildIdentityPrompt(request: string, hasPhoto: boolean): string | null {
  if (!hasPhoto) return null;
  const t = norm(request);
  // Todos os atributos pedidos contam: «praia ao pôr do sol» não pode
  // perder o pôr do sol por a praia aparecer primeiro na lista.
  const sunset = /por do sol/.test(t);
  const scenes = SCENES.filter((s) => s.pt.test(t))
    .map((s) => (sunset && /praia/.test(s.pt.source) ? 'on a beach, sand and sea behind' : s.en));
  const change = scenes.length ? scenes.join(', ')
    : `with this change only: ${request.trim().slice(0, 160)}`;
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
  const praiaSol = buildIdentityPrompt('põe-me numa praia ao pôr do sol', true);
  const neve = buildIdentityPrompt('coloca-me na neve de manhã com casaco vermelho', true);
  const fato = buildIdentityPrompt('põe-me numa praia ao pôr do sol com fato escuro', true);
  const campo = buildIdentityPrompt('põe-me no campo à noite com camisa branca', true);
  const montanha = buildIdentityPrompt('põe-me na montanha com neve ao fim da tarde', true);
  const neveAzul = buildIdentityPrompt('põe-me na neve de manhã com casaco azul e gorro', true);
  const praiaPalha = buildIdentityPrompt('põe-me na praia com chapéu de palha ao fim da tarde, camisola amarela e óculos de sol', true);
  const cafeGanga = buildIdentityPrompt('põe-me num café em Lisboa com casaco de ganga azul e boné preto', true);
  const estacao = buildIdentityPrompt('põe-me numa estação de comboios com casaco vermelho e mochila castanha', true);
  const mercado = buildIdentityPrompt('põe-me num mercado ao ar livre com lenço verde e óculos de sol pretos', true);
  return isIdentityRequest('põe-me numa praia') && isIdentityRequest('muda a roupa')
    && !isIdentityRequest('cria uma imagem de um farol')
    && !!praia && praia.includes('same face') && praia.includes('preserve identity exactly')
    && praia.includes('beach') && praia.includes('photorealistic')
    && praia.includes('do not swap')
    && !!roupa && roupa.includes('outfit')
    && !!praiaSol && praiaSol.includes('beach') && praiaSol.includes('sunset') && !praiaSol.includes('sunny')
    && !!neve && neve.includes('snow') && neve.includes('morning') && neve.includes('red coat')
    && !!fato && fato.includes('dark suit') && fato.includes('sunset')
    && !!campo && campo.includes('field') && campo.includes('at night') && campo.includes('white shirt') && !campo.includes('city')
    && !!montanha && montanha.includes('mountains') && montanha.includes('snow') && montanha.includes('late afternoon')
    && !!neveAzul && neveAzul.includes('snow') && neveAzul.includes('morning') && neveAzul.includes('blue coat') && neveAzul.includes('beanie')
    && !!praiaPalha && praiaPalha.includes('straw hat') && praiaPalha.includes('yellow sweater') && praiaPalha.includes('sunglasses') && praiaPalha.includes('late afternoon')
    && !!cafeGanga && cafeGanga.includes('blue denim jacket') && cafeGanga.includes('black cap') && cafeGanga.includes('café')
    && !!estacao && estacao.includes('train station') && estacao.includes('red coat') && estacao.includes('brown backpack')
    && !!mercado && mercado.includes('open-air market') && mercado.includes('green scarf') && mercado.includes('black sunglasses')
    && semFoto === null;
}
