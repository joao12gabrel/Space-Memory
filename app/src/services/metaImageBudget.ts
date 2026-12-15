// v94: teto duro local Meta Muse Image.
// Preço Meta: US$0,01 por imagem gerada com sucesso. Para nunca passar do
// orçamento pedido, contabilizamos conservadoramente €0,01 por imagem e
// paramos no primeiro limite atingido: 200 imagens OU €2,00 estimados.
export const META_IMAGE_CAP_IMAGES = 200;
export const META_IMAGE_CAP_EUR_CENTS = 200;
export const META_IMAGE_COST_EUR_CENTS = 1;
export const META_IMAGE_MODEL = 'muse-image-1.0';
const STORAGE_KEY = 'sm_meta_image_budget_v94';

export interface MetaImageBudget {
  /** Imagens Meta confirmadas com sucesso neste ciclo de orçamento. */
  count: number;
  /** Reservas em curso/desconhecidas: contam para o teto até serem libertadas. */
  reserved: number;
  spentEurCents: number;
  remainingImages: number;
  remainingEurCents: number;
  exhausted: boolean;
  warning: string;
  updatedAt: string;
}

interface StoredBudget { count?: number; reserved?: number; updatedAt?: string }

function readStored(): Required<StoredBudget> {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredBudget) : {};
    return {
      count: Math.max(0, Math.min(META_IMAGE_CAP_IMAGES, Math.floor(Number(parsed.count) || 0))),
      reserved: Math.max(0, Math.min(META_IMAGE_CAP_IMAGES, Math.floor(Number(parsed.reserved) || 0))),
      updatedAt: String(parsed.updatedAt || ''),
    };
  } catch {
    return { count: 0, reserved: 0, updatedAt: '' };
  }
}

function writeStored(count: number, reserved: number): MetaImageBudget {
  const safeCount = Math.max(0, Math.min(META_IMAGE_CAP_IMAGES, Math.floor(count)));
  const safeReserved = Math.max(0, Math.min(META_IMAGE_CAP_IMAGES - safeCount, Math.floor(reserved)));
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ count: safeCount, reserved: safeReserved, updatedAt: new Date().toISOString() }));
    }
  } catch {
    try { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('sm-storage-warning', { detail: 'Não consegui guardar o contador Meta (armazenamento cheio): confirma o gasto no painel Meta antes de gerar outra.' })); } catch { /* best-effort */ }
  }
  return describe(safeCount, safeReserved);
}

function describe(count: number, reserved: number): MetaImageBudget {
  const used = count + reserved;
  const spentEurCents = used * META_IMAGE_COST_EUR_CENTS;
  const remainingImages = Math.max(0, META_IMAGE_CAP_IMAGES - used);
  const remainingEurCents = Math.max(0, META_IMAGE_CAP_EUR_CENTS - spentEurCents);
  const exhausted = remainingImages <= 0 || remainingEurCents < META_IMAGE_COST_EUR_CENTS;
  const warning = exhausted
    ? `⛔ Limite Meta atingido: ${used}/${META_IMAGE_CAP_IMAGES} imagens · €${(spentEurCents / 100).toFixed(2)}/€2,00 estimados. Não gasto mais.`
    : used >= 190
      ? `⚠️ Quase no limite Meta: faltam ${remainingImages} imagens (€${(remainingEurCents / 100).toFixed(2)} estimados).`
      : used >= 180
        ? `⚠️ Aviso Meta: ${used}/${META_IMAGE_CAP_IMAGES} imagens usadas; faltam ${remainingImages}.`
        : used >= 150
          ? `Aviso Meta: ${used}/${META_IMAGE_CAP_IMAGES} imagens usadas; faltam ${remainingImages}.`
          : '';
  return {
    count,
    reserved,
    spentEurCents,
    remainingImages,
    remainingEurCents,
    exhausted,
    warning,
    updatedAt: readStored().updatedAt,
  };
}

export function getMetaImageBudget(): MetaImageBudget {
  const s = readStored();
  return describe(s.count, s.reserved);
}

/** Reserva 1 imagem ANTES do pedido pago. Devolve null se o teto já foi atingido. */
export function reserveMetaImage(): MetaImageBudget | null {
  const s = readStored();
  if (s.count + s.reserved >= META_IMAGE_CAP_IMAGES) return null;
  if ((s.count + s.reserved + 1) * META_IMAGE_COST_EUR_CENTS > META_IMAGE_CAP_EUR_CENTS) return null;
  return writeStored(s.count, s.reserved + 1);
}

/** Sucesso confirmado pela Meta: reserva passa a gasto. */
export function commitMetaImage(): MetaImageBudget {
  const s = readStored();
  return writeStored(Math.min(META_IMAGE_CAP_IMAGES, s.count + 1), Math.max(0, s.reserved - 1));
}

/** Falha confirmada/sem cobrança: liberta a reserva. */
export function releaseMetaImageReservation(): MetaImageBudget {
  const s = readStored();
  return writeStored(s.count, Math.max(0, s.reserved - 1));
}

/** Só para um NOVO orçamento autorizado pelo Joao na Meta. Nunca automático. */
export function resetMetaImageBudget(): MetaImageBudget {
  return writeStored(0, 0);
}

export function metaImageBudgetLabel(budget: MetaImageBudget = getMetaImageBudget()): string {
  const used = budget.count + budget.reserved;
  return `${used}/${META_IMAGE_CAP_IMAGES} imagens · €${(budget.spentEurCents / 100).toFixed(2)}/€2,00 estimados · faltam ${budget.remainingImages}`;
}
