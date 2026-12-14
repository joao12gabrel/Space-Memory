// v95: pack de 200 ideias para gerar imagens fora (Meta AI) e depois importar
// para a Space Memory aprender por visão. 20 categorias × 10 ideias, cada uma
// com variáveis editáveis, tags e feedback local 👍/👎.
export interface PromptIdea {
  id: string;
  category: string;
  title: string;
  prompt: string;
  variables: string[];
  tags: string[];
}

const CATEGORIES: Array<{ name: string; subjects: string[]; tags: string[] }> = [
  { name: 'Retratos', subjects: ['retrato cinematográfico de {pessoa} em {local}', '{pessoa} a sorrir com luz suave de janela', 'close-up expressivo de {pessoa} com {roupa}', '{pessoa} em pose editorial minimalista', 'retrato de rua de {pessoa} ao pôr do sol', '{pessoa} com fundo desfocado {cor}', 'retrato dramático luz e sombra de {pessoa}', '{pessoa} a olhar para a câmara em {local}', 'retrato vintage de {pessoa} em filme 35mm', '{pessoa} em estúdio com luz neon {cor}'], tags: ['retrato','pessoa','luz'] },
  { name: 'Lisboa e Portugal', subjects: ['rua de Lisboa com elétrico amarelo e {detalhe}', 'miradouro sobre telhados de Lisboa ao {hora}', 'café português acolhedor com {objeto}', 'praia da costa portuguesa com {detalhe}', 'aldeia de pedra no interior com {detalhe}', 'ponte sobre o Tejo em nevoeiro {cor}', 'mercado tradicional português cheio de cores', 'farol português em falésia ao entardecer', 'azulejos portugueses padrão {cor} e branco', 'comboio antigo atravessando paisagem do Douro'], tags: ['portugal','lisboa','viagem'] },
  { name: 'Animais', subjects: ['{animal} bebé em {local} luz dourada', '{animal} majestoso em retrato de natureza', 'dois {animal} a brincar em {local}', '{animal} com expressão engraçada close-up', '{animal} em floresta mágica com névoa', '{animal} a dormir enrolado em manta {cor}', '{animal} correndo em campo aberto', '{animal} debaixo de chuva suave reflexos', '{animal} bebé a olhar para a câmara', '{animal} em ilustração detalhada fundo {cor}'], tags: ['animal','natureza','fofo'] },
  { name: 'Natureza', subjects: ['floresta antiga com raios de sol e {detalhe}', 'montanha nevada sobre lago espelhado', 'cascata escondida entre rochas e musgo', 'campo de flores {cor} até ao horizonte', 'céu estrelado sobre deserto silencioso', 'árvore solitária em colina verde ao amanhecer', 'ondas do oceano a bater em falésia', 'vale verde com rio serpenteante', 'outono dourado em caminho de bosque', 'aurora boreal sobre cabana na neve'], tags: ['natureza','paisagem','calma'] },
  { name: 'Cidade e arquitetura', subjects: ['cidade futurista {cor} à noite reflexos molhados', 'rua antiga europeia com varandas floridas', 'arranha-céus minimalista contra céu {cor}', 'ponte moderna sobre rio ao entardecer', 'bairro colorido em encosta vista aérea', 'estação de comboios antiga luz cinematográfica', 'praça urbana com pessoas e {detalhe}', 'edifício brutalista com sombras geométricas', 'beco estreito com lanternas quentes', 'skyline ao amanhecer nevoeiro suave'], tags: ['cidade','arquitetura','urbano'] },
  { name: 'Comida', subjects: ['prato gourmet de {comida} fotografia editorial', 'café com latte art e croissant em mesa de madeira', 'mercado de frutas coloridas close-up', '{comida} caseira fumegante luz de janela', 'sobremesa elegante com {detalhe} fundo escuro', 'pizza artesanal saída do forno queijo derretido', 'pequeno-almoço português completo vista de cima', 'chef a empratar {comida} em cozinha profissional', 'gelado {cor} a derreter luz de verão', 'chá quente com vapor e livro aberto'], tags: ['comida','fotografia','sabor'] },
  { name: 'Moda e estilo', subjects: ['modelo com outfit {cor} editorial de rua', 'look elegante {estilo} em {local}', 'close-up de acessórios {cor} e dourado', 'fashion film still modelo em movimento', 'street style jovem com {roupa}', 'vestido fluido {cor} ao vento pôr do sol', 'fato minimalista fundo arquitetónico', 'beleza natural maquilhagem suave close-up', 'sapatilhas {cor} fotografia publicitária', 'casaco de inverno em cidade nevada'], tags: ['moda','estilo','editorial'] },
  { name: 'Desporto e ação', subjects: ['atleta de {desporto} em ação congelada', 'surfista dentro de onda turquesa', 'jogador de futebol a rematar estádio cheio', 'corredor ao amanhecer cidade vazia', 'skateboarder salto sobre escadas urbanas', 'ciclista em estrada de montanha curvas', 'boxeador treino luz dramática ginásio', 'nadador mergulho piscina olímpica vista aérea', 'escalador em parede rochosa vertical', 'dançarina salto tecido {cor} em movimento'], tags: ['desporto','ação','energia'] },
  { name: 'Fantasia', subjects: ['castelo flutuante sobre nuvens {cor}', 'dragão amigável sobre vale verde', 'floresta encantada cogumelos luminosos', 'maga com capa {cor} e bastão de luz', 'cidade élfica entre árvores gigantes', 'cavaleiro com armadura brilhante e {detalhe}', 'portal mágico em ruínas antigas', 'unicórnio em clareira com flores', 'ilha flutuante cascatas para o céu', 'biblioteca infinita escadas impossíveis'], tags: ['fantasia','magia','conto'] },
  { name: 'Ficção científica', subjects: ['astronauta em planeta {cor} céu duplo', 'robô humanoide simpático em {local}', 'nave espacial sobre cidade neon', 'colónia em Marte cúpulas de vidro', 'cyberpunk rua chuvosa hologramas {cor}', 'alienígena gentil retrato detalhado', 'estação espacial vista da Terra', 'carro voador entre arranha-céus', 'laboratório futurista holograma azul', 'exoplaneta oceano luas gigantes'], tags: ['sci-fi','futuro','espaço'] },
  { name: 'Produtos e publicidade', subjects: ['produto {produto} fundo {cor} luz publicitária', 'frasco de perfume luxo reflexos dourados', 'relógio premium close-up macro', 'auscultadores {cor} flutuando fundo gradiente', 'garrafa reutilizável em natureza luz fresca', 'creme cosmético textura suave editorial', 'mochila urbana em rua moderna', 'candeeiro design aceso ambiente acolhedor', 'óculos de sol praia reflexo tropical', 'smartphone novo fundo {cor} minimalista'], tags: ['produto','publicidade','marca'] },
  { name: 'Interior e casa', subjects: ['sala acolhedora luz quente plantas e {detalhe}', 'cozinha minimalista madeira e mármore', 'quarto sereno tons {cor} luz da manhã', 'escritório em casa com vista cidade', 'casa de banho spa pedra e plantas', 'varanda pequena café e flores', 'biblioteca doméstica poltrona couro', 'apartamento loft tijolo e janelas grandes', 'mesa posta jantar velas e flores', 'canto de leitura junto à janela chuva fora'], tags: ['casa','interior','aconchego'] },
  { name: 'Viagem e aventura', subjects: ['viajante com mochila miradouro {local}', 'estrada costeira carro antigo pôr do sol', 'acampamento tenda sob Via Láctea', 'barco à vela mar turquesa ilhas', 'comboio panorâmico montanhas nevadas', 'balões de ar quente vale ao amanhecer', 'mergulhador recife coral colorido', 'mapa antigo bússola e câmara fotográfica', 'aeroporto janela avião nascer do sol', 'trilho floresta mochileiro luz dourada'], tags: ['viagem','aventura','liberdade'] },
  { name: 'Infantil e fofo', subjects: ['ursinho de peluche a tomar chá', 'coelhinho bebé com flores {cor}', 'criança a soprar bolhas de sabão parque', 'gatinho com chapéu pequeno ilustração fofa', 'casinha de árvore luzes quentes', 'pinguim bebé na neve cachecol {cor}', 'raposinha a ler livro floresta', 'balão vermelho sobre aldeia colorida', 'patinhos a seguir a mãe lago', 'estrela cadente sobre quarto infantil'], tags: ['fofo','infantil','ternura'] },
  { name: 'Arte e ilustração', subjects: ['ilustração editorial {tema} paleta {cor}', 'pintura a óleo paisagem {local} pinceladas visíveis', 'arte abstrata formas orgânicas {cor}', 'poster retro viagem {local} tipografia vintage', 'aguarela suave {animal} flores', 'colagem surrealista olho e paisagem', 'gravura linóleo preto e branco {tema}', 'arte digital neon retrato {pessoa}', 'mosaico colorido padrão geométrico', 'desenho a tinta cidade imaginária'], tags: ['arte','ilustração','criativo'] },
  { name: 'Tecnologia', subjects: ['programador ecrãs código ambiente {cor}', 'chip de computador macro luz azul', 'mão robótica a tocar holograma', 'data center corredor luzes {cor}', 'realidade virtual pessoa mundo digital', 'drone sobre cidade vista aérea', 'teclado mecânico RGB close-up', 'satélite sobre Terra detalhe realista', 'laboratório IA robôs e ecrãs', 'circuito impresso macro trilhas douradas'], tags: ['tecnologia','digital','inovação'] },
  { name: 'Romance e emoção', subjects: ['casal de mãos dadas pôr do sol {local}', 'abraço terno luz quente janela', 'dois idosos banco jardim mãos juntas', 'carta de amor flores e vela', 'casal dançando rua iluminada noite', 'olhares próximos chuva suave guarda-chuva', 'piquenique romântico campo flores', 'beijo silhueta farol entardecer', 'mãos entrelaçadas anel luz dourada', 'casal café janela cidade desfocada'], tags: ['romance','emoção','amor'] },
  { name: 'Terror e mistério', subjects: ['casa abandonada nevoeiro lua cheia', 'floresta escura figura distante lanternas', 'corredor antigo porta entreaberta luz fraca', 'farol tempestade mar revolto noite', 'cemitério antigo árvores retorcidas', 'espelho antigo reflexo misterioso', 'rua vazia candeeiro a piscar chuva', 'castelo gótico relâmpagos céu roxo', 'boneca antiga sótão poeira luz feixe', 'comboio fantasma estação abandonada'], tags: ['mistério','terror','sombrio'] },
  { name: 'História e vintage', subjects: ['rua anos 50 carros clássicos cores pastel', 'fotografia antiga sépia {local}', 'cavaleiro medieval mercado castelo', 'navio pirata mar tempestuoso pintura', 'comboio a vapor estação vitoriana', 'mercado medieval bancas e bandeiras', 'avião antigo campo pôr do sol', 'tipografia vintage poster {tema}', 'fotógrafo antigo câmara de fole', 'aldeia romana ruas pedra e templos'], tags: ['história','vintage','época'] },
  { name: 'Abstrato e texturas', subjects: ['textura mármore {cor} veios dourados macro', 'ondas abstratas gradiente {cor} suave', 'fumo colorido fundo preto fotografia', 'bolhas óleo água macro cores vivas', 'geometria luz e sombra arquitetura abstrata', 'tinta na água redemoinho {cor}', 'cristais macro luz prismática', 'areia dunas padrões vento vista aérea', 'vidro quebrado reflexos arco-íris', 'papel dobrado origami sombras suaves'], tags: ['abstrato','textura','fundo'] },
];

