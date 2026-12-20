// definicoes-por-intencao-v442: Definições agrupadas por intenção (padrão
// ChatGPT/Gemini/Claude/Canva): índice no topo, âncoras, 1 linha simples
// por grupo e estado visível. Não move nem altera as secções existentes —
// em especial a do RENDER_TOKEN, que fica exatamente como estava.
export const SETTINGS_UX_V442 = 'definicoes-por-intencao-v442';

export type SettingsGroupId =
  | 'conta' | 'personalizacao' | 'modelos-chaves' | 'criacao'
  | 'privacidade-dados' | 'aparencia-acessibilidade' | 'ajuda-sobre';

export interface SettingsGroup {
  id: SettingsGroupId;
  label: string;
  /** 1 linha simples: para que serve, em linguagem de telemóvel. */
  hint: string;
  /** Secção que o índice abre e para onde faz scroll. */
  target: string;
}

export const SETTINGS_GROUPS: SettingsGroup[] = [
  { id: 'conta', label: '👤 Conta', hint: 'Entrar, sair e sincronizar — opcional, nada fica bloqueado', target: 'account' },
  { id: 'personalizacao', label: '🎨 Personalização', hint: 'Regras, skills e o que a IA lembra de ti (editável)', target: 'rules' },
  { id: 'modelos-chaves', label: '🔑 Modelos e chaves', hint: 'Motores de chat/imagem e as tuas chaves, só neste telemóvel', target: 'connections' },
  { id: 'criacao', label: '🎬 Criação', hint: 'Recetor de vídeo/imagem: o clipe volta sozinho à Biblioteca', target: 'videoReceiver' },
  { id: 'privacidade-dados', label: '🔒 Privacidade e dados', hint: 'Consentimentos separados, backup e apagar os teus dados', target: 'privacy' },
  { id: 'aparencia-acessibilidade', label: '♿ Aparência e acessibilidade', hint: 'Texto maior, menos animações e contraste reforçado', target: 'appearance' },
  { id: 'ajuda-sobre', label: 'ℹ️ Ajuda e sobre', hint: 'Versão, o que a app faz e os limites honestos', target: 'about' },
];

/** Âncora estável de cada secção das Definições (índice + scroll). */
export const settingsAnchorId = (sectionId: string) => `definicoes-${sectionId}`;

// --- Acessibilidade guardada neste telemóvel (sem conta, sem servidor) ---
export interface A11yPrefs { textoGrande: boolean; semAnimacao: boolean; contraste: boolean }
export const A11Y_KEY = 'sm_a11y_v442';
export const A11Y_DEFAULT: A11yPrefs = { textoGrande: false, semAnimacao: false, contraste: false };

export function loadA11yPrefs(): A11yPrefs {
  try {
    const raw = localStorage.getItem(A11Y_KEY);
    if (!raw) return { ...A11Y_DEFAULT };
    const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
    return {
      textoGrande: !!parsed.textoGrande,
      semAnimacao: !!parsed.semAnimacao,
      contraste: !!parsed.contraste,
    };
  } catch { return { ...A11Y_DEFAULT }; }
}

export function applyA11yPrefs(prefs: A11yPrefs): void {
  try {
    const root = document.documentElement;
    root.classList.toggle('sm-texto-grande', prefs.textoGrande);
    root.classList.toggle('sm-sem-animacao', prefs.semAnimacao);
    root.classList.toggle('sm-contraste', prefs.contraste);
  } catch { /* sem DOM (testes) */ }
}

export function saveA11yPrefs(prefs: A11yPrefs): A11yPrefs {
  try { localStorage.setItem(A11Y_KEY, JSON.stringify(prefs)); } catch { /* armazenamento cheio */ }
  applyA11yPrefs(prefs);
  return prefs;
}

/** Estados vazios que ensinam + 1 ação (padrão P0 dos concorrentes). */
export const EMPTY_STATES_V442 = {
  galeria: 'A tua galeria começa aqui: descreve uma imagem em português e ela fica guardada neste telemóvel. Marca Fixe/Não fixe para a nossa IA aprender o teu gosto.',
  videosPedidos: 'Ainda sem pedidos de vídeo. Escreve a cena (ou anexa uma foto), guarda o pedido e gera grátis no Kaggle/Colab — o clipe volta sozinho à Biblioteca pelo recetor.',
  videosBiblioteca: 'Biblioteca vazia: os clipes gerados aparecem aqui para validares Fixe/Não fixe. Os Fixe ficam protegidos e nunca são apagados automaticamente.',
} as const;

export function validateSettingsUxV442(): boolean {
  const ids = SETTINGS_GROUPS.map((g) => g.id);
  return SETTINGS_GROUPS.length === 7
    && new Set(ids).size === 7
    && SETTINGS_GROUPS.every((g) => g.label.length > 3 && g.hint.length > 20 && !!g.target)
    && settingsAnchorId('videoReceiver') === 'definicoes-videoReceiver'
    && Object.values(EMPTY_STATES_V442).every((t) => t.length > 60)
    && A11Y_DEFAULT.textoGrande === false;
}
