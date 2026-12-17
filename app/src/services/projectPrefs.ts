// preferencias-projeto-v412 — prompt engineering adaptativo por tipo de
// projeto. A pessoa pede site/jogo/app/dashboard/loja/portfólio/script;
// o sistema reconhece o tipo, aplica as regrinhas desse tipo e APRENDE
// as preferências dela (tema, cores, layout, densidade, movimento…)
// a partir de três sinais reais: o que ela escreve no pedido, o Fixe/
// Não fixe na resposta e a escolha A/B. Da próxima vez que pedir o
// mesmo tipo de coisa, o bloco de preferências aprendidas entra no
// prompt automaticamente — ela não tem de repetir o estilo.
// Honesto: isto é memória de preferência no telemóvel + dataset JSONL
// para destilação futura; não é treino de pesos de modelo nenhum.
export const projectPrefsVersion = 'preferencias-projeto-v412';

export type ProjectKind = 'site' | 'landing' | 'loja' | 'dashboard' | 'portfolio' | 'jogo' | 'app' | 'script';
export const PROJECT_KIND_LABELS: Record<ProjectKind, string> = {
  site: 'site', landing: 'landing page', loja: 'loja', dashboard: 'dashboard',
  portfolio: 'portfólio', jogo: 'jogo', app: 'aplicação web', script: 'script/código',
};

/** Regrinhas base por tipo — adaptam o prompt engineering à situação. */
export const PROJECT_KIND_RULES: Record<ProjectKind, string[]> = {
  site: ['Estrutura: cabeçalho com navegação, hero com ação principal, secções com hierarquia, rodapé; mobile-first sem sobreposição.'],
  landing: ['Um objetivo só: hero forte, prova/benefícios curtos, CTA repetido no fim; nada de menus que distraiam da ação principal.'],
  loja: ['Produto em destaque com preço visível, grelha de produtos, carrinho/CTA claro, confiança (envios/devoluções) sem inventar dados reais.'],
  dashboard: ['Densidade útil: KPIs no topo, gráficos/tabelas legíveis no telemóvel, filtros óbvios, estados vazio/erro; números de exemplo assinalados.'],
  portfolio: ['Trabalhos em destaque primeiro, sobre curto, contacto óbvio; imagem grande, texto pouco, identidade pessoal forte.'],
  jogo: ['Jogável ao toque primeiro: canvas responsivo, botões ≥52px + swipe/setas, pontuação, pausa, reiniciar, fim de jogo claro; sem sobreposição do HUD.'],
  app: ['Fluxo principal em ≤3 toques, estados loading/vazio/erro/sucesso, alvos ≥48px, funciona offline no browser quando possível.'],
  script: ['Código completo e executável, comentários curtos em pt-PT, tratamento de erros, exemplo de uso; sem dependências inventadas.'],
};

/** Reconhece o tipo de projeto a partir do pedido (pt-PT). */
export function classifyProjectKind(prompt: string): ProjectKind | null {
  const p = ` ${prompt.toLowerCase()} `;
  if (/\b(jogo|snake|cobra|mini[- ]?jogo|joguinho|game)\b/.test(p)) return 'jogo';
  if (/\b(loja|e-?commerce|produtos?|carrinho|vender|shop)\b/.test(p) && /\b(site|p[áa]gina|loja|app|cria|faz|constr[óo]i|desenvolve)\b/.test(p)) return 'loja';
  if (/\b(dashboard|painel|admin|estat[íi]sticas|m[ée]tricas|gr[áa]ficos)\b/.test(p)) return 'dashboard';
  if (/\b(portf[óo]lio|portfolio|curr[íi]culo|cv online)\b/.test(p)) return 'portfolio';
  if (/\b(landing|p[áa]gina de vendas|p[áa]gina de captura|promo[çc][ãa]o)\b/.test(p)) return 'landing';
  if (/\b(aplica[çc][ãa]o|app web|web ?app|ferramenta web|calculadora|gestor|gest[ãa]o)\b/.test(p)) return 'app';
  if (/\b(site|website|p[áa]gina web|p[áa]gina|homepage)\b/.test(p)) return 'site';
  if (/\b(script|c[óo]digo|programa|fun[çc][ãa]o|python|javascript|html|css)\b/.test(p)) return 'script';
  return null;
}

