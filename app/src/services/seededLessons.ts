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
  {
    id: 'seed_daily_2026_12_15_remover_fundo_contorno',
    category: 'style',
    summary:
      'Remover fundo / completar contorno: a franja clara ou colorida à volta do objeto vem de píxeis semitransparentes (alfa 10-60%) que ainda guardam a cor do fundo antigo (C_obs = alfa*F + (1-alfa)*B). Correção leve em 3 passagens só no canal alfa/RGB da borda, sem inventar objeto: (1) encolher a máscara 1-2px (choke proporcional: max(1, round(0,002*min(largura,altura))), teto 4px) para cortar o anel mais contaminado; (2) suavizar a borda (feather gaussiano ~0,75x o choke) só no alfa, nunca desfocar o RGB do objeto; (3) descontaminar a cor da franja com F = clamp((C_obs - (1-alfa)*B_local)/alfa, 0, 255), estimando B_local dos píxeis vizinhos transparentes e protegendo alfa<0,05; onde faltarem píxeis junto ao objeto, propagar a cor dos píxeis opacos vizinhos do objeto para a banda semitransparente. Fechar pequenas falhas/buracos encostados ao objeto antes do feather. Diagnosticar: franja só em fundo escuro = contaminação de cor; borda serrilhada = máscara dura sem feather; franja só após reduzir = premultiplicação. Exportar PNG com alfa reto (straight), redimensionar só depois de descontaminar. Registar método/sujeito/cobertura/modo de falha e pares original+máscara+resultado+feedback para treino futuro, sem afirmar aprendizagem antes de treino real.',
    context:
      'Lição diária 2026-12-15 (backlog do Joao: Completar contorno). Fontes: artaimis.com/guides/ai-transparent-png-white-halo-2px-matte-choke-edge-math; nandai.org/blog/alpha-matting-luminance-trimap-edge-decontamination-browser; comfy.icu/node/1hew_ImageAlphaEdge.',
    sentiment: 'positive',
    createdAt: 1797357120000,
  },
  {
    id: 'seed_daily_2026_12_16_fecho_morfologico_contorno',
    category: 'style',
    summary:
      'Completar contorno implementado (v328) com fecho morfológico do alfa: dilatar (máximo local) seguido de erodir (mínimo local) com o mesmo raio fecha buracos e falhas mais estreitos que 2x o raio sem fazer o objeto crescer; raio 1 em imagens pequenas e 2 a partir de 720px no lado menor, nunca maior, para não juntar objetos próximos nem apagar detalhe fino (cabelo, raios de roda). Píxeis preenchidos pelo fecho onde o RGB era fundo pintam-se com a cor propagada dos vizinhos opacos do objeto (média ponderada por alfa ao quadrado); a banda semitransparente descontamina-se com F=(C-(1-a)*B)/a usando B dos vizinhos transparentes, protegendo alfa baixo; feather só no alfa, nunca desfocar o RGB do objeto. Testar sempre com fixture antes/depois (buraco dentro, entalhe na borda, franja colorida, fundo limpo) e registar píxeis fechados/descontaminados com o feedback para o treino futuro, sem afirmar aprendizagem antes de treino real.',
    context:
      'Lição diária 2026-12-16 (implementação do backlog Completar contorno). Fontes: docs.opencv.org/4.13.0/d9/d61/tutorial_py_morphological_ops.html (fecho = dilatação seguida de erosão, fecha pequenos buracos); lição 2026-12-15 para a descontaminação da franja.',
    sentiment: 'positive',
    // 2026-12-16T17:52:00Z — momento da execução diária que criou a lição.
    createdAt: 1797443520000,
  }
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
