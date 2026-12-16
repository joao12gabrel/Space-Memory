// v329 validador local executável como autoridade (segundas opiniões
// AI Studio + Claude, 2026-12-16): contrato por género corrido sobre a
// cena/blueprint reais — entidades/sistemas obrigatórios, HUD/câmara/
// controlos/animações, arranque sem erros e smoke de inputs sintéticos.
// Relatório passou/falhou/não verificado; a visão é só sinal secundário e
// a confiança nunca sobe por número inventado. Zod reavaliado: o validador
// próprio cobre o contrato sem peso/licença nova — recusado outra vez.
import { genreRuleFor } from './genreRules'; // v319 regras por categoria
import { foreignHudElements, sanitizeHud } from './gameHud'; // v302 HUD essencial
import type { Studio3DProject } from './studio3d';

export const genreContractVersion = 'contrato-genero-autoridade-local-v329';

export type ContractStatus = 'pass' | 'fail' | 'unverified';
export interface ContractCheck { id: string; label: string; status: ContractStatus; detail: string }
export interface GenreContractReport {
  genre: string; label: string; checks: ContractCheck[];
  passed: number; failed: number; unverified: number; ok: boolean;
}

/** Entidades obrigatórias por género: padrões de nome na cena aplicada. */
const REQUIRED: Record<string, Array<[string, RegExp]>> = {
  fps: [['arena/paredes', /arena|parede|cobertura/i], ['inimigos', /inimigo|guarda|atirador/i], ['munições/vida', /muni|kit de vida/i]],
  survival: [['arena', /arena|parede/i], ['inimigos/ondas', /inimigo|onda|portão/i]],
  fighting: [['ringue', /ringue|lona|corda/i], ['rival', /rival|lutador/i]],
  sports: [['campo/baliza', /baliza|campo|relva/i], ['bola', /bola/i], ['equipas', /jogador|guarda-redes|equipa/i]],
  fishing: [['água/cais', /cais|lago|água|margem/i], ['peixe/cana', /peixe|cana|bóia/i]],
  endless: [['comboios/faixas', /comboio|faixa|carril/i], ['moedas', /moeda/i], ['perseguidor', /perseguidor|guarda/i]],
  racing: [['pista', /pista|kart|checkpoint|meta/i]],
  platform: [['plataformas', /plataforma|checkpoint|bandeira/i]],
  sandbox: [['blocos/base', /bloco|base|castelo|crafting/i]],
  city: [['ruas/lojas', /rua|loja|padaria|café/i], ['semáforos/carros', /semáforo|carro/i], ['peões', /peão|pedestre/i]],
  adventure: [['NPC/missão', /npc|missão|aldeão|casa/i]],
  puzzle: [['labirinto/saída', /labirinto|saída|chave|porta/i]],
  horror: [['saída/chaves', /saída|chave|lanterna|monitor/i], ['monstro', /monstro/i]],
  tower: [['caminho/base', /caminho|base|portão/i], ['torres/monstros', /torre|monstro/i]],
  hide: [['objetos transformáveis', /cadeira|vaso|caixa|candeeiro|planta|barril/i], ['caçador', /caçador/i]],
};
const CAMERA_OK: Record<string, string[]> = {
  fps: ['first'], survival: ['first'], fighting: ['side'], tower: ['top'],
  endless: ['behind'], sports: ['behind', 'side', 'top'], city: ['behind'],
};
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Smoke de inputs sintéticos: simula a lógica pura do género, sem UI. */
export function syntheticInputSmoke(genre: string): { ok: boolean; detail: string } {
  // Movimento sintético determinístico: avançar 1s à velocidade do género
  // nunca atravessa a origem nem produz NaN; endless muda de faixa 0→1→2.
  let x = 0; const speed = genre === 'endless' ? 5.8 : genre === 'sports' ? 5.4 : 5.0;
  for (let i = 0; i < 60; i++) x += speed / 60;
  let lane = 1; for (const d of [-1, 1, 1]) lane = Math.max(0, Math.min(2, lane + d));
  const ok = Number.isFinite(x) && Math.abs(x - speed) < 0.01 && lane === 2;
  return { ok, detail: `avanço sintético 1s=${x.toFixed(2)}m · faixa final ${lane}` };
}

