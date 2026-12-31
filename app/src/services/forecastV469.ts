// previsao-timesfm-v469: ferramenta especializada de previsão de séries
// (vendas, notas, gastos, quota…). TimesFM (Google Research) corre no
// servidor Render via POST /forecast quando estiver ligado; sem servidor
// a responder, cálculo local simples CLARAMENTE rotulado — nunca fingir
// que a estimativa local é TimesFM. Sem histórico não inventa futuro.
import type { AppSettings } from '../types/spaceMemory';
import { renderHeaders } from './renderAuth';

export const FORECAST_V469 = 'previsao-timesfm-v469';
export const LOCAL_FORECAST_LABEL = 'estimativa simples local — TimesFM ainda não ligado no servidor';

export interface ForecastRequest { series: number[]; horizon: number; unit: string; needsData: boolean }
export interface ForecastPoint { value: number; low?: number; high?: number }
export interface ForecastResult { points: ForecastPoint[]; source: 'timesfm' | 'local'; label: string }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const INTENT = /\b(preve|prever|previsao|previsoes|tendencia|forecast|projecao|projecta|projeta)\b|proxim[oa]s?\s+(mes|meses|semana|semanas|dia|dias|ano|anos|valores|pontos|passos)\b|estima(r)?\s+(os\s+)?proxim|(estima(r)?|preve|projeta)\s+mais\s+\d{1,2}\s+(valores|pontos|passos|dias|semanas|meses)\b|vai\s+(subir|descer|aumentar|diminuir|vender)\b|continua(r)?\s+(a\s+)?(serie|sequencia)\b|proxim[oa]\s+(valor|numero|ponto)\b|(valor|numero|ponto)\s+seguinte\b|seguinte\s+(valor|numero|ponto)\b/;

/** Extrai números pt-PT: «10, 12, 14» lista; «1.234,56» decimal;
 *  «12,5» decimal quando isolado por espaços. */
export function extractSeries(text: string): number[] {
  const cleaned = text.replace(/(\d)\.(\d{3})(?=[,;\s]|$)/g, '$1$2');
  const out: number[] = [];
  for (const tok of cleaned.split(/[\s;]+/)) {
    if (!tok) continue;
    const parts = tok.split(',');
    if (parts.length > 2 && parts.every((p) => /^-?\d+(\.\d+)?$/.test(p))) {
      parts.forEach((p) => out.push(Number(p)));
    } else {
      const m = tok.match(/-?\d+(?:[.,]\d+)?/);
      if (m) out.push(Number(m[0].replace(',', '.')));
    }
  }
  return out.filter((n) => Number.isFinite(n));
}

export function parseForecastRequest(text: string): ForecastRequest | null {
  const t = norm(text);
  if (!INTENT.test(t)) return null;
  let horizon = 3;
  let masked = text;
  const hm = t.match(/proxim[oa]s?\s+(\d{1,2})(?:\s+(dias|semanas|meses|anos|pontos|valores|passos))?\s*[:\-]/) || t.match(/proxim[oa]s?\s+(\d{1,2})\s+(dias|semanas|meses|anos|pontos|valores|passos)/);
  const mais = !hm && t.match(/\bmais\s+(\d{1,2})\s+(valores|pontos|passos|dias|semanas|meses)\b/);
  const passos = !hm && !mais && t.match(/\b(\d{1,2})\s+passos\b/);
  if (hm) {
    horizon = Math.max(1, Math.min(24, Number(hm[1])));
    masked = text.replace(new RegExp(`(próxim[oa]s?|proxim[oa]s?)\\s+${hm[1]}(\\s+\\w+)?`, 'i'), ' ');
  } else if (mais) {
    horizon = Math.max(1, Math.min(24, Number(mais[1])));
    masked = text.replace(new RegExp(`\\bmais\\s+${mais[1]}\\s+\\w+`, 'i'), ' ');
  } else if (passos) {
    horizon = Math.max(1, Math.min(24, Number(passos[1])));
    masked = text.replace(new RegExp(`\\b${passos[1]}\\s+passos\\b`, 'i'), ' ');
  } else if (/proxim[oa]\s+(mes|semana|dia|ano|valor|numero|ponto)\b|(valor|numero|ponto)\s+seguinte\b/.test(t)) horizon = 1;
  const series = extractSeries(masked).slice(-512);
  const unit = /€|euros?\b/.test(t) ? ' €' : /%|por cento/.test(t) ? '%' : '';
  return { series, horizon, unit, needsData: series.length < 3 };
}

/** Fallback honesto: regressão linear + média móvel dos últimos 3,
 *  intervalo ≈80% pelos resíduos. Não é TimesFM e diz-se que não é. */
