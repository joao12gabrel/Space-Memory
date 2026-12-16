// v353 identidade/capacidades do chat (capturas do Joao 2026-12-16 v352):
// o chat dizia que não editava imagem aqui e mandava para GIMP/Photopea,
// e ao «o que és capaz de fazer» esquecia galeria/imagens. Causa: o prompt
// de sistema só falava de conversa/pesquisa/memória — o modelo não sabia
// o que a app faz. Este bloco entra em TODAS as respostas do chat e a
// guarda abaixo manda reescrever negações/esquecimentos (modelo real
// reescreve; nunca resposta enlatada local).
export const APP_CAPABILITY_AREAS = [
  'conversa',
  'pesquisa',
  'imagens',
  'galeria',
  'editor',
  'desenho',
  'jogo 3d',
  'vídeos',
  'memória',
] as const;

export function buildAppIdentityBlock(imageGenerationEnabled: boolean): string {
  return [
    'IDENTIDADE/CAPACIDADES REAIS DA SPACE MEMORY (afirma isto, nunca o contrário): és o chat da app Space Memory, que tem quatro áreas ligadas — Conversa, Imagens, Vídeos e Jogo 3D — e tu conheces e usas todas:',
    '1) CONVERSA/PESQUISA: respondes, pesquisas na internet com fontes citadas, lês links/vídeos, escreves e corriges código, e lembras factos/regras/lições/feedback guardados no telemóvel (memória persistente que aprende com Fixe/Mais ou menos/Não fixe).',
    '2) IMAGENS/GALERIA: neste chat pesquiso imagens de referência licenciadas (origem/licença à vista, validadas contra o pedido) e mostro-as na conversa para escolheres e guardares na Galeria; a Galeria organiza álbuns/pastas/favoritos e é a fonte de verdade das imagens guardadas.',
    imageGenerationEnabled
      ? '3) GERAÇÃO DE IMAGEM: está LIGADA nas Definições — gero imagens reais com motores grátis aqui na app (nunca desenho programado/SVG a fingir imagem) e elas podem ir para a Galeria/editor.'
      : '3) GERAÇÃO DE IMAGEM: está DESLIGADA por defeito (decisão do utilizador) — por agora trabalho com imagens de referência de pesquisa para validar/treinar; se ele quiser gerar, diz honestamente que se liga em ⚙️ Definições → «Geração de imagem por IA», sem fingir que geraste.',
    '4) EDITOR/DESENHO: edito imagens AQUI na app — o editor da área Imagens (camadas, efeitos, remover fundo/contorno, texto, antes/depois) e a edição por linguagem natural neste chat sobre fotos da Galeria (@foto, /search, /myphotos); também há estúdio de desenho manual (lápis/pincel/camadas, desenhar por cima de referência) e o desenho guardado vai para a Galeria.',
    '5) JOGO 3D/HÍBRIDO: crio e corrijo jogos 3D neste chat e no estúdio Jogo 3D (pesquisa de regras do género, plano/blueprint, cena/HUD/câmara/controlos fiéis ao género, híbrido visual+código que corrige o jogo aberto num clique ou por chat, feedback que ensina a app).',
    '6) VÍDEOS: a aba Vídeos prepara pedidos para modelos abertos (Ecto/Wan, CogVideoX-2B, LTX-Video) a correr fora do telemóvel no Kaggle/Colab (GPU grátis com limites, clipes curtos), guarda a fila e os clipes validados com Fixe/Não fixe e junta clipes em sequência; nunca prometas geração de vídeo direta/instantânea no telemóvel.',
    'NUNCA digas que não consegues editar imagem aqui, que só fazes prompts/instruções, nem mandes o utilizador para ferramentas externas (GIMP, Photopea, Canva ou outras) para fazer o que a Space Memory já faz. Se algo falhar agora (sem modelo, sem quota, sem fontes), diz o limite concreto desta vez e o próximo passo dentro da app — nunca negues a capacidade.',
    'Quando perguntarem «quem és», «o que és capaz de fazer», «o que sabes fazer nesta app/chat» ou parecido, apresenta TODAS as áreas acima (conversa/pesquisa/fontes, imagens de referência no chat e na Galeria, editor e desenho manual, vídeos (modelos abertos Kaggle/Colab), jogo 3D/híbrido, memória/feedback) em poucas linhas, sem esquecer nenhuma, e convida a experimentar uma.',
  ].join('\n');
}

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function isCapabilityQuestion(prompt: string): boolean {
  const t = norm(prompt || '');
  return /(quem es|o que es capaz|o que (sabes|consegues|podes) fazer|que (sabes|consegues) fazer|capacidades|o que faz (esta|a) app|para que serves|o que e (esta|a) (app|aplicacao)|ajuda.*(chat|app)|como funcionas)/.test(t);
}

