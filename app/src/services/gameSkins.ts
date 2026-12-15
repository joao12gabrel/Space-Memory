// skins-acessorios-armas-veiculos-fontes-glb-v229: menu de skins de
// qualidade para o heroi articulado (o jogador), acessorios, armas com
// pega real na mao, veiculos conduziveis e conhecimento p/ skill+dataset.
// GLB continua so NPC/inimigo/prop (v228) — skins vestem o heroi que anda.
import { normText } from './chatGalleryTasks';

export const gameSkinsVersion = 'skins-acessorios-armas-veiculos-fontes-glb-v229';

export type AccessoryKind = 'none' | 'cap' | 'hat' | 'helmet' | 'crown' | 'glasses' | 'backpack' | 'cape' | 'shield' | 'headphones';
export interface SkinDef {
  id: string; name: string; icon: string; desc: string;
  shirt: string; pants: string; skin: string; hair: string; shoes: string;
  accessory: AccessoryKind; accessoryColor: string;
}
export const SKINS: SkinDef[] = [
  { id: 'heroi', name: 'Herói', icon: '🦸', desc: 'Casaco verde-azulado, calças azuis', shirt: '#0f766e', pants: '#1e3a5f', skin: '#e8b58c', hair: '#3b2a20', shoes: '#f8fafc', accessory: 'backpack', accessoryColor: '#f59e0b' },
  { id: 'ninja', name: 'Ninja', icon: '🥷', desc: 'Preto furtivo com faixa vermelha', shirt: '#1f2430', pants: '#151923', skin: '#d9a066', hair: '#0b0d12', shoes: '#111827', accessory: 'cape', accessoryColor: '#b91c1c' },
  { id: 'policia', name: 'Polícia', icon: '👮', desc: 'Uniforme azul e boné', shirt: '#1d4ed8', pants: '#172554', skin: '#c98a5a', hair: '#201612', shoes: '#0f172a', accessory: 'cap', accessoryColor: '#172554' },
  { id: 'futebol', name: 'Futebolista', icon: '⚽', desc: 'Equipamento vermelho e branco', shirt: '#dc2626', pants: '#f8fafc', skin: '#8a5a3b', hair: '#120d0a', shoes: '#16a34a', accessory: 'none', accessoryColor: '#ffffff' },
  { id: 'pirata', name: 'Pirata', icon: '🏴‍☠️', desc: 'Casaco castanho e chapéu', shirt: '#7c4a21', pants: '#3f2d1d', skin: '#e0aa7e', hair: '#2a1a10', shoes: '#292524', accessory: 'hat', accessoryColor: '#292524' },
  { id: 'astronauta', name: 'Astronauta', icon: '👨‍🚀', desc: 'Fato branco com capacete', shirt: '#e5e7eb', pants: '#cbd5e1', skin: '#e8b58c', hair: '#4a3220', shoes: '#94a3b8', accessory: 'helmet', accessoryColor: '#f8fafc' },
  { id: 'cavaleiro', name: 'Cavaleiro', icon: '🛡️', desc: 'Armadura cinzenta e escudo', shirt: '#9ca3af', pants: '#6b7280', skin: '#e8b58c', hair: '#5b3a1e', shoes: '#4b5563', accessory: 'shield', accessoryColor: '#b45309' },
  { id: 'motoqueiro', name: 'Motoqueiro', icon: '🏍️', desc: 'Couro preto e capacete', shirt: '#27272a', pants: '#18181b', skin: '#d9a066', hair: '#0f0f10', shoes: '#09090b', accessory: 'helmet', accessoryColor: '#dc2626' },
  { id: 'praia', name: 'Praia', icon: '🏖️', desc: 'Camisa clara, óculos de sol', shirt: '#38bdf8', pants: '#f59e0b', skin: '#c98a5a', hair: '#1f140d', shoes: '#f8fafc', accessory: 'glasses', accessoryColor: '#111827' },
  { id: 'robo', name: 'Robô', icon: '🤖', desc: 'Metal azul com auscultadores', shirt: '#64748b', pants: '#475569', skin: '#cbd5e1', hair: '#334155', shoes: '#334155', accessory: 'headphones', accessoryColor: '#0ea5e9' },
  { id: 'rei', name: 'Rei', icon: '👑', desc: 'Manto roxo e coroa dourada', shirt: '#7c3aed', pants: '#4c1d95', skin: '#e8b58c', hair: '#3b2a20', shoes: '#78350f', accessory: 'crown', accessoryColor: '#f59e0b' },
  { id: 'explorador', name: 'Explorador', icon: '🧭', desc: 'Verde selva, chapéu e mochila', shirt: '#4d7c0f', pants: '#78716c', skin: '#d9a066', hair: '#2f2118', shoes: '#57534e', accessory: 'hat', accessoryColor: '#a16207' },
];
export const skinById = (id: string | undefined): SkinDef => SKINS.find((s) => s.id === id) || SKINS[0];

