// game-studio-v183: painel de jogo estilo Godot dentro da Space Memory.
// Personagens vêm da galeria/chat (@foto); cena = árvore de nós editável,
// prévia jogável no telemóvel, export GDScript (Godot) + HTML jogável.
// Triagem local opcional estilo SLM: classifica pedidos simples/complexos
// no aparelho, sem descarregar modelo nenhum (SLM4ALL-v1 ~257MB não é
// incluído — quem o correr localmente pode ligá-lo pelo endpoint próprio).
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel, normText } from './chatGalleryTasks';

export const gameStudioVersion = 'game-studio-v183';
export const GAME_STUDIO_KEY = 'sm_game_studio_v183';

export type GameRole = 'player' | 'enemy' | 'npc' | 'item' | 'background';

export interface GameNode {
  id: string;
  name: string;
  role: GameRole;
  galleryId?: string;
  emoji: string;
  x: number; // 0..100 (% da cena)
  y: number;
  scale: number; // 0.5..2
  speed: number; // px/s relativos
  visible: boolean;
  script: string;
}

export interface GameProject {
  name: string;
  sceneName: string;
  gravity: number;
  nodes: GameNode[];
  slmTriage: boolean;
  updatedAt: number;
}

export const ROLE_LABEL: Record<GameRole, string> = {
  player: 'Jogador', enemy: 'Inimigo', npc: 'NPC', item: 'Item/estrela', background: 'Fundo',
};
export const ROLE_EMOJI: Record<GameRole, string> = {
  player: '🦸', enemy: '👾', npc: '🧑', item: '⭐', background: '🌄',
};

let seq = 0;
const nid = () => `node_${Date.now()}_${seq++}`;

export function defaultGameProject(): GameProject {
  return {
    name: 'O meu jogo',
    sceneName: 'Main',
    gravity: 980,
    slmTriage: true,
    updatedAt: Date.now(),
    nodes: [
      { id: nid(), name: 'Player', role: 'player', emoji: '🦸', x: 18, y: 72, scale: 1, speed: 220, visible: true, script: 'move com setas/toque; salta com espaço' },
      { id: nid(), name: 'Enemy', role: 'enemy', emoji: '👾', x: 78, y: 72, scale: 1, speed: 90, visible: true, script: 'patrulha esquerda-direita' },
      { id: nid(), name: 'Star', role: 'item', emoji: '⭐', x: 52, y: 45, scale: 0.8, speed: 0, visible: true, script: '+10 pontos ao tocar' },
    ],
  };
}

export function loadGameProject(): GameProject {
  try {
    const raw = localStorage.getItem(GAME_STUDIO_KEY);
    if (!raw) return defaultGameProject();
    const p = JSON.parse(raw) as GameProject;
    if (!p || !Array.isArray(p.nodes)) return defaultGameProject();
    return { ...defaultGameProject(), ...p, nodes: p.nodes.slice(0, 24) };
  } catch { return defaultGameProject(); }
}

export function saveGameProject(p: GameProject): void {
  try { localStorage.setItem(GAME_STUDIO_KEY, JSON.stringify({ ...p, updatedAt: Date.now() })); } catch { /* quota: projeto fica em memória */ }
}

export function nodeFromGallery(item: GalleryItem, role: GameRole): GameNode {
  const label = galleryItemLabel(item).replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 24) || 'Personagem';
  return {
    id: nid(), name: label.replace(/\s+/g, '_'), role, galleryId: item.id,
    emoji: ROLE_EMOJI[role], x: role === 'player' ? 18 : role === 'enemy' ? 78 : 50,
    y: role === 'background' ? 50 : 72, scale: role === 'background' ? 2 : 1,
    speed: role === 'player' ? 220 : role === 'enemy' ? 90 : 0, visible: true,
    script: role === 'player' ? 'move com setas/toque; salta com espaço'
      : role === 'enemy' ? 'patrulha esquerda-direita'
      : role === 'item' ? '+10 pontos ao tocar' : 'fica na cena',
  };
}

export function addGalleryCharacter(p: GameProject, item: GalleryItem, role: GameRole): GameProject {
  const node = nodeFromGallery(item, role);
  const nodes = role === 'player'
    ? [...p.nodes.filter((n) => n.role !== 'player'), node]
    : [...p.nodes, node].slice(0, 24);
  return { ...p, nodes, updatedAt: Date.now() };
}

// ---- Triagem local opcional (estilo SLM, sem modelo descarregado) ----
export interface TriageResult { route: 'local' | 'cerebro-grande'; reason: string; score: number }

