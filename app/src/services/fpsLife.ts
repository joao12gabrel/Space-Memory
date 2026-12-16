// v298 FPS COM VIDA + IAs ESPECIALIZADAS + AUTOAPRENDIZAGEM NO JOGO
// (pedido do Joao 2026-12-16): primeira pessoa a sério com braço+arma
// visíveis e animações simples; cada IA com o papel em que é melhor e
// raciocínio Super nos passos de decisão; as três ferramentas que
// autoaprendem (memória/lições, feedback com regras persistentes, bases
// de género/auto-skills) ligadas ao ciclo de criação — refazer o mesmo
// género aplica o aprendido, diz o que aplicou e mede se melhorou.
import { matchingFeedbackRules } from './aiGameValidation';

export const fpsLifeVersion = 'fps-vida-ias-especializadas-autoaprendizagem-v298';
export const FPS_LIFE_KNOWLEDGE = 'FPS VIDA IAS ESPECIALIZADAS AUTOAPRENDIZAGEM v298 (fps-vida-ias-especializadas-autoaprendizagem-v298): FPS primeira pessoa com viewmodel braço+arma visível no canto inferior e mira ao centro, animações leves disparar (recuo)/recarregar (inclina)/mirar (centra e aproxima)/agachar (baixa)/cover (espreita e dispara); ações do género nomeadas no telemóvel PSP e teclado/gamepad — disparar, recarregar, mirar (segurar), agachar, encostar à parede/cobertura, sprint, saltar; terceira pessoa continua opção pedida. IAs especializadas: principal decide género/plano, crítico verifica divergências, visão compara a cena fotografada, juiz raro desempata — perfil Super na decisão, médio-rápido no trivial, mensagem diz honestamente quem fez o quê, sem chave fallback local dito. Autoaprendizagem dentro do jogo: memória/lições + feedback Fixe/Mais ou menos/Não fixe com regras persistentes + bases de género/auto-skills aplicadas ao refazer o mesmo género, com «apliquei o que aprendi» e medição do diagnóstico; negativo nunca treina como positivo.';

// ---------- viewmodel: pose pura (testável, sem efeitos constantes) ----------
export type ViewmodelState = 'idle' | 'walk' | 'sprint' | 'aim' | 'fire' | 'reload' | 'crouch' | 'cover' | 'cover-fire';
export interface ViewmodelPose { x: number; y: number; rotate: number; scale: number; label: string }
export function viewmodelState(input: {
  firing: boolean; reloading: boolean; aiming: boolean; crouching: boolean;
  inCover: boolean; sprinting: boolean; moving: boolean;
}): ViewmodelState {
  if (input.inCover && input.firing) return 'cover-fire'; // espreitar e disparar
  if (input.reloading) return 'reload';
  if (input.firing) return 'fire';
  if (input.inCover) return 'cover';
  if (input.aiming) return 'aim';
  if (input.crouching) return 'crouch';
  if (input.sprinting && input.moving) return 'sprint';
  if (input.moving) return 'walk';
  return 'idle';
}
export function viewmodelPose(state: ViewmodelState): ViewmodelPose {
  switch (state) {
    case 'fire': return { x: 4, y: -7, rotate: -13, scale: 1.02, label: 'disparar (recuo)' };
    case 'cover-fire': return { x: -26, y: -12, rotate: -12, scale: 1.03, label: 'espreitar da cobertura e disparar' };
    case 'reload': return { x: 2, y: 16, rotate: 14, scale: 0.97, label: 'recarregar' };
    case 'aim': return { x: -52, y: -34, rotate: -2, scale: 1.14, label: 'mirar' };
    case 'cover': return { x: -18, y: 10, rotate: -4, scale: 0.98, label: 'encostado à parede/cobertura' };
    case 'crouch': return { x: 0, y: 14, rotate: -6, scale: 0.99, label: 'agachado' };
    case 'sprint': return { x: 6, y: 8, rotate: 6, scale: 0.98, label: 'sprint' };
    case 'walk': return { x: 0, y: 3, rotate: -8, scale: 1, label: 'andar' };
    default: return { x: 0, y: 0, rotate: -8, scale: 1, label: 'pronto' };
  }
}