export function localForecast(series: number[], horizon: number): ForecastPoint[] {
  const n = series.length;
  const xs = series.map((_, i) => i);
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = series.reduce((a, b) => a + b, 0) / n;
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0) || 1;
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (series[i] - my), 0) / den;
  const intercept = my - slope * mx;
  const ma = series.slice(-3).reduce((a, b) => a + b, 0) / Math.min(3, n);
  const resid = Math.sqrt(series.reduce((a, y, i) => a + (y - (intercept + slope * i)) ** 2, 0) / Math.max(1, n - 2));
  // Série monótona: âncora no último valor (a média dos últimos 3
  // arrastava a previsão para trás: 10,12,15,19 previa só ≈20,2).
  // Com ruído, mantém a média móvel. Aceleração consistente (2ªs
  // diferenças todas do mesmo sinal) entra amortecida — nunca a
  // extrapolação quadrática cheia, que explode — e alarga o intervalo.
  const diffs = series.slice(1).map((y, i) => y - series[i]);
  const monotone = diffs.every((d) => d >= 0) || diffs.every((d) => d <= 0);
  const anchor = monotone ? series[n - 1] : ma;
  const second = diffs.slice(1).map((d, i) => d - diffs[i]).slice(-3);
  const consistentAccel = second.length > 0
    && (second.every((d) => d > 0) || second.every((d) => d < 0));
  const accel = consistentAccel
    ? (second.reduce((a, b) => a + b, 0) / second.length) * (n / (n + 2))
    : 0;
  return Array.from({ length: horizon }, (_, k) => {
    const i = n + k;
    const step = k + 1;
    const accelAdj = Math.max(-2 * Math.abs(slope) * step,
      Math.min(2 * Math.abs(slope) * step, 0.5 * accel * step * (step + 1)));
    const value = 0.6 * (intercept + slope * i) + 0.4 * (anchor + slope * step) + accelAdj;
    // Intervalo nunca zero: serie perfeita no passado nao e certeza
    // no futuro — piso heuristico de 3% do valor, rotulado estimativa.
    const band = Math.max(1.28 * resid, Math.abs(value) * 0.03) * Math.sqrt(step)
      + Math.abs(accelAdj) * 0.5;
    return { value, low: value - band, high: value + band };
  });
}

async function serverForecast(settings: AppSettings, req: ForecastRequest): Promise<ForecastResult | null> {
  const base = settings.renderApiUrl?.trim().replace(/\/$/, '');
  if (!base || !settings.renderToken?.trim()) return null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 45000);
    const res = await fetch(`${base}/forecast`, {
      method: 'POST', signal: ctl.signal,
      headers: renderHeaders(settings, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ series: req.series, horizon: req.horizon }),
    }).finally(() => clearTimeout(timer));
    if (!res.ok) return null;
    const data = await res.json().catch(() => null) as
      { model?: string; forecast?: number[]; low?: number[]; high?: number[] } | null;
    if (!data || !Array.isArray(data.forecast) || data.forecast.length < req.horizon
      || !data.forecast.every((v) => Number.isFinite(v))) return null;
    const isTimesfm = /timesfm/i.test(String(data.model || ''));
    return {
      source: isTimesfm ? 'timesfm' : 'local',
      label: isTimesfm ? `TimesFM (${data.model}) no servidor` : LOCAL_FORECAST_LABEL,
      points: data.forecast.slice(0, req.horizon).map((value, i) => ({
        value,
        low: Number.isFinite(data.low?.[i]) ? data.low![i] : undefined,
        high: Number.isFinite(data.high?.[i]) ? data.high![i] : undefined,
      })),
    };
  } catch { return null; }
}

const fmt = (v: number, unit: string) =>
  `${v.toLocaleString('pt-PT', { maximumFractionDigits: Math.abs(v) < 10 ? 2 : 1 })}${unit}`;

