// swipe-animais-semaforos-som-espacial-v236: vida do mundo que o chat pode
// criar do zero — animais que vagueiam/interagem, semaforos com logica de
// cruzamento (verde->amarelo->vermelho, eixos opostos) e som espacial com
// distancia/pan/abafamento. Puro/testavel, sem API nem tokens.
import { normText } from './chatGalleryTasks';

export const gameLifeVersion = 'swipe-animais-semaforos-som-espacial-v236';

export type AnimalKind = 'dog' | 'cat' | 'horse' | 'rabbit' | 'fox' | 'bird';
export interface AnimalDef {
  id: AnimalKind; name: string; icon: string; color: string; belly: string;
  speed: number; scale: number; flies: boolean; sound: string; dialogue: string;
}
export const ANIMALS: AnimalDef[] = [
  { id: 'dog', name: 'Cão', icon: '🐶', color: '#b45309', belly: '#fde68a', speed: 1.25, scale: 0.82, flies: false, sound: 'Au au!', dialogue: 'Au au! Segue-me, conheço o caminho.' },
  { id: 'cat', name: 'Gato', icon: '🐱', color: '#f97316', belly: '#fff7ed', speed: 1.05, scale: 0.68, flies: false, sound: 'Miau!', dialogue: 'Miau… apanha-me se conseguires.' },
  { id: 'horse', name: 'Cavalo', icon: '🐴', color: '#7c4a21', belly: '#a16207', speed: 1.8, scale: 1.25, flies: false, sound: 'Iiih!', dialogue: 'Relincha e bate o casco no chão.' },
  { id: 'rabbit', name: 'Coelho', icon: '🐰', color: '#e5e7eb', belly: '#ffffff', speed: 1.45, scale: 0.58, flies: false, sound: 'Snif snif!', dialogue: 'Salta de um lado para o outro.' },
  { id: 'fox', name: 'Raposa', icon: '🦊', color: '#ea580c', belly: '#fff7ed', speed: 1.55, scale: 0.78, flies: false, sound: 'Yip!', dialogue: 'Observa-te de longe, esperta.' },
  { id: 'bird', name: 'Pássaro', icon: '🐦', color: '#38bdf8', belly: '#e0f2fe', speed: 1.7, scale: 0.55, flies: true, sound: 'Piu piu!', dialogue: 'Piu piu! Vê o mapa de cima.' },
];
export const animalById = (id: string | undefined): AnimalDef => ANIMALS.find((a) => a.id === id) || ANIMALS[0];
export const sanitizeAnimalKind = (v: unknown): AnimalKind =>
  ANIMALS.some((a) => a.id === v) ? (v as AnimalKind) : 'dog';

const ANIMAL_WORDS: Array<[RegExp, AnimalKind]> = [
  [/\b(cao|caes|cachorro|dog)\b/, 'dog'], [/\b(gato|gata|cat)\b/, 'cat'],
  [/\b(cavalo|cavala|horse)\b/, 'horse'], [/\b(coelho|coelha|rabbit)\b/, 'rabbit'],
  [/\b(raposa|fox)\b/, 'fox'], [/\b(passaro|passaros|ave|aves|bird)\b/, 'bird'],
];
export interface LifeChatCommand {
  kind: 'animal' | 'traffic-lights' | 'spatial-audio';
  animal?: AnimalKind; count?: number; enabled?: boolean;
}
/** Chat: animais/semaforos/som espacial. Perguntas nao executam. */
export function parseLifeChat(raw: string): LifeChatCommand | null {
  const t = normText(raw || '');
  if (!t || /^(como|o que|qual|quais|porque|por que|quando|onde)\b/.test(t) || /\?$/.test(String(raw || '').trim())) return null;
  if (/\b(semaforo|semaforos|traffic light|cruzamento com sinais)\b/.test(t)
    && /(mete|coloca|adiciona|cria|poe|quero|preciso|liga)/.test(t)) return { kind: 'traffic-lights' };
  if (/\b(som espacial|audio espacial|som (com|pela) distancia|ouvir (longe|perto)|volume pela distancia)\b/.test(t)) {
    return { kind: 'spatial-audio', enabled: !/(desliga|desativa|tira|sem som espacial)/.test(t) };
  }
  if (/(mete|coloca|adiciona|cria|poe|quero|preciso|spawn|traz)/.test(t)) {
    for (const [re, id] of ANIMAL_WORDS) {
      if (re.test(t)) {
        const m = t.match(/\b(\d{1,2})\s+(caes|gatos|cavalos|coelhos|raposas|passaros|animais)\b/);
        return { kind: 'animal', animal: id, count: Math.max(1, Math.min(6, m ? Number(m[1]) : 1)) };
      }
    }
    if (/\banimais\b/.test(t)) return { kind: 'animal', animal: 'dog', count: 3 };
  }
  return null;
}

