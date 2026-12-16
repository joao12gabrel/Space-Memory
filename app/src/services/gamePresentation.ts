// morte-mensagens-ambiente-contagem-publico-v232
// Apresentacao por jogo: estilo de morte (WASTED/classico/neon/fantasia/
// corrida/minimal/personalizado), mensagens raras do ambiente (frio/calor/
// escuro/afogar/lava/chuva) configuraveis pela pessoa, entrada 3-2-1
// (luta/corrida/desporto) e sons de publico (gritos/palmas/euforia/vaia).
// Nada disto fica a tapar o ecra: aparece uma vez, sai sozinho, cooldown.
import { normText } from './chatGalleryTasks';

export const gamePresentationVersion = 'morte-mensagens-ambiente-contagem-publico-v232';

export type DeathStyle = 'wasted' | 'classic' | 'neon' | 'fantasy' | 'racing' | 'minimal';
export type EnvTrigger = 'cold' | 'heat' | 'dark' | 'drown' | 'lava' | 'rain' | 'water' | 'high';
export interface PresentationConfig {
  deathStyle: DeathStyle; deathText: string; deathSub: string;
  envMessages: boolean; envCooldownSec: number;
  customMessages: Partial<Record<EnvTrigger, string>>;
  countdown?: boolean; // undefined = IA decide pelo genero (luta/corrida/desporto/ritmo)
  countdownWord: string; crowdSounds: boolean;
  deathAnim: boolean; deathDrama: number; // v313 queda ao morrer + drama (chat)
}
export const DEFAULT_PRESENTATION: PresentationConfig = {
  deathStyle: 'wasted', deathText: '', deathSub: '',
  envMessages: true, envCooldownSec: 45, customMessages: {},
  countdownWord: '', crowdSounds: true, deathAnim: true, deathDrama: 1,
};
export const DEATH_STYLES: Record<DeathStyle, { label: string; text: string; sub: string; color: string; bg: string }> = {
  wasted: { label: 'WASTED (estilo GTA)', text: 'WASTED', sub: 'Morreste', color: '#e11d48', bg: 'rgba(0,0,0,.72)' },
  classic: { label: 'Clássico', text: '💀 Morreste', sub: 'Fim do jogo', color: '#f8fafc', bg: 'rgba(0,0,0,.62)' },
  neon: { label: 'Neon', text: 'GAME OVER', sub: 'Morreste — tenta outra vez', color: '#22d3ee', bg: 'rgba(2,6,23,.78)' },
  fantasy: { label: 'Fantasia', text: '⚔️ Caíste em batalha', sub: 'A lenda continua…', color: '#facc15', bg: 'rgba(28,18,7,.75)' },
  racing: { label: 'Corrida', text: '🏁 Fora de pista', sub: 'Morreste / desististe', color: '#fb923c', bg: 'rgba(22,11,11,.72)' },
  minimal: { label: 'Minimal', text: 'Morreste', sub: '', color: '#e4e4e7', bg: 'rgba(0,0,0,.45)' },
};
export const ENV_MESSAGES: Record<EnvTrigger, string> = {
  cold: '🥶 Está muito frio nesta zona…',
  heat: '🥵 Está um calor aqui…',
  dark: '🌑 Está tão escuro aqui…',
  drown: '💦 Estou-me a afogar! Sai da água!',
  lava: '🔥 Perto da lava — afasta-te, tocar mata!',
  rain: '🌧️ Está a chover…',
  water: '💧 Água fresca!',
  high: '⛰️ Que alto! Cuidado com a queda.',
};
const TRIGGERS: EnvTrigger[] = ['cold', 'heat', 'dark', 'drown', 'lava', 'rain', 'water', 'high'];
export function sanitizePresentation(raw: Partial<PresentationConfig> | null | undefined): PresentationConfig {
  const g = { ...DEFAULT_PRESENTATION, ...(raw || {}) } as PresentationConfig;
  const custom: Partial<Record<EnvTrigger, string>> = {};
  if (g.customMessages && typeof g.customMessages === 'object') {
    for (const k of TRIGGERS) {
      const v = (g.customMessages as Record<string, unknown>)[k];
      if (typeof v === 'string' && v.trim()) custom[k] = v.trim().slice(0, 120);
    }
  }
  return {
    deathStyle: (Object.keys(DEATH_STYLES) as DeathStyle[]).includes(g.deathStyle) ? g.deathStyle : 'wasted',
    deathText: String(g.deathText || '').slice(0, 40),
    deathSub: String(g.deathSub || '').slice(0, 80),
    envMessages: g.envMessages !== false,
    envCooldownSec: Math.max(10, Math.min(300, Number(g.envCooldownSec) || 45)),
    customMessages: custom,
    countdown: typeof g.countdown === 'boolean' ? g.countdown : undefined,
    countdownWord: String(g.countdownWord || '').slice(0, 16),
    crowdSounds: g.crowdSounds !== false,
    deathAnim: g.deathAnim !== false,
    deathDrama: Math.max(0.5, Math.min(2, Number(g.deathDrama) || 1)),
  };
}
/** Contagem 3-2-1: automatica so onde faz sentido (luta/corrida/desporto/ritmo). */
export function countdownEnabledFor(cfg: PresentationConfig, profileId: string): boolean {
  if (typeof cfg.countdown === 'boolean') return cfg.countdown;
  return ['fighting', 'racing', 'sport', 'rhythm'].includes(profileId);
}
export function countdownWordFor(cfg: PresentationConfig, profileId: string): string {
  if (cfg.countdownWord) return cfg.countdownWord;
  return profileId === 'fighting' ? 'LUTA!' : profileId === 'racing' ? 'START!' : profileId === 'sport' ? 'JOGA!' : 'GO!';
}
/** 3 -> 2 -> 1 -> palavra -> null (fim). stepMs por numero. */
export function countdownAt(elapsedMs: number, word: string, stepMs = 750): string | null {
  if (elapsedMs < 0) return '3';
  const i = Math.floor(elapsedMs / stepMs);
  return i < 3 ? String(3 - i) : i === 3 ? word : null;
}
export function deathBanner(cfg: PresentationConfig, reason: string): { text: string; sub: string; color: string; bg: string } {
  const s = DEATH_STYLES[cfg.deathStyle];
  return { text: cfg.deathText || s.text, sub: cfg.deathSub || reason || s.sub, color: s.color, bg: s.bg };
}
/** Mensagem rara: so se passou o cooldown desse gatilho (e global). */
export function envMessageDue(cfg: PresentationConfig, trigger: EnvTrigger, nowMs: number, lastByTrigger: Map<string, number>, lastAnyMs: number): string | null {
  if (!cfg.envMessages) return null;
  const cd = cfg.envCooldownSec * 1000;
  if (nowMs - (lastByTrigger.get(trigger) ?? -Infinity) < cd) return null;
  if (nowMs - lastAnyMs < Math.min(cd, 12000)) return null; // nunca mensagens seguidas
  return cfg.customMessages[trigger] || ENV_MESSAGES[trigger];
}
export const PRESENTATION_KNOWLEDGE = [
  'APRESENTACAO POR JOGO v232 (morte-mensagens-ambiente-contagem-publico-v232): cada jogo tem o seu estilo de morte — WASTED estilo GTA (omissao), classico, neon GAME OVER, fantasia, corrida, minimal — com texto/subtitulo personalizaveis; aparece ao morrer (mar, lava, inimigo, queda) e sai sozinho, nunca fica a tapar o ecra.',
  'Mensagens raras do ambiente dao vida sem chatear: frio/calor/escuro/afogar/lava/chuva/agua/alto aparecem uma vez e saem, com cooldown (45s por omissao); a pessoa configura as suas proprias mensagens por ambiente. Sem mensagem nenhuma para obstaculos.',
  'Entrada 3-2-1: automatica em luta (3,2,1,LUTA!), corrida (START!), desporto e ritmo; desligada nos outros generos salvo pedido. Sons de publico sintetizados: gritos/palmas/euforia ao ganhar/derrotar/contagem, vaia ao morrer — sem API nem tokens.',
  'Chat: «morte estilo wasted/neon/fantasia» «texto de morte: CAISTE» «mensagem de frio: que gelo!» «sem mensagens do ambiente» «liga a contagem 3 2 1» «contagem com palavra FIGHT» «sem sons de publico».',
].join('\n');

