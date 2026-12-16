// v351 falhas do teste de fluxos v324-v349: menus com ❤️🏆 vazados de
// outros géneros e subtítulo «Arena FPS» em futebol/luta, botões Jogar
// duplicados, correção recusada ou a trocar de projeto. Helpers puros:
// o menu mostra só o essencial do género aberto e o subtítulo nunca
// herda outro género.

export interface MenuStatsInput {
  profileId: string;
  lives: number; score: number; coins: number; coinTarget: number;
  coinsEnabled: boolean; healthEnabled: boolean; scoreEnabled: boolean;
  goals?: number; roundLeft?: number; ronda?: number;
  vitoriasJogador?: number; vitoriasRival?: number; peixes?: number;
}

/** Estatísticas do menu inicial: só o que pertence ao género aberto. */
export function menuStatsFor(input: MenuStatsInput): string[] {
  const p = input.profileId;
  if (p === 'sports' || p === 'sandbox-sports' || p === 'sandbox-sports-shooter')
    return [`⚽ ${Math.round(input.goals || 0)} golos`, ...(input.roundLeft ? [`⏱️ ${Math.round(input.roundLeft)}s`] : [])];
  if (p === 'fighting')
    return [`🥊 Ronda ${input.ronda || 1}/3`, `Vitórias ${input.vitoriasJogador || 0}–${input.vitoriasRival || 0}`];
  if (p === 'endless') return [`🪙 ${input.coins} moedas`, `🏆 ${input.score} pontos`];
  if (p === 'fishing') return [`🐟 ${Math.round(input.peixes || 0)} peixes`];
  if (p === 'platform') return [`⭐ ${input.score} estrelas`];
  const parts: string[] = [];
  if (input.coinsEnabled) parts.push(`🪙 ${input.coins}/${input.coinTarget}`);
  if (input.healthEnabled) parts.push(`❤️ ${Math.max(0, input.lives)}`);
  if (input.scoreEnabled) parts.push(`🏆 ${input.score}`);
  return parts;
}

const GENRE_SUBTITLE: Record<string, string> = {
  sports: 'Marca mais golos que o adversário antes do apito final',
  'sandbox-sports': 'Marca mais golos que o adversário antes do apito final',
  fighting: 'Vence 2 rondas no ringue — murro, especial e defesa',
  endless: 'Corre pelas 3 faixas, desvia-te dos comboios e apanha moedas',
  fishing: 'Lança a cana, espera a mordida e recolhe o peixe',
  platform: 'Salta pelas plataformas, apanha as estrelas e chega à bandeira',
  fps: 'Sobrevive na arena fechada e derrota os inimigos',
};

const FOREIGN_HINT: Array<[RegExp, string[]]> = [
  [/arena fps|shooter|pistola|muniç|inimigos na arena/i, ['fps']],
  [/golos|baliza|apito final|campo de relva/i, ['sports', 'sandbox-sports', 'sandbox-sports-shooter']],
  [/ringue|rondas|murro|lutador/i, ['fighting']],
  [/comboios|3 faixas|metro infinito/i, ['endless']],
  [/peixes|cana|anzol|cais/i, ['fishing']],
];

/** Subtítulo do menu: se fala de outro género, volta ao objetivo certo. */
export function cleanMenuSubtitle(subtitle: string, profileId: string): string {
  const s = String(subtitle || '').trim();
  const fallback = GENRE_SUBTITLE[profileId] || 'Toca em Jogar para começar';
  if (!s) return fallback;
  for (const [re, owners] of FOREIGN_HINT)
    if (re.test(s) && !owners.includes(profileId)) return fallback;
  return s;
}

export const FLOW_FIXES_KNOWLEDGE = 'FLUXOS MENUS CORRECAO v351 (fluxos-menus-correcao-v351): correção aplica ao jogo aberto sem trocar projeto/título nem inverter pedidos (queixas «está mal/não gostei/o menu está…» também são correção, negações mandam); menu inicial só mostra o essencial do género (futebol golos/tempo, luta ronda/vitórias, endless moedas/pontos — nunca ❤️🏆 vazados) e subtítulo nunca herda outro género («Arena FPS» fora de futebol/luta); um só botão Jogar principal, luta com ringue visível no menu; bola de futebol no chão sem saltitar, linhas do campo inteiras com círculo fechado; endless comboios com teto/faixa/faróis, barreiras listradas com pés e moeda em forma de moeda (disco dourado com aro), nunca esfera.';

export function validateFlowFixes(): boolean {
  const base = { lives: 3, score: 7, coins: 4, coinTarget: 30, coinsEnabled: true, healthEnabled: true, scoreEnabled: true };
  const foot = menuStatsFor({ ...base, profileId: 'sports', goals: 2, roundLeft: 120 }).join(' ');
  const fight = menuStatsFor({ ...base, profileId: 'fighting', ronda: 2, vitoriasJogador: 1, vitoriasRival: 0 }).join(' ');
  const endless = menuStatsFor({ ...base, profileId: 'endless' }).join(' ');
  return !/❤️|🏆/.test(foot) && /golos/.test(foot)
    && !/❤️|🏆/.test(fight) && /Ronda 2\/3/.test(fight)
    && !/❤️/.test(endless) && /moedas/.test(endless)
    && !/Arena FPS/i.test(cleanMenuSubtitle('Arena FPS · derrota os inimigos', 'sports'))
    && !/Arena FPS/i.test(cleanMenuSubtitle('Arena FPS', 'fighting'))
    && /Arena FPS/i.test(cleanMenuSubtitle('Arena FPS · derrota os inimigos', 'fps'))
    && /ringue/.test(cleanMenuSubtitle('', 'fighting'));
}
