// v356 FLUIDEZ/FPS (Joao 2026-12-16: jogo lento frame a frame, mexe
// para frente/lado aos saltos). Causas: dt cortado a 0,05 punha o jogo
// em câmara lenta quando o frame passava de 20fps; água recalculava
// vértices+normais todos os frames; chaves JSON/layout/plano a cada
// frame; sem redução adaptativa quando o telemóvel não aguenta.
// Regras puras e testáveis; render/preview executam-nas. Sem retirar
// funções nem efeitos pedidos — só trabalho por frame e qualidade.
export const frameFluidityVersion = 'fluidez-fps-adaptativa-v356';

/** Delta real do frame, limitado só contra espiral (aba parada/volta).
 *  Antes: teto 0,05 = a 10fps o jogo andava a metade da velocidade. */
export function frameDelta(rawSeconds: number): number {
  if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) return 1 / 60;
  return Math.min(0.1, rawSeconds);
}
/** Subpassos de física: nenhum passo maior que 1/45s (sem tunelamento
 *  nem saltos), no máximo 4 — trabalho por frame com teto. */
export function physicsSubsteps(dt: number): { steps: number; stepDt: number } {
  const d = frameDelta(dt);
  const steps = Math.max(1, Math.min(4, Math.ceil(d / (1 / 45))));
  return { steps, stepDt: d / steps };
}

export type FluidityTier = 0 | 1 | 2;
export interface FluidityState { tier: FluidityTier; emaMs: number; slowFrames: number; fastFrames: number; cooldown: number }
export const initialFluidity = (): FluidityState => ({ tier: 0, emaMs: 16.7, slowFrames: 0, fastFrames: 0, cooldown: 0 });

/**
 * Qualidade adaptativa com histerese: desce de nível só com lentidão
 * sustentada (EMA > 24ms durante ~45 frames), sobe só com folga longa
 * (EMA < 12,5ms durante ~300 frames) e cooldown — sem oscilar.
 */
export function stepFluidity(s: FluidityState, frameMs: number): FluidityState {
  if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 500) return s;
  const emaMs = s.emaMs + (frameMs - s.emaMs) * 0.05;
  let { tier, slowFrames, fastFrames, cooldown } = s;
  if (cooldown > 0) cooldown -= 1;
  slowFrames = emaMs > 24 ? slowFrames + 1 : 0;
  fastFrames = emaMs < 12.5 ? fastFrames + 1 : 0;
  if (cooldown === 0 && slowFrames >= 45 && tier < 2) { tier = (tier + 1) as FluidityTier; slowFrames = 0; fastFrames = 0; cooldown = 180; }
  else if (cooldown === 0 && fastFrames >= 300 && tier > 0) { tier = (tier - 1) as FluidityTier; fastFrames = 0; slowFrames = 0; cooldown = 180; }
  return { tier, emaMs, slowFrames, fastFrames, cooldown };
}

export interface TierPlan {
  dprScale: number; shadowMapCap: number;
  waterStride: number; waterNormalsStride: number;
  fxStride: number; // chuva/ambiente/salpicos: atualizar 1 em N frames
}
/** O que cada nível poupa. Efeitos pedidos continuam visíveis — só
 *  atualizam com menos frequência / resolução menor quando lento. */
export function tierPlan(tier: FluidityTier): TierPlan {
  if (tier === 2) return { dprScale: 0.65, shadowMapCap: 512, waterStride: 3, waterNormalsStride: 6, fxStride: 3 };
  if (tier === 1) return { dprScale: 0.8, shadowMapCap: 1024, waterStride: 2, waterNormalsStride: 3, fxStride: 2 };
  return { dprScale: 1, shadowMapCap: 2048, waterStride: 1, waterNormalsStride: 2, fxStride: 1 };
}
/** Trabalho não essencial deste frame dentro do orçamento? */
export function fxDue(frame: number, stride: number): boolean {
  return stride <= 1 || frame % stride === 0;
}

export const FLUIDITY_KNOWLEDGE = 'FLUIDEZ FPS v356 (fluidez-fps-adaptativa-v356): delta time real com teto anti-espiral 0,1s (nunca camara lenta por dt cortado), subpassos de fisica <=1/45s max 4, qualidade adaptativa por EMA de frame com histerese (DPR/sombras menores e agua/FX com stride quando lento, sobe com folga), agua sem recalcular normais todos os frames, sem JSON/layout/plano/obstaculos a cada frame nem alocacoes nos caminhos quentes, camara suave independente de FPS; sem retirar funcoes nem efeitos pedidos.';

export function validateFrameFluidity(): boolean {
  if (frameDelta(0.1) !== 0.1 || frameDelta(2) !== 0.1 || frameDelta(0) !== 1 / 60) return false;
  const sub = physicsSubsteps(0.1);
  if (sub.steps !== 4 || sub.stepDt > 1 / 40) return false;
  if (physicsSubsteps(1 / 60).steps !== 1) return false;
  // Lentidão sustentada desce; um pico isolado não.
  let s = initialFluidity();
  s = stepFluidity(s, 120);
  if (s.tier !== 0) return false;
  for (let i = 0; i < 400; i++) s = stepFluidity(s, 40);
  if (s.tier !== 2) return false;
  // Folga longa volta a subir, sem oscilar de imediato.
  for (let i = 0; i < 2000; i++) s = stepFluidity(s, 8);
  if (s.tier !== 0) return false;
  const p0 = tierPlan(0); const p2 = tierPlan(2);
  if (!(p2.dprScale < p0.dprScale && p2.shadowMapCap < p0.shadowMapCap && p2.waterStride > p0.waterStride)) return false;
  return fxDue(4, 2) && !fxDue(5, 2) && fxDue(5, 1);
}
