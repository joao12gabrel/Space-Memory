// v127: Skills adaptativas. Auto-skills nascem da conversa/projetos/feedback
// (evidência contada, sem inventar), skills personalizadas são do utilizador
// nas Definições, e a skill de desenho aprende a lógica do artista para
// ASSISTIR (sugerir), nunca fazer tudo por ele.
import type { GalleryItem, LearnedLesson, Project, UserRule } from '../types/spaceMemory';

export interface SpaceSkill {
  id: string;
  name: string;
  description: string;
  instructions: string;
  triggers: string[]; // palavras-chave; vazio = sempre ativa (custom)
  source: 'auto' | 'custom' | 'drawing';
  active: boolean;
  confidence: number; // 0..100, por evidência
  evidence: number;
  uses: number;
  successes: number;
  createdAt: number;
  updatedAt: number;
}

const KEY = 'sm_skills_v127';
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const DRAWING_SKILL_ID = 'skill_drawing_artist';
export const GAME3D_SKILL_ID = 'skill_3d_game_intelligent'; // skill-3d-inteligente-v188
export const GAME_AUDIO_SKILL_ID = 'skill_game_audio_adaptive'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204

export function defaultSkills(): SpaceSkill[] {
  const now = Date.now();
  const base = { active: true, uses: 0, successes: 0, createdAt: now, updatedAt: now };
  return [
    { ...base, id: 'skill_code_mobile', name: 'Código mobile testado', source: 'auto', confidence: 60, evidence: 0,
      description: 'Código HTML/JS pensado para telemóvel, testado em sandbox.',
      triggers: ['codigo', 'html', 'javascript', 'python', 'app', 'site', 'bug', 'erro'],
      instructions: 'Código mobile-first em português: simples, testável no telemóvel, sem assumir computador. A Space Memory foca Conversa, Imagens e Vídeos; nunca sugiras rotas/atalhos de jogo da app antiga. Corrige a causa, não repitas erros marcados.' },
    { ...base, id: 'skill_research_sources', name: 'Pesquisa com fontes', source: 'auto', confidence: 60, evidence: 0,
      description: 'Factos atuais com fontes citadas, sem inventar.',
      triggers: ['pesquisa', 'fontes', 'internet', 'atual', 'preco', 'noticia', 'verifica', 'compara'],
      instructions: 'Pesquisa primeiro, cita [1][2], separa factos de suposições; se não houver fontes, diz que a pesquisa não devolveu fontes e assinala incerteza — nunca inventes.' },
    { ...base, id: 'skill_image_prompt', name: 'Imagem e prompt', source: 'auto', confidence: 55, evidence: 0,
      description: 'Prompts de imagem consistentes com o gosto aprendido.',
      triggers: ['imagem', 'foto', 'desenho', 'prompt', 'personagem', 'cartaz', 'logo'],
      instructions: 'Imagem: prompt claro com sujeito, estilo, luz, composição e o que evitar; mantém consistência de personagem/estilo dos projetos aprovados e evita os erros marcados como MAU.' },
    { ...base, id: DRAWING_SKILL_ID, name: 'Desenho: assistente do artista', source: 'drawing', confidence: 55, evidence: 0,
      description: 'Aprende a lógica do artista (ferramentas, trace, formas, cores, projetos) e sugere — não desenha tudo.',
      triggers: ['desenhar', 'desenho', 'esboco', 'trace', 'pincel', 'caneta', 'lapis', 'ilustracao', 'arte'],
      instructions: 'Desenho: ASSISTE, não faças tudo. Sugere próximo passo pequeno (forma, paleta, camada, trace, simetria) conforme o esboço e o histórico do artista; deixa a decisão e o traço para ele. Sugestões suaves, só em pausas, máx. 3.' },
  ];
}

