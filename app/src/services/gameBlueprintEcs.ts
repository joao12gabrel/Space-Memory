// ecs-blueprint-fontes-sistemas-em-falta-v252: prompt + fontes da internet
// -> blueprint verificavel (entidades/componentes/sistemas/variaveis) em
// Miniplex (MIT). Se a aba Jogo 3D nao tiver uma mecanica, cria-se uma
// variavel/sistema generico seguro em vez de fingir ou bloquear. Segunda
// tentativa reutiliza o que falhou/faltou na primeira (memoria local).
import { World } from 'miniplex';
import { normText } from './chatGalleryTasks';
import { sanitizeGameLogic, type Studio3DProject } from './studio3d';

export const gameBlueprintEcsVersion = 'ecs-blueprint-fontes-sistemas-em-falta-v252';
export interface BlueprintSource { title: string; url: string; origin: string; snippet?: string }
export interface BlueprintEntity { id: string; name: string; components: string[] }
export interface BlueprintSystem { id: string; name: string; trigger: string; variable: string; delta: number; created: boolean; description: string }
export interface GameBlueprint {
  version: string; title: string; genre: string; environment: string; objective: string;
  entities: BlueprintEntity[]; systems: BlueprintSystem[]; variables: Record<string, number>;
  missingSystems: string[]; sources: BlueprintSource[]; attempt: number; learnedFromPrevious: string[];
}
type EcsEntity = { id: string; name: string; position: { x: number; z: number }; velocity?: { x: number; z: number }; health?: { current: number }; collectible?: true; obstacle?: true; custom?: Record<string, number> };
const LEARN_KEY = 'sm_blueprint_attempts_v252';
const KNOWN = new Set(['movimento','salto','moedas','inimigos','npc','missoes','menu','hud','audio','fisica','camera','veiculos','semaforos','casas','animais','armas','cheats','gps','minimapa','espectador','inventario','comboios-faixas','voltas-cronometro']);
const MECHANICS: Array<[RegExp,string,string,string,number]> = [
  [/comboio|metro|faixas|subway|endless/, 'comboios-faixas', 'Comboios e 3 faixas', 'distancia_m', 1],
  [/volta|circuito|pista|corrida|carro/, 'voltas-cronometro', 'Voltas e cronómetro', 'voltas', 0],
  [/porta(l|is)|teleport/, 'portais', 'Portais de teletransporte', 'portais_usados', 0],
  [/gravidade|planeta|lua|espaco/, 'gravidade-variavel', 'Gravidade variável', 'gravidade_extra', 0],
  [/pesca|peixe|anzol/, 'pesca', 'Pesca e captura', 'peixes', 0],
  [/plantar|colheita|fazenda|quinta|agricultura/, 'cultivo', 'Cultivo e colheita', 'colheitas', 0],
  [/ritmo|musica|nota|batida/, 'ritmo', 'Notas no ritmo', 'notas_certas', 0],
  [/torre|defesa|ondas de inimigos/, 'torres-ondas', 'Torres e ondas', 'onda', 1],
  [/craft|construir itens|receita|forjar/, 'crafting', 'Crafting/receitas', 'itens_criados', 0],
  [/magia|mana|feitico|varinha/, 'magia-mana', 'Magia e mana', 'mana', 100],
  [/combustivel|gasolina|bateria/, 'combustivel', 'Combustível/bateria', 'combustivel', 100],
  [/oxigenio|mergulho|debaixo de agua/, 'oxigenio', 'Oxigénio', 'oxigenio', 100],
  [/temperatura|congelar|calor extremo/, 'temperatura', 'Temperatura corporal', 'temperatura', 37],
  [/\bcombo\b|sequencia de golpes/, 'combo', 'Combo de golpes', 'combo', 0],
  [/furtivo|esconder|detecao|alarme/, 'detecao', 'Deteção furtiva', 'detecao', 0],
  [/economia|loja|vender|comprar|preco/, 'economia', 'Economia/loja', 'saldo', 50],
  [/clima|chuva|neve|tempestade/, 'clima', 'Clima dinâmico', 'clima_nivel', 0],
  [/dia e noite|ciclo.*dia|noite.*dia/, 'ciclo-dia-noite', 'Ciclo dia/noite', 'hora_do_dia', 12],
];
function slug(s: string) { return normText(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'sistema'; }
function readAttempts(): Array<{ sig: string; attempt: number; missing: string[]; ok: boolean; at: number }> {
  try { const raw = JSON.parse(localStorage.getItem(LEARN_KEY) || '[]'); return Array.isArray(raw) ? raw.slice(-40) : []; } catch { return []; }
}
export function blueprintSignature(prompt: string, genre = '') { return slug(`${genre} ${prompt}`); }
export function recordBlueprintAttempt(prompt: string, genre: string, missing: string[], ok: boolean) {
  try {
    const sig = blueprintSignature(prompt, genre); const all = readAttempts();
    const attempt = all.filter((a) => a.sig === sig).length + 1;
    localStorage.setItem(LEARN_KEY, JSON.stringify([...all, { sig, attempt, missing: missing.slice(0, 12), ok, at: Date.now() }].slice(-40)));
    return attempt;
  } catch { return 1; }
}
export function buildGameBlueprint(prompt: string, genre: string, environment: string, sources: BlueprintSource[] = []): GameBlueprint {
  const sourceText = sources.map((s) => `${s.title} ${s.snippet || ''}`).join(' ');
  const t = normText(`${prompt} ${sourceText}`);
  const sig = blueprintSignature(prompt, genre);
  const previous = readAttempts().filter((a) => a.sig === sig);
  const learned = Array.from(new Set(previous.flatMap((a) => a.missing))).slice(0, 12);
  const systems: BlueprintSystem[] = [
    { id: 'movimento', name: 'Movimento e câmara', trigger: 'input', variable: 'distancia_m', delta: 0, created: false, description: 'Controlos do género + câmara que segue sem ir debaixo do terreno.' },
    { id: 'objetivo', name: 'Objetivo e vitória', trigger: 'score', variable: 'objetivo_progresso', delta: 0, created: false, description: 'Progresso do objetivo principal do blueprint.' },
  ];
  const variables: Record<string, number> = { objetivo_progresso: 0, distancia_m: 0 };
  const missing: string[] = [];
  for (const [re, id, name, variable, initial] of MECHANICS) {
    if (!re.test(t) || systems.some((s) => s.id === id)) continue;
    const created = !KNOWN.has(id);
    systems.push({ id, name, trigger: id.includes('comboio') ? 'timer' : 'interact', variable, delta: id.includes('comboio') ? 6 : 1, created, description: created ? `Sistema criado do zero para este jogo: variável ${variable}, entidade própria e regra segura.` : 'Sistema já existente na aba Jogo 3D.' });
    variables[variable] = initial;
    if (created) missing.push(name);
  }
  // Mecanica nomeada mas desconhecida: cria variavel generica a partir das
  // palavras do pedido/fontes, sem executar codigo arbitrario.
  const custom = t.match(/\b(?:sistema|mecanica|mecânica|regra) de ([a-z0-9 ]{3,28})/);
  const customName = custom?.[1].trim().split(/\b(?:com|e|para|endless|runner|jogo)\b/)[0].trim();
  if (custom && customName && !systems.some((s) => normText(s.name).includes(customName) || s.variable.includes(slug(customName).replace(/-/g, '_')))) {
    const name = customName; const variable = slug(name).replace(/-/g, '_');
    systems.push({ id: `custom-${slug(name)}`, name: `Sistema de ${name}`, trigger: 'interact', variable, delta: 1, created: true, description: `Variável ${variable} criada do zero; interagir faz avançar e o HUD/Estúdio mostram o valor.` });
    variables[variable] = 0; missing.push(`Sistema de ${name}`);
  }
  for (const name of learned) if (!missing.includes(name)) missing.push(name);
  const entities: BlueprintEntity[] = [
    { id: 'jogador', name: 'Jogador', components: ['position','velocity','health','input'] },
    { id: 'objetivo', name: 'Objetivo', components: ['position','collectible'] },
    { id: 'obstaculo', name: 'Obstáculo/desafio', components: ['position','obstacle','health'] },
    ...systems.filter((s) => s.created).map((s) => ({ id: `sistema-${s.id}`, name: s.name, components: ['position','custom'] })),
  ];
  return {
    version: gameBlueprintEcsVersion,
    title: genre === 'endless' ? 'Metro Infinito (blueprint)' : `Jogo ${genre || 'aventura'} (blueprint)`,
    genre: genre || 'adventure', environment: environment || 'plains',
    objective: genre === 'endless' ? 'Correr nas 3 faixas, desviar de comboios/barreiras e apanhar moedas.' : 'Cumprir o objetivo do blueprint e avançar os sistemas do jogo.',
    entities, systems: systems.slice(0, 16), variables,
    missingSystems: Array.from(new Set(missing)).slice(0, 12),
    sources: sources.filter((s) => /^https?:\/\//.test(s.url)).slice(0, 6),
    attempt: previous.length + 1, learnedFromPrevious: learned,
  };
}
export function simulateBlueprintEcs(bp: GameBlueprint): { ok: boolean; entities: number; variables: Record<string, number>; detail: string } {
  const world = new World<EcsEntity>();
  bp.entities.forEach((e, i) => world.add({
    id: e.id, name: e.name, position: { x: i * 2, z: -i },
    ...(e.components.includes('velocity') ? { velocity: { x: 0, z: -1 } } : {}),
    ...(e.components.includes('health') ? { health: { current: 100 } } : {}),
    ...(e.components.includes('collectible') ? { collectible: true as const } : {}),
    ...(e.components.includes('obstacle') ? { obstacle: true as const } : {}),
    ...(e.components.includes('custom') ? { custom: { ...bp.variables } } : {}),
  }));
  const moving = world.with('position', 'velocity');
  for (let tick = 0; tick < 30; tick++) for (const e of moving) { e.position.x += e.velocity.x / 30; e.position.z += e.velocity.z / 30; }
  const variables = { ...bp.variables };
  for (const s of bp.systems) variables[s.variable] = (variables[s.variable] || 0) + s.delta;
  const ok = world.entities.length >= 3 && moving.entities.length >= 1 && Object.values(variables).every(Number.isFinite);
  return { ok, entities: world.entities.length, variables, detail: `Miniplex ECS: ${world.entities.length} entidades, ${bp.systems.length} sistemas, ${Object.keys(variables).length} variáveis simuladas.` };
}
export function applyBlueprintToProject(project: Studio3DProject, bp: GameBlueprint): Studio3DProject {
  const sim = simulateBlueprintEcs(bp);
  const logic = sanitizeGameLogic(project.game?.logic);
  const rules = [...logic.rules];
  for (const s of bp.systems.filter((x) => x.created).slice(0, 8)) {
    const id = `ecs_${s.id}`.slice(0, 60);
    if (!rules.some((r) => r.id === id)) rules.push({ id, name: `${s.name}: ${s.variable} avança`, trigger: s.trigger === 'timer' ? 'timer' : 'interact', threshold: s.trigger === 'timer' ? 5 : undefined, action: 'message', value: s.delta, message: `${s.name} ativo · ${s.variable}`, enabled: true });
  }
  return {
    ...project,
    game: {
      ...(project.game || {}), enabled: true, objective: bp.objective,
      customRules: Array.from(new Set([...(project.game?.customRules || []), `Blueprint ECS: ${bp.systems.map((s) => s.name).join(', ')}`])).slice(-12),
      logic: sanitizeGameLogic({ ...logic, rules: rules.slice(-96), variables: { ...logic.variables, ...bp.variables }, blueprint: bp }),
    } as Studio3DProject['game'],
    updatedAt: Date.now(),
  };
}
export function blueprintMessage(bp: GameBlueprint): string {
  const sim = simulateBlueprintEcs(bp);
  return [
    `🧩 **Blueprint ECS (Miniplex)** · tentativa ${bp.attempt}: ${sim.detail}`,
    `• Entidades: ${bp.entities.map((e) => e.name).join(' · ')}`,
    `• Sistemas: ${bp.systems.map((s) => `${s.name}${s.created ? ' (criado do zero)' : ''}`).join(' · ')}`,
    bp.missingSystems.length ? `• Não existia na aba e foi criado: ${bp.missingSystems.join(' · ')} (variáveis ${Object.keys(bp.variables).join(', ')}).` : '• Todos os sistemas já existiam na aba Jogo 3D.',
    bp.learnedFromPrevious.length ? `• Aprendido da tentativa anterior: ${bp.learnedFromPrevious.join(' · ')}.` : '',
    bp.sources.length ? `• Fontes usadas: ${bp.sources.map((s, i) => `[${i + 1}] ${s.title} (${s.origin}) ${s.url}`).join(' · ')}` : '• Fontes: nenhuma fonte pública voltou desta vez; blueprint pelo prompt/género, sem inventar referências.',
  ].filter(Boolean).join('\n');
}
export const BLUEPRINT_ECS_KNOWLEDGE = 'ECS BLUEPRINT FONTES v252 (ecs-blueprint-fontes-sistemas-em-falta-v252): criar jogo pesquisa referencias/fontes da internet (Wikipedia/GitHub/Render, sem copiar assets), monta blueprint Miniplex ECS entidades/componentes/sistemas/variaveis, simula na sandbox e aplica direto na aba. Mecanica que nao existe no Estudio e criada do zero como variavel/sistema generico seguro (portais, pesca, cultivo, ritmo, crafting, mana, oxigenio, etc.), visivel no Estudio e a avancar no preview por interagir/tempo. Tentativas guardadas localmente: segunda vez reutiliza sistemas em falta aprendidos.';
export function validateBlueprintEcs(): boolean {
  const bp = buildGameBlueprint('cria jogo endless tipo Subway Surfers com comboios e sistema de portais', 'endless', 'city', [{ title: 'Endless runner', url: 'https://en.wikipedia.org/wiki/Endless_runner', origin: 'Wikipedia EN', snippet: 'lanes trains coins' }]);
  const sim = simulateBlueprintEcs(bp);
  return sim.ok && bp.systems.some((s) => s.id === 'comboios-faixas') && bp.missingSystems.some((x) => /porta(l|is)/i.test(x)) && bp.variables.portais_usados === 0;
}