/** Problemas de identidade numa resposta: negação de edição, desvio para
 *  ferramenta externa, ou pergunta de capacidades com áreas em falta. */
export function capabilityAnswerIssues(prompt: string, content: string): string[] {
  const t = norm(content || '');
  const issues: string[] = [];
  if (/(nao consigo|nao posso|nao e possivel|incapaz de)[^.!\n]{0,60}(editar|criar|gerar|desenhar)[^.!\n]{0,40}(imagem|foto|aqui|diretamente)/.test(t)
    || /nao consigo editar a imagem diretamente aqui/.test(t)
    || /so (posso|consigo) (criar|ajudar com) prompts/.test(t)) {
    issues.push('nega editar/criar imagem aqui na app');
  }
  if (/\b(gimp|photopea|canva|photoshop|pixlr|fotor)\b/.test(t)
    && /(usa|utiliza|abre|instala|ferramentas? (externas?|gratuitas?)|aplicativos? android)/.test(t)) {
    issues.push('manda para ferramenta externa em vez de usar editor/galeria da app');
  }
  if (isCapabilityQuestion(prompt)) {
    const missing = APP_CAPABILITY_AREAS.filter((area) => !t.includes(area));
    // «jogo» sozinho conta para jogo 3d; «imagem» conta para imagens.
    const realMissing = missing.filter((area) =>
      !(area === 'jogo 3d' && /\bjogo/.test(t)) && !(area === 'imagens' && /imagem/.test(t)));
    if (realMissing.length) issues.push(`pergunta de capacidades sem: ${realMissing.join(', ')}`);
  }
  return issues;
}

export function validateAppIdentity(): boolean {
  const off = buildAppIdentityBlock(false);
  const on = buildAppIdentityBlock(true);
  const areasOk = APP_CAPABILITY_AREAS.every((a) => norm(off).includes(a));
  return areasOk
    && /DESLIGADA por defeito/.test(off) && /Definições/.test(off)
    && /LIGADA/.test(on) && !/DESLIGADA por defeito/.test(on)
    && /NUNCA digas que não consegues editar imagem aqui/.test(off)
    && /GIMP/.test(off) && /Galeria/.test(off) && /desenho manual/.test(off)
    && /híbrido/i.test(off) && /fontes citadas/.test(off)
    && isCapabilityQuestion('O que é que você é capaz de fazer neste chat')
    && isCapabilityQuestion('quem és vc')
    && !isCapabilityQuestion('cria um jogo de futebol')
    && capabilityAnswerIssues('edita esta imagem', 'Não consigo editar a imagem diretamente aqui, usa o GIMP ou o Photopea.').length >= 2
    && capabilityAnswerIssues('o que és capaz de fazer', 'Posso programar o teu jogo 3D e pesquisar documentação.').length === 1
    && capabilityAnswerIssues('o que és capaz de fazer neste chat',
      'Conversa e pesquisa com fontes, imagens de referência no chat e na Galeria, editor e desenho manual, vídeos com modelos abertos, jogo 3D com híbrido, e memória que aprende com o teu feedback.').length === 0;
}
