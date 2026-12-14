// v121: templates de canvas (guias de desenho) + templates de prompt com
// variáveis, pensados em detalhe para o estúdio. Guias são só referência
// visual (camada guia, não exportada); prompts preenchem o compositor.
export interface CanvasTemplate {
  id: string;
  name: string;
  emoji: string;
  use: string;
  ratio: string;
  // Linhas guia normalizadas 0..1 (x1,y1,x2,y2) + círculos (cx,cy,r).
  lines: Array<[number, number, number, number]>;
  circles: Array<[number, number, number]>;
  promptHint: string;
}

export const CANVAS_TEMPLATES: CanvasTemplate[] = [
  { id: 'retrato', name: 'Retrato / personagem', emoji: '🧍', use: 'Cabeça, ombros e corpo proporcionados', ratio: '1:1',
    lines: [[.5,.06,.5,.94],[.28,.38,.72,.38],[.34,.62,.66,.62],[.5,.62,.34,.94],[.5,.62,.66,.94]],
    circles: [[.5,.22,.16]],
    promptHint: 'personagem de corpo inteiro, pose natural, fundo simples' },
  { id: 'story', name: 'Story / cartaz vertical', emoji: '📱', use: 'Título em cima, sujeito ao centro, texto em baixo', ratio: '9:16 dentro do quadrado',
    lines: [[.22,.04,.78,.04],[.22,.96,.78,.96],[.22,.04,.22,.96],[.78,.04,.78,.96],[.22,.2,.78,.2],[.22,.82,.78,.82]],
    circles: [[.5,.5,.2]],
    promptHint: 'cartaz vertical, título grande em cima, sujeito ao centro' },
  { id: 'bd4', name: 'Banda desenhada · 4 painéis', emoji: '💬', use: 'História curta em 4 vinhetas', ratio: '2×2',
    lines: [[.04,.04,.96,.04],[.04,.96,.96,.96],[.04,.04,.04,.96],[.96,.04,.96,.96],[.5,.04,.5,.96],[.04,.5,.96,.5]],
    circles: [],
    promptHint: 'banda desenhada de 4 painéis, mesma personagem, sem texto' },
  { id: 'paisagem', name: 'Paisagem / cenário', emoji: '🌄', use: 'Horizonte, terços e ponto focal', ratio: 'regra dos terços',
    lines: [[0,.62,1,.62],[.33,0,.33,1],[.66,0,.66,1],[0,.33,1,.33]],
    circles: [[.66,.33,.09]],
    promptHint: 'paisagem ampla, horizonte baixo, ponto focal num terço' },
  { id: 'logo', name: 'Logótipo / ícone', emoji: '⬣', use: 'Símbolo centrado com margem segura', ratio: '1:1',
    lines: [[.5,.08,.5,.92],[.08,.5,.92,.5],[.18,.18,.82,.18],[.18,.82,.82,.82],[.18,.18,.18,.82],[.82,.18,.82,.82]],
    circles: [[.5,.5,.3]],
    promptHint: 'logótipo simples e memorável, fundo liso, sem texto pequeno' },
  { id: 'turnaround', name: 'Personagem · 3 vistas', emoji: '🔄', use: 'Frente, lado e costas alinhados (folha de modelo)', ratio: '3 colunas',
    lines: [[.33,.06,.33,.94],[.66,.06,.66,.94],[.06,.2,.94,.2],[.06,.9,.94,.9]],
    circles: [[.17,.14,.07],[.5,.14,.07],[.83,.14,.07]],
    promptHint: 'folha de modelo da personagem: frente, perfil e costas, mesma roupa' },
  { id: 'capa', name: 'Capa / thumbnail', emoji: '🖼️', use: 'Sujeito grande à esquerda, título à direita', ratio: '16:9 dentro do quadrado',
    lines: [[.04,.2,.96,.2],[.04,.8,.96,.8],[.42,.2,.42,.8]],
    circles: [[.23,.5,.17]],
    promptHint: 'thumbnail chamativa, sujeito grande, contraste alto, pouco texto' },
  { id: 'natureza-morta', name: 'Objeto / produto', emoji: '🍎', use: 'Objeto centrado com sombra e fundo limpo', ratio: '1:1',
    lines: [[.15,.78,.85,.78],[.5,.1,.5,.78]],
    circles: [[.5,.45,.26]],
    promptHint: 'produto centrado, fundo limpo, luz suave, sombra natural' },
];

export interface PromptTemplate {
  id: string;
  category: string;
  name: string;
  template: string; // variáveis {assim}
  mode: 'real' | 'code';
}

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  { id: 'pt-retrato', category: 'Retrato', name: 'Retrato cinematográfico', mode: 'real', template: 'Retrato cinematográfico de {quem}, {expressão}, luz {luz} vinda de lado, fundo desfocado em {lugar}, pele natural, detalhe alto, vertical 9:16' },
  { id: 'pt-personagem', category: 'Personagem', name: 'Personagem consistente', mode: 'real', template: 'Personagem {nome}: {idade/aspeto}, roupa {roupa}, pose {pose}, estilo {estilo}, fundo simples, corpo inteiro, mesma cara em todas as imagens' },
  { id: 'pt-cenario', category: 'Cenário', name: 'Cenário para história', mode: 'real', template: 'Cenário {lugar} à hora {hora}, atmosfera {clima}, sem pessoas, composição com espaço livre ao centro para personagens, cores {paleta}' },
  { id: 'pt-cartaz', category: 'Cartaz', name: 'Cartaz com título', mode: 'real', template: 'Cartaz vertical sobre {tema}, título grande "{título}" em cima, sujeito {sujeito} ao centro, cores {paleta}, texto legível, sem letras pequenas' },
  { id: 'pt-produto', category: 'Produto', name: 'Foto de produto', mode: 'real', template: 'Foto de produto: {produto} centrado, fundo {fundo}, luz suave de estúdio, sombra natural, reflexo subtil, aspeto premium' },
  { id: 'pt-stickman', category: 'Código', name: 'Stickman por código', mode: 'code', template: 'stickman a {ação} em {lugar}, balão de fala "{fala}"' },
  { id: 'pt-desenho-codigo', category: 'Código', name: 'Desenho por código', mode: 'code', template: '{sujeito 1} e {sujeito 2} em {lugar}, cores {paleta}' },
  { id: 'pt-editar', category: 'Editar', name: 'Editar mantendo o resto', mode: 'real', template: 'Edita só isto: {mudança}. Mantém exatamente o resto: mesma cara, roupa, pose, fundo e luz.' },
];

export function templateVariables(template: string): string[] {
  return Array.from(new Set(Array.from(template.matchAll(/\{([^}]+)\}/g)).map((m) => m[1])));
}

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{([^}]+)\}/g, (_, k: string) => (values[k]?.trim() ? values[k].trim() : `{${k}}`));
}

const CUSTOM_KEY = 'sm_prompt_templates_custom_v121';
export function loadCustomPromptTemplates(): PromptTemplate[] {
  try { const raw = localStorage.getItem(CUSTOM_KEY); const arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr.filter((t) => t && t.template) : []; } catch { return []; }
}
export function saveCustomPromptTemplates(list: PromptTemplate[]): void {
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(list.slice(0, 40))); } catch { /* quota */ }
}
export const studioTemplatesVersion = 'studio-templates-v121';