export function loadSkills(): SpaceSkill[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSkills();
    const parsed = JSON.parse(raw) as SpaceSkill[];
    if (!Array.isArray(parsed) || !parsed.length) return defaultSkills();
    const defaults = defaultSkills();
    // v226: skills guardadas recebem instrucoes/triggers novos da app
    // (mantendo ativo/estatisticas), senao o telemovel ficava com skill velha.
    const merged = parsed.filter((s) => ![GAME3D_SKILL_ID, GAME_AUDIO_SKILL_ID, 'skill_theme_game'].includes(s.id)).map((s) => { // v388 skills de jogo fora do chat
      const d = defaults.find((x) => x.id === s.id);
      return d && s.source !== 'custom' ? { ...s, description: d.description, instructions: d.instructions, triggers: d.triggers } : s;
    });
    return [...merged, ...defaults.filter((d) => !parsed.some((s) => s.id === d.id))];
  } catch { return defaultSkills(); }
}

export function saveSkills(skills: SpaceSkill[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(skills.slice(0, 60))); } catch { /* quota */ }
}

const THEMES: Array<{ id: string; name: string; words: string[]; instructions: string }> = [
  { id: 'skill_theme_video', name: 'Vídeo e Reels', words: ['video', 'reel', 'instagram', 'cena', 'narracao', 'historia'],
    instructions: 'Vídeo: cenas curtas consistentes (personagens/roupa/voz), sem sobreposições nem frames parados, áudio limpo, rever antes de entregar; publicar só quando ele pedir.' },
  { id: 'skill_theme_marketing', name: 'Marketing e convites', words: ['marketing', 'convite', 'codigo de convite', 'seguidores', 'divulgar', 'publicar'],
    instructions: 'Marketing: prova visual sincronizada com a voz, sem legendas sobrepostas, código só no cartão final; publicar/comentar só quando ele pedir.' },
];

function countHits(text: string, words: string[]): number {
  return words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0);
}

