// v313 MORTE/QUEDA, DERROTA E VITÓRIA COM VIDA POR GÉNERO (pedido do
// Joao 2026-12-16: inimigos caem para o chão com animação ao morrer,
// jogador cai e tem ecrã de derrota do género, ganhar celebra como
// aquele jogo — cada jogo diferente para fazer sentido).
// Lógica pura e testável; o preview só a executa. Sem gore, sem
// efeitos constantes: tombar procedural leve, ficar no chão breve e
// desaparecer. Futebol continua sem morte; pesca sem derrota por morte.
export const deathWinLifeVersion = 'morte-queda-vitoria-genero-v313';

export type DeathStyleKind = 'tombar' | 'ko' | 'tropecar' | 'nenhuma';
export interface EndLife {
  /** Inimigo/NPC de combate cai ao morrer. */
  enemyFall: DeathStyleKind;
  /** Jogador cai ao morrer/perder. */
  playerFall: DeathStyleKind;
  /** Título do ecrã de derrota ('' = género sem derrota dura). */
  defeatTitle: string;
  defeatSub: string;
  /** Título da celebração de vitória. */
  victoryTitle: string;
  victorySub: string;
  /** Comemoração procedural: saltinhos de quem ganhou. */
  celebrate: boolean;
  /** Estilo pedido por chat («morte mais dramática»): 1 normal, 1.6 dramático. */
  drama: number;
}

const base = (p: Partial<EndLife>): EndLife => ({
  enemyFall: 'tombar', playerFall: 'tombar',
  defeatTitle: '💥 Derrota', defeatSub: 'Tenta outra vez — já sabes o caminho.',
  victoryTitle: '🏆 Vitória!', victorySub: 'Bem jogado.',
  celebrate: true, drama: 1, ...p,
});

/** Vida de fim de jogo por género/perfil — cada jogo como ele é. */
export function endLifeFor(profileId: string, genre = ''): EndLife {
  const id = `${profileId} ${genre}`.toLowerCase();
  if (/fighting|luta/.test(id)) return base({
    enemyFall: 'ko', playerFall: 'ko',
    defeatTitle: '🥊 KO — Derrota', defeatSub: 'O rival ganhou o combate. Revanche?',
    victoryTitle: '🥊 Vitória por KO!', victorySub: 'Campeão do ringue.',
  });
  if (/sports|futebol|football/.test(id) && !/shooter/.test(id)) return base({
    enemyFall: 'nenhuma', playerFall: 'nenhuma',
    defeatTitle: '🏁 Apito final', defeatSub: 'Sem golos desta vez — o próximo jogo é teu.',
    victoryTitle: '🏁 Apito final — Vitória!', victorySub: 'A equipa comemora contigo.',
  });
  if (/fishing|pesca/.test(id)) return base({
    enemyFall: 'nenhuma', playerFall: 'nenhuma',
    defeatTitle: '', defeatSub: '',
    victoryTitle: '🎣 Boa pescaria!', victorySub: 'Troféu de peixes na caixa.',
  });
  if (/endless|subway|metro/.test(id)) return base({
    enemyFall: 'nenhuma', playerFall: 'tropecar',
    defeatTitle: '💥 Bateste!', defeatSub: 'Tropeçaste — corre outra vez e vai mais longe.',
    victoryTitle: '🏆 Nova distância!', victorySub: 'Correste como um campeão.',
  });
  if (/platform|plataforma/.test(id)) return base({
    defeatTitle: '💥 Caíste!', defeatSub: 'Levanta-te e tenta outra vez.',
    victoryTitle: '🏁 Chegaste à meta!', victorySub: 'Estrelas apanhadas, nível completo.',
  });
  if (/racing|kart|corrida/.test(id)) return base({
    enemyFall: 'nenhuma', playerFall: 'tropecar',
    defeatTitle: '🏁 Fim da corrida', defeatSub: 'Da próxima vez a meta é tua.',
    victoryTitle: '🏆 Ganhaste a corrida!', victorySub: 'Pódio merecido.',
  });
  if (/horror|terror/.test(id)) return base({ // v316
    enemyFall: 'nenhuma', playerFall: 'tombar',
    defeatTitle: '👁️ Apanhado!', defeatSub: 'O monstro encontrou-te no escuro. Tenta outra vez — e poupa a bateria.',
    victoryTitle: '🔦 Escapaste!', victorySub: 'Saíste da casa escura com as chaves.',
  });
  if (/tower/.test(id)) return base({ // v316
    enemyFall: 'tombar', playerFall: 'nenhuma',
    defeatTitle: '🏰 A base caiu', defeatSub: 'Os monstros passaram. Coloca torres mais cedo e usa o gelo nas curvas.',
    victoryTitle: '🏰 Base defendida!', victorySub: 'Sobreviveste às 5 ondas.',
  });
  if (/survival|sobreviv/.test(id)) return base({
    defeatTitle: '🌊 Sobreviveste o que deu', defeatSub: 'As ondas venceram desta vez. Outra tentativa?',
    victoryTitle: '🏆 Arena limpa!', victorySub: 'Sobreviveste a todas as ondas.',
  });
  if (/fps|shooter|tiro/.test(id)) return base({
    defeatTitle: '💥 Foste derrotado', defeatSub: 'A arena ganhou desta vez. Tenta outra vez.',
    victoryTitle: '🏆 Arena limpa!', victorySub: 'Todos os inimigos derrotados.',
  });
  if (/sandbox|voxel|minecraft/.test(id)) return base({
    defeatTitle: '💥 Voltaste à base', defeatSub: 'Perdeste a vida, não o mundo. Continua a construir.',
    victoryTitle: '🏆 Base completa!', victorySub: 'Construíste o que querias.',
  });
  if (/city|cidade/.test(id)) return base({
    enemyFall: 'nenhuma', playerFall: 'tropecar',
    defeatTitle: '', defeatSub: '',
    victoryTitle: '🏙️ Objetivo cumprido!', victorySub: 'A cidade é tua.',
  });
  return base({});
}

