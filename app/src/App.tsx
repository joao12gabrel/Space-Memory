import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Menu, MessageSquare, Settings } from 'lucide-react';
import { ChatView } from './components/ChatView';
import { ImageEditorModal } from './components/ImageEditorModal';
import { ImagesView } from './components/ImagesView';
import { Mascot } from './components/Mascot';
import { MenuDrawer } from './components/MenuDrawer';
import { SettingsModal, SettingsSectionId } from './components/SettingsModal';
import {
  generateRealImageFree,
  RealImageError,
  resetProviderCooldowns,
  sendChatMessage,
} from './services/aiRouter';
import { buildMultimodalLesson } from './services/learningInbox';
import { deriveAutoSkills, loadSkills, recordSkillUse, saveSkills, type SpaceSkill } from './services/skills';
import { mergeSeededLessons } from './services/seededLessons';
import { analyzeExternalImage, applyImageLearning } from './services/imageLearning';
import { advanceStudyState, fetchDailyStudyItems, loadDatasetStudyState, nextConcept, saveDatasetStudyState, shouldRunDatasetStudy } from './services/datasetStudy';
import {
  buildUpdatedProjectSummary,
  detectChatProjectCommand,
  extractPersistentMemories,
} from './services/memoryEngine';
import {
  createDefaultConversation,
  createDefaultProjects,
  deriveConversationTitle,
  getActiveConversation,
  loadActiveProjectId,
  loadGallery,
  loadGalleryIndexedDb,
  loadLessons,
  loadMemoryProfile,
  loadProjects,
  loadRules,
  loadSettings,
  normalizeProject,
  saveActiveProjectId,
  saveGallery,
  saveLessons,
  saveMemoryProfile,
  saveProjects,
  saveRules,
  saveSettings,
} from './services/storage';
import {
  generateProgrammaticSvg,
  parseImportedSvgToLayers,
  vectorizeCanvasToFullSvg,
} from './services/svgStudio';
import {
  AppSettings,
  AppTab,
  ChatAttachment,
  ChatMessage,
  GalleryItem,
  ImageGenerationMode,
  LearnedLesson,
  MemoryFact,
  MemoryProfile,
  Project,
  RuleScope,
  SpaceMemoryBackup,
  UserRule,
} from './types/spaceMemory';