const COMPLEX = /\b(codigo|script|gdscript|funcao|algoritmo|fisica|multiplayer|rede|base de dados|api|explica|porque|compara|analisa|pesquisa|fontes|historia longa|nivel completo|boss|inventario|sistema)\b/;
const SIMPLE_GAME = /\b(jogo|personagem|inimigo|jogador|npc|estrela|fundo|cena|salta|corre|pontos|adiciona|mete|coloca|remove|apaga|renomeia|velocidade|tamanho)\b/;

export function triageLocal(text: string): TriageResult {
  const t = normText(text);
  let score = 0;
  if (t.length > 220) score += 3; else if (t.length > 120) score += 1;
  if (COMPLEX.test(t)) score += 3;
  if ((t.match(/\b(e depois|tambem|alem disso|primeiro|segundo)\b/g) || []).length >= 2) score += 2;
  if (SIMPLE_GAME.test(t) && t.length <= 160) score -= 2;
  if (/^(ola|oi|obrigado|sim|nao|ok)\b/.test(t) && t.length < 40) score -= 2;
  return score >= 3
    ? { route: 'cerebro-grande', reason: 'pedido complexo/longo — vai para os cérebros maiores (Gemini/OpenRouter/NVIDIA)', score }
    : { route: 'local', reason: 'pedido simples — triagem local resolve/encaminha sem gastar quota', score };
}

// ---- Comandos de chat para o jogo ----
export interface GameChatCommand {
  kind: 'open' | 'add-character' | 'help';
  role: GameRole;
  mention?: string;
  instruction: string;
}

export function parseGameChatCommand(text: string): GameChatCommand | null {
  const raw = text.trim();
  const t = normText(raw);
  if (/^\/(jogo|game|gamestudio)\b/.test(t) || /^(abre|mostra) (o )?(painel )?(de )?jogo\b/.test(t)) {
    return { kind: 'open', role: 'player', instruction: raw };
  }
  if (/^\/(jogo|game) ajuda\b/.test(t) || /como (crio|faco|uso).{0,30}jogo/.test(t)) {
    return { kind: 'help', role: 'player', instruction: raw };
  }
  const mention = raw.match(/@"([^"]+)"|@([\p{L}\p{N}_-]+)/u)?.slice(1).find(Boolean);
  const wantsGame = /\b(jogo|personagem|inimigo|jogador|npc)\b/.test(t)
    && /\b(cria|criar|faz|fazer|adiciona|adicionar|mete|meter|coloca|por|usa|usar|transforma)\b/.test(t);
  if (wantsGame && (mention || /\bjogo\b/.test(t))) {
    const role: GameRole = /\binimigo\b/.test(t) ? 'enemy'
      : /\bnpc\b/.test(t) ? 'npc'
      : /\bfundo\b/.test(t) ? 'background'
      : /\b(item|estrela|moeda)\b/.test(t) ? 'item' : 'player';
    return { kind: 'add-character', role, mention, instruction: raw };
  }
  return null;
}

export const GAME_HELP = [
  '🎮 **Game Studio (estilo Godot)** — cria um jogo com as tuas imagens:',
  '• `/jogo` — abre o painel (cena, nós, inspetor, prévia jogável)',
  '• “cria um jogo com @personagem” — essa foto vira o Jogador',
  '• “adiciona @gato ao jogo como inimigo” (ou npc/fundo/item)',
  '• No painel: toca numa imagem da galeria para a meter na cena, muda nome/velocidade/tamanho no Inspetor, ▶ Jogar para testar com setas ou botões de toque',
  '• Exporta **GDScript** para o Godot, **HTML jogável** para o telemóvel ou o projeto em JSON',
  '• Triagem local opcional: pedidos simples resolvem-se no aparelho; complexos vão para os cérebros maiores',
].join('\n');

// ---- Exportações ----
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildGdScript(p: GameProject): string {
  const lines = [
    `# ${p.name} — cena ${p.sceneName} (Space Memory Game Studio v183)`,
    '# Cola no Godot 4: nó raiz Node2D com este script; sprites com os nomes dos nós.',
    'extends Node2D', '',
    `const GRAVITY := ${Math.round(p.gravity)}`, '',
  ];
  for (const n of p.nodes) {
    lines.push(`# ${n.name} (${ROLE_LABEL[n.role]}) — ${n.script}`);
    lines.push(`@onready var ${n.name.toLowerCase()} := $${n.name}`);
  }
  lines.push('', 'var score := 0', 'var velocity := Vector2.ZERO', '',
    'func _physics_process(delta: float) -> void:',
    '\tvar dir := Input.get_axis("ui_left", "ui_right")');
  const player = p.nodes.find((n) => n.role === 'player');
  if (player) {
    lines.push(`\tvelocity.x = dir * ${Math.round(player.speed)}`,
      '\tvelocity.y += GRAVITY * delta',
      '\tif Input.is_action_just_pressed("ui_accept"): velocity.y = -520',
      `\t$${player.name}.position += velocity * delta`);
  }
  for (const n of p.nodes.filter((x) => x.role === 'enemy')) {
    lines.push(`\t$${n.name}.position.x += sin(Time.get_ticks_msec() / 700.0) * ${Math.max(10, Math.round(n.speed / 3))} * delta * 10.0 # patrulha`);
  }
  lines.push('', 'func add_score(points: int) -> void:', '\tscore += points', '\tprint("Pontos: ", score)', '');
  return lines.join('\n');
}