/** «Morte mais dramática» pelo chat: só o estilo, dentro do género. */
export function deathDramaFromChat(text: string): number | null {
  const t = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!/morte|morrer|cair|queda|ko\b/.test(t)) return null;
  if (/dramatic|cinemat|exagerad|teatral/.test(t)) return 1.6;
  if (/suave|discret|simples|leve/.test(t)) return 0.7;
  return null;
}

export interface FallPose {
  /** Rotação X em graus: 0 de pé → -90 deitado de costas. */
  rx: number;
  /** Deslocamento vertical para assentar no chão ao tombar. */
  yDrop: number;
  phase: 'falling' | 'lying' | 'gone';
  visible: boolean;
}
export const FALL_MS = 650;
export const LIE_MS = 1600;

/**
 * Pose de queda procedural: tomba com aceleração (ease-in), ressalta
 * um toque ao bater no chão, fica deitado breve e desaparece.
 * KO cai mais rápido e fica mais tempo; tropeçar é curto e levanta
 * (Subway: bate, cai, fim da corrida — sem ficar deitado).
 */
export function fallPose(elapsedMs: number, style: DeathStyleKind, drama = 1): FallPose {
  if (style === 'nenhuma' || elapsedMs < 0) return { rx: 0, yDrop: 0, phase: 'gone', visible: false };
  const fallMs = (style === 'ko' ? 480 : style === 'tropecar' ? 420 : FALL_MS) * drama;
  const lieMs = style === 'ko' ? 2400 : style === 'tropecar' ? 500 : LIE_MS;
  if (elapsedMs >= fallMs + lieMs) return { rx: -90, yDrop: 0.55, phase: 'gone', visible: false };
  if (elapsedMs >= fallMs) {
    // Ressalto pequeno nos primeiros 180ms deitado.
    const t = elapsedMs - fallMs;
    const bounce = t < 180 ? Math.sin((t / 180) * Math.PI) * 4 * drama : 0;
    return { rx: -90 + bounce, yDrop: 0.55, phase: 'lying', visible: true };
  }
  const p = elapsedMs / fallMs;
  const eased = p * p; // acelera a cair, como gravidade
  return { rx: -90 * eased, yDrop: 0.55 * eased, phase: 'falling', visible: true };
}

/** Comemoração: saltinhos procedurais de quem ganhou (sem efeitos). */
export function celebrateHop(elapsedMs: number, seed = 0): { yHop: number; rx: number } {
  const t = (elapsedMs + seed * 137) / 1000;
  const hop = Math.abs(Math.sin(t * Math.PI * 2.2));
  return { yHop: hop * 0.28, rx: Math.sin(t * Math.PI * 2.2) * 6 };
}

export function validateDeathWinLife(): boolean {
  const fps = endLifeFor('fps');
  const luta = endLifeFor('fighting');
  const futebol = endLifeFor('sports');
  const pesca = endLifeFor('fishing');
  const subway = endLifeFor('endless');
  const f0 = fallPose(0, 'tombar');
  const fMid = fallPose(FALL_MS / 2, 'tombar');
  const fLie = fallPose(FALL_MS + 400, 'tombar');
  const fGone = fallPose(FALL_MS + LIE_MS + 10, 'tombar');
  const ko = fallPose(500, 'ko');
  const trip = fallPose(1000, 'tropecar');
  const hop = celebrateHop(120, 1);
  return fps.enemyFall === 'tombar' && fps.playerFall === 'tombar' && /Derrota|derrotado/.test(fps.defeatTitle)
    && luta.enemyFall === 'ko' && luta.playerFall === 'ko' && /KO/.test(luta.victoryTitle)
    && futebol.enemyFall === 'nenhuma' && futebol.playerFall === 'nenhuma' && /Apito final/.test(futebol.victoryTitle)
    && pesca.defeatTitle === '' && pesca.playerFall === 'nenhuma' && /pescaria/i.test(pesca.victoryTitle)
    && subway.playerFall === 'tropecar' && subway.enemyFall === 'nenhuma'
    && f0.rx === 0 && f0.visible && fMid.rx < -10 && fMid.rx > -80 && fMid.phase === 'falling'
    && fLie.phase === 'lying' && Math.abs(fLie.rx + 90) < 5 && fLie.visible
    && fGone.phase === 'gone' && !fGone.visible
    && ko.phase === 'lying' && trip.phase === 'gone'
    && fallPose(100, 'nenhuma').visible === false
    && hop.yHop >= 0 && hop.yHop <= 0.3
    && deathDramaFromChat('põe a morte mais dramática') === 1.6
    && deathDramaFromChat('queda suave ao morrer') === 0.7
    && deathDramaFromChat('cria um jogo de futebol') === null;
}
