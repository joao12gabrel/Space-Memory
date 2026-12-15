// skill-3d-inteligente-v188: dataset local de referências de jogos.
// Regras/mecânicas genéricas (sem assets nem cópia de jogos): a skill sabe
// reconhecer o género/referência, pergunta o essencial e constrói já uma
// primeira versão jogável no Estúdio 3D. Fontes = wikis/documentação para
// consultar; o utilizador pode juntar regras próprias.
import { normText } from './chatGalleryTasks';
import { makeObject3D, type Object3D, type Studio3DProject } from './studio3d';
import { controlProfileFromText } from './gameControls'; // preview-fullscreen-controlos-v190
import { normalizeWorld3D } from './terrain3d'; // mundo-grande-terreno-ambientes-v194

export const gameSkill3dVersion = 'skill-3d-inteligente-v188';
export const GAME3D_SKILL_ID = 'skill_3d_game_intelligent';

export interface GameReference {
  id: string; name: string; aliases: string[]; genre: string;
  rules: string[]; controls: string; camera: { yaw: number; pitch: number; zoom: number; mode: string };
  objective: string; lives: number; scoreTarget: number; gravity: number; moveSpeed: number; jumpPower: number; enemySpeed: number;
  questions: string[]; sources: string[]; props: Array<{ kind: Object3D['kind']; name: string; color: string; x: number; y: number; scale: number; role?: Object3D['role'] }>;
}