export function buildPlayableHtml(p: GameProject, imageByGalleryId: Map<string, string>): string {
  const nodes = p.nodes.filter((n) => n.visible).map((n) => ({
    name: n.name, role: n.role, emoji: n.emoji, x: n.x, y: n.y,
    scale: n.scale, speed: n.speed,
    img: n.galleryId ? (imageByGalleryId.get(n.galleryId) || '') : '',
  }));
  const data = JSON.stringify(nodes).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${esc(p.name)}</title>
<style>body{margin:0;background:#0b1220;color:#fff;font-family:system-ui;text-align:center}
#c{display:block;margin:8px auto;background:linear-gradient(#38bdf8,#bbf7d0 70%,#65a30d 71%);border-radius:14px;max-width:96vw;touch-action:none}
button{font-size:22px;padding:12px 20px;margin:4px;border-radius:14px;border:0;background:#10b981;color:#052e22;font-weight:800}</style></head>
<body><h2>🎮 ${esc(p.name)}</h2><div id="s">Pontos: 0</div><canvas id="c" width="720" height="440"></canvas>
<div><button id="l">◀</button><button id="j">⬆ Saltar</button><button id="r">▶</button></div>
<p>Setas/espaço no teclado ou botões de toque.</p>
<script>
const NODES=${data};const cv=document.getElementById('c'),x=cv.getContext('2d');
const imgs={};NODES.forEach(n=>{if(n.img){const i=new Image();i.src=n.img;imgs[n.name]=i}});
let score=0,keys={},vy=0,ground=360;
const P=NODES.find(n=>n.role==='player')||NODES[0];
let px=P?P.x/100*720:100,py=ground,t=0;
const stars=NODES.filter(n=>n.role==='item').map(n=>({x:n.x/100*720,y:n.y/100*440,got:false,n}));
addEventListener('keydown',e=>{keys[e.key]=true;if(e.key===' ')jump()});
addEventListener('keyup',e=>keys[e.key]=false);
function jump(){if(py>=ground-1)vy=-13}
const hold=(id,k)=>{const b=document.getElementById(id);b.onpointerdown=e=>{e.preventDefault();keys[k]=true};b.onpointerup=b.onpointerleave=()=>keys[k]=false};
hold('l','ArrowLeft');hold('r','ArrowRight');document.getElementById('j').onclick=jump;
function drawNode(n,nx,ny){const s=64*n.scale;const im=imgs[n.name];
 if(im&&im.complete&&im.naturalWidth){x.drawImage(im,nx-s/2,ny-s,s,s)}
 else{x.font=s+'px serif';x.textAlign='center';x.fillText(n.emoji,nx,ny)}}
function frame(){t+=0.016;x.clearRect(0,0,720,440);
 NODES.filter(n=>n.role==='background').forEach(n=>drawNode(n,n.x/100*720,n.y/100*440+80));
 const sp=(P?P.speed:220)/60;
 if(keys.ArrowLeft)px-=sp;if(keys.ArrowRight)px+=sp;
 vy+=0.6;py+=vy;if(py>ground){py=ground;vy=0}
 px=Math.max(30,Math.min(690,px));
 NODES.filter(n=>n.role==='npc').forEach(n=>drawNode(n,n.x/100*720,ground+8));
 NODES.filter(n=>n.role==='enemy').forEach(n=>drawNode(n,n.x/100*720+Math.sin(t*1.6)*70,ground+8));
 stars.forEach(st=>{if(st.got)return;drawNode(st.n,st.x,st.y);
  if(Math.abs(px-st.x)<46&&Math.abs(py-st.y)<70){st.got=true;score+=10;
   document.getElementById('s').textContent='Pontos: '+score}});
 if(P)drawNode(P,px,py+8);
 requestAnimationFrame(frame)}
frame();
</script></body></html>`;
}

export function downloadTextFile(name: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
