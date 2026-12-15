// editor-recolorir-camada-v160: pintar/recolorir SÓ a camada selecionada
// (ex.: carro recortado castanho -> vermelho), preservando luz, sombra,
// brilhos e transparência. Não é pintura chapada: a luminância original
// continua a mandar, por isso o objeto mantém volume.
export interface Rgb { r: number; g: number; b: number }

export function hexToRgbLocal(hex: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return { r: 220, g: 38, b: 38 };
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) { const v = Math.round(l * 255); return { r: v, g: v, b: v }; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    let tt = t; if (tt < 0) tt += 1; if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return { r: Math.round(f(h + 1 / 3) * 255), g: Math.round(f(h) * 255), b: Math.round(f(h - 1 / 3) * 255) };
}

/**
 * Recolore píxeis no lugar. strength 0..1 (intensidade da pintura).
 * - Matiz passa para a cor alvo; saturação sobe para a do alvo (carro
 *   prateado/cinzento também ganha cor), mas vidros/pneus muito escuros e
 *   brilhos quase brancos são protegidos (menos tinta) para não ficar falso.
 * - Alfa nunca muda: o recorte continua exatamente o mesmo.
 */
export function recolorPixels(data: Uint8ClampedArray, targetHex: string, strength = 0.85): number {
  const t = hexToRgbLocal(targetHex);
  const [th, ts] = rgbToHsl(t.r, t.g, t.b);
  const k = Math.max(0, Math.min(1, strength));
  let changed = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const [h, s, l] = rgbToHsl(r, g, b);
    // Proteção: quase preto (pneus/sombras profundas) e quase branco
    // (brilhos/vidros) recebem pouca tinta.
    const protect = l < 0.07 ? 0.25 : l > 0.93 ? 0.3 : l < 0.14 || l > 0.86 ? 0.65 : 1;
    const mix = k * protect;
    if (mix <= 0.01) continue;
    // Matiz pelo caminho mais curto; saturação alvo com mínimo para
    // objetos neutros (prata/cinzento) ganharem a cor pedida.
    let dh = th - h; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
    const nh = h + dh * mix;
    const targetSat = Math.min(0.78, Math.max(ts, 0.5));
    const ns = s + (Math.max(s, targetSat) - s) * mix;
    const out = hslToRgb(nh, Math.min(1, ns), l);
    data[i] = Math.round(r + (out.r - r) * Math.min(1, mix + 0.25));
    data[i + 1] = Math.round(g + (out.g - g) * Math.min(1, mix + 0.25));
    data[i + 2] = Math.round(b + (out.b - b) * Math.min(1, mix + 0.25));
    changed++;
  }
  return changed;
}

const cache = new Map<string, Promise<string>>();

/** Versão recolorida de um dataUrl (cacheada; original nunca é tocado). */
export function recolorDataUrl(dataUrl: string, targetHex: string, strength = 0.85): Promise<string> {
  const qStrength = Math.round(strength * 20) / 20; // editor-render-sem-travar-v164
  const key = `${targetHex}|${qStrength.toFixed(2)}|${dataUrl.length}|${dataUrl.slice(0, 64)}|${dataUrl.slice(-32)}`;
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); return hit; } // LRU: uso renova
  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 1024; // editor-render-sem-travar-v164: leve no telemóvel
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = c.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const px = ctx.getImageData(0, 0, c.width, c.height);
        recolorPixels(px.data, targetHex, qStrength);
        ctx.putImageData(px, 0, 0);
        resolve(c.toDataURL('image/png'));
      } catch { resolve(dataUrl); }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
  cache.set(key, job);
  while (cache.size > 24) { const first = cache.keys().next().value; if (!first) break; cache.delete(first); }
  return job;
}

export const RECOLOR_PRESETS: { label: string; hex: string }[] = [
  { label: '🔴 Vermelho', hex: '#dc2626' },
  { label: '🔵 Azul', hex: '#2563eb' },
  { label: '🟢 Verde', hex: '#16a34a' },
  { label: '🟡 Amarelo', hex: '#eab308' },
  { label: '🟠 Laranja', hex: '#ea580c' },
  { label: '🟣 Roxo', hex: '#9333ea' },
  { label: '🩷 Rosa', hex: '#ec4899' },
  { label: '🩵 Turquesa', hex: '#06b6d4' },
  { label: '🟤 Castanho', hex: '#92400e' },
  { label: '⚫ Preto', hex: '#18181b' },
  { label: '⚪ Branco', hex: '#f8fafc' },
  { label: '🥇 Dourado', hex: '#d4a017' },
];

const COLOR_WORDS: [RegExp, string, string][] = [
  [/vermelh/, '#dc2626', 'vermelho'], [/azul/, '#2563eb', 'azul'],
  [/verde/, '#16a34a', 'verde'], [/amarel/, '#eab308', 'amarelo'],
  [/laranja/, '#ea580c', 'laranja'], [/roxo|violeta/, '#9333ea', 'roxo'],
  [/rosa/, '#ec4899', 'rosa'], [/turquesa|ciano/, '#06b6d4', 'turquesa'],
  [/castanh|marrom/, '#92400e', 'castanho'], [/preto|negro/, '#18181b', 'preto'],
  [/branco/, '#f8fafc', 'branco'], [/dourad|ouro/, '#d4a017', 'dourado'],
  [/pratead|prata|cinzent/, '#9ca3af', 'prateado'],
];

/** "pinta o carro de vermelho" / "mudar a cor para azul" -> cor alvo. */
export function parseRecolorPrompt(text: string): { hex: string; label: string } | null {
  const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!/(pinta|pintar|mudar|muda|trocar|troca|cor|recolor|tingir|tinge)/.test(t)) return null;
  if (/preto e branco|monocrom/.test(t)) return null; // isso é filtro, não pintura
  for (const [re, hex, label] of COLOR_WORDS) if (re.test(t)) return { hex, label };
  return null;
}
export const layerRecolorVersion = 'editor-recolorir-camada-v160';
