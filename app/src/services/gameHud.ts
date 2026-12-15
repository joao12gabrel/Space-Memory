// soco-fisica-sem-atravessar-vida-hud-opcional-v227: HUD por jogo.
// Regra do Joao: taca/moedas/vida/municoes so aparecem quando a pessoa pede
// OU quando a ideia/genero do jogo os pede (jogo de moedas mostra moedas,
// FPS mostra vida+municoes, exploracao calma nao mostra taca nem dinheiro).
// Vida estilo GTA: pontos 0..max (100 por omissao), barra/coracoes/numero,
// cor e icone personalizaveis (chat, painel ou asset/galeria como icone).
import { stripNegatedTerms } from './chatGalleryTasks'; // v273
export const gameHudVersion = 'hud-limpo-default-so-personagem-mapa-v273 sistemas-genero-painel-sincronizado-v267';

export type HealthStyle = 'bar' | 'hearts' | 'number';
export interface HudConfig {
  scoreEnabled: boolean;   // taca/pontos
  coinsEnabled: boolean;   // dinheiro/moedas no HUD (independente de existirem moedas)
  healthEnabled: boolean;
  healthStyle: HealthStyle;
  healthMax: number;       // 10..1000, 100 estilo GTA
  healthColor: string;
  healthIcon: string;      // emoji ou texto curto; asset da galeria pode substituir
  healthIconUrl: string;   // imagem (galeria/assets) opcional, data/http curta
  ammoEnabled: boolean;    // mostrar municoes (sistema pode estar ligado sem HUD)
}
export const DEFAULT_HUD: HudConfig = {
  scoreEnabled: false, coinsEnabled: false, healthEnabled: false, // v273 default só personagem+mapa; HUD só género/pedido
  healthStyle: 'bar', healthMax: 100, healthColor: '#ef4444',
  healthIcon: '❤️', healthIconUrl: '', ammoEnabled: false, // v267 munições só tiro
};
const clampN = (v: unknown, fb: number, a: number, b: number) =>
  Math.max(a, Math.min(b, typeof v === 'number' && Number.isFinite(v) ? v : fb));
export function sanitizeHud(raw: Partial<HudConfig> | null | undefined): HudConfig {
  const g = { ...DEFAULT_HUD, ...(raw || {}) };
  const url = String(g.healthIconUrl || '');
  return {
    scoreEnabled: g.scoreEnabled === true, // v273
    coinsEnabled: g.coinsEnabled === true, // v267
    healthEnabled: g.healthEnabled === true, // v273
    healthStyle: (['bar', 'hearts', 'number'].includes(String(g.healthStyle)) ? g.healthStyle : 'bar') as HealthStyle,
    healthMax: Math.round(clampN(g.healthMax, 100, 10, 1000)),
    healthColor: /^#[0-9a-f]{6}$/i.test(String(g.healthColor)) ? String(g.healthColor) : '#ef4444',
    healthIcon: String(g.healthIcon || '❤️').slice(0, 4),
    healthIconUrl: /^(https?:\/\/|data:image\/)/.test(url) && url.length < 400000 ? url : '',
    ammoEnabled: g.ammoEnabled === true, // v267
  };
}

/** HUD inferido da ideia/genero: so o que aquele jogo pede. */
export function inferHudForIdea(text: string): HudConfig {
  const t = stripNegatedTerms(String(text || '')); // v273 «sem moedas/tiros» não liga HUD disso
  const coins = /moeda|dinheiro|loja|comprar|ouro|tesouro/.test(t);
  const score = /ponto|taca|placar|recorde|estrela|objetivo|missao|ganhar|vitoria|corrida|futebol|bola|endless|infinito/.test(t);
  const combat = /tiro|fps|arma|guerra|inimigo|luta|boxe|zumbi|terror|sobreviv|policia|gta|aventura|plataforma|saltar/.test(t);
  const ammo = /tiro|fps|arma|guerra|policia|gta|zumbi/.test(t);
  const calm = /explora|passeio|calmo|relax|desenho|puzzle|construir|criativo/.test(t) && !combat && !coins;
  return sanitizeHud({
    scoreEnabled: score && !calm,
    coinsEnabled: coins,
    healthEnabled: combat || !calm,
    healthStyle: /coracao|coracoes/.test(t) ? 'hearts' : 'bar',
    healthMax: 100,
    ammoEnabled: ammo,
  });
}

export const healthPercent = (hp: number, max: number) =>
  Math.max(0, Math.min(100, (Number.isFinite(hp) ? hp : 0) / Math.max(1, max) * 100));
export const damageHealth = (hp: number, dmg: number) => Math.max(0, Math.round((hp - Math.max(0, dmg)) * 10) / 10);
export const healHealth = (hp: number, amount: number, max: number) =>
  Math.min(Math.max(1, max), Math.round((hp + Math.max(0, amount)) * 10) / 10);
/** Coracoes cheios (0..5) a partir dos pontos — estilo classico opcional. */
export const heartsFilled = (hp: number, max: number) => Math.round(healthPercent(hp, max) / 20);
/** Dano por fonte, em pontos de vida (100 = vida cheia estilo GTA). */
export const DAMAGE = { enemyTouch: 18, enemyShot: 14, obstacle: 22, fallHard: 12, lava: 30, drown: 8 } as const;

export const HUD_KNOWLEDGE = [
  `HUD E VIDA (${gameHudVersion}): cada funcionalidade do HUD so aparece quando a pessoa pede ou a ideia/genero do jogo a pede — taca/pontos, moedas/dinheiro, vida, municoes sao interruptores por jogo (painel Jogo 3D -> HUD e vida, ou chat). Jogo novo infere da ideia: moedas so em jogo de moedas/loja, taca so com pontos/objetivo, municoes so em tiro.`,
  'Vida estilo GTA: pontos 0..100 (maximo configuravel 10..1000), barra de vida personalizavel (cor, icone emoji ou imagem da galeria/assets), ou coracoes, ou numero. Dano tira pontos (toque inimigo 18, tiro 14, obstaculo 22); power-up/loja curam pontos; 0 = morrer/espectador/respawn.',
  'Chat: "tira a taca e as moedas do HUD" · "mete barra de vida vermelha de 100" · "vida em coracoes" · "mostra so a vida" · "sem HUD" · "liga as moedas no HUD".',
  'FISICA SEM ATRAVESSAR: jogador, NPC/inimigos, balas, espada e objetos nao atravessam chao, paredes, arvores, predios, rochas nem outros personagens — colisao AABB + raycast de segmento (a bala/espada para na primeira parede/arvore). Soco: mao vai a frente e volta (animacao punch, braco/cotovelo/tronco), com guarda.',
].join('\n');
