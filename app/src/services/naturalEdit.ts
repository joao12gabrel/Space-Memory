// v121: edição por linguagem natural com as ferramentas da própria app.
// Interpreta pedidos em pt-PT ("mais luz e cores vivas", "preto e branco",
// "rodar", "espelhar"...) e aplica ajustes reais no canvas. Honesto: são
// ajustes globais de fotografia — não remove objetos nem inventa conteúdo;
// para isso continua a haver editor manual e geração real.
export interface NaturalEditPlan {
  brightness: number; // 1 = igual
  contrast: number;
  saturation: number;
  hue: number; // graus
  sepia: number; // 0..1
  grayscale: number; // 0..1
  blur: number; // px
  warm: number; // -1 frio .. 1 quente (via sepia/hue aproximado)
  vignette: boolean;
  rotate: number; // graus, múltiplos de 90
  flipH: boolean;
  actions: string[];
  unsupported: string[];
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function parseNaturalEdit(prompt: string): NaturalEditPlan {
  const t = norm(prompt);
  const plan: NaturalEditPlan = { brightness: 1, contrast: 1, saturation: 1, hue: 0, sepia: 0, grayscale: 0, blur: 0, warm: 0, vignette: false, rotate: 0, flipH: false, actions: [], unsupported: [] };
  const strong = /(muito|bem mais|bastante|forte)/.test(t) ? 1.8 : 1;
  const has = (...words: string[]) => words.some((w) => t.includes(w));

  if (has('mais luz', 'mais clar', 'clarear', 'iluminar', 'brilho', 'exposicao')) { plan.brightness *= 1 + 0.16 * strong; plan.actions.push('mais luz'); }
  if (has('mais escur', 'escurecer', 'menos luz', 'sombra')) { plan.brightness *= 1 - 0.16 * strong; plan.actions.push('mais escuro'); }
  if (has('destacar', 'realcar', 'realçar')) { plan.contrast *= 1.16; plan.saturation *= 1.18; plan.actions.push('destacar o sujeito (contraste+cor)'); }
  if (has('contraste', 'nitid', 'definid', 'detalhe', 'foco')) { plan.contrast *= 1 + 0.18 * strong; plan.actions.push('mais contraste/nitidez aparente'); }
  if (has('suave', 'suavizar', 'pastel', 'delicad')) { plan.contrast *= 0.9; plan.saturation *= 0.85; plan.brightness *= 1.05; plan.actions.push('mais suave/pastel'); }
  if (has('cores vivas', 'cor viva', 'satur', 'colorid', 'vibrante', 'cores fortes')) { plan.saturation *= 1 + 0.35 * strong; plan.actions.push('cores mais vivas'); }
  if (has('menos cor', 'desatur', 'apagad', 'cores fracas')) { plan.saturation *= 1 - 0.35 * strong; plan.actions.push('menos saturação'); }
  if (has('preto e branco', 'preto-e-branco', 'monocrom', 'sem cor')) { plan.grayscale = 1; plan.actions.push('preto e branco'); }
  if (has('sepia', 'vintage', 'antig', 'retro')) { plan.sepia = Math.min(1, 0.65 * strong); plan.contrast *= 0.96; plan.actions.push('tom sépia/vintage'); }
  if (has('quente', 'amarelad', 'por do sol', 'dourad')) { plan.warm = 1; plan.sepia = Math.max(plan.sepia, 0.3); plan.saturation *= 1.12; plan.actions.push('mais quente/dourado'); }
  if (has('frio', 'azulad', 'gelad')) { plan.warm = -1; plan.hue += 12; plan.saturation *= 0.95; plan.actions.push('mais frio/azulado'); }
  if (has('desfoc', 'blur', 'fundo desfocado')) { plan.blur = Math.round(3 * strong); plan.actions.push('desfoque suave (global)'); }
  if (has('vinheta', 'cantos escuros')) { plan.vignette = true; plan.actions.push('vinheta'); }
  if (has('rodar', 'girar', 'rotacao', 'virar de lado')) { plan.rotate = has('esquerda', 'anti') ? -90 : 90; plan.actions.push(`rodar ${plan.rotate}°`); }
  if (has('espelhar', 'inverter horizontal', 'flip')) { plan.flipH = true; plan.actions.push('espelhar horizontal'); }
  if (has('ajusta', 'melhorar', 'melhora', 'corrigir', 'automatico', 'auto', 'adequada', 'perfeita', 'profissional')) {
    if (!plan.actions.length) { plan.brightness *= 1.07; plan.contrast *= 1.12; plan.saturation *= 1.15; plan.actions.push('ajuste automático equilibrado (luz+contraste+cor)'); }
  }
  // Pedidos que as ferramentas locais não fazem: dizer honestamente.
  if (has('remove', 'remover', 'apaga', 'apagar o', 'tirar o', 'tirar a', 'sem o fundo', 'fundo transparente', 'mudar o fundo', 'trocar o fundo', 'adicionar', 'adiciona', 'poe um', 'poe uma', 'coloca um', 'coloca uma', 'sticker', 'autocolante', 'mudar a roupa', 'mudar a cara')) {
    plan.unsupported.push('adicionar/remover objetos ou stickers não é feito aqui; usa Objetos, Marcar à volta ou Remover fundo IA grátis');
  }
  if (has('texto', 'legenda', 'titulo na imagem')) plan.unsupported.push('texto sobre a imagem faz-se no editor (camada de texto), não neste ajuste rápido');
  return plan;
}

export function naturalEditFilter(plan: NaturalEditPlan): string {
  const parts = [
    `brightness(${plan.brightness.toFixed(3)})`,
    `contrast(${plan.contrast.toFixed(3)})`,
    `saturate(${Math.max(0, plan.saturation).toFixed(3)})`,
  ];
  if (plan.hue) parts.push(`hue-rotate(${plan.hue}deg)`);
  if (plan.sepia) parts.push(`sepia(${plan.sepia.toFixed(2)})`);
  if (plan.grayscale) parts.push(`grayscale(${plan.grayscale})`);
  if (plan.blur) parts.push(`blur(${plan.blur}px)`);
  return parts.join(' ');
}

export async function applyNaturalEdit(imageUrl: string, plan: NaturalEditPlan): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = () => { const j = new Image(); j.onload = () => resolve(j); j.onerror = reject; j.src = imageUrl; };
    i.src = imageUrl;
  });
  const maxSide = 1536;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const rotated = Math.abs(plan.rotate) % 180 === 90;
  const canvas = document.createElement('canvas');
  canvas.width = rotated ? h : w;
  canvas.height = rotated ? w : h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível neste navegador.');
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  if (plan.rotate) ctx.rotate((plan.rotate * Math.PI) / 180);
  if (plan.flipH) ctx.scale(-1, 1);
  ctx.filter = naturalEditFilter(plan);
  // Blur nas bordas: desenha ligeiramente maior para não deixar margem vazia.
  const pad = plan.blur ? plan.blur * 2 : 0;
  ctx.drawImage(img, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
  ctx.restore();
  if (plan.vignette) {
    const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.35, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas.toDataURL('image/png');
}
export const naturalEditVersion = 'natural-edit-v121 ajuste-natural-editor-v139 sugestoes-edicao-v140';