export default function App() {
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [activeProjectId, setActiveProjectId] = useState<string>(() =>
    loadActiveProjectId(projects)
  );
  const [rules, setRules] = useState<UserRule[]>(() => loadRules());
  const [lessons, setLessons] = useState<LearnedLesson[]>(() => loadLessons());
  const [memoryProfile, setMemoryProfile] = useState<MemoryProfile>(() => loadMemoryProfile());
  const [gallery, setGallery] = useState<GalleryItem[]>(() => loadGallery());
  const [galleryHydrated, setGalleryHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [skills, setSkills] = useState<SpaceSkill[]>(() => loadSkills());

  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId | null>(null);
  const [editingImage, setEditingImage] = useState<GalleryItem | null>(null);

  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStatus, setThinkingStatus] = useState('');
  const [streamingMessage, setStreamingMessage] = useState<{
    content: string;
    providerLabel: string;
  } | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageProgress, setImageProgress] = useState('');
  const [highlightedImageId, setHighlightedImageId] = useState<string | null>(null);
  const [imageError, setImageError] = useState<{
    message: string;
    details: string[];
    prompt: string;
    mode: ImageGenerationMode;
  } | null>(null);

  const chatAbortRef = useRef<AbortController | null>(null);
  const imageAbortRef = useRef<AbortController | null>(null);
  const pendingLocalRef = useRef<{
    projectId: string;
    convId: string;
    text: string;
    attachments: ChatAttachment[];
    rules: UserRule[];
    lessons: LearnedLesson[];
    userName: string;
    memoryProfile: MemoryProfile;
    project: Project;
    history: ChatMessage[];
  } | null>(null);
  const forcedLocalAbortRef = useRef(false);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  useEffect(() => {
    saveRules(rules);
  }, [rules]);

  useEffect(() => {
    saveLessons(lessons);
  }, [lessons]);

  useEffect(() => {
    saveMemoryProfile(memoryProfile);
  }, [memoryProfile]);

  useEffect(() => {
    let alive = true;
    loadGalleryIndexedDb().then((stored) => {
      if (!alive) return;
      if (stored.length) {
        setGallery((prev) => {
          const byId = new Map<string, GalleryItem>();
          [...stored, ...prev].forEach((item) => byId.set(item.id, item));
          return Array.from(byId.values()).sort((a,b)=>b.createdAt-a.createdAt).slice(0,240);
        });
      }
      setGalleryHydrated(true);
    }).catch(() => { if (alive) setGalleryHydrated(true); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (galleryHydrated) saveGallery(gallery);
  }, [gallery, galleryHydrated]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => { saveSkills(skills); }, [skills]);

  // Auto-skills adaptam-se à conversa/projetos/feedback/galeria (sem apagar
  // skills personalizadas nem reativar as que o João desligou).
  useEffect(() => {
    if (!settings.autoLearnEnabled) return;
    setSkills((prev) => {
      const next = deriveAutoSkills(prev, projects, lessons, gallery, rules);
      const strip = (list: SpaceSkill[]) => JSON.stringify(list.map(({ updatedAt, ...rest }) => rest));
      return strip(next) === strip(prev) ? prev : next;
    });
  }, [projects, lessons, gallery, rules, settings.autoLearnEnabled]);

  const activeProject = useMemo(
    () => normalizeProject(projects.find((p) => p.id === activeProjectId) ?? projects[0]),
    [projects, activeProjectId]
  );

  const activeConversation = useMemo(
    () => getActiveConversation(activeProject),
    [activeProject]
  );

  const applicableRules = useMemo(
    () =>
      rules.filter((r) => {
        if (!r.active) return false;
        if (r.scope === 'general') return true;
        if (r.scope === 'project') return r.projectId === activeProject.id;
        return r.chatId === activeConversation.id || r.chatId === activeProject.id;
      }),
    [rules, activeProject.id, activeConversation.id]
  );

  const addLessonSilently = (lesson: Omit<LearnedLesson, 'id' | 'createdAt'>) => {
    if (!settings.autoLearnEnabled) return;
    setLessons((prev) => [
      {
        ...lesson,
        id: `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      },
      ...prev,
    ]);
  };

  const mutateProjectConversation = (
    projectId: string,
    conversationId: string,
    mutateMessages: (msgs: ChatMessage[]) => ChatMessage[],
    extra?: {
      autoTitle?: string;
      memorySummary?: string;
      topicKeywords?: string[];
    }
  ) => {
    const now = Date.now();
    setProjects((prev) =>
      prev.map((rawProj) => {
        if (rawProj.id !== projectId) return rawProj;
        const proj = normalizeProject(rawProj);
        const nextConvs = (proj.conversations || []).map((c) => {
          if (c.id !== conversationId) return c;
          const nextMsgs = mutateMessages(c.messages);
          const shouldAutoTitle =
            extra?.autoTitle &&
            c.messages.length === 0 &&
            /^(conversa geral|nova conversa(?:\s+\d+)?)$/i.test(c.title.trim());
          return {
            ...c,
            title: shouldAutoTitle ? extra.autoTitle! : c.title,
            messages: nextMsgs,
            updatedAt: now,
          };
        });
        const nextActive =
          nextConvs.find((c) => c.id === proj.activeConversationId) ?? nextConvs[0];
        return {
          ...proj,
          conversations: nextConvs,
          activeConversationId: nextActive.id,
          messages: nextActive.messages,
          memorySummary: extra?.memorySummary ?? proj.memorySummary,
          topicKeywords: extra?.topicKeywords ?? proj.topicKeywords,
          updatedAt: now,
        };
      })
    );
  };

  const handleCreateProject = (name: string) => {
    const id = `proj_${Date.now()}`;
    const baseConv = createDefaultConversation('Conversa geral', []);
    const nextProject: Project = {
      id,
      name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      conversations: [baseConv],
      activeConversationId: baseConv.id,
    };
    setProjects((prev) => [...prev, nextProject]);
    setActiveProjectId(id);
  };

  const handleRenameProject = (id: string, newName: string) => {
    const clean = newName.trim();
    if (!clean) return;
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: clean, updatedAt: Date.now() } : p))
    );
  };

  const handleDeleteProject = (id: string) => {
    // v121: apagar pasta nunca apaga imagens — passam para a primeira pasta restante.
    setGallery((prev) => {
      const remaining = projects.filter((x) => x.id !== id);
      const target = remaining[0]?.id || 'geral';
      return prev.map((g) => ((g.projectId || 'geral') === id ? { ...g, projectId: target } : g));
    });
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (remaining.length === 0) {
        const fresh = createDefaultProjects();
        setActiveProjectId(fresh[0].id);
        return fresh;
      }
      if (activeProjectId === id) {
        setActiveProjectId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleCreateConversation = (customTitle?: string) => {
    const cleanTitle = customTitle?.trim() || 'Nova conversa';
    const nextConv = createDefaultConversation(cleanTitle, []);
    setProjects((prev) =>
      prev.map((rawProj) => {
        if (rawProj.id !== activeProject.id) return rawProj;
        const proj = normalizeProject(rawProj);
        return {
          ...proj,
          conversations: [nextConv, ...(proj.conversations || [])],
          activeConversationId: nextConv.id,
          messages: [],
          updatedAt: Date.now(),
        };
      })
    );
    setActiveTab('chat');
  };

  const handleSelectConversation = (convId: string) => {
    setProjects((prev) =>
      prev.map((rawProj) => {
        if (rawProj.id !== activeProject.id) return rawProj;
        const proj = normalizeProject(rawProj);
        const found = (proj.conversations || []).find((c) => c.id === convId);
        if (!found) return proj;
        return {
          ...proj,
          activeConversationId: found.id,
          messages: found.messages,
        };
      })
    );
    setActiveTab('chat');
  };

  const handleRenameConversation = (convId: string, newTitle: string) => {
    const clean = newTitle.trim();
    if (!clean) return;
    setProjects((prev) =>
      prev.map((rawProj) => {
        if (rawProj.id !== activeProject.id) return rawProj;
        const proj = normalizeProject(rawProj);
        return {
          ...proj,
          conversations: (proj.conversations || []).map((c) =>
            c.id === convId ? { ...c, title: clean, updatedAt: Date.now() } : c
          ),
          updatedAt: Date.now(),
        };
      })
    );
  };

  const handleDeleteConversation = (convId: string) => {
    if (convId === activeConversation.id && isThinking) {
      handleStopThinking();
    }
    setProjects((prev) =>
      prev.map((rawProj) => {
        if (rawProj.id !== activeProject.id) return rawProj;
        const proj = normalizeProject(rawProj);
        const remaining = (proj.conversations || []).filter((c) => c.id !== convId);
        if (remaining.length === 0) {
          const fresh = createDefaultConversation('Conversa geral', []);
          return {
            ...proj,
            conversations: [fresh],
            activeConversationId: fresh.id,
            messages: [],
            updatedAt: Date.now(),
          };
        }
        const nextActive =
          proj.activeConversationId === convId
            ? remaining[0]
            : remaining.find((c) => c.id === proj.activeConversationId) ?? remaining[0];
        return {
          ...proj,
          conversations: remaining,
          activeConversationId: nextActive.id,
          messages: nextActive.messages,
          updatedAt: Date.now(),
        };
      })
    );
  };

  const handleStopThinking = () => {
    forcedLocalAbortRef.current = false;
    pendingLocalRef.current = null;
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    setIsThinking(false);
    setThinkingStatus('');
    setStreamingMessage(null);
  };

  const handleForceLocalNow = () => {
    // Sem motor local enlatado: parar é parar; nova tentativa vai a modelo real.
    handleStopThinking();
  };

  const handleSendMessage = async (text: string, attachments: ChatAttachment[], quote?: ChatMessage['quote']) => {
    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: text,
      createdAt: Date.now(),
      attachments: attachments.length > 0 ? attachments : undefined,
      quote,
    };

    const currentProject = activeProject;
    const projectId = currentProject.id;
    const convId = activeConversation.id;
    const priorHistory = activeConversation.messages;

    // 1. Extrai memória persistente automática (estilo de trabalho, ferramentas e factos)
    let latestProfile = memoryProfile;
    let projectKeywords = currentProject.topicKeywords || [];
    if (settings.autoLearnEnabled) {
      const memUpdate = extractPersistentMemories(text, currentProject, memoryProfile);
      latestProfile = memUpdate.nextProfile;
      projectKeywords = memUpdate.projectKeywords;
      if (memUpdate.newFactsCount > 0 || memUpdate.nextProfile !== memoryProfile) {
        setMemoryProfile(memUpdate.nextProfile);
      }
    }

    // 2. Deteta pedido direto no chat para montar/criar/abrir projeto
    const projCmd = detectChatProjectCommand(text, priorHistory, projects, currentProject);
    if (projCmd) {
      if (projCmd.type === 'create') {
        const newProjId = `proj_${Date.now()}`;
        const seedSummary = projCmd.inferredContext
          ? `Projeto iniciado a partir do chat: ${projCmd.inferredContext}`
          : `Projeto "${projCmd.projectName}" em construção.`;

        const confirmMsg: ChatMessage = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          content: `Criei e abri o projeto **${projCmd.projectName}** com o contexto guardado na memória persistente.\n\nTudo o que pedires ou gerares a partir de agora fica organizado dentro deste projeto.`,
          createdAt: Date.now(),
          providerLabel: 'Memória de Projeto',
          projectAction: {
            projectId: newProjId,
            projectName: projCmd.projectName,
            action: 'created',
          },
        };

        const initConv = createDefaultConversation(deriveConversationTitle(text), [
          userMessage,
          confirmMsg,
        ]);

        const createdProj: Project = {
          id: newProjId,
          name: projCmd.projectName,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          memorySummary: seedSummary,
          topicKeywords: projectKeywords,
          messages: initConv.messages,
          conversations: [initConv],
          activeConversationId: initConv.id,
        };

        setProjects((prev) => [...prev, createdProj]);
        setActiveProjectId(newProjId);
        addLessonSilently({
          category: 'fact',
          sentiment: 'positive',
          summary: `Projeto criado pelo chat: "${projCmd.projectName}"`,
        });
        return;
      }

      if (projCmd.type === 'switch' && projCmd.targetProjectId) {
        const targetId = projCmd.targetProjectId;
        const confirmMsg: ChatMessage = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          content: `Abri o projeto **${projCmd.projectName}** para continuares de onde paraste.`,
          createdAt: Date.now(),
          providerLabel: 'Memória de Projeto',
          projectAction: {
            projectId: targetId,
            projectName: projCmd.projectName,
            action: 'switched',
          },
        };
        setProjects((prev) =>
          prev.map((raw) => {
            if (raw.id !== targetId) return raw;
            const p = normalizeProject(raw);
            const targetConvId = p.activeConversationId!;
            const nextConvs = (p.conversations || []).map((c) =>
              c.id === targetConvId
                ? { ...c, messages: [...c.messages, userMessage, confirmMsg], updatedAt: Date.now() }
                : c
            );
            const activeC = nextConvs.find((c) => c.id === targetConvId) ?? nextConvs[0];
            return {
              ...p,
              conversations: nextConvs,
              messages: activeC.messages,
              updatedAt: Date.now(),
            };
          })
        );
        setActiveProjectId(targetId);
        return;
      }
    }

    mutateProjectConversation(
      projectId,
      convId,
      (msgs) => [...msgs, userMessage],
      {
        autoTitle: deriveConversationTitle(text),
        topicKeywords: projectKeywords,
        memorySummary: buildUpdatedProjectSummary(currentProject, text),
      }
    );

    let updatedRules = rules;
    if (settings.autoLearnEnabled) {
      const extracted = extractRulesFromPromptLocal(text, projectId);
      if (extracted.length > 0) {
        const newRules: UserRule[] = extracted
          .filter(
            (e) =>
              !rules.some((existing) => existing.text.toLowerCase() === e.text.toLowerCase())
          )
          .map((e) => ({
            id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            text: e.text,
            scope: e.scope,
            projectId: e.scope === 'project' ? projectId : undefined,
            chatId: e.scope === 'chat' ? projectId : undefined,
            active: true,
            source: 'auto',
            createdAt: Date.now(),
          }));

        if (newRules.length > 0) {
          updatedRules = [...newRules, ...rules];
          setRules(updatedRules);
          addLessonSilently({
            category: 'preference',
            summary: `Preferência detetada: ${newRules[0].text}`,
            sentiment: 'neutral',
          });
        }
      }
    }

    chatAbortRef.current?.abort();
    const abortCtrl = new AbortController();
    chatAbortRef.current = abortCtrl;
    forcedLocalAbortRef.current = false;
    setIsThinking(true);
    setThinkingStatus(settings.reasoningMode === 'super' ? 'Super raciocínio: a analisar e verificar…' : settings.reasoningMode === 'basic' ? 'A responder rápido…' : 'A pensar…');
    setStreamingMessage(null);

    const scopedRules = updatedRules.filter(
      (r) =>
        r.active &&
        (r.scope === 'general' ||
          (r.scope === 'project' && r.projectId === projectId) ||
          (r.scope === 'chat' && (r.chatId === convId || r.chatId === projectId)))
    );

    pendingLocalRef.current = {
      projectId,
      convId,
      text,
      attachments,
      rules: scopedRules,
      lessons,
      userName: settings.userName,
      memoryProfile: latestProfile,
      project: currentProject,
      history: priorHistory,
    };

    try {
      const chatImageMatch = text.match(
        /^(?:gera|cria|faz|desenha|produz|quero)\s+(?:uma\s+|um\s+)?(?:imagem|foto|ilustra[çc][ãa]o|desenho|cen[áa]rio|avatar|log[óo]tipo)\b[\s:,]*(.*)$/i
      );

      if (chatImageMatch) {
        const lower = text.toLowerCase();
        const imgPrompt = (chatImageMatch[1] || text).trim() || text.trim();
        const wantsCode = /\b(?:c[óo]digo|svg|desenho|stickman|vetorial)\b/i.test(lower);

        if (wantsCode) {
          const svgResult = generateProgrammaticSvg(imgPrompt);
          const newItem: GalleryItem = {
            id: `img_${Date.now()}`,
            projectId,
            prompt: imgPrompt,
            mode: 'code',
            provider: 'SVG Programático',
            imageUrl: svgResult.dataUrl,
            svgCode: svgResult.svgCode,
            createdAt: Date.now(),
            width: svgResult.width,
            height: svgResult.height,
            layers: svgResult.layers,
          };
          setGallery((prev) => [newItem, ...prev]);
          setHighlightedImageId(newItem.id);

          const assistantMsg: ChatMessage = {
            id: `msg_${Date.now()}_a`,
            role: 'assistant',
            content: `Criei o desenho por código e guardei-o na galeria do projeto **${currentProject.name}**.`,
            createdAt: Date.now(),
            providerLabel: 'Estúdio SVG',
            generatedImage: {
              id: newItem.id,
              url: newItem.imageUrl,
              prompt: newItem.prompt,
              mode: 'code',
              projectId,
            },
          };
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs, assistantMsg]);
          return;
        }

        try {
          const realResult = await generateRealImageFree(
            imgPrompt,
            settings,
            (status) => setThinkingStatus(status),
            abortCtrl.signal,
            confirmPaidMetaImage
          );
          const newItem: GalleryItem = {
            id: `img_${Date.now()}`,
            projectId,
            prompt: imgPrompt,
            mode: 'real',
            provider: realResult.provider,
            imageUrl: realResult.imageUrl,
            createdAt: Date.now(),
            width: realResult.width,
            height: realResult.height,
          };
          setGallery((prev) => [newItem, ...prev]);
          setHighlightedImageId(newItem.id);

          const assistantMsg: ChatMessage = {
            id: `msg_${Date.now()}_a`,
            role: 'assistant',
            content: `Gerei a imagem via **${realResult.provider}** e guardei-a na galeria do projeto **${currentProject.name}**.${realResult.warning ? `\n\n${realResult.warning}` : ''}`,
            createdAt: Date.now(),
            providerLabel: realResult.provider,
            generatedImage: {
              id: newItem.id,
              url: newItem.imageUrl,
              prompt: newItem.prompt,
              mode: 'real',
              projectId,
            },
          };
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs, assistantMsg]);
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          const details = err instanceof RealImageError ? err.details.join(' · ') : '';
          const assistantMsg: ChatMessage = {
            id: `msg_${Date.now()}_a`,
            role: 'assistant',
            content: `Não foi possível gerar a imagem real gratuita neste momento${
              details ? ` (${details})` : ''
            }. Se quiseres desenho imediato por código offline, escreve «desenha ${imgPrompt} em SVG» ou gera na aba **Imagens**.`,
            createdAt: Date.now(),
            providerLabel: 'Estúdio de Imagem',
          };
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs, assistantMsg]);
          return;
        }
      }

      const response = await sendChatMessage({
        prompt: quote ? `[O utilizador está a responder/citar esta mensagem anterior (${quote.role === 'user' ? 'dele' : 'tua'}): «${quote.content || quote.excerpt}»]\nResponde tendo esse contexto em conta, mesmo que seja de várias mensagens atrás.\n\n${text}` : text,
        history: priorHistory,
        attachments,
        rules: scopedRules,
        lessons,
        skills,
        settings,
        memoryProfile: latestProfile,
        activeProject: currentProject,
        allProjects: projects,
        signal: abortCtrl.signal,
        onStatus: (status) => setThinkingStatus(status),
        onPartialText: (partial, providerLabel) => {
          if (!abortCtrl.signal.aborted) {
            setStreamingMessage({ content: partial, providerLabel });
            setThinkingStatus(`${providerLabel} · a escrever…`);
          }
        },
      });

      if (forcedLocalAbortRef.current || abortCtrl.signal.aborted) return;

      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: (()=>{const inbox=settings.autoLearnEnabled?buildMultimodalLesson(text,attachments,response.previews,response.content):null; return inbox?`${response.content}\n\n${inbox.notice}`:response.content;})(),
        createdAt: Date.now(),
        providerLabel: response.providerLabel,
        sources: response.sources,
        previews: response.previews,
        searchNote: response.searchNote,
        quality: response.quality,
      };

      mutateProjectConversation(
        projectId,
        convId,
        (msgs) => [...msgs, assistantMsg],
        {
          memorySummary: buildUpdatedProjectSummary(currentProject, text, response.content),
        }
      );

      setSkills((prev) => recordSkillUse(prev, text, true));
      const inboxLesson = buildMultimodalLesson(text, attachments, response.previews, response.content);
      if (inboxLesson) addLessonSilently({category:inboxLesson.category,sentiment:'positive',summary:inboxLesson.summary,context:inboxLesson.context});
      else addLessonSilently({category:'fact',sentiment:'neutral',summary:`Interação registada em ${currentProject.name}: "${text.slice(0, 80)}"`});
    } catch (err) {
      if (forcedLocalAbortRef.current) return;
      const isUserAbort =
        (err instanceof DOMException && err.name === 'AbortError') || abortCtrl.signal.aborted;

      if (isUserAbort) {
        const stoppedMsg: ChatMessage = {
          id: `msg_${Date.now()}_stop`,
          role: 'assistant',
          content: 'Resposta interrompida a teu pedido.',
          createdAt: Date.now(),
          providerLabel: 'Space Memory',
        };
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, stoppedMsg]);
      } else {
        const recoveryMsg: ChatMessage = {
          id: `msg_${Date.now()}_rec`,
          role: 'assistant',
          content: `Não consegui obter resposta de um modelo real agora (${err instanceof Error ? err.message : 'erro de rede'}). Não vou inventar uma resposta local enlatada. Verifica a ligação/chaves e envia o pedido outra vez.`,
          createdAt: Date.now(),
          providerLabel: 'Erro — tentar outra vez',
        };
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, recoveryMsg]);
      }
    } finally {
      pendingLocalRef.current = null;
      if (chatAbortRef.current === abortCtrl) {
        chatAbortRef.current = null;
      }
      setStreamingMessage(null);
      setIsThinking(false);
      setThinkingStatus('');
    }
  };

  const handleSubmitFeedback = (messageId: string, vote: 'up' | 'down', note?: string) => {
    const targetMsg = activeConversation.messages.find((m) => m.id === messageId);
    mutateProjectConversation(activeProject.id, activeConversation.id, (msgs) =>
      msgs.map((m) =>
        m.id === messageId && !m.feedback
          ? { ...m, feedback: { vote, note, savedAt: Date.now() } }
          : m
      )
    );

    addLessonSilently({
      category: 'feedback',
      sentiment: vote === 'up' ? 'positive' : 'negative',
      summary:
        note ||
        (vote === 'up'
          ? 'Resposta aprovada pelo utilizador.'
          : 'Resposta marcada para melhoria.'),
      context: targetMsg?.content.slice(0, 140),
    });
  };

  const confirmPaidMetaImage = (info: { costLabel: string; budgetLabel: string; warning: string }) =>
    window.confirm(`Usar Meta Muse Image paga?\n\nCusto: ${info.costLabel} por imagem.\nTeto duro: 200 imagens / €2,00 estimados.\nAgora: ${info.budgetLabel}.${info.warning ? `\n${info.warning}` : ''}\n\nOK = gerar e gastar. Cancelar = não gastar.`);

  const handleCancelImageGeneration = () => {
    imageAbortRef.current?.abort();
    imageAbortRef.current = null;
    setIsGeneratingImage(false);
    setImageProgress('');
  };

  const handleGenerateImage = async (
    prompt: string,
    mode: ImageGenerationMode,
    referenceDataUrl?: string
  ) => {
    setImageError(null);
    imageAbortRef.current?.abort();
    const imgCtrl = new AbortController();
    imageAbortRef.current = imgCtrl;
    setIsGeneratingImage(true);

    try {
      if (mode === 'code') {
        setImageProgress('A construir desenho vetorial por código…');
        const svgResult = generateProgrammaticSvg(prompt);
        const newItem: GalleryItem = {
          id: `img_${Date.now()}`,
          projectId: activeProject.id,
          prompt,
          mode: 'code',
          provider: 'SVG Programático',
          imageUrl: svgResult.dataUrl,
          svgCode: svgResult.svgCode,
          createdAt: Date.now(),
          width: svgResult.width,
          height: svgResult.height,
          layers: svgResult.layers,
        };
        setGallery((prev) => [newItem, ...prev]);
        setHighlightedImageId(newItem.id);
        addLessonSilently({
          category: 'style',
          sentiment: 'positive',
          summary: `Desenho por código gerado: "${prompt}"`,
        });
      } else {
        const finalPrompt = referenceDataUrl
          ? `${prompt} (inspirado na imagem de referência anexada)`
          : prompt;
        const result = await generateRealImageFree(
          finalPrompt,
          settings,
          (status) => setImageProgress(status),
          imgCtrl.signal,
          confirmPaidMetaImage
        );
        const newItem: GalleryItem = {
          id: `img_${Date.now()}`,
          projectId: activeProject.id,
          prompt,
          mode: 'real',
          provider: result.provider,
          imageUrl: result.imageUrl,
          createdAt: Date.now(),
          width: result.width,
          height: result.height,
        };
        setGallery((prev) => [newItem, ...prev]);
        setHighlightedImageId(newItem.id);
        if (result.warning) setImageProgress(result.warning);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (err instanceof RealImageError) {
        setImageError({
          message: err.message,
          details: err.details,
          prompt,
          mode,
        });
      } else {
        setImageError({
          message: err instanceof Error ? err.message : 'Erro ao gerar imagem.',
          details: [],
          prompt,
          mode,
        });
      }
    } finally {
      if (imageAbortRef.current === imgCtrl) {
        imageAbortRef.current = null;
      }
      setIsGeneratingImage(false);
      setImageProgress('');
    }
  };

  const handleVectorizeGalleryItem = async (item: GalleryItem) => {
    const loadSafeImage = async (src: string): Promise<HTMLImageElement> => {
      try {
        return await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
      } catch {
        const res = await fetch(src);
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        try {
          return await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = objUrl;
          });
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      }
    };

    try {
      const w = 512;
      const h = 512;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;

      const adj = item.adjustments;
      if (adj) {
        let effectFilter = '';
        if (adj.effect === 'grayscale') effectFilter = 'grayscale(100%)';
        else if (adj.effect === 'sepia') effectFilter = 'sepia(85%)';
        else if (adj.effect === 'invert') effectFilter = 'invert(100%)';
        else if (adj.effect === 'blur') effectFilter = 'blur(2.5px)';
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate((adj.rotation * Math.PI) / 180);
        ctx.scale(adj.flipH ? -1 : 1, 1);
        ctx.translate(-w / 2, -h / 2);
        ctx.filter = `brightness(${100 + adj.brightness}%) contrast(${100 + adj.contrast}%) saturate(${100 + adj.saturation}%) ${effectFilter}`.trim();
      }

      const rasterLayers =
        item.layers && item.layers.length > 0
          ? item.layers.filter((l) => l.visible && l.type === 'image' && l.dataUrl)
          : [];

      if (rasterLayers.length > 0) {
        for (const layer of rasterLayers) {
          if (!layer.dataUrl) continue;
          const img = await loadSafeImage(layer.dataUrl);
          ctx.save();
          ctx.globalAlpha = layer.opacity;
          ctx.globalCompositeOperation = layer.blendMode;
          ctx.drawImage(img, 0, 0, w, h);
          ctx.restore();
        }
      } else {
        const img = await loadSafeImage(item.imageUrl);
        ctx.drawImage(img, 0, 0, w, h);
      }

      if (adj) ctx.restore();

      const overlayLayers =
        item.layers?.filter(
          (l) => l.visible && (l.type === 'object' || l.type === 'text' || l.type === 'paint')
        ) || [];

      const vec = vectorizeCanvasToFullSvg(c, 128, overlayLayers);
      const newSvgItem: GalleryItem = {
        id: `img_vec_${Date.now()}`,
        projectId: item.projectId || activeProject.id,
        prompt: `${item.prompt} (SVG completo)`,
        mode: 'code',
        provider: `SVG · ${vec.colorCount} cores · ${vec.layers.length} camadas`,
        imageUrl: vec.dataUrl,
        svgCode: vec.svgCode,
        layers: vec.layers,
        createdAt: Date.now(),
        width: w,
        height: h,
      };
      setGallery((prev) => [newSvgItem, ...prev]);
      setHighlightedImageId(newSvgItem.id);
      addLessonSilently({
        category: 'style',
        sentiment: 'positive',
        summary: `Imagem convertida em SVG completo (${vec.colorCount} cores, ${vec.layers.length} camadas): "${item.prompt.slice(0, 60)}"`,
      });
    } catch {
      setImageError({
        message: 'Não foi possível aceder aos píxeis desta imagem remota para vetorizar.',
        details: ['Abre a imagem em Editar e usa "Vetorizar SVG completo na galeria".'],
        prompt: item.prompt,
        mode: item.mode,
      });
    }
  };

  const learnGalleryImage = async (item: GalleryItem): Promise<GalleryItem> => {
    if (item.trainingExcluded) {
      return { ...item, learningStatus: undefined, learningError: 'Banco de imagens stock: uso pessoal/edição; fora de aprendizagem/dataset pelos termos da fonte.' };
    }
    if (!item.imageUrl.startsWith('data:image/')) {
      return { ...item, learningStatus: 'error', learningError: 'Só imagens locais/importadas podem ser analisadas por visão.' };
    }
    try {
      const result = await analyzeExternalImage({
        settings,
        dataUrl: item.imageUrl,
        fileName: item.originalFileName || `${item.id}.jpg`,
        userNote: [item.sourceKind === 'meta-ai' ? 'Imagem gerada externamente no Meta AI e importada pelo utilizador.' : 'Imagem importada pelo utilizador.', item.name ? `Nome dado pelo João: ${item.name}.` : '', item.prompt ? `Título/prompt original da fonte: ${item.prompt}.` : '', item.attribution ? `Fonte/licença: ${item.attribution}.` : ''].filter(Boolean).join(' '),
        onStatus: setImageProgress,
      });
      const learned = applyImageLearning(item, result);
      addLessonSilently({
        category: 'style',
        sentiment: 'positive',
        summary: `Imagem aprendida (${learned.sourceKind === 'meta-ai' ? 'Meta AI' : 'externa'}): ${result.title} — ${result.meaning.slice(0, 200)}`,
        context: `Título visão: ${result.title} | Significado: ${result.meaning.slice(0, 260)} | Descrição: ${result.description.slice(0, 300)} | Prompt completo: ${result.recreationPrompt.slice(0, 420)} | Estilo: ${result.style} | Tags: ${result.tags.join(', ')} | Fonte: ${item.attribution || item.prompt}`,
      });
      return learned;
    } catch (err) {
      return {
        ...item,
        learningStatus: 'error',
        learningError: err instanceof Error ? err.message : 'Falha na análise visual.',
      };
    }
  };

  const handleLearnGalleryItem = async (item: GalleryItem) => {
    setImageError(null);
    setIsGeneratingImage(true);
    setImageProgress('A aprender com esta imagem: contexto, estilo, tags e prompt…');
    try {
      const learned = await learnGalleryImage(item);
      setGallery((prev) => prev.map((g) => (g.id === item.id ? learned : g)));
      setHighlightedImageId(item.id);
      if (learned.learningStatus === 'error') {
        setImageError({
          message: 'A imagem ficou na galeria, mas ainda não foi aprendida.',
          details: [learned.learningError || 'Sem modelo de visão a responder. Verifica a chave Gemma/OpenRouter e toca em Aprender outra vez.'],
          prompt: item.prompt,
          mode: item.mode,
        });
      }
    } finally {
      setIsGeneratingImage(false);
      setImageProgress('');
    }
  };

  const handleImportFilesToGallery = async (files: File[]) => {
    const imported: GalleryItem[] = [];
    setImageError(null);
    setIsGeneratingImage(true);
    setImageProgress('A importar imagem externa e a aprender com ela…');
    try {
    for (const file of files.slice(0, 8)) {
      if (file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml') {
        const svgText = await file.text().catch(() => '');
        if (!svgText.includes('<svg')) continue;
        const parsed = parseImportedSvgToLayers(svgText);
        const svgItem: GalleryItem = {
          id: `img_imp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          projectId: activeProject.id,
          prompt: file.name.replace(/\.svg$/i, ''),
          mode: 'code',
          provider:
            parsed.layers.length > 0
              ? `SVG importado · ${parsed.layers.length} camadas`
              : 'SVG importado',
          imageUrl: parsed.dataUrl,
          svgCode: svgText,
          layers: parsed.layers.length > 0 ? parsed.layers : undefined,
          createdAt: Date.now(),
          width: 512,
          height: 512,
          sourceKind: 'imported',
          originalFileName: file.name,
        };
        imported.push(svgItem);
        setGallery((prev) => [svgItem, ...prev]);
        setHighlightedImageId(svgItem.id);
      } else if (file.type.startsWith('image/')) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(file);
        });
        const dims = await new Promise<{ width: number; height: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ width: img.naturalWidth || 512, height: img.naturalHeight || 512 });
          img.onerror = () => resolve({ width: 512, height: 512 });
          img.src = dataUrl;
        });
        const isMetaAi = /meta|imagine/i.test(file.name);
        const baseItem: GalleryItem = {
          id: `img_ext_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          projectId: activeProject.id,
          prompt: file.name.replace(/\.[^.]+$/, ''),
          mode: 'real',
          provider: isMetaAi ? 'Meta AI externa · aprendizagem' : 'Imagem externa · aprendizagem',
          imageUrl: dataUrl,
          createdAt: Date.now(),
          width: dims.width,
          height: dims.height,
          sourceKind: isMetaAi ? 'meta-ai' : 'external',
          originalFileName: file.name,
          learningStatus: 'pending',
        };
        // Guarda primeiro o par na galeria; a visão completa descrição/prompt/tags.
        setGallery((prev) => [baseItem, ...prev]);
        setHighlightedImageId(baseItem.id);
        const learned = await learnGalleryImage(baseItem);
        imported.push(learned);
        setGallery((prev) => prev.map((g) => (g.id === baseItem.id ? learned : g)));
        if (learned.learningStatus === 'error') {
          setImageError({
            message: 'Imagem externa guardada na galeria, mas a aprendizagem visual falhou.',
            details: [learned.learningError || 'Sem modelo de visão a responder. Toca em Aprender no cartão para tentar outra vez.'],
            prompt: baseItem.prompt,
            mode: 'real',
          });
        }
      }
    }

    if (imported.length > 0) {
      setHighlightedImageId(imported[0].id);
    }
    } finally {
      setIsGeneratingImage(false);
      setImageProgress('');
    }
  };

  const handleImportGalleryItems = async (items: GalleryItem[]) => {
    if (!items.length) return;
    setGallery((prev) => [...items, ...prev]);
    setHighlightedImageId(items[0].id);
    setIsGeneratingImage(true);
    setImageProgress('A aprender com dataset livre: objetos, tags, licença e prompt…');
    try {
      for (const item of items) {
        let localItem = item;
        if (!item.imageUrl.startsWith('data:image/')) {
          try {
            const res = await fetch(item.imageUrl);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const blob = await res.blob();
            const dataUrl = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(blob); });
            localItem = { ...item, imageUrl: dataUrl };
            setGallery((prev) => prev.map((g) => (g.id === item.id ? localItem : g)));
          } catch { /* learnGalleryImage devolve erro honesto */ }
        }
        const learned = await learnGalleryImage(localItem);
        setGallery((prev) => prev.map((g) => (g.id === item.id ? { ...learned, sourceUrl: item.sourceUrl, creator: item.creator, license: item.license, attribution: item.attribution } : g)));
      }
    } finally { setIsGeneratingImage(false); setImageProgress(''); }
  };

  // v132: estudo automático de dataset licenciado em segundo plano.
  // 1 conceito/dia, máx. 4 imagens CC Openverse/Wikimedia, ~15s após abrir,
  // silencioso (não bloqueia chat/imagem). Nunca bancos stock no treino.
  const datasetStudyRanRef = useRef(false);
  useEffect(() => {
    if (!galleryHydrated || datasetStudyRanRef.current) return;
    const state = loadDatasetStudyState();
    if (!shouldRunDatasetStudy(state, {
      enabled: settings.datasetStudyEnabled !== false,
      autoLearnEnabled: settings.autoLearnEnabled,
      online: typeof navigator === 'undefined' || navigator.onLine,
      galleryCount: gallery.length,
    })) return;
    datasetStudyRanRef.current = true;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const existing = new Set(gallery.map((g) => g.sourceUrl).filter(Boolean) as string[]);
          const { concept, items, errors } = await fetchDailyStudyItems(state, activeProject.id, existing);
          if (items.length) {
            setGallery((prev) => [...items, ...prev].slice(0, 240));
            for (const item of items) {
              let local = item;
              try {
                const res = await fetch(item.imageUrl);
                if (res.ok) {
                  const blob = await res.blob();
                  const dataUrl = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(blob); });
                  local = { ...item, imageUrl: dataUrl };
                  setGallery((prev) => prev.map((g) => (g.id === item.id ? local : g)));
                }
              } catch { /* visão devolve erro honesto no cartão */ }
              const learned = await learnGalleryImage(local);
              setGallery((prev) => prev.map((g) => (g.id === item.id ? { ...learned, sourceUrl: item.sourceUrl, creator: item.creator, license: item.license, attribution: item.attribution } : g)));
            }
            addLessonSilently({
              category: 'style', sentiment: 'neutral',
              summary: `Estudo diário de dataset licenciado: conceito "${concept.labelPt}" (${concept.query}), ${items.length} imagem(ns) CC Openverse/Wikimedia aprendidas com atribuição.`,
              context: `Estudo automático v132 (1 conceito/dia, máx. 4, só CC, nunca stock): ${items.map((i) => i.attribution).join(' | ').slice(0, 500)}`,
            });
          }
          saveDatasetStudyState(advanceStudyState(state, concept, items.length, items.length ? undefined : (errors.join('; ') || 'sem resultados novos')));
        } catch (err) {
          saveDatasetStudyState(advanceStudyState(state, nextConcept(state), 0, err instanceof Error ? err.message : 'falha no estudo diário'));
        }
      })();
    }, 15000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [galleryHydrated, settings.datasetStudyEnabled, settings.autoLearnEnabled]);

  const handleSaveEditedImage = (updated: GalleryItem) => {
    // v122: a IA aprende com as ações do editor (o que o João ajustou à mão)
    // e guarda antes/depois para ele validar.
    const prevItem = gallery.find((g) => g.id === updated.id);
    const withBefore: GalleryItem = prevItem && prevItem.imageUrl !== updated.imageUrl
      ? { ...updated, originalUrl: prevItem.originalUrl || prevItem.imageUrl }
      : updated;
    setGallery((prev) => prev.map((g) => (g.id === updated.id ? withBefore : g)));
    setHighlightedImageId(updated.id);
    if (prevItem) {
      const a = updated.adjustments; const b = prevItem.adjustments;
      const actions: string[] = [];
      if (a && b) {
        if (a.brightness !== b.brightness) actions.push(`brilho ${b.brightness}→${a.brightness}`);
        if (a.contrast !== b.contrast) actions.push(`contraste ${b.contrast}→${a.contrast}`);
        if (a.saturation !== b.saturation) actions.push(`saturação ${b.saturation}→${a.saturation}`);
        if (a.effect !== b.effect) actions.push(`efeito ${a.effect}`);
        if (a.rotation !== b.rotation) actions.push(`rotação ${a.rotation}°`);
        if (a.flipH !== b.flipH) actions.push('espelhar');
      } else if (a) {
        if (a.brightness) actions.push(`brilho ${a.brightness}`);
        if (a.contrast) actions.push(`contraste ${a.contrast}`);
        if (a.saturation) actions.push(`saturação ${a.saturation}`);
        if (a.effect !== 'none') actions.push(`efeito ${a.effect}`);
      }
      const layerTypes = Array.from(new Set((updated.layers || []).map((l) => l.type)));
      if ((updated.layers || []).length !== (prevItem.layers || []).length) actions.push(`camadas ${(prevItem.layers || []).length}→${(updated.layers || []).length} (${layerTypes.join(', ')})`);
      const texts = (updated.layers || []).filter((l) => l.type === 'text' && l.text).map((l) => l.text);
      if (texts.length) actions.push(`texto: ${texts.join(' | ').slice(0, 80)}`);
      addLessonSilently({
        category: 'feedback', sentiment: 'neutral',
        summary: `João editou à mão no editor: ${actions.length ? actions.join('; ') : 'ajustes finos de camadas'} em ${(updated.description || updated.prompt).slice(0, 140)}`,
        context: `Aprendizagem das ações do editor v122: gosto de edição do João para sugerir ajustes futuros. Prompt: ${(updated.recreationPrompt || updated.prompt).slice(0, 260)}`,
      });
    }
  };

  const handleAddRule = (text: string, scope: RuleScope) => {
    const newRule: UserRule = {
      id: `rule_${Date.now()}`,
      text,
      scope,
      projectId: scope === 'project' ? activeProject.id : undefined,
      chatId: scope === 'chat' ? activeConversation.id : undefined,
      active: true,
      source: 'manual',
      createdAt: Date.now(),
    };
    setRules((prev) => [newRule, ...prev]);
  };

  const handleImportBackup = (backup: SpaceMemoryBackup) => {
    if (Array.isArray(backup.projects) && backup.projects.length > 0) {
      const normalized = backup.projects.map(normalizeProject);
      setProjects(normalized);
      setActiveProjectId(backup.activeProjectId || normalized[0].id);
    }
    if (Array.isArray(backup.rules)) setRules(backup.rules);
    if (Array.isArray(backup.lessons)) setLessons(mergeSeededLessons(backup.lessons));
    if (backup.memoryProfile) setMemoryProfile(backup.memoryProfile);
    if (Array.isArray(backup.gallery)) setGallery(backup.gallery);
    if (backup.settings) {
      setSettings((prev) => ({ ...prev, ...backup.settings }));
    }
  };

  const handleAddMemoryFact = (label: string, value: string, category: MemoryFact['category']) => {
    const newFact: MemoryFact = {
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label,
      value,
      category,
      source: 'manual',
      updatedAt: Date.now(),
    };
    setMemoryProfile((prev) => ({
      ...prev,
      facts: [newFact, ...prev.facts].slice(0, 40),
      updatedAt: Date.now(),
    }));
  };

  const handleDeleteMemoryFact = (id: string) => {
    setMemoryProfile((prev) => ({
      ...prev,
      facts: prev.facts.filter((f) => f.id !== id),
      updatedAt: Date.now(),
    }));
  };

  const handleRemoveWorkStyle = (label: string) => {
    setMemoryProfile((prev) => ({
      ...prev,
      workStyle: prev.workStyle.filter((w) => w !== label),
      updatedAt: Date.now(),
    }));
  };

  // v117 teclado: visualViewport mede o teclado; --kb encolhe a app para o
  // compositor ficar acima do teclado (iOS) sem dupla subtração (Android dvh).
  useEffect(() => {
    const vv = window.visualViewport;
    const update = () => {
      const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      document.documentElement.style.setProperty('--kb', `${kb > 120 ? kb : 0}px`);
      document.body.classList.toggle('kb-open', kb > 120);
    };
    const onFocusIn = (e: FocusEvent) => {
      if ((e.target as HTMLElement)?.matches?.('textarea, input[type="text"], input[type="search"]')) {
        document.body.classList.add('kb-open');
        setTimeout(update, 350);
      }
    };
    const onFocusOut = () => setTimeout(() => {
      if (!document.activeElement?.matches?.('textarea, input')) {
        document.body.classList.remove('kb-open');
        document.documentElement.style.setProperty('--kb', '0px');
      }
    }, 150);
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    update();
    return () => { vv?.removeEventListener('resize', update); vv?.removeEventListener('scroll', update); document.removeEventListener('focusin', onFocusIn); document.removeEventListener('focusout', onFocusOut); };
  }, []);

  const statusText = isThinking
    ? (streamingMessage && /a escrever/.test(thinkingStatus) ? 'A responder' : /Dual|crítico|sandbox|verificar|fundir/i.test(thinkingStatus) ? 'A verificar' : 'A pensar')
    : isGeneratingImage
      ? 'A gerar'
      : 'Pronto';

  return (
    <div className="w-full bg-[#050706] text-zinc-100 flex flex-col overflow-hidden" style={{ height: 'calc(100dvh - var(--kb, 0px))' }}>
      <header className="h-[48px] px-2 bg-[#070b09]/95 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 pt-safe z-30">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menu"
          className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/6 text-zinc-200 flex items-center justify-center shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <Mascot size={24} className="shrink-0" />
          <span className="font-display text-[13px] font-semibold text-zinc-100 whitespace-nowrap truncate">
            Space Memory · v135
          </span>
          <span title={statusText} aria-label={statusText} className={`w-2 h-2 rounded-full shrink-0 ${statusText === 'Pronto' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
        </div>

        <div className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/5 border border-white/8" role="tablist" aria-label="Navegação principal">
          <button type="button" role="tab" aria-selected={activeTab === 'chat'} onClick={() => setActiveTab('chat')} className={`min-h-[36px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 ${activeTab === 'chat' ? 'bg-white/12 text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'}`}><MessageSquare className="w-4 h-4" /> Conversa</button>
          <button type="button" role="tab" aria-selected={activeTab === 'images'} onClick={() => setActiveTab('images')} className={`min-h-[36px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 ${activeTab === 'images' ? 'bg-white/12 text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'}`}><ImageIcon className="w-4 h-4" /> Imagens</button>
        </div>
        <button
          type="button"
          onClick={() => {
            setSettingsSection(null);
            setSettingsOpen(true);
          }}
          aria-label="Abrir definições"
          className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/6 text-zinc-200 flex items-center justify-center shrink-0"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'chat' ? (
          <ChatView
            userName={settings.userName || 'João'}
            groqKey={settings.groqKey}
            projects={projects}
            activeProject={activeProject}
            activeConversation={activeConversation}
            activeRulesCount={applicableRules.length}
            lessonsCount={lessons.length}
            memoryFactsCount={memoryProfile.facts.length}
            webSearchEnabled={settings.webSearchEnabled}
            reasoningMode={settings.reasoningMode}
            onReasoningModeChange={(reasoningMode) => setSettings((prev) => ({ ...prev, reasoningMode }))}
            isThinking={isThinking}
            thinkingStatus={thinkingStatus}
            streamingMessage={streamingMessage}
            onToggleWebSearch={() =>
              setSettings((prev) => ({ ...prev, webSearchEnabled: !prev.webSearchEnabled }))
            }
            onStopThinking={handleStopThinking}
            onForceLocalNow={handleForceLocalNow}
            onSelectProject={setActiveProjectId}
            onCreateProject={handleCreateProject}
            onRenameProject={handleRenameProject}
            onSelectConversation={handleSelectConversation}
            onCreateConversation={handleCreateConversation}
            onRenameConversation={handleRenameConversation}
            onDeleteConversation={handleDeleteConversation}
            onOpenGalleryImage={(imageId, projectId) => {
              setActiveProjectId(projectId);
              setHighlightedImageId(imageId);
              setActiveTab('images');
            }}
            onOpenProjectImages={(projectId) => {
              setActiveProjectId(projectId);
              setActiveTab('images');
            }}
            onEditGalleryImage={(imageId) => {
              const found = gallery.find((g) => g.id === imageId);
              if (found) setEditingImage(found);
            }}
            onSendMessage={handleSendMessage}
            onSubmitFeedback={handleSubmitFeedback}
          />
        ) : (
          <ImagesView
            projects={projects}
            activeProject={activeProject}
            gallery={gallery}
            settings={settings}
            highlightedId={highlightedImageId}
            isGenerating={isGeneratingImage}
            progressText={imageProgress}
            errorState={imageError}
            onSelectProject={setActiveProjectId}
            onCreateProject={handleCreateProject}
            onRenameProject={handleRenameProject}
            onRenameItem={(id, name) => { setGallery((prev) => prev.map((g) => g.id === id ? { ...g, name } : g)); addLessonSilently({ category: 'style', sentiment: 'positive', summary: `João deu o nome “${name}” a uma imagem da galeria (pesquisável por esse nome).`, context: `Nome da imagem: ${name}` }); }}
            onImportFiles={(files) => void handleImportFilesToGallery(files)}
          onImportGalleryItems={(items) => void handleImportGalleryItems(items)}
            onGenerate={handleGenerateImage}
            onCancelGenerate={handleCancelImageGeneration}
            onEditItem={setEditingImage}
            onVectorizeItem={handleVectorizeGalleryItem}
            onLearnItem={(item) => void handleLearnGalleryItem(item)}
            onDeleteItem={(id) => setGallery((prev) => prev.filter((item) => item.id !== id))}
            onClearError={() => setImageError(null)}
            onUpdateFeedback={(id, feedback) => {
              const target = gallery.find((item) => item.id === id);
              setGallery((prev) =>
                prev.map((item) => (item.id === id ? { ...item, feedback } : item))
              );
              if (target && target.feedback !== feedback) {
                addLessonSilently({
                  category: 'feedback',
                  sentiment: feedback === 'ok' ? 'positive' : 'negative',
                  summary: feedback === 'ok'
                    ? `Imagem aprovada para aprendizagem/treino: ${(target.description || target.prompt).slice(0, 200)}`
                    : `Imagem rejeitada como exemplo positivo: ${(target.description || target.prompt).slice(0, 200)}`,
                  context: `Prompt: ${(target.recreationPrompt || target.prompt).slice(0, 320)} | Estilo: ${target.style || 'não analisado'} | Tags: ${(target.tags || []).join(', ')}`,
                });
              }
            }}
            onValidateVision={(item, right, wrong, note) => {
              const feedback = wrong.length > right.length ? 'nok' as const : 'ok' as const;
              setGallery((prev) => prev.map((g) => g.id === item.id ? { ...g, feedback, feedbackNote: note || g.feedbackNote, visionValidation: { right, wrong, note: note || undefined, validatedAt: Date.now() } } : g));
              addLessonSilently({ category: 'feedback', sentiment: wrong.length ? 'negative' : 'positive', summary: `Validação da visão em imagem ${item.sourceKind === 'meta-ai' ? 'Meta AI' : 'importada'}: certos [${right.join('; ') || 'nenhum'}]; errados [${wrong.join('; ') || 'nenhum'}]${note ? `; nota do João: ${note}` : ''}`, context: `Prompt percebido: ${(item.recreationPrompt || item.prompt).slice(0, 360)} | Descrição: ${(item.description || '').slice(0, 260)} | Objetos: ${(item.objects || []).join(', ')} | Tags: ${(item.tags || []).join(', ')} | Fonte: ${item.attribution || item.sourceKind || 'galeria'}` });
            }}
            onCaptchaAnnotate={(item, ann) => {
              setGallery((prev) => prev.map((g) => g.id === item.id ? { ...g, captchaAnnotations: [...(g.captchaAnnotations || []), ann], objects: Array.from(new Set([...(g.objects || []), ann.label])) } : g));
              addLessonSilently({ category: 'feedback', sentiment: ann.correct ? 'positive' : 'negative', summary: `Jogo captcha imagem: ponto ${ann.x}%,${ann.y}% é "${ann.label}"; IA adivinhou "${ann.aiGuess}" (${ann.correct ? 'certo' : 'errado, corrigido pelo João'})`, context: `Prompt imagem: ${ann.prompt.slice(0, 320)} | Descrição: ${(item.description || '').slice(0, 220)} | Fonte: ${item.attribution || item.sourceKind || 'galeria'}` });
            }}
            onTogglePin={(id) =>
              setGallery((prev) =>
                prev.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
              )
            }
            onSaveDrawing={(p) => {
              const item: GalleryItem = { id: `img_draw_${Date.now()}`, projectId: activeProject.id, prompt: p.traced ? `Desenho trace manual: ${p.guess}` : `Desenho manual: ${p.guess}`, mode: 'code', provider: 'Estúdio de desenho manual', imageUrl: p.dataUrl, createdAt: Date.now(), width: p.width, height: p.height, sourceKind: 'imported', tags: ['desenho-manual', p.traced ? 'trace' : 'esboco'], description: `Desenho feito à mão no estúdio; assistente local percebeu: ${p.guess}.`, originalUrl: p.originalUrl, drawingGuess: p.guess, learningStatus: 'pending' };
              setGallery((prev) => [item, ...prev]);
              setHighlightedImageId(item.id);
              addLessonSilently({ category: 'style', sentiment: 'positive', summary: `João desenhou à mão (${p.traced ? 'trace de foto' : 'esboço livre'}); assistente percebeu: ${p.guess}`, context: 'Estúdio de desenho v119: camadas, lápis/caneta/pincel/borracha, formas e sugestões. Guardado na galeria para aprendizagem/Kaggle.' });
            }}
            onDeleteProject={handleDeleteProject}
            onMoveItemToProject={(itemId, projectId) => {
              setGallery((prev) => prev.map((g) => (g.id === itemId ? { ...g, projectId } : g)));
              const item = gallery.find((g) => g.id === itemId);
              const folder = projects.find((x) => x.id === projectId);
              if (item && folder) addLessonSilently({ category: 'style', sentiment: 'neutral', summary: `Imagem organizada na pasta “${folder.name}”: ${(item.description || item.prompt).slice(0, 140)}`, context: 'Pastas de projeto v121: organização da galeria ajuda a IA a perceber temas/projetos do João.' });
            }}
            onNaturalEdit={(item, editedUrl, prompt, actions) => {
              setGallery((prev) => prev.map((g) => (g.id === item.id ? { ...g, imageUrl: editedUrl, originalUrl: g.originalUrl || g.imageUrl, feedbackNote: `Ajuste por prompt: “${prompt}” → ${actions.join(', ')}` } : g)));
              setHighlightedImageId(item.id);
              addLessonSilently({ category: 'feedback', sentiment: 'neutral', summary: `Edição por linguagem natural pedida: “${prompt}” (aplicado: ${actions.join(', ')}) em ${(item.description || item.prompt).slice(0, 140)}`, context: 'Ajuste com ferramentas da app v121; antes/depois guardado para o João validar e a IA aprender o gosto dele.' });
            }}
            onEditFeedback={(item, ok, note) => {
              setGallery((prev) => prev.map((g) => (g.id === item.id ? { ...g, feedback: ok ? 'ok' as const : 'nok' as const, feedbackNote: note } : g)));
              addLessonSilently({ category: 'feedback', sentiment: ok ? 'positive' : 'negative', summary: ok ? `Antes/depois APROVADO: ${note}. Imagem: ${(item.description || item.prompt).slice(0, 140)}` : `Antes/depois REJEITADO: ${note}. Imagem: ${(item.description || item.prompt).slice(0, 140)}`, context: `Prompt: ${(item.recreationPrompt || item.prompt).slice(0, 280)} | Feedback de edição v121: repetir o que ele aprova, evitar o que rejeita.` });
            }}
            onSwipeFeedback={(item, ok, why) => {
              setGallery((prev) => prev.map((g) => g.id === item.id ? { ...g, feedback: ok ? 'ok' as const : 'nok' as const, feedbackNote: ok ? g.feedbackNote : why, swipeReviewedAt: Date.now() } : g));
              addLessonSilently({ category: 'feedback', sentiment: ok ? 'positive' : 'negative', summary: ok ? `Swipe BOM: imagem aprovada para aprendizagem: ${(item.description || item.prompt).slice(0, 180)}` : `Swipe MAU: imagem rejeitada. Porquê: ${why}. Imagem: ${(item.description || item.prompt).slice(0, 160)}`, context: `Prompt: ${(item.recreationPrompt || item.prompt).slice(0, 320)} | Estilo: ${item.style || 'não analisado'} | Tags: ${(item.tags || []).join(', ')} | Rever swipe v119: feedback guardado para não repetir o erro.` });
            }}
          />
        )}
      </main>

      <nav
        aria-label="Navegação principal"
        className="kb-nav h-[52px] md:hidden border-t border-white/10 bg-[#070b09]/95 backdrop-blur-md grid grid-cols-2 shrink-0 pb-safe z-30"
      >
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`flex items-center justify-center gap-2 text-xs font-semibold transition-colors ${
            activeTab === 'chat' ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Conversa</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('images')}
          className={`flex items-center justify-center gap-2 text-xs font-semibold transition-colors ${
            activeTab === 'images' ? 'text-sky-400' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>Imagens</span>
        </button>
      </nav>

      <MenuDrawer
        open={menuOpen}
        projects={projects}
        activeProject={activeProject}
        activeConversationId={activeConversation.id}
        memoryFactsCount={memoryProfile.facts.length}
        lessonsCount={lessons.length}
        onClose={() => setMenuOpen(false)}
        onNewConversation={() => handleCreateConversation()}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          setActiveTab('chat');
        }}
        onCreateProject={handleCreateProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
        onOpenSettingsSection={(sec) => {
          setSettingsSection(sec === 'all' ? null : sec);
          setSettingsOpen(true);
        }}
        onDeleteCurrentConversation={() => handleDeleteConversation(activeConversation.id)}
      />

      <ImageEditorModal
        item={editingImage}
        onClose={() => setEditingImage(null)}
        onSave={handleSaveEditedImage}
        onSaveAsSvgCopy={(svgItem) => {
          const withProj: GalleryItem = {
            ...svgItem,
            projectId: svgItem.projectId || editingImage?.projectId || activeProject.id,
          };
          setGallery((prev) => [withProj, ...prev]);
          setHighlightedImageId(withProj.id);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        initialSection={settingsSection}
        settings={settings}
        projects={projects}
        activeProjectId={activeProject.id}
        rules={rules}
        lessons={lessons}
        skills={skills}
        onUpdateSkills={setSkills}
        memoryProfile={memoryProfile}
        gallery={gallery}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={(next) => {
          resetProviderCooldowns();
          setSettings(next);
        }}
        onAddRule={handleAddRule}
        onToggleRule={(id) =>
          setRules((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)))
        }
        onDeleteRule={(id) => setRules((prev) => prev.filter((r) => r.id !== id))}
        onAddMemoryFact={handleAddMemoryFact}
        onDeleteMemoryFact={handleDeleteMemoryFact}
        onRemoveWorkStyle={handleRemoveWorkStyle}
        onImportBackup={handleImportBackup}
        onResetLessons={() => setLessons([])}
      />
    </div>
  );
}

function extractRulesFromPromptLocal(
  text: string,
  _projectId: string
): { text: string; scope: RuleScope }[] {
  const clean = text.trim();
  if (clean.length < 10 || clean.length > 260) return [];
  const clauses = clean
    .split(/(?<=[.!?;\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const triggers = /^(quero que|sempre\b|nunca\b|prefiro\b|responde sempre|evita\b|não uses\b)/i;
  const results: { text: string; scope: RuleScope }[] = [];
  for (const clause of clauses) {
    if (!triggers.test(clause)) continue;
    let scope: RuleScope = 'general';
    if (/(neste projeto|para este projeto|no projeto)/i.test(clause)) scope = 'project';
    else if (/(nesta conversa|neste chat|agora|só aqui)/i.test(clause)) scope = 'chat';
    const normalized = clause.charAt(0).toUpperCase() + clause.slice(1);
    if (!results.some((r) => r.text.toLowerCase() === normalized.toLowerCase())) {
      results.push({ text: normalized, scope });
    }
  }
  return results;
}
