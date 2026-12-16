// graficos-3d-limpos-fullscreen-bola-v196 + texturas-materiais-animacao-realista-v191: materiais procedurais próprios
// (sem downloads nem assets copiados). Desenhados em canvas dentro de cada
// polígono projetado: madeira, pedra, relva, metal, tecido, armadura, lava,
// gelo, tijolo, camuflado e xadrez — com luz/relevo simples para dar vida.
export type Material3DKind = 'smooth' | 'wood' | 'stone' | 'grass' | 'metal' | 'fabric' | 'armor' | 'lava' | 'ice' | 'brick' | 'camo' | 'checker' | 'concrete' | 'asphalt' | 'canvas' | 'sand' | 'train' | 'hazard' | 'crate' | 'roof' | 'rail' | 'glass' | 'rubber' | 'dirt' | 'leaves' | 'log'; // v333 bloco voxel terra/folhas/tronco; v320 textura desenhada por código para cada coisa: comboio, barreira listrada, caixa, telhado, carris, vidro, borracha
export interface MaterialPreset { id: Material3DKind; label: string; icon: string; swatch: string; roughness: number; metallic: number; emissive: number }
export const MATERIAL_PRESETS: MaterialPreset[] = [
  { id: 'smooth', label: 'Liso HD', icon: '✨', swatch: 'linear-gradient(135deg,#a7f3d0,#059669)', roughness: 0.32, metallic: 0.05, emissive: 0 },
  { id: 'wood', label: 'Madeira', icon: '🪵', swatch: 'repeating-linear-gradient(90deg,#92400e 0 6px,#b45309 6px 10px,#78350f 10px 14px)', roughness: 0.78, metallic: 0, emissive: 0 },
  { id: 'stone', label: 'Pedra', icon: '🪨', swatch: 'radial-gradient(circle at 30% 30%,#d4d4d8,#52525b 70%)', roughness: 0.92, metallic: 0, emissive: 0 },
  { id: 'grass', label: 'Relva', icon: '🌿', swatch: 'repeating-linear-gradient(75deg,#14532d 0 4px,#22c55e 4px 7px,#166534 7px 11px)', roughness: 0.95, metallic: 0, emissive: 0 },
  { id: 'metal', label: 'Metal', icon: '⚙️', swatch: 'linear-gradient(120deg,#f8fafc,#64748b 45%,#e2e8f0 70%,#334155)', roughness: 0.24, metallic: 0.9, emissive: 0 },
  { id: 'fabric', label: 'Tecido', icon: '🧵', swatch: 'repeating-linear-gradient(0deg,#0f766e 0 3px,#14b8a6 3px 6px),repeating-linear-gradient(90deg,transparent 0 3px,rgba(255,255,255,.25) 3px 6px)', roughness: 0.88, metallic: 0, emissive: 0 },
  { id: 'armor', label: 'Armadura', icon: '🛡️', swatch: 'linear-gradient(135deg,#e0f2fe,#0369a1 55%,#0c4a6e)', roughness: 0.3, metallic: 0.75, emissive: 0.08 },
  { id: 'lava', label: 'Lava', icon: '🌋', swatch: 'radial-gradient(circle at 35% 35%,#fde68a,#f97316 45%,#7f1d1d 80%)', roughness: 0.65, metallic: 0, emissive: 0.75 },
  { id: 'ice', label: 'Gelo', icon: '🧊', swatch: 'linear-gradient(135deg,#ecfeff,#67e8f9 55%,#0284c7)', roughness: 0.16, metallic: 0.1, emissive: 0.12 },
  { id: 'brick', label: 'Tijolo', icon: '🧱', swatch: 'repeating-linear-gradient(0deg,#7f1d1d 0 8px,#d6d3d1 8px 10px),repeating-linear-gradient(90deg,#991b1b 0 18px,#d6d3d1 18px 20px)', roughness: 0.9, metallic: 0, emissive: 0 },
  { id: 'camo', label: 'Camuflado', icon: '🎖️', swatch: 'radial-gradient(circle at 25% 30%,#365314 0 22%,transparent 23%),radial-gradient(circle at 70% 65%,#713f12 0 25%,transparent 26%),#4d7c0f', roughness: 0.85, metallic: 0, emissive: 0 },
  { id: 'checker', label: 'Xadrez', icon: '🏁', swatch: 'repeating-conic-gradient(#111827 0 25%,#f8fafc 0 50%) 0 0/16px 16px', roughness: 0.5, metallic: 0.05, emissive: 0 },
  { id: 'concrete', label: 'Betão', icon: '🧱', swatch: 'radial-gradient(circle at 30% 40%,#cbd5e1,#64748b 75%)', roughness: 0.94, metallic: 0, emissive: 0 },
  { id: 'asphalt', label: 'Asfalto', icon: '🛣️', swatch: 'radial-gradient(circle at 60% 30%,#4b5563,#111827 80%)', roughness: 0.97, metallic: 0, emissive: 0 },
  { id: 'canvas', label: 'Lona', icon: '🥊', swatch: 'repeating-linear-gradient(0deg,#e7e5e4 0 3px,#d6d3d1 3px 6px)', roughness: 0.9, metallic: 0, emissive: 0 },
  { id: 'sand', label: 'Areia', icon: '🏖️', swatch: 'radial-gradient(circle at 40% 35%,#fde68a,#d97706 85%)', roughness: 1, metallic: 0, emissive: 0 },
  { id: 'train', label: 'Comboio', icon: '🚇', swatch: 'linear-gradient(180deg,#334155 0 28%,#93c5fd 28% 52%,#f97316 52% 62%,#64748b 62%)', roughness: 0.35, metallic: 0.55, emissive: 0 },
  { id: 'hazard', label: 'Barreira listrada', icon: '🚧', swatch: 'repeating-linear-gradient(45deg,#f97316 0 10px,#f8fafc 10px 20px)', roughness: 0.6, metallic: 0.05, emissive: 0 },
  { id: 'crate', label: 'Caixa de madeira', icon: '📦', swatch: 'repeating-linear-gradient(0deg,#92400e 0 8px,#78350f 8px 11px)', roughness: 0.85, metallic: 0, emissive: 0 },
  { id: 'roof', label: 'Telhado', icon: '🏠', swatch: 'repeating-linear-gradient(0deg,#991b1b 0 7px,#7f1d1d 7px 10px)', roughness: 0.9, metallic: 0, emissive: 0 },
  { id: 'rail', label: 'Carril e travessas', icon: '🛤️', swatch: 'repeating-linear-gradient(90deg,#44403c 0 8px,#a8a29e 8px 11px)', roughness: 0.7, metallic: 0.4, emissive: 0 },
  { id: 'glass', label: 'Vidro', icon: '🪟', swatch: 'linear-gradient(135deg,#e0f2fe,#38bdf8 55%,#0369a1)', roughness: 0.15, metallic: 0.3, emissive: 0.05 },
  { id: 'dirt', label: 'Terra (bloco)', icon: '🟫', swatch: 'repeating-conic-gradient(#8b5a2b 0 25%,#6f451f 0 50%) 0 0/14px 14px', roughness: 0.98, metallic: 0, emissive: 0 },
  { id: 'leaves', label: 'Folhas (bloco)', icon: '🍃', swatch: 'repeating-conic-gradient(#15803d 0 25%,#166534 0 50%) 0 0/14px 14px', roughness: 0.95, metallic: 0, emissive: 0 },
  { id: 'log', label: 'Tronco (bloco)', icon: '🪵', swatch: 'repeating-linear-gradient(90deg,#5b3a1e 0 7px,#7c4a21 7px 12px)', roughness: 0.9, metallic: 0, emissive: 0 },
  { id: 'rubber', label: 'Borracha', icon: '🛞', swatch: 'radial-gradient(circle,#3f3f46,#09090b 75%)', roughness: 0.95, metallic: 0, emissive: 0 },
];
export const materialPreset = (id?: string) => MATERIAL_PRESETS.find((m) => m.id === id) || MATERIAL_PRESETS[0];
const WORDS: Array<[RegExp, Material3DKind]> = [
  [/\b(madeira|wood)\b/, 'wood'], [/\b(pedra|rocha|stone)\b/, 'stone'], [/\b(relva|erva|grass|chao verde)\b/, 'grass'],
  [/\b(metal|aco|ferro|cromo)\b/, 'metal'], [/\b(tecido|pano|fabric|roupa)\b/, 'fabric'], [/\b(armadura|armor|escudo)\b/, 'armor'],
  [/\b(lava|magma|fogo)\b/, 'lava'], [/\b(gelo|ice|cristal)\b/, 'ice'], [/\b(tijolo|brick|parede)\b/, 'brick'],
  [/\b(camuflado|camo|militar)\b/, 'camo'], [/\b(xadrez|checker|quadriculado)\b/, 'checker'], [/\b(liso|smooth|hd)\b/, 'smooth'],
  [/\b(bet[aã]o|concrete|cimento)\b/, 'concrete'], [/\b(asfalto|asphalt|alcatr[aã]o)\b/, 'asphalt'],
  [/\b(lona|canvas|ringue)\b/, 'canvas'], [/\b(areia|sand)\b/, 'sand'],
  [/comboio|trem|metro|locomotiva/, 'train'], [/barreira|cone|obstaculo listrado/, 'hazard'],
  [/caixa de madeira|caixote|crate/, 'crate'], [/telhado|telha|roof/, 'roof'],
  [/carril|travessa|linha ferrea/, 'rail'], [/janela|vidro|glass|para-brisas/, 'glass'], [/pneu|borracha|rubber/, 'rubber'], [/\b(terra|dirt)\b/, 'dirt'], [/\b(folhas|copa|leaves)\b/, 'leaves'], [/\b(tronco|log)\b/, 'log'],
];
export function materialFromText(t: string): Material3DKind | null {
  return WORDS.find(([re]) => re.test(t))?.[1] || null;
}
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export interface TexturedPolygon { points: Array<[number, number]>; fill: string; material?: Material3DKind; textureScale?: number; textureStrength?: number; emissive?: number; opacity?: number; seed?: number; textureGalleryId?: string; textureImageUrl?: string; textureName?: string } // assets-texturas-licenciados-v192
/** Preenche um polígono com textura real (imagem licenciada/importada) em
 * mosaico, ou com o material procedural (clip + padrão + luz). v192 */
