// analise-desportiva-v469: resultados/estatísticas só com fonte real
// (pesquisa web existente da app) — nunca inventar resultados. Futebol:
// probabilidade/tendência a partir de séries com padrão (forma, golos),
// nunca certeza. Casino/roleta/cartas: sorte independente, não dá para
// prever e não se criam sistemas de aposta.
import type { WebSource } from '../types/spaceMemory';
import { extractSeries, localForecast } from './forecastV469';

export const SPORTS_V469 = 'analise-desportiva-v469';

export interface SportsRequest {
  kind: 'casino' | 'desporto';
  query: string;
  series: number[];
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const CASINO = /\b(roleta|blackjack|bacara|baccarat|fantan|fan tan|slot|slots|casino|betano|aposta|apostas|apostar)\b|sistema\s+de\s+aposta|prever\s+(a\s+)?(roleta|cartas)|cartas?\s+(do\s+)?casino/;
const SPORTS = /\b(resultado|resultados|estatistica|estatisticas|classificacao|forma\s+recente|ultimos\s+jogos|golos|futebol|equipa|equipas|jogo|jogos|confronto|quem\s+ganha|probabilidade)\b/;

export function parseSportsRequest(text: string): SportsRequest | null {
  const t = norm(text || '');
  if (CASINO.test(t)) return { kind: 'casino', query: text.trim(), series: [] };
  if (!SPORTS.test(t)) return null;
  // Série com padrão (ex.: golos nos últimos jogos) só se vierem números.
  const series = extractSeries(text).filter((n) => n >= 0 && n <= 30).slice(-20);
  return { kind: 'desporto', query: text.trim().slice(0, 200), series: series.length >= 3 ? series : [] };
}

export const CASINO_HONEST_REPLY =
  '🎲 Nisso tenho de ser honesto contigo: roleta, cartas e slots são **sorte independente** — cada jogada não depende das anteriores, por isso **não dá para prever** o próximo resultado, nem com TimesFM nem com outro modelo. Não crio sistemas de aposta porque nenhum muda a média a teu favor; quem promete isso está a vender ilusão.\n\nO que posso fazer: explicar probabilidades e regras, ou simular em modo demo para veres a matemática. E em desporto com padrão (forma, golos de uma equipa) aí sim, analiso tendência — sempre probabilidade, nunca certeza.';

/** Monta a resposta SÓ com o que as fontes dizem. Sem fontes, diz que
 *  não encontrou e não inventa resultado nenhum. */
export function formatSportsReply(req: SportsRequest, sources: WebSource[], note?: string): string {
  if (!sources.length) {
    return `🏟️ Não encontrei fonte fiável para isso agora${note ? ` (${note})` : ''} — e **não invento resultados**.\n\nDiz-me a equipa, a competição e a data (ex.: «resultados recentes do Benfica na Liga») e pesquiso outra vez. Se tiveres os números (ex.: golos nos últimos 6 jogos: 2, 1, 3, 0, 2, 2), analiso a tendência contigo.`;
  }
  const lines = sources.slice(0, 5).map((s, i) =>
    `${i + 1}. **${s.title}**${s.snippet ? `\n   ${s.snippet.slice(0, 280)}` : ''}\n   Fonte: ${s.url}${s.date ? ` · ${s.date}` : ''}`);
  let trend = '';
  if (req.series.length >= 3) {
    const next = localForecast(req.series, 1)[0];
    trend = `\n\n📈 Tendência da série que deste (${req.series.join(', ')}): próximo valor provável ≈ **${next.value.toLocaleString('pt-PT', { maximumFractionDigits: 1 })}** (intervalo ${Math.max(0, next.low ?? 0).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}–${(next.high ?? next.value).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}). Isto é probabilidade a partir do padrão, **nunca certeza** — lesões, adversário e sorte do jogo mudam tudo.`;
  }
  return `🏟️ **Dados reais com fonte** (só afirmo o que está nas fontes):\n\n${lines.join('\n\n')}${trend}\n\nSe alguma fonte estiver desatualizada, abre o link e confirma a data antes de confiar.`;
}

export const CASINO_STUDY_REPLY =
  '🎲 Estudar sim, prometer previsão não. Roleta, bacará, fantan, cartas e slots são **sorte independente**: cada jogada não depende das anteriores e a casa tem sempre uma pequena vantagem matemática (margem da casa).\n\nEstratégias conhecidas (dobrar após perder, apostar sempre no mesmo, seguir padrões da foto/histórico) mudam o ritmo e o tamanho das oscilações, mas **não mudam a média** — a longo prazo a margem da casa ganha. Nada garantido, nunca.\n\nSe quiseres, analiso contigo as probabilidades exatas de cada aposta e simulo em modo demo (sem dinheiro real) para veres a matemática a funcionar.';

export type SportsSearchFn = (query: string) => Promise<{ sources: WebSource[]; note?: string }>;

export async function sportsReply(req: SportsRequest, search: SportsSearchFn): Promise<{ content: string; providerLabel: string }> {
  if (req.kind === 'casino') {
    const study = /estrategia|estudar|como funciona|probabilidade|vantagem|margem/i.test(req.query);
    return { content: study ? CASINO_STUDY_REPLY : CASINO_HONEST_REPLY, providerLabel: 'Análise · sorte independente v469' };
  }
  const { sources, note } = await search(`${req.query} resultados recentes estatísticas`);
  return {
    content: formatSportsReply(req, sources, note),
    providerLabel: sources.length ? 'Análise desportiva · com fonte v469' : 'Análise desportiva · sem fonte v469',
  };
}

export function validateSportsV469(): boolean {
  const casino = parseSportsRequest('prevê a roleta: saiu 7, 7, 7, qual é o próximo número?');
  const sistema = parseSportsRequest('cria um sistema de aposta para blackjack');
  const futebol = parseSportsRequest('resultados recentes do Benfica e forma da equipa');
  const golos = parseSportsRequest('tendência de golos da equipa: 2, 1, 3, 0, 2, 2');
  const saudacao = parseSportsRequest('Oii, está tudo bem?');
  const semFonte = formatSportsReply(
    { kind: 'desporto', query: 'resultado do jogo', series: [] }, []);
  const comFonte = formatSportsReply(
    { kind: 'desporto', query: 'x', series: [2, 1, 3, 0, 2, 2] },
    [{ title: 'Benfica vence', url: 'https://example.com/jogo', snippet: 'Resultado registado na fonte.', date: '22/12/2026', origin: 'Web' } as WebSource]);
  return casino?.kind === 'casino' && sistema?.kind === 'casino'
    && futebol?.kind === 'desporto' && golos?.kind === 'desporto' && golos.series.length === 6
    && saudacao === null
    && CASINO_HONEST_REPLY.includes('sorte independente')
    && CASINO_HONEST_REPLY.includes('não dá para prever')
    && CASINO_HONEST_REPLY.includes('Não crio sistemas de aposta')
    // Sem fonte: proibido afirmar resultado — só pede dados.
    && semFonte.includes('não invento resultados')
    && parseSportsRequest('estratégia de fantan, como funciona?')?.kind === 'casino'
    && CASINO_STUDY_REPLY.includes('Nada garantido')
    && !/\b\d+\s*[-–x]\s*\d+\b/.test(semFonte)
    && comFonte.includes('https://example.com/jogo')
    && comFonte.includes('nunca certeza');
}
