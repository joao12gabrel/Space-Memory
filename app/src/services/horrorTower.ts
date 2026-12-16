// v316 géneros terror + tower defense (pedido do Joao 2026-12-16).
// Lógica pura e testável; o preview/blueprint executam-na. Terror sem
// gore nem efeitos constantes: tensão por escuridão, lanterna com
// bateria, monstro que patrulha/persegue e objetivo recolher+escapar.
// Tower: caminho, torres com custo, ondas crescentes e vidas da base.
export const horrorTowerVersion = 'terror-tower-defense-v316';

// ---------- terror ----------
export interface HorrorState {
  chaves: number; chavesTotal: number; bateria: number; // 0..100
  sanidade: number; // 0..100, desce perto do monstro/no escuro
  monstroPerto: boolean; escapou: boolean; apanhado: boolean;
}
export const horrorStart = (): HorrorState => ({
  chaves: 0, chavesTotal: 3, bateria: 100, sanidade: 100,
  monstroPerto: false, escapou: false, apanhado: false,
});
/** Um tick de terror: bateria gasta com lanterna ligada, sanidade
 * desce com monstro perto e recupera longe; apanhado/escapar decidem. */
export function horrorTick(s: HorrorState, dt: number, lanternaLigada: boolean, distMonstro: number): HorrorState {
  if (s.escapou || s.apanhado) return s;
  const bateria = Math.max(0, s.bateria - (lanternaLigada ? dt * 1.6 : 0));
  const perto = distMonstro < 7;
  const sanidade = Math.max(0, Math.min(100, s.sanidade + (perto ? -dt * 6 : dt * 2.5)));
  return { ...s, bateria, sanidade, monstroPerto: perto, apanhado: distMonstro < 1.1 };
}
export function horrorCollectKey(s: HorrorState): HorrorState {
  return { ...s, chaves: Math.min(s.chavesTotal, s.chaves + 1) };
}
export function horrorTryEscape(s: HorrorState): HorrorState {
  return s.chaves >= s.chavesTotal ? { ...s, escapou: true } : s;
}

// ---------- tower defense ----------
export type TowerKind = 'rapida' | 'forte' | 'gelo';
export interface TowerDef { kind: TowerKind; name: string; icon: string; cost: number; damage: number; range: number; rate: number; slow: number; color: string }
export const TOWERS: TowerDef[] = [
  { kind: 'rapida', name: 'Torre rápida', icon: '🏹', cost: 50, damage: 1, range: 7, rate: 2.2, slow: 0, color: '#38bdf8' },
  { kind: 'forte', name: 'Torre forte', icon: '💣', cost: 100, damage: 4, range: 6, rate: 0.7, slow: 0, color: '#f97316' },
  { kind: 'gelo', name: 'Torre de gelo', icon: '❄️', cost: 75, damage: 1, range: 6.5, rate: 1.2, slow: 0.55, color: '#a5f3fc' },
];
export const towerDef = (kind: TowerKind): TowerDef => TOWERS.find((t) => t.kind === kind) || TOWERS[0];
export interface TowerState {
  moedas: number; vidasBase: number; onda: number; ondasTotal: number;
  monstrosRestantes: number; torres: Array<{ kind: TowerKind; nivel: number }>;
  venceu: boolean; perdeu: boolean;
}
export const towerStart = (): TowerState => ({
  moedas: 150, vidasBase: 10, onda: 1, ondasTotal: 5,
  monstrosRestantes: towerWaveSize(1), torres: [], venceu: false, perdeu: false,
});
/** Onda crescente: mais monstros e mais resistentes a cada onda. */
export const towerWaveSize = (onda: number): number => 4 + onda * 2;
export const towerMonsterHealth = (onda: number): number => 3 + onda * 2;
export function towerPlace(s: TowerState, kind: TowerKind): TowerState {
  const def = towerDef(kind);
  if (s.moedas < def.cost || s.venceu || s.perdeu) return s;
  return { ...s, moedas: s.moedas - def.cost, torres: [...s.torres, { kind, nivel: 1 }] };
}
export function towerUpgrade(s: TowerState, index: number): TowerState {
  const t = s.torres[index]; if (!t || t.nivel >= 3) return s;
  const cost = Math.round(towerDef(t.kind).cost * 0.8 * t.nivel);
  if (s.moedas < cost) return s;
  const torres = s.torres.map((x, i) => i === index ? { ...x, nivel: x.nivel + 1 } : x);
  return { ...s, moedas: s.moedas - cost, torres };
}
export function towerSell(s: TowerState, index: number): TowerState {
  const t = s.torres[index]; if (!t) return s;
  const refund = Math.round(towerDef(t.kind).cost * 0.6 * t.nivel);
  return { ...s, moedas: s.moedas + refund, torres: s.torres.filter((_, i) => i !== index) };
}
/** Monstro abatido: moedas; onda limpa avança; última onda limpa vence. */
export function towerMonsterDown(s: TowerState): TowerState {
  if (s.venceu || s.perdeu) return s;
  const restantes = Math.max(0, s.monstrosRestantes - 1);
  const moedas = s.moedas + 12 + s.onda * 2;
  if (restantes > 0) return { ...s, moedas, monstrosRestantes: restantes };
  if (s.onda >= s.ondasTotal) return { ...s, moedas, monstrosRestantes: 0, venceu: true };
  const onda = s.onda + 1;
  return { ...s, moedas: moedas + 25, onda, monstrosRestantes: towerWaveSize(onda) };
}
/** Monstro chegou à base: tira vida; base a zero perde. */
export function towerBaseHit(s: TowerState): TowerState {
  if (s.venceu || s.perdeu) return s;
  const vidasBase = Math.max(0, s.vidasBase - 1);
  const restantes = Math.max(0, s.monstrosRestantes - 1);
  const base = { ...s, vidasBase, monstrosRestantes: restantes, perdeu: vidasBase <= 0 };
  return restantes === 0 && !base.perdeu ? towerMonsterDown({ ...base, monstrosRestantes: 1 }) : base;
}