export const GAME_REFERENCES: GameReference[] = [
  { id:'voxel-sandbox', name:'Sandbox voxel (estilo Minecraft)', aliases:['minecraft','voxel','sandbox','blocos','construir mundo'], genre:'sandbox/construção',
    rules:['Mundo feito de blocos: partir, recolher e colocar blocos','Sobrevivência: vida, fome/energia e perigo à noite (adaptável)','Criativo: construir livre sem perder','Objetivo aberto: o jogador define a meta'],
    controls:'Andar + saltar + interagir/colocar bloco', camera:{yaw:-35,pitch:28,zoom:1,mode:'terceira pessoa 45°'},
    objective:'Explora, recolhe blocos/estrelas e constrói a tua base', lives:5, scoreTarget:50, gravity:14, moveSpeed:3.4, jumpPower:6.4, enemySpeed:0.9,
    questions:['Criativo ou sobrevivência?','Queres dia/noite e inimigos?','A base é casa, castelo ou cidade?'],
    sources:['https://minecraft.wiki/','https://en.wikipedia.org/wiki/Minecraft'],
    props:[{kind:'cube',name:'Bloco de terra',color:'#8b5a2b',x:-2.6,y:-0.55,scale:.8},{kind:'cube',name:'Bloco de relva',color:'#22c55e',x:-1.7,y:-0.55,scale:.8},{kind:'cube',name:'Bloco de pedra',color:'#64748b',x:2.7,y:-0.55,scale:.8},{kind:'cylinder',name:'Árvore voxel',color:'#166534',x:3.5,y:-0.1,scale:.7}] },
  { id:'platformer', name:'Plataformas 3D', aliases:['plataforma','platformer','mario','sonic','saltar plataformas'], genre:'plataformas',
    rules:['Saltar entre plataformas sem cair','Apanhar moedas/estrelas dá pontos','Inimigos tiram vida; saltar por cima pode derrotá-los','Chegar à meta antes de acabar as vidas'],
    controls:'◀ ▶ andar · ⬆ saltar', camera:{yaw:-24,pitch:18,zoom:1.05,mode:'lateral 3D suave'},
    objective:'Apanha as estrelas e chega à meta', lives:3, scoreTarget:30, gravity:15, moveSpeed:3.6, jumpPower:7.2, enemySpeed:1.2,
    questions:['Nível curto ou mundo com várias fases?','Moedas, estrelas ou chaves?','Inimigos rápidos ou calmos?'],
    sources:['https://en.wikipedia.org/wiki/Platform_game'],
    props:[{kind:'cube',name:'Plataforma',color:'#0ea5e9',x:-2.4,y:-0.7,scale:.9},{kind:'cube',name:'Plataforma alta',color:'#8b5cf6',x:2.4,y:-0.2,scale:.9}] },
  { id:'racing', name:'Corrida 3D', aliases:['corrida','racing','carros','kart','formula'], genre:'corrida',
    rules:['Completar voltas/checkpoints no menor tempo','Evitar obstáculos e adversários','Turbo/power-ups dão vantagem temporária','Posição/tempo define vitória'],
    controls:'Acelerar + virar + turbo', camera:{yaw:0,pitch:24,zoom:.9,mode:'atrás do veículo'},
    objective:'Passa os checkpoints e termina a corrida', lives:3, scoreTarget:40, gravity:12, moveSpeed:5, jumpPower:4.5, enemySpeed:2,
    questions:['Carro, kart ou mota?','Pista cidade, praia ou espaço?','Com turbo ou corrida limpa?'],
    sources:['https://en.wikipedia.org/wiki/Racing_game'],
    props:[{kind:'torus',name:'Checkpoint',color:'#f59e0b',x:2.8,y:-0.2,scale:.8,role:'item'},{kind:'cube',name:'Barreira',color:'#ef4444',x:-2.8,y:-0.6,scale:.7}] },
  { id:'fps-arena', name:'Arena FPS / tiro', aliases:['fps','tiro','shooter','arena','counter','strike'], genre:'ação/FPS',
    rules:['Mover, mirar e disparar com HUD limpo','Vida/energia e munição limitadas','Rondas/objetivo: eliminar ou capturar ponto','Cobertura e mapa legível são essenciais'],
    controls:'Mover + mirar + disparar (toque)', camera:{yaw:-18,pitch:12,zoom:1.1,mode:'primeira/terceira pessoa'},
    objective:'Sobrevive às rondas e faz pontos', lives:5, scoreTarget:60, gravity:14, moveSpeed:4.2, jumpPower:6, enemySpeed:1.6,
    questions:['Primeira ou terceira pessoa?','Arena pequena ou mapa com cobertura?','Rondas por tempo ou por pontos?'],
    sources:['https://en.wikipedia.org/wiki/First-person_shooter'],
    props:[{kind:'cube',name:'Cobertura',color:'#475569',x:-2.5,y:-0.5,scale:1},{kind:'cube',name:'Cobertura 2',color:'#334155',x:2.5,y:-0.5,scale:1}] },
  { id:'rpg-adventure', name:'Aventura RPG', aliases:['rpg','aventura','zelda','quest','missao','missoes'], genre:'aventura/RPG',
    rules:['Explorar, falar com NPC e aceitar missões','Recolher itens/chaves desbloqueia zonas','Combate simples + vida/energia','História curta com objetivo claro'],
    controls:'Andar + interagir + atacar', camera:{yaw:-30,pitch:32,zoom:.95,mode:'terceira pessoa elevada'},
    objective:'Fala com o NPC, apanha a chave e completa a missão', lives:5, scoreTarget:40, gravity:13, moveSpeed:3.2, jumpPower:5.8, enemySpeed:1,
    questions:['Tema: fantasia, espaço ou cidade?','NPC dá missão ou loja?','Combate ou só exploração?'],
    sources:['https://en.wikipedia.org/wiki/Action_role-playing_game'],
    props:[{kind:'capsule',name:'NPC da missão',color:'#06b6d4',x:-2.6,y:-0.25,scale:.8,role:'npc'},{kind:'sphere',name:'Chave dourada',color:'#eab308',x:2.7,y:-0.3,scale:.5,role:'item'}] },
  { id:'puzzle', name:'Puzzle 3D', aliases:['puzzle','quebra cabeca','quebra-cabeca','labirinto','maze'], genre:'puzzle',
    rules:['Resolver por lógica, não por reflexos','Interruptores/portas/chaves ligados','Sem pressa: errar reinicia só a sala','Dificuldade sobe por nível'],
    controls:'Andar + interagir', camera:{yaw:-45,pitch:42,zoom:.9,mode:'isométrica 45°'},
    objective:'Ativa os interruptores e abre a saída', lives:9, scoreTarget:20, gravity:12, moveSpeed:2.6, jumpPower:5, enemySpeed:.4,
    questions:['Labirinto ou interruptores?','Com tempo ou relaxado?','Quantas salas?'],
    sources:['https://en.wikipedia.org/wiki/Puzzle_video_game'],
    props:[{kind:'cube',name:'Interruptor',color:'#22c55e',x:-2.5,y:-0.65,scale:.55,role:'item'},{kind:'cube',name:'Porta',color:'#a16207',x:3,y:-0.3,scale:1}] },
  { id:'tower-defense', name:'Tower defense', aliases:['tower defense','defesa da torre','defender base','ondas'], genre:'estratégia/defesa',
    rules:['Inimigos vêm em ondas por um caminho','Colocar defesas custa pontos/recursos','Se inimigos chegarem à base, perde-se vida','Sobreviver às ondas = vitória'],
    controls:'Colocar defesa + iniciar onda', camera:{yaw:-45,pitch:45,zoom:.85,mode:'isométrica 45°'},
    objective:'Defende a base das ondas', lives:5, scoreTarget:60, gravity:12, moveSpeed:3, jumpPower:5.5, enemySpeed:1.4,
    questions:['Base castelo, cidade ou nave?','Defesas: torre, canhão ou magia?','Quantas ondas?'],
    sources:['https://en.wikipedia.org/wiki/Tower_defense'],
    props:[{kind:'cylinder',name:'Torre de defesa',color:'#78716c',x:-2.7,y:-0.1,scale:.8},{kind:'cube',name:'Base',color:'#0ea5e9',x:3.2,y:-0.45,scale:.9}] },
];