export interface PresentationCommand { patch: Partial<PresentationConfig>; note: string }
export function parsePresentationChat(raw: string): PresentationCommand | null {
  const text = String(raw || '').trim(); const t = normText(text);
  if (!text) return null;
  const quoted = text.match(/[:“"]([^"”]{2,120})["”]?\s*$/i)?.[1]?.trim();
  // mensagens proprias por ambiente
  const envMap: Array<[RegExp, EnvTrigger]> = [[/frio|gelo|neve/, 'cold'], [/calor|quente/, 'heat'], [/escuro|escuridao|noite/, 'dark'], [/afog/, 'drown'], [/lava|vulcao/, 'lava'], [/chuva/, 'rain'], [/agua|mar|rio/, 'water'], [/alto|altura|montanha/, 'high']];
  if (/mensage/.test(t) && quoted) {
    for (const [re, trig] of envMap) if (re.test(t)) return { patch: { customMessages: { [trig]: quoted }, envMessages: true }, note: `mensagem própria (${trig}): “${quoted}” — aparece uma vez e sai, com cooldown` };
  }
  if (/sem mensagens( do ambiente)?|desliga(r)? (as )?mensagens|mensagens do ambiente (off|desligadas)/.test(t))
    return { patch: { envMessages: false }, note: 'mensagens do ambiente desligadas neste jogo' };
  if (/liga(r)? (as )?mensagens( do ambiente)?|mensagens do ambiente/.test(t) && /liga|mete|poe|quero|ativa/.test(t))
    return { patch: { envMessages: true }, note: 'mensagens raras do ambiente ligadas (frio/calor/escuro/afogar…)' };
  // v313 animação de queda ao morrer + drama
  if (/(morte|morrer|cair|queda|ko)/.test(t) && /(dramatic|cinemat|exagerad|teatral)/.test(t))
    return { patch: { deathAnim: true, deathDrama: 1.6 }, note: 'morte mais dramática: queda lenta e teatral ao morrer (inimigos e jogador)' };
  if (/(morte|morrer|cair|queda)/.test(t) && /(suave|discret|simples|leve)/.test(t))
    return { patch: { deathAnim: true, deathDrama: 0.7 }, note: 'queda ao morrer suave e discreta' };
  if (/sem animacao de morte|desliga(r)? (a )?animacao de morte|nao caiam ao morrer/.test(t))
    return { patch: { deathAnim: false }, note: 'animação de queda ao morrer desligada neste jogo' };
  if (/animacao de morte|cair ao morrer|caem ao morrer/.test(t))
    return { patch: { deathAnim: true }, note: 'animação de queda ao morrer ligada: inimigos tombam para o chão' };
  // morte
  if (/wasted/.test(t)) return { patch: { deathStyle: 'wasted' }, note: 'morte estilo WASTED (GTA)' };
  if (/(morte|morrer|game over|ecra de morte)/.test(t) && /(neon|fantasia|fantasy|corrida|racing|minimal|classico|estilo|texto)/.test(t)) {
    const style: DeathStyle = /neon/.test(t) ? 'neon' : /fantasia|fantasy/.test(t) ? 'fantasy' : /corrida|racing/.test(t) ? 'racing' : /minimal/.test(t) ? 'minimal' : 'classic';
    return { patch: { deathStyle: style, ...(quoted && /texto/.test(t) ? { deathText: quoted } : {}) }, note: `morte estilo ${DEATH_STYLES[style].label}${quoted && /texto/.test(t) ? ` com texto “${quoted}”` : ''}` };
  }
  if (/texto de morte/.test(t) && quoted) return { patch: { deathText: quoted }, note: `texto de morte: “${quoted}”` };
  // contagem 3-2-1
  if (/(contagem|3\s*[, ]\s*2\s*[, ]\s*1|tres dois um)/.test(t)) {
    const off = /sem|desliga|tira|remove/.test(t);
    const word = text.match(/palavra\s+([A-Za-zÀ-ÿ!]{2,16})/i)?.[1];
    return { patch: { countdown: !off, ...(word ? { countdownWord: word.toUpperCase() } : {}) },
      note: off ? 'contagem 3-2-1 desligada neste jogo' : `contagem 3-2-1 ligada${word ? ` com palavra “${word.toUpperCase()}”` : ''} (luta/corrida/desporto)` };
  }
  // publico
  if (/(publico|gritos|palmas|euforia|vaia|torcida)/.test(t) && /(liga|desliga|sem|mete|poe|quero|tira|sons)/.test(t)) {
    const off = /sem|desliga|tira|remove/.test(t);
    return { patch: { crowdSounds: !off }, note: off ? 'sons de público desligados' : 'sons de público ligados: gritos/palmas/euforia/vaia' };
  }
  return null;
}