export function drawTexturedPolygon(ctx: CanvasRenderingContext2D, poly: TexturedPolygon, textureImage?: HTMLImageElement | null): void {
  if (!poly.points.length || poly.points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) return;
  const xs = poly.points.map((p) => p[0]), ys = poly.points.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
  ctx.save();
  ctx.globalAlpha = Math.max(0.08, Math.min(1, Number.isFinite(poly.opacity) ? poly.opacity! : 1));
  ctx.beginPath();
  poly.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.fillStyle = poly.fill; ctx.fill(); ctx.clip();
  const mat = poly.material || 'smooth';
  const strength = Math.max(0, Math.min(1, poly.textureStrength ?? 0.75));
  const scale = Math.max(0.35, Math.min(3, poly.textureScale ?? 1));
  const seed = poly.seed || 0;
  // assets-texturas-licenciados-v192: imagem real repetida em mosaico dentro
  // da face (escala controla o tamanho do azulejo), com a luz por cima.
  if (textureImage?.complete && textureImage.naturalWidth && strength > 0.02 && w < 6000 && h < 6000) {
    const tile = Math.max(28, Math.min(260, (Math.max(w, h) / 2.2) * scale));
    const ratio = textureImage.naturalWidth / textureImage.naturalHeight;
    const tw = ratio >= 1 ? tile : tile * ratio, th = ratio >= 1 ? tile / ratio : tile;
    ctx.globalAlpha *= Math.max(0.35, strength);
    for (let y = minY - th; y < maxY + th; y += th) {
      for (let x = minX - tw; x < maxX + tw; x += tw) ctx.drawImage(textureImage, x, y, tw, th);
    }
    ctx.globalAlpha = Math.max(0.08, Math.min(1, Number.isFinite(poly.opacity) ? poly.opacity! : 1));
  } else
  if (mat !== 'smooth' && strength > 0.02 && w > 10 && h > 10 && w * h > 420 && w < 6000 && h < 6000) {
    ctx.globalAlpha *= strength;
    const step = Math.max(5, 13 / scale);
    if (mat === 'wood') {
      for (let x = minX - step; x < maxX + step; x += step) {
        ctx.strokeStyle = hash(x + seed) > 0.5 ? 'rgba(69,26,3,.55)' : 'rgba(251,191,36,.35)'; ctx.lineWidth = Math.max(1, step * 0.18);
        ctx.beginPath(); ctx.moveTo(x, minY - 4);
        ctx.bezierCurveTo(x + step * 0.5, minY + h * 0.33, x - step * 0.5, minY + h * 0.66, x + step * 0.25, maxY + 4); ctx.stroke();
      }
    } else if (mat === 'brick' || mat === 'checker') {
      const bw = step * 2.2, bh = step * 1.15;
      for (let row = 0, y = minY - bh; y < maxY + bh; y += bh, row++) for (let x = minX - bw + (row % 2) * bw / 2; x < maxX + bw; x += bw) {
        ctx.fillStyle = mat === 'checker' ? ((row + Math.round(x / bw)) % 2 ? 'rgba(15,23,42,.72)' : 'rgba(248,250,252,.72)') : `rgba(${120 + hash(x + y + seed) * 70},45,32,.5)`;
        ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      }
    } else if (mat === 'concrete' || mat === 'asphalt' || mat === 'sand') {
      // v301 grão fino + juntas de placa (betão) — chão/parede com textura
      // real, nunca quadrado liso. Pontinhos determinísticos, sem linhas.
      const count = Math.max(24, Math.min(220, Math.round(w * h / (step * step * 0.9))));
      for (let i = 0; i < count; i++) {
        const cx = minX + hash(seed + i * 3.3) * w, cy = minY + hash(seed + i * 5.9) * h;
        const r = 0.7 + hash(seed + i * 7.1) * (mat === 'sand' ? 1.4 : 2.2);
        ctx.fillStyle = mat === 'asphalt'
          ? (i % 4 ? 'rgba(255,255,255,.20)' : 'rgba(0,0,0,.5)')
          : mat === 'sand' ? (i % 3 ? 'rgba(255,251,235,.5)' : 'rgba(146,64,14,.35)')
          : (i % 3 ? 'rgba(255,255,255,.28)' : 'rgba(15,23,42,.32)');
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
      if (mat === 'concrete') {
        ctx.strokeStyle = 'rgba(15,23,42,.4)'; ctx.lineWidth = Math.max(1, step * 0.09);
        const seam = step * 4.5;
        for (let x = minX + seam; x < maxX; x += seam) { ctx.beginPath(); ctx.moveTo(x, minY); ctx.lineTo(x, maxY); ctx.stroke(); }
        for (let y = minY + seam; y < maxY; y += seam) { ctx.beginPath(); ctx.moveTo(minX, y); ctx.lineTo(maxX, y); ctx.stroke(); }
      }
    } else if (mat === 'dirt' || mat === 'leaves' || mat === 'log' || mat === 'grass') {
      // v333 textura de bloco estilo Minecraft: grelha de pixeis desenhada
      // por codigo (relva cima, terra lado, folhas, tronco).
      const px = Math.max(4, Math.min(w, h) / 8);
      const tones = mat === 'grass' ? ['rgba(34,197,94,.85)','rgba(22,163,74,.85)','rgba(74,222,128,.7)','rgba(21,128,61,.85)']
        : mat === 'dirt' ? ['rgba(139,90,43,.9)','rgba(111,69,31,.9)','rgba(160,106,53,.85)','rgba(87,53,24,.9)']
        : mat === 'leaves' ? ['rgba(21,128,61,.92)','rgba(22,101,52,.92)','rgba(34,197,94,.75)','rgba(20,83,45,.95)']
        : ['rgba(91,58,30,.92)','rgba(124,74,33,.9)','rgba(69,42,20,.92)','rgba(107,68,35,.9)'];
      for (let y = minY, r = 0; y < maxY; y += px, r++)
        for (let x = minX, c = 0; x < maxX; x += px, c++) {
          ctx.fillStyle = tones[Math.floor(hash(seed + r * 31 + c * 17) * tones.length) % tones.length];
          ctx.fillRect(x, y, px + 0.5, px + 0.5);
        }
      if (mat === 'log') { ctx.fillStyle = 'rgba(43,26,12,.65)'; for (let x = minX + px * 2; x < maxX; x += px * 4) ctx.fillRect(x, minY, Math.max(2, px * 0.35), h); }
    } else if (mat === 'fabric' || mat === 'canvas') {
      // graficos-3d-limpos-fullscreen-bola-v196: pontinhos/cerdas curtas,
      // nunca linhas longas atravessando a face (os "risquinhos" do terreno).
      const count = Math.max(8, Math.min(90, Math.round(w * h / (step * step * 2.4))));
      ctx.lineWidth = Math.max(1, step * 0.12); ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const cx = minX + hash(seed + i * 3.7) * w, cy = minY + hash(seed + i * 6.1) * h;
        const len = Math.min(step * 0.42, 3 + hash(seed + i) * 5);
        ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)';
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (hash(seed + i * 4) - 0.5) * len, cy - len); ctx.stroke();
      }
    } else if (mat === 'train' || mat === 'hazard' || mat === 'crate' || mat === 'roof' || mat === 'rail' || mat === 'glass' || mat === 'rubber') {
      // v320 «desenhar com estilo»: cada coisa reconhecível sem asset externo.
      if (mat === 'train') {
        ctx.fillStyle = 'rgba(15,23,42,.85)'; ctx.fillRect(minX, minY + h * 0.16, w, h * 0.3); // banda de janelas
        ctx.fillStyle = 'rgba(147,197,253,.9)';
        const winW = Math.max(10, w / 7);
        for (let x = minX + winW * 0.25; x < maxX - winW * 0.5; x += winW) ctx.fillRect(x, minY + h * 0.2, winW * 0.62, h * 0.22);
        ctx.fillStyle = 'rgba(249,115,22,.95)'; ctx.fillRect(minX, minY + h * 0.52, w, Math.max(3, h * 0.09)); // faixa
        ctx.fillStyle = 'rgba(15,23,42,.55)'; ctx.fillRect(minX, minY + h * 0.82, w, h * 0.18); // saia/rodas
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
        for (let x = minX + w / 4; x < maxX; x += w / 4) { ctx.beginPath(); ctx.moveTo(x, minY); ctx.lineTo(x, maxY); ctx.stroke(); } // portas/painéis
      } else if (mat === 'hazard') {
        ctx.save(); ctx.beginPath(); ctx.rect(minX, minY, w, h); ctx.clip();
        const stripe = Math.max(10, step * 1.1);
        for (let x = minX - h; x < maxX + h; x += stripe * 2) {
          ctx.fillStyle = 'rgba(249,115,22,.92)';
          ctx.beginPath(); ctx.moveTo(x, maxY); ctx.lineTo(x + stripe, maxY); ctx.lineTo(x + stripe + h, minY); ctx.lineTo(x + h, minY); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(15,23,42,.6)'; ctx.lineWidth = Math.max(2, step * 0.16); ctx.strokeRect(minX + 1, minY + 1, w - 2, h - 2);
      } else if (mat === 'crate') {
        const plank = Math.max(9, h / 4);
        for (let y = minY; y < maxY; y += plank) { ctx.fillStyle = 'rgba(69,26,3,.5)'; ctx.fillRect(minX, y, w, Math.max(2, plank * 0.14)); }
        ctx.strokeStyle = 'rgba(69,26,3,.75)'; ctx.lineWidth = Math.max(3, step * 0.32);
        ctx.strokeRect(minX + 2, minY + 2, w - 4, h - 4);
        ctx.beginPath(); ctx.moveTo(minX, minY); ctx.lineTo(maxX, maxY); ctx.moveTo(maxX, minY); ctx.lineTo(minX, maxY); ctx.stroke(); // cruz da caixa
      } else if (mat === 'roof') {
        const row = Math.max(8, step * 0.9);
        for (let y = minY, r = 0; y < maxY; y += row, r++) {
          ctx.fillStyle = r % 2 ? 'rgba(127,29,29,.55)' : 'rgba(185,28,28,.5)'; ctx.fillRect(minX, y, w, row - 2);
          ctx.strokeStyle = 'rgba(69,10,10,.6)'; ctx.lineWidth = 1;
          for (let x = minX + (r % 2) * row; x < maxX; x += row * 1.4) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + row); ctx.stroke(); }
        }
      } else if (mat === 'rail') {
        ctx.fillStyle = 'rgba(68,64,60,.9)';
        const tie = Math.max(10, w / 6);
        for (let x = minX; x < maxX; x += tie) ctx.fillRect(x + tie * 0.18, minY, tie * 0.5, h); // travessas
        ctx.fillStyle = 'rgba(226,232,240,.95)';
        ctx.fillRect(minX, minY + h * 0.22, w, Math.max(3, h * 0.09));
        ctx.fillRect(minX, minY + h * 0.68, w, Math.max(3, h * 0.09)); // carris brilhantes
      } else if (mat === 'glass') {
        const g = ctx.createLinearGradient(minX, minY, maxX, maxY);
        g.addColorStop(0, 'rgba(224,242,254,.85)'); g.addColorStop(0.45, 'rgba(56,189,248,.45)'); g.addColorStop(1, 'rgba(3,105,161,.65)');
        ctx.fillStyle = g; ctx.fillRect(minX, minY, w, h);
        ctx.strokeStyle = 'rgba(15,23,42,.7)'; ctx.lineWidth = Math.max(2, step * 0.18);
        ctx.strokeRect(minX + 1, minY + 1, w - 2, h - 2);
        ctx.beginPath(); ctx.moveTo(minX + w / 2, minY); ctx.lineTo(minX + w / 2, maxY); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = Math.max(2, step * 0.22);
        ctx.beginPath(); ctx.moveTo(minX + w * 0.12, maxY); ctx.lineTo(minX + w * 0.48, minY); ctx.stroke(); // reflexo
      } else { // rubber: piso do pneu
        ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Math.max(2, step * 0.2);
        for (let x = minX - step; x < maxX + step; x += step * 0.8) { ctx.beginPath(); ctx.moveTo(x, maxY); ctx.lineTo(x + step * 0.7, minY); ctx.stroke(); }
      }
    } else if (mat === 'metal' || mat === 'armor' || mat === 'ice') {
      const g = ctx.createLinearGradient(minX, minY, maxX, maxY);
      g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.38, 'rgba(255,255,255,.05)');
      g.addColorStop(0.62, mat === 'ice' ? 'rgba(103,232,249,.55)' : 'rgba(15,23,42,.42)'); g.addColorStop(1, 'rgba(255,255,255,.5)');
      ctx.fillStyle = g; ctx.fillRect(minX, minY, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) { const x = minX + hash(seed + i * 7) * w; ctx.beginPath(); ctx.moveTo(x, minY); ctx.lineTo(x + w * 0.22, maxY); ctx.stroke(); }
    } else { // stone / lava / camo: manchas orgânicas determinísticas
      const count = Math.max(5, Math.min(34, Math.round(w * h / (step * step * 5))));
      for (let i = 0; i < count; i++) {
        const cx = minX + hash(seed + i * 3.1) * w, cy = minY + hash(seed + i * 5.7) * h, r = step * (0.55 + hash(seed + i) * 1.25);
        ctx.fillStyle = mat === 'lava' ? (i % 3 ? 'rgba(249,115,22,.68)' : 'rgba(253,224,71,.8)')
          : mat === 'camo' ? (i % 3 === 0 ? 'rgba(54,83,20,.68)' : i % 3 === 1 ? 'rgba(113,63,18,.55)' : 'rgba(22,101,52,.6)')
          : (i % 2 ? 'rgba(255,255,255,.24)' : 'rgba(0,0,0,.3)');
        ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.62, hash(seed + i) * 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = Math.max(0.08, Math.min(1, Number.isFinite(poly.opacity) ? poly.opacity! : 1));
  }
  // Luz de cima + sombra em baixo + brilho emissivo: volume, não quadradinho.
  if (w * h < 260 && !(poly.emissive || 0)) { ctx.restore(); return; }
  const light = ctx.createLinearGradient(minX, minY, minX, maxY);
  light.addColorStop(0, `rgba(255,255,255,${0.12 + (poly.emissive || 0) * 0.35})`);
  light.addColorStop(0.55, 'rgba(255,255,255,0)'); light.addColorStop(1, 'rgba(0,0,0,.16)');
  ctx.fillStyle = light; ctx.fillRect(minX, minY, w, h);
  ctx.restore();
}