export function validateHorrorTower(): boolean {
  let h = horrorStart();
  h = horrorTick(h, 10, true, 20);
  const bateriaGasta = h.bateria < 100 && !h.monstroPerto;
  h = horrorTick(h, 5, true, 4);
  const tensao = h.monstroPerto && h.sanidade < 100;
  const semChaves = !horrorTryEscape(h).escapou;
  h = horrorCollectKey(horrorCollectKey(horrorCollectKey(h)));
  const escapou = horrorTryEscape(h).escapou && h.chaves === 3;
  const apanhado = horrorTick(horrorStart(), 1, false, 0.5).apanhado;

  let t = towerStart();
  const semDinheiro = towerPlace({ ...t, moedas: 10 }, 'forte').torres.length === 0;
  t = towerPlace(t, 'rapida'); t = towerPlace(t, 'gelo');
  const colocou = t.torres.length === 2 && t.moedas === 25;
  const vendeu = towerSell(t, 0).moedas > t.moedas && towerSell(t, 0).torres.length === 1;
  const melhorou = towerUpgrade({ ...t, moedas: 500 }, 0).torres[0].nivel === 2;
  let w = towerStart();
  for (let i = 0; i < towerWaveSize(1); i++) w = towerMonsterDown(w);
  const avancou = w.onda === 2 && w.monstrosRestantes === towerWaveSize(2) && w.moedas > 150;
  let fim = { ...towerStart(), onda: 5, monstrosRestantes: 1 };
  fim = towerMonsterDown(fim);
  let base = { ...towerStart(), vidasBase: 1 };
  base = towerBaseHit(base);
  return bateriaGasta && tensao && semChaves && escapou && apanhado
    && semDinheiro && colocou && vendeu && melhorou && avancou
    && fim.venceu && base.perdeu && towerMonsterHealth(5) > towerMonsterHealth(1)
    && TOWERS.length === 3 && towerDef('gelo').slow > 0;
}