export function findGameReference(text: string): GameReference | null {
  const t = normText(text);
  return GAME_REFERENCES.find((r) => r.aliases.some((a) => t.includes(normText(a)))) || null;
}

export function cameraFromText(text: string): { yaw: number; pitch: number; zoom: number; mode: string } | null {
  const t = normText(text);
  if (!/\b(camera|camara|vista|angulo)\b/.test(t)) return null;
  const deg = t.match(/(\d{1,3})\s*(?:graus|°)/);
  if (/isometric|45/.test(t) || (deg && Number(deg[1]) === 45)) return { yaw:-45, pitch:42, zoom:.95, mode:'isométrica 45°' };
  if (deg) return { yaw:-Math.min(90, Number(deg[1])), pitch:24, zoom:1, mode:`ângulo ${deg[1]}°` };
  if (/topo|de cima/.test(t)) return { yaw:0, pitch:68, zoom:.9, mode:'topo' };
  if (/frente/.test(t)) return { yaw:0, pitch:8, zoom:1.05, mode:'frente' };
  if (/lado|lateral/.test(t)) return { yaw:-90, pitch:10, zoom:1, mode:'lateral' };
  if (/perto|zoom in|aproxima/.test(t)) return { yaw:-24, pitch:18, zoom:1.45, mode:'perto do jogador' };
  if (/longe|zoom out|afasta|panoramica/.test(t)) return { yaw:-30, pitch:30, zoom:.65, mode:'panorâmica' };
  if (/segue|seguir|natural|suave/.test(t)) return { yaw:-24, pitch:18, zoom:1.05, mode:'segue suave/natural' };
  return { yaw:-24, pitch:18, zoom:1.05, mode:'segue o jogador' };
}

