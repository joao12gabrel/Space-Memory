// v319 ESTUDO DE REGRAS POR CATEGORIA (pedido do Joao 2026-12-16):
// cada estilo sabe exatamente o que tem de ter — movimento, o que
// mata/perde/ganha, HUD sim/não, controlos, animações, acessórios e
// câmara — guardado como conhecimento permanente ligado a
// blueprint/híbrido/validação IA. Feedback Fixe confirma a regra do
// género, Não fixe guarda a correção aprendida e ela manda nas
// próximas criações. Fontes no doc V319 (pesquisa web 2026-12-16;
// SerpApi só em uso real com a chave dele nas Definições).
export const genreRulesVersion = 'regras-categoria-aprendizagem-permanente-v319';

export interface GenreRule {
  genre: string; label: string;
  movement: string; winLose: string;
  hudOn: string[]; hudOff: string[];
  controls: string; animations: string; accessories: string; camera: string;
}
const R = (genre: string, label: string, movement: string, winLose: string, hudOn: string[], hudOff: string[], controls: string, animations: string, accessories: string, camera: string): GenreRule =>
  ({ genre, label, movement, winLose, hudOn, hudOff, controls, animations, accessories, camera });

export const GENRE_RULES: GenreRule[] = [
  R('fps', 'FPS arena', 'andar ~5 m/s, sprint ×1.8, agachar abranda e baixa a câmara, mirar abranda', 'vida a zero perde; limpar inimigos vence a ronda', ['vida', 'arma+munições', 'mira central'], ['taça/pontos', 'moedas', 'ondas', 'hotbar 1–7'], 'mover · deslizar mirar · disparar · recarregar · agachar/cover · sprint · saltar', 'braço/arma: recuo, recarregar, mirar, espreitar da cobertura; inimigo tomba ao morrer', 'pistola/rifle/shotgun com munições próprias, coberturas, caixa de munições', '1ª pessoa, mira ao centro'),
  R('survival', 'Sobrevivência ondas', 'como FPS; entre ondas respira e reabastece', 'vida a zero termina; sobreviver ondas é o objetivo', ['vida', 'arma+munições', 'onda + inimigos restantes'], ['taça', 'moedas', 'placar de futebol'], 'como FPS', 'como FPS + portão das ondas a abrir', 'reabastecimento munições/vida entre ondas', '1ª pessoa'),
  R('fighting', 'Luta 1v1', 'avançar/recuar frente a frente, saltar, agachar; nunca correr livre pelo mapa', 'KO ou mais vida aos 60s ganha a ronda; melhor de 3', ['duas barras de vida', 'ronda/vitórias', 'tempo'], ['munições', 'espectador', 'GPS', 'moedas'], 'mover · soco · pontapé · defender · saltar · agachar', 'murro/pontapé/defesa, KO tomba por ronda', 'ringue com lona/cordas/postes', 'lateral, os dois em quadro'),
  R('sports', 'Futebol/penáltis', 'correr com/sem bola, sprint curto; bola com física rola e ressalta', 'placar no apito decide; penáltis contam golos/tentativas; ninguém morre', ['placar', 'relógio'], ['vida', 'munições', 'armas', 'moedas'], 'correr · passar · chutar · defender; penálti: apontar+rematar', 'chutar/passar, guarda-redes defende, equipa comemora no apito', 'balizas com redes, bola, bandeiras; penálti: marca+meia-lua', 'atrás/lado elevado, bola e baliza visíveis'),
  R('fishing', 'Pesca', 'andar devagar no cais; lançar, esperar, recolher na mordida', 'sem derrota dura: falhar a mordida perde o peixe; contador soma', ['peixes apanhados'], ['vida', 'munições', 'minimapa', 'inimigos'], 'mover no cais · lançar · recolher', 'lançar cana, bóia mexe, peixe salta ao apanhar', 'cana, bóia, balde, barco, peixes', 'atrás/lado, água e bóia visíveis'),
  R('endless', 'Endless/Subway', 'corre sozinho para a frente e acelera com a distância; 3 faixas, mudar/saltar/rolar', 'bater de frente em comboio/barreira = fim imediato (sem barra de vida); roçar de lado = tropeçar, 2.º tropeção seguido apanha', ['distância/pontos', 'moedas', 'multiplicador', 'power-up com tempo'], ['barra de vida', 'munições', 'mira', 'equipas'], 'deslizar ◀ ▶ faixa · ▲ saltar · ▼ rolar (no ar cai rápido)', 'correr sincronizado com a velocidade, saltar, rolar, tropeçar, bater', 'moedas em linhas/arcos, íman, jetpack, super salto, prancha, multiplicador', 'atrás, 3 faixas e obstáculos a tempo'),
  R('racing', 'Kart/corrida', 'acelerar/travar/virar com inércia; bater abranda, não mata', 'voltas e tempo decidem; pódio no fim', ['volta/tempo', 'posição', 'minimapa pequeno'], ['vida', 'munições', 'inventário'], 'acelerar · travar · virar · turbo', 'rodas viram, derrape leve, comemoração no pódio', 'pista com kerbs, checkpoints, cones, meta', 'atrás do veículo'),
  R('platform', 'Plataformas', 'mover e saltar com gravidade; cair volta ao checkpoint', 'chegar à meta vence; cair custa checkpoint/vida conforme variante', ['estrelas/pontos', 'vidas se a variante tiver'], ['munições', 'equipas', 'GPS'], 'mover · saltar · agachar', 'saltar, aterrar, bandeira da meta', 'plataformas, escadas/rampas, estrelas, checkpoint', 'atrás/lado a seguir'),
  R('sandbox', 'Sandbox voxel', 'andar/saltar entre blocos; colocar/remover com alcance curto', 'criativo sem derrota; sobrevivência: vida a zero volta à base', ['inventário/hotbar de blocos', 'vida só em sobrevivência'], ['placar', 'munições', 'kill feed', 'moedas endless'], 'mover · saltar · colocar · remover · usar', 'braço coloca/remove, monstro tomba se existir', 'blocos, base/castelo, crafting, baú, tocha', '3ª pessoa atrás'),
  R('city', 'Cidade viva', 'andar pelos passeios, sprint, entrar/conduzir/sair do carro; carros param no vermelho', 'sem derrota dura por defeito; bater abranda', ['minimapa'], ['vida', 'munições', 'placar', 'kill feed'], 'mover · sprint · entrar/sair · conduzir · buzinar', 'peões andam, carros travam, semáforos mudam', 'lojas nomeadas, semáforos, carros NPC, peões, comboio elevado', '3ª pessoa atrás'),
  R('adventure', 'Aventura/RPG', 'explorar a andar/correr, interagir, saltar', 'missões cumpridas avançam; vida a zero volta a ponto seguro', ['vida', 'missão/objetivo', 'inventário'], ['kill feed', 'faixas endless', 'placar'], 'mover · interagir · saltar', 'falar, apanhar, comemorar missão', 'NPCs, casas, itens de missão', '3ª pessoa atrás'),
  R('puzzle', 'Labirinto/puzzle', 'andar devagar, pensar, interagir com chaves/portas', 'sair do labirinto vence; tempo só se ligado', ['chaves', 'tempo se ligado'], ['vida', 'munições', 'equipas'], 'mover · interagir', 'porta abre, chave brilha', 'chaves, portas, saída', 'topo/atrás'),
  R('horror', 'Terror', 'andar devagar, correr gasta fôlego e faz ruído, agachar furtivo; lanterna aponta à frente', 'escapar/fugir vence; monstro apanhar perde; câmaras: 3 flashes certos afugentam, chegar ao posto apanha', ['bateria da lanterna', 'chaves/objetivo', 'sanidade/fôlego discreto'], ['munições', 'placar', 'moedas', 'kill feed'], 'mover · lanterna/flash · recolher/abrir · correr · agachar; câmaras: alternar+flash', 'susto pontual, monstro salta da parede, luz atordoa', 'lanterna, chaves, saída trancada, monitores das salas', 'atrás/1ª pessoa; posto fixo nas câmaras'),
  R('tower', 'Tower defense', 'jogador não anda: coloca/melhorar/vende torres; monstros seguem o caminho', 'sobreviver às ondas vence; base a zero perde; monstro que passa tira vida à base', ['moedas', 'vidas da base', 'onda'], ['vida do jogador', 'munições na mão', 'placar'], 'tocar colocar · melhorar · vender · iniciar onda', 'torres disparam, gelo abranda, monstros tombam', 'torres rápida/forte/gelo, caminho, base, portão', 'topo inclinada, caminho inteiro visível'),
  R('hide', 'Esconde-esconde', 'mover devagar disfarçado; quieto passa despercebido; trocar de objeto tem recarga', 'sobreviver ao tempo escondido vence; caçador apanhar perde', ['tempo', 'estado escondido/detetado'], ['vida', 'munições', 'placar'], 'mover · transformar (tocar objeto) · ficar quieto', 'transformar forma/cor, caçador procura', 'cadeira/vaso/caixa/candeeiro/planta/barril transformáveis', '3ª pessoa, forma de objeto visível'),
];
export function genreRuleFor(genre: string): GenreRule | null {
  const g = String(genre || '').toLowerCase();
  return GENRE_RULES.find((r) => r.genre === g)
    || (g.startsWith('endless') ? GENRE_RULES.find((r) => r.genre === 'endless')! : null)
    || (g.includes('sandbox') ? GENRE_RULES.find((r) => r.genre === 'sandbox')! : null)
    || (g === 'survival-waves' ? GENRE_RULES.find((r) => r.genre === 'survival')! : null);
}
/** Linha de conhecimento para blueprint/validação IA: o que este estilo tem de ter. */
export function genreRuleNote(genre: string): string {
  const r = genreRuleFor(genre); if (!r) return '';
  const learned = loadGenreRuleCorrections(r.genre);
  return `📚 Regras aprendidas de ${r.label}: movimento — ${r.movement}. Ganha/perde — ${r.winLose}. HUD sim: ${r.hudOn.join(', ')}; HUD não: ${r.hudOff.join(', ')}. Controlos: ${r.controls}. Animações: ${r.animations}. Acessórios: ${r.accessories}. Câmara: ${r.camera}.${learned.length ? ` Correções do teu feedback que mandam: ${learned.join(' | ')}.` : ''}`;
}
// Aprendizagem permanente: Fixe confirma, Não fixe guarda a correção.
const KEY = 'sm_genre_rule_corrections_v319';
interface Correction { genre: string; note: string; confirmed: boolean; at: number }
function loadAll(): Correction[] {
  try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.genre) : []; } catch { return []; }
}
export function loadGenreRuleCorrections(genre: string): string[] {
  return loadAll().filter((c) => c.genre === genre && !c.confirmed).map((c) => c.note).slice(0, 4);
}
export function applyFeedbackToGenreRules(vote: 'up' | 'down', genre: string, note = ''): string {
  const r = genreRuleFor(genre); if (!r) return '';
  const clean = note.trim().slice(0, 200);
  const list = loadAll().filter((c) => !(c.genre === r.genre && c.note === clean));
  if (vote === 'up') {
    list.unshift({ genre: r.genre, note: clean || 'regras confirmadas', confirmed: true, at: Date.now() });
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 40))); } catch { /* quota */ }
    return `📚 Regras de ${r.label} confirmadas pelo teu «Fixe» — nas próximas criações deste estilo já sei o que tem de ter, sem perguntar.`;
  }
  if (!clean) return '';
  list.unshift({ genre: r.genre, note: clean, confirmed: false, at: Date.now() });
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 40))); } catch { /* quota */ }
  return `📚 Correção de regra aprendida para ${r.label}: “${clean}” — manda nas próximas criações deste estilo.`;
}
export function validateGenreRules(): boolean {
  const endless = genreRuleFor('endless')!;
  return GENRE_RULES.length === 15
    && endless.hudOff.includes('barra de vida') && endless.winLose.includes('fim imediato') && endless.winLose.includes('tropeçar')
    && genreRuleFor('sports')!.winLose.includes('ninguém morre')
    && genreRuleFor('tower')!.hudOn.includes('vidas da base')
    && genreRuleNote('fps').includes('hotbar 1–7')
    && GENRE_RULES.every((r) => r.movement && r.winLose && r.hudOn.length && r.hudOff.length && r.controls && r.animations && r.accessories && r.camera);
}
