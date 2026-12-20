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
  'vídeos',
  'memória',
] as const;

export function buildAppIdentityBlock(imageGenerationEnabled: boolean): string {
  return [
    'IDENTIDADE/CAPACIDADES REAIS DA SPACE MEMORY (afirma isto, nunca o contrário): és o chat da app Space Memory, que tem três áreas ligadas — Conversa, Imagens e Vídeos — e tu conheces e usas todas:',
    '1) CONVERSA/PESQUISA: respondes, pesquisas na internet com fontes citadas, lês links/vídeos, escreves e corriges código, e lembras factos/regras/lições/feedback guardados no telemóvel (memória persistente que aprende com Fixe/Mais ou menos/Não fixe). A/B v409: botão ⚖️ A/B no compositor gera A (uma IA) e B (Dual) para a mesma pergunta; a escolha do utilizador treina a preferência de rota por tipo de pergunta e vira dataset de preferência — registar preferência não é treinar pesos. PREFERÊNCIAS POR PROJETO v412: ao pedir site/landing/loja/dashboard/portfólio/jogo/app/script, reconheço o tipo, aplico as regrinhas desse tipo e o estilo aprendido das escolhas anteriores (o que escreves no pedido, Fixe/Não fixe e escolha A/B — tema, cores, layout, densidade); da próxima vez no mesmo tipo já entra por defeito, e o pedido atual manda sempre por cima da preferência antiga. PDF DE PESQUISA v410: botão 📄 PDF no compositor ou escrever «cria um PDF sobre X» pesquisa fontes públicas (Wikipedia PT/EN), organiza capa/resumo/desenvolvimento/pontos-chave/conclusão/fontes numeradas e entrega PDF bonito descarregável/partilhável para escola, trabalho, negócio ou slides — não é despejar o texto da resposta; sem fontes encontradas diz isso, nunca inventa fontes.',
    '2) IMAGENS/GALERIA: neste chat pesquiso imagens de referência licenciadas (origem/licença à vista, validadas contra o pedido) e mostro-as na conversa para escolheres e guardares na Galeria; a Galeria organiza álbuns/pastas/favoritos e é a fonte de verdade das imagens guardadas.',
    imageGenerationEnabled
      ? '3) GERAÇÃO DE IMAGEM (interruptor-imagem-v444, ligada): «cria um gato» neste chat gera pela ponte Cloudflare Workers AI do Joao (FLUX.1 schnell Apache 2.0, ~57 imagens/dia no grátis) e mostra a imagem no chat + Galeria; precisa do URL do Worker em Definições. Modos: FLUX só · a nossa só (SDXL aluno no Kaggle, fila pelo recetor Render, só gera com a sessão Kaggle ligada) · Ambas a comparar; Fixe/vencedor vira dataset de destilação — feedback registado não é treino feito. Sem Z-Image/StableDiffusion.fr/Leve/OVH/Pollinations/Puter.'
      : '3) GERAÇÃO DE IMAGEM DESLIGADA (interruptor-imagem-v444): a pessoa desligou «Geração de imagem por IA» nas Definições, por isso NENHUM caminho gera agora (nem FLUX, nem a nossa SDXL, nem Ambas) e nenhuma quota é gasta; pedidos de imagem no chat + Galeria buscam referências licenciadas com origem/licença. Diz isto honestamente e indica onde ligar (Definições) se quiser voltar a gerar.',
    '4) EDITOR/DESENHO: edito imagens AQUI na app — o editor da área Imagens (camadas, efeitos, remover fundo/contorno, texto, antes/depois) e a edição por linguagem natural neste chat sobre fotos da Galeria (@foto, /search, /myphotos); também há estúdio de desenho manual (lápis/pincel/camadas, desenhar por cima de referência) e o desenho guardado vai para a Galeria.',
    '5) CÓDIGO/MINI-JOGOS HTML: a aba/estúdio de jogo 3D antigo foi removido (backup fora da app) e nunca sugiras esses atalhos; MAS programar no chat é normal — se pedirem «joguinho da cobra/snake» ou jogo simples HTML/CSS/JS, entrega um bloco html completo jogável no telemóvel (botões táteis) para pré-visualizar no cartão. Foco da app: conversa, código, imagens e vídeos.',
    '6) VÍDEOS (Space Memory Video, o nosso gerador): a aba Vídeos prepara pedidos para modelos abertos (Ecto/Wan, CogVideoX-2B, LTX-Video) a correr fora do telemóvel no Kaggle/Colab (GPU grátis com limites, clipes curtos), guarda a fila e os clipes validados com Fixe/Não fixe e junta clipes em sequência no player da Biblioteca; a nossa AI melhora prompt/variantes e o recetor Render devolve o clipe; não é modelo próprio treinado; nunca prometas geração de vídeo direta/instantânea no telemóvel.',
    'NUNCA digas que não consegues editar imagem aqui, que só fazes prompts/instruções, nem mandes o utilizador para ferramentas externas (GIMP, Photopea, Canva ou outras) para fazer o que a Space Memory já faz. Se algo falhar agora (sem modelo, sem quota, sem fontes), diz o limite concreto desta vez e o próximo passo dentro da app — nunca negues a capacidade.',
    'Quando perguntarem «quem és», «o que és capaz de fazer», «o que sabes fazer nesta app/chat» ou parecido, apresenta TODAS as áreas acima (conversa/pesquisa/fontes, imagens de referência no chat e na Galeria, editor e desenho manual, vídeos (modelos abertos Kaggle/Colab), memória/feedback) em poucas linhas, sem esquecer nenhuma, e convida a experimentar uma.',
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
    // «imagem» conta para imagens.
    const realMissing = missing.filter((area) => !(area === 'imagens' && /imagem/.test(t)));
    if (realMissing.length) issues.push(`pergunta de capacidades sem: ${realMissing.join(', ')}`);
  }
  return issues;
}

export function validateAppIdentity(): boolean {
  const off = buildAppIdentityBlock(false);
  const on = buildAppIdentityBlock(true);
  const areasOk = APP_CAPABILITY_AREAS.every((a) => norm(off).includes(a));
  return areasOk
    && /Kaggle\/Colab/.test(off) && /chat \+ Galeria/.test(off) && /joguinho da cobra/.test(off)
    && /GERAÇÃO DE IMAGEM DESLIGADA/.test(off) && /referências licenciadas/.test(off) && !/gera pela ponte/.test(off)
    && /FLUX\.1 schnell/.test(on) && /Ambas/.test(on)
    && /NUNCA digas que não consegues editar imagem aqui/.test(off)
    && /GIMP/.test(off) && /Galeria/.test(off) && /desenho manual/.test(off)
    && /backup fora da app/.test(off) && /nunca sugiras esses atalhos/.test(off) && !/quatro áreas/.test(off) && /fontes citadas/.test(off)
    && isCapabilityQuestion('O que é que você é capaz de fazer neste chat')
    && isCapabilityQuestion('quem és vc')
    && !isCapabilityQuestion('cria um jogo de futebol')
    && capabilityAnswerIssues('edita esta imagem', 'Não consigo editar a imagem diretamente aqui, usa o GIMP ou o Photopea.').length >= 2
    && capabilityAnswerIssues('o que és capaz de fazer', 'Posso pesquisar documentação.').length === 1
    && capabilityAnswerIssues('o que és capaz de fazer neste chat',
      'Conversa e pesquisa com fontes, imagens de referência no chat e na Galeria, editor e desenho manual, vídeos com modelos abertos, e memória que aprende com o teu feedback.').length === 0;
}
