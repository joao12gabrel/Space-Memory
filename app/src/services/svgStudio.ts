import { EditorLayer } from '../types/spaceMemory';

// v139 sem-imagem-programada: este módulo só trabalha sobre imagens reais
// (decompor/detetar objetos e importar SVG do utilizador). A geração de
// stickers/objetos por código foi removida a pedido do João.
export function svgToDataUrl(svg: string): string {
  const encoded = encodeURIComponent(svg).replace(/'/g, '%27').replace(/"/g, '%22');
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

interface PaletteColor { r: number; g: number; b: number; hex: string }
function buildMedianCutPalette(px: Uint8ClampedArray, count: number): PaletteColor[] {
  type Pt = [number, number, number];
  const samples: Pt[] = [];
  const total = Math.floor(px.length / 4);
  const step = Math.max(1, Math.floor(total / 12000));
  for (let i = 0; i < total; i += step) {
    const p = i * 4;
    if (px[p + 3] >= 24) samples.push([px[p], px[p + 1], px[p + 2]]);
  }
  if (!samples.length) return [];
  let boxes: Pt[][] = [samples];
  while (boxes.length < count) {
    let bestIdx = -1; let bestRange = -1; let bestCh = 0;
    boxes.forEach((box, idx) => {
      if (box.length < 2) return;
      for (let ch = 0; ch < 3; ch++) {
        let mn = 255; let mx = 0;
        for (const pt of box) { mn = Math.min(mn, pt[ch]); mx = Math.max(mx, pt[ch]); }
        if (mx - mn > bestRange) { bestRange = mx - mn; bestIdx = idx; bestCh = ch; }
      }
    });
    if (bestIdx < 0 || bestRange <= 0) break;
    const box = [...boxes[bestIdx]].sort((a, b) => a[bestCh] - b[bestCh]);
    const mid = Math.floor(box.length / 2);
    boxes.splice(bestIdx, 1, box.slice(0, mid), box.slice(mid));
  }
  return boxes.filter((b) => b.length).map((box) => {
    const avg = [0, 1, 2].map((ch) => Math.round(box.reduce((sum, pt) => sum + pt[ch], 0) / box.length));
    const hex = '#' + avg.map((v) => v.toString(16).padStart(2, '0')).join('');
    return { r: avg[0], g: avg[1], b: avg[2], hex };
  });
}

/**
 * Decompõe uma imagem real (PNG/JPG/Canvas) em camadas raster independentes e editáveis:
 * - 'subject-bg': separa Fundo da Foto + Sujeito Principal (com preenchimento suave atrás do sujeito).
 * - 'color-regions': separa a foto em 5 regiões por cor dominante para editar/recolorir detalhes isolados.
 */
export function decomposeCanvasIntoRealLayers(
  sourceCanvas: HTMLCanvasElement,
  mode: 'subject-bg' | 'color-regions',
  sensitivity = 46
): EditorLayer[] {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const sctx = sourceCanvas.getContext('2d')!;
  const srcData = sctx.getImageData(0, 0, w, h);
  const px = srcData.data;
  const stamp = Date.now();

  if (mode === 'subject-bg') {
    // Amostra cores das bordas para identificar o fundo com flood-fill conectado + distância
    const borderSamples: Array<[number, number, number]> = [];
    const step = 16;
    for (let x = 0; x < w; x += step) {
      const top = x * 4;
      const bot = ((h - 1) * w + x) * 4;
      if (px[top + 3] > 24) borderSamples.push([px[top], px[top + 1], px[top + 2]]);
      if (px[bot + 3] > 24) borderSamples.push([px[bot], px[bot + 1], px[bot + 2]]);
    }
    for (let y = 0; y < h; y += step) {
      const left = y * w * 4;
      const right = (y * w + (w - 1)) * 4;
      if (px[left + 3] > 24) borderSamples.push([px[left], px[left + 1], px[left + 2]]);
      if (px[right + 3] > 24) borderSamples.push([px[right], px[right + 1], px[right + 2]]);
    }

    const tolSq = sensitivity * sensitivity * 3;
    const isBgPixel = new Uint8Array(w * h);

    // Flood-fill BFS pelas bordas para separar fundo contínuo do sujeito central
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let qHead = 0;
    let qTail = 0;

    const matchesBorder = (idx: number): boolean => {
      const p = idx * 4;
      if (px[p + 3] < 24) return true;
      const r = px[p];
      const g = px[p + 1];
      const b = px[p + 2];
      for (let s = 0; s < borderSamples.length; s++) {
        const [sr, sg, sb] = borderSamples[s];
        const d = (r - sr) ** 2 + (g - sg) ** 2 + (b - sb) ** 2;
        if (d <= tolSq) return true;
      }
      return false;
    };

    for (let x = 0; x < w; x++) {
      const top = x;
      const bot = (h - 1) * w + x;
      if (!visited[top] && matchesBorder(top)) {
        visited[top] = 1;
        queue[qTail++] = top;
      }
      if (!visited[bot] && matchesBorder(bot)) {
        visited[bot] = 1;
        queue[qTail++] = bot;
      }
    }
    for (let y = 1; y < h - 1; y++) {
      const left = y * w;
      const right = y * w + (w - 1);
      if (!visited[left] && matchesBorder(left)) {
        visited[left] = 1;
        queue[qTail++] = left;
      }
      if (!visited[right] && matchesBorder(right)) {
        visited[right] = 1;
        queue[qTail++] = right;
      }
    }

    while (qHead < qTail) {
      const curr = queue[qHead++];
      isBgPixel[curr] = 1;
      const cx = curr % w;
      const cy = (curr - cx) / w;
      const cp = curr * 4;

      const neighbors: number[] = [];
      if (cx > 0) neighbors.push(curr - 1);
      if (cx < w - 1) neighbors.push(curr + 1);
      if (cy > 0) neighbors.push(curr - w);
      if (cy < h - 1) neighbors.push(curr + w);

      for (const nb of neighbors) {
        if (visited[nb]) continue;
        const np = nb * 4;
        const localDist =
          (px[np] - px[cp]) ** 2 + (px[np + 1] - px[cp + 1]) ** 2 + (px[np + 2] - px[cp + 2]) ** 2;
        if (localDist <= tolSq * 0.45 || matchesBorder(nb)) {
          visited[nb] = 1;
          queue[qTail++] = nb;
        }
      }
    }

    // Se o flood-fill cobriu menos de 5% ou mais de 96%, usa distância global às bordas + elipse central
    let bgCount = 0;
    for (let i = 0; i < w * h; i++) if (isBgPixel[i]) bgCount++;
    if (bgCount < w * h * 0.05 || bgCount > w * h * 0.96) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const dx = (x - w / 2) / (w * 0.34);
          const dy = (y - h / 2) / (h * 0.38);
          const insideCenter = dx * dx + dy * dy < 1;
          isBgPixel[i] = insideCenter && !matchesBorder(i) ? 0 : matchesBorder(i) ? 1 : 0;
        }
      }
    }

    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = w;
    bgCanvas.height = h;
    const bgCtx = bgCanvas.getContext('2d')!;
    const bgImg = bgCtx.createImageData(w, h);

    const fgCanvas = document.createElement('canvas');
    fgCanvas.width = w;
    fgCanvas.height = h;
    const fgCtx = fgCanvas.getContext('2d')!;
    const fgImg = fgCtx.createImageData(w, h);

    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      if (isBgPixel[i]) {
        bgImg.data[p] = px[p];
        bgImg.data[p + 1] = px[p + 1];
        bgImg.data[p + 2] = px[p + 2];
        bgImg.data[p + 3] = px[p + 3];
      } else {
        fgImg.data[p] = px[p];
        fgImg.data[p + 1] = px[p + 1];
        fgImg.data[p + 2] = px[p + 2];
        fgImg.data[p + 3] = px[p + 3];
        // Deixa o fundo por trás suavemente preenchido com transparência limpa para permitir desfocar/trocar
        bgImg.data[p] = px[p];
        bgImg.data[p + 1] = px[p + 1];
        bgImg.data[p + 2] = px[p + 2];
        bgImg.data[p + 3] = 28;
      }
    }

    bgCtx.putImageData(bgImg, 0, 0);
    fgCtx.putImageData(fgImg, 0, 0);

    return [
      {
        id: `real_bg_${stamp}`,
        name: 'Fundo da foto',
        type: 'image',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
        dataUrl: bgCanvas.toDataURL('image/png'),
        x: Math.round(w / 2),
        y: Math.round(h / 2),
        width: w,
        height: h,
        scale: 1,
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hueRotate: 0,
        blur: 0,
      },
      {
        id: `real_fg_${stamp}`,
        name: 'Sujeito principal (frente)',
        type: 'image',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
        dataUrl: fgCanvas.toDataURL('image/png'),
        x: Math.round(w / 2),
        y: Math.round(h / 2),
        width: w,
        height: h,
        scale: 1,
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hueRotate: 0,
        blur: 0,
      },
    ];
  }

  // Modo 'color-regions': separa em 5 regiões de cor dominante reais e editáveis
  const palette = buildMedianCutPalette(px, 5);
  if (palette.length === 0) return [];

  const regionCanvases = palette.map(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    return { canvas: c, ctx, img: ctx.createImageData(w, h), count: 0 };
  });

  const nearestCache = new Map<number, number>();
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (px[p + 3] < 24) continue;
    const r = px[p];
    const g = px[p + 1];
    const b = px[p + 2];
    const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
    let best = nearestCache.get(key);
    if (best === undefined) {
      let bestDist = Infinity;
      best = 0;
      for (let k = 0; k < palette.length; k++) {
        const c = palette[k];
        const dr = r - c.r;
        const dg = g - c.g;
        const db = b - c.b;
        const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (d < bestDist) {
          bestDist = d;
          best = k;
        }
      }
      nearestCache.set(key, best);
    }

    const reg = regionCanvases[best];
    reg.img.data[p] = r;
    reg.img.data[p + 1] = g;
    reg.img.data[p + 2] = b;
    reg.img.data[p + 3] = px[p + 3];
    reg.count += 1;
  }

  const total = Math.max(1, regionCanvases.reduce((s, r) => s + r.count, 0));
  return regionCanvases
    .map((reg, idx) => ({ reg, pal: palette[idx], idx }))
    .filter((entry) => entry.reg.count > 0)
    .sort((a, b) => b.reg.count - a.reg.count)
    .map((entry, idx) => {
      entry.reg.ctx.putImageData(entry.reg.img, 0, 0);
      const pct = Math.max(1, Math.round((entry.reg.count / total) * 100));
      return {
        id: `real_reg_${stamp}_${idx}`,
        name: `Região ${entry.pal.hex} (${pct}%)`,
        type: 'image' as const,
        visible: true,
        opacity: 1,
        blendMode: 'source-over' as const,
        dataUrl: entry.reg.canvas.toDataURL('image/png'),
        x: Math.round(w / 2),
        y: Math.round(h / 2),
        width: w,
        height: h,
        scale: 1,
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hueRotate: 0,
        blur: 0,
      };
    });
}

