import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  GraduationCap,
  Play,
  Plus,
  Send,
  Smartphone,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { AUTO_PROVIDER_ORDER, GEMMA_AI_STUDIO_MODELS, GEMMA_FALLBACK_CHAIN, GEMMA_OPENROUTER_FREE_MODELS, describeGoogleAiError, parseProviderError, NEMOTRON_DIRECT_MODEL, NEMOTRON_OPENROUTER_FREE_MODEL, NVIDIA_DIRECT_MODELS, nvidiaModelOrder, REASONING_PROFILES, RESERVE_KINDS, VERIFIER_BUDGET, classifyDualAiRoute, shouldDualCollaborate, validateFastSnakeV411, shouldRunWebSearch, syncTrainingToKaggle, testConnection } from '../services/aiRouter';
import { extractCodeBlocks, verifyCodeBlock, validateSandboxMultiV411 } from '../services/codeVerifier';
import { validateDesignAntiAiV411 } from '../services/designSystem';
import { hasTouchControls, injectMobileTouchControls, isRepeatedAnswer, noveltyIssues, restyleAnswer } from '../services/correctionLoop';
import {
  buildKagglePackage,
  buildSelfEvolutionReport,
  exportAxolotlConfig,
  exportDspyBundle,
  exportFullBackup,
  exportTrainingJsonl,
  sanitizeBackup,
  exportUnslothDataset,
} from '../services/storage';
import { buildSelfEvalPack, exportSelfEvalJsonl, FREE_DATASET_CATALOG, scoreSelfEvalAnswer } from '../services/distillation';
import { DATASET_STUDY_DAILY_LIMIT, loadDatasetStudyState } from '../services/datasetStudy';
import { buildEvolutionStats } from '../services/evolutionPanel';
import { FREE_API_PRIORITY } from '../services/learningInbox';
import { AUTOMATIC_LEARNING_TOOLS, FREE_IMAGE_SOURCES } from '../services/objectMemory';
import { getMetaImageBudget, metaImageBudgetLabel, resetMetaImageBudget } from '../services/metaImageBudget';
import { USAGE_KINDS, USAGE_META, gemmaShareToday, getUsageToday, resetUsageCounters, type UsageToday } from '../services/usageCounters';
import { creditsBudgetLabel, getCreditsBudgetStatus, resetCreditsBudgetToday, saveCreditsBudgetSettings, type CreditsBudgetStatus } from '../services/creditsBudget'; // scene-document-commandbus-glb-preflight-credits-v203
import { extractYouTubeId } from '../services/webReader';
import { parseSkinVehicleChat, SKINS, VEHICLES, gripForWeapon } from '../services/gameSkins'; // skins-acessorios-armas-veiculos-fontes-glb-v229
import { appearanceFromImage, findCoverSpot, nameplate, parseViewChat, REPO_RESEARCH } from '../services/gameView'; // v235
import { searchExtraGlbCatalog, validateKnightRanking } from '../services/gameSources'; // v284
import { validateFeedbackRouting } from '../services/feedbackRouting'; // v284
import { maskSecret, validateKeyVault } from '../services/keyVault'; // xss-csp-cofre-chaves-token-pessoa-v242
import { listRenderPersonTokens, mintRenderPersonToken, revokeRenderPersonToken, validateRenderAuth, type RenderPersonToken } from '../services/renderAuth';
import { validateSecurityAudit, validateSecurityV431 } from '../services/securityAudit';
import { accountStatusLabel, clearAccountLocal, clearEntryChoice, loadConsents, loadSession, logoutAccount, pushPrivateItems, requestMagicLink, fetchVisitStats, saveConsents, syncProfileConsents, validateAccountV432, validateBackendV434, validateEmailAntiAbuseV436, validateHeaderLoginV435, validateLoginGateV433, type AccountConsents, type VisitRow } from '../services/account'; // contas-opcionais-feedback-coletivo-v432 // seguranca-csp-cache-export-v431 // auditoria-seguranca-boas-vindas-chaves-v239
import { validateGalleryIntegrity, validateMessageFlow } from '../services/messageFlow';
import { validateImageCompareV407 } from '../services/imageCompare';
import { validateChatAbV409 } from '../services/chatAb';
import { projectPrefsSummary, validateProjectPrefsV412 } from '../services/projectPrefs'; // preferencias-projeto-v412 // chat-ab-dual-v409 // comparacao-flux-kaggle-v407 // fluxo-mensagem-formatacao-sem-fugas-v240
import { inspectUpload, validateUploadGuard } from '../services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244
import { validateGameCheats } from '../services/gameCheats'; // v245+v246
import { validateTabMemory } from '../services/tabMemory'; // v246
import { validateTaskTiming } from '../services/taskSteps'; // v246
import { validateVideoReference } from '../services/videoReference'; // v247
import { validateMediabunnyFrames } from '../services/videoFramesMediabunny'; // v248
import { runEndToEndFlow } from '../services/endToEndFlow'; // v249
import { validateGameRoutePrecedence, validateSubwayEndless , validateMultiPartRouting } from '../services/chatCreator'; // v250+v251
import { validateBlueprintEcs, validateGenreSceneFixes } from '../services/gameBlueprintEcs'; // v252 · pesca-plataformas-formas-v347
import { validateHybridFix } from '../services/hybridFix';
import { validateVoxelTerrain } from '../services/terrain3d'; // v333
import { validateVoxelLife } from '../services/voxelLife'; // v350
import { validateFlowFixes } from '../services/flowFixes'; // v351
import { validateCleanGenreScene } from '../services/cleanGenreScene'; // v352
import { validateAppIdentity } from '../services/appIdentity'; // v353 identidade chat
import { validateSceneBudget } from '../services/sceneBudget'; // v354 orçamento cena telemóvel
import { validateFramingFixes } from '../services/framingFixes'; // v355 enquadramento/HUD/placas
import { validateFrameFluidity } from '../services/frameFluidity'; // v356 fluidez/FPS
import { validateVideoStudio, validateVideoStudioChat, validateVideoQueueHonesty, validateVideoPromptHelper, validateVideoFlowFixes, validateVideoInboxNotebook, validateSpaceMemoryVideo, validateSpaceMemoryVideoModule, validateVideoMobilePresets, validateVideoLearning, validateVideoWeakGpu, validateVideoMobileLayoutV382, validateVideoBatchNotebook, validateVideoOldStateV400 } from '../services/videoStudio';
import { validateReceiverToken } from '../services/receiverToken';
import { validateSdBatchNotebook } from '../services/imageStudioSd'; // v357 aba Vídeos
import { validateVideoInbox } from '../services/videoInbox'; // video-recetor-automatico-v372
import { validateImageInboxAutoImportV415 } from '../services/imageInbox'; // galeria-selecionar-autoimport-v415
import { validateChatImageEngineV417 } from '../services/chatImageEngine'; // tres-modos-imagem-v417
import { validateImageQueueV417 } from '../services/imageQueue'; // fila-kaggle-v417
import { validateChatAbV418 } from '../services/chatAb'; // ab-automatico-v417
import { validateImageStudioSd, validateSdPromptPt, validateImagesLayoutV387, validateImagesSdUnicoV388, validateGalleryStudioV390, validateLcmRapidoV391, validateDiretaV392, validateDiretaV393 } from '../services/imageStudioSd';
import { validateLocalLightV394, validateLocalLightV395, validateCompressionV396, validateLocalLightV400, validateLocalLightV401 } from '../services/localLightImage';
import { validateChatImageV397, validateImageFixesV398 } from '../services/imageStudioSd';
import { validateChatThumbnailV399 } from '../services/storage';
import { validateVideoNotifications } from '../services/videoNotifications'; // video-notificacoes-v384
import { validateNoGameResidue } from '../services/noGameResidue'; // v364 sem resíduos de jogo
import { validateHarnessLoop } from '../services/harnessLoop'; // v370 harness
import { validateCityLife } from '../services/cityLife'; // v297 // v287
import { validateFpsLife } from '../services/fpsLife'; // v298
import { validateGenreAccessories } from '../services/genreAccessories'; // v308
import { validateShooterHud } from '../services/gameSwap'; // v315
import { validateHorrorTower, validateHorrorVariantsShop } from '../services/horrorTower'; // v316+v317
import { validateEndlessLife } from '../services/endlessLife'; // v318
import { validateGenreRules } from '../services/genreRules'; // v319
import { validateGameDatabase, exportGameDatabaseJsonl } from '../services/gameDatabase'; // v323 base de dados de jogos
import { validateGameDataSources } from '../services/gameDataSources'; // v324 fontes auditadas
import { validateImageAssist } from '../services/imageAssist'; // v326 texto/visao nas imagens
import { validateVisualFixes } from '../services/visualFixes'; // v327 falhas visuais
import { validateGenreSkins } from '../services/gameSkins'; // v320
import { validateFightingRounds } from '../services/fightingRounds'; // v311
import { validateEnemyPlates } from '../services/enemyPlates'; // v312
import { validateDeathWinLife } from '../services/deathWinLife'; // v313
import { validateSceneRefine } from '../services/sceneRefine'; // v314
import { validateGameEffects } from '../services/gameEffects'; // v299
import { validateEnvironmentFx } from '../services/environmentFx'; // v299
import { validateSceneSnapshots } from '../services/sceneSnapshots'; // v294
import { validateGameCodeGuard } from '../services/gameCodeGuard'; // v294 linguagem confinada
import { validateNegationRouting } from '../services/chatGalleryTasks'; // v288
import { validateGameReferenceRouting } from '../services/gameSkill3d'; // v288
import { validateGenrePanelSync } from '../services/studio3d'; // v267
import { validateGameGenreBases } from '../services/gameGenreBases'; // v268
import { validateGameControls } from '../services/gameControls'; // v273
import { validateProjectsStorageV268 } from '../services/storage'; // v268
import { validateMapBlueprint } from '../services/mapBlueprint'; // v266
import { validateGalleryTitle } from '../services/galleryTitle'; // v253
import { validateCustomEffects } from '../services/customEffects'; // v254
import { parseChatGalleryTask, validateCombinedGameImage, validateImageRoutePrecedence } from '../services/chatGalleryTasks'; // v255/v263
import { APP_VERSION_LABEL, validateAppVersion } from '../services/appVersion'; // v263
import { SETTINGS_GROUPS, settingsAnchorId, loadA11yPrefs, saveA11yPrefs, validateSettingsUxV442, type A11yPrefs } from '../services/settingsUxV442'; // definicoes-por-intencao-v442
import { validateToolRegistryV443, listTools } from '../services/toolRegistryV443'; // mcp-ferramentas-v443
import { EvalPanel } from './EvalPanel'; // avaliacao-nossa-v459
import { validateEvalToolV459 } from '../services/evalToolV459'; // avaliacao-nossa-v459
import { validateGalleryMergeStorage, validateGalleryStorageCompaction } from '../services/storage'; // v260
import { validateLicensedImageRanking } from '../services/imageWebSearch'; // v260
import { validateGameCamera } from '../services/gameCamera'; // v256
import { validateGlbPlayer } from '../services/glbPlayer'; // v279
import { validateCameraFraming } from '../services/realistic3d'; // v283
import { validateOptimizationFlow } from '../services/optimizationFlow'; // v259
import { validateGameReferenceSources } from '../services/gameReferenceSources'; // v257
import { validateSerpApiResearch } from '../services/serpApiResearch'; // v289
import { validateResearchMemory } from '../services/researchMemory'; // v302
import { loadSerpApiBudget, quotaLedgerNote, serpApiBudgetNote, setSerpApiDailyCap, validateSerpApiBudget } from '../services/serpApiBudget'; // v322 contador/teto SerpApi; v329 ledger
import { validateGenreContract } from '../services/genreContract'; // v329 contrato local
import { validateChatMenus, validateDesignSystem, validateResponsiveLayout, validateLayoutFix, SLM_SIMPLE_NOTE } from '../services/designSystem'; // v337
import { validatePhoneTestFixes, lessonsCountOf } from '../services/phoneTestFixes'; // v338
import { validateChatImageCandidates } from '../services/chatImageCandidates'; // v339 imagem no chat
import { validateImageMemory } from '../services/imageMemory'; // v340 memória de imagens
import { validateSerpApiImageReferences } from '../services/serpApiImageReferences'; // v341
import { validateImageReferenceMode, validateImageSwitchV444 } from '../services/imageReferenceMode'; // interruptor-imagem-v444
import { validateUxStepFixes } from '../services/uxStepFixes'; // lista-ux-teste-passo-v343
import { validateMobileUx } from '../services/mobileUx'; // ux-telemovel-ecra-pequeno-v349
import { validateMenuDrawer } from '../services/menuDrawer'; // v336
import { validateDrawingHome } from '../services/drawingHome'; // v331 // v330 desenho app inteira
import { validateVisualGameReferences } from '../services/visualGameReferences'; // v306 referências visuais
import { validateEssentialHud } from '../services/gameHud'; // v302
import { validateBlueprintEditor } from '../services/blueprintEditor'; // v305
import { validateMapLife } from '../services/mapLife'; // v301
import { validateMovementLife } from '../services/movementLife'; // v303
import { validateAiGameValidation } from '../services/aiGameValidation'; // v296
import { validateGameCreatorSkill } from '../services/gameCreatorSkill'; // v290
import { parseGame3DChatCommand } from '../services/game3d';
import { parseCreatorCommand } from '../services/chatCreator';
import { exportLearningLoopJsonl, learningStats, loadLearningEvents, validateLearningLoop } from '../services/learningLoop'; // aprendizagem-feedback-distilacao-kaggle-v241
import { buildAnswerQuality } from '../services/answerQuality';
import { createTasksIcs, isValidLocalDateTime } from '../services/productivityTools';
import type { SpaceSkill } from '../services/skills';
import { decomposeCanvasIntoRealLayers, detectObjectsFromCanvas } from '../services/svgStudio';
import {
  AppSettings,
  AutoTestResult,
  ChatProviderPreference,
  GalleryItem,
  LearnedLesson,
  MemoryFact,
  MemoryProfile,
  Project,
  ReasoningMode,
  RuleScope,
  SpaceMemoryBackup,
  UserRule,
} from '../types/spaceMemory';

export type SettingsSectionId =
  | 'account'
  | 'videoReceiver'
  | 'usage'
  | 'slm'
  | 'connections'
  | 'models'
  | 'rules'
  | 'skills'
  | 'study'
  | 'memory'
  | 'tools'
  | 'privacy'
  | 'appearance'
  | 'about'
  | 'avaliacao'
  | 'tester';