// ---------- v317 variantes de terror + esconde-esconde + loja ----------
// Pedido do Joao 2026-12-16: vigiar câmaras e apontar a luz ao monstro,
// casa abandonada com monstro escondido/disfarçado na parede, jogo
// esconde-esconde transformando-se num objeto da cena, e menu/loja de
// skins/skate com moedas ganhas a jogar (sem dinheiro real).
export const horrorVariantsVersion = 'terror-camaras-casa-esconde-esconde-loja-skins-v317';
export type HorrorVariant = 'horror-classic' | 'horror-cameras' | 'horror-house';
const norm317 = (s: string) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function horrorVariantFor(text: string): HorrorVariant {
  const t = norm317(text);
  if (/camara|camera|vigiar|vigilancia|posto de|monitor/.test(t)) return 'horror-cameras';
  if (/casa abandonada|abandonada|disfarcad|escondido na parede|na parede|fugir de casa|sair de casa/.test(t)) return 'horror-house';
  return 'horror-classic';
}
export const isHideAsk = (text: string): boolean =>
  /esconde[- ]?esconde|prop hunt|transformar(-se)? (num|em|no) objeto|virar (um )?objeto|disfarcad[oa] de objeto/.test(norm317(text));

// (a) Posto de câmaras: o monstro anda entre salas em direção ao posto;
// veres a sala certa e apontares luz/flash faz recuar; 3 flashes e ele
// foge de vez (vitória). Chegar ao posto sem flash = apanhado de surpresa.
export const CAMERA_ROOMS = ['Cozinha', 'Corredor', 'Biblioteca', 'Quarto', 'Entrada'] as const;
export interface CameraHorrorState {
  camara: number; salaMonstro: number; // índice em CAMERA_ROOMS; -1 = fugiu
  bateria: number; flashes: number; flashesParaVencer: number;
  venceu: boolean; apanhado: boolean;
}
export const cameraHorrorStart = (): CameraHorrorState => ({
  camara: 0, salaMonstro: 3, bateria: 100, flashes: 0, flashesParaVencer: 3, venceu: false, apanhado: false,
});
export const cameraSwitch = (s: CameraHorrorState, camara: number): CameraHorrorState =>
  ({ ...s, camara: ((camara % CAMERA_ROOMS.length) + CAMERA_ROOMS.length) % CAMERA_ROOMS.length });
/** Flash de luz: só acerta se a câmara aberta for a sala do monstro. */
export function cameraFlash(s: CameraHorrorState): { state: CameraHorrorState; acertou: boolean } {
  if (s.venceu || s.apanhado || s.bateria < 15) return { state: s, acertou: false };
  const bateria = s.bateria - 15;
  if (s.camara !== s.salaMonstro) return { state: { ...s, bateria }, acertou: false };
  const flashes = s.flashes + 1;
  const venceu = flashes >= s.flashesParaVencer;
  return { state: { ...s, bateria, flashes, venceu, salaMonstro: venceu ? -1 : Math.min(CAMERA_ROOMS.length - 1, s.salaMonstro + 2) }, acertou: true };
}
/** O monstro avança uma sala em direção ao posto (índice 0 = posto). */
export function cameraMonsterAdvance(s: CameraHorrorState): CameraHorrorState {
  if (s.venceu || s.apanhado) return s;
  const salaMonstro = s.salaMonstro - 1;
  return { ...s, salaMonstro, apanhado: salaMonstro < 0 };
}

// (b) Casa abandonada: monstro escondido/disfarçado na parede salta se
// passares perto sem luz apontada; luz apontada atordoa e deixa fugir.
export interface HouseHorrorState {
  bateria: number; atordoado: number; // segundos restantes de atordoamento
  escapou: boolean; apanhado: boolean; sustos: number;
}
export const houseHorrorStart = (): HouseHorrorState => ({ bateria: 100, atordoado: 0, escapou: false, apanhado: false, sustos: 0 });
export function housePassWall(s: HouseHorrorState, luzApontada: boolean): HouseHorrorState {
  if (s.escapou || s.apanhado) return s;
  if (luzApontada && s.bateria >= 10) return { ...s, bateria: s.bateria - 10, atordoado: 4, sustos: s.sustos + 1 };
  return { ...s, apanhado: s.atordoado <= 0, sustos: s.sustos + 1 };
}
export const houseEscape = (s: HouseHorrorState): HouseHorrorState =>
  s.apanhado ? s : { ...s, escapou: true };