export async function forecastReply(settings: AppSettings, req: ForecastRequest): Promise<{ content: string; providerLabel: string }> {
  if (req.needsData) {
    return {
      providerLabel: 'Previsão · faltam dados v469',
      content: '📈 Para prever preciso do histórico — sem números não invento o futuro.\n\nCola os valores por ordem, do mais antigo para o mais recente. Exemplo:\n«prevê os próximos 3 meses: 120, 135, 128, 150, 162, 158»\n\nServe para vendas, notas, gastos, treinos ou uso de quota. Quanto mais histórico, melhor a previsão.',
    };
  }
  const result = (await serverForecast(settings, req))
    ?? { source: 'local' as const, label: LOCAL_FORECAST_LABEL, points: localForecast(req.series, req.horizon) };
  const last = req.series[req.series.length - 1];
  const first = result.points[0].value;
  const pct = last !== 0 ? ((first - last) / Math.abs(last)) * 100 : 0;
  const trend = Math.abs(pct) < 1 ? 'estável' : pct > 0 ? `a subir (≈${fmt(Math.abs(pct), '%')} no próximo ponto)` : `a descer (≈${fmt(Math.abs(pct), '%')} no próximo ponto)`;
  const max = Math.max(...req.series.slice(-6), ...result.points.map((p) => p.high ?? p.value), 1);
  const bar = (v: number) => '█'.repeat(Math.max(1, Math.round((Math.max(0, v) / max) * 14)));
  const rows = result.points.map((p, i) =>
    `| +${i + 1} | **${fmt(p.value, req.unit)}** | ${p.low !== undefined && p.high !== undefined ? `${fmt(p.low, req.unit)} – ${fmt(p.high, req.unit)}` : '—'} | ${bar(p.value)} |`).join('\n');
  return {
    providerLabel: result.source === 'timesfm' ? 'Previsão · TimesFM v469' : 'Previsão · estimativa local v469',
    content: `📈 **Previsão** a partir de ${req.series.length} valores (último: ${fmt(last, req.unit)}) — tendência ${trend}.\n\n| Ponto | Previsão | Intervalo provável | |\n|---|---|---|---|\n${rows}\n\nFonte: ${result.label}. É uma estimativa a partir do histórico, não uma certeza — acontecimentos novos mudam o resultado.`,
  };
}

export function validateForecastV469(): boolean {
  const vendas = parseForecastRequest('prevê os próximos 3 meses: 120, 135, 128, 150, 162, 158');
  const semDados = parseForecastRequest('faz uma previsão das minhas vendas');
  const saudacao = parseForecastRequest('Oii, está tudo bem?');
  const conversa = parseForecastRequest('tenho 27 anos e 2 telemóveis');
  const negativos = parseForecastRequest('prevê os próximos 2: -5, -3, -4');
  const estima = parseForecastRequest('estima os próximos 4 valores: 10, 20, 30, 40');
  const passos = parseForecastRequest('prevê 2 passos: 5; 7; 9');
  const mais = parseForecastRequest('estima mais 2 valores: 4; 6; 8');
  const continua = parseForecastRequest('continua a série 20, 18, 16 com mais 2 valores');
  const proximoValor = parseForecastRequest('com os números 100, 90, 81, qual é o próximo valor?');
  const perfeita = localForecast([10, 20, 30, 40], 2);
  const local = localForecast([10, 12, 14, 16, 18], 3);
  const acelera = localForecast([10, 12, 15, 19], 3);
  const tendencia = parseForecastRequest('para onde vai esta tendência: 5, 6, 8, 11, 15?');
  const seguinte = parseForecastRequest('estima o valor seguinte desta sequência: 50, 48, 45, 41');
  const seguintePts = seguinte ? localForecast(seguinte.series, seguinte.horizon) : [];
  return !!vendas && !vendas.needsData && vendas.horizon === 3
    && JSON.stringify(vendas.series) === JSON.stringify([120, 135, 128, 150, 162, 158])
    && !!negativos && negativos.horizon === 2 && JSON.stringify(negativos.series) === JSON.stringify([-5, -3, -4])
    && !!estima && estima.horizon === 4 && JSON.stringify(estima.series) === JSON.stringify([10, 20, 30, 40])
    && !!passos && passos.horizon === 2 && JSON.stringify(passos.series) === JSON.stringify([5, 7, 9])
    && !!mais && mais.horizon === 2 && JSON.stringify(mais.series) === JSON.stringify([4, 6, 8])
    && !!continua && continua.horizon === 2 && JSON.stringify(continua.series) === JSON.stringify([20, 18, 16])
    && !!proximoValor && proximoValor.horizon === 1 && JSON.stringify(proximoValor.series) === JSON.stringify([100, 90, 81])
    && perfeita.every((p) => (p.high ?? 0) > (p.low ?? 0))
    && !!semDados && semDados.needsData
    && saudacao === null && conversa === null
    && local.length === 3 && local[0].value > 18 && local[2].value > local[0].value
    && acelera[0].value > 21 && acelera[2].value > acelera[0].value
    && (acelera[0].high ?? 0) - (acelera[0].low ?? 0) > 2
    && !!tendencia && JSON.stringify(tendencia.series) === JSON.stringify([5, 6, 8, 11, 15])
    && !!seguinte && seguinte.horizon === 1 && JSON.stringify(seguinte.series) === JSON.stringify([50, 48, 45, 41])
    && seguintePts.length === 1 && seguintePts[0].value < 41 && seguintePts[0].value > 30
    && (local[0].low ?? 0) <= local[0].value && (local[0].high ?? 0) >= local[0].value
    && LOCAL_FORECAST_LABEL.includes('TimesFM ainda não ligado');
}