export const ACCESSORIES: Array<{ id: AccessoryKind; name: string; icon: string }> = [
  { id: 'none', name: 'Sem acessório', icon: '✕' }, { id: 'cap', name: 'Boné', icon: '🧢' },
  { id: 'hat', name: 'Chapéu', icon: '🎩' }, { id: 'helmet', name: 'Capacete', icon: '⛑️' },
  { id: 'crown', name: 'Coroa', icon: '👑' }, { id: 'glasses', name: 'Óculos de sol', icon: '🕶️' },
  { id: 'backpack', name: 'Mochila', icon: '🎒' }, { id: 'cape', name: 'Capa', icon: '🦸' },
  { id: 'shield', name: 'Escudo', icon: '🛡️' }, { id: 'headphones', name: 'Auscultadores', icon: '🎧' },
];
export const sanitizeAccessory = (v: unknown): AccessoryKind =>
  ACCESSORIES.some((a) => a.id === v) ? (v as AccessoryKind) : 'none';
export const sanitizeSkinId = (v: unknown): string =>
  SKINS.some((s) => s.id === v) ? String(v) : 'heroi';

// Pega real: onde/como a mao segura cada arma (offset+rotacao na mao,
// duas maos nas armas longas). A arma nunca atravessa o corpo: nasce na
// mao direita, apontada para a frente do personagem.
export interface WeaponGrip { weaponId: string; twoHanded: boolean; grip: string; length: number }
export const WEAPON_GRIPS: Record<string, WeaponGrip> = {
  punho: { weaponId: 'punho', twoHanded: false, grip: 'punho fechado, guarda a frente da cara', length: 0 },
  espada: { weaponId: 'espada', twoHanded: false, grip: 'mao direita no cabo, lamina para a frente/cima', length: 0.85 },
  pistola: { weaponId: 'pistola', twoHanded: false, grip: 'mao direita no punho, cano para a frente', length: 0.34 },
  espingarda: { weaponId: 'espingarda', twoHanded: true, grip: 'duas maos: direita no gatilho, esquerda no cano', length: 0.95 },
  arco: { weaponId: 'arco', twoHanded: true, grip: 'esquerda segura o arco, direita puxa a corda', length: 0.8 },
  varinha: { weaponId: 'varinha', twoHanded: false, grip: 'mao direita na base, ponta para a frente', length: 0.45 },
};
export const gripForWeapon = (id: string): WeaponGrip => WEAPON_GRIPS[id] || WEAPON_GRIPS.punho;