// ---------- esconde-esconde prop ----------
export const PROP_FORMS = [
  { id: 'cadeira', name: 'Cadeira', icon: '🪑', color: '#92400e' },
  { id: 'vaso', name: 'Vaso', icon: '🏺', color: '#b45309' },
  { id: 'caixa', name: 'Caixa', icon: '📦', color: '#a16207' },
  { id: 'candeeiro', name: 'Candeeiro', icon: '🛋️', color: '#f59e0b' },
  { id: 'planta', name: 'Planta', icon: '🪴', color: '#16a34a' },
  { id: 'barril', name: 'Barril', icon: '🛢️', color: '#475569' },
] as const;
export interface HideState {
  forma: string; tempoRestante: number; detetado: boolean;
  trocas: number; recargaTroca: number; venceu: boolean; apanhado: boolean;
}
export const hideStart = (tempo = 90): HideState => ({
  forma: 'cadeira', tempoRestante: tempo, detetado: false, trocas: 0, recargaTroca: 0, venceu: false, apanhado: false,
});
/** Tocar num objeto transforma-te nele; trocar tem recarga (custo em tempo). */
export function hideTransform(s: HideState, forma: string): HideState {
  if (s.venceu || s.apanhado || s.recargaTroca > 0 || !PROP_FORMS.some((f) => f.id === forma)) return s;
  return { ...s, forma, trocas: s.trocas + 1, recargaTroca: 5, detetado: false };
}
/** Caçador com visão limitada: deteta se estiveres no cone e perto. */
export function hideTick(s: HideState, dt: number, cacadorVe: boolean, distCacador: number): HideState {
  if (s.venceu || s.apanhado) return s;
  const tempoRestante = Math.max(0, s.tempoRestante - dt);
  const detetado = cacadorVe && distCacador < 6;
  return { ...s, tempoRestante, detetado, recargaTroca: Math.max(0, s.recargaTroca - dt),
    apanhado: cacadorVe && distCacador < 1.6, venceu: tempoRestante <= 0 };
}

// ---------- loja de skins/skate (moedas do jogo, sem dinheiro real) ----------
export interface ShopItem { id: string; name: string; icon: string; price: number; genre: string; kind: 'skin' | 'board' | 'weapon-cosmetic'; skinId?: string; desc: string }
export const SHOP_ITEMS: ShopItem[] = [
  { id: 'skin-ninja', name: 'Skin Ninja', icon: '🥷', price: 150, genre: 'todos', kind: 'skin', skinId: 'ninja', desc: 'Preto furtivo com faixa vermelha' },
  { id: 'skin-astronauta', name: 'Skin Astronauta', icon: '👨‍🚀', price: 300, genre: 'todos', kind: 'skin', skinId: 'astronauta', desc: 'Fato branco com capacete' },
  { id: 'skin-rei', name: 'Skin Rei', icon: '👑', price: 500, genre: 'todos', kind: 'skin', skinId: 'rei', desc: 'Manto roxo e coroa dourada' },
  { id: 'skate-neon', name: 'Skate Neon', icon: '🛹', price: 200, genre: 'endless', kind: 'board', desc: 'Prancha neon para o Subway — só visual' },
  { id: 'skate-ouro', name: 'Skate Dourado', icon: '✨', price: 450, genre: 'endless', kind: 'board', desc: 'Prancha dourada — só visual, sem vantagem' },
  { id: 'arma-neon', name: 'Arma Neon', icon: '🔫', price: 250, genre: 'fps', kind: 'weapon-cosmetic', desc: 'Brilho neon na arma — cosmético, dano igual' },
  { id: 'arma-ouro', name: 'Arma Dourada', icon: '🏆', price: 600, genre: 'fps', kind: 'weapon-cosmetic', desc: 'Arma dourada — cosmético, dano igual' },
];
export interface ShopWallet { coins: number; owned: string[]; equippedByGenre: Record<string, string> }
export const shopStart = (): ShopWallet => ({ coins: 0, owned: [], equippedByGenre: {} });
const SHOP_KEY = 'sm_loja_skins_v317';
export function loadShopWallet(): ShopWallet {
  try { const w = JSON.parse(localStorage.getItem(SHOP_KEY) || 'null');
    if (w && Number.isFinite(w.coins) && Array.isArray(w.owned)) return { coins: Math.max(0, w.coins), owned: w.owned.filter((x: unknown) => typeof x === 'string'), equippedByGenre: (w.equippedByGenre && typeof w.equippedByGenre === 'object') ? w.equippedByGenre : {} };
  } catch { /* carteira nova */ }
  return shopStart();
}
export function saveShopWallet(w: ShopWallet): void { try { localStorage.setItem(SHOP_KEY, JSON.stringify(w)); } catch { /* pequeno */ } }
/** Moedas ganhas a jogar entram na carteira (nunca dinheiro real). */
export function shopEarn(w: ShopWallet, coins: number): ShopWallet {
  return { ...w, coins: w.coins + Math.max(0, Math.floor(coins)) };
}
export function shopBuy(w: ShopWallet, itemId: string): { wallet: ShopWallet; ok: boolean; note: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { wallet: w, ok: false, note: 'Item não existe na loja.' };
  if (w.owned.includes(itemId)) return { wallet: shopEquip(w, itemId), ok: true, note: `${item.icon} ${item.name} já é teu — equipado.` };
  if (w.coins < item.price) return { wallet: w, ok: false, note: `Precisas de ${item.price} moedas (tens ${w.coins}). Ganha moedas a jogar.` };
  const bought = { ...w, coins: w.coins - item.price, owned: [...w.owned, itemId] };
  return { wallet: shopEquip(bought, itemId), ok: true, note: `✅ ${item.icon} ${item.name} comprado e equipado! Restam ${bought.coins} moedas.` };
}
export function shopEquip(w: ShopWallet, itemId: string): ShopWallet {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item || !w.owned.includes(itemId)) return w;
  return { ...w, equippedByGenre: { ...w.equippedByGenre, [item.genre]: itemId } };
}