export interface ProjectTrait { id: string; label: string; rule: string }
const TRAIT_DEFS: { id: string; label: string; rule: string; re: RegExp }[] = [
  { id: 'tema-escuro', label: 'tema escuro', rule: 'Tema escuro (fundo escuro, texto claro, contraste forte).', re: /\b(tema escuro|modo escuro|dark|fundo (preto|escuro)|preto)\b/i },
  { id: 'tema-claro', label: 'tema claro', rule: 'Tema claro (fundo claro, texto escuro).', re: /\b(tema claro|modo claro|light|fundo branco|branco)\b/i },
  { id: 'verde', label: 'verde', rule: 'Verde como cor principal/acento.', re: /\bverde\b|#0[0-9a-f]{2}[89a-f][0-9a-f]{2}\b/i },
  { id: 'azul', label: 'azul', rule: 'Azul como cor principal/acento.', re: /\bazul\b/i },
  { id: 'roxo', label: 'roxo/violeta', rule: 'Roxo/violeta como acento (sem cair no gradiente genérico de IA).', re: /\b(roxo|violeta|lil[áa]s)\b/i },
  { id: 'laranja', label: 'laranja', rule: 'Laranja como cor principal/acento.', re: /\blaranja\b/i },
  { id: 'vermelho', label: 'vermelho', rule: 'Vermelho como cor principal/acento.', re: /\bvermelho\b/i },
  { id: 'minimalista', label: 'minimalista', rule: 'Minimalista: pouco texto, muito espaço, só o essencial visível.', re: /\b(minimalista|simples|limpo|pouco texto|sem clutter)\b/i },
  { id: 'colorido', label: 'colorido/vibrante', rule: 'Cores vibrantes e energia visual, sem perder legibilidade.', re: /\b(colorido|vibrante|cores vivas|chamativo)\b/i },
  { id: 'animacoes', label: 'animações', rule: 'Animações suaves com propósito (respeitar prefers-reduced-motion).', re: /\b(anima[çc][õo]es|animado|movimento|transi[çc][õo]es)\b/i },
  { id: 'sem-animacoes', label: 'sem animações', rule: 'Sem animações decorativas; direto e rápido.', re: /\b(sem anima[çc][õo]es|sem movimento|est[áa]tico)\b/i },
  { id: 'cartoes', label: 'cartões', rule: 'Layout em cartões bem espaçados.', re: /\b(cart[õo]es|cards?)\b/i },
  { id: 'grelha', label: 'grelha', rule: 'Layout em grelha responsiva.', re: /\b(grelha|grid|grade)\b/i },
  { id: 'sidebar', label: 'menu lateral', rule: 'Menu lateral (sidebar) colapsável no telemóvel.', re: /\b(sidebar|menu lateral|barra lateral)\b/i },
  { id: 'hero-grande', label: 'hero grande', rule: 'Hero grande com título forte e ação principal óbvia.', re: /\b(hero|capa grande|t[íi]tulo grande)\b/i },
  { id: 'cantos-redondos', label: 'cantos arredondados', rule: 'Cantos arredondados generosos nos cartões/botões.', re: /\b(arredondad|border-radius:\s*(1[2-9]|[2-9]\d)px|rounded-(2xl|3xl|full))\b/i },
  { id: 'mobile-primeiro', label: 'mobile primeiro', rule: 'Mobile-first a sério: desenhado para o telemóvel, desktop depois.', re: /\b(telem[óo]vel|mobile|android|smartphone)\b/i },
  { id: 'botoes-grandes', label: 'botões grandes', rule: 'Botões grandes e fáceis de tocar (≥52px).', re: /\b(bot[õo]es grandes|toque|t[áa]til|t[áa]teis)\b/i },
  { id: 'fonte-grande', label: 'texto grande', rule: 'Texto grande e legível, hierarquia forte.', re: /\b(texto grande|letra grande|fonte grande|leg[íi]vel)\b/i },
  { id: 'profissional', label: 'profissional', rule: 'Aspeto profissional/empresarial, sóbrio e credível.', re: /\b(profissional|empresarial|s[óo]brio|corporativo)\b/i },
  { id: 'divertido', label: 'divertido', rule: 'Tom divertido e leve, sem perder clareza.', re: /\b(divertido|engra[çc]ado|leve|descontra[íi]do)\b/i },
  { id: 'neon', label: 'neon', rule: 'Acentos neon sobre fundo escuro, com contraste controlado.', re: /\bneon\b/i },
  { id: 'gradiente', label: 'gradientes', rule: 'Gradientes próprios ligados ao tema (nunca o roxo genérico de IA).', re: /\bgradiente/i },
  { id: 'sem-gradiente', label: 'sem gradientes', rule: 'Cores sólidas, sem gradientes.', re: /\bsem gradiente/i },
];
const traitById = new Map(TRAIT_DEFS.map((t) => [t.id, t]));

/** Extrai traços de estilo de um texto (pedido ou resposta escolhida). */
export function extractProjectTraits(text: string): ProjectTrait[] {
  const found: ProjectTrait[] = [];
  for (const def of TRAIT_DEFS) if (def.re.test(text || '')) found.push({ id: def.id, label: def.label, rule: def.rule });
  // Contradições óbvias: a forma explícita «sem X» manda.
  const ids = new Set(found.map((t) => t.id));
  return found.filter((t) =>
    !(t.id === 'animacoes' && ids.has('sem-animacoes')) &&
    !(t.id === 'gradiente' && ids.has('sem-gradiente')) &&
    !(t.id === 'tema-claro' && ids.has('tema-escuro') && /escuro|dark|preto/i.test(text) && !/claro|branco/i.test(text)));
}

export type ProjectPrefSignal = 'pedido' | 'fixe' | 'nao-fixe' | 'ab-escolha' | 'ab-rejeitada';
export interface ProjectPrefEvent {
  id: string; kind: ProjectKind; signal: ProjectPrefSignal;
  prompt: string; traits: string[]; note?: string; createdAt: number;
}
const EVENTS_KEY = 'space-memory-preferencias-projeto-v412';
export function loadProjectPrefEvents(): ProjectPrefEvent[] {
  try { const v = JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]'); return Array.isArray(v) ? v.slice(0, 400) : []; } catch { return []; }
}
function saveProjectPrefEvents(events: ProjectPrefEvent[]): ProjectPrefEvent[] {
  const capped = events.slice(0, 400);
  try { localStorage.setItem(EVENTS_KEY, JSON.stringify(capped)); } catch {}
  return capped;
}
const SIGNAL_WEIGHT: Record<ProjectPrefSignal, number> = {
  pedido: 1, fixe: 2, 'nao-fixe': -2, 'ab-escolha': 2, 'ab-rejeitada': -1,
};

/**
 * Regista um sinal de preferência. Sem tipo de projeto reconhecido ou
 * sem traços, não regista nada (não polui a memória com ruído).
 */
export function recordProjectPreference(input: {
  prompt: string; content?: string; signal: ProjectPrefSignal; note?: string; id?: string;
  events?: ProjectPrefEvent[];
}): ProjectPrefEvent[] {
  const kind = classifyProjectKind(input.prompt) || (input.content ? classifyProjectKind(input.content.slice(0, 600)) : null);
  if (!kind) return input.events || loadProjectPrefEvents();
  const traitText = [input.prompt, input.note || '', input.signal === 'pedido' ? '' : (input.content || '').slice(0, 6000)].join('\n');
  const traits = extractProjectTraits(traitText).map((t) => t.id);
  if (!traits.length) return input.events || loadProjectPrefEvents();
  const event: ProjectPrefEvent = {
    id: input.id || `pref_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    kind, signal: input.signal, prompt: input.prompt.slice(0, 300), traits,
    note: input.note?.slice(0, 300), createdAt: Date.now(),
  };
  const base = input.events || loadProjectPrefEvents();
  const next = [event, ...base.filter((e) => e.id !== event.id)];
  return input.events ? next.slice(0, 400) : saveProjectPrefEvents(next);
}

/** Escolha A/B: traços da escolhida sobem; os só-da-rejeitada descem. */
export function recordAbProjectPreference(input: {
  prompt: string; chosen: string; rejected: string; id: string; events?: ProjectPrefEvent[];
}): ProjectPrefEvent[] {
  let events = recordProjectPreference({ prompt: input.prompt, content: input.chosen, signal: 'ab-escolha', id: `${input.id}:escolha`, events: input.events });
  const chosenIds = new Set(extractProjectTraits(`${input.prompt}\n${input.chosen.slice(0, 6000)}`).map((t) => t.id));
  const rejectedOnly = extractProjectTraits(input.rejected.slice(0, 6000)).filter((t) => !chosenIds.has(t.id));
  const kind = classifyProjectKind(input.prompt);
  if (kind && rejectedOnly.length) {
    const event: ProjectPrefEvent = {
      id: `${input.id}:rejeitada`, kind, signal: 'ab-rejeitada',
      prompt: input.prompt.slice(0, 300), traits: rejectedOnly.map((t) => t.id), createdAt: Date.now(),
    };
    events = [event, ...events.filter((e) => e.id !== event.id)].slice(0, 400);
    if (!input.events) saveProjectPrefEvents(events);
  }
  return events;
}

export interface ProjectPrefProfile {
  kind: ProjectKind; events: number;
  liked: { trait: ProjectTrait; score: number }[];
  disliked: { trait: ProjectTrait; score: number }[];
}
/** Perfil aprendido para um tipo: traços com saldo positivo/negativo. */
export function projectPrefProfile(kind: ProjectKind, events = loadProjectPrefEvents()): ProjectPrefProfile {
  const inKind = events.filter((e) => e.kind === kind);
  const scores = new Map<string, number>();
  for (const e of inKind) for (const id of e.traits) scores.set(id, (scores.get(id) || 0) + SIGNAL_WEIGHT[e.signal]);
  const ranked = [...scores.entries()]
    .filter(([id]) => traitById.has(id))
    .map(([id, score]) => ({ trait: traitById.get(id)!, score }))
    .sort((a, b) => b.score - a.score);
  return {
    kind, events: inKind.length,
    liked: ranked.filter((r) => r.score >= 2).slice(0, 8),
    disliked: ranked.filter((r) => r.score <= -2).slice(0, 5),
  };
}

/**
 * Bloco que entra no prompt: regrinhas do tipo + preferências
 * aprendidas dessa pessoa para esse tipo. O pedido atual manda sempre
 * por cima da preferência antiga (dito explicitamente ao modelo).
 */
export function buildProjectPreferenceBlock(prompt: string, events = loadProjectPrefEvents()): string {
  const kind = classifyProjectKind(prompt);
  if (!kind) return '';
  const profile = projectPrefProfile(kind, events);
  const lines = [
    `[PREFERÊNCIAS POR TIPO DE PROJETO v412 — ${PROJECT_KIND_LABELS[kind]}]`,
    ...PROJECT_KIND_RULES[kind].map((r) => `- ${r}`),
  ];
  if (profile.liked.length) {
    lines.push(`- Preferências aprendidas desta pessoa para ${PROJECT_KIND_LABELS[kind]} (de pedidos/Fixe/escolhas anteriores — aplica por defeito): ${profile.liked.map((r) => r.trait.rule).join(' ')}`);
  }
  if (profile.disliked.length) {
    lines.push(`- Evitar (rejeitado antes neste tipo): ${profile.disliked.map((r) => r.trait.label).join(', ')}.`);
  }
  lines.push('- Se este pedido disser o contrário de uma preferência aprendida, o pedido atual manda; a preferência é só o ponto de partida.');
  return `\n\n${lines.join('\n')}`;
}

/** Resumo legível p/ Definições/chat: o que já aprendeu, por tipo. */
export function projectPrefsSummary(events = loadProjectPrefEvents()): string {
  const kinds = [...new Set(events.map((e) => e.kind))];
  if (!kinds.length) return 'Ainda sem preferências de projeto aprendidas. Pede um site/jogo/app e valida com Fixe ou escolhe no A/B — aprendo o teu estilo por tipo.';
  return kinds.map((kind) => {
    const p = projectPrefProfile(kind, events);
    const liked = p.liked.map((r) => r.trait.label).join(', ') || 'ainda a aprender';
    const disliked = p.disliked.length ? ` · evitar: ${p.disliked.map((r) => r.trait.label).join(', ')}` : '';
    return `${PROJECT_KIND_LABELS[kind]} (${p.events} sinais): ${liked}${disliked}`;
  }).join('\n');
}

/** Dataset JSONL das preferências p/ destilação futura. */
export function projectPrefsDatasetJsonl(events = loadProjectPrefEvents()): string {
  return events.map((e) => JSON.stringify({
    type: 'preferencia_projeto', kind: e.kind, signal: e.signal, prompt: e.prompt,
    traits: e.traits, note: e.note || undefined,
    source: 'space-memory-validado', licence: 'dados do utilizador, uso proprio',
  })).join('\n');
}

export function clearProjectPrefs(): void {
  try { localStorage.removeItem(EVENTS_KEY); } catch {}
}

export function validateProjectPrefsV412(): boolean {
  let events: ProjectPrefEvent[] = [];
  events = recordProjectPreference({ prompt: 'cria um site escuro minimalista verde', signal: 'pedido', id: 'a', events });
  events = recordProjectPreference({ prompt: 'faz outro site', content: 'tema escuro, verde, cartões arredondados', signal: 'fixe', id: 'b', events });
  events = recordProjectPreference({ prompt: 'faz um jogo da cobra neon', signal: 'pedido', id: 'c', events });
  const site = projectPrefProfile('site', events);
  const jogo = projectPrefProfile('jogo', events);
  const block = buildProjectPreferenceBlock('cria um site para a minha barbearia', events);
  const noKind = buildProjectPreferenceBlock('o que é a fotossíntese?', events);
  const ab = recordAbProjectPreference({
    prompt: 'cria uma landing page', id: 'ab1', events: [],
    chosen: 'tema escuro com botões grandes', rejected: 'tema claro colorido com gradiente',
  });
  const landing = projectPrefProfile('landing', ab);
  return projectPrefsVersion.includes('v412')
    && classifyProjectKind('faz um jogo da cobra') === 'jogo'
    && classifyProjectKind('cria uma loja online') === 'loja'
    && classifyProjectKind('o que é a fotossíntese?') === null
    && site.liked.some((r) => r.trait.id === 'tema-escuro')
    && site.liked.some((r) => r.trait.id === 'verde')
    && !jogo.liked.some((r) => r.trait.id === 'tema-escuro') // tipos não se misturam
    && block.includes('PREFERÊNCIAS POR TIPO DE PROJETO v412')
    && block.includes('pedido atual manda')
    && noKind === ''
    && landing.liked.some((r) => r.trait.id === 'tema-escuro')
    && projectPrefsDatasetJsonl(events).includes('"kind":"site"');
}