/**
 * Converte um ficheiro .SVG importado em camadas editáveis separadas por grupo (<g>).
 */
export function parseImportedSvgToLayers(svgText: string): {
  dataUrl: string;
  layers: EditorLayer[];
} {
  const dataUrl = svgToDataUrl(svgText);
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return { dataUrl, layers: [] };

    const viewBox = svgEl.getAttribute('viewBox') || '0 0 512 512';
    const defs = Array.from(svgEl.querySelectorAll(':scope > defs'))
      .map((d) => d.outerHTML)
      .join('');
    const groups = Array.from(svgEl.querySelectorAll(':scope > g'));
    if (groups.length === 0) return { dataUrl, layers: [] };

    const stamp = Date.now();
    const layers: EditorLayer[] = groups.slice(0, 12).map((g, idx) => {
      const label =
        g.getAttribute('data-layer') ||
        g.getAttribute('id') ||
        `Camada SVG ${idx + 1}`;
      const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="512" height="512">${defs}${g.outerHTML}</svg>`;
      return {
        id: `imp_svg_${stamp}_${idx}`,
        name: label,
        type: 'image',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
        dataUrl: svgToDataUrl(wrapped),
      };
    });

    return { dataUrl, layers };
  } catch {
    return { dataUrl, layers: [] };
  }
}

function describeRgbColorPt(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (r + g + b) / 3;
  const sat = max === 0 ? 0 : (max - min) / max;

  if (sat < 0.16) {
    if (lum < 65) return 'Escuro';
    if (lum > 195) return 'Claro';
    return 'Neutro';
  }
  if (r >= g && r >= b) {
    if (g > 155 && b < 110) return 'Amarelo';
    if (g > 95 && b < 100) return 'Laranja';
    if (b > 135) return 'Rosa/Roxo';
    return 'Vermelho';
  }
  if (g >= r && g >= b) {
    if (b > 160 && r < 110) return 'Ciano';
    return 'Verde';
  }
  if (r > 130 && g < 110) return 'Roxo';
  return 'Azul';
}

function describePositionPt(cx: number, cy: number, w: number, h: number): string {
  const horiz = cx < w * 0.36 ? 'Esq.' : cx > w * 0.64 ? 'Dir.' : 'Centro';
  const vert = cy < h * 0.34 ? 'Topo' : cy > h * 0.68 ? 'Base' : '';
  return vert && horiz === 'Centro' ? vert : vert ? `${vert} ${horiz}` : horiz;
}

export interface DetectedObjectsResult {
  layers: EditorLayer[];
  objectCount: number;
  summary: string;
}

/**
 * Deteção e extração de objetos estilo Nano Banana 3:
 * Identifica sujeitos/objetos distintos na foto, extrai cada um para a sua própria
 * camada móvel e editável (com dimensões reais) e preenche suavemente o fundo atrás deles.
 */
export function detectObjectsFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  sensitivity = 46
): DetectedObjectsResult {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const gridScale = Math.min(1, 256 / Math.max(w, h));
  const gw = Math.max(32, Math.round(w * gridScale));
  const gh = Math.max(32, Math.round(h * gridScale));

  // 1. Grelha de deteção com a mesma proporção da imagem (nunca quadrada forçada)
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = gw;
  gridCanvas.height = gh;
  const gctx = gridCanvas.getContext('2d')!;
  gctx.drawImage(sourceCanvas, 0, 0, gw, gh);
  const gpx = gctx.getImageData(0, 0, gw, gh).data;

  // Verifica se a imagem já tem transparência relevante
  let transparentCount = 0;
  for (let i = 0; i < gw * gh; i++) {
    if (gpx[i * 4 + 3] < 32) transparentCount++;
  }
  const hasTransparency = transparentCount > gw * gh * 0.06;

  const fgMask = new Uint8Array(gw * gh);

  if (hasTransparency) {
    for (let i = 0; i < gw * gh; i++) {
      fgMask[i] = gpx[i * 4 + 3] >= 36 ? 1 : 0;
    }
  } else {
    // Amostragem das bordas + flood-fill BFS para isolar o fundo dos objetos
    const borderSamples: Array<[number, number, number]> = [];
    const step = 8;
    for (let x = 0; x < gw; x += step) {
      const t = x * 4;
      const b = ((gh - 1) * gw + x) * 4;
      borderSamples.push([gpx[t], gpx[t + 1], gpx[t + 2]]);
      borderSamples.push([gpx[b], gpx[b + 1], gpx[b + 2]]);
    }
    for (let y = 0; y < gh; y += step) {
      const l = y * gw * 4;
      const r = (y * gw + (gw - 1)) * 4;
      borderSamples.push([gpx[l], gpx[l + 1], gpx[l + 2]]);
      borderSamples.push([gpx[r], gpx[r + 1], gpx[r + 2]]);
    }

    const tolSq = sensitivity * sensitivity * 3;
    const isBg = new Uint8Array(gw * gh);
    const visited = new Uint8Array(gw * gh);
    const queue = new Int32Array(gw * gh);
    let qHead = 0;
    let qTail = 0;

    const matchesBorder = (idx: number): boolean => {
      const p = idx * 4;
      const r = gpx[p];
      const g = gpx[p + 1];
      const b = gpx[p + 2];
      for (let s = 0; s < borderSamples.length; s++) {
        const [sr, sg, sb] = borderSamples[s];
        const d = (r - sr) ** 2 + (g - sg) ** 2 + (b - sb) ** 2;
        if (d <= tolSq) return true;
      }
      return false;
    };

    for (let x = 0; x < gw; x++) {
      const top = x;
      const bot = (gh - 1) * gw + x;
      if (!visited[top] && matchesBorder(top)) {
        visited[top] = 1;
        queue[qTail++] = top;
      }
      if (!visited[bot] && matchesBorder(bot)) {
        visited[bot] = 1;
        queue[qTail++] = bot;
      }
    }
    for (let y = 1; y < gh - 1; y++) {
      const left = y * gw;
      const right = y * gw + (gw - 1);
      if (!visited[left] && matchesBorder(left)) {
        visited[left] = 1;
        queue[qTail++] = left;
      }
      if (!visited[right] && matchesBorder(right)) {
        visited[right] = 1;
        queue[qTail++] = right;
      }
    }

    while (qHead < qTail) {
      const curr = queue[qHead++];
      isBg[curr] = 1;
      const cx = curr % gw;
      const cy = (curr - cx) / gw;
      const cp = curr * 4;

      const nbs: number[] = [];
      if (cx > 0) nbs.push(curr - 1);
      if (cx < gw - 1) nbs.push(curr + 1);
      if (cy > 0) nbs.push(curr - gw);
      if (cy < gh - 1) nbs.push(curr + gw);

      for (const nb of nbs) {
        if (visited[nb]) continue;
        const np = nb * 4;
        const localDist =
          (gpx[np] - gpx[cp]) ** 2 +
          (gpx[np + 1] - gpx[cp + 1]) ** 2 +
          (gpx[np + 2] - gpx[cp + 2]) ** 2;
        if (localDist <= tolSq * 0.42 || matchesBorder(nb)) {
          visited[nb] = 1;
          queue[qTail++] = nb;
        }
      }
    }

    let bgCount = 0;
    for (let i = 0; i < gw * gh; i++) if (isBg[i]) bgCount++;

    // Fallback por contraste cromático quando o fundo é complexo nas margens
    if (bgCount < gw * gh * 0.06 || bgCount > gw * gh * 0.94) {
      const avgR = borderSamples.reduce((a, c) => a + c[0], 0) / Math.max(1, borderSamples.length);
      const avgG = borderSamples.reduce((a, c) => a + c[1], 0) / Math.max(1, borderSamples.length);
      const avgB = borderSamples.reduce((a, c) => a + c[2], 0) / Math.max(1, borderSamples.length);
      const strictSq = Math.max(600, sensitivity * sensitivity * 1.8);

      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          const i = y * gw + x;
          const p = i * 4;
          const dist =
            (gpx[p] - avgR) ** 2 + (gpx[p + 1] - avgG) ** 2 + (gpx[p + 2] - avgB) ** 2;
          const nearEdge = x < 10 || x > gw - 11 || y < 10 || y > gh - 11;
          fgMask[i] = !nearEdge && dist > strictSq ? 1 : 0;
        }
      }
    } else {
      for (let i = 0; i < gw * gh; i++) {
        fgMask[i] = isBg[i] ? 0 : 1;
      }
    }
  }

  // 2. Fecho morfológico ligeiro (dilate + erode) para unir partes do mesmo objeto
  const dilate = (src: Uint8Array): Uint8Array => {
    const out = new Uint8Array(gw * gh);
    for (let y = 1; y < gh - 1; y++) {
      for (let x = 1; x < gw - 1; x++) {
        const i = y * gw + x;
        if (
          src[i] ||
          src[i - 1] ||
          src[i + 1] ||
          src[i - gw] ||
          src[i + gw]
        ) {
          out[i] = 1;
        }
      }
    }
    return out;
  };
  const erode = (src: Uint8Array): Uint8Array => {
    const out = new Uint8Array(gw * gh);
    for (let y = 1; y < gh - 1; y++) {
      for (let x = 1; x < gw - 1; x++) {
        const i = y * gw + x;
        if (src[i] && src[i - 1] && src[i + 1] && src[i - gw] && src[i + gw]) {
          out[i] = 1;
        }
      }
    }
    return out;
  };

  const closedMask = erode(dilate(dilate(fgMask)));

  // 3. Rotulagem de componentes ligados (8-conectividade)
  const labels = new Int32Array(gw * gh);
  const compQueue = new Int32Array(gw * gh);
  interface DetectedComp {
    id: number;
    count: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    rSum: number;
    gSum: number;
    bSum: number;
  }
  const components: DetectedComp[] = [];
  let nextLabel = 1;

  for (let i = 0; i < gw * gh; i++) {
    if (closedMask[i] !== 1 || labels[i] !== 0) continue;
    const labelId = nextLabel++;
    let head = 0;
    let tail = 0;
    compQueue[tail++] = i;
    labels[i] = labelId;

    const comp: DetectedComp = {
      id: labelId,
      count: 0,
      minX: gw,
      maxX: 0,
      minY: gh,
      maxY: 0,
      rSum: 0,
      gSum: 0,
      bSum: 0,
    };

    while (head < tail) {
      const curr = compQueue[head++];
      const x = curr % gw;
      const y = (curr - x) / gw;
      const p = curr * 4;

      comp.count++;
      if (x < comp.minX) comp.minX = x;
      if (x > comp.maxX) comp.maxX = x;
      if (y < comp.minY) comp.minY = y;
      if (y > comp.maxY) comp.maxY = y;
      comp.rSum += gpx[p];
      comp.gSum += gpx[p + 1];
      comp.bSum += gpx[p + 2];

      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= gh) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= gw) continue;
          const nb = ny * gw + nx;
          if (closedMask[nb] === 1 && labels[nb] === 0) {
            labels[nb] = labelId;
            compQueue[tail++] = nb;
          }
        }
      }
    }
    components.push(comp);
  }

  let kept = components
    .filter((c) => c.count >= Math.round(gw * gh * 0.008))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  if (kept.length === 0) {
    kept = components
      .filter((c) => c.count >= 80)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }

  // Fallback para sujeito único caso toda a grelha tenha falhado
  if (kept.length === 0) {
    const basic = decomposeCanvasIntoRealLayers(sourceCanvas, 'subject-bg', sensitivity);
    return {
      layers: basic,
      objectCount: Math.max(0, basic.length - 1),
      summary:
        basic.length > 1
          ? 'Separação base concluída (Fundo + Sujeito principal).'
          : 'Não foi possível isolar objetos separados nesta imagem.',
    };
  }

  // Ordena da esquerda para a direita para numeração intuitiva
  kept.sort((a, b) => (a.minX + a.maxX) / 2 - (b.minX + b.maxX) / 2);

  const keptIds = new Set(kept.map((c) => c.id));
  const sctx = sourceCanvas.getContext('2d')!;
  const fullData = sctx.getImageData(0, 0, w, h);
  const fullPx = fullData.data;

  // 4. Constrói fundo limpo com inpainting rápido onde estavam os objetos
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = w;
  bgCanvas.height = h;
  const bgCtx = bgCanvas.getContext('2d')!;
  const bgImg = bgCtx.createImageData(w, h);
  const bgPx = bgImg.data;
  bgPx.set(fullPx);

  const inpaintMask = new Uint8Array(w * h);
  const scaleX = gw / w;
  const scaleY = gh / h;

  for (let y = 0; y < h; y++) {
    const gy = Math.min(gh - 1, Math.floor(y * scaleY));
    for (let x = 0; x < w; x++) {
      const gx = Math.min(gw - 1, Math.floor(x * scaleX));
      const lbl = labels[gy * gw + gx];
      if (keptIds.has(lbl)) {
        inpaintMask[y * w + x] = 1;
      }
    }
  }

  // Dilata 2px a máscara de inpainting para não deixar halo colorido no fundo
  const expandedMask = new Uint8Array(inpaintMask);
  for (let pass = 0; pass < 2; pass++) {
    const prev = new Uint8Array(expandedMask);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (prev[i - 1] || prev[i + 1] || prev[i - w] || prev[i + w]) {
          expandedMask[i] = 1;
        }
      }
    }
  }

  if (!hasTransparency) {
    for (let pass = 0; pass < 34; pass++) {
      let remaining = 0;
      const updates: Array<[number, number, number, number]> = [];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (expandedMask[idx] !== 1) continue;
          let sr = 0;
          let sg = 0;
          let sb = 0;
          let n = 0;
          const nbs = [idx - 1, idx + 1, idx - w, idx + w];
          for (const nb of nbs) {
            if (expandedMask[nb] === 0) {
              const p = nb * 4;
              sr += bgPx[p];
              sg += bgPx[p + 1];
              sb += bgPx[p + 2];
              n++;
            }
          }
          if (n > 0) {
            updates.push([
              idx,
              Math.round(sr / n),
              Math.round(sg / n),
              Math.round(sb / n),
            ]);
          } else {
            remaining++;
          }
        }
      }
      for (const [idx, r, g, b] of updates) {
        const p = idx * 4;
        bgPx[p] = r;
        bgPx[p + 1] = g;
        bgPx[p + 2] = b;
        bgPx[p + 3] = 255;
        expandedMask[idx] = 0;
      }
      if (remaining === 0) break;
    }

    // Suavização final para zonas muito amplas que ainda tenham pixels por preencher
    for (let i = 0; i < w * h; i++) {
      if (expandedMask[i] === 1) {
        bgPx[i * 4 + 3] = 90;
      }
    }
  } else {
    for (let i = 0; i < w * h; i++) {
      if (expandedMask[i] === 1) {
        bgPx[i * 4 + 3] = 0;
      }
    }
  }

  bgCtx.putImageData(bgImg, 0, 0);

  const stamp = Date.now();
  const bgLayer: EditorLayer = {
    id: `nano_bg_${stamp}`,
    name: 'Fundo limpo (sem objetos)',
    type: 'image',
    visible: true,
    opacity: 1,
    blendMode: 'source-over',
    dataUrl: bgCanvas.toDataURL('image/png'),
    x: Math.round(w / 2),
    y: Math.round(h / 2),
    width: w,
    height: h,
    scale: 1,
    rotation: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    hueRotate: 0,
    blur: 0,
  };

  // 5. Extrai cada objeto para a sua própria camada recortada com coordenadas reais
  const objectLayers: EditorLayer[] = kept.map((comp, idx) => {
    const pad = 6;
    const minX = Math.max(0, Math.floor((comp.minX / gw) * w) - pad);
    const maxX = Math.min(w - 1, Math.ceil(((comp.maxX + 1) / gw) * w) + pad);
    const minY = Math.max(0, Math.floor((comp.minY / gh) * h) - pad);
    const maxY = Math.min(h - 1, Math.ceil(((comp.maxY + 1) / gh) * h) + pad);

    const cropW = Math.max(16, maxX - minX + 1);
    const cropH = Math.max(16, maxY - minY + 1);
    const cx = Math.round(minX + cropW / 2);
    const cy = Math.round(minY + cropH / 2);

    const objCanvas = document.createElement('canvas');
    objCanvas.width = cropW;
    objCanvas.height = cropH;
    const objCtx = objCanvas.getContext('2d')!;
    const objImg = objCtx.createImageData(cropW, cropH);
    const objPx = objImg.data;

    for (let ly = 0; ly < cropH; ly++) {
      const sy = minY + ly;
      const gy = Math.min(gh - 1, Math.floor(sy * scaleY));
      for (let lx = 0; lx < cropW; lx++) {
        const sx = minX + lx;
        const gx = Math.min(gw - 1, Math.floor(sx * scaleX));
        const dp = (ly * cropW + lx) * 4;
        if (labels[gy * gw + gx] === comp.id) {
          const sp = (sy * w + sx) * 4;
          objPx[dp] = fullPx[sp];
          objPx[dp + 1] = fullPx[sp + 1];
          objPx[dp + 2] = fullPx[sp + 2];
          objPx[dp + 3] = fullPx[sp + 3];
        } else {
          objPx[dp + 3] = 0;
        }
      }
    }

    objCtx.putImageData(objImg, 0, 0);

    const avgR = Math.round(comp.rSum / comp.count);
    const avgG = Math.round(comp.gSum / comp.count);
    const avgB = Math.round(comp.bSum / comp.count);
    const colorName = describeRgbColorPt(avgR, avgG, avgB);
    const posName = describePositionPt(cx, cy, w, h);
    const labelName = `Objeto ${idx + 1} · ${colorName} (${posName})`;

    return {
      id: `nano_obj_${stamp}_${idx}`,
      name: labelName,
      type: 'object',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      dataUrl: objCanvas.toDataURL('image/png'),
      x: cx,
      y: cy,
      width: cropW,
      height: cropH,
      scale: 1,
      rotation: 0,
      brightness: 0,
      contrast: 0,
      saturation: 0,
      hueRotate: 0,
      blur: 0,
      sourcePrompt: labelName,
    };
  });

  return {
    layers: [bgLayer, ...objectLayers],
    objectCount: objectLayers.length,
    summary: `${objectLayers.length} ${objectLayers.length === 1 ? 'objeto detetado' : 'objetos detetados'} em camadas móveis e editáveis (com fundo limpo).`,
  };
}