export function validateHorrorVariantsShop(): boolean {
  // câmaras: flash na sala errada gasta bateria sem acertar; na certa recua
  let c = cameraHorrorStart();
  const falhou = cameraFlash(c);
  c = cameraSwitch(c, c.salaMonstro);
  const acertou = cameraFlash(c);
  let fim = acertou.state;
  for (let i = 0; i < 2; i++) { fim = cameraSwitch(fim, fim.salaMonstro); fim = cameraFlash(fim).state; }
  let surpresa = cameraHorrorStart();
  for (let i = 0; i < 6; i++) surpresa = cameraMonsterAdvance(surpresa);
  // casa: sem luz apanhado, com luz atordoa e escapa
  const semLuz = housePassWall(houseHorrorStart(), false);
  const comLuz = houseEscape(housePassWall(houseHorrorStart(), true));
  // esconde-esconde: transformar, recarga, detetado, sobreviver
  let h = hideTransform(hideStart(10), 'vaso');
  const recarga = hideTransform(h, 'caixa').forma === 'vaso';
  h = hideTick(h, 6, true, 4);
  const detetado = h.detetado && !h.apanhado;
  const sobreviveu = hideTick(h, 5, false, 20).venceu;
  const apanhado = hideTick(hideStart(), 1, true, 1).apanhado;
  // loja: ganhar, comprar, equipar por género, sem dinheiro real
  let w = shopEarn(shopStart(), 500);
  const compra = shopBuy(w, 'skate-neon'); w = compra.wallet;
  const semMoedas = shopBuy(shopStart(), 'arma-ouro');
  return horrorVariantFor('jogo de terror a vigiar as camaras da casa') === 'horror-cameras'
    && horrorVariantFor('terror na casa abandonada com monstro escondido na parede') === 'horror-house'
    && horrorVariantFor('jogo de terror com lanterna') === 'horror-classic'
    && isHideAsk('jogo de esconde-esconde a transformar-me num objeto') && !isHideAsk('jogo de futebol')
    && !falhou.acertou && falhou.state.bateria === 85 && acertou.acertou && acertou.state.salaMonstro > c.salaMonstro
    && fim.venceu && surpresa.apanhado
    && semLuz.apanhado && comLuz.escapou && comLuz.atordoado > 0
    && h.forma === 'vaso' && recarga && detetado && sobreviveu && apanhado
    && compra.ok && w.coins === 300 && w.equippedByGenre.endless === 'skate-neon'
    && !semMoedas.ok && SHOP_ITEMS.every((i) => i.price > 0);
}