// ---------- IAs especializadas: papéis e perfil por função ----------
export interface AiRole { role: string; job: string; profile: 'Super' | 'médio-rápido' }
export const AI_ROLES: AiRole[] = [
  { role: 'principal', job: 'decide género, plano e sistemas', profile: 'Super' },
  { role: 'crítico', job: 'verifica divergências cena×género', profile: 'Super' },
  { role: 'visão', job: 'compara a cena fotografada com o género', profile: 'Super' },
  { role: 'juiz', job: 'desempata só em discordância difícil', profile: 'Super' },
  { role: 'local', job: 'classificação rápida, cena e diagnóstico sem gastar quota', profile: 'médio-rápido' },
];
/** Linha honesta: só os papéis que correram mesmo. */
export function aiRolesNote(ran: { primary?: string; critic?: string; vision?: boolean; judge?: string }): string {
  const parts: string[] = [];
  if (ran.primary) parts.push(`principal ${ran.primary} decidiu género/plano (Super)`);
  if (ran.critic) parts.push(`crítico ${ran.critic} verificou divergências (Super)`);
  if (ran.vision) parts.push('visão comparou a cena fotografada (Super)');
  if (ran.judge) parts.push(`juiz ${ran.judge} desempatou (Super)`);
  if (!parts.length) return 'Papéis IA: nenhum modelo correu — só o local médio-rápido (classificação + diagnóstico), sem fingir.';
  return `Papéis IA: ${parts.join(' · ')}.`;
}

// ---------- autoaprendizagem no ciclo de criação ----------
const DIAG_KEY = 'space-memory-genre-diagnosis-v298';
function loadDiag(): Record<string, number> {
  try { const raw = localStorage.getItem(DIAG_KEY); const o = raw ? JSON.parse(raw) : {}; return o && typeof o === 'object' ? o : {}; }
  catch { return {}; }
}
/** Regista o diagnóstico deste género e devolve a comparação honesta. */
export function recordGenreDiagnosis(genre: string, problems: number): string {
  if (!genre) return '';
  const all = loadDiag(); const before = all[genre];
  all[genre] = problems;
  try { localStorage.setItem(DIAG_KEY, JSON.stringify(all)); } catch { /* quota: sem fingir memória */ }
  if (typeof before !== 'number') return `Primeiro diagnóstico guardado para ${genre}: ${problems} problema(s) — da próxima vez comparo.`;
  if (problems < before) return `Diagnóstico de ${genre} melhorou: ${before} → ${problems} problema(s) com o aprendido aplicado.`;
  if (problems > before) return `Diagnóstico de ${genre} piorou: ${before} → ${problems} problema(s) — o feedback novo vai corrigir.`;
  return `Diagnóstico de ${genre} igual ao anterior: ${problems} problema(s).`;
}
/** «Apliquei o que aprendi» a partir das regras de feedback que casam. */
export function appliedLearningNote(prompt: string): string {
  const rules = matchingFeedbackRules(prompt);
  if (!rules.length) return '';
  const avoid = rules.filter((r) => r.vote === 'down').map((r) => `evitar “${r.note}”`);
  const keep = rules.filter((r) => r.vote === 'up').map((r) => `manter “${r.note}”`);
  return `🧠 Apliquei o que aprendi do teu feedback: ${[...avoid, ...keep].join(' · ')}.`;
}

export function validateFpsLife(): boolean {
  const fire = viewmodelState({ firing: true, reloading: false, aiming: false, crouching: false, inCover: false, sprinting: false, moving: false });
  const coverFire = viewmodelState({ firing: true, reloading: false, aiming: false, crouching: true, inCover: true, sprinting: false, moving: false });
  const reload = viewmodelState({ firing: false, reloading: true, aiming: true, crouching: false, inCover: false, sprinting: false, moving: false });
  const aim = viewmodelState({ firing: false, reloading: false, aiming: true, crouching: false, inCover: false, sprinting: false, moving: false });
  return fire === 'fire' && coverFire === 'cover-fire' && reload === 'reload' && aim === 'aim'
    && viewmodelPose('aim').scale > viewmodelPose('idle').scale
    && viewmodelPose('crouch').y > viewmodelPose('idle').y
    && viewmodelPose('fire').y < viewmodelPose('idle').y
    && AI_ROLES.filter((r) => r.profile === 'Super').length === 4
    && aiRolesNote({}).includes('nenhum modelo correu')
    && aiRolesNote({ primary: 'Gemini', vision: true }).includes('visão comparou')
    && !aiRolesNote({ primary: 'Gemini' }).includes('juiz');
}