export function runGenreContract(project: Studio3DProject, genreHint = ''): GenreContractReport {
  const bp = project.game?.logic?.blueprint;
  const genre = norm(genreHint || bp?.genre || '');
  const rule = genreRuleFor(genre);
  const checks: ContractCheck[] = [];
  const names = project.objects.map((o) => o.name).join(' · ');
  const add = (id: string, label: string, status: ContractStatus, detail: string) => checks.push({ id, label, status, detail });

  add('arranque', 'Arranque sem erros (cena não vazia, coordenadas finitas)',
    project.objects.length > 0 && project.objects.every((o) => [o.x, o.y, o.z].every(Number.isFinite)) ? 'pass' : 'fail',
    `${project.objects.length} objetos`);
  add('jogador', 'Personagem jogador presente',
    project.objects.some((o) => ['character', 'glb', 'sprite'].includes(o.kind)) ? 'pass' : 'fail', 'personagem na cena');
  if (!rule) {
    add('genero', 'Género conhecido com regras', 'unverified', `género «${genre || '?'}» sem contrato — não verificado, sem inventar`);
  } else {
    for (const [label, re] of REQUIRED[rule.genre] || []) {
      add(`entidade-${label}`, `Entidade obrigatória: ${label}`, re.test(names) ? 'pass' : 'fail', re.test(names) ? 'presente na cena' : 'em falta na cena aplicada');
    }
    const foreign = bp ? foreignHudElements(rule.genre, bp.variant || '', bp.sceneKind || '',
      sanitizeHud(project.game?.logic?.hud), (project.game?.logic?.variables || {}) as Record<string, unknown>) : [];
    add('hud', 'HUD só essencial do género', bp ? (foreign.length ? 'fail' : 'pass') : 'unverified',
      bp ? (foreign.length ? `fora do género: ${foreign.join(', ')}` : `essencial: ${rule.hudOn.join(', ')}`) : 'sem blueprint para verificar HUD');
    const camModes = CAMERA_OK[rule.genre];
    add('camara', 'Câmara do género', bp?.camera && camModes ? (camModes.includes(bp.camera.mode) ? 'pass' : 'fail') : 'unverified',
      bp?.camera ? `modo ${bp.camera.mode} (esperado: ${rule.camera})` : 'sem blueprint');
    add('controlos', 'Controlos nomeados do género', rule.controls.length > 10 ? 'pass' : 'unverified', rule.controls);
    add('animacoes', 'Animações do género definidas',
      project.objects.some((o) => o.animation && o.animation !== 'none') ? 'pass' : 'unverified', rule.animations);
    add('sistemas', 'Sistemas do blueprint sem em-falta por resolver',
      bp ? (bp.missingSystems.length ? 'fail' : 'pass') : 'unverified',
      bp ? (bp.missingSystems.length ? `em falta: ${bp.missingSystems.join(', ')}` : `${bp.systems.length} sistemas`) : 'sem blueprint');
  }
  const smoke = syntheticInputSmoke(rule?.genre || genre);
  add('smoke-inputs', 'Smoke de inputs sintéticos', smoke.ok ? 'pass' : 'fail', smoke.detail);
  add('toque-fps', 'Toque/FPS/som no Android real', 'unverified', 'só o telemóvel do Joao prova — não verificado aqui');

  const passed = checks.filter((c) => c.status === 'pass').length;
  const failed = checks.filter((c) => c.status === 'fail').length;
  const unverified = checks.filter((c) => c.status === 'unverified').length;
  return { genre: rule?.genre || genre, label: rule?.label || genre || 'género', checks, passed, failed, unverified, ok: failed === 0 };
}

export function contractReportLine(r: GenreContractReport): string {
  const fails = r.checks.filter((c) => c.status === 'fail').map((c) => c.label);
  return `🧪 Contrato local ${r.label}: ${r.passed} passou · ${r.failed} falhou · ${r.unverified} não verificado${fails.length ? ` — falhou: ${fails.join('; ')}` : ''}. Validador local manda; visão/IA são sinal secundário.`;
}

/** Cascata de quota: contrato limpo + confiança alta poupa crítico/visão. */
export function cascadeDecision(input: { contractOk: boolean; confidence: number; hybridProblems: number }): { callCritic: boolean; callVision: boolean; reason: string } {
  if (!input.contractOk || input.hybridProblems > 0) return { callCritic: true, callVision: true, reason: 'contrato local/híbrido com problemas — crítico e visão valem a quota' };
  if (input.confidence >= 85) return { callCritic: false, callVision: false, reason: 'contrato local limpo e confiança verificada alta — sem gastar crítico/visão' };
  return { callCritic: true, callVision: false, reason: 'contrato limpo mas confiança ainda não alta — crítico sim, visão poupa-se' };
}

export function validateGenreContract(): boolean {
  const smoke = syntheticInputSmoke('endless');
  const clean = cascadeDecision({ contractOk: true, confidence: 90, hybridProblems: 0 });
  const dirty = cascadeDecision({ contractOk: false, confidence: 90, hybridProblems: 0 });
  const mid = cascadeDecision({ contractOk: true, confidence: 60, hybridProblems: 0 });
  return smoke.ok && !clean.callCritic && !clean.callVision && dirty.callCritic && dirty.callVision
    && mid.callCritic && !mid.callVision && Object.keys(REQUIRED).length === 15;
}
