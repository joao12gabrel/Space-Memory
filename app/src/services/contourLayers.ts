// contornos-camadas-v168: Detetar contornos / Marcar à volta têm de CRIAR
// camadas úteis e visíveis — nunca "não fazer nada".
// Causas antigas: (1) em foto fotográfica (carro/paisagem) o flood das bordas
// vazava e o "objeto" detetado era a imagem quase inteira, por isso a camada
// nova era visualmente igual ao original e parecia que nada tinha acontecido;
// (2) Marcar à volta recolhia a folha e os botões Criar camada ficavam
// escondidos dentro dela. Este módulo puro decide o que é componente útil e
// mede a seleção manual, para ser testável sem canvas.

export interface ContourComponent {
  id: number;
  count: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Um componente é útil como camada se não for a imagem quase inteira nem ruído. */
export function isUsefulContourComponent(c: ContourComponent, gw: number, gh: number): boolean {
  const total = Math.max(1, gw * gh);
  const areaRatio = c.count / total;
  if (areaRatio < 0.004) return false; // ruído/pontinhos
  if (areaRatio > 0.72) return false; // imagem quase inteira: camada inútil
  const bboxW = (c.maxX - c.minX + 1) / Math.max(1, gw);
  const bboxH = (c.maxY - c.minY + 1) / Math.max(1, gh);
  if (bboxW >= 0.94 && bboxH >= 0.85 && areaRatio > 0.5) return false;
  return true;
}

export function filterUsefulContourComponents<T extends ContourComponent>(
  components: T[],
  gw: number,
  gh: number,
  max = 8,
): T[] {
  return components
    .filter((c) => isUsefulContourComponent(c, gw, gh))
    .sort((a, b) => b.count - a.count)
    .slice(0, max);
}

export interface LassoPoint { x: number; y: number }

export function lassoBounds(points: LassoPoint[], width: number, height: number) {
  const minX = Math.max(0, Math.floor(Math.min(...points.map((p) => p.x))));
  const maxX = Math.min(width - 1, Math.ceil(Math.max(...points.map((p) => p.x))));
  const minY = Math.max(0, Math.floor(Math.min(...points.map((p) => p.y))));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(...points.map((p) => p.y))));
  return { minX, maxX, minY, maxY, width: Math.max(1, maxX - minX + 1), height: Math.max(1, maxY - minY + 1) };
}

/** Área do polígono marcado (shoelace) como fração da imagem. */
export function lassoAreaRatio(points: LassoPoint[], width: number, height: number): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum / 2) / Math.max(1, width * height);
}

export type LassoVerdict = 'ok' | 'pequena' | 'grande';
export function lassoVerdict(points: LassoPoint[], width: number, height: number): LassoVerdict {
  const ratio = lassoAreaRatio(points, width, height);
  if (ratio < 0.002) return 'pequena';
  if (ratio > 0.92) return 'grande';
  return 'ok';
}

/** Nome da camada criada à mão: o que o João escreveu manda; senão o objeto da visão. */
export function lassoLayerName(typed: string, visionLabel?: string): string {
  const clean = typed.trim().slice(0, 40);
  if (clean) return `Objeto: ${clean}`;
  if (visionLabel) return `Objeto: ${visionLabel}`;
  return 'Objeto: objeto marcado';
}