export function applyGameReference(p: Studio3DProject, ref: GameReference): { project: Studio3DProject; steps: string[] } {
  const steps: string[] = [];
  const existing = new Set(p.objects.map((o) => o.name.toLowerCase()));
  const props = ref.props.filter((x) => !existing.has(x.name.toLowerCase())).map((x) => {
    const o = makeObject3D(x.kind, x.name, x.color);
    o.x = x.x; o.y = x.y; o.sx = o.sy = o.sz = x.scale; o.role = x.role || 'prop';
    o.collection = `Referência · ${ref.genre}`; o.animation = x.role === 'item' ? 'bounce' : 'none';
    return o;
  });
  if (props.length) steps.push(`${props.length} elemento(s) da referência criados (${props.map((o) => o.name).join(', ')})`);
  const game = { ...(p.game as any), enabled:true, referenceId:ref.id, referenceName:ref.name,
    objective:ref.objective, lives:ref.lives, scoreTarget:ref.scoreTarget, gravity:ref.gravity,
    moveSpeed:ref.moveSpeed, jumpPower:ref.jumpPower, enemySpeed:ref.enemySpeed,
    cameraYaw:ref.camera.yaw, cameraPitch:ref.camera.pitch, cameraZoom:ref.camera.zoom, cameraMode:ref.camera.mode, cameraFollow:true,
    controlProfile: controlProfileFromText(`${ref.id} ${ref.genre} ${ref.name}`) || 'platform' };
  const world = ref.id === 'voxel-sandbox'
    ? normalizeWorld3D({ ...normalizeWorld3D(p.world), enabled: true, environment: 'plains', size: Math.max(64, normalizeWorld3D(p.world).size), height: 2.6, treeDensity: 0.5 })
    : normalizeWorld3D(p.world);
  if (ref.id === 'voxel-sandbox') steps.push(`mundo voxel grande ${world.size}×${world.size} com terreno/árvores/água`);
  steps.push(`regras ${ref.genre} aplicadas`, `câmara ${ref.camera.mode}`, `controlos ${game.controlProfile} pré-definidos`, `objetivo: ${ref.objective}`);
  return { project:{ ...p, objects:[...p.objects, ...props].slice(0,40), game, world, updatedAt:Date.now() }, steps };
}

export function referenceMessage(ref: GameReference, steps: string[], customRules: string[] = []): string {
  return [
    `🧠 **Skill 3D inteligente** reconheceu a referência: **${ref.name}** (${ref.genre}). Já construí a primeira versão — não ficas à espera.`,
    ...steps.map((s) => `✓ ${s}`),
    `**Regras que sei:** ${ref.rules.join(' · ')}`,
    `**Controlos:** ${ref.controls} · **Câmara:** ${ref.camera.mode}`,
    customRules.length ? `**As tuas regras:** ${customRules.join(' · ')}` : 'Podes juntar a tua regra: “regra do jogo: sem inimigos à noite”.',
    `**Para afinar (responde quando quiseres):** ${ref.questions.join(' ')}`,
    `Fontes para consultar: ${ref.sources.join(' · ')}`,
    'Diz “pré-visualizar jogo” para jogar numa página à parte, ou “câmara 45 graus” / “não gostei, muda X” para eu corrigir.',
  ].join('\n');
}

export const GAME_SKILL_HELP = [
  '🧠 **Skill 3D inteligente** — dataset de referências + regras + câmara pelo chat:',
  '• “faz um jogo tipo Minecraft” / “jogo de plataformas” / “corrida” / “FPS” / “RPG” / “puzzle” / “tower defense”',
  '• Cola um link do YouTube + “faz um jogo parecido” — uso como referência (título/contexto), sem copiar assets',
  '• “câmara 45 graus” · “câmara de topo” · “câmara perto/longe” · “câmara segue suave”',
  '• “regra do jogo: …” — guarda a tua regra/skill própria neste jogo',
  '• Mundo grande: “mundo Minecraft 64” · “ambiente montanhas/deserto/ilha/cidade” · “terreno enorme” · “novo terreno”',
  '• “pré-visualizar jogo” — joga numa página à parte; no preview, **Nova aba** abre o jogo jogável',
].join('\n');
