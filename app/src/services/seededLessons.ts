import { LearnedLesson } from '../types/spaceMemory';

// Lições diárias verificadas que viajam com a app. O merge é por id estável:
// entra uma vez nas lições guardadas no telemóvel, sem apagar nem duplicar
// as lições que o utilizador já tem.
export const SEEDED_LESSONS: LearnedLesson[] = [
  {
    id: 'seed_v441_flux_professor_sdxl_aluno',
    category: 'style',
    summary: 'Space Memory imagens (atual): FLUX.1 schnell via ponte Cloudflare é o professor (≈57 imagens grátis/dia, repõe 00:00 UTC, contador local nas Imagens); SDXL no Kaggle é o aluno («A nossa», fila Render com RENDER_TOKEN, só gera com a sessão Kaggle ligada); modos FLUX só / A nossa só / Ambas. Sem Pollinations, Puter, OVH ou Leve — removidos, não re-adicionar. Chat pede imagem → gera no chat e guarda na Galeria; prompt-only não gera.',
    context: 'Atualização v441 (2026-12-20): lições antigas de jogo removidas das seeds; estado FLUX/SDXL confirmado no código v440.',
    sentiment: 'positive',
    createdAt: 1797780000000,
  },
  {
    id: 'seed_v441_texto_design_ortografia',
    category: 'style',
    summary: 'Texto em imagem com ortografia garantida: o modelo gera imagem limpa com espaço calmo e zero letras; a ferramenta compõe o texto exato por código em canvas (3 estilos: editorial, elegante, moderno). Nunca confiar no modelo para escrever letras em português. Chat: «cria uma imagem de Lisboa com o texto «Lisboa ao entardecer»»; Imagens: campo dedicado «Texto na imagem». Rota SDXL/Kaggle ainda não compõe à chegada.',
    context: 'v440 texto-design + v441 campo dedicado nas Imagens (2026-12-20).',
    sentiment: 'positive',
    createdAt: 1797780001000,
  },
  {
    id: 'seed_v441_conta_entrada_convidado',
    category: 'style',
    summary: 'Conta Space Memory: página de entrada real (Entrar/Criar conta, email+senha, recuperar conta neutro, convidado visível e completo, escolha lembrada, sair volta ao login sem apagar dados locais). Email verificado é preciso para sincronizar/feedback/exemplos; link mágico só em Definições → Conta; sem campos técnicos visíveis. Login não é consentimento de treino — feedback/exemplos coletivos são opt-in separados.',
    context: 'v433–v439 login/contas (2026-12-18), seed registada em v441.',
    sentiment: 'positive',
    createdAt: 1797780002000,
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