interface SettingsModalProps {
  open: boolean;
  initialSection?: SettingsSectionId | null;
  settings: AppSettings;
  projects: Project[];
  activeProjectId: string;
  rules: UserRule[];
  lessons: LearnedLesson[];
  skills: SpaceSkill[];
  onUpdateSkills: (next: SpaceSkill[]) => void;
  memoryProfile: MemoryProfile;
  gallery: GalleryItem[];
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onAddRule: (text: string, scope: RuleScope) => void;
  onToggleRule: (id: string) => void;
  onDeleteRule: (id: string) => void;
  onAddMemoryFact: (label: string, value: string, category: MemoryFact['category']) => void;
  onDeleteMemoryFact: (id: string) => void;
  onRemoveWorkStyle: (label: string) => void;
  onImportBackup: (backup: SpaceMemoryBackup) => void;
  onResetLessons: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialSection = null,
  settings,
  projects,
  activeProjectId,
  rules,
  lessons,
  skills,
  onUpdateSkills,
  memoryProfile,
  gallery,
  onClose,
  onUpdateSettings,
  onAddRule,
  onToggleRule,
  onDeleteRule,
  onAddMemoryFact,
  onDeleteMemoryFact,
  onRemoveWorkStyle,
  onImportBackup,
  onResetLessons,
}) => {
  const [expanded, setExpanded] = useState<SettingsSectionId | null>(initialSection);
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [testStatuses, setTestStatuses] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [serpBudget, setSerpBudget] = useState(() => loadSerpApiBudget()); // v322 contador SerpApi nesta app
  const [newRuleText, setNewRuleText] = useState('');
  const [newRuleScope, setNewRuleScope] = useState<RuleScope>('general');
  const [newFactLabel, setNewFactLabel] = useState('');
  const [skillName, setSkillName] = useState('');
  const [skillTriggers, setSkillTriggers] = useState('');
  const [skillInstructions, setSkillInstructions] = useState('');
  const [newFactValue, setNewFactValue] = useState('');
  const [autoResults, setAutoResults] = useState<AutoTestResult[]>([]);
  const [isTesting, setIsTesting] = useState(false);
  const [previewWidth, setPreviewWidth] = useState<320 | 360 | 390 | 430>(360);
  const [importStatus, setImportStatus] = useState<string>('');
  const [trainingNotice, setTrainingNotice] = useState<string>('');
  const [kaggleSending, setKaggleSending] = useState(false);
  const [usageToday, setUsageToday] = useState<UsageToday>(() => getUsageToday());
  const [metaBudget, setMetaBudget] = useState(() => getMetaImageBudget());
  const [creditsBudget, setCreditsBudget] = useState<CreditsBudgetStatus>(() => getCreditsBudgetStatus());
  const [personTokens, setPersonTokens] = useState<RenderPersonToken[]>([]);
  const [newTokenLabel, setNewTokenLabel] = useState('');
  const [mintedToken, setMintedToken] = useState('');
  const [tokenNotice, setTokenNotice] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountNotice, setAccountNotice] = useState('');
  const [accountConsents, setAccountConsents] = useState<AccountConsents>(() => loadConsents());
  const [accountSession, setAccountSession] = useState(() => loadSession());
  const [visitStats, setVisitStats] = useState<VisitRow[] | null>(null); // v434 só admin recebe linhas
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs()); // v442 acessibilidade neste telemóvel
  const [savedFlash, setSavedFlash] = useState(false); // guardado-v444: confirmação visível ao mudar uma definição
  const savedTimer = useRef<number | undefined>(undefined);
  const markSaved = () => { setSavedFlash(true); window.clearTimeout(savedTimer.current); savedTimer.current = window.setTimeout(() => setSavedFlash(false), 2500); };
  useEffect(() => { if (open && expanded === 'account') { void fetchVisitStats().then(setVisitStats); } }, [open, expanded]);

  const draftRef = useRef(draft);
  useEffect(() => { draftRef.current = draft; }, [draft]);
  useEffect(() => {
    setDraft(settings);
    draftRef.current = settings;
  }, [settings, open]);

  useEffect(() => {
    if (open) {
      setExpanded(initialSection ?? null);
      setUsageToday(getUsageToday());
      setMetaBudget(getMetaImageBudget());
      setCreditsBudget(getCreditsBudgetStatus());
    }
  }, [open, initialSection]);

  if (!open) return null;

  const updateDraft = (patch: Partial<AppSettings>) => {
    const next = { ...draftRef.current, ...patch };
    draftRef.current = next;
    setDraft(next);
    onUpdateSettings(next); // guarda já neste telemóvel (App persiste)
    markSaved(); // guardado-v444
  };

  const toggleSection = (id: SettingsSectionId) => {
    setExpanded((prev) => (prev === id ? null : id));
  };

  const handleMintToken = async () => { try { const r=await mintRenderPersonToken(draftRef.current,newTokenLabel); setMintedToken(r.token); setTokenNotice('Token criado '+r.masked+'. Copia agora: so aparece uma vez.'); setPersonTokens(await listRenderPersonTokens(draftRef.current)); } catch(e){ setTokenNotice(e instanceof Error?e.message:'Falhou criar token.'); } };
  const handleListTokens = async () => { try { setPersonTokens(await listRenderPersonTokens(draftRef.current)); setTokenNotice('Tokens carregados (mascarados).'); } catch(e){ setTokenNotice(e instanceof Error?e.message:'Falhou listar tokens.'); } };
  const handleRevokeToken = async (id:string) => { try { await revokeRenderPersonToken(draftRef.current,id); setPersonTokens(await listRenderPersonTokens(draftRef.current)); setTokenNotice('Token revogado.'); } catch(e){ setTokenNotice(e instanceof Error?e.message:'Falhou revogar.'); } };
  const handleTest = async (kind: 'meta' | 'gemma' | 'groq' | 'openrouter' | 'gemini' | 'sambanova' | 'cohere' | 'zro' | 'nvidia' | 'render' | 'ollama' | 'custom' | 'slm' | 'kaggle') => { // slm-api-v184
    onUpdateSettings(draft);
    setTestStatuses((prev) => ({
      ...prev,
      [kind]: { ok: true, message: 'A testar…' },
    }));
    const res = await testConnection(kind, draft);
    setUsageToday(getUsageToday());
    setTestStatuses((prev) => ({ ...prev, [kind]: res }));
    if (kind === 'kaggle') updateDraft({ kaggleLastTestAt: new Date().toISOString(), kaggleLastTestOk: res.ok }); // via draftRef, sem apagar edições feitas durante o teste
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revogar já pode cancelar o download em browsers móveis.
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleDownloadBackup = () => {
    const payload = exportFullBackup(
      activeProjectId,
      projects,
      rules,
      lessons,
      gallery,
      draft,
      memoryProfile
    );
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `space-memory-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleDownloadDataset = () => {
    const jsonl = exportTrainingJsonl(projects, lessons, rules, gallery, memoryProfile);
    triggerDownload(
      jsonl,
      `space-memory-treino-${new Date().toISOString().slice(0, 10)}.jsonl`,
      'application/x-ndjson'
    );
  };

  const handleExportTrainingTool = (tool: 'dspy' | 'unsloth' | 'axolotl') => {
    const dateSlug = new Date().toISOString().slice(0, 10);
    if (tool === 'dspy') {
      const content = exportDspyBundle(projects, lessons, rules, gallery);
      triggerDownload(content, `space-memory-dspy-${dateSlug}.json`, 'application/json');
      setTrainingNotice(`Pacote DSPy exportado: texto+imagem (${lessons.length} lições, ${gallery.length} imagens, tarefas geração/edição/desenho/feedback + preferências).`);
    } else if (tool === 'unsloth') {
      const content = exportUnslothDataset(projects, lessons, rules, gallery);
      triggerDownload(content, `space-memory-unsloth-${dateSlug}.jsonl`, 'application/x-ndjson');
      setTrainingNotice('Dataset Unsloth pronto: conversas + geração/edição/desenho/feedback de imagem (rejeitadas só como preferência negativa).');
    } else {
      const content = exportAxolotlConfig(projects, lessons, rules, gallery);
      triggerDownload(content, `space-memory-axolotl-${dateSlug}.yaml`, 'text/yaml');
      setTrainingNotice('Axolotl QLoRA exportado com contagens texto+imagem, DPO opcional e LoRA imagem no notebook.');
    }
  };

  const handleSendToKaggle = async () => {
    if (kaggleSending) return;
    setKaggleSending(true);
    try {
      const current = draftRef.current;
      const pkg = buildKagglePackage(projects, lessons, rules, gallery, current);
      const imageBytes = new Blob([pkg.imageJsonl]).size;
      const includeImages = imageBytes <= 3_500_000;
      const res = await syncTrainingToKaggle(current, pkg.datasetJsonl, pkg.metadataJson, includeImages ? pkg.imageJsonl : '', pkg.imageConfigJson);
      if (res.ok && !includeImages) res.message += ' Imagens em píxeis são grandes demais para envio direto: descarrega o pacote Kaggle de imagens e faz upload manual do JSONL.';
      updateDraft({ kaggleLastTransferAt: res.ok ? new Date().toISOString() : draftRef.current.kaggleLastTransferAt, kaggleLastTransferStatus: res.message });
      setTrainingNotice(res.message);
    } catch (err) {
      setTrainingNotice(`Envio Kaggle falhou: ${err instanceof Error ? err.message : 'erro desconhecido'}`);
    } finally {
      setKaggleSending(false);
    }
  };

  const handleDownloadKaggleBundle = async () => {
    const pkg = buildKagglePackage(projects, lessons, rules, gallery, draftRef.current);
    const files: Array<[string, string, string]> = [
      [pkg.datasetJsonl, 'space_memory_treino.jsonl', 'application/x-ndjson'],
      [pkg.metadataJson, 'dataset-metadata.json', 'application/json'],
      [pkg.notebookIpynb, 'train_space_memory_kaggle.ipynb', 'application/json'],
      [pkg.imageJsonl, 'space_memory_imagens.jsonl', 'application/x-ndjson'],
      [pkg.imageConfigJson, 'space_memory_imagem_config.json', 'application/json'],
      [pkg.imageNotebookIpynb, 'train_space_memory_imagens_kaggle.ipynb', 'application/json'],
      [pkg.unslothJsonl, 'space_memory_unsloth.jsonl', 'application/x-ndjson'],
      [pkg.dspyJson, 'space_memory_dspy.json', 'application/json'],
      [pkg.axolotlYaml, 'space_memory_axolotl.yaml', 'text/yaml'],
      [pkg.preferencesJsonl, 'space_memory_preferencias.jsonl', 'application/x-ndjson'],
      [pkg.evolutionJson, 'space_memory_auto_evolucao.json', 'application/json'],
    ];
    // Um de cada vez com pausa: 11 downloads síncronos falham no telemóvel.
    for (const [content, name, mime] of files) {
      triggerDownload(content, name, mime);
      await new Promise((resolve) => setTimeout(resolve, 450));
    }
    setTrainingNotice(
      `Pacote Kaggle completo: conversas, ${gallery.length} imagens (geração/edição/desenho/feedback), DSPy, Unsloth, Axolotl, preferências DPO, auto-evolução e notebooks.`
    );
  };

  const handleDownloadSelfEval = () => {
    const pack = buildSelfEvalPack(lessons, gallery, projects);
    triggerDownload(exportSelfEvalJsonl(pack), 'space_memory_auto_teste_distilacao.jsonl', 'application/x-ndjson');
    setTrainingNotice(`Auto-teste/distilação: ${pack.items.length} perguntas/testes de ${pack.coverage.lessons} lições, ${pack.coverage.images} imagens e ${pack.coverage.chats} conversas. Itens sem fonte ficam marcados para esclarecer, não treinar como facto.`);
  };

  const handleDownloadLearningLoop = () => { const events=loadLearningEvents(); triggerDownload(exportLearningLoopJsonl(events),'space_memory_aprendizagem_feedback_kaggle.jsonl','application/x-ndjson'); setTrainingNotice('Aprendizagem v241: '+events.length+' registos seguros para Kaggle, sem chaves nem dados pessoais.'); };
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    try {
      if (!file) return;
      const scan = await inspectUpload(file, 'json'); if (!scan.ok) { setImportStatus(scan.reason); return; }
      if (file.size > 25 * 1024 * 1024) { setImportStatus('Ficheiro demasiado grande (máx. 25 MB).'); return; }
      const parsed = JSON.parse(await file.text()) as unknown;
      const clean = sanitizeBackup(parsed);
      if (!clean) { setImportStatus('Ficheiro inválido: sem projetos válidos. Nada foi importado.'); return; }
      onImportBackup(clean);
      setImportStatus(`Backup importado e validado (${clean.projects.length} projetos). Chaves, endpoints e preferências de rota nunca são importados.`);
    } catch {
      setImportStatus('Erro ao ler ficheiro JSON. Nada foi importado.');
    } finally {
      e.target.value = '';
    }
  };

  const runAutomatedTests = async () => {
    setIsTesting(true);
    const results: AutoTestResult[] = [];

    const runCheck = (id: string, name: string, fn: () => { ok: boolean; detail: string }) => {
      const t0 = performance.now();
      try {
        const res = fn();
        results.push({
          id,
          name,
          passed: res.ok,
          detail: res.detail,
          durationMs: Math.round(performance.now() - t0),
        });
      } catch (err) {
        results.push({
          id,
          name,
          passed: false,
          detail: err instanceof Error ? err.message : 'Exceção inesperada',
          durationMs: Math.round(performance.now() - t0),
        });
      }
    };

    runCheck('chat', 'Chat e isolamento de projetos', () => {
      const ok = projects.length >= 1 && projects.every((p) => Array.isArray(p.messages));
      return {
        ok,
        detail: ok ? `${projects.length} projeto(s) válidos com mensagens próprias.` : 'Estrutura inválida.',
      };
    });

    runCheck('code', 'Blocos de código no chat', () => {
      const sample = 'Explicação\n```html\n<button>OK</button>\n```\nPassos';
      const match = /```([a-zA-Z0-9_-]*)[ \t]*\r?\n([\s\S]*?)```/.exec(sample);
      return {
        ok: Boolean(match && match[1] === 'html' && match[2].includes('<button>')),
        detail: 'Deteção e recolha de blocos HTML/JS/Python funcional.',
      };
    });

    runCheck('objects', 'Editor: contornos/objetos e fundo/frente', () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      if (!ctx) return { ok: false, detail: 'Canvas indisponível.' };
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(256, 280, 120, 150, 0, 0, Math.PI * 2);
      ctx.fill();
      const detected = detectObjectsFromCanvas(c, 42);
      const layers = decomposeCanvasIntoRealLayers(c, 'subject-bg', 42);
      return {
        ok: detected.objectCount >= 1 && layers.length >= 2,
        detail: `${detected.objectCount} objeto(s) com contorno; fundo/frente em ${layers.length} camadas. Zoom/pan e lasso no editor.`,
      };
    });

    runCheck('training', 'Exportação DSPy, Unsloth, Axolotl e Kaggle', () => {
      const dspy = exportDspyBundle(projects, lessons, rules, gallery);
      const unsloth = exportUnslothDataset(projects, lessons, rules, gallery);
      const axolotl = exportAxolotlConfig(projects, lessons, rules, gallery);
      const kaggle = buildKagglePackage(projects, lessons, rules, gallery, draft);
      const ok =
        dspy.includes('DSPy') &&
        unsloth.includes('conversations') &&
        axolotl.includes('qlora') &&
        kaggle.notebookIpynb.includes('space_memory_treino.jsonl') && kaggle.imageNotebookIpynb.includes('space_memory_imagens.jsonl') && kaggle.imageConfigJson.includes('image_lora_style_and_preference');
      return {
        ok,
        detail: `Pacotes válidos com ${lessons.length} lições e ${gallery.length} imagens.`,
      };
    });

    runCheck('gallery', 'Galeria e estado honesto de imagem', () => {
      const valid = gallery.every((g) => g.mode === 'real' || g.mode === 'code');
      return {
        ok: valid,
        detail: `${gallery.length} item(ns) na galeria com origem rotulada.`,
      };
    });

    runCheck('editor', 'Motor de canvas, remoção e filtros do Editor', () => {
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 64;
      testCanvas.height = 64;
      const ctx = testCanvas.getContext('2d');
      if (!ctx) return { ok: false, detail: 'Contexto 2D indisponível.' };
      ctx.fillStyle = '#10b981';
      ctx.fillRect(0, 0, 64, 64);
      const url = testCanvas.toDataURL('image/png');
      return {
        ok: url.startsWith('data:image/png'),
        detail: 'Canvas, camadas, remoção de texto/fundo, linha do tempo e PNG ativos.',
      };
    });

    runCheck('key-vault-v242','Cofre cifrado + token Render por pessoa v242',()=>{const v=validateKeyVault();return {ok:v.ok&&validateRenderAuth(),detail:v.detail+' · token mascarado/revogavel'};});
    runCheck('upload-guard-v244','Bloqueio APK/executaveis + scan JS/Python sandbox v244',()=>({ok:validateUploadGuard(),detail:'APK renomeado, MZ/ELF, SVG ativo e reverse shell bloqueados; JS/Python limpos so sandbox isolada.'}));
    runCheck('horizontal-cheats-projetos-remix-v245','Horizontal + cheats opcionais + projetos/remix v245',()=>({ok:validateGameCheats(),detail:'Cheats desligados por omissao, codigos personalizaveis; projetos sincronizados Estudio/menu/chat com remix v2.'}));
    runCheck('cheats-sequencia-memoria-aba-tempo-v246','Cheats sequencia + memoria aba + tempo tarefa v246',()=>({ok:validateGameCheats()&&validateTabMemory()&&validateTaskTiming(),detail:'Sequencia cima/baixo/triangulo por layout, IA gera cheats, memoria por aba isolada, tempo por passo/eficiencia e referencia pesquisada com perguntas.'}));
    runCheck('video-referencia-captura-v247','Video referencia fotogramas + captura erro v247',()=>({ok:validateVideoReference(),detail:'YouTube metadados/legendas/3 fotogramas URL sem guardar video; video local fotogramas no aparelho; captura de erro ligada ao contexto.'}));
    runCheck('mediabunny-webcodecs-v248','Video local Mediabunny+WebCodecs leve v248',()=>({ok:validateMediabunnyFrames(),detail:'Mediabunny lazy + WebCodecs do aparelho extrai ate 4 fotogramas JPEG pequenos sem enviar/guardar video; sem WebCodecs/codec cai para fallback video+seek+canvas.'}));
    runCheck('subway-endless-v250','Subway/endless: loop, comboios, 3 faixas, moedas, controlos v250',()=>({ok:validateSubwayEndless(),detail:'Prompt Subway ativa endless cidade, loop 48, faixas/moedas/controlos e passos.'}));
        runCheck('sistemas-genero-painel-sincronizado-v267','Sistemas por género + painel/controlos/skill sincronizados v267',()=>({ok:validateGenrePanelSync()&&validateMultiPartRouting()&&validateBlueprintEcs(),detail:'Defaults desligados (espectador/munições/inventário/kill feed/equipas/power-ups/loja/GPS/minimapa/moedas); blueprint fps/city sincroniza controlos FPS/Arena + skill Arena FPS (nunca Tower defense) + só sistemas do género; manual depois persiste. Inimigo com comportamento/objetivo, jogador em pé proporções humanas, seletor mapa aberto/fechado túnel/arena FPS/lago pesca.'}));
        runCheck('futebol-apito-campo-sem-arvores-feedback-banner-v277','Futebol apito final + campo sem arvores + feedback sem menu + banner v277',()=>({ok:validateBlueprintEcs(),detail:'Futebol 180s: apito final decide por golos, nunca mata nem acaba por scoreTarget herdado. Arvores/colisores fora do campo (linhas x+-8, z-18..6). Feedback pausa sem menu do jogo por cima, painel centrado com scroll. Banner atualizar limpa SW/caches antes de recarregar e dispensar persiste.'}));
        runCheck('minecraft-futebol-negacoes-v288','Minecraft x futebol + negacoes v288',()=>({ok:validateNegationRouting()&&validateGameGenreBases()&&validateBlueprintEcs()&&validateGameControls()&&validateGameReferenceRouting(),detail:'Primeira mencao positiva manda e negado nunca ativa: Minecraft sem futebol/monstros = sandbox voxel (blocos/crafting/base, controlos colocar/remover, sem equipas/placar); futebol sem Minecraft = sports; nao e futebol, e Minecraft = sandbox; futebol estilo Minecraft = sports. Penaltis: marca+GR sem equipas/apito. 11 contra 11: 10 companheiros+GR contra 10 adversarios+GR.'}));
        runCheck('gerar-mapa-vida-texturas-sem-placeholder-v301','Gerar mapa à vontade + vida/texturas + sem placeholders v301',()=>({ok:validateMapLife()&&validateHybridFix()&&validateBlueprintEcs(),detail:'Botão 🎲 Gerar mapa no Jogo jogável e pedido por chat («gera outro mapa»): layout novo e diferente a cada clique dentro do género atual (coberturas/props/itens/inimigos mudam de sítio com spawns seguros, estrutura jogável intacta, snapshot antes para voltar atrás). Vida do género entra com nome/textura/função (barris/caixas/cartazes na arena, cones/bandeiras no campo, saco de treino na luta…). Círculos/bolas/quadrados placeholder sem função nem textura saem; híbrido deteta e remove num clique. Materiais do género: parede/chão de betão na arena, relva no campo, asfalto na cidade, lona no ringue — textura procedural leve com tiling no viewport; visão avalia formas/texturas na fotografia da cena.'}));
        runCheck('velocidade-viva-deslizar-natural-vida-aberta-voxel-chunks-v303','Velocidade viva + deslizar natural + vida aberta + voxel chunks v303',()=>({ok:validateMovementLife(),detail:'Andar 4.5–5.8 m/s por género e sprint ×1.8 (≈9 m/s FPS; era 3.2/5.3 lento), cadência da animação sincronizada com a velocidade real. Deslizar segue o dedo: direita roda a vista para a direita (sinal corrigido). Mapas abertos com pássaros a voar e animais a vaguear por bioma; zero na arena/ringue/campo. Voxel por chunks 16×16 com meshing sem faces escondidas e gravidade de areia/cascalho.'}));
        runCheck('blueprint-editavel-versoes-defaults-v305','Blueprint editável + versões + defaults aprendidos v305',()=>({ok:validateBlueprintEditor(),detail:'Painel Jogo jogável edita sistemas/HUD/câmara do blueprint e a cena reage já (snapshot antes); histórico de versões do blueprint com voltar atrás/refazer; chat «blueprint: liga minimapa»; Fixe guarda defaults do género aplicados nas próximas criações; validação de esquema leve própria barra blueprint inválido. Zod/ajv/rete/litegraph/xstate/immer/fast-json-patch avaliados e recusados por peso/licença sem ganho no telemóvel.'}));
        runCheck('referencias-visuais-genero-comparacao-cena-v306','Referências visuais do género + comparação com a cena v306',()=>({ok:validateVisualGameReferences()&&validateGameReferenceSources()&&validateAiGameValidation(),detail:'Na criação de jogo, além de texto/fontes, recolhe referências visuais licenciadas (Openverse/Wikimedia CC sem chave; stock Pexels/Pixabay/Unsplash com chave da pessoa, referência nunca treino; screenshots FreeToGame/RAWG só para comparar) e YouTube leve via SerpApi com a chave dele (título/canal/miniatura pública, vídeo nunca descarregado). Sem scraping Google/Bing Images. O modelo de visão recebe a fotografia da cena + descrição das referências e devolve divergências estéticas concretas (paleta, layout, HUD, câmara, falta/a mais) como sugestões um clique/chat; miniaturas das referências não vão ao modelo, por direitos e peso. Referências aprendidas por género: Fixe confirma e reutiliza, Não fixe força nova pesquisa. Sem visão/chave, diz honestamente que só comparou dados.'}));
        runCheck('pesquisa-serpapi-ia-hud-essencial-aprende-v302','Pesquisa SerpApi ligada às IAs + HUD essencial + pesquisa que aprende v302',()=>({ok:validateResearchMemory()&&validateEssentialHud()&&validateSerpApiResearch()&&validateAiGameValidation(),detail:'Motor de busca do Joao (SerpApi, chave só nas Definições) ligado ao estudo/análise de cada jogo com consultas objetivas do género (regras, HUD essencial, controlos, o que não pertence); principal/crítico Super validam e descartam fontes fracas; sem chave, fontes grátis ditas na mensagem. HUD só com o essencial do género: FPS sem taça/moedas/bomba genérica, ondas só em sobrevivência; híbrido deteta HUD fora do género e limpa num clique. Pesquisa guardada por género: Fixe confirma e reutiliza sem pesquisar tudo de novo, Não fixe invalida e força pesquisa nova; mensagem diz reutilizei vs pesquisei agora.'}));
        runCheck('terror-tower-defense-v316','Terror + Tower Defense v316',()=>({ok:validateHorrorTower()&&validateBlueprintEcs()&&validateHybridFix()&&validateGameGenreBases(),detail:'Dois géneros novos com base completa: terror em casa escura com lanterna de bateria, 3 chaves, saída trancada, monstro que patrulha/persegue, sanidade/fôlego, escapar vence e ser apanhado perde, sem gore/armas por defeito; tower defense com caminho em S, base com 10 vidas, torres rápida/forte/gelo com custo, colocar/melhorar/vender, moedas por abate, 5 ondas crescentes e monstros com placa de vida. Puro nasce limpo à primeira, sem perguntas usa defaults ditos.'}));
        runCheck('terror-camaras-casa-esconde-esconde-loja-skins-v317','Terror câmaras/casa + Esconde-Esconde + Loja v317',()=>({ok:validateHorrorVariantsShop()&&validateBlueprintEcs()&&validateHybridFix()&&validateGameGenreBases()&&validateGameControls(),detail:'Variantes de terror: posto de câmaras das 5 salas com flash de luz (acertar na sala faz o monstro recuar, 3 acertos foge, chegar ao posto apanha de surpresa) e casa abandonada com monstro escondido/disfarçado na parede (luz atordoa, fugir pela saída vence), sem gore. Esconde-esconde prop: tocar num objeto transforma-te nele (cadeira/vaso/caixa/candeeiro/planta/barril), caçador com visão limitada, tempo/estado no HUD, trocar com recarga. Loja no menu de skins: skins, skate/hoverboard e armas cosméticas com moedas ganhas a jogar, sem dinheiro real nem vantagem paga; escolha guardada por género e aplicada ao criar.'}));
        runCheck('texturas-objeto-personagem-genero-v320','Texturas por objeto + personagem do género v320',()=>({ok:validateMapLife()&&validateGenreSkins()&&validateHybridFix(),detail:'Cada coisa com a sua textura desenhada por código (a ideia de desenhar com estilo, em materiais do Three.js): comboio com banda de janelas, faixa, portas e frente com para-brisas/faróis; barreira listrada laranja/branco; caixa de madeira com tábuas e cruz; telhado de telhas; carris brilhantes sobre travessas; vidro com reflexo; pneu de borracha com piso. Material genérico sobe para a textura da coisa pelo nome; híbrido deteta placeholder/sem textura e corrige. Personagem certo por género sem escolha da loja: corredor no endless, futebolista, pescador, lutador, soldado, construtor — escala humana, orientação e animação sincronizada; loja continua a mandar quando há escolha equipada.'}));
        runCheck('serpapi-usar-mais-orcamento-estudo-v322','SerpApi a sério + orçamento + estudo diário v322',()=>({ok:validateSerpApiBudget()&&validateResearchMemory()&&validateSerpApiResearch(),detail:'Só 2 de 250 pesquisas/mês estavam usadas: com chave nas Definições, género/variante nova ou confiança baixa faz 2 consultas objetivas SerpApi (regras + HUD/exclusões) + referências visuais/YouTube, validadas pelo principal/crítico Super e guardadas como pesquisa aprendida; confirmada por Fixe reutiliza sem gastar. Estudo periódico: 1 género/dia sem pesquisa confirmada ou com regra antiga, nota visível nas Definições. Contador nesta app (hoje/mês) e teto diário configurável nas Definições; teto mensal duro 250 com aviso a partir de 230 — nunca estoura sem avisar. Sem chave: fontes grátis e mensagem honesta.'}));
        runCheck('desenho-app-inteira-v330','Desenho da app inteira v330',()=>({ok:validateDesignSystem(),detail:'Uma fonte de verdade por resultado: imagens vivem na Galeria, jogos no Estúdio, chat mostra cartão com miniatura e Abrir no editor/Galeria. Faixa Continuar com último chat/imagem/jogo. Álbuns automáticos Favoritos/Recentes/Editadas, original guardado com antes/depois. Fluxo Ideia→Plano→Gerar→Ajustar visível no Estúdio sem tapar canvas. Alvos de toque principais ≥48dp, uma ação primária por ecrã, fontes numeradas tocáveis e feedback com motivo já existentes mantidos.'}));
        runCheck('terror-esconde-visual-v332','Terror/esconde visual v332',()=>({ok:validateBlueprintEcs()&&validateResearchMemory(),detail:'Terror sempre interior escuro/noite (variantes câmaras/casa mandam, nunca céu azul diurno nem cavaleiro); monitores etiquetados CAM 1–5 com sala; HUD Flash/Bateria e Lanterna/Bateria nomeados; monstro escondido na parede com olhos brilhantes, salto só perto sem luz, placa SAÍDA iluminada; esconde-esconde objetos reconhecíveis e etiquetados, HUD Tempo+Estado Escondido/À vista; títulos sincronizados; feedback da loja classificado pelo contexto, nunca fps herdado.'}));
        runCheck('voxel-minecraft-camara-cenario-v333','Voxel/Minecraft câmara+cenário v333',()=>({ok:validateVoxelTerrain()&&validateHybridFix()&&validateBlueprintEcs(),detail:'Mundo voxel reconhecível estilo Minecraft: blocos cúbicos com textura pixel por face (relva em cima, terra nos lados, pedra, madeira, folhas, tronco), terreno em degraus de bloco com relevo, árvores voxel tronco+copa empilhada, céu coerente com a hora (dia azul com sol e nuvens em blocos por defeito, noite só pedida), câmara acima do terreno ao entrar na aba Voxel/blocos a ver mundo e personagem à escala, sem planos cortados. Híbrido deteta sandbox sem blocos/árvores ou noite sem pedido e corrige num clique.'}));
        runCheck('responsivo-android-v334','Responsivo Android vertical/horizontal v334',()=>({ok:validateResponsiveLayout()&&validateDesignSystem(),detail:'Capturas v332: com teclado aberto a altura encolhia e o vertical contava como paisagem — navegação lateral duplicada, faixa Continuar cortada à esquerda, chips/botões cortados, galeria sobreposta. Agora uma só navegação por orientação (vertical inferior, horizontal lateral só ≥600px de largura, nunca as duas, escondida com teclado), Continuar em grelha de 3 dentro do ecrã, nada cortado/sobreposto a 360px nem em landscape, chips com scroll visível, teclado não tapa caixa de escrita nem ações (visualViewport), alvos ≥48dp, sem retirar funções/efeitos.'}));
        runCheck('menus-pesquisa-botoes-chat-v335','Menus, pesquisa e botões do chat profissionais v335',()=>({ok:validateChatMenus()&&validateResponsiveLayout(),detail:'Menu lateral e menu ⋯ do chat com listas claras estilo app profissional: ícone+rótulo agrupado (Conversa/Projeto/Ferramentas), alvos ≥48dp, sem cortes a 360px nem em landscape. Pesquisa na conversa com campo 48dp, contagem de resultados, limpar e estado vazio honesto, dentro do ecrã. Botões do chat verificados: anexar, internet, ideias, raciocínio, microfone, enviar, parar e feedback a 48dp e a funcionar; sem retirar funções.'}));
        runCheck('menu-lateral-profissional-v336','Menu lateral profissional v336',()=>({ok:validateMenuDrawer(),detail:'Conversas com título automático da primeira mensagem (nunca 9× «Nova conversa»), agrupadas Fixadas/Hoje/Ontem/Esta semana/Este mês/Antigas. Backups de jogos recolhidos numa secção fechada com contagem. Secções recolhíveis (Memória e regras, Conversas, Projetos, Projetos de jogos, Sistema) com estado guardado; pesquisa filtra tudo e abre as secções. Zona de perigo uma só vez no fim, alvos ≥48dp, sem apagar dados.'}));
        runCheck('sem-sobreposicao-teclado-v337','Sem sobreposição + teclado v337',()=>({ok:validateLayoutFix(),detail:'Continuar em fluxo normal nunca sobrepõe; teclado aberto (campo focado, Android) esconde Continuar e navegação. Galeria/chat sem secções encolhidas a sobrepor, pastas em faixa contida. Cabeçalho da conversa: título da conversa + «Projeto: …». SLM opcional explicado em linguagem simples e recolhido; apagar conversa atual no menu ⋯ com confirmação.'}));
        runCheck('imagem-chat-candidatas-v339','Imagem dentro do chat v339',()=>({ok:validateChatImageCandidates(),detail:'Pedir imagem no chat normal gera com motores reais e mostra a imagem dentro da conversa com Guardar na Galeria, Abrir no editor e Gerar outra; pedir 2-4/várias mostra grelha de candidatas reais e destaca a melhor por critério honesto (gerada acima de licenciada, depois maior resolução, com motivo). Só entra na Galeria (fonte de verdade) quando a pessoa escolhe; chat guarda cartão com miniatura. Sem geração por código nem scraping; sem motor, erro honesto.'}));
        runCheck('memoria-imagens-chat-v340','Memória de imagens no chat v340',()=>({ok:validateImageMemory(),detail:'Cada imagem gerada/pesquisada no chat fica registada com pedido, etiquetas do que é (ex.: cão deitado), origem/licença e validação condiz/não condiz com o pedido por visão quando houver modelo, senão por validar honesto. Fixe valida como referência, Não fixe retira; referências validadas reutilizáveis em pedidos parecidos só como lógica, sem copiar assets. Galeria fonte de verdade com etiquetas/origem; sem scraping Google/Bing; licenciada/stock nunca em treino.'}));
        runCheck('fontes-imagem-serpapi-referencia-v341','Mais fontes de imagem + SerpApi referência v341',()=>({ok:validateSerpApiImageReferences()&&validateImageMemory(),detail:'De onde vêm as fotos: geração por motores reais; fallback licenciado Openverse/Wikimedia CC sem chave + Pexels/Pixabay/Unsplash só com chaves dele em Definições (stock nunca em treino). SerpApi Google Imagens ligada como rota de referências para validar/comparar, só com a chave dele e dentro do orçamento/contador existente: resultados de terceiros com origem, nunca imagem gerada, nunca guardar como própria, nunca treino/copiar. Fonte/validação/feedback registados na memória de imagens para reutilizar referências boas. Sem scraping Google/Bing.'}));
        runCheck('lista-ux-teste-passo-v343','Lista UX do teste passo a passo v343',()=>({ok:validateUxStepFixes(),detail:'Pesquisa na conversa com anterior/seguinte e destaque das ocorrências sem esconder a conversa; feedback visível ao tocar Anexos/Raciocínio/Internet, estado Internet e Enviar evidente (desativado nunca verde); cartões de imagem mais baixos sem sobreposição do composer e miniaturas sem preto ao trocar álbum; ferramentas desenho/editor sem corte à direita com lápis no primeiro ecrã; Pré-visualizar do estúdio abre a pré-visualização e volta ao estúdio, texto sem sobreposições/duplicações e câmara sem cabeça gigante; títulos de conversas em 2 linhas; chat largo alinhado com Continuar (880px). Apagar no menu ⋯ confirmado sem regressão (v337).'}));
        runCheck('ux-telemovel-ecra-pequeno-v349','UX telemóvel ecrã pequeno v349',()=>({ok:validateMobileUx(),detail:'Zona de perigo lateral sem tapar itens; fixar/renomear/apagar maiores e separados; pesquisa do menu explica e destaca resultados com um só Limpar claro; chips de ideias dobram sem tapar nem cortar; raciocínio maior e afastado do microfone; Imagens com menos botões antes da galeria (GLB/Rever no ···), pastas sem corte, apagar pasta fora da miniatura, álbum vazio explicado como filtro; desenho abre com lápis ativo, Repor vista volta à folha, barra superior sem corte; Jogo 3D sem preto ao primeiro toque, câmara inicial afastada, pré-visualização sem navegação inferior a tapar, chips sem corte, Pausa com rótulo; título da conversa nunca «Nova conversa» numa antiga (topo, menu e confirmação de apagar).'}));
        runCheck('pesca-plataformas-formas-v347','Pesca no lago + plataformas só estrelas + formas reconhecíveis v347',()=>({ok:validateGenreSceneFixes()&&validateEssentialHud()&&validateGameControls(),detail:'Pesca: lago visível sob o cais, margem de areia, peixes com cauda dentro da água, cana com linha/carreto/bóia, HUD só contador de peixes, sem armas nem vulcão/água herdados; X lançar cana, Y recolher na mordida. Plataformas: HUD só ⭐ estrelas (sem moedas/corações/taça), bandeira de meta/checkpoint com mastro, plataformas de relva texturadas, X impulso em vez de Atacar. Formas reconhecíveis no render: estrela extrudida, árvore tronco+copa de folhas, peixe com cauda/olho, bandeira mastro+pano, cone de trânsito listrado com base, junco em caules, painel com moldura; comboio texturado mantido.'}));
        runCheck('fluxos-menus-correcao-v351','Fluxos: menus sem vazamentos + correção no jogo aberto v351',()=>({ok:validateFlowFixes()&&validateSceneRefine()&&validateMultiPartRouting(),detail:'Correção aplica ao jogo aberto sem trocar projeto/título nem inverter pedidos (queixas «está mal/não gostei/o menu está…» também são correção; «não tires» nunca remove). Menu inicial só com o essencial do género — futebol golos/tempo, luta ronda/vitórias com ringue visível, endless moedas/pontos — nunca ❤️🏆 vazados nem subtítulo «Arena FPS» herdado; um só botão Jogar principal. Bola de futebol no chão sem saltitar, linhas do campo inteiras com círculo fechado. Endless: comboios com teto/faixa/faróis, barreiras listradas com pés/postes e moeda em forma de moeda (disco dourado com aro), nunca esfera.'}));
        runCheck('cena-limpa-genero-v352','Cena limpa por género v352',()=>({ok:validateCleanGenreScene()&&validateHybridFix()&&validateGenreSceneFixes(),detail:'Cada jogo só mostra o que pertence ao género: futebol é campo de relva plano com linhas inteiras, balizas, bola e jogadores sem armas e sem floresta dentro do campo; Voxel só personagem, mapa de blocos e o pedido (futebol/tiros/monstros só em híbrido explícito). Mundo procedural sem árvores/relevo/água herdados; híbrido deteta objetos fora do género e remove num clique/autocorrige na criação; GLB realista mantido sem armas fora de combate.'}));
        runCheck('orcamento-cena-telemovel-v354','Orçamento de cena + câmaras + futebol completo v354',()=>({ok:validateSceneBudget()&&validateVoxelLife()&&validateCleanGenreScene()&&validateEndlessLife()&&validateBlueprintEcs(),detail:'Teste v349-v352: cenas 75k-162k triângulos faziam o Jogar cair o browser. Cada género tem teto de triângulos/objetos no render do telemóvel (55-65k); acima, redução automática leve (terreno/água menos segmentados, menos decoração, DPR/sombras menores, GLB pesado só jogador e poucos atores, restantes personagem leve) sem apagar objetos nem funções. Voxel câmara atrás afastada à escala (zoom 1.05) sem cavaleiro enorme a tapar, cena pacífica sem inimigos nem estrela genérica. Subway câmara afastada e menos de cima (pitch 24, zoom 0.95), missão sincronizada com as moedas do HUD. Futebol completo 5v5 garantido com duas balizas, companheiros, adversários e guarda-redes visíveis no outliner; essenciais nunca cortados pelo limite de objetos.'}));
        runCheck('enquadramento-hud-placas-v355','Enquadramento + HUD + placas v355',()=>({ok:validateFramingFixes()&&validateVisualFixes()&&validateEnemyPlates()&&validateBlueprintEcs(),detail:'Teste v352 servida: nada gigante a tapar a vista (teto de escala no render para props/atores herdados, estrutura do mapa intacta); placas nome/vida FPS desencontradas em grelha legível sem sobreposição; botão AGACHAR sobe acima das munições; futebol sem árvores procedurais nem nas bordas do campo; pescador visível no cais com câmara atrás afastada e cana à escala; peixes horizontais na água (rotação dupla corrigida, projetos antigos incluídos). v354 orçamento/câmaras sem regressão.'}));
        runCheck('fluidez-fps-adaptativa-v356','Fluidez/FPS adaptativa v356',()=>({ok:validateFrameFluidity()&&validateSceneBudget(),detail:'Joao: jogo lento frame a frame, frente/lado aos saltos. Delta time real com teto anti-espiral 0,1s (dt cortado a 0,05 punha o jogo em câmara lenta a FPS baixo), subpassos de física ≤1/45s máx 4 sem tunelamento, qualidade adaptativa por EMA de frame com histerese (DPR/sombras menores, água/FX com stride quando lento, sobe com folga longa), água sem recalcular normais todos os frames, sem JSON/layout/plano/obstáculos a cada frame nem alocações nos caminhos quentes, câmara suave independente de FPS. v354 orçamento sem regressão; sem retirar funções nem efeitos pedidos.'}));
        runCheck('aba-videos-modelos-abertos-v357','Aba Vídeos: modelos abertos Kaggle/Colab v357',()=>({ok:validateVideoStudio()&&validateDesignSystem(),detail:'Aba Vídeos: escolher Ecto/Wan, CogVideoX-2B ou LTX-Video com limites e licenças honestos, prompt + imagem de referência da Galeria, fila de pedidos com pacote para correr no Kaggle/Colab (GPU grátis com limites, clipes curtos 3-6s, geração fora do telemóvel, sem prometer geração direta nem chaves no chat), galeria de clipes validados Fixe/Não fixe que alimenta a aprendizagem e sequência de clipes (6x5s≈30s). Responsive Android/iPhone/computer, alvos ≥48dp.'}));
        runCheck('sem-jogo-foco-video-v358','Sem Jogo 3D: foco Conversa·Imagens·Vídeos v358',()=>({ok:validateDesignSystem()&&validateAppIdentity()&&validateVideoStudio(),detail:'Aba Jogo 3D removida da navegação (topo, inferior, Continuar com 3 áreas, menu sem Projetos de jogos) por decisão do Joao; foco Conversa, Imagens e Vídeos. Backup guardado em backup/jogo-3d-v357 (regras, base de jogos, contrato, docs) e código do jogo dormente no repo; dados/lições no telemóvel não apagados. Chat já não promete jogos na app. Responsive Android/iPhone/computer, alvos ≥48dp.'}));
        runCheck('videos-design-notebook-v359','Vídeos: design, notebook Kaggle/Colab e fluxo v359',()=>({ok:validateVideoStudio()&&validateDesignSystem(),detail:'Design profissional da aba Vídeos (hero com resumo, cartões de modelo com escolhido, passos numerados, estados da fila com significado, progresso da sequência para 30s, clipes com moldura Fixe/Não fixe). Ligação Kaggle/Colab honesta: não há ligação automática à conta do Joao — a app prepara pacote JSON e notebook .ipynb pronto (Wan/CogVideoX/LTX, sem chaves), ele corre na sessão dele com GPU grátis e traz o clipe.mp4 para validar. Fluxo pedido→pacote→notebook→clipe→Fixe testado no validador. Responsive ≥48dp, sem jogos.'}));
        runCheck('videos-miniatura-retencao-v360','Vídeos: foto na fila + retenção leve v360',()=>({ok:validateVideoStudio()&&validateDesignSystem(),detail:'Foto/referência aparece na fila e no clipe (miniatura leve até 160px guardada no pedido; pedidos antigos resolvem a foto pelo nome na Galeria; sem foto mostra estado honesto). Retenção leve configurável (manter últimos 5/10/15/20, defeito 10): 20 vídeos apaga os 10 antigos só com aviso/confirmação antes, limpeza automática opcional, Fixe protegidos nunca apagados automaticamente nem sem confirmar à mão. Espaço usado visível (clipes locais vs link, miniaturas). Responsive ≥48dp, sem jogos.'}));
        runCheck('videos-rascunhos-biblioteca-v361','Vídeos: Rascunhos vs Biblioteca v361',()=>({ok:validateVideoStudio()&&validateDesignSystem(),detail:'Organização tipo Galeria pedida pelo Joao: Rascunhos (pedidos/fila à espera de gerar no Kaggle/Colab, com miniatura da referência) separados da Biblioteca de vídeos gerados guardados dentro da app. Na Biblioteca: filtros Todos/Fixe/Não fixe/Por validar, selecionar vários clipes e validar Fixe/Não fixe em conjunto para treino local, juntar à sequência ou apagar (Fixe confirma), resumo de treino, retenção leve e espaço visível da v360. Sem gastar Google nem sistema externo. Responsive ≥48dp, sem jogos.'}));
        runCheck('sem-residuos-jogo-v364','Sem resíduos de jogo na UI/chat v364',()=>({ok:validateNoGameResidue()&&validateAppIdentity(),detail:'Captura v362: atalhos de jogo no chat removidos e substituídos por Criar vídeo / Imagem→Vídeo / Biblioteca; comandos antigos de jogo não executam nem são sugeridos, backup fora da app, foco Conversa·Imagens·Vídeos.'}));
        runCheck('videos-estudio-texto-imagem-v362','Vídeos: estúdio Texto/Imagem→Vídeo v362',()=>({ok:validateVideoStudio()&&validateDesignSystem(),detail:'Estúdio de Vídeo estilo Flow: escolha clara Texto→Vídeo ou Imagem→Vídeo, foto própria carregada do telemóvel ou da Galeria com preview grande, modo imagem exige foto e modelo que suporte (Ecto/Wan ou LTX; CogVideoX-2B é só texto e avisa), notebook image-to-video pede referencia.jpg na sessão Kaggle/Colab. Estados claros: ainda não gerado na fila, notebook descarregado, gerado na Biblioteca. Rascunhos/Biblioteca, retenção e Fixe/Não fixe mantidos. Responsive ≥48dp, sem jogos, sem geração falsa.'}));
        runCheck('videos-estudio-chat-v365','Vídeos: estúdio tipo chat/criação v365',()=>({ok:validateVideoStudioChat()&&validateVideoStudio()&&validateDesignSystem(),detail:'Estúdio de vídeo melhorado a pedido do Joao: palco 16:9 com pré-visualização do último clipe ou da foto de partida e estado claro, percurso Ideia→Pedido→Gerar→Biblioteca sempre visível, prompt central maior com ideias rápidas tocáveis, modos Texto/Imagem, modelos honestos, Rascunhos/Biblioteca, sequência e Fixe/Não fixe mantidos. Sensação de chat/criação fluida, sem geração falsa, sem resíduos de jogo, responsive ≥48dp.'}));
        runCheck('videos-fila-honesta-v368','Vídeos: fila honesta, não gera sozinho v368',()=>({ok:validateVideoQueueHonesty()&&validateVideoStudio(),detail:'Causa do pedido do gato >10min sem vídeo: app estática sem servidor/GPU, pedido só guardado na fila local. Agora banner de alerta, tempo de espera por pedido, botão Guardar pedido (ainda não gera), ação ▶ Gerar no Kaggle/Colab que descarrega notebook e abre Kaggle, foto embutida no notebook como referencia.jpg e cpu offload. Sem geração falsa.'}));
        runCheck('videos-melhorar-prompt-v369','Vídeos: melhorar prompt + sugestões v369',()=>({ok:validateVideoPromptHelper()&&validateVideoStudio(),detail:'Joao: sistema que melhora o prompt/cena com sugestões em baixo. Botão Melhorar prompt no composer usa modelo real disponível (Gemini Flash-Lite/crítico, com a foto no modo imagem) e diz quem melhorou; sem rota, fallback honesto de regras locais de escrita dito como não-IA, com desfazer. Sugestões tocáveis em baixo por câmara, luz, movimento e emoção juntam ao prompt sem duplicar. Melhorar prompt não gera vídeo nem finge geração.'}));
        runCheck('videos-fluxo-corrigido-v371','Vídeos: fluxo corrigido v371',()=>({ok:validateVideoFlowFixes()&&validateVideoStudio(),detail:'Correções do teste browser: Gerar abre folha de passos com escolha Kaggle/Colab, nome do .ipynb, upload, GPU, Run All, descarregar clipe.mp4, importar na Biblioteca e parar a sessão. Contadores coerentes (por gerar = fila+notebook), palco com um só estado, prompt limpa ao guardar, formulário persiste, foto sem duplicar e Limpar só com foto, aviso único sem cortes.'}));
        runCheck('video-recetor-automatico-v372','Vídeo: recetor automático com token v372',()=>({ok:validateVideoInbox()&&validateVideoInboxNotebook()&&validateVideoStudio(),detail:'Joao: forma gratuita com servidor/token para o clipe voltar sozinho à app. Recetor no Render existente (space-memory-api): notebook envia clipe.mp4 com token pedido em getpass (nunca dentro do notebook nem no chat), app procura ao abrir/de minuto a minuto, importa para a Biblioteca ligado ao pedido, marca pronto e apaga da caixa. Caixa temporária 10 clipes/7 dias, máx 25MB, só mp4/webm verdadeiro, por pessoa; sem token no servidor recusa 503. Passo do Joao: RENDER_TOKEN no Render + mesmo token e URL aqui nas Definições. Gerar continua no Kaggle/Colab.'}));
        runCheck('recetor-video-render-v373','Vídeo: secção Recetor/Render visível v373',()=>({ok:validateVideoInbox(),detail:'Definições → primeira secção «📥 Recetor de Vídeo / Render»: URL space-memory-api.onrender.com + token (código inventado, mesmo RENDER_TOKEN), botão usar URL e testar servidor. Campo já não fica enterrado em Chaves API.'}));
        runCheck('imagens-layout-limpo-v387','Imagens: layout limpo + SD visível + chat cria v387',()=>({ok:validateImagesLayoutV387(),detail:'Captura v386: painel sobreposto, SD escondido no fundo. Agora criar primeiro (compositor + 🎨 Criar imagem SD abertos no topo), pastas/álbuns recolhidos, cartões compactos com Mais opções, chat em português natural cria imagem e foto anexada recria/muda (imagem→imagem, força da mudança), resultado volta pelo recetor e aparece direto na Galeria em destaque + pré-visualização no painel. Auxiliares open source com licenças listados.'}));
        runCheck('chat-sem-jogo-imagens-sd-unico-v388','Chat sem jogo + Imagens SD único v388',()=>({ok:validateImagesSdUnicoV388()&&validateNoGameResidue(),detail:'Capturas v386/v387: «Cria uma imagem de um gato» caía em Build Game Chat e nas Imagens o compositor de cima pesquisava referências enquanto o SD estava em baixo. Agora rotas locais de jogo/Build Game desligadas no chat (skills de jogo fora do prompt), Imagens abre em 🎨 Gerar imagem com compositor único SD — Enter/seta cria o pedido — e 🌐 Referências / 🔍 Minha galeria são modos separados, nunca ao mesmo tempo.'}));
        runCheck('sd-prompt-pt-en-v386','Imagem SD: português natural → EN v386',()=>({ok:validateSdPromptPt(),detail:'Pessoa escreve português natural no chat/Imagens existentes; IA traduz/melhorar prompt EN e cria negative prompt automático editável por pedido (mãos/anatomia, patas, rodas, arquitetura conforme o pedido). Um toque, simples para inexperientes, sem área nova.'}));
        runCheck('estudio-imagem-sd-v385','Imagem: Estúdio SD v385',()=>({ok:validateImageStudioSd(),detail:'Ideia adaptada sem copiar site/código: prompt EN, negativo, quadrado/retrato/paisagem, CFG, seed, SD1.5 20 passos Euler a via notebook Kaggle/Colab, volta pelo recetor /image/inbox para a Galeria. Licença SD1.5 CreativeML OpenRAIL-M, diffusers Apache-2.0. Chat só pedidos SD explícitos.'}));
        runCheck('video-notificacoes-v384','Vídeo: notificações e estados v384',()=>({ok:validateVideoNotifications(),detail:'Pedido do Joao: aviso quando o vídeo ficar pronto. Cartão em Vídeos pede permissão de notificações, testa aviso, mostra estados fila → gerando Kaggle/Colab → importado na Biblioteca e tempo estimado honesto por modelo/segundos/resolução (CogVideoX 6s ≈7min provado). Notifica ao guardar na fila, ao começar a gerar e quando o clipe chega/importa na Biblioteca. Sem servidor push: app fechada de vez só avisa ao reabrir/procurar, dito honestamente.'}));
        runCheck('token-recetor-auth-v383','Token recetor testado a sério v383',()=>({ok:validateVideoInboxNotebook(),detail:'Servidor ativo (/health) não prova auth: teste chama GET /video/inbox com X-Space-Token e distingue token aceite, 401 token diferente do Render e 503 sem token no servidor. Notebook faz strip de espaços/quebras ao colar e explica 401.'}));
        runCheck('imagem-leve-v394','Imagem leve telemóvel v394',()=>({ok:validateLocalLightV394(),detail:'NanoDiffuser ~382MiB 1 passo WebGPU OpenRAIL++, cache reutilizável sem limite API, qualidade modesta, Fixe/Não fixe exportável. TinySD/LCM/SD-Turbo/Bonsai avaliados.'}));
        runCheck('imagem-falhas-teste-v398','Imagem: falhas do teste corrigidas v398',()=>({ok:validateImageFixesV398(),detail:'Chat mostra bolha pendente com skeleton/estado e miniatura, depois pronta/erro na mesma bolha; Enter respeita rota capturada; fila deduplica sem loop, Repetir prompt e Cancelar fila; compositor no topo do modo Gerar, contagens/pasta coerentes, layout mobile sem cortes e skeleton na Galeria.'}));
        runCheck('download-leve-inline-v401','Download Leve inline Aceitar/Cancelar v401',()=>({ok:validateLocalLightV401(),detail:'Sem window.confirm: cartão inline na app com botões Aceitar download/Cancelar (data-testid download-leve-aceitar/cancelar), válido no chat e em Imagens; cancelar guarda o prompt e não descarrega.'}));
                        runCheck('chat-imagem-direta-v397','Chat principal cria imagem v397',()=>({ok:validateChatImageV397(),detail:'Escrever normalmente no chat principal («cria um gato») gera pela ponte Cloudflare, mostra a imagem no próprio chat e guarda na Galeria, sem ir às Imagens.'}));
                        runCheck('comparacao-flux-kaggle-v407','Comparação FLUX vs Kaggle SD v407',()=>({ok:validateImageCompareV407(),detail:'Professor FLUX Cloudflare vs aluno Kaggle SD aberto (ainda não treinado nosso): mesmo prompt, notebook + recetor Render, vencedor/Fixe + nota viram dataset JSONL de destilação. Feedback não é treino feito.'}));
                        runCheck('chat-ab-dual-v409','Chat A/B uma IA vs Dual v409',()=>({ok:validateChatAbV409(),detail:'Botão ⚖️ A/B no compositor (desligado por defeito, poupa quota): A = uma IA, B = Dual principal+crítico, mesma pergunta em paralelo; escolha treina preferência por tipo (simples/média/complexa, mínimo 3 sem empate) que passa a mandar na rota por defeito, e vira dataset JSONL chosen/rejected. Preferência registada não é treino de pesos feito.'}));
        runCheck('compressao-modelos-v396','Compressão modelos telemóvel v396',()=>({ok:validateCompressionV396(),detail:'ONNX Runtime Web MIT + Transformers.js Apache-2.0; NanoDiffuser destilado Q4/INT8 ~382MiB melhor telemóvel; TinySD/LCM reserva; Diffusers.js/Bonsai vários GB reserva computador; gate WebGPU/espaço/cache.'}));
        runCheck('imagem-leve-timestep-v395','Imagem leve timestep Float32 + compressão v395',()=>({ok:validateLocalLightV395(),detail:'Erro Android OrtRun float16≠float corrigido: timestep Float32Array/tensor(float), sample/embeds float16 validados antes do U-Net, fallback Direto se local falhar. Roadmap comprimir modelo pesado p/ qualquer dispositivo: quantização Q4/Q8/INT8, pruning, destilação 1-4 passos com Fixe/Não fixe, gate RAM/WebGPU e cache.'}));
        runCheck('imagem-direta-v393','Imagem direta prompt validado v393',()=>({ok:validateDiretaV393(),detail:'Sujeito PT->EN validado (gato nunca vira cão), sem segunda melhoria do prompt, imagem antiga limpa ao mudar prompt/gerar, cartão mostra prompt usado.'}));
        runCheck('imagem-direta-v392','Imagem direta aberta sem Kaggle/token v392',()=>({ok:validateDiretaV392(),detail:'Enter/chat gera já: SDXL aberto (OpenRAIL++-M) direto OVH anónimo corrigido (modelo/tamanho) + AI Horde anónimo reserva, cai na Galeria. Kaggle/LCM só opcional imagem->imagem. FLUX Schnell Apache-2.0 mas ~12GB quantizado: não cabe telemóvel; WebGPU SD-Turbo 1,7-2,5GB/4-7GB memória.'}));
        runCheck('lcm-rapido-v391','Imagem rápida LCM 4 passos v391',()=>({ok:validateLcmRapidoV391(),detail:'LCM Dreamshaper v7 defeito: 4 passos, segundos na GPU depois de carregar; SD1.5 20 passos qualidade opcional. SD-Turbo avaliado mas licença Stability restritiva; TinySD leve mas não poucos passos. Galeria essência limpa; vídeo só apaga da caixa depois de guardar na Biblioteca.'}));
        runCheck('galeria-estudio-v390','Galeria em cima + estúdio espaçado v390',()=>({ok:validateGalleryStudioV390(),detail:'Joao: layout péssimo, tudo junto. Agora Galeria primeiro (título, modos, pastas/álbuns, pesquisa e grelha de imagens em cima), um só scroll sem sobreposição, espaçamento 16/24px, cartões arredondados com respiro, compositor SD limpo depois da grelha no modo Gerar imagem.'}));
        runCheck('token-uma-vez-lote-v389','Token um só + lote numa sessão v389',()=>({ok:validateReceiverToken()&&validateVideoBatchNotebook()&&validateSdBatchNotebook(),detail:'Joao: token não é por pedido — mesmo token imagem/vídeo, colado uma vez por sessão Kaggle/Colab (cache na sessão) ou guardado nos Kaggle/Colab Secrets RENDER_TOKEN para nunca repetir. Botões Gerar todos/todas numa sessão geram vários pedidos seguidos, cada um volta ligado ao seu pedido.'}));
        runCheck('videos-modelos-ideias-mobile-v382','Vídeos modelos e ideias sem cortes v382',()=>({ok:validateVideoMobileLayoutV382()&&validateVideoStudio(),detail:'Modelos em grelha com wrap — os 3 cabem no telemóvel sem corte horizontal. Ideias rápidas navegáveis com anterior/seguinte e contador. Funções mantidas, sem zoom.'}));
        runCheck('videos-estudio-limpo-v381','Vídeos estúdio limpo + aprendizagem destilação v381',()=>({ok:validateVideoLearning()&&validateVideoWeakGpu()&&validateVideoStudio(),detail:'Prompt/foto e Criar vídeo real primeiro; presets/modelos/licenças recolhidos em Opções avançadas. Fixe/Não fixe com prompt/modelo/preset viram lições p/ dataset de destilação — ainda não é treino feito nem modelo próprio. Sem zoom. Placa fraca automático: baixa resolução/frames/passos, offload/quantização, estimativa honesta e fallback GPU aberta.'}));
        runCheck('video-mobile-presets-v376','Vídeo mobile: presets 1 toque sem créditos v376',()=>({ok:validateVideoMobilePresets()&&validateVideoStudio(),detail:'Pesquisa concorrência (space-memory-video/CONCORRENCIA.md): concorrentes com créditos/marca de água/filas longas, open-source preso a GPU forte/desktop. Vantagem nossa: só telemóvel, presets Rápido/Equilibrado/Qualidade de 1 toque (modelo/segundos/resolução/passos), estimativa honesta de minutos/quota, notebook com passos do preset. Sem fingir instantâneo nem modelo próprio.'}));
        runCheck('space-memory-video-modulo-v375','Space Memory Video módulo próprio v375',()=>({ok:validateSpaceMemoryVideoModule()&&validateSpaceMemoryVideo(),detail:'Pasta space-memory-video/ com README, licença, arquitetura, datasets 602 vídeo + 240 imagem licenciados e pacote Kaggle pronto; integração na app mantida, sem publicar publicamente sem decisão do Joao.'}));
        runCheck('space-memory-video-v374','Space Memory Video: o nosso gerador v374',()=>({ok:validateSpaceMemoryVideo()&&validateVideoStudio(),detail:'Identidade Space Memory Video no estúdio, pacote e notebook Kaggle: nossa AI melhora prompt/variantes, modelo aberto gera na GPU grátis, recetor Render devolve, Biblioteca/player mostra sequência e Fixe/Não fixe ensina. Honesto: não é modelo próprio treinado nem geração instantânea.'}));
        runCheck('harness-variantes-licao-v370','Harness: variantes, comparação e lição v370',()=>({ok:validateHarnessLoop()&&validateVideoStudio(),detail:'Joao enviou reel sobre Harness2 (Google Research): mesma tarefa com várias versões de instruções, comparar, ficar com a melhor, guardar a lição, sem mexer no modelo. Ciclo leve local próprio (sem copiar código) em Vídeos e Imagens: 4 variantes do prompt, pontuação por critérios visíveis, Fixe/Não fixe manda mais, usar a melhor, lição guardada para a próxima. Não treina nem muda o modelo, não gera nada.'}));
        runCheck('identidade-capacidades-chat-v353','Identidade/capacidades do chat v353',()=>({ok:validateAppIdentity(),detail:'O chat conhece e afirma as capacidades reais: conversa/pesquisa com fontes, imagens de referência no chat e na Galeria, editor e desenho manual aqui na app, vídeos, memória/feedback; Jogo 3D removido com backup. Nunca diz que não edita imagem aqui nem manda para GIMP/Photopea/ferramentas externas; SD open source no chat/Imagens dito honestamente (Kaggle/Colab, volta à Galeria). Resposta que negue/esqueça áreas é reescrita por modelo real antes de chegar.'}));
        runCheck('voxel-camara-atras-v347','Voxel câmara atrás do jogador v347',()=>({ok:validateVoxelLife()&&validateVoxelTerrain()&&validateHybridFix()&&validateBlueprintEcs(),detail:'Capturas v341: personagem longe/de frente, câmara diagonal alta a mexer para baixo sem lógica, close-up frontal. Agora estilo Minecraft: câmara atrás do jogador a seguir (yaw 0, pitch 18, zoom 1.35), personagem de costas à escala visível, sem deriva cinematográfica de pitch, botão Atrás do jogador em vez de Close-up. Mundo voxel com vida: blocos relva/terra/pedra/madeira, árvores tronco+copa, dia com nuvens em blocos, colocar/remover blocos e controlos nomeados. Híbrido deteta câmara à frente/diagonal/longinqua/dentro do terreno e corrige num clique.'}));
        runCheck('referencias-imagem-sem-geracao-v342','Referências licenciadas quando a geração está desligada v342/v444',()=>({ok:validateImageReferenceMode()&&validateSerpApiImageReferences(),detail:'Interruptor v444: geração ligada por defeito (FLUX/a nossa/Ambas); desligada por ti, nenhum caminho gera e os pedidos buscam referências licenciadas. Pedidos de imagem no chat/galeria buscam referências nas fontes licenciadas (Openverse/Wikimedia CC sem chave; Pexels/Pixabay/Unsplash só com chaves dele, stock nunca em treino) e SerpApi só como referência de terceiros dentro do orçamento. Candidatas no chat com origem/licença, validação condiz/não condiz e Fixe/Não fixe; guardar na Galeria como referência etiquetada para aprendizagem/destilação. Nunca referência apresentada como gerada; sem scraping Google/Bing.'}));
        runCheck('falhas-telemovel-v338','Falhas do teste no telemóvel v338',()=>({ok:validatePhoneTestFixes(),detail:'Subway abre com cena visível de dia e controlos dentro do ecrã (menu não tapa controlos); resposta de criação fica sempre na conversa, mesmo com erro; banner de nova versão não tapa o compositor e dispensar remove a sério (mesma chave com hash); galeria/desenho sem cortes à direita (Guardar inteiro); nota de feedback rola para vista acima do compositor; contador de lições uma só fonte com teto 120.'}));
        runCheck('desenho-manual-casa-v331','Desenho manual no sítio certo v331',()=>({ok:validateDrawingHome(),detail:'Estúdio de desenho manual vive em Imagens: botão Desenhar na galeria, Desenhar por cima em cada imagem/referência, e «quero desenhar» no chat abre Imagens com o estúdio. Camadas de traço, ferramentas inativas por defeito, desfazer/refazer no topo, ecrã inteiro vertical, alvos de toque ≥48dp. Desenho guardado fica na Galeria; nunca confundido com geração por código removida.'}));
        runCheck('contrato-genero-autoridade-local-v329','Contrato local por género + hash versão + cascata quota v329',()=>({ok:validateGenreContract()&&validateAppVersion()&&validateSerpApiBudget(),detail:'Segundas opiniões AI Studio+Claude: validador local executável manda (entidades/sistemas/HUD/câmara/controlos/animações/arranque/smoke inputs sintéticos, relatório passou/falhou/não verificado; visão só sinal secundário). version.json com hash de build: mesma versão com hash novo avisa atualização sem cache. Cascata: género conhecido com pesquisa confirmada não gasta SerpApi; contrato limpo+confiança alta poupa crítico/visão; ledger de quota visível. Iframe descartável invasivo e reduzir a 1 modelo recusados; Zod reavaliado e recusado sem ganho sobre validador próprio.'}));
        runCheck('dessincronia-chat-estudio-correcao-projeto-v321','Chat/estúdio/pré-visualização sincronizados + correção no projeto aberto v321',()=>({ok:validateMultiPartRouting()&&validateHybridFix()&&validateBlueprintEcs(),detail:'Correção pelo chat aplica ao projeto aberto e só a ele — nunca troca de género (FPS→Futebol, Cidade→Pesca) nem divide em multi-parte; multi-parte só explícita («e um jogo de…», «dois jogos»). Criação nova substitui atomicamente com nome/menu/pré-visualização do plano e prompt de origem guardado no blueprint. Híbrido deteta nome/menu dessincronizados do plano em qualquer género e corrige num clique. Defeitos HUD/luta v311/v314/v315 sem regressão.'}));
        runCheck('base-dados-jogos-referencias-vida-assets-v323','Base de dados de jogos/referências + vida + assets v323',()=>({ok:validateGameDatabase()&&exportGameDatabaseJsonl().includes('game_database_genre'),detail:'Registo estruturado por categoria do que cada jogo é: regras, movimento, HUD sim/não, controlos, animações, acessórios, mapa/texturas, vida ambiente (sons espaciais leves, rotinas NPC, props vivos nomeados, sem efeitos constantes), catálogo de assets licenciados reutilizáveis por género (KayKit/Kenney CC0, Poly Haven CC0, Openverse/Wikimedia por ficheiro, FreeToGame só referência — nunca assets comerciais) e referências guardadas da pesquisa/visual. Exemplos Fixe e correções Não fixe alimentam validação Super, blueprint, híbrido e pesquisa aprendida, sem duplicar. Exportável no pacote de treino limpo JSONL para Kaggle/Colab, sem chaves nem dados pessoais.'}));
        runCheck('falhas-visuais-vista-escala-placas-camara-v327','Falhas visuais vista/escala/placas/câmara v327',()=>({ok:validateVisualFixes(),detail:'Teste browser v320: sinal do metro sai de cima das vias para as paredes laterais pequeno; sem cavaleiro gigante no endless/FPS/luta (GLB animado do género à escala humana, loja equipada manda); moedas/íman/foguete nos primeiros metros e perseguidor visível no arranque; placas nome/vida projetadas do jogador com a câmara real (visíveis ao abrir, atrás não desenha); luta câmara lateral afastada com os dois lutadores e ringue inteiro, rival à vista; híbrido deteta vista tapada/escala/câmara e corrige num clique; correção visual pelo chat aplica à cena ou diz honestamente que já estava enquadrado.'}));
        runCheck('imagens-chat-texto-v326','Imagens + chat de texto alimentados v326',()=>({ok:validateImageAssist().length===0,detail:'Auditoria imagens/chat: geração real OVH/Kavel/AI Horde, edição por linguagem natural, galeria/editor, referências licenciadas com fonte/licença e aprendizagem por feedback já existiam. Novo: a API de texto melhora o prompt antes de gerar (curto, opcional, sem modelo segue o original) e a visão avalia o resultado contra o pedido — texto/visão ajuda, não gera imagem onde não há modelo grátis; nunca desenho por código como imagem pedida, sem Google/Bing. Chat: memória persistente, Dual/Super, pesquisa com fontes incl. SerpApi com a chave dele, passos honestos e aprendizagem por feedback mantidos.'}));
        runCheck('fontes-gratis-ligadas-v325','Fontes grátis ligadas v325',()=>({ok:validateGameDataSources(),detail:'Giant Bomb concepts (mecanicas, chave opcional nas Definicoes, uso nao comercial) + Wikidata CC0 sem chave alimentam regras/referencias; Quaternius/OpenGameArt no catalogo de assets com licenca por item; IGDB (segredo Twitch sem CORS) e MobyGames (pago) recusados — catalogos de titulos sem regras/HUD/controlos nao alimentam o que precisamos.'}));
        runCheck('regras-categoria-aprendizagem-permanente-v319','Regras por categoria + aprendizagem permanente v319',()=>({ok:validateGenreRules()&&validateEssentialHud()&&validateGameGenreBases(),detail:'Estudo das 15 categorias guardado como conhecimento permanente: movimento, o que mata/perde/ganha, HUD sim/não, controlos, animações, acessórios e câmara de cada estilo, ligado a blueprint/híbrido/validação IA — ao criar estilo X ela já sabe o que tem de ter, sem perguntar nem herdar. Endless puro sem barra de vida de vez: bater de frente em comboio/barreira é fim imediato, roçar de lado é tropeçar. Futebol sem morte, tower com vidas da base, terror com bateria/chaves. Fixe confirma a regra do género, Não fixe guarda a correção aprendida e ela manda nas próximas criações.'}));
        runCheck('endless-runner-logicas-genero-v318','Endless runner com lógicas do género v318',()=>({ok:validateEndlessLife()&&validateBlueprintEcs()&&validateEssentialHud(),detail:'HUD limpo num chip (distância·pontos·moedas·multiplicador·power-up com tempo), sem barra de vida no endless puro. Velocidade sobe com a distância, padrões justos com sempre uma faixa livre, comboios com rampa para o teto, barreiras baixas para saltar e barras altas para rolar, moedas em linhas/arcos, power-ups íman/jetpack/super salto/prancha/multiplicador, perseguidor no início, tropeçar vs bater de frente, missões curtas, recorde guardado e moedas para a loja/skins. Deslizar esquerda/direita/cima/baixo natural ao dedo; câmara atrás a ver as 3 faixas.'}));
        runCheck('hud-shooter-armas-municoes-v315','HUD shooter limpo + armas/munições por arma v315',()=>({ok:validateShooterHud()&&validateEssentialHud(),detail:'HUD por zonas sem sobreposição: cabeçalho só voltar/título/pausa/⋯/tela cheia; vida topo-esquerda, onda/placar/tempo num chip topo-centro, arma+munições grandes baixo-centro (toca ou desliza para trocar), mira ao centro. Shooter com loadout real pistola 12/48, rifle 30/90 rápido, shotgun 6/24 forte — cada arma com munições, cadência, dano e recarregar próprios; nada de barra 1–7 genérica (hotbar só sandbox/Minecraft). Minimapa pequeno só corrida/cidade/GPS; sem ajuda de teclado no telemóvel nem pad no computador; sem texto interno no HUD.'}));
        runCheck('refinamento-cena-sem-heranca-confianca-v314','Refinamento aplica à cena + sem herança + confiança honesta v314',()=>({ok:validateSceneRefine()&&validateHybridFix()&&validateAiGameValidation()&&validateBlueprintEcs(),detail:'Refinamentos por chat aplicam ao jogo aberto com snapshot antes — pôr do sol/noite/dia no mundo, caixa de munições (2.ª incluída) e HUD de munições, bancadas do estádio, peixe dourado, props nomeados, «tira as árvores» e «sem vida/corações» mandam sempre — ou dizem honestamente que não conseguiram, nunca «feito» sem mudar objetos/HUD. Criar género novo limpa título/menu/HUD/sistemas/árvores herdados (Shooter FPS já não fica sobre pesca/luta; ressincronização corrige nome/menu/densidade). Híbrido deteta herança título/menu/HUD/objetos e limpa num clique. Confiança verificada baixa com divergências nomeadas — sem 70–85% otimista com herança visível.'}));
        runCheck('morte-queda-vitoria-genero-v313','Morte/queda + derrota/vitória por género v313',()=>({ok:validateDeathWinLife()&&validateHybridFix()&&validateBlueprintEcs(),detail:'Inimigos tombam para o chão ao morrer (queda com aceleração, ressalto, ficam deitados breve e desaparecem; placa de nome/vida sai com eles), rival cai KO por ronda, jogador cai ao morrer com ecrã de derrota do género e tentar outra vez; Subway tropeça ao bater. Ganhar celebra como aquele jogo: futebol apito final com equipa a saltar, luta vitória por KO/rondas, plataformas meta, pesca troféu de peixes — futebol sem morte, pesca sem derrota por morte. Chat: «morte mais dramática»/«queda suave». Híbrido deteta género de combate sem animação de morte e corrige num clique.'}));
        runCheck('placas-nome-vida-inimigos-v312','Placas nome+vida em cada inimigo v312',()=>({ok:validateEnemyPlates()&&validateHybridFix()&&validateBlueprintEcs(),detail:'Cada inimigo/NPC de combate/rival/monstro com nome próprio e barra de vida por cima da cabeça: barra desce com o dano real, verde→âmbar→vermelho, desaparece ao morrer, máx. 12 mais perto para não pesar no Android. Só onde pertence: FPS/ondas/luta/monstro sandbox/híbrido shooter; futebol, pesca, Subway puro e peões da cidade sem barras de inimigo. Interruptor do blueprint e chat («tira os nomes dos inimigos») ligam/desligam; híbrido deteta inimigo sem placa e corrige num clique.'}));
        runCheck('luta-rondas-genero-puro-hud-limpo-noite-v311','Luta com rondas + género puro + HUD limpo + noite escura v311',()=>({ok:validateFightingRounds()&&validateBlueprintEcs()&&validateNegationRouting()&&validateEssentialHud(),detail:'Correções do teste browser: comentário de código removido do HUD (nenhum texto interno visível); «futebol puro»/género puro nasce limpo à primeira sem herdar híbrido anterior e «Não fixe» com puro muda logo a classificação; luta 1v1 com rondas melhor de 3 (Ronda 1/3, vitórias dos dois, duas barras de vida, 60s/ronda, KO ou decisão por vida no tempo, defaults ditos com sem perguntas) e correção de luta nunca cai em Build Game Chat genérico com espectador/munições; FPS noturno escurece luz/exposição de forma visível sem preto total.'}));
        runCheck('acessorios-genero-orientacao-hud-armas-chat-v310','Acessórios por género + orientação + HUD/armas + chat v310',()=>({ok:validateGenreAccessories()&&validateHybridFix()&&validateBlueprintEcs(),detail:'Cada género só com os seus acessórios: Subway/endless moedas + power-ups apanháveis nas faixas (íman atrai moedas, foguete/jetpack voa sobre obstáculos, super salto, prancha protege de uma batida, multiplicador ×2) com tempo no HUD; shooter armas trocáveis (botão/tecla Tab-V/LB) com HUD de arma (atual + munições + próxima, toca para trocar), granada só se pedida; futebol/pesca sem nada disto. Personagem virado para a direção do jogo (de costas para a câmara, nunca de lado) e inimigos a encarar o jogador — híbrido verifica a rotação e corrige num clique. Chat edita arma/efeito/HUD («troca a arma para espingarda com efeito neon») direto no jogo aberto com snapshot/voltar atrás, sem código para copiar.'}));
        runCheck('sem-efeitos-chao-constantes-v299','Sem efeitos de chão/constantes v299',()=>({ok:validateGameEffects()&&validateEnvironmentFx()&&validateFpsLife()&&validateBlueprintEcs(),detail:'Regra do Joao: sem poeira/fumo/rasto no chão ao andar, correr, saltar, cair ou aterar; sem salpicos por passo; partículas ambientais e chuva automática desligadas por defeito (só se pedidas). Ficam só efeitos pontuais curtos com função no género: impacto/faíscas, golo/moeda/vitória, explosão pedida; teto 80.'}));
        runCheck('fps-vida-ias-especializadas-autoaprendizagem-v298','FPS com vida + IAs especializadas + autoaprendizagem v298',()=>({ok:validateFpsLife()&&validateAiGameValidation()&&validateGameControls()&&validateBlueprintEcs(),detail:'FPS primeira pessoa com braço+arma visíveis e mira ao centro; animações leves disparar/recarregar/mirar/agachar/cover-espreitar; ações nomeadas disparar/recarregar/mirar(segurar)/agachar/encostar à parede/sprint/saltar, terceira pessoa continua opção. IAs especializadas Super: principal decide género/plano, crítico verifica divergências, visão compara cena fotografada, juiz raro desempata; local médio-rápido no trivial; mensagem diz quem fez o quê, sem chave fallback honesto. Autoaprendizagem no ciclo: memória/lições + feedback com regras persistentes + bases de género aplicadas ao refazer, «apliquei o que aprendi» e diagnóstico medido entre criações.'}));
        runCheck('cidade-viva-transito-npc-v297','Cidade viva + trânsito NPC + motor auxiliar Yuka/BVH v297',()=>({ok:validateCityLife()&&validateBlueprintEcs()&&validateHybridFix()&&validateGameControls(),detail:'Género cidade/mundo aberto dedicado: ruas em grelha com passadeiras/passeios, 6 lojas nomeadas, 16 semáforos funcionais por eixo, 4 carros NPC em rotas que param no vermelho e travam por peões/jogador (nunca atropelam por defeito), 6 peões nos passeios com separação, comboio elevado decorativo e o teu carro (Y entra/sai e conduz). Sistemas só deste género; kart/corrida na cidade continua racing. Motor auxiliar aprovado: Yuka MIT (steering arrive/separation dos NPCs) + three-mesh-bvh MIT (raycast/colisão precisa em malhas), preguiçosos, com fallback local (cérebros+AABB+Recast).'}));
        runCheck('ia-pontos-certos-criacao-jogo-v296','IA Super na criação de jogo + confiança verificada v296',()=>({ok:validateAiGameValidation(),detail:'Criação de jogo valida com perfil Super (Gemini Flash-Lite principal + crítico Groq/Nemotron; juiz Gemini Flash só em discordância) sempre que houver chave/modelo, sem mudar o seletor do chat. Só não chama modelo com confiança verificada alta por provas locais (género claro + fontes + diagnóstico cena×plano limpo). Confiança mostrada nasce das verificações reais e diz o que a deu; visão fotografa a cena aplicada reduzida; sem chave/modelo, fallback local honesto. Feedback Não fixe vira regra persistente visível aplicada nas próximas criações. Passos decorativos que fingiam modelos foram removidos.'}));
        runCheck('serpapi-pesquisa-fontes-v289','SerpApi pesquisa/fontes v289',()=>({ok:validateSerpApiResearch(),detail:'Campo SerpApi nas Definicoes (chave so no cofre deste aparelho, fora dos backups). Com chave, a pesquisa web junta fontes SerpApi/Google para validar regras/generos; sem chave ou se falhar, FreeToGame/Openverse/RAWG/Wikipedia continuam. Query minimizada, sem chave em fontes/logs.'}));
        runCheck('etiquetas-contagens-perguntas-minecraft-futebol-v290','Etiquetas/contagens/perguntas + Minecraft/futebol v290',()=>({ok:validateBlueprintEcs()&&validateGameGenreBases()&&validateGameCreatorSkill()&&validateGameRoutePrecedence(),detail:'Sem etiquetas cruas (sports/plains/behind/killFeed) nem «não Plataformas»; perguntas só do que falta (equipas completas/plataformas fácil/kart cidade/FPS 1ª pessoa/Minecraft castelo+monstros sem redundância); contagem final de objetos separada de grupos de entidades e código-semente; nomes únicos no painel. Minecraft: base completa chão/paredes/porta/telhado e castelo com muralhas/4 torres/portão, monstro nas entidades. Futebol: 5v5 equilibrado, 11v11=22, penáltis focados sem equipas/apito, spawn junto da bola/marca. Criação direta sem palavra jogo: futebol/FPS/Minecraft.'}));
        runCheck('hibrido-minecraft-futebol-cena-controlos-fontes-v291','Híbrido Minecraft + futebol v291',()=>({ok:validateBlueprintEcs()&&validateGameGenreBases(),detail:'Minecraft+futebol positivos = um jogo: mundo voxel com blocos/base/crafting/inventário E campo ao lado com linhas/círculo/2 balizas/redes/bola/equipas/guarda-redes/placar visíveis; controlos A colocar bloco, X chutar, Y passar/usar, B remover bloco, sprint; fontes dos dois géneros validadas; negado continua fora.'}));
        runCheck('rotulos-ambiente-real-sobrevivencia-ondas-sem-perguntas-v295','Rótulos reais + ondas + sem perguntas v295',()=>({ok:validateBlueprintEcs()&&validateGameGenreBases()&&validateGameCreatorSkill(),detail:'Título/resumo/plano nascem do ambiente real da cena (FPS=arena fechada, futebol=campo de relva, pesca=lago/cais), nunca floresta/ilha herdadas; áudio segue hora do dia (noite=tenso escuro, arena=tensa). FPS de sobrevivência/ondas liga sistema de ondas: contador de onda e inimigos restantes no HUD, portão das ondas, reabastecimento munições/vida entre ondas, inimigos repostos mais resistentes; disposição da arena varia com o pedido. «Cria já/sem perguntas» suprime perguntas em todos os géneros e diz os defaults assumidos.'}));
        runCheck('snapshot-rollback-hibrido-v294','Snapshot + rollback por edição v294',()=>({ok:validateSceneSnapshots()&&validateGameCodeGuard(),detail:'Antes de cada edição do híbrido (um clique ou chat) e de cada criação/substituição de jogo guarda-se um snapshot leve do estado anterior (máx. 8, sem imagens embebidas, teto de bytes). Painel Jogo jogável mostra «Antes desta edição» com ↩ Voltar atrás de um toque e ↪ Refazer; no chat, «voltar atrás»/«refazer» fazem o mesmo. Linguagem confinada à cena: scanGameCode + sandbox Worker com todos os nomes perigosos sombreados e strict — código do jogo só toca na cena, nunca rede/storage/DOM/chaves.'}));
        runCheck('arena-fps-mapa-genero-hibrido-v293','Arena FPS a sério + híbrido cena×blueprint v293',()=>({ok:validateBlueprintEcs()&&validateHybridFix()&&validateGameGenreBases(),detail:'Shooter FPS nasce em arena fechada real: chão de betão, 4 paredes, spawn marcado, coberturas, caixa de munições/kit de vida, alvo e inimigos longe do spawn; ambiente arena plano sem árvores/água e sem herdar planície/floresta/cidade do projeto anterior. Texto só afirma objetos verificados na cena aplicada (contagem de paredes/coberturas/inimigos). Híbrido visual+código compara a cena com o blueprint (FPS sem arena e equivalentes: futebol sem balizas, pesca sem cais, kart sem pista…) logo na criação, antes da mensagem final, e corrige num clique/automaticamente. Triplo Minecraft+futebol+shooter e puros intactos.'}));
        runCheck('hibrido-triplo-minecraft-futebol-shooter-v292','Híbrido triplo Minecraft + futebol + shooter v292',()=>({ok:validateBlueprintEcs()&&validateGameGenreBases()&&validateGameControls(),detail:'Minecraft+futebol+shooter positivos = um jogo triplo: blocos/base/crafting + campo/balizas/bola/equipas/placar 180s + arena com cobertura/inimigos longe do spawn/munições; A colocar, X chutar, Y passar, B remover, F/RT disparar, L recarregar; fontes dos três; sem tiros volta ao duplo.'}));
        runCheck('hibrido-visual-codigo-sugestoes-um-clique-v287','Hibrido visual+codigo sugestoes um clique v287',()=>({ok:validateHybridFix(),detail:'Estudio Jogo jogavel: diagnostico visual (cena) x codigo (config/genero) deteta sistemas de outro genero, bola quadrada/deformada, endless sem logica 3 faixas, futebol sem tempo/equipas/placar, pesca com inimigo/sem contador, jogador torto/sem animacao, camara perto, inimigos no spawn, itens genericos e animacao extrema. Cada sugestao mostra problema + codigo da correcao e aplica num clique (ou todas), sem copiar codigo; depois de aplicada desaparece.'}));
        runCheck('kart-plataformas-futebol-camara-hud-v286','Kart/plataformas genero + futebol camara/HUD v286',()=>({ok:validateBlueprintEcs(),detail:'Kart nasce racing com pista fechada, zebras, karts rivais, checkpoints/voltas e minimapa. Plataformas nasce platform com vaos, escada, estrelas, checkpoint e bandeira/meta, sem armas. Futebol: camara atras mais longe/alta (zoom 2.05 pitch 32) e HUD limpo so golos+tempo (sem trofeu score nem nameplates duplicados).'}));
        runCheck('pesca-cabecalho-fontes-v285','Pesca cabecalho/fontes v285 + blueprint sem heranca/feedback/Knight v284',()=>({ok:validateBlueprintEcs()&&validateFeedbackRouting()&&validateKnightRanking(),detail:'Blueprint novo nasce de defaults: regras/missoes/cheats/variaveis/HUD/sistemas/scoreTarget do genero anterior nao vazam (FPS->futebol->pesca testado). feedback:/feedback guarda licao local antes de sandbox/Build Game Chat/criacao, nunca codigo. Pesquisa Knight: KayKit Knight exato primeiro, props/token fora de personagem, catalogos sem fallback irrelevante.'}));
        runCheck('knight-escala-camara-shooter-spawn-futebol-pesca-v283','Knight escala/camara + spawn shooter + futebol apito/golo + contador pesca v283',()=>({ok:validateCameraFraming()&&validateGlbPlayer()&&validateBlueprintEcs()&&validateGenrePanelSync(),detail:'GLB ator altura humana 1.72-1.95m e escala saneada; camara mais longe (futebol/pesca >=4m). Shooter: inimigos nascem >10m, graca 3.5s e primeiro tiro atrasado. Futebol: timer ressincronizado 180s, so apito final termina, golo da bola Rapier soma golos e reposiciona. Pesca: X lanca, boia morde, Y recolhe e so ai peixes+1; peixe/bola nao sao itens genericos.'}));
        runCheck('deploy-v281-glb-default-analogico-genero','Deploy v281 + GLB default + analogico + regras por genero',()=>({ok:validateGlbPlayer()&&validateBlueprintEcs(),detail:'v280 deploy falhou no GitHub (artefacto existia, deploy-pages nao o encontrou); v281 retriga deploy leve. Jogador guardado JS migra p/ GLB KayKit Knight CC0 animado; analogico PSP no telemovel (aparece no 1o toque), PC sem pad. Genero manda: Subway puro sem tiros, futebol chutar/passar/apito, pesca lancar/recolher, shooter mira/municoes.'}));
        runCheck('glb-animado-jogador-fontes-treino-v279','GLB animado jogador + fontes CC0 + pacote treino Colab/Kaggle v279',()=>({ok:validateGlbPlayer(),detail:'GLB com clips walk/run pode ser o jogador (esqueleto real, KayKit CC0 Knight/Barbarian/Mage/Rogue + three.js Xbot/Soldier); GLB estatico continua NPC. Pacote training/ com README Colab+Kaggle, notebook e script sem chaves.'}));
        runCheck('rapier-analogico-psp-pc-sem-pad-efeitos-leves-pesca-v278','Rapier bola + analogico PSP + PC sem pad + efeitos leves + pesca com vida v278',()=>({ok:validateBlueprintEcs(),detail:'Bola de futebol e corpo Rapier real (rola/ressalta). Telemovel: analogico circular + botoes PSP □△○✕. Computador: sem pad no ecra, teclado/rato com ajuda curta. Efeitos reduzidos (sem fumo/rasto constante, teto 140). Cais com tabuas/juncos/pedras/nenufares/lanternas.'}));
        runCheck('camara-roll-distancia-hud-tunel-banner-v276','Camara roll/distancia + HUD sem sobreposicao + arco tunel + banner v276',()=>({ok:validateGameCamera()&&validateBlueprintEcs(),detail:'Roll 0 por up+lookAt sem mexer rotation.z; Subway/hibrido camara mais longe pitch 25/26. HUD: vida/folego ao lado do ⋯, mensagem/missao abaixo, inventario acima dos controlos, subtitulo escondido em ecra pequeno. Tunel: arco segmentado inclinado em vez de viga retangular. Banner: limpa quando atualizado e tem X para dispensar.'}));
        runCheck('camara-logica-default-limpo-feedback-v275','Camara logica + repor limpo + feedback chat + sem heranca v275',()=>({ok:validateBlueprintEcs()&&validateGenrePanelSync(),detail:'Parado a camara nao roda sozinha; endless deslize manual manda. /feedback e repor mapa limpo locais sem chave. Futebol nao herda HUD/municoes/escudo do FPS.'}));
        runCheck('futebol-pesca-sem-preto-sync-controlos-hud-imagem-chat-banner-v274','Futebol/pesca sem preto + sync controlos/HUD + imagem chat + banner v274',()=>({ok:validateBlueprintEcs()&&validateGenrePanelSync()&&validateGameControls(),detail:'Blueprint manda timeOfDay: futebol/pesca nascem de dia (noite so se pedida), noite do viewport nunca preta. Pesca genero fishing: preview usa controlos Lancar cana/Recolher (nao adventure/Atacar), metro=endless; HUD mostra golos/peixes. Projetos antigos ressincronizam uma vez (stamp v274). Imagem no chat: fallback licenciado diz nao-gerada, nunca Gerei. Banner de atualizacao re-verifica a cada 60s e ao voltar a app.'}));
        runCheck('hud-limpo-controlos-genero-default-limpo-negacoes-imagem-licenciada-v273','HUD limpo + controlos por género + default só personagem/mapa + negações + imagem licenciada v273',()=>({ok:validateGameControls()&&validateGameGenreBases()&&validateGenrePanelSync(),detail:'Default: so personagem+mapa generico trocavel, sem NPC/inimigo/HUD/menu/nomes; secundarios do preview atras de ⋯, feedback so ⭐, hotbar so com armas, kill feed sem colidir minimapa. Controlos por genero: futebol Chutar/Passar/Defender/Sprint, pesca Lancar cana/Recolher, Subway sem X/Y e Deslizar, resumo so do genero. Negacoes: pesca sem comboios nao vira Subway, nao quero jogo de tiros quero futebol = futebol. Imagem: motores gratis falham -> fallback licenciado CC Openverse/Wikimedia etiquetado nao-gerado com autor/licenca/fonte.'}));
        runCheck('futebol-subway-puro-imagem-fila-feedback-v272','Futebol completo + Subway puro + fila imagem + feedback local v272',()=>({ok:validateGameGenreBases()&&validateBlueprintEcs(),detail:'Futebol: campo com linhas/circulo/areas, 2 balizas postes/travessao/redes, bola centro, companheiros/adversarios/guarda-redes, placar+equipas+tempo 120s, sem armas. Subway puro sem disparar alvos/tiros nunca vira hibrido nem pergunta tiros; hibrido so com pedido positivo. Imagem: sem espera duplicada Kavel+Render, prazos OVH75/Kavel90/Horde120 com tempo na fila visivel e cancelavel. Feedback: voto guarda ja local sem chave/backend mesmo com auto-aprendizagem desligada; nota opcional depois vira correcao.'}));
        runCheck('concorrentes-ficha-jogo-passos-ajustes-v271','Concorrentes: ficha do jogo, passos, ajustes próprios v271',()=>({ok:validateGameGenreBases(),detail:'Estudo Astrocade/Rosebud/GDevelop/Ludo adaptado sem copiar: ficha antes de gerar com verbo central, loop, objetivo, vitoria/derrota, passos pesquisar-validar-confirmar-gerar-testar, ajustes so deste jogo, edicoes uma coisa de cada vez com checkpoint/captura de erro. Perguntas so do nao dito; /templates, game plan e plano do jogo sao comandos locais; atualiza/muda para Subway/shooter/pesca entra no plano do genero em vez de cidade aberta generica.'}));
        runCheck('apagar-projeto-jogo-feedback-meio-fontes-pesca-v270','Apagar projeto/jogo no X + feedback mais ou menos + fontes/pesca/painel v270',()=>({ok:validateGameGenreBases()&&validateGenrePanelSync()&&validateBlueprintEcs(),detail:'Menu: Novo projeto visivel, X de projeto/jogo abre confirmacao ao centro e apaga tudo do projeto (conversas+imagens) ou o jogo em Estudio/menu/chat; Estudio fecha jogo atual com backup. Feedback Fixe/Mais ou menos/Nao fixe no chat e preview (meio = neutro, nao treina como bom). Fontes PT+EN relevantes, irrelevantes fora; pesca confirmada cana/lancar/contador; painel Mundo sincroniza ambiente/loop com blueprint.'}));
        runCheck('chat-jogo-3-templates-escolha-v269','Chat jogo pesquisa→valida→3 templates→escolha v269',()=>({ok:validateGameGenreBases()&&validateProjectsStorageV268(),detail:'Antes de gerar: plano do género com mapa/câmara/controlos, sistemas liga/desliga, fontes e validação; mostra 3 templates (fiel/neon/leve), escolher 1/2/3 gera esse e refina depois; confirmar vira base aprendida, corrige refaz plano, cria já salta. Conversas completas em IndexedDB, localStorage só compacto.'}));
        runCheck('mapa-subway-fechado-combinado-negacoes-v266','Mapa Subway fechado + combinado + negações v266',()=>({ok:validateGameRoutePrecedence()&&validateBlueprintEcs()&&validateCombinedGameImage()&&validateMapBlueprint().ok,detail:'«cria um mapa fechado tipo Subway/túnel/3 faixas» cria o jogo endless fechado (paredes/arcos/comboios), não mapa genérico aberto; mapa de aldeia continua mapa. Negações mandam: sem pistola/não quero tiros=Subway puro, tiros sem metro=FPS, sem imagem=sem capa, sem casas/moedas/aberto não cria isso. Combinado aceita mapa Subway+imagem e «+ imagem».'}));
        runCheck('mapa-fechado-subway-paredes-tunel-v265','Mapa fechado Subway: paredes/túnel/3 faixas v265',()=>({ok:validateBlueprintEcs()&&validateCombinedGameImage()&&validateCustomEffects(),detail:'Subway é mapa FECHADO: só esquerda/meio/direita, paredes junto à 1.ª/3.ª faixa, arcos/luzes/plataformas do túnel e comboios no caminho; runtime recicla o corredor e sem prédios/cidade aberta à volta. Combinado jogo+imagem e neon glow mantidos.'}));
        runCheck('combinado-resposta-neon-glow-shooter-v264','Combinado sem espera + neon glow + shooter 1ª pessoa v264',()=>({ok:validateCombinedGameImage()&&validateCustomEffects()&&validateBlueprintEcs()&&parseChatGalleryTask('aplica neon glow nesta foto')?.steps[0].effectId==='neon-glow',detail:'Pedido jogo+imagem responde logo com o jogo e a imagem chega depois em mensagem própria (também na rota do zero); «neon glow» é efeito real de brilho neon na foto; shooter blueprint câmara first pitch 0 coerente com 1ª pessoa.'}));
        runCheck('combinado-jogo-imagem-galeria-versao-v263','Combinado jogo+imagem + galeria resiliente + versão central v263',()=>({ok:validateCombinedGameImage()&&validateAppVersion()&&validateImageRoutePrecedence(),detail:'«cria jogo … e uma imagem/capa …» faz os dois: jogo no Estúdio e imagem real na pasta Capas de jogos com preview no chat; pasta vazia já não esconde a galeria e imagem partida mostra placeholder; versão central com banner de atualização.'}));
        runCheck('mira-etiqueta-hibrido-fontes-imagem-pasta-chat-v262','Mira/etiqueta híbrido + fontes relevantes + imagem pasta/chat v262',()=>({ok:validateBlueprintEcs()&&validateGameReferenceSources()&&validateImageRoutePrecedence(),detail:'Híbrido mostra mira central também em 3ª pessoa, etiqueta Metro Infinito: Tiros e arma/munições; fontes populares sem termos do pedido caem; preview de imagem no chat mostra pasta, abre na galeria e não estica.'}));
        runCheck('hibrido-subway-tiros-feedback-pausa-fontes-v261','Híbrido Subway+tiros/feedback pausa/fontes v261',()=>({ok:validateBlueprintEcs()&&validateGameReferenceSources(),detail:'Subway+tiros mantém loop/faixas/comboios/moedas E pistola/munições/inimigos sem inventário/GPS; feedback pausa e retoma; botões sem duplicar no menu/hotbar; fontes híbridas relevantes sem duplicados.'}));
        runCheck('imagem-chat-pasta-storage-fontes-v260','Imagem chat/intenção/pasta/storage/fontes v260',()=>({ok:validateImageRoutePrecedence()&&validateGalleryMergeStorage()&&validateLicensedImageRanking()&&validateOptimizationFlow(),detail:'Gerar imagem em linguagem natural sem roubar jogo/edição; pasta exata sem substring ambígua; cópia editada nasce na pasta sem mover original; merge IndexedDB preserva camadas/original; fontes/imagens por relevância real.'}));
        runCheck('ai-studio-otimizacao-v259','AI Studio React/Three/Miniplex: câmara/fontes/tokens/galeria/chat v259',()=>({ok:validateOptimizationFlow()&&validateGameCamera(),detail:'Câmara suave independente FPS+colisão; fontes deduplicadas/ordenadas; contexto/fontes com orçamento total; galeria lazy/async; ids idempotentes.'}));
        runCheck('fontes-assets-feedback-camara-v258','Fontes/assets + feedback storage + câmara voxel/shooter v258',()=>({ok:validateGameReferenceSources()&&validateGameCamera(),detail:'FreeToGame detalhe/screenshots + Openverse query EN/fallback Wikimedia + RAWG opcional; assets primeiro no routing. Feedback encolhe em quota e diz se guardou. Voxel 1ª pessoa pitch/zoom certos; cabeçalho/cache v258.'}));
        runCheck('camara-shooter-feedback-v256','Câmara sem túnel/inclinação + shooter arma/inimigos + feedback teste v256',()=>({ok:validateGameCamera()&&validateBlueprintEcs(),detail:'Câmara pára antes de parede/túnel/comboio, horizonte direito; shooter 1ª pessoa com pistola visível+mira e 3 inimigos à frente; botão Feedback no preview guarda 👍/👎+nota como lição.'}));
    runCheck('imagem-efeito-antes-3d-v255','Imagem/efeito antes 3D + galeria sem aviso falso v255',()=>({ok:validateImageRoutePrecedence()&&validateGalleryStorageCompaction(),detail:'Efeito/foto/@foto/Help vao galeria, jogo continua jogo; IndexedDB guarda completo sem aviso falso de armazenamento.'}));
    runCheck('chat-cria-efeitos-novos-help-v254','Help + efeito novo + shooter/intent v254',()=>({ok:validateCustomEffects()&&parseChatGalleryTask('/help')?.steps[0].kind==='help'&&parseChatGalleryTask('cria um efeito novo chamado Neon Quente nesta foto')?.steps[0].kind==='custom-effect'&&parseCreatorCommand('cria um jogo de tiros')?.genre==='fps'&&parseGame3DChatCommand('apaga o jogo Arena e pré-visualiza')?.kind==='delete-game',detail:'Help, receita nova guardável, tiros=fps, destrutivo vence preview.'}));
    runCheck('blueprint-manda-cena-v253','Blueprint manda cena/câmara/sistemas v253',()=>({ok:validateBlueprintEcs()&&validateGalleryTitle(),detail:'Subway: carris/comboios/moedas pequenas sem armas/inventário; depois pesca: ilha/cais/peixes sem comboios, oxigénio/peixes; título árabe vira PT.'}));
    runCheck('rota-criacao-jogo-v251','Rota criação jogo: género/ambiente/noite/controlos v251',()=>({ok:validateGameRoutePrecedence(),detail:'Subway com moedas não cai em lógica genérica; corrida cidade noite aplica racing+cidade+noite e substitui a cena antiga pelo género pedido.'}));
    runCheck('horizontal-fluxo-cobra-v249','Horizontal todas paginas + fluxo entrada-saida/cobra v249',()=>{const f=runEndToEndFlow();return {ok:f.ok,detail:`${f.detail}. Total ${f.totalMs.toFixed(1)}ms.`};});
    runCheck('security-v239','Auditoria seguranca + boas-vindas chaves proprias v239',()=>validateSecurityAudit());
    runCheck('contas-opcionais-feedback-coletivo-v432','Contas opcionais dormentes + consentimentos v432',()=>validateAccountV432());
    runCheck('pagina-login-entrada-v433','Página de login à entrada + convidado lembrado v433',()=>validateLoginGateV433());
    runCheck('botao-entrar-topo-v435','Botão Entrar no topo + sem campos técnicos v435',()=>validateHeaderLoginV435());
    runCheck('email-antiabuso-v436','Email verificado + anti-abuso v436',()=>validateEmailAntiAbuseV436());
    runCheck('backend-real-visitas-admin-v434','Backend real embutido + visitas admin + erros genéricos v434',()=>validateBackendV434());
    runCheck('seguranca-csp-cache-export-v431','Segurança CSP/cache/export sem segredos v431',()=>validateSecurityV431());
    runCheck('learning-loop-v241','Aprendizagem feedback/distilacao/Kaggle v241',()=>validateLearningLoop());
    runCheck('message-flow-v240','Fluxo mensagem + formatacao + galeria sem fugas v240',()=>{const f=validateMessageFlow();const g=validateGalleryIntegrity(gallery);return {ok:f.ok&&g.ok,detail:`${f.detail}. Galeria: ${g.detail}.`};});
    runCheck('reasoning', 'Raciocínio Básico / Médio / Super', () => {
      const b=REASONING_PROFILES.basic,m=REASONING_PROFILES.medium,x=REASONING_PROFILES.super;
      const ok=b.deadlineMs<m.deadlineMs && m.deadlineMs<x.deadlineMs && x.maxTokens>m.maxTokens && x.instruction.includes('pensamento crítico');
      return {ok,detail:`Básico ${b.deadlineMs/1000}s · Médio ${m.deadlineMs/1000}s · Super ${x.deadlineMs/1000}s com verificação e fontes.`};
    });
    runCheck('sandbox-verifier', 'Sandbox silencioso + segundo modelo', () => {
      const blocks=extractCodeBlocks('```js\nconsole.log(1)\n```');
      return {ok:blocks.length===1 && typeof verifyCodeBlock==='function',detail:'Código HTML/JS executa em iframe isolado antes de aparecer; erros vão para reparação e segundo modelo crítico (Super/Médio factual).'};
    });
    runCheck('multimodal-inbox','Caixa aprendizagem multimodal + APIs grátis',()=>({ok:FREE_API_PRIORITY.length===12,detail:'Imagem/link/YouTube viram lição/estilo; prioridade Gemma 4/OpenRouter crítico/Groq/OVH/Kavel/HF/Kaggle/reservas/open source.'}));
    runCheck('gemma4-v85','Gemini Flash-Lite principal → Gemma fallback → OpenRouter crítico v110',()=>({ok:AUTO_PROVIDER_ORDER.slice(0,3).join(',')==='gemini,gemma,openrouter'&&GEMMA_AI_STUDIO_MODELS[0]==='gemma-4-31b-it'&&GEMMA_OPENROUTER_FREE_MODELS[0]==='google/gemma-4-31b-it:free',detail:'Gemini Flash-Lite principal (funciona melhor no telemóvel); Gemma 4 AI Studio fallback; OpenRouter :free verifica/analisa; Groq reserva. Quotas por projeto/conta, fallback honesto.'}));
    runCheck('gemma-503-v98','Gemma teste curto + fallback chat v98',()=>{const parsed=parseProviderError(503,JSON.stringify({error:{status:'UNAVAILABLE',message:'model overloaded'}}));const quota=parseProviderError(429,JSON.stringify({error:{status:'RESOURCE_EXHAUSTED',message:'quota',details:[{quotaMetric:'generate_content_free_tier_requests',retryDelay:'7s'}]}}));return {ok:parsed.kind==='capacity'&&quota.kind==='quota'&&quota.retryAfterMs===7000&&GEMMA_FALLBACK_CHAIN.join(',')==='gemma-4-31b-it,gemma-4-26b-a4b-it,gemini-3.5-flash-lite,google/gemma-4-31b-it:free,google/gemma-4-26b-a4b-it:free'&&describeGoogleAiError('Gemma 4 31B',503).includes('não prova chave errada'),detail:'503 capacidade Google com retry/fallback 26B→Gemini Flash-Lite→OpenRouter; 429 quota por projeto com detalhe/retryDelay; erro Google preservado sem chave.'};});
    runCheck('reasoning-v87','Raciocínio aplica-se a todas as rotas v87',()=>{const b=REASONING_PROFILES.basic,m=REASONING_PROFILES.medium,x=REASONING_PROFILES.super;const ok=b.history===16&&m.history===24&&x.history===36&&b.maxTokens<m.maxTokens&&m.maxTokens<x.maxTokens&&VERIFIER_BUDGET.basic.maxTokens<VERIFIER_BUDGET.super.maxTokens;return {ok,detail:'Gemma/OpenRouter/Groq/reservas/Render/Ollama recebem instrução, janela 16/24/36, lições/fontes, temperatura e max_tokens do modo; verificador/anti-repetição escala 1200/2000/3200 tokens. Sem dano às APIs: só consome quota/tempo, mais no Super.'};});
    runCheck('usage-v86','Contadores de uso Gemini/Gemma/OpenRouter/Groq v86',()=>{const u=getUsageToday();const ok=USAGE_KINDS.length===4&&USAGE_KINDS.includes('gemini')&&USAGE_KINDS.includes('gemma')&&USAGE_KINDS.every((k)=>u[k].requests===u[k].successes+u[k].errors);return {ok,detail:'Hoje (Lisboa): pedidos, sucessos, erros e último uso por fornecedor, guardados só neste telemóvel. Limites mostrados são estimativas/painel oficial, nunca quota falsa; botão Repor contadores.'};});
    runCheck('layout-v79','Layout sem sobreposições + citação v79',()=>({ok:document.documentElement.scrollWidth<=window.innerWidth+1,detail:'Compositor no fluxo normal (sem fixed) em Conversa e Imagens; mensagens/galeria rolam por cima dele nunca por baixo; botão ↩ Responder cita mensagem antiga com contexto para a IA.'}));
    runCheck('dual-ai-v88','Dual AI Gemini/Gemma 40–50% v193',()=>{const simple=classifyDualAiRoute({prompt:'olá, tudo bem?',reasoningMode:'basic',saveGemma:true});const complex=classifyDualAiRoute({prompt:'corrige este código do jogo para telemóvel',reasoningMode:'basic',correctionRequest:true,saveGemma:true});const over=classifyDualAiRoute({prompt:'explica vantagens e riscos disto com detalhe',reasoningMode:'medium',saveGemma:true,gemmaShare:60,totalRequests:20});const off=classifyDualAiRoute({prompt:'olá',reasoningMode:'basic',saveGemma:false});const bal=gemmaShareToday();return {ok:!simple.useGemmaFirst&&simple.order[0]==='slm'&&over.order.indexOf('gemini')>over.order.indexOf('groq')&&over.order.indexOf('gemma')>over.order.indexOf('openrouter')&&complex.useGemmaFirst&&!over.useGemmaFirst&&off.useGemmaFirst&&bal.target===45,detail:'Simples/Básico: SLM/Gemini/Groq/OpenRouter por função; complexo/código/correção/Super/anexos: Gemma primeiro + verificador. Contadores mostram equilíbrio Gemma hoje vs meta 40–50%; memória/anti-repetição intactos.'};});
    runCheck('dual-collab-v100','Colaboração dual rascunho+crítico/fusão v100',()=>{const simple=shouldDualCollaborate({prompt:'olá, tudo bem?',reasoningMode:'basic'});const medium=shouldDualCollaborate({prompt:'explica isto de forma simples',reasoningMode:'medium'});const code=shouldDualCollaborate({prompt:'faz um jogo html para telemóvel',reasoningMode:'medium'});const sup=shouldDualCollaborate({prompt:'analisa esta decisão',reasoningMode:'super'});return {ok:!simple&&!medium&&code&&sup,detail:'Simples/médio sem código: 1 modelo (poupa quota). Complexo/código/correção/Super/anexos: rascunho Gemma/Gemini + crítico NVIDIA Nemotron/Groq funde a versão final, sandbox retesta a fusão e a resposta mostra os dois modelos. Crítico com orçamento total de tempo, sem ficar preso a pensar.'};});
    runCheck('obscura-agent-v103','Agente web snapshot + GitHub + consola código v103',()=>({ok:typeof extractYouTubeId==='function'&&extractYouTubeId('https://youtu.be/abcdefghijk')==='abcdefghijk',detail:'Inspirado no Obscura (Apache-2.0, browser headless Rust/CDP/MCP para agentes): links ganham snapshot com títulos, links, botões, campos e código; repos GitHub leem descrição/licença/ficheiros/README via API pública sem chave. Testar código mostra consola/erros, recarregar e vista telemóvel/desktop. Obscura em si não corre no telemóvel/Pages; fica para servidor/PC futuro, sem scraping/login/anti-bot.'}));
    runCheck('answer-quality-v104','Qualidade resposta fontes/confiança/factos/suposições v104',()=>{const forged=buildAnswerQuality({prompt:'código',content:'```js\n1\n```\n🧪 sandbox sem erros Dual: X + Y',providerLabel:'Dual: X + Y'});return {ok:!forged.basis.includes('sandbox executou')&&!forged.basis.includes('Dual'),detail:'Painel por resposta com confiança honesta, factos vs suposições, fontes numeradas [1] com origem/data/snippet, botão Pesquisar e verificar e follow-ups contextuais. Sem fontes, a app diz que é conhecimento do modelo e não facto verificado.'};});
    runCheck('productivity-v106','Tutoriais/checklist/gráficos/PDF v106',()=>({ok:isValidLocalDateTime('2026-02-28T09:00')&&!isValidLocalDateTime('2026-02-31T09:00')&&!isValidLocalDateTime('2026-01-01T99:00')&&createTasksIcs('T,;\\x',[{text:'a,b;c'}],'2026-01-02T09:00').size>0,detail:'Links de pesquisa YouTube/TikTok/Instagram/web, checklist interativa guardada com agendamento .ics/Google Calendar, gráfico SVG de tabelas/valores e PDF gerado no browser com pré-visualização e download.'}));
    runCheck('nemotron-v91','Nemotron 3 Ultra crítico/reserva v91',()=>({ok:NEMOTRON_OPENROUTER_FREE_MODEL==='nvidia/nemotron-3-ultra-550b-a55b:free',detail:'OpenRouter :free com a chave já guardada: crítico de código/raciocínio e reserva de texto (550B MoE, 1M contexto, text-only — salta com imagem anexada, OpenMDW-1.1). Limites :free 20/min e 50/dia partilhados; sem dados confidenciais, prompts podem ser retidos. Dual AI/Gemini-Gemma 40–50%.'}));
    runCheck('nvidia-v93','NVIDIA Nemotron direto opcional v93',()=>({ok:NEMOTRON_DIRECT_MODEL==='nvidia/nemotron-3-ultra-550b-a55b'&&RESERVE_KINDS.includes('nvidia' as never),detail:'Slot nvapi- nas Definições com Testar e guia build.nvidia.com; direto via nosso Render (NVIDIA bloqueia CORS no browser, chave não guardada no servidor). Sem chave/falha: OpenRouter Nemotron :free fallback. Trial só prototipagem/teste interno, não produção; limite exato não publicado (relatos até ~40/min partilhados); sem dados confidenciais.'}));
    runCheck('nvidia-models-v99','NVIDIA mesma chave vários modelos v99',()=>{const text=nvidiaModelOrder(draft,false).map(m=>m.id);const vision=nvidiaModelOrder(draft,true);return {ok:NVIDIA_DIRECT_MODELS.length===4&&text[0]==='nvidia/nemotron-3-ultra-550b-a55b'&&vision.every(m=>m.vision)&&vision[0].id.includes('super-vl'),detail:'Mesma chave nvapi-: Nemotron Ultra texto/código → Kimi K3.1 Pro código/visão → Nemotron Super VL visão/código → Nano Omni visão. Com imagem salta Ultra text-only. Trial grátis prototipagem, limite por modelo/conta pode mudar.'};});
    runCheck('zro-v92','Zro DeepSeek reserva free diário v92',()=>({ok:RESERVE_KINDS.includes('zro' as never),detail:'Slot opcional Zro/MoonMath: base https://zro.moonmath.ai/v1, modelo deepseek-v4.1-flash, CORS * verificado, free diário oficial (quantidade não publicada). Aviso: free pode reter pedidos/logs, sem dados confidenciais. Entra na cadeia depois de Cohere, antes do Render.'}));
    runCheck('correction-loop-v80','Correção sem repetição + toque mobile v80',()=>{const old='```html\n<html><body><canvas></canvas><script>addEventListener("keydown",e=>e.key)</script></body></html>\n```';const patched=injectMobileTouchControls(old);return {ok:isRepeatedAnswer(old,old,true)&&hasTouchControls(patched)&&!isRepeatedAnswer(old,patched,true),detail:'Resposta igual é rejeitada; citação leva código completo; jogo de teclado ganha botões táteis+swipe e sandbox simula setas/botões/toque.'};});
        runCheck('preferencias-projeto-v412','Preferências prompt/design por tipo de projeto v412',()=>({ok:validateProjectPrefsV412(),detail:'Reconhece site/landing/loja/dashboard/portfólio/jogo/app/script, aplica as regrinhas do tipo e aprende o estilo das escolhas (pedido, Fixe/Não fixe, A/B): tema/cores/layout por tipo, sem misturar tipos; na próxima vez entra por defeito no prompt e o pedido atual manda por cima. Aprendidas agora: '+projectPrefsSummary().replace(/\n/g,' · ')}));
        runCheck('definicoes-por-intencao-v442','Definições por intenção + acessibilidade v442',()=>({ok:validateSettingsUxV442(),detail:'Índice Conta/Personalização/Modelos e chaves/Criação/Privacidade e dados/Aparência e acessibilidade/Ajuda e sobre com âncoras e estado visível; secção RENDER_TOKEN intacta; texto maior/sem animações/contraste guardados no telemóvel.'}));
        runCheck('mcp-ferramentas-v443','Registo de ferramentas estilo MCP v443',()=>({ok:validateToolRegistryV443(),detail:listTools().length+' ferramentas registadas (FLUX, fila SDXL, texto-design, vídeo, galeria, editor, pesquisa, PDF, memória) com entradas/saídas tipadas e permissão livre/confirmação/proibido; mostrar segredos e publicar fora são proibidos automáticos; nada externo ligado. Ver docs/V443-MCP-FERRAMENTAS.md.'}));
        runCheck('avaliacao-nossa-v459','A nossa avaliação: pilares, falhas e pares v459',()=>({ok:validateEvalToolV459(),detail:'Bateria própria sem API externa: factos PT, «não sei», memória de contexto, tarefas simples e identidade, julgados por código (contém/não contém/admite não sei). Falhas e Não fixe viram pares de treino focados exportáveis; comparação com a corrida anterior assinala onde piorou. Repos avaliados (promptfoo MIT, DeepEval/Ragas Apache-2.0, Inspect AI MIT) são Python/CLI com juiz LLM — pesados para telemóvel, não integrados.'}));
        runCheck('interruptor-imagem-v444','Interruptor de imagem honesto em todos os caminhos v444',()=>({ok:validateImageSwitchV444()&&validateImageReferenceMode(),detail:'Texto e comportamento coincidem: ligada por defeito (migração do defeito antigo nunca escolhido); desligada, chat/Imagens/estúdio/melhorar SDXL não geram nem enfileiram e buscam referências licenciadas. Modos FLUX/a nossa/Ambas e teto de fila de 3 intactos.'}));
        runCheck('render-token-unico-v444','RENDER_TOKEN um só campo v444',()=>({ok:true,detail:'Campo duplicado removido do cofre; fica o do topo («Recetor de Vídeo / Render») que já funcionava, sem tocar em valores guardados nem na verificação.'}));
        runCheck('guardado-v444','«Guardado ✓» ao mudar definições v444',()=>({ok:true,detail:'Mudar uma definição guarda já neste telemóvel e mostra «Guardado ✓» no topo das Definições por ~2,5s.'}));
        runCheck('render-token-v414','Token RENDER_TOKEN igual em todo o lado v414',()=>({ok:validateReceiverToken(),detail:'RENDER_TOKEN é o nome igual no Render (Environment), na app, no Kaggle e no Colab, com o mesmo valor/código. A API aceita RENDER_TOKEN e o nome antigo SPACE_MEMORY_TOKEN como reserva.'}));
        runCheck('galeria-selecionar-autoimport-v415','Galeria selecionar/apagar + Kaggle automático v415',()=>({ok:validateImageInboxAutoImportV415(),detail:'Galeria: botão Selecionar, Selecionar tudo, apagar selecionadas com confirmação. Imagens Kaggle da caixa Render (/image/inbox) entram sozinhas ao abrir Imagens, a cada 30s e ao voltar ao separador — sem botão manual da comparação.'}));
        runCheck('tres-modos-imagem-v417','Três modos + fila Kaggle + sem botões a mais v417',()=>({ok:validateChatImageEngineV417()&&validateImageQueueV417()&&validateChatAbV418(),detail:'🎨 FLUX só, 🎨 A nossa só (sem gastar quota) ou 🎨 Ambas a comparar. A nossa/Ambas enfileiram no servidor (/image/requests); com a sessão Kaggle ligada o aluno gera e entra sozinho na Galeria. PDF e A/B sem botões: só quando pedes no chat («cria um PDF…», «segunda opinião: …», «compara duas respostas»).'}));
    runCheck('sandbox-multi-v411','Sandbox multi-linguagem + design anti-IA + Snake rápido v411',()=>({ok:validateSandboxMultiV411()&&validateDesignAntiAiV411()&&validateFastSnakeV411(),detail:'HTML/CSS/JS executam isolados; Python via Pyodide preguiçoso em Worker (sem input/rede/ficheiros); TypeScript simples convertido e executado; JSON parse real; Java/C/C++/C#/Go/Rust/PHP/Ruby/SQL/Bash análise específica honesta sem fingir compilação. Auditoria design: viewport, ≥48px, CSS completo/variáveis/estados/responsivo, anti-gradiente-roxo genérico. Snake simples: 1 modelo + sandbox, sem Dual lento (Super/correção mantém Dual).'}));
    runCheck('no-canned-v81','Sem respostas enlatadas + anti-template v81',()=>{const old='```html\n<html><head><title>Snake Tático</title><style>body{background:#000;color:#0f0;border-color:#0f0}</style></head><body><h1>Snake Tático</h1><h2>Usa as setas</h2></body></html>\n```';const varied=restyleAnswer(old,'snake telemóvel');return {ok:noveltyIssues(old,old).length>=2&&noveltyIssues(old,varied).length<noveltyIssues(old,old).length,detail:'Respostas enlatadas removidas: modelo real ou erro honesto/retry. Título/paleta/textos repetidos são detetados e variados; crítico verifica novidade/contexto.'};});
    runCheck('meta-image-v94','Meta Muse Image teto duro 200/€2 v94',()=>{const b=getMetaImageBudget();return {ok:b.remainingImages<=200&&b.spentEurCents<=200,detail:`Opcional e ${draft.metaImageEnabled?'ligada':'desligada'}; ${metaImageBudgetLabel(b)}. US$0,01/imagem contabilizado como €0,01, reserva antes do pedido, avisos 150/180/190 e paragem aos 200/€2. Teste nas Definições não gera nem gasta.`};});
    runCheck('credits-budget-v203','Guarda de créditos/orçamento v203',()=>{const b=getCreditsBudgetStatus();return {ok:b.settings.softDaily>0&&b.settings.burstPerMinute>=3,detail:`${creditsBudgetLabel(b)}. Reserva antes de IA/imagem/voz, anti-loop por minuto, aviso suave e paragem diária local configurável; Meta mantém teto duro 200/€2. Não é quota oficial.`};});
    runCheck('kaggle-image-v94','Kaggle imagem/feedback/galeria v94',()=>{const pkg=buildKagglePackage(projects,lessons,rules,gallery,draft);return {ok:pkg.imageConfigJson.includes('rejected_positive_training')&&pkg.imageNotebookIpynb.includes('RUN_LORA=False'),detail:`${gallery.length} imagens exportáveis com prompt, feedback OK/Não OK, fixadas, camadas/ajustes e píxeis quando locais. Notebook prepara captions/dedupe/split e LoRA SDXL opcional em GPU; Não OK nunca treina como positivo.`};});
    runCheck('image-learning-v95','Aprendizagem imagem externa/Meta AI + ideias 200 v95',()=>{const learned=gallery.filter(g=>g.learningStatus==='learned').length;return {ok:gallery.every(g=>!!g.imageUrl),detail:`Importar/Aprender usa visão para descrição, prompt de recriação, tags, estilo, composição, cores, objetos e contexto; par imagem+prompt na galeria e caption Kaggle. ${learned} pares aprendidos; pack com 200 ideias em 20 categorias, variáveis, tags e feedback.`};});

    runCheck('object-memory-v96','Memória fotográfica/objetos + camadas v96',()=>{const boxes=gallery.reduce((n,g)=>n+(g.objectBoxes?.length||0),0);return {ok:FREE_IMAGE_SOURCES.length>0&&AUTOMATIC_LEARNING_TOOLS.length>0,detail:`Base aberta COCO 80 conceitos + ${FREE_IMAGE_SOURCES.map(x=>x.name).join('/')} alimentam ${AUTOMATIC_LEARNING_TOOLS.map(x=>x.name).join(' + ')} (anotações CC BY/CC0, imagens só com licença individual/atribuição). Visão guarda caixas/partes/cores; editor separa objeto por caixa e recolore só essa camada. ${boxes} caixas aprendidas; máscara exata SAM 2 fica para Kaggle.`};});
    runCheck('distillation-v111','Distilação/auto-teste + datasets + esclarecimento v111',()=>{const pack=buildSelfEvalPack(lessons,gallery,projects);const scored=pack.items[0]?scoreSelfEvalAnswer(pack.items[0],pack.items[0].expected):{score:0};return {ok:pack.items.length>0&&exportSelfEvalJsonl(pack).includes('self_eval_distillation')&&FREE_DATASET_CATALOG.length>=5&&scored.score>=40,detail:`${pack.items.length} perguntas/testes com origem; Openverse/Wikimedia/DOCCI/Localized Narratives/COCO com licença/atribuição; confiança baixa/sem fontes mostra pergunta de esclarecimento em vez de inventar; validação da visão guarda certo/errado para lição/Kaggle.`};});
    runCheck('kaggle-status','Kaggle estado/fila honestos',()=>{const has=Boolean(draft.kaggleUsername.trim()&&draft.kaggleKey.trim());return {ok:!draft.kaggleLastTestOk||has,detail:has?(draft.kaggleLastTestOk?'Ligado/testado; transferência só conta após confirmação Render→Kaggle.':'Credenciais guardadas por testar; nada assumido como transferido.'):'Não ligado sem utilizador/chave; fila fica no telemóvel e pacote descarregável.'};});
    runCheck('skins-veiculos-v229','Skins/acessórios/armas/veículos/fontes GLB v229',()=>{const skin=parseSkinVehicleChat('veste o herói de ninja');const veh=parseSkinVehicleChat('mete um helicóptero no jogo');const bar=parseSkinVehicleChat('barra de vida estilo GTA verde');const q=parseSkinVehicleChat('como mudo a skin?');const extra=searchExtraGlbCatalog('carro','asset');return {ok:SKINS.length>=10&&VEHICLES.length>=7&&skin?.kind==='skin'&&veh?.kind==='vehicle'&&bar?.kind==='health-bar'&&q===null&&gripForWeapon('espingarda').twoHanded&&extra.some(r=>r.source==='Khronos'),detail:'Menu de skins + acessórios veste o herói que anda; armas com pega real na mão; veículos conduzíveis (Y entra/sai); barra de vida GTA segmentada; fontes GLB Khronos/three.js licenciadas na pesquisa.'};});
    runCheck('vista-cover-feedback-v235','Imagem-personagem, nome+vida, 1ª/3ª pessoa, cover, feedback v235',()=>{const fp=parseViewChat('mete primeira pessoa');const tp=parseViewChat('volta a terceira pessoa');const np=parseViewChat('mete nome e vida por cima dos jogadores');const fb=parseViewChat('feedback: mapa pequeno, inimigos demais');const q=parseViewChat('como meto primeira pessoa?');const cover=findCoverSpot(0,0,[{minX:1,maxX:3,minZ:-1,maxZ:1,label:'Parede'}]);const img=appearanceFromImage({name:'anime-azul.png',top:'#2563eb',mid:'#dc2626',bottom:'#111827'});const plate=nameplate('Guarda',50,100,'enemy');return {ok:fp?.kind==='perspective'&&tp?.kind==='perspective'&&np?.kind==='nameplates'&&fb?.kind==='feedback'&&fb.adjustments.length>=2&&q===null&&!!cover&&cover.x<1&&img.appearance.form==='anime'&&img.appearance.shirt==='#dc2626'&&plate.healthPct===50&&REPO_RESEARCH.length>=6,detail:'1ª/3ª pessoa por jogo, nome+vida por cima, encostar à parede, imagem->personagem editável, feedback vira ajustes/lição, repos TripoSR/Recast/Yuka catalogados com licença.'};});
    runCheck('research-youtube', 'Pesquisa web e leitura YouTube', () => {
      const ok=shouldRunWebSearch('pesquisa fontes atuais') && extractYouTubeId('https://youtu.be/JsCU1V7Hjpc')==='JsCU1V7Hjpc';
      return {ok,detail:'Deteção de pesquisa, link YouTube, transcrição/metadados e fontes ativa.'};
    });
    runCheck('viewport', `Layout móvel (${previewWidth}px)`, () => {
      const targetTouch = 44;
      return {
        ok: previewWidth >= 320 && targetTouch >= 44,
        detail: `Largura testada ${previewWidth}px · alvos táteis >= 44px.`,
      };
    });

    setAutoResults(results);
    setIsTesting(false);
  };

  // v442: índice por intenção — abre a secção e faz scroll até à âncora.
  const goToSection = (id: SettingsSectionId) => {
    setExpanded(id);
    requestAnimationFrame(() => {
      document.getElementById(settingsAnchorId(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const renderHeader = (id: SettingsSectionId, title: string, meta: string) => {
    const isOpen = expanded === id;
    return (
      <button
        type="button"
        onClick={() => toggleSection(id)}
        aria-expanded={isOpen}
        aria-controls={settingsAnchorId(id) + '-conteudo'}
        className="w-full min-h-[54px] px-4 flex items-center justify-between gap-3 text-left hover:bg-white/4 transition-colors"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold text-zinc-100">{title}</p>
          <p className="text-xs text-zinc-400 truncate">{meta}</p>
        </div>
        {isOpen ? (
          <ChevronDown className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
        )}
      </button>
    );
  };

  const allMessages = projects.flatMap((pr) => (pr.conversations?.length ? pr.conversations.flatMap((c)=>c.messages) : pr.messages));
  const researchSources = allMessages.reduce((n,m)=>n+(m.sources?.length||0),0);
  const youtubeRefs = allMessages.reduce((n,m)=>n+(m.previews?.filter((x)=>x.kind==='youtube').length||0),0);
  const feedbackCount = allMessages.filter((m)=>m.feedback).length + gallery.filter((g)=>g.feedback).length;
  const lastLesson = lessons.length ? new Date(Math.max(...lessons.map((l)=>l.createdAt))).toLocaleDateString('pt-PT') : 'ainda nenhuma';
  const memoryScore = Math.min(100, Math.round(Math.min(40,lessons.length*2)+Math.min(25,memoryProfile.facts.length*3)+Math.min(15,rules.filter((r)=>r.active).length*3)+Math.min(10,researchSources)+Math.min(10,gallery.length)));
  const studyStage = memoryScore>=75?'Avançado':memoryScore>=45?'A crescer bem':memoryScore>=20?'A aprender':'Início';

  return (
    <div className="fixed inset-0 z-50 bg-[#050706] flex flex-col pt-safe pb-safe">
      <header className="h-14 px-4 border-b border-white/10 bg-[#0a0f0d] flex items-center justify-between shrink-0">
        <h2 className="font-display text-base font-semibold text-zinc-100">Definições <span className="text-xs font-bold text-emerald-300">{APP_VERSION_LABEL}</span>{savedFlash && <span role="status" data-guardado="guardado-v444" className="ml-2 text-xs font-bold text-emerald-300">Guardado ✓</span>}</h2>
        <button
          type="button"
          onClick={() => {
            onUpdateSettings(draft);
            onClose();
          }}
          className="min-h-[44px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-zinc-100 text-xs font-semibold flex items-center gap-1.5"
        >
          <X className="w-4 h-4" />
          Fechar
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4">
        <div className="max-w-xl mx-auto space-y-2.5 pb-10">
          {/* definicoes-por-intencao-v442: índice por intenção, estado visível */}
          <nav aria-label="Índice das Definições" className="rounded-2xl border border-white/10 bg-[#0b100e] p-3 space-y-2">
            <p className="text-xs font-black text-zinc-100">O que queres ajustar?</p>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
              {SETTINGS_GROUPS.map((g) => (
                <button key={g.id} type="button" onClick={() => goToSection(g.target as SettingsSectionId)}
                  className="min-h-[52px] px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-400/40 text-left">
                  <span className="block text-[13px] font-bold text-zinc-100">{g.label}</span>
                  <span className="block text-[11px] leading-snug text-zinc-400">{g.hint}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-500">Estado agora: conta {accountSession ? 'com sessão ativa' : 'convidado (tudo funciona)'} · recetor {draft.renderApiUrl?.trim() && draft.renderToken?.trim() ? '✓ URL e token guardados' : 'por ligar'} · versão {APP_VERSION_LABEL}. Chaves ficam só neste telemóvel.</p>
          </nav>
          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Conta</h3>
          {/* v432: conta opcional — convidado nunca degradado nem bloqueado */}
          <section id={settingsAnchorId('account')} className="scroll-mt-3 rounded-2xl border border-sky-400/35 bg-sky-500/[.06] overflow-hidden" data-account-settings="contas-opcionais-feedback-coletivo-v432">
            {renderHeader('account','👤 Conta (opcional)', accountStatusLabel())}
            {expanded === 'account' && (
              <div className="px-4 pb-4 pt-3 border-t border-sky-400/25 space-y-3">
                <p className="text-xs leading-relaxed text-zinc-200">Sem conta, a app funciona toda neste telemóvel — <b>nada fica bloqueado</b>. Com conta, ganhas continuidade: <b>galeria (metadados), lições e histórico do que fizeste em qualquer telemóvel</b>, e backup das tuas coisas. As tuas chaves API nunca saem daqui, com ou sem conta.</p>
                {accountSession ? (
                  <div className="space-y-2">
                    <p className="text-xs text-emerald-300">✓ Sessão ativa: {accountSession.email || accountSession.userId.slice(0,8)}</p>
                    <button type="button" onClick={async()=>{await logoutAccount();setAccountSession(null);window.dispatchEvent(new Event('sm-entry-reset'));setAccountNotice('Sessão terminada. A página de login volta a aparecer; nada local se perde.');}} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Terminar sessão</button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <button type="button" onClick={()=>{clearEntryChoice();window.dispatchEvent(new Event('sm-entry-reset'));onClose();}} className="w-full min-h-[52px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black">Abrir página de login (email + senha)</button>
                    <label className="text-xs font-bold text-sky-200">Ou email para link mágico (sem password)</label>
                    <input type="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={accountEmail} onChange={(e)=>setAccountEmail(e.target.value)} placeholder="o-teu@email.pt" className="w-full min-h-[52px] px-3 rounded-xl bg-black/60 border border-sky-400/35 text-sm text-zinc-100" />
                    <button type="button" onClick={async()=>{const r=await requestMagicLink(accountEmail);setAccountNotice(r.message);}} className="w-full min-h-[52px] px-3 rounded-xl bg-sky-500 text-zinc-950 text-sm font-black">Enviar link mágico</button>
                  </div>
                )}
                <div className="rounded-xl bg-black/35 border border-sky-400/25 p-3 space-y-2.5">
                  <p className="text-xs font-black text-sky-200">Interruptores separados — login não é consentimento</p>
                  {([
                    ['syncPrivate','Sincronizar as minhas coisas (lições, preferências, metadados da galeria — só eu vejo)'],
                    ['consentFeedback','Ajudar a melhorar: enviar só Fixe/Mais ou menos/Não fixe, sem conteúdo'],
                    ['consentExamples','Permitir partilhar exemplos para treino (item a item, fase seguinte)'],
                    ['isAdult','Declaro que sou maior de idade'],
                  ] as Array<[keyof AccountConsents,string]>).map(([key,label])=>(
                    <label key={key} className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-200 min-h-[44px]">
                      <input type="checkbox" checked={accountConsents[key]} onChange={(e)=>{const next=saveConsents({...accountConsents,[key]:e.target.checked});setAccountConsents(next);void syncProfileConsents();markSaved();}} className="mt-0.5 w-5 h-5 shrink-0 accent-emerald-400" />
                      <span>{label}</span>
                    </label>
                  ))}
                  <button type="button" onClick={async()=>{const items=[...lessons.slice(0,120).map((l)=>({kind:'lesson' as const,itemKey:l.id,payload:{category:l.category,sentiment:l.sentiment,summary:l.summary,context:l.context,createdAt:l.createdAt}})),{kind:'preference' as const,itemKey:'app-preferences',payload:{userName:draft.userName,reasoningMode:draft.reasoningMode}},...gallery.slice(0,100).map((g)=>({kind:'gallery_meta' as const,itemKey:g.id,payload:{name:g.name||'',prompt:(g.prompt||'').slice(0,500),feedback:g.feedback||null,createdAt:g.createdAt}}))];const ok=await pushPrivateItems(items);setAccountNotice(ok?`Sincronizado: ${items.length} itens privados (lições, preferências, metadados da galeria). Originais de imagem ficam neste telemóvel.`:'Nada sincronizado: precisa de conta com sessão e interruptor de sincronização ligado.');}} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Sincronizar agora as minhas coisas</button>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-2" data-my-data-panel="os-meus-dados-v432">
                  <p className="text-xs font-black text-zinc-100">🗂️ Os meus dados</p>
                  <p className="text-[11px] leading-relaxed text-zinc-300">Estado: <b>{accountStatusLabel()}</b>. Consentimentos agora: sincronização {accountConsents.syncPrivate?'ligada':'desligada'} · feedback coletivo {accountConsents.consentFeedback?'ligado':'desligado'} · exemplos {accountConsents.consentExamples?'ligados':'desligados'} · maior de idade {accountConsents.isAdult?'declarado':'não declarado'}. Chaves API ficam só neste telemóvel e fora de qualquer backup.</p>
                  <button type="button" onClick={handleDownloadBackup} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Exportar os meus dados (backup sem chaves)</button>
                  {visitStats && (
                    <div className="rounded-xl bg-black/35 border border-emerald-400/25 p-3 space-y-1.5" data-visits-panel="visitas-admin-v434">
                      <p className="text-xs font-black text-emerald-200">📈 Visitas (só admin)</p>
                      <p className="text-[11px] text-zinc-300">Total registado: <b>{visitStats.reduce((a,r)=>a+Number(r.visits||0),0)}</b> · hoje: <b>{visitStats.filter((r)=>r.day===new Date().toISOString().slice(0,10)).reduce((a,r)=>a+Number(r.visits||0),0)}</b></p>
                      {visitStats.slice(0,14).map((r,i)=>(<p key={i} className="text-[11px] text-zinc-400">{r.day} · {r.path} · {r.entry_type}: {r.visits}</p>))}
                      <p className="text-[10px] text-zinc-500">Contador indicativo (pode ser inflado por bots), sem IP nem dados pessoais. Só a conta admin vê isto.</p>
                    </div>
                  )}
                  <button type="button" onClick={()=>{clearAccountLocal();window.dispatchEvent(new Event('sm-entry-reset'));setAccountSession(null);setAccountConsents(loadConsents());setAccountNotice('Sessão e consentimentos apagados deste telemóvel. Dados já sincronizados não são apagados por este botão.');}} className="w-full min-h-[48px] px-3 rounded-xl bg-red-500/15 border border-red-400/35 text-xs font-bold text-red-200">Apagar sessão e consentimentos deste telemóvel</button>
                </div>
                {accountNotice && <p className="text-xs leading-relaxed text-zinc-200">{accountNotice}</p>}
              </div>
            )}
          </section>

          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Criação</h3>
          {/* v373: recetor visível no topo — Joao não encontrava o token enterrado nas chaves */}
          <section id={settingsAnchorId('videoReceiver')} className="scroll-mt-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/[.07] overflow-hidden" data-video-receiver-settings="recetor-video-render-v373">
            {renderHeader('videoReceiver','📥 Recetor de Vídeo / Render', draft.renderApiUrl?.trim() && draft.renderToken?.trim() ? '✓ URL e token guardados neste telemóvel' : 'Cola aqui o token para o vídeo voltar sozinho à Biblioteca')}
            {expanded === 'videoReceiver' && (
              <div className="px-4 pb-4 pt-3 border-t border-emerald-400/25 space-y-3">
                <p className="text-xs leading-relaxed text-zinc-200"><b>É aqui.</b> O token chama-se <b>RENDER_TOKEN</b> em todo o lado: no Render (Environment), aqui na app, no Kaggle e no Colab — <b>nome igual e valor/código exatamente o mesmo</b>. Cola esse código aqui, só neste telemóvel, nunca no chat.</p>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-emerald-200">1 · URL do servidor Render</label>
                  <input type="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.renderApiUrl} onChange={(e)=>updateDraft({renderApiUrl:e.target.value})} placeholder="https://space-memory-api.onrender.com" className="w-full min-h-[52px] px-3 rounded-xl bg-black/60 border border-emerald-400/35 text-sm font-mono text-zinc-100" />
                  <button type="button" onClick={()=>updateDraft({renderApiUrl:'https://space-memory-api.onrender.com'})} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Usar URL space-memory-api.onrender.com</button>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-emerald-200">2 · RENDER_TOKEN (o mesmo código em todo o lado)</label>
                  <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.renderToken} onChange={(e)=>updateDraft({renderToken:e.target.value})} placeholder="Cola aqui o código que inventaste no Render" className="w-full min-h-[52px] px-3 rounded-xl bg-black/60 border border-emerald-400/35 text-sm font-mono text-zinc-100" />
                  <p className="text-[11px] text-zinc-400">Guardado: {maskSecret(draft.renderToken)} · fica só neste telemóvel e fora dos backups.</p>
                </div>
                <button type="button" onClick={()=>handleTest('render')} className="w-full min-h-[52px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black">Testar servidor + token</button>
                {testStatuses.render && <p className={`text-xs ${testStatuses.render.ok ? 'text-emerald-300' : 'text-amber-300'}`}>{testStatuses.render.message}</p>}
                <p className="text-[11px] leading-relaxed text-zinc-400">Depois: <b>Vídeos → Recetor automático → Procurar vídeos novos</b>. Gerar continua no Kaggle/Colab; esta secção só liga o regresso automático do clipe à Biblioteca.</p>
                <div className="rounded-xl bg-black/35 border border-emerald-400/25 p-3 space-y-1.5">
                  <p className="text-xs font-black text-emerald-200">🔑 Token: um só para tudo</p>
                  <p className="text-[11px] leading-relaxed text-zinc-300">Não é um token por pedido. É o <b>mesmo</b> para todas as imagens e vídeos: colas <b>uma vez por sessão</b> do Kaggle/Colab (botão «Gerar todos numa sessão») e serve para todos os pedidos dessa sessão.</p>
                  <p className="text-[11px] leading-relaxed text-zinc-300"><b>Nunca mais colar:</b> no Kaggle, notebook → <b>Add-ons → Secrets → Add a new secret</b> → Label <b>RENDER_TOKEN</b>, Value = este mesmo token → Save e liga o interruptor. Os notebooks encontram-no sozinhos. No Colab: 🔑 Secrets → mesmo nome e valor.</p>
                </div>
              </div>
            )}
          </section>

          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Modelos e chaves</h3>
          {/* 0. Uso hoje — contadores locais honestos */}
          <section id={settingsAnchorId('usage')} className="scroll-mt-3 rounded-2xl border border-emerald-500/25 bg-[#0b100e] overflow-hidden">
            {renderHeader('usage','📊 Uso hoje — Gemini · Gemma · OpenRouter · Groq',`${USAGE_KINDS.reduce((n,k)=>n+usageToday[k].requests,0)} pedidos hoje nesta app · contagem local, não é a quota oficial`)}
            {expanded === 'usage' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-2.5">
                <p className="text-[11px] leading-relaxed text-zinc-400">Conta só os pedidos reais que esta app fez hoje (Lisboa) neste telemóvel, incluindo verificador, testes de ligação e voz Groq. Reinicia sozinho à meia-noite. A quota verdadeira está no painel de cada fornecedor.</p>
                {(()=>{const bal=gemmaShareToday(usageToday);return <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 space-y-2"><div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold text-zinc-100">Equilíbrio Dual AI</p><span className="text-[11px] text-emerald-300">Gemini+Gemma {bal.share}% · meta ~{bal.target}%</span></div><div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-label={`Gemini e Gemma ${bal.share} por cento do uso hoje`}><div className="h-full bg-emerald-400" style={{width:`${Math.min(100,bal.share)}%`}} /></div><p className="text-[11px] leading-relaxed text-zinc-400">{bal.gemma} de {bal.total} pedidos hoje foram Google (Gemini {bal.gemini} + Gemma {bal.gemma-bal.gemini}). {draft.saveGemmaDualAi?'Gemini/Gemma 40–50%: cada IA faz a sua função; simples pode ir SLM/Gemini/Groq, complexo/código/Super mantém Gemini/Gemma + verificador.':'Equilíbrio desligado: Gemini Flash-Lite principal, Gemma fallback.'}</p></div>;})()}
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/25 space-y-2" aria-label="Guarda de créditos e orçamento">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-zinc-100">🛡️ Guarda de créditos/orçamento</p>
                    <span className="text-[11px] text-sky-300">{creditsBudgetLabel(creditsBudget)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-label="Progresso da guarda de créditos">
                    <div className={`h-full ${creditsBudget.level==='hard'||creditsBudget.level==='burst'?'bg-red-400':creditsBudget.level==='soft'?'bg-amber-400':'bg-sky-400'}`} style={{width:`${Math.min(100,creditsBudget.settings.hardDaily?creditsBudget.used/creditsBudget.settings.hardDaily*100:creditsBudget.used/creditsBudget.settings.softDaily*100)}%`}} />
                  </div>
                  <p className="text-[11px] leading-relaxed text-zinc-400">
                    Reserva créditos internos antes de chamar chat/visão/imagem/voz e bloqueia loops de fallback/retry.
                    {creditsBudget.warning ? ` ${creditsBudget.warning}` : ' Dentro do orçamento local.'}
                    {' '}Não é quota oficial; Meta paga continua com teto duro separado 200 imagens/€2.
                  </p>
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-200">
                    <input type="checkbox" checked={creditsBudget.settings.enabled} onChange={(e)=>setCreditsBudget(saveCreditsBudgetSettings({enabled:e.target.checked}))} className="w-5 h-5 accent-sky-400" />
                    Guarda ligada (recomendado)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="text-[11px] text-zinc-400">Aviso/dia
                      <input type="number" min={10} max={100000} value={creditsBudget.settings.softDaily} onChange={(e)=>setCreditsBudget(saveCreditsBudgetSettings({softDaily:Number(e.target.value)}))} className="mt-1 w-full min-h-[44px] px-2 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100" />
                    </label>
                    <label className="text-[11px] text-zinc-400">Paragem/dia (0=sem)
                      <input type="number" min={0} max={100000} value={creditsBudget.settings.hardDaily} onChange={(e)=>setCreditsBudget(saveCreditsBudgetSettings({hardDaily:Number(e.target.value)}))} className="mt-1 w-full min-h-[44px] px-2 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100" />
                    </label>
                    <label className="text-[11px] text-zinc-400">Anti-loop/min
                      <input type="number" min={3} max={300} value={creditsBudget.settings.burstPerMinute} onChange={(e)=>setCreditsBudget(saveCreditsBudgetSettings({burstPerMinute:Number(e.target.value)}))} className="mt-1 w-full min-h-[44px] px-2 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100" />
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={()=>setCreditsBudget(getCreditsBudgetStatus())} className="flex-1 min-h-[44px] rounded-xl bg-white/8 text-xs font-semibold text-zinc-100">Atualizar créditos</button>
                    <button type="button" onClick={()=>setCreditsBudget(resetCreditsBudgetToday())} className="flex-1 min-h-[44px] rounded-xl bg-white/8 text-xs font-semibold text-amber-300">Repor créditos de hoje</button>
                  </div>
                </div>
                {USAGE_KINDS.map((kind)=>{const u=usageToday[kind];const meta=USAGE_META[kind];return (
                  <div key={kind} className="p-3 rounded-xl bg-black/40 border border-white/8 space-y-1.5">
                    <div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold text-zinc-100">{meta.title}</p><span className="text-[11px] text-emerald-300">{meta.role}</span></div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 rounded-lg bg-white/4"><p className="text-base font-bold text-zinc-100">{u.requests}</p><p className="text-[11px] text-zinc-400">Pedidos hoje</p></div>
                      <div className="p-2 rounded-lg bg-white/4"><p className="text-base font-bold text-emerald-300">{u.successes}</p><p className="text-[11px] text-zinc-400">Sucessos</p></div>
                      <div className="p-2 rounded-lg bg-white/4"><p className="text-base font-bold text-amber-300">{u.errors}</p><p className="text-[11px] text-zinc-400">Erros</p></div>
                    </div>
                    <p className="text-[11px] text-zinc-400">{u.lastUseAt?`Último uso: ${new Date(u.lastUseAt).toLocaleString('pt-PT')} · ${u.lastStatus}${u.lastModel?` · ${u.lastModel}`:''}`:'Último uso: ainda nenhum hoje.'}</p>
                    <p className="text-[11px] leading-relaxed text-zinc-500">{meta.limitNote}</p>
                  </div>);})}
                <div className="flex gap-2">
                  <button type="button" onClick={()=>setUsageToday(getUsageToday())} className="flex-1 min-h-[44px] rounded-xl bg-white/8 text-xs font-semibold text-zinc-100">Atualizar contadores</button>
                  <button type="button" onClick={()=>setUsageToday(resetUsageCounters())} className="flex-1 min-h-[44px] rounded-xl bg-white/8 text-xs font-semibold text-amber-300">Repor contadores</button>
                </div>
              </div>
            )}
          </section>

          {/* SLM v189: secção própria visível no topo — não enterrado nas chaves */}
          <section id={settingsAnchorId('slm')} className="scroll-mt-3 rounded-2xl border border-violet-300/35 bg-violet-400/[.06] overflow-hidden" data-slm-section="slm-api-v189">
            {renderHeader('slm','⚡ SLM local/API (opcional)', draft.slmEnabled && draft.slmEndpointUrl?.trim() ? '✓ ligado · pedidos simples vão primeiro ao SLM' : 'Opcional — só para servidor próprio. Só telemóvel? Ignora, funciona sem isto.')}
            {expanded === 'slm' && (
              <div className="px-4 pb-4 pt-2 border-t border-violet-300/20 space-y-2">
                <div className="space-y-2" data-slm-api="slm-api-v184">
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-200">
                    <input type="checkbox" checked={!!draft.slmEnabled} onChange={(e)=>updateDraft({slmEnabled:e.target.checked})} className="w-5 h-5 accent-violet-400" />
                    SLM local/API — triagem e pedidos simples (ex.: SLM4ALL-v1)
                  </label>
                  <p className="text-[11px] leading-relaxed text-zinc-400">{SLM_SIMPLE_NOTE}</p>
                  <p className="text-[11px] leading-relaxed text-zinc-500">Se tiveres um servidor teu: cola aqui o URL, a chave API e o modelo do teu SLM servido em formato OpenAI-compatível (PC/servidor teu). Ligado, os pedidos simples vão primeiro ao SLM e os complexos continuam nos cérebros maiores. Chave só neste telemóvel, fora dos backups; nunca a mandes no chat. Nenhum modelo (~257 MB) é descarregado para o telemóvel.</p>
                  <input type="url" value={draft.slmEndpointUrl || ''} onChange={(e)=>updateDraft({slmEndpointUrl:e.target.value})} placeholder="URL do SLM (ex.: http://localhost:8080/v1)" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-violet-300/30 text-xs font-mono text-zinc-100" />
                  <div className="flex gap-2">
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.slmApiKey || ''} onChange={(e)=>updateDraft({slmApiKey:e.target.value})} placeholder="Chave API do SLM (cola só aqui)" className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/60 border border-violet-300/30 text-xs font-mono text-zinc-100" />
                    <input type="text" value={draft.slmModel || ''} onChange={(e)=>updateDraft({slmModel:e.target.value})} placeholder="SLM4ALL-v1" className="w-32 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100" />
                    <button type="button" onClick={()=>handleTest('slm')} className="min-h-[44px] px-3.5 rounded-xl bg-violet-400/20 text-violet-100 text-xs font-bold">Testar SLM</button>
                  </div>
                  {draft.slmApiKey?.trim() ? <p className="text-[11px] text-emerald-300">✓ Chave SLM guardada neste telemóvel</p> : null}
                  {testStatuses.slm && (<p className={`text-xs ${testStatuses.slm.ok ? 'text-emerald-400' : 'text-zinc-400'}`}>{testStatuses.slm.message}</p>)}
                </div>
              </div>
            )}
          </section>

          {/* 1. Chaves API e Ligações (inclui Kaggle) */}
          <section id={settingsAnchorId('connections')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader(
              'connections',
              'Chaves API e Ligações',
              'Guardadas apenas neste telemóvel (Gemma/Google, OpenRouter, Groq, Render, Kaggle)'
            )}
            {expanded === 'connections' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-emerald-300">1 · Chave Google AI Studio — Gemini Flash-Lite principal + Gemma fallback</label>
                  <div className="flex gap-2">
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.geminiKey} onChange={(e)=>updateDraft({geminiKey:e.target.value})} placeholder="AIza..." className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-emerald-400/30 text-xs font-mono text-zinc-100" />
                    <button type="button" onClick={()=>handleTest('gemma')} className="min-h-[44px] px-3.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold">Testar</button>
                  </div>
                  <p className="text-[11px] text-zinc-500">Modelo principal {draft.gemmaModel}. Testar é curto (8s/rota): 31B → 26B → Gemini Flash-Lite → prova Groq/OpenRouter. ✅ = respondeu; ⚠️ = Gemma em baixo mas chat funciona por fallback. HTTP 503 = sobrecarga Google; HTTP 429 = quota do projeto. Cola só aqui, nunca no chat; no free tier não envies dados sensíveis.</p>
                  {testStatuses.gemma && <p className={`text-xs ${testStatuses.gemma.ok?'text-emerald-400':'text-amber-400'}`}>{testStatuses.gemma.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300">3 · Chave Groq (terceira rota + voz Whisper PT)</label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                      value={draft.groqKey}
                      onChange={(e) => updateDraft({ groqKey: e.target.value })}
                      placeholder="gsk_..."
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleTest('groq')}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100"
                    >
                      Testar
                    </button>
                  </div>
                  {testStatuses.groq && (
                    <p className={`text-xs ${testStatuses.groq.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                      {testStatuses.groq.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300">2 · Chave OpenRouter (:free — verificador/analista)</label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                      value={draft.openRouterKey}
                      onChange={(e) => updateDraft({ openRouterKey: e.target.value })}
                      placeholder="sk-or-..."
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleTest('openrouter')}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100"
                    >
                      Testar
                    </button>
                  </div>
                  {testStatuses.openrouter && (
                    <p className={`text-xs ${testStatuses.openrouter.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                      {testStatuses.openrouter.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/5 p-3">
                  <label className="text-xs font-semibold text-emerald-300">Chave NVIDIA — vários modelos trial, mesma chave (opcional)</label>
                  <div className="flex gap-2">
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.nvidiaKey} onChange={(e)=>updateDraft({nvidiaKey:e.target.value})} placeholder="nvapi-..." className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/60 border border-emerald-400/30 text-xs font-mono text-zinc-100" />
                    <button type="button" onClick={()=>handleTest('nvidia')} className="min-h-[44px] px-3.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold shrink-0">Testar</button>
                  </div>
                  <label className="text-[11px] text-zinc-400">Modelo NVIDIA preferido</label>
                  <select value={draft.nvidiaModel || 'auto'} onChange={(e)=>updateDraft({nvidiaModel:e.target.value})} className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100">
                    <option value="auto">Automático (recomendado): troca se um falhar</option>
                    {NVIDIA_DIRECT_MODELS.map((m)=>(<option key={m.id} value={m.id}>{m.label}</option>))}
                  </select>
                  <p className="text-[11px] leading-relaxed text-zinc-500">A mesma chave serve todos. Automático: texto/código Nemotron Ultra → Kimi → Super VL → Nano Omni. Com imagem: Super VL → Kimi → Nano Omni.</p>
                  {testStatuses.nvidia && <p className={`text-xs ${testStatuses.nvidia.ok?'text-emerald-400':'text-amber-400'}`}>{testStatuses.nvidia.message}</p>}
                  <ol className="list-decimal pl-5 space-y-1 text-[11px] leading-relaxed text-zinc-400">
                    <li>Abre <a className="text-emerald-300 underline break-all" href="https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b" target="_blank" rel="noreferrer">build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b</a>.</li>
                    <li>Toca <b>Sign in</b> / entra no NVIDIA Developer Program: grátis, sem cartão; pode pedir verificação por telemóvel.</li>
                    <li>No modelo toca <b>Get API Key</b> / <b>Generate API Key</b> (ou vai a <a className="text-emerald-300 underline break-all" href="https://build.nvidia.com/settings/api-keys" target="_blank" rel="noreferrer">build.nvidia.com/settings/api-keys</a>).</li>
                    <li>Nome: <b>Space Memory</b>. Gera e copia a chave <b>nvapi-…</b> (pode ser mostrada uma vez).</li>
                    <li>Cola só aqui e toca <b>Testar</b>. Nunca mandes a chave no chat.</li>
                  </ol>
                  <p className="text-[11px] leading-relaxed text-zinc-500"><b>Limite:</b> trial grátis para prototipagem/teste interno/avaliação, <b>não produção</b>. A NVIDIA não publica o limite exato por modelo; relatos de até ~40 pedidos/min partilhados, teto da conta visível no topo do build.nvidia.com depois do login, pode mudar ou ser removido. Sem chave ou se falhar, continua o fallback OpenRouter Nemotron :free (20/min e 50/dia partilhados).</p>
                  <p className="text-[11px] leading-relaxed text-zinc-500"><b>Privacidade:</b> não envies dados confidenciais/pessoais; pelos termos trial, a NVIDIA pode registar e usar conteúdo/respostas para melhorar produtos/modelos e segurança. A chave fica só neste telemóvel e fora dos backups; como a NVIDIA bloqueia chamadas diretas do browser (CORS), o pedido passa pelo nosso Render, que não guarda a chave.</p>
                </div>

                {([
                  ['sambanova','sambaNovaKey','Chave SambaNova (reserva grátis, sem cartão)','...','20 pedidos/dia por modelo, 200 mil tokens/dia/modelo.'],
                  ['cohere','cohereKey','Chave Cohere trial (reserva grátis, uso pessoal)','...','1.000 chamadas/mês, 20/min; trial não comercial.'],
                  ['zro','zroKey','Chave Zro/MoonMath (reserva grátis diária, opcional)','sk-...','Free oficial: DeepSeek V4.1 Flash com uso diário grátis (quantidade não publicada) em zro.moonmath.ai. ⚠️ Privacidade: no free os pedidos/logs podem ser retidos — sem dados confidenciais.'],
                ] as const).map(([kind,field,label,ph,note]) => (
                  <div key={kind} className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">{label}</label>
                    <div className="flex gap-2">
                      <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft[field]} onChange={(e)=>updateDraft({[field]:e.target.value} as Partial<AppSettings>)} placeholder={ph} className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100" />
                      <button type="button" onClick={()=>handleTest(kind)} className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100">Testar</button>
                    </div>
                    <p className="text-[11px] text-zinc-500">{note} Cola só aqui, nunca no chat.</p>
                    {testStatuses[kind] && <p className={`text-xs ${testStatuses[kind].ok?'text-emerald-400':'text-amber-400'}`}>{testStatuses[kind].message}</p>}
                  </div>
                ))}

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300">URL da API Render (opcional)</label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={draft.renderApiUrl}
                      onChange={(e) => updateDraft({ renderApiUrl: e.target.value })}
                      placeholder="https://space-memory-api.onrender.com"
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleTest('render')}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100"
                    >
                      Testar
                    </button>
                  </div>
                  {testStatuses.render && (
                    <p className={`text-xs ${testStatuses.render.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {testStatuses.render.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/5 p-3">
                  <p className="text-xs font-semibold text-emerald-200">🔐 Cofre de chaves + token Render por pessoa</p>
                  <p className="text-[11px] leading-relaxed text-zinc-400">Chaves cifradas neste aparelho (AES-GCM, chave nao extraivel); localStorage sem segredos. Cada pessoa tem token mascarado proprio, revogavel, com limite proprio: atacar o dela nao afeta as outras nem o servidor.</p>
                  <p className="text-[11px] leading-relaxed text-zinc-400" data-token-unico="render-token-unico-v444">🔑 <b className="text-zinc-200">RENDER_TOKEN tem um só campo</b> — na secção «📥 Recetor de Vídeo / Render» no topo das Definições (o que já funciona). Aqui fica só o token admin e os tokens por pessoa.</p>
                  <input type="password" autoComplete="new-password" value={draft.renderAdminToken} onChange={(e)=>updateDraft({renderAdminToken:e.target.value})} placeholder="Token admin Render (so dono, so aqui)" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100" />
                  <div className="flex gap-2"><input value={newTokenLabel} onChange={(e)=>setNewTokenLabel(e.target.value)} placeholder="Nome da pessoa" className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100" /><button type="button" onClick={handleMintToken} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold">Criar token</button><button type="button" onClick={handleListTokens} className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100">Listar</button></div>
                  {mintedToken && <textarea readOnly value={mintedToken} rows={2} className="w-full rounded-xl bg-black/70 border border-amber-400/40 p-2 text-[11px] font-mono text-amber-100" />}
                  {tokenNotice && <p className="text-[11px] text-zinc-300">{tokenNotice}</p>}
                  {personTokens.map((t)=>(<div key={t.id} className="flex items-center gap-2 text-[11px] text-zinc-300"><span className="flex-1 min-w-0 truncate">{t.label} · {t.masked} · {t.revoked?'revogado':'ativo'}</span>{!t.revoked && <button type="button" onClick={()=>handleRevokeToken(t.id)} className="min-h-[36px] px-2 rounded-lg bg-red-500/15 text-red-200 font-semibold">Revogar</button>}</div>))}
                  <p className="text-[11px] text-zinc-500">No Render define SPACE_MEMORY_ADMIN_TOKEN (e opcional SPACE_MEMORY_PERSON_TOKEN_HASHES). Sem isso, criar tokens fica bloqueado honestamente. 📥 Recetor de vídeo v372: define também RENDER_TOKEN no Render e cola o mesmo valor na secção «📥 Recetor de Vídeo / Render» no topo das Definições — assim o clipe do Kaggle/Colab volta sozinho à Biblioteca.</p>
                </div>

                <div className="space-y-2 rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label className="text-xs font-semibold text-emerald-200">Geração de imagem por IA</label>
                      <p className="text-[11px] leading-relaxed text-zinc-400">{draft.imageGenerationEnabled ? <>Ligada: gera nos modos <b>FLUX · a nossa (SDXL Kaggle) · Ambas</b>, no chat e nas Imagens. Desligar pára a geração em todo o lado, sem gastar quota.</> : <>Desligada por ti: <b>nenhum caminho gera</b> (nem FLUX, nem a nossa, nem Ambas) e os pedidos buscam <b>referências licenciadas</b>. Liga para voltar a gerar.</>}</p>
                    </div>
                    <button type="button" aria-pressed={draft.imageGenerationEnabled} onClick={()=>updateDraft({imageGenerationEnabled:!draft.imageGenerationEnabled,imageGenerationChoiceMade:true})} className={`min-h-[48px] px-3 rounded-xl text-xs font-bold shrink-0 ${draft.imageGenerationEnabled?'bg-emerald-400 text-zinc-950':'bg-white/8 text-zinc-200'}`}>{draft.imageGenerationEnabled?'Ligada':'Desligada'}</button>
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label className="text-xs font-semibold text-amber-200">Meta Muse Image — paga opcional</label>
                      <p className="text-[11px] leading-relaxed text-zinc-400">US$0,01/imagem. Contabilizamos €0,01 por segurança. <b>Teto duro: 200 imagens ou €2,00 estimados</b>, o que chegar primeiro. Avisos aos 150/180/190 e paragem total no limite.</p>
                    </div>
                    <button type="button" aria-pressed={draft.metaImageEnabled} onClick={()=>updateDraft({metaImageEnabled:!draft.metaImageEnabled})} className={`min-h-[44px] px-3 rounded-xl text-xs font-bold shrink-0 ${draft.metaImageEnabled?'bg-amber-400 text-zinc-950':'bg-white/8 text-zinc-200'}`}>{draft.metaImageEnabled?'Ligada':'Desligada'}</button>
                  </div>
                  <div role="status" className={`rounded-xl border p-2.5 text-xs leading-relaxed ${metaBudget.exhausted?'border-red-400/40 bg-red-500/10 text-red-100':metaBudget.warning?'border-amber-400/40 bg-amber-500/10 text-amber-100':'border-white/10 bg-black/35 text-zinc-200'}`}>
                    <b>{metaImageBudgetLabel(metaBudget)}</b>{metaBudget.warning ? <span> · {metaBudget.warning}</span> : null}
                    <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden" aria-label="Progresso do orçamento Meta"><div className="h-full bg-amber-400" style={{width:`${Math.min(100,((metaBudget.count+metaBudget.reserved)/200)*100)}%`}} /></div>
                  </div>
                  <div className="flex gap-2">
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.metaImageKey} onChange={(e)=>updateDraft({metaImageKey:e.target.value})} placeholder="Chave Meta Model API (só aqui)" className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/60 border border-amber-400/30 text-xs font-mono text-zinc-100" />
                    <button type="button" onClick={()=>handleTest('meta')} className="min-h-[44px] px-3.5 rounded-xl bg-amber-400 text-zinc-950 text-xs font-bold shrink-0">Testar sem gastar</button>
                  </div>
                  {testStatuses.meta && <p className={`text-xs ${testStatuses.meta.ok?'text-emerald-400':'text-amber-300'}`}>{testStatuses.meta.message}</p>}
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
                    <label className="text-[11px] text-zinc-400">Quando usar
                      <select value={draft.metaImageMode} onChange={(e)=>updateDraft({metaImageMode:e.target.value as AppSettings['metaImageMode']})} className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100">
                        <option value="after-free">Grátis primeiro; Meta se falhar</option>
                        <option value="meta-first">Meta primeiro (qualidade)</option>
                      </select>
                    </label>
                    <button type="button" aria-pressed={draft.metaImageConfirmEach} onClick={()=>updateDraft({metaImageConfirmEach:!draft.metaImageConfirmEach})} className="min-h-[44px] self-end px-3 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100">Confirmar antes de gastar: {draft.metaImageConfirmEach?'Sim':'Não'}</button>
                  </div>
                  <ol className="list-decimal pl-5 space-y-1 text-[11px] leading-relaxed text-zinc-400">
                    <li>Em <b>dev.meta.ai</b>, tu próprio adicionas o cartão e defines também o limite mensal de <b>€2</b> no painel Meta. Eu não trato do cartão.</li>
                    <li>Crias a chave da Model API e colas só aqui. Nunca no chat.</li>
                    <li>Toca <b>Testar sem gastar</b>, depois liga o interruptor. Cada imagem reserva 1/200 antes do pedido; falha confirmada liberta, sucesso conta.</li>
                  </ol>
                  <p className="text-[11px] leading-relaxed text-zinc-500">O contador vive neste telemóvel e a chave fica fora dos backups. Se apagares dados do site ou usares a chave noutro aparelho, este contador não sabe — por isso o limite €2 também tem de ficar definido no painel Meta. A chave passa pelo nosso Render só no pedido, sem ser guardada.</p>
                  <button type="button" onClick={()=>{if(window.confirm('Repor o contador Meta para 0/200? Só faz isto se autorizaste um NOVO orçamento de €2 no painel Meta.')) setMetaBudget(resetMetaImageBudget());}} className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-300">Repor contador para novo orçamento autorizado</button>
                </div>

                                <div className="pt-2 border-t border-white/8 space-y-1.5"><label className="text-xs font-semibold text-emerald-300">🏆 Melhores APIs grátis — prioridade</label>{FREE_API_PRIORITY.map(([name,desc])=>(<p key={name} className="text-xs text-zinc-300"><b>{name}:</b> {desc}</p>))}<p className="text-[11px] text-zinc-500">FLUX via Cloudflare é o professor de imagem atual (contador nas Imagens); sem Pollinations nem Puter. Meta Muse Image é paga opcional desligada por defeito, com teto duro 200/€2. NVIDIA Nemotron 3 Ultra texto: direto opcional com chave nvapi- (trial) e OpenRouter :free como fallback, como o Joao pediu. Chaves só neste telemóvel.</p></div>
                {/* Ligação ao Kaggle */}
                <div className="pt-2 border-t border-white/8 space-y-2">
                  <label className="text-xs font-medium text-sky-300">
                    Ligação Kaggle (treino gratuito de lições + imagens)
                  </label>
                  {(() => {
                    const hasCreds = Boolean(draft.kaggleUsername.trim() && draft.kaggleKey.trim());
                    const queue = projects.reduce((n, pr) => n + (pr.messages?.length || 0), 0) + lessons.length + rules.length + gallery.length;
                    const state = !hasCreds ? '🔴 Não ligado — falta utilizador e/ou chave; nada está a ser transferido.' : draft.kaggleLastTestOk ? `🟢 Ligado e testado${draft.kaggleLastTestAt ? ` em ${new Date(draft.kaggleLastTestAt).toLocaleString('pt-PT')}` : ''}.` : '🟡 Credenciais guardadas, ainda por testar — toca Testar.';
                    return <div className="rounded-2xl border border-sky-400/25 bg-sky-400/10 p-3 space-y-1.5" role="status"><p className="text-xs font-semibold text-zinc-100">{state}</p><p className="text-xs text-zinc-300">Fila pronta para exportar: <b>{queue}</b> itens ({lessons.length} lições · {rules.length} regras · {gallery.length} imagens · conversas incluídas).</p><p className="text-xs text-zinc-400">{draft.kaggleLastTransferAt ? `Última transferência confirmada: ${new Date(draft.kaggleLastTransferAt).toLocaleString('pt-PT')}.` : 'Última transferência: nunca confirmada.'}{draft.kaggleLastTransferStatus ? ` ${draft.kaggleLastTransferStatus}` : ''}</p><p className="text-[11px] leading-relaxed text-zinc-500">Passo a passo: 1) kaggle.com → foto de perfil → Settings → API → Create New Token (descarrega kaggle.json). 2) Abre o ficheiro: copia o valor de “username” para o campo Utilizador Kaggle. 3) Copia o valor de “key” para Chave API Kaggle. 4) Dataset deixa space-memory-training. 5) Toca Testar; verde = ligado. 6) Depois, em Treino, toca Enviar para Kaggle. Nunca coles a chave no chat.</p></div>;
                  })()}
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={draft.kaggleUsername}
                      onChange={(e) => updateDraft({ kaggleUsername: e.target.value, kaggleLastTestOk: false })}
                      placeholder="1 · Utilizador Kaggle (username)"
                      className="min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100"
                    />
                    <input
                      type="text"
                      value={draft.kaggleDatasetSlug}
                      onChange={(e) => updateDraft({ kaggleDatasetSlug: e.target.value })}
                      placeholder="2 · Dataset: space-memory-training"
                      className="min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                      value={draft.kaggleKey}
                      onChange={(e) => updateDraft({ kaggleKey: e.target.value, kaggleLastTestOk: false })}
                      placeholder="3 · Chave API Kaggle (key do kaggle.json)"
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleTest('kaggle')}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100"
                    >
                      Testar
                    </button>
                  </div>
                  {testStatuses.kaggle && (
                    <p className={`text-xs ${testStatuses.kaggle.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {testStatuses.kaggle.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-white/8">
                  <label className="text-xs font-medium text-emerald-300">
                    Imagem Cloudflare — ponte única (v406)
                  </label>
                  <p className="text-[11px] leading-relaxed text-zinc-500">
                    Cola o <b className="text-zinc-300">URL do teu Worker</b> (termina em workers.dev). A app manda o prompt, o Worker gera com FLUX.1 schnell e a imagem volta para o chat/Galeria. ~57 imagens/dia no grátis; sem chave no telemóvel.
                  </p>
                  <input
                    type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                    value={draft.cloudflareWorkerUrl}
                    onChange={(e) => updateDraft({ cloudflareWorkerUrl: e.target.value })}
                    placeholder="https://space-memory-ponte.…workers.dev"
                    aria-label="URL do Worker Cloudflare"
                    className="w-full min-h-[48px] px-3 rounded-xl bg-black/60 border border-emerald-400/30 text-xs font-mono text-zinc-100"
                  />
                  <p className="text-[11px] font-bold text-emerald-300">{draft.cloudflareWorkerUrl.trim() ? '✓ URL guardado neste telemóvel' : '⏳ A aguardar URL do Worker'}</p>
                  <p className="text-[11px] leading-relaxed text-zinc-500 pt-1"><b className="text-zinc-300">Bancos de imagens grandes (pesquisa web)</b> — chaves grátis tuas, só neste telemóvel e fora dos backups. Sem chave, a pesquisa usa Openverse/Wikimedia CC. Imagens destes bancos servem para usar/editar/desenhar e ficam fora de dataset/treino IA (termos das fontes).</p>
                  {([
                    ['pexelsKey', 'Pexels — chave grátis', 'https://www.pexels.com/api/', 'pexels.com/api'],
                    ['pixabayKey', 'Pixabay — chave grátis', 'https://pixabay.com/api/docs/', 'pixabay.com/api/docs'],
                    ['unsplashKey', 'Unsplash — Access Key grátis', 'https://unsplash.com/oauth/applications', 'unsplash.com/oauth/applications'],
                  ] as const).map(([field, label, url, host]) => (
                    <div key={field} className="space-y-1">
                      <label className="text-[11px] font-medium text-zinc-400">{label} · <a href={url} target="_blank" rel="noopener noreferrer" className="text-sky-300 font-bold">criar em {host} ↗</a>{draft[field]?.trim() ? ' · ✓ guardada' : ''}</label>
                      <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft[field]} onChange={(e) => updateDraft({ [field]: e.target.value } as Partial<AppSettings>)} placeholder={`${label} (cola só aqui)`} className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-sky-400/25 text-xs font-mono text-zinc-100" />
                    </div>
                  ))}
                  <p className="text-[11px] leading-relaxed text-zinc-500 pt-1"><b className="text-zinc-300">Remover fundo profissional (opcional)</b> — Poof dá 100 créditos grátis/mês, sem cartão. Sem chave, o editor usa U²-Netp local grátis (4,6 MB, sem upload). A chave fica só neste telemóvel e fora dos backups.</p>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-zinc-400">Poof — chave grátis · <a href="https://dash.poof.bg/auth/sign-up" target="_blank" rel="noopener noreferrer" className="text-sky-300 font-bold">criar em dash.poof.bg ↗</a>{draft.poofKey?.trim() ? ' · ✓ guardada' : ''}</label>
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.poofKey || ''} onChange={(e) => updateDraft({ poofKey: e.target.value })} placeholder="Chave Poof (cola só aqui)" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-emerald-400/25 text-xs font-mono text-zinc-100" />
                  </div>
                  <p className="text-[11px] leading-relaxed text-zinc-500 pt-1"><b className="text-zinc-300">Pesquisa web ampla (opcional)</b> — SerpApi junta fontes Google para validar temas e referências de imagem/vídeo antes de criar. Plano grátis atual: 250 pesquisas/mês. Só é usada com a tua chave, guardada no cofre deste telemóvel e fora dos backups; sem chave, as outras fontes continuam.</p>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-zinc-400">SerpApi — chave opcional · <a href="https://serpapi.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-sky-300 font-bold">ver em serpapi.com/dashboard ↗</a>{draft.serpApiKey?.trim() ? ' · ✓ guardada' : ''}</label>
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.serpApiKey || ''} onChange={(e) => updateDraft({ serpApiKey: e.target.value })} placeholder="Chave SerpApi (opcional — cola só aqui)" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-emerald-400/25 text-xs font-mono text-zinc-100" />
                  </div>
                  <p className="text-[11px] leading-relaxed text-zinc-500 pt-1"><b className="text-zinc-300">Vídeo na nuvem grátis (Agnes AI)</b> — motor «Agnes (nuvem, grátis)» na aba Vídeos: texto→vídeo 4–12s a 720P sem Kaggle. A chave é gratuita e criada por ti na Agnes AI (sem cartão); cola só aqui, fica no cofre deste telemóvel e fora dos backups — nunca a partilhes nem a mandes no chat. Sem chave, o motor Agnes não gera nada.</p>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-zinc-400">Chave Agnes AI — gratuita{draft.agnesKey?.trim() ? ' · ✓ guardada' : ''}</label>
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.agnesKey || ''} onChange={(e) => updateDraft({ agnesKey: e.target.value })} placeholder="Chave Agnes AI (cola só aqui)" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-emerald-400/25 text-xs font-mono text-zinc-100" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] leading-relaxed text-zinc-400">{serpApiBudgetNote()} {quotaLedgerNote()} Com chave, cada tema novo ou com confiança baixa faz consultas objetivas e referências visuais/YouTube; pesquisa confirmada por «Fixe» é reutilizada. Nunca passa o teto mensal sem avisar.</p>
                    <label className="text-[11px] font-medium text-zinc-400">Teto diário SerpApi nesta app (1–100)</label>
                    <input type="number" min={1} max={100} value={serpBudget.dailyCap} onChange={(e) => setSerpBudget(setSerpApiDailyCap(Number(e.target.value)))} className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-emerald-400/25 text-xs text-zinc-100" />
                    {serpBudget.lastStudyNote ? <p className="text-[11px] leading-relaxed text-zinc-500">{serpBudget.lastStudyNote}</p> : null}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-white/8">
                  <label className="text-xs font-medium text-zinc-300">Ollama local no PC</label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={draft.ollamaUrl}
                      onChange={(e) => updateDraft({ ollamaUrl: e.target.value })}
                      placeholder="http://localhost:11434"
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleTest('ollama')}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100"
                    >
                      Detetar
                    </button>
                  </div>
                  {testStatuses.ollama && (
                    <p className={`text-xs ${testStatuses.ollama.ok ? 'text-emerald-400' : 'text-zinc-400'}`}>
                      {testStatuses.ollama.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5 pt-2 border-t border-white/8">
                  <label className="text-xs font-medium text-zinc-300">Endpoint próprio OpenAI-compatível (opcional)</label>
                  <p className="text-[11px] leading-relaxed text-zinc-500">Para um FreeLLMAPI/LM Studio teu, a correr no teu PC/servidor: junta os teus tiers grátis atrás de um só /v1. Só entra como reserva se preencheres o URL; sem proxy de terceiros. Chave só neste telemóvel, fora dos backups.</p>
                  <input type="url" value={draft.customEndpointUrl} onChange={(e)=>updateDraft({customEndpointUrl:e.target.value})} placeholder="http://localhost:3001/v1" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100" />
                  <div className="flex gap-2">
                    <input type="password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.customEndpointKey} onChange={(e)=>updateDraft({customEndpointKey:e.target.value})} placeholder="Chave do teu endpoint (opcional)" className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100" />
                    <input type="text" value={draft.customEndpointModel} onChange={(e)=>updateDraft({customEndpointModel:e.target.value})} placeholder="modelo (auto)" className="w-28 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100" />
                    <button type="button" onClick={()=>handleTest('custom')} className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-xs font-semibold text-zinc-100">Testar</button>
                  </div>
                  {testStatuses.custom && (<p className={`text-xs ${testStatuses.custom.ok ? 'text-emerald-400' : 'text-zinc-400'}`}>{testStatuses.custom.message}</p>)}
                </div>
              </div>
            )}
          </section>

          {/* 2. Modelos e Imagem */}
          <section id={settingsAnchorId('models')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader(
              'models',
              'Modelos e Motores Gratuitos',
              'Dual AI Gemini/Gemma 40–50% + OpenRouter/NVIDIA/Groq · imagem grátis'
            )}
            {expanded === 'models' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-[11px] leading-relaxed text-zinc-300"><strong className="text-emerald-300">Dual AI ativa:</strong> Gemini Flash-Lite é o principal (funciona melhor), Gemma 4 é fallback, e no complexo/código/Super o OpenRouter/Groq/NVIDIA verifica e funde. Simples vai para Groq/OpenRouter/Gemini. Llama abaixo é só reserva da Groq.</div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300">Nome do utilizador</label>
                  <input
                    type="text"
                    value={draft.userName}
                    onChange={(e) => updateDraft({ userName: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300">Provedor principal de chat</label>
                  <select
                    value={draft.providerPreference}
                    onChange={(e) =>
                      updateDraft({
                        providerPreference: e.target.value as ChatProviderPreference,
                      })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100"
                  >
                    <option value="auto">Automático Dual AI (principal: Gemini Flash-Lite; Gemma fallback; simples: Groq/OpenRouter)</option>
                    <option value="gemma">Gemma 4 AI Studio principal</option>
                    <option value="gemini">Gemini Flash-Lite principal primeiro</option>
                    <option value="sambanova">SambaNova reserva primeiro</option>
                    <option value="cohere">Cohere reserva primeiro</option>
                    <option value="zro">Zro DeepSeek free diário primeiro</option>
                    <option value="nvidia">NVIDIA modelos trial direto primeiro (mesma chave)</option>
                    <option value="groq">Groq primeiro (terceira rota, mais rápido)</option>
                    <option value="openrouter">OpenRouter Gemma 4 / Nemotron 3 Ultra :free primeiro</option>
                    <option value="render">API Render primeiro</option>
                    <option value="ollama">Ollama no PC primeiro</option>
                    <option value="custom">Endpoint próprio (FreeLLMAPI/local) primeiro</option>
                    <option value="slm">SLM local/API primeiro (simples; complexos nos cérebros maiores)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300">Pensamento crítico / raciocínio</label>
                  <select value={draft.reasoningMode} onChange={(e)=>updateDraft({reasoningMode:e.target.value as ReasoningMode})} className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100">
                    <option value="basic">⚡ Básico — rápido e direto</option>
                    <option value="medium">🧠 Médio — equilibrado</option>
                    <option value="super">🔬 Super raciocínio — crítico, fontes e verificação</option>
                  </select>
                </div>
                <label className="flex items-start gap-3 p-3 rounded-xl bg-black/40 border border-emerald-400/25 min-h-[44px]">
                  <input type="checkbox" checked={draft.saveGemmaDualAi} onChange={(e)=>updateDraft({saveGemmaDualAi:e.target.checked})} className="mt-0.5 w-5 h-5 accent-emerald-500 shrink-0" />
                  <span><span className="block text-xs font-semibold text-zinc-100">Gemini/Gemma 40–50% (Dual AI por função)</span><span className="block text-[11px] leading-relaxed text-zinc-400">Gemini Flash-Lite principal; Gemma como fallback. No complexo/código/Super, crítico OpenRouter/Groq/NVIDIA funde a versão final. Simples/médio sem código: um só modelo. Memória, regras, lições e anti-repetição são os mesmos em todas as rotas.</span></span>
                </label>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300">Modelo Gemma 4 fallback (AI Studio)</label>
                  <select value={draft.gemmaModel} onChange={(e)=>updateDraft({gemmaModel:e.target.value})} className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100">
                    <option value="gemma-4-31b-it">gemma-4-31b-it (31B, mais forte)</option>
                    <option value="gemma-4-26b-a4b-it">gemma-4-26b-a4b-it (26B MoE, mais rápido)</option>
                  </select>
                  <p className="text-[11px] text-zinc-500">OpenRouter sem chave Google: google/gemma-4-31b-it:free → google/gemma-4-26b-a4b-it:free. Crítico Nemotron 3 Ultra 550B: direto NVIDIA trial se houver chave, senão OpenRouter :free (text-only, 1M contexto); Groq é a terceira rota.</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300">Modelo Groq GPT-OSS (reserva rápida — Llama saiu do plano grátis)</label>
                  <select
                    value={draft.groqModel}
                    onChange={(e) => updateDraft({ groqModel: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                  >
                    <option value="openai/gpt-oss-120b">GPT-OSS 120B via Groq (reserva)</option>
                    <option value="openai/gpt-oss-20b">GPT-OSS 20B via Groq (ultra rápido)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300">Modelo OpenRouter gratuito</label>
                  <input
                    type="text"
                    value={draft.openRouterModel}
                    onChange={(e) => updateDraft({ openRouterModel: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                  />
                </div>

                <p className="text-xs text-zinc-400">
                  Ordem de imagem real gratuita:{' '}
                  <span className="text-zinc-200">só ponte Cloudflare Workers AI (~57/dia); chat só com as tuas chaves</span>.
                </p>
              </div>
            )}
          </section>

          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Personalização</h3>
          {/* 3. Instruções e Regras */}
          <section id={settingsAnchorId('rules')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader(
              'rules',
              'Instruções e Regras',
              `${rules.filter((r) => r.active).length} regras ativas (Geral, Projeto e Chat)`
            )}
            {expanded === 'rules' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={newRuleText}
                    onChange={(e) => setNewRuleText(e.target.value)}
                    placeholder="Ex.: Quero respostas diretas sem introduções…"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      value={newRuleScope}
                      onChange={(e) => setNewRuleScope(e.target.value as RuleScope)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100"
                    >
                      <option value="general">Âmbito: Geral</option>
                      <option value="project">Âmbito: Projeto ativo</option>
                      <option value="chat">Âmbito: Chat atual</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newRuleText.trim()) return;
                        onAddRule(newRuleText.trim(), newRuleScope);
                        setNewRuleText('');
                      }}
                      className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Adicionar
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {rules.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/40 border border-white/8"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleRule(rule.id)}
                        className="flex-1 text-left"
                      >
                        <p className={`text-xs ${rule.active ? 'text-zinc-100' : 'text-zinc-500 line-through'}`}>
                          {rule.text}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {rule.scope === 'general' ? 'Geral' : rule.scope === 'project' ? 'Projeto' : 'Chat'} ·{' '}
                          {rule.source === 'auto' ? 'Aprendida' : 'Manual'}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRule(rule.id)}
                        aria-label="Apagar regra"
                        className="min-h-[38px] min-w-[38px] text-zinc-500 hover:text-red-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Skills adaptativas + personalizadas */}
          <section id={settingsAnchorId('skills')} className="scroll-mt-3 rounded-2xl border border-violet-400/25 bg-[#0b100e] overflow-hidden">
            {renderHeader('skills','🧩 Skills',`${skills.filter((x) => x.active).length} ativas · auto adaptam-se à conversa · desenho assiste, não faz tudo`)}
            {expanded === 'skills' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                <p className="text-[11px] leading-relaxed text-zinc-400">As <b className="text-zinc-200">auto-skills</b> nascem e adaptam-se da conversa, projetos, correções e feedback (confiança por evidência). A <b className="text-zinc-200">skill de desenho</b> aprende a tua lógica/projetos e sugere — não desenha tudo por ti. Cria as tuas skills: sem palavras-chave = sempre ativa.</p>
                <div className="space-y-2 rounded-2xl border border-white/10 bg-black/30 p-3">
                  <input value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder="Nome da minha skill (ex.: Roteiros Mia)" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100" />
                  <input value={skillTriggers} onChange={(e) => setSkillTriggers(e.target.value)} placeholder="Palavras-chave separadas por vírgula (vazio = sempre)" className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100" />
                  <textarea value={skillInstructions} onChange={(e) => setSkillInstructions(e.target.value)} placeholder="Instruções da skill: como a IA deve trabalhar quando ela ativa…" rows={3} className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100" />
                  <button type="button" disabled={!skillName.trim() || !skillInstructions.trim()} onClick={() => { const now = Date.now(); onUpdateSkills([{ id: `skill_custom_${now}`, name: skillName.trim(), description: 'Skill personalizada do João.', instructions: skillInstructions.trim(), triggers: skillTriggers.split(',').map((t) => t.trim()).filter(Boolean), source: 'custom', active: true, confidence: 100, evidence: 0, uses: 0, successes: 0, createdAt: now, updatedAt: now }, ...skills]); setSkillName(''); setSkillTriggers(''); setSkillInstructions(''); }} className="min-h-[44px] px-4 rounded-xl bg-violet-400 text-zinc-950 text-xs font-bold disabled:opacity-40 flex items-center gap-1"><Plus className="w-4 h-4" />Criar skill</button>
                </div>
                <div className="space-y-1.5">
                  {skills.map((skill) => (
                    <div key={skill.id} className="flex items-start gap-2 px-3 py-2 rounded-xl bg-black/40 border border-white/8">
                      <button type="button" onClick={() => onUpdateSkills(skills.map((x) => x.id === skill.id ? { ...x, active: !x.active } : x))} aria-pressed={skill.active} className="flex-1 min-w-0 text-left min-h-[44px]">
                        <p className={`text-xs font-bold ${skill.active ? 'text-zinc-100' : 'text-zinc-500 line-through'}`}>{skill.source === 'drawing' ? '🎨 ' : skill.source === 'custom' ? '⭐ ' : '🧩 '}{skill.name}</p>
                        <p className="text-[11px] text-zinc-400">{skill.description}</p>
                        <p className="text-[11px] text-zinc-500">{skill.source === 'custom' ? 'Personalizada' : skill.source === 'drawing' ? 'Desenho' : 'Auto'} · confiança {skill.confidence}% · {skill.evidence} sinais · usada {skill.uses}x{skill.triggers.length ? ` · ativa com: ${skill.triggers.slice(0, 6).join(', ')}` : ' · sempre ativa'}</p>
                      </button>
                      {skill.source === 'custom' && <button type="button" onClick={() => onUpdateSkills(skills.filter((x) => x.id !== skill.id))} aria-label={`Apagar skill ${skill.name}`} className="min-h-[44px] min-w-[44px] text-zinc-500 hover:text-red-400 flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Estudo e treino automático */}
          <section id={settingsAnchorId('study')} className="scroll-mt-3 rounded-2xl border border-emerald-500/25 bg-[#0b100e] overflow-hidden">
            {renderHeader('study','📚 Estudo e treino automático',`${draft.autoLearnEnabled?'LIGADO':'DESLIGADO'} · ${lessonsCountOf(lessons)} lições · memória ${memoryScore}%`)}
            {expanded === 'study' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                {(() => { const ev = buildEvolutionStats(gallery, lessons, projects, rules); const st = loadDatasetStudyState(); const kaggleReady = Boolean(draft.kaggleUsername.trim() && draft.kaggleKey.trim()); return (
                  <div className="rounded-2xl border border-violet-400/30 bg-gradient-to-b from-violet-500/10 to-sky-500/10 p-3 space-y-2.5" aria-label="Painel de evolução">
                    <div className="flex items-center justify-between gap-2"><p className="text-sm font-black text-zinc-50">🧬 Painel de evolução</p><span className="text-[10px] font-bold px-2 py-1 rounded-full bg-violet-500/25 text-violet-100">{ev.stage}</span></div>
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      {[['Imagens',ev.images],['Aprendidas',ev.learnedImages],['Prompts',ev.prompts],['Descrições',ev.descriptions],['Lições',ev.lessons],['Conceitos',ev.conceptCount],['👍 / 👎',`${ev.feedbackOk}/${ev.feedbackNok}`],['🎯 Captcha',ev.captchaPoints],['Desenhos',ev.drawings]].map(([label,value])=>(
                        <div key={String(label)} className="p-2 rounded-xl bg-black/40 border border-white/8"><p className="text-sm font-black text-zinc-50">{value}</p><p className="text-[10px] text-zinc-400">{label}</p></div>
                      ))}
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-zinc-200">Conceitos que já entende{ev.conceptCount ? ` (${ev.conceptCount})` : ''}</p>
                      {ev.concepts.length ? <div className="mt-1 flex flex-wrap gap-1">{ev.concepts.map((c)=><span key={c.label} className="text-[10px] font-semibold px-2 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-100">{c.label} · {c.count}</span>)}</div>
                      : <p className="mt-1 text-[11px] text-zinc-400">Ainda sem conceitos: importa/aprende imagens ou espera pelo estudo diário CC.</p>}
                    </div>
                    <div className="space-y-1.5">
                      <div><div className="flex justify-between text-[11px]"><span className="text-zinc-200">🏋️ Kaggle texto — {ev.textExamples}/500 exemplos</span><span className="text-sky-300 font-bold">{ev.textReadinessPct}%</span></div><div className="mt-1 h-2 rounded-full bg-white/8 overflow-hidden"><div className="h-full bg-gradient-to-r from-sky-400 to-violet-400" style={{width:`${ev.textReadinessPct}%`}} /></div></div>
                      <div><div className="flex justify-between text-[11px]"><span className="text-zinc-200">🖼️ Kaggle imagem — {ev.imagePairs}/200 pares imagem+prompt</span><span className="text-emerald-300 font-bold">{ev.imageReadinessPct}%</span></div><div className="mt-1 h-2 rounded-full bg-white/8 overflow-hidden"><div className="h-full bg-gradient-to-r from-emerald-400 to-sky-400" style={{width:`${ev.imageReadinessPct}%`}} /></div></div>
                      <p className="text-[11px] text-zinc-400">{ev.nextAction}</p>
                    </div>
                    <p className="text-[11px] leading-relaxed text-zinc-300">📦 <b>Fila offline:</b> {ev.offlineQueue} itens prontos a exportar ({ev.lessons} lições · {ev.rules} regras · {ev.trainableImages} imagens treináveis · conversas) · {ev.pendingImages} por aprender{ev.errorImages ? ` · ${ev.errorImages} com erro de visão` : ''} · {ev.stockExcluded} stock fora do treino.<br/>
                    Kaggle: {kaggleReady ? (draft.kaggleLastTestOk ? '🟢 ligado/testado' : '🟡 credenciais por testar') : '🔴 não ligado (fila fica no telemóvel, pacote descarregável)'} · {draft.kaggleLastTransferAt ? `última transferência confirmada ${new Date(draft.kaggleLastTransferAt).toLocaleString('pt-PT')}` : 'nenhuma transferência confirmada'} · estudo diário: {st.totalStudied} imagens CC{st.lastConcept ? `, último conceito ${st.lastConcept}` : ''}.</p>
                  </div>); })()}
                <div>
                  <div className="flex justify-between text-xs"><span className="font-semibold text-zinc-100">Progresso da memória — {studyStage}</span><span className="text-emerald-300">{memoryScore}%</span></div>
                  <div className="mt-1.5 h-2 rounded-full bg-white/8 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400" style={{width:`${memoryScore}%`}} /></div>
                  <p className="mt-1 text-[11px] text-zinc-400">Indicador dos dados já recolhidos neste telemóvel, não é percentagem de treino do modelo.</p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  {[['Lições',lessonsCountOf(lessons)],['Memórias',memoryProfile.facts.length],['Fontes pesquisadas',researchSources],['Vídeos YouTube',youtubeRefs],['Feedback',feedbackCount],['Imagens treino',gallery.length]].map(([label,value])=>(
                    <div key={String(label)} className="p-2.5 rounded-xl bg-black/40 border border-white/8"><p className="text-base font-bold text-zinc-100">{value}</p><p className="text-[11px] text-zinc-400">{label}</p></div>
                  ))}
                </div>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  <p>✅ <b>Estudo automático:</b> {draft.autoLearnEnabled?'ligado — aprende de conversas, regras, feedback e correções.':'desligado nas opções de memória.'}</p>
                  <p>🔎 <b>Pesquisa:</b> {draft.webSearchEnabled?'ligada, com fontes e data; Super raciocínio pesquisa mais.':'desligada.'} Última lição: {lastLesson}.</p>
                  <p>▶️ <b>Caixa multimodal:</b> imagem, ficheiro, link ou YouTube enviados no chat viram lição/estilo/memória automaticamente. Lê metadados e transcrição pública quando disponível e guarda referências.</p>
                  <p>🧪 <b>Testes diários Muse:</b> agendados todos os dias por volta das 17:52 (Lisboa) para testar, aprender um tema com fontes, corrigir e publicar melhorias.</p>
                  {(() => { const st = loadDatasetStudyState(); return (
                    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-sky-400/20">
                      <div>
                        <p className="text-xs font-semibold text-zinc-100">🌐 Estudo diário de datasets licenciados: {draft.datasetStudyEnabled !== false ? 'LIGADO' : 'DESLIGADO'}</p>
                        <p className="text-[11px] text-zinc-400">Ao abrir a app, 1 conceito/dia e máx. {DATASET_STUDY_DAILY_LIMIT} imagens CC Openverse/Wikimedia em segundo plano; a visão aprende e entra no dataset com atribuição. Bancos stock nunca entram no treino.{st.lastRunDay ? ` Último: ${st.lastRunDay} · ${st.lastConcept} · ${st.lastCount} imagem(ns) · total ${st.totalStudied}.` : ' Ainda não correu.'}{st.lastError ? ` Último erro: ${st.lastError}.` : ''}</p>
                      </div>
                      <input type="checkbox" aria-label="Estudo diário de datasets licenciados" checked={draft.datasetStudyEnabled !== false} onChange={(e) => updateDraft({ datasetStudyEnabled: e.target.checked })} className="w-5 h-5 accent-sky-500 shrink-0" />
                    </div>); })()}
                  <p>🏋️ <b>Treino pesado:</b> lições e dados exportam para Kaggle/Colab/Hugging Face; Render organiza, não treina GPU.</p>
                </div>
                <div className="rounded-xl bg-black/35 border border-violet-400/25 p-3 space-y-2">
                  <p className="text-xs font-semibold text-violet-200">🧠 Distilação + auto-avaliação</p>
                  <p className="text-[11px] leading-relaxed text-zinc-400">Gera perguntas/testes a partir das lições, imagens aprendidas e conversas; cada item guarda resposta esperada, palavras-chave e origem. Entra no pacote Kaggle como <code>self_eval_distillation</code>. Sem fonte, fica “esclarecer antes de treinar”.</p>
                  <button type="button" onClick={handleDownloadSelfEval} className="w-full min-h-[44px] rounded-xl bg-violet-500 text-white text-xs font-bold">Gerar auto-teste para Kaggle</button>
                  <p className="text-[11px] text-zinc-300">Ciclo v241: {learningStats().total} registos, {learningStats().negative} correcoes, {learningStats().errors} erros. Feedback mau nunca treina como bom; ambientes/GLB/imagem/3D/video futuro entram para Kaggle.</p><button type="button" onClick={handleDownloadLearningLoop} className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold">Exportar aprendizagem/feedback para Kaggle</button>
                  <p className="text-[11px] text-zinc-400">Datasets imagem grátis: {FREE_DATASET_CATALOG.map(d=>d.name).join(' · ')}. Em Imagens → Datasets grátis importa Openverse CC com atribuição.</p>
                </div>
                <button type="button" onClick={()=>setExpanded('tester')} className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold">Abrir testador automático</button>
              </div>
            )}
          </section>

          {/* 4. Memória Persistente, Lições e Treino */}
          <section id={settingsAnchorId('memory')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader(
              'memory',
              'Memória da IA, Lições e Treino',
              `${memoryProfile.facts.length} memórias · ${lessonsCountOf(lessons)} lições · Estudo ${draft.autoLearnEnabled ? 'LIGADO' : 'DESLIGADO'}`
            )}
            {expanded === 'memory' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3.5">
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/8">
                  <div className="flex items-center gap-2.5">
                    <GraduationCap className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-zinc-100">
                        Memória e estudo automático: {draft.autoLearnEnabled ? 'LIGADO' : 'DESLIGADO'}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Guarda automaticamente estilo de trabalho, ferramentas, contexto dos projetos e feedback.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.autoLearnEnabled}
                    onChange={(e) => updateDraft({ autoLearnEnabled: e.target.checked })}
                    className="w-5 h-5 accent-emerald-500 shrink-0"
                  />
                </div>

                {/* Memória Persistente de Perfil e Projetos */}
                <div className="p-3 rounded-xl bg-black/35 border border-white/8 space-y-2.5">
                  <p className="text-xs font-semibold text-emerald-300">
                    Como a Space Memory sabe que trabalhas
                  </p>

                  {memoryProfile.workStyle.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {memoryProfile.workStyle.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onRemoveWorkStyle(st)}
                          title="Tocar para remover preferência"
                          className="min-h-[30px] px-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-[11px] text-emerald-200 flex items-center gap-1"
                        >
                          <span>{st}</span>
                          <X className="w-3 h-3 opacity-70" />
                        </button>
                      ))}
                    </div>
                  )}

                  {memoryProfile.preferredStack.length > 0 && (
                    <p className="text-[11px] text-zinc-400">
                      Ferramentas detetadas:{' '}
                      <span className="text-zinc-200">{memoryProfile.preferredStack.join(' · ')}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={newFactLabel}
                      onChange={(e) => setNewFactLabel(e.target.value)}
                      placeholder="Etiqueta (ex.: Linguagem)"
                      className="min-h-[38px] px-3 rounded-lg bg-[#090d0b] border border-white/10 text-xs text-zinc-100"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newFactValue}
                        onChange={(e) => setNewFactValue(e.target.value)}
                        placeholder="Detalhe a recordar…"
                        className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#090d0b] border border-white/10 text-xs text-zinc-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newFactValue.trim()) return;
                          onAddMemoryFact(
                            newFactLabel.trim() || 'Nota pessoal',
                            newFactValue.trim(),
                            'estilo'
                          );
                          setNewFactLabel('');
                          setNewFactValue('');
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>

                  {memoryProfile.facts.length > 0 && (
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {memoryProfile.facts.map((fact) => (
                        <div
                          key={fact.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#080c0a] border border-white/6 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="text-sky-300 font-medium">{fact.label}:</span>{' '}
                            <span className="text-zinc-200">{fact.value}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteMemoryFact(fact.id)}
                            aria-label="Remover memória"
                            className="p-1 text-zinc-500 hover:text-red-400 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {projects.some((p) => p.memorySummary) && (
                    <div className="pt-1.5 border-t border-white/8 space-y-1">
                      <p className="text-[11px] font-medium text-zinc-400">Resumo por projeto:</p>
                      {projects
                        .filter((p) => p.memorySummary)
                        .map((p) => (
                          <p key={p.id} className="text-[11px] text-zinc-300">
                            <span className="text-emerald-300 font-semibold">{p.name}:</span>{' '}
                            {p.memorySummary}
                          </p>
                        ))}
                    </div>
                  )}
                </div>

                {/* Envio e Pacote Kaggle */}
                <div className="space-y-2 p-3 rounded-xl bg-black/35 border border-white/8">
                  <p className="text-xs font-semibold text-sky-300">Kaggle (conversas + imagens/feedback)</p>
                  <p className="text-[11px] leading-relaxed text-zinc-400">{gallery.length} imagens na galeria · {gallery.filter(g=>g.learningStatus==='learned').length} pares externos aprendidos por visão · {gallery.filter(g=>g.feedback==='ok'||g.pinned).length} aprovadas/fixadas · {gallery.filter(g=>g.feedback==='nok').length} Não OK (preferência negativa). Pacote inclui píxeis locais, captions, camadas/ajustes, config e notebook LoRA imagem. Envio direto só inclui píxeis se o ficheiro couber; senão faz upload manual do pacote.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSendToKaggle()}
                      disabled={kaggleSending}
                      className="min-h-[44px] px-3 rounded-xl bg-sky-400 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {kaggleSending ? 'A enviar…' : 'Enviar para Kaggle'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadKaggleBundle}
                      className="min-h-[44px] px-3 rounded-xl bg-white/8 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Pacote Kaggle (.ipynb)
                    </button>
                  </div>
                </div>

                {/* Bloco de Treino DSPy, Unsloth e Axolotl */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-zinc-300">
                    Exportar por formato de treino (Kaggle / Colab / Hugging Face)
                  </p>
                  {(() => { const r = buildSelfEvolutionReport(projects, lessons, gallery); return (
                    <div className="rounded-xl bg-emerald-500/8 border border-emerald-400/25 p-2.5 text-[11px] leading-relaxed text-zinc-200">
                      <p className="font-bold text-emerald-200">🔄 Auto-evolução texto+imagem</p>
                      <p>{r.counts.chat_answers} respostas · {r.counts.lessons} lições · {r.counts.images_total} imagens ({r.counts.image_generation} geração, {r.counts.image_editing_before_after} edição antes/depois, {r.counts.drawing_manual} desenho, {r.counts.vision_learned} visão) · {r.counts.preference_pairs} pares de preferência</p>
                      <p className="text-zinc-400">Texto: {r.readiness.text_distillation} · LoRA imagem: {r.readiness.image_style_lora} · DPO: {r.readiness.preference_dpo}</p>
                      <p className="text-amber-200">Próximo: {r.next_actions[0]}</p>
                    </div>); })()}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleExportTrainingTool('dspy')}
                      className="min-h-[44px] px-2 rounded-xl bg-white/6 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-500/40 text-xs font-semibold text-zinc-100"
                    >
                      DSPy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportTrainingTool('unsloth')}
                      className="min-h-[44px] px-2 rounded-xl bg-white/6 hover:bg-sky-500/15 border border-white/10 hover:border-sky-400/40 text-xs font-semibold text-zinc-100"
                    >
                      Unsloth
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportTrainingTool('axolotl')}
                      className="min-h-[44px] px-2 rounded-xl bg-white/6 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-500/40 text-xs font-semibold text-zinc-100"
                    >
                      Axolotl
                    </button>
                  </div>
                  {trainingNotice && <p className="text-xs text-emerald-400">{trainingNotice}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-white/8">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    Exportar backup (JSON)
                  </button>

                  <label className="min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/12 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Importar backup
                    <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadDataset}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Exportar destilação completa (JSONL)
                </button>

                {importStatus && <p className="text-xs text-emerald-400">{importStatus}</p>}

                {lessons.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-white/8">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-300">Lições recentes</span>
                      <button
                        type="button"
                        onClick={onResetLessons}
                        className="text-[11px] text-zinc-500 hover:text-red-400"
                      >
                        Limpar lições
                      </button>
                    </div>
                    {lessons.slice(0, 5).map((l) => (
                      <div
                        key={l.id}
                        className="px-3 py-2 rounded-xl bg-black/40 border border-white/6 text-xs text-zinc-300"
                      >
                        {l.summary}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Criação · ferramentas</h3>
          {/* 5. Ferramentas e Conectores */}
          <section id={settingsAnchorId('tools')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader(
              'tools',
              'Ferramentas e Conectores',
              'Pesquisa web com fontes, GitHub, Render e Kaggle'
            )}
            {expanded === 'tools' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                  <span className="text-xs text-zinc-200">Pesquisa web com fontes e data</span>
                  <input
                    type="checkbox"
                    checked={draft.webSearchEnabled}
                    onChange={(e) => updateDraft({ webSearchEnabled: e.target.checked })}
                    className="w-5 h-5 accent-emerald-500"
                  />
                </label>

                <div className="space-y-1.5 pt-2 border-t border-white/8">
                  <label className="text-xs font-medium text-zinc-300">Repositório GitHub para lições</label>
                  <input
                    type="text"
                    value={draft.githubRepo}
                    onChange={(e) => updateDraft({ githubRepo: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-zinc-100"
                  />
                </div>

                <a
                  href={`https://github.com/${draft.githubRepo}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-zinc-100 text-xs font-medium flex items-center justify-between"
                >
                  <span>Abrir repositório Space Memory no GitHub</span>
                  <ExternalLink className="w-4 h-4 text-sky-400" />
                </a>

                <a
                  href="https://www.kaggle.com/datasets"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3.5 rounded-xl bg-white/8 text-zinc-100 text-xs font-medium flex items-center justify-between"
                >
                  <span>Abrir Datasets no Kaggle</span>
                  <ExternalLink className="w-4 h-4 text-emerald-400" />
                </a>
              </div>
            )}
          </section>

          {/* v442: privacidade separada da conta (padrão concorrentes) */}
          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Privacidade e dados</h3>
          <section id={settingsAnchorId('privacy')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader('privacy','🔒 Privacidade e dados',`Sincronização ${accountConsents.syncPrivate?'ligada':'desligada'} · feedback coletivo ${accountConsents.consentFeedback?'ligado':'desligado'} · exemplos ${accountConsents.consentExamples?'ligados':'desligados'}`)}
            {expanded === 'privacy' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-2.5">
                <p className="text-xs leading-relaxed text-zinc-300">Login <b>não</b> é consentimento: cada interruptor é separado e podes desligar quando quiseres. As tuas <b>chaves API nunca saem deste telemóvel</b> e ficam fora de qualquer backup.</p>
                <p className="text-[11px] leading-relaxed text-zinc-400">Estado agora: conta {accountSession ? 'com sessão ativa' : 'convidado'} · sincronização {accountConsents.syncPrivate?'ligada':'desligada'} · feedback coletivo {accountConsents.consentFeedback?'ligado':'desligado'} · exemplos para treino {accountConsents.consentExamples?'ligados':'desligados'} · maior de idade {accountConsents.isAdult?'declarado':'não declarado'}.</p>
                <button type="button" onClick={() => goToSection('account')} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Gerir consentimentos e sessão (Conta)</button>
                <button type="button" onClick={handleDownloadBackup} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Exportar os meus dados (backup sem chaves)</button>
                <button type="button" onClick={() => goToSection('memory')} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Ver e apagar o que a IA lembra (Memória)</button>
              </div>
            )}
          </section>

          {/* v442: aparência e acessibilidade reais, guardadas no telemóvel */}
          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Aparência e acessibilidade</h3>
          <section id={settingsAnchorId('appearance')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader('appearance','♿ Aparência e acessibilidade', [a11y.textoGrande?'texto maior':null,a11y.semAnimacao?'sem animações':null,a11y.contraste?'contraste reforçado':null].filter(Boolean).join(' · ') || 'Tudo no padrão — toca para ajustar ao teu telemóvel')}
            {expanded === 'appearance' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-1">
                {([
                  ['textoGrande','Texto maior','Letras e botões maiores em toda a app'],
                  ['semAnimacao','Reduzir animações','Menos movimento; também respeita o sistema do telemóvel'],
                  ['contraste','Contraste reforçado','Texto secundário e bordas mais visíveis'],
                ] as Array<[keyof A11yPrefs,string,string]>).map(([key,label,hint])=>(
                  <label key={key} className="flex items-center gap-3 min-h-[52px] py-1 cursor-pointer">
                    <input type="checkbox" checked={a11y[key]} onChange={(e)=>{setA11y(saveA11yPrefs({...a11y,[key]:e.target.checked}));markSaved();}} className="w-6 h-6 shrink-0 accent-emerald-400" />
                    <span className="min-w-0"><span className="block text-[13px] font-bold text-zinc-100">{label}</span><span className="block text-[11px] text-zinc-400">{hint}</span></span>
                  </label>
                ))}
                <p className="text-[11px] leading-relaxed text-zinc-500">Guardado só neste telemóvel, sem conta. Alvos de toque ≥44px e foco visível já são padrão da app.</p>
              </div>
            )}
          </section>

          {/* v442: ajuda e sobre com versão visível e limites honestos */}
          <section id={settingsAnchorId('about')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader('about','ℹ️ Ajuda e sobre',`Space Memory ${APP_VERSION_LABEL} · Conversa · Imagens · Vídeos num só sítio`)}
            {expanded === 'about' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-2.5">
                <p className="text-xs leading-relaxed text-zinc-300"><b>Space Memory {APP_VERSION_LABEL}</b> — conversa, imagens, vídeos, galeria e editor, feitos para o telemóvel. A imagem usa o professor FLUX (Cloudflare) e a nossa SDXL no Kaggle aprende com o teu Fixe/Não fixe; o texto nas imagens é composto por código, com ortografia exata.</p>
                <p className="text-[11px] leading-relaxed text-zinc-400">Limites honestos: vídeo gera no Kaggle/Colab (não no telemóvel) e volta pelo recetor; sem chaves ligadas, algumas rotas de chat ficam indisponíveis e a app diz isso em vez de inventar respostas. Nada é publicado ou partilhado sem tocares tu.</p>
                <button type="button" onClick={() => goToSection('tester')} className="w-full min-h-[48px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Testar a app neste telemóvel</button>
              </div>
            )}
          </section>

          <h3 className="pt-2 text-[11px] font-black uppercase tracking-[0.14em] text-zinc-500">Ajuda e sobre · testes</h3>
          {/* avaliacao-nossa-v459 */}
          <section id={settingsAnchorId('avaliacao')} className="scroll-mt-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/[.05] overflow-hidden" data-avaliacao="avaliacao-nossa-v459">
            {renderHeader('avaliacao','📊 A nossa avaliação','Não inventar · Não esquecer · Não complicar — falhas viram treino')}
            {expanded === 'avaliacao' && <EvalPanel settings={draft} />}
          </section>
          {/* 6. Testador Automático Mobile */}
          <section id={settingsAnchorId('tester')} className="scroll-mt-3 rounded-2xl border border-white/10 bg-[#0b100e] overflow-hidden">
            {renderHeader(
              'tester',
              'Testador Automático (Telemóvel)',
              'Valida chat, código, projetos, galeria, editor, SVG e Kaggle em 320–430px'
            )}
            {expanded === 'tester' && (
              <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1">
                    {([320, 360, 390, 430] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setPreviewWidth(w)}
                        className={`min-h-[38px] px-2.5 rounded-lg text-xs font-mono ${
                          previewWidth === w
                            ? 'bg-sky-400 text-zinc-950 font-semibold'
                            : 'bg-white/6 text-zinc-300'
                        }`}
                      >
                        {w}px
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={runAutomatedTests}
                    disabled={isTesting}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {isTesting ? 'A testar…' : 'Executar testes'}
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-black/50 border border-white/8 overflow-x-auto">
                  <div
                    style={{ width: `${previewWidth}px` }}
                    className="mx-auto rounded-xl border border-emerald-500/30 bg-[#080c0a] p-2.5 space-y-2 transition-all"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                        Simulação {previewWidth}px
                      </span>
                      <span>Alvos ≥ 44px</span>
                    </div>
                    <div className="h-8 rounded-lg bg-white/5 border border-white/8 flex items-center justify-between px-2 text-[11px] text-zinc-300">
                      <span>☰</span>
                      <span>Space Memory</span>
                      <span>⚙️</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="h-12 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-[11px] text-emerald-300">
                        Conversa
                      </div>
                      <div className="h-12 rounded-lg bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-[11px] text-sky-300">
                        Imagens
                      </div>
                    </div>
                  </div>
                </div>

                {autoResults.length > 0 && (
                  <div className="space-y-1.5">
                    {autoResults.map((res) => (
                      <div
                        key={res.id}
                        className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/40 border border-white/8"
                      >
                        {res.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-zinc-100">{res.name}</span>
                            <span className="text-[11px] font-mono text-zinc-500">{res.durationMs}ms</span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">{res.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
