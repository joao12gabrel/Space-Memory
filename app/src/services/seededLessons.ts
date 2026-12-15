import { LearnedLesson } from '../types/spaceMemory';

// Lições diárias verificadas que viajam com a app. O merge é por id estável:
// entra uma vez nas lições guardadas no telemóvel, sem apagar nem duplicar
// as lições que o utilizador já tem.
export const SEEDED_LESSONS: LearnedLesson[] = [
  {
    id: 'seed_daily_2026_12_14_mobile_games',
    category: 'style',
    summary:
      'Jogos/apps HTML mobile-first: usar Pointer Events (pointerdown/move/up/cancel + setPointerCapture), tratar pointercancel como levantar o dedo e manter botões táteis visíveis ≥44×44px além de setas/WASD; touch-action:none na área de jogo/canvas, manipulation nos botões/menus, overscroll-behavior:none e user-select:none na superfície de jogo, sem confiar em user-scalable=no; canvas com tamanho CSS do viewport visível, buffer CSS×devicePixelRatio com teto 2, ctx.setTransform(dpr,0,0,dpr,0,0), só redimensionar o buffer quando o tamanho muda, relayout em resize/orientação (ResizeObserver quando possível) e nunca esticar sprites/hitboxes (letterbox ou layout responsivo); na sandbox simular toque nos botões e confirmar mudança de estado, dizendo honestamente se não confirmar.',
    context:
      'Lição diária 2026-12-14. Fontes: vibestackweekly.com/touch-controls-for-html5-games; frontrow.games/guides/make-your-browser-game-work-on-a-phone; html5gamesstudio.com/guides/html5-game-scaling; web.dev/articles/canvas-hidipi.',
    sentiment: 'positive',
    // 2026-12-14T17:52:00Z — momento da execução diária que criou a lição.
    createdAt: 1797270720000,
  },
  {
    id: 'seed_v229_skins_veiculos_fontes_glb',
    category: 'style',
    summary:
      'Space Memory Jogo 3D v229: skins vestem o herói articulado que anda (ninja/polícia/futebolista/pirata/astronauta/cavaleiro/motoqueiro/praia/robô/rei/explorador) com acessórios (boné/chapéu/capacete/coroa/óculos/mochila/capa/escudo/auscultadores); armas com pega real na mão (duas mãos espingarda/arco), sem atravessar o corpo; veículos conduzíveis carro/polícia/helicóptero/barco/mota/bicicleta/camião (Y entra/sai); barra de vida estilo GTA segmentada 0..100% com fantasma de dano; fontes GLB licenciadas Khronos Sample Assets + three.js examples (licença por modelo) além de Poly Haven/ambientCG/Gobkit/Sketchfab/Openverse/Kenney/Quaternius/OpenGameArt/Poly Pizza; GLB importado é NPC/inimigo/prop, nunca jogador. Chat executa skins/acessórios/veículos/barra de vida.',
    context: 'Atualização v229 pedida pelo Joao (2026-12-15): menu de skins, acessórios, armas, transportes, barra GTA e mais fontes GLB licenciadas; skill+dataset atualizados.',
    sentiment: 'positive',
    createdAt: 1797323100000,
  },
];

export function mergeSeededLessons(existing: LearnedLesson[]): LearnedLesson[] {
  const safeExisting = Array.isArray(existing) ? existing : [];
  const byId = new Map<string, LearnedLesson>();

  // Primeiro as lições do utilizador, na ordem guardada (mais recentes primeiro).
  for (const lesson of safeExisting) {
    if (lesson && typeof lesson.id === 'string' && lesson.id && !byId.has(lesson.id)) {
      byId.set(lesson.id, lesson);
    }
  }

  // Seeds novas entram no início para serem usadas já; seeds existentes são
  // atualizadas no conteúdo sem duplicar e sem perder a data original.
  const mergedSeeds: LearnedLesson[] = [];
  for (const seed of SEEDED_LESSONS) {
    const current = byId.get(seed.id);
    if (current) {
      byId.set(seed.id, {
        ...current,
        category: seed.category,
        summary: seed.summary,
        context: seed.context,
        sentiment: seed.sentiment,
        createdAt: current.createdAt || seed.createdAt,
      });
    } else {
      mergedSeeds.push(seed);
    }
  }

  return [...mergedSeeds, ...byId.values()].slice(0, 120);
}