const STYLE_SUFFIX = [
  'fotografia realista, detalhe alto, luz natural',
  'cinematográfico, cores ricas, profundidade de campo',
  'ilustração detalhada, paleta harmoniosa',
  'editorial profissional, composição limpa',
  'luz dourada, atmosfera emocional',
];

export const PROMPT_IDEAS: PromptIdea[] = CATEGORIES.flatMap((cat, ci) =>
  cat.subjects.map((subject, si) => {
    const variables = Array.from(new Set(Array.from(subject.matchAll(/\{([^}]+)\}/g)).map((m) => m[1])));
    return {
      id: `idea_${ci + 1}_${si + 1}`,
      category: cat.name,
      title: subject.replace(/[{}]/g, '').slice(0, 64),
      prompt: `${subject}, ${STYLE_SUFFIX[(ci + si) % STYLE_SUFFIX.length]}, sem texto, sem marca de água`,
      variables,
      tags: cat.tags,
    };
  }),
);

export const PROMPT_IDEA_CATEGORIES = CATEGORIES.map((c) => c.name);

const FEEDBACK_KEY = 'sm_prompt_ideas_feedback_v95';
export type PromptIdeaFeedback = Record<string, 'up' | 'down'>;

export function loadPromptIdeaFeedback(): PromptIdeaFeedback {
  try {
    const parsed = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '{}') as PromptIdeaFeedback;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePromptIdeaFeedback(feedback: PromptIdeaFeedback): void {
  try { localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedback)); } catch { /* quota: feedback é opcional */ }
}