/** Deriva/atualiza auto-skills a partir da conversa, lições, regras e galeria. */
export function deriveAutoSkills(
  current: SpaceSkill[],
  projects: Project[],
  lessons: LearnedLesson[],
  gallery: GalleryItem[],
  rules: UserRule[]
): SpaceSkill[] {
  const chatText = norm(projects.flatMap((p) => (p.conversations || []).flatMap((c) => c.messages.map((m) => m.content))).join(' '));
  const lessonText = norm(lessons.map((l) => `${l.summary} ${l.context || ''}`).join(' '));
  const all = `${chatText} ${lessonText} ${norm(rules.map((r) => r.text).join(' '))}`;
  const corrections = countHits(all, ['corrige', 'errado', 'nao repete', 'repetiu', 'bug', 'nao funciona']);
  const approved = gallery.filter((g) => g.feedback === 'ok');
  const rejected = gallery.filter((g) => g.feedback === 'nok');
  const drawings = gallery.filter((g) => (g.tags || []).includes('desenho-manual') || g.provider.includes('desenho manual'));
  const traces = drawings.filter((g) => (g.tags || []).includes('trace'));
  const guesses = drawings.map((g) => g.drawingGuess).filter(Boolean) as string[];
  const styles = Array.from(new Set(approved.map((g) => g.style).filter(Boolean))).slice(0, 3);
  const now = Date.now();

  const patch = (skill: SpaceSkill): SpaceSkill => {
    let evidence = countHits(all, skill.triggers.map(norm));
    let extra = '';
    if (skill.id === 'skill_code_mobile') { evidence += corrections; if (corrections >= 2) extra = ` Já houve ${corrections} correções: verifica em sandbox e não repitas erros.`; }
    if (skill.id === 'skill_image_prompt') {
      evidence += approved.length + rejected.length;
      if (styles.length) extra = ` Estilos aprovados: ${styles.join(', ')}.`;
      if (rejected.length) extra += ` Evita repetir os ${rejected.length} erro(s) marcados MAU (${rejected.map((g) => g.feedbackNote).filter(Boolean).slice(0, 2).join('; ')}).`;
    }
    if (skill.id === DRAWING_SKILL_ID) {
      evidence += drawings.length * 2;
      const logic = [
        drawings.length ? `${drawings.length} desenho(s) guardado(s)` : '',
        traces.length ? `${traces.length} por trace (gosta de copiar linha a linha: sugere foto com opacidade/linhas)` : '',
        guesses.length ? `temas percebidos: ${Array.from(new Set(guesses)).slice(0, 4).join(', ')}` : '',
      ].filter(Boolean).join(' · ');
      if (logic) extra = ` Lógica do artista aprendida: ${logic}. Sugere a partir disto, sem desenhar por ele.`;
    }
    const confidence = Math.min(95, 50 + evidence * 4 + (skill.successes > 0 ? 5 : 0));
    const baseInstructions = skill.instructions.split(' Já houve ')[0].split(' Estilos aprovados:')[0].split(' Lógica do artista aprendida:')[0];
    return { ...skill, evidence, confidence, instructions: baseInstructions + extra, updatedAt: now };
  };

  let next = current.filter((s) => ![GAME3D_SKILL_ID, GAME_AUDIO_SKILL_ID, 'skill_theme_game'].includes(s.id)).map((s) => (s.source === 'custom' ? s : patch(s))); // v388
  // Temas novos só nascem com evidência real na conversa (≥3 sinais).
  for (const theme of THEMES) {
    const hits = countHits(all, theme.words);
    if (hits >= 3 && !next.some((s) => s.id === theme.id)) {
      next = [...next, { id: theme.id, name: theme.name, description: `Auto-skill criada da conversa (${hits} sinais).`,
        instructions: theme.instructions, triggers: theme.words, source: 'auto', active: true,
        confidence: Math.min(90, 50 + hits * 4), evidence: hits, uses: 0, successes: 0, createdAt: now, updatedAt: now }];
    }
  }
  return next;
}
export function selectSkillsForPrompt(prompt: string, skills: SpaceSkill[], limit = 4): SpaceSkill[] {
  const text = norm(prompt);
  return skills
    .filter((s) => s.active && ![GAME3D_SKILL_ID, GAME_AUDIO_SKILL_ID, 'skill_theme_game'].includes(s.id)) // v388
    .map((s) => {
      const hits = s.triggers.filter((t) => text.includes(norm(t))).length;
      const always = s.source === 'custom' && s.triggers.length === 0;
      return { s, score: hits * 10 + (always ? 5 : 0) + s.confidence / 100 };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.s);
}

export function buildSkillsPromptBlock(prompt: string, skills: SpaceSkill[]): string {
  const selected = selectSkillsForPrompt(prompt, skills);
  if (!selected.length) return '';
  return `\nSKILLS ATIVAS PARA ESTE PEDIDO (adapta-te; não as menciones sem necessidade):\n${selected.map((s) => `- ${s.name}: ${s.instructions}`).join('\n')}`;
}

export function recordSkillUse(skills: SpaceSkill[], prompt: string, success: boolean): SpaceSkill[] {
  const ids = new Set(selectSkillsForPrompt(prompt, skills).map((s) => s.id));
  if (!ids.size) return skills;
  return skills.map((s) => (ids.has(s.id)
    ? { ...s, uses: s.uses + 1, successes: s.successes + (success ? 1 : 0), confidence: Math.min(97, Math.max(30, s.confidence + (success ? 1 : -2))), updatedAt: Date.now() }
    : s));
}

export const skillsVersion = 'chat-sem-skills-jogo-v388+casas-portas-escadas-subterraneo-folego-missoes-projeto-v237+swipe-animais-semaforos-som-espacial-v236+skills-v127+skill-3d-inteligente-v188+audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204+skill-criador-jogos-zero-fontes-datasets-imagem-v217+game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218+soco-fisica-sem-atravessar-vida-hud-opcional-v227+glb-npc-inimigo-heroi-bracos-swipe-camara-v228+skins-acessorios-armas-veiculos-fontes-glb-v229 +swipe-opcional-lava-mortal-agua-aviso-v230+sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231+morte-mensagens-ambiente-contagem-publico-v232+rapier-kaykit-kenney-v233+pes-chao-personagens-variados-export-pwa-apk-v234';