export type VehicleKind = 'car' | 'police' | 'helicopter' | 'boat' | 'motorbike' | 'bicycle' | 'truck';
export interface VehicleDef {
  id: VehicleKind; name: string; icon: string; color: string;
  speed: number; seats: number; flies: boolean; floats: boolean; desc: string;
}
export const VEHICLES: VehicleDef[] = [
  { id: 'car', name: 'Carro', icon: '🚗', color: '#dc2626', speed: 3.2, seats: 4, flies: false, floats: false, desc: 'Carro desportivo conduzível' },
  { id: 'police', name: 'Carro de polícia', icon: '🚓', color: '#f8fafc', speed: 3.6, seats: 4, flies: false, floats: false, desc: 'Patrulha com luzes azuis/vermelhas' },
  { id: 'helicopter', name: 'Helicóptero', icon: '🚁', color: '#0ea5e9', speed: 3.8, seats: 4, flies: true, floats: false, desc: 'Voa com rotor a girar' },
  { id: 'boat', name: 'Barco', icon: '⛵', color: '#f59e0b', speed: 2.6, seats: 4, flies: false, floats: true, desc: 'Navega na água com vela' },
  { id: 'motorbike', name: 'Mota', icon: '🏍️', color: '#27272a', speed: 3.9, seats: 2, flies: false, floats: false, desc: 'Mota rápida de duas rodas' },
  { id: 'bicycle', name: 'Bicicleta', icon: '🚲', color: '#16a34a', speed: 1.7, seats: 1, flies: false, floats: false, desc: 'Bicicleta leve' },
  { id: 'truck', name: 'Camião', icon: '🚚', color: '#2563eb', speed: 2.4, seats: 3, flies: false, floats: false, desc: 'Camião de carga grande' },
];
export const vehicleById = (id: string | undefined): VehicleDef => VEHICLES.find((v) => v.id === id) || VEHICLES[0];
export const sanitizeVehicleKind = (v: unknown): VehicleKind =>
  VEHICLES.some((x) => x.id === v) ? (v as VehicleKind) : 'car';

export type SkinVehicleCommand =
  | { kind: 'skin'; skinId: string }
  | { kind: 'accessory'; accessory: AccessoryKind }
  | { kind: 'vehicle'; vehicle: VehicleKind }
  | { kind: 'health-bar'; style?: 'bar' | 'hearts' | 'number'; color?: string };

const SKIN_WORDS: Array<[RegExp, string]> = [
  [/ninja/, 'ninja'], [/policia|policial/, 'policia'], [/futebol|jogador de bola/, 'futebol'],
  [/pirata/, 'pirata'], [/astronauta|espacial/, 'astronauta'], [/cavaleiro|medieval/, 'cavaleiro'],
  [/motoqueiro|motard/, 'motoqueiro'], [/praia|verao/, 'praia'], [/robo/, 'robo'],
  [/\brei\b|rainha|realeza/, 'rei'], [/explorador|selva/, 'explorador'], [/super-heroi|skin (do )?heroi|roupa (do )?heroi/, 'heroi'],
];
const ACCESSORY_WORDS: Array<[RegExp, AccessoryKind]> = [
  [/bone/, 'cap'], [/chapeu/, 'hat'], [/capacete/, 'helmet'], [/coroa/, 'crown'],
  [/oculos/, 'glasses'], [/mochila/, 'backpack'], [/\bcapa\b/, 'cape'], [/escudo/, 'shield'],
  [/auscultador|headphones|fones/, 'headphones'],
];
const VEHICLE_WORDS: Array<[RegExp, VehicleKind]> = [
  [/helicoptero/, 'helicopter'], [/carro de policia|patrulha/, 'police'], [/camiao|truck/, 'truck'],
  [/barco|navio|lancha/, 'boat'], [/\bmota\b|motocicleta/, 'motorbike'], [/bicicleta|bike/, 'bicycle'],
  [/\bcarro\b|automovel|veiculo/, 'car'],
];