// ---------- Semaforos: logica de cruzamento ----------
// Ciclo completo 16s por eixo: verde 6s -> amarelo 1,5s -> vermelho
// (inclui tudo-vermelho de seguranca) ate ao verde do outro eixo. O eixo
// perpendicular esta desfasado meia volta: nunca os dois verdes ao mesmo
// tempo, como num cruzamento real.
export type TrafficState = 'green' | 'yellow' | 'red';
export const TRAFFIC_CYCLE_SEC = 16;
export function trafficLightState(timeSec: number, axis: 'ns' | 'ew' = 'ns'): TrafficState {
  const half = TRAFFIC_CYCLE_SEC / 2;
  let u = ((Number.isFinite(timeSec) ? timeSec : 0) % TRAFFIC_CYCLE_SEC + TRAFFIC_CYCLE_SEC) % TRAFFIC_CYCLE_SEC;
  if (axis === 'ew') u = (u + half) % TRAFFIC_CYCLE_SEC;
  if (u < 6) return 'green';
  if (u < 7.5) return 'yellow';
  return 'red';
}
export const trafficAxisForRy = (ryDeg: number): 'ns' | 'ew' => {
  const r = ((Math.round(ryDeg / 90) % 2) + 2) % 2;
  return r === 0 ? 'ns' : 'ew';
};
export interface TrafficLightSpot { x: number; z: number; ry: number }
/** Deve parar? Ator perto de um semaforo vermelho/amarelo e a avancar
 *  para ele (produto escalar velocidade->semaforo positivo). */
export function trafficShouldStop(
  actor: { x: number; z: number; vx: number; vz: number },
  lights: TrafficLightSpot[], timeSec: number, radius = 4.2,
): boolean {
  for (const light of lights) {
    const dx = light.x - actor.x, dz = light.z - actor.z;
    const dist = Math.hypot(dx, dz);
    if (dist > radius || dist < 0.9) continue;
    const toward = (actor.vx * dx + actor.vz * dz) / Math.max(0.001, dist);
    if (toward < 0.25) continue;
    const state = trafficLightState(timeSec, trafficAxisForRy(light.ry));
    if (state !== 'green') return true;
  }
  return false;
}

// ---------- Som espacial + variacao (nunca o mesmo som classico) ----------
export interface SpatialAudio { gain: number; pan: number; lowpassHz: number; distance: number }
/** Distancia -> volume (inverso), lado (pan estereo) e abafamento:
 *  tiro longe ouve-se baixo e abafado; perto, alto e nitido. */
export function spatialAudioFor(
  listener: { x: number; z: number }, source: { x: number; z: number }, cameraYawDeg = 0,
): SpatialAudio {
  const dx = source.x - listener.x, dz = source.z - listener.z;
  const distance = Math.hypot(dx, dz);
  const gain = Math.max(0.015, Math.min(1, 2.6 / (2.6 + distance * 0.85)));
  const yaw = (Number.isFinite(cameraYawDeg) ? cameraYawDeg : 0) * Math.PI / 180;
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw); // direita do ecra
  const pan = distance < 0.05 ? 0 : Math.max(-1, Math.min(1, (dx * rightX + dz * rightZ) / distance));
  const lowpassHz = Math.round(Math.max(420, 16000 * Math.exp(-distance * 0.16)));
  return { gain, pan, lowpassHz, distance };
}
/** Variacao deterministica por evento/ambiente/ocorrencia: o mesmo evento
 *  nunca soa exatamente igual (tom 0,86..1,16) e muda com o ambiente. */
export function soundVariation(event: string, environment: string, occurrence: number): number {
  let h = 2166136261;
  const key = `${event}:${environment}:${Math.max(0, Math.round(occurrence))}`;
  for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return 0.86 + (Math.abs(h) % 1000) / 1000 * 0.3;
}

export const GAME_LIFE_KNOWLEDGE =
  'VIDA DO MUNDO v236 (swipe-animais-semaforos-som-espacial-v236): deslizar o dedo roda a camara em TODOS os jogos por omissao (so desliga se a pessoa pedir «sem deslize» para aquele jogo), com inercia ao soltar. Soco/espada/faca com antecipacao->impacto->recuperacao ligados ao instante do ataque (braco alterna, tronco/anca rodam, passo a frente); faca e arma propria rapida. Animais vivos no mapa (cao/gato/cavalo/coelho/raposa/passaro): vagueiam/voam, reagem ao jogador, falam ao interagir (Y) e fazem o seu som — chat «mete um cao», «mete 3 passaros», botoes no Estudio. Semaforos com logica de cruzamento real (verde 6s->amarelo 1,5s->vermelho, eixos opostos nunca verdes ao mesmo tempo); NPC/animais param no vermelho e o jogador a conduzir abranda — chat «mete semaforos». Sons variados por ambiente/ocorrencia (nunca o mesmo som classico repetido nem alto demais) e ESPACIAIS: volume/pan/abafamento pela distancia e lado — tiro longe baixo e abafado, perto alto e nitido; cada ambiente tem o seu clima e a pessoa pode trocar sons no painel Audio/chat.';