/** Chat: skins/acessorios/veiculos/barra de vida. Perguntas nao executam. */
export function parseSkinVehicleChat(raw: string): SkinVehicleCommand | null {
  const t = normText(raw || '');
  if (!t || /^(como|o que|qual|quais|porque|por que|quando|onde)\b/.test(t) || /\?$/.test(String(raw || '').trim())) return null;
  if (/barra de vida|vida estilo gta|vida em barra|barrinha de vida/.test(t)) {
    const color = /vermelh/.test(t) ? '#ef4444' : /verde/.test(t) ? '#22c55e' : /azul/.test(t) ? '#38bdf8' : /roxo|violeta/.test(t) ? '#a855f7' : undefined;
    return { kind: 'health-bar', style: /coracao/.test(t) ? 'hearts' : /numero|escrito|percentagem/.test(t) ? 'number' : 'bar', color };
  }
  const wantsVehicle = /(mete|coloca|adiciona|cria|poe|quero|preciso|spawn)/.test(t);
  if (wantsVehicle) {
    for (const [re, id] of VEHICLE_WORDS) if (re.test(t)) return { kind: 'vehicle', vehicle: id };
  }
  if (/(skin|roupa|fato|vestir|veste|personagem|heroi|jogador)/.test(t) || /muda.*para|troca.*para/.test(t)) {
    for (const [re, id] of SKIN_WORDS) if (re.test(t)) return { kind: 'skin', skinId: id };
  }
  if (/(mete|coloca|poe|usa|quero|adiciona)/.test(t)) {
    if (/sem acessorio|tira o acessorio|remove o acessorio/.test(t)) return { kind: 'accessory', accessory: 'none' };
    for (const [re, id] of ACCESSORY_WORDS) if (re.test(t)) return { kind: 'accessory', accessory: id };
  }
  return null;
}

export const SKINS_KNOWLEDGE = [
  `SKINS/ACESSORIOS/ARMAS/VEICULOS (${gameSkinsVersion}): menu de skins no Estúdio Jogo 3D (workspace Skins) veste o herói articulado que anda — ${SKINS.map((s) => `${s.icon} ${s.name}`).join(', ')}. Cada skin muda camisola/calças/pele/cabelo/sapatos + acessório (boné, chapéu, capacete, coroa, óculos, mochila, capa, escudo, auscultadores). Chat: "veste o herói de ninja", "skin de polícia", "mete um chapéu", "tira o acessório".`,
  'Armas com pega real na mão direita (espada/pistola/varinha uma mão; espingarda/arco duas mãos), apontadas para a frente, nunca a atravessar o corpo; troca de arma anima a pega. GLB continua só NPC/inimigo/prop — skins/veículos nossos são o que o jogador usa e conduz.',
  `Veículos conduzíveis no cenário: ${VEHICLES.map((v) => `${v.icon} ${v.name}`).join(', ')} — chat "mete um carro/helicóptero/barco/mota", ou workspace Skins → Veículos. No jogo: aproxima-te e toca Y/Interagir para entrar, D-pad conduz (helicóptero voa, barco flutua), Y sai. Rodas/rotor giram, física sem atravessar paredes/árvores.`,
  'Barra de vida estilo GTA: barrinha segmentada 0..100% que baixa com o dano (fantasma branco do dano recente), número/percentagem ao lado, cor personalizável; ou corações/número. Chat: "barra de vida estilo GTA", "barra de vida verde".',
  'Fontes GLB licenciadas extra (pesquisa dentro da app): Khronos glTF Sample Assets (modelos de referência, licença por modelo), three.js examples models (MIT/créditos por modelo), Kenney/Quaternius CC0, OpenGameArt (licença por item), Poly Pizza CC — além de Poly Haven/ambientCG/Gobkit/Sketchfab/Openverse. Confirmar licença de cada item antes de uso comercial; GLB importado entra como NPC/inimigo/prop/veículo de cenário.',
].join('\n');

/** Lição/dataset: o que a ferramenta aprende sobre skins/veículos/fontes. */
export function skinVehicleDatasetLesson(): { title: string; text: string; tags: string[] } {
  return {
    title: 'Skins, acessórios, armas com pega, veículos e fontes GLB (v229)',
    text: SKINS_KNOWLEDGE,
    tags: ['jogo-3d', 'skins', 'acessorios', 'armas', 'veiculos', 'fontes-glb', 'dataset'],
  };
}
