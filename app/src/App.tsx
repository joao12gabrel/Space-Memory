import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Image as ImageIcon, Menu, MessageSquare } from 'lucide-react';
import { ChatView } from './components/ChatView';
import { ImageEditorModal } from './components/ImageEditorModal';
import { DrawingStudio } from './components/DrawingStudio'; // cv-visivel-v482 editor->desenho
import { ErrorBoundary } from './components/ErrorBoundary'; // error-boundary-v145
import { ImagesView } from './components/ImagesView';
import { VideosView } from './components/VideosView'; // v357 aba Vídeos
import { loadVideoClips } from './services/videoStudio';
import { SD_IMPROVE_SYSTEM, createSdRequest, parseSdImproved, loadSdRequests, parseChatSdRequest, isPromptOnlyRequest, saveSdRequests, sdChatReply, validateDirectPrompt } from './services/imageStudioSd'; // estudio-imagem-sd-v385
import { getChatImageEngine, resolveChatImageEngine } from './services/chatImageEngine'; // tres-modos-imagem-v417
import { buildSdxlImproveRequest, enqueueImageRequest, queueHonestNote } from './services/imageQueue'; // fila-kaggle-v417 fila-honesta-config-v420 sdxl-galeria-melhorar-v427
import { chatRefusalIfBlocked } from './services/contentSafetyV458';
import { isTraceChatRequest, traceLinesDataUrl } from './services/cvLocalV481'; // cv-visivel-v482 trace no chat // filtro-conteudo-v458 chat
import { recordNaoFixeFailure } from './services/evalToolV459'; // avaliacao-nossa-v459
import { parseFirstResultRequest, firstResultReply } from './services/firstResultV460'; // primeiro-resultado-sem-chaves-v460
import { parseForecastRequest, forecastReply } from './services/forecastV469'; // previsao-timesfm-v469
import { parseSportsRequest, sportsReply } from './services/sportsAnalysisV469'; // analise-desportiva-v469
import { parseFocusedRequest, focusedQuery, formatFocusedReply } from './services/focusedResearchV469'; // pesquisa-focada-v469
import { parseCouncilRequest, formatCouncilReply, simulateProfiles, LOCAL_CHECKLIST } from './services/councilV469'; // modo-validar-v469
import { parseProbabilityRequest, probabilityChatReply } from './services/probabilityV470'; // probabilidades-v470
import { isIdentityRequest, buildIdentityPrompt, identityPromptNote } from './services/identityPreserveV470'; // identidade-preservada-v470
import { classifyFailure, recordPromptFailure, reinforcePrompt } from './services/promptFailuresV470'; // falhas-prompt-v470
import { updateWindowMemory, getWindowMemory, windowMemoryContext, parseWindowRecall, windowRecallReply } from './services/windowMemoryV469'; // memoria-janela-v469
import { savePendingChat, clearPendingChat, loadPendingChat, shouldResumePending } from './services/pendingChatV461'; // pedido-pendente-v461 + coerencia-saudacao-v462
import { isGreetingOnly } from './services/coherenceV462'; // imagem-so-explicita-v464
import { hasAnyChatKeyV465, NO_KEY_CHAT_MESSAGE_V465 } from './services/coherenceV465'; // coerencia-v465
import { buildVideoFeedbackPrompt, isVideoFeedbackRequest } from './services/videoFeedback'; // feedback-video-chat-v429
import { importImageInbox } from './services/imageInbox'; // chat-imagem-obrigatoria-v428 chegada SDXL à bolha do chat
import { learnedPromptRules } from './services/localLightImage'; // v404 só regras aprendidas; sem Leve
import { chatVideoReply, createChatVideoDraft, createVideoPlanRequests, loadPendingVideoPlan, loadVideoPrefs, makeChatReferenceThumb, parseChatVideoRequest, planScenes, savePendingVideoPlan, saveVideoPrefs, videoPlanReply, type PendingVideoPlan } from './services/chatVideoRequest'; // v363 vídeo no chat + chat-video-plano-v478
import { chatAudioReply, parseChatAudioRequest } from './services/chatAudioV478'; // chat-audio-v478 musica/voz no chat
import { chatEditReply, createChatEditRequest, parseChatEditCommand } from './services/chatEditV478'; // chat-edicao-v478
import { loadCincoRequests, saveCincoRequests } from './services/cincoBlocosV478'; // cinco-blocos-v478 mesma fila
import { GAME_CHAT_ROUTES_ENABLED, isGameResidueRequest, noGameResidueReply, NO_GAME_RESIDUE_SUGGESTIONS } from './services/noGameResidue'; // v388 chat sem rotas de jogo
import { applyGame3DChatCommand, GAME3D_HELP, parseGame3DChatCommand } from './services/game3d'; // jogo-3d-chat-preview-v188
import { addGlbToProject, applyGameStudioAiCommand, attachGlbSource, parseGameStudioAiCommand } from './services/gameStudioAi'; // glb-datasets-gamestudio-ai-v198 threejs-glb-texturas-skinning-v208
import { detectProjectSuggestion, dismissSuggestion, isDefaultProject, isSuggestionDismissed, parseProjectIconCommand } from './services/projectAuto'; // chat-limpo-projeto-automatico-v208 projetos-so-quando-existem-icone-v210
import { importGameSource, searchGameSources } from './services/gameSources'; // controles-generos-fontes-jogo-animacao-ia-v201
import { compileTestAndUpdate, parseSandboxCommand, sandboxReport } from './services/aiSandbox'; // ai-sandbox-compilar-testar-v198
import { gameIdeaChips, gameIdeasMessage, parseGameIdeasCommand } from './services/gameIdeas'; // ideias-jogo-sprites-assets-chat-v199
import { addGameReference, deleteSavedGame, findSavedGame, gameTaskSteps, loadSavedGames, persistSavedGames, remixSavedGame, reuseFromGame, saveGameToLibrary, savedGamesSummary, stepsChecklist, backupProjectIfUnsaved } from './services/savedGames'; // v245 projetos/remix
import { sanitizeStudio3DProject, defaultStudio3DProject, type Studio3DProject } from './services/studio3d'; // v275 repor limpo // v239 validar jogo partilhado
import { applyStudio3DChatCommand, addGalleryCharacter3D, loadStudio3DProject, parseStudio3DChatCommand, sanitizeGameLogic, saveStudio3DProject, STUDIO3D_HELP } from './services/studio3d'; // studio-3d-blender-v184
import { parseWeaponChatEdit } from './services/genreAccessories'; // v302 editar arma/efeito/HUD pelo chat via hibrido
import { editBlueprintCamera, editBlueprintSystem, learnBlueprintDefaults, parseBlueprintChatEdit } from './services/blueprintEditor'; // v305 blueprint editável por chat + defaults do Fixe
import { WEAPONS } from './services/gameSwap'; // v300 nomes das armas
import { applyRealisticCommand, parseRealisticCommand } from './services/realistic3d'; // motor-realista-webgl-godot-v202
import {
  SCENE_DOCUMENT_HELP, commandReceiptsSummary, executeSceneCommand, loadSceneSnapshots,
  parseSceneChatCommand, restoreSceneSnapshot, sceneDocumentSummary, sceneSnapshotsSummary,
  undoLastSceneCommand,
} from './services/sceneDocument'; // scene-document-commandbus-glb-preflight-credits-v203
import { creditsBudgetSummary, parseCreditsChatCommand } from './services/creditsBudget'; // scene-document-commandbus-glb-preflight-credits-v203
import { AUDIO_BUS_LABEL, AUDIO_EVENT_LABEL, GAME_AUDIO_HELP, commercialMusicSourcesText, audioProfileSummary, learnAudioPreference, loadAudioProfile, parseAudioChatCommand, playGameAudio, saveAudioProfile, searchExternalSounds, startSceneAudio } from './services/gameAudio'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v205
import { CREATOR_HELP, applyCreatorCommand, isGameCreationPrompt, isOpenGameCorrection, parseCreatorCommand, parseMultiPartGameRequest } from './services/chatCreator'; // v321 correção fica no projeto aberto // v267 multi-parte // v251 precedencia criacao // chat-cria-personagem-jogo-musica-efeitos-sandbox-v216
import { GAME_CREATOR_HELP, createGameFromZero, parseGameFromZero } from './services/gameCreatorSkill'; // skill-criador-jogos-zero-fontes-datasets-imagem-v217
import { applyBlueprintToProject, blueprintMessage, buildGameBlueprint, recordBlueprintAttempt, simulateBlueprintEcs } from './services/gameBlueprintEcs'; // v252 Miniplex ECS/fontes/sistemas em falta
import { autocorrectSceneAtCreation, genreInheritanceIssues } from './services/hybridFix'; // v293 híbrido confere cena×plano antes da mensagem final; v314 herança baixa confiança
import { applySceneRefinement, isSceneRefinement } from './services/sceneRefine'; // v314 refinamento aplica à cena ou diz que não conseguiu
import { captureSceneImage, confidenceLine, currentHybridProblems, learnFeedbackRule, needsAiValidation, validateGameWithAi, verifiedConfidence } from './services/aiGameValidation'; // v296 IA Super nos pontos certos + confiança verificada
import { applyFeedbackToResearch, guessResearchGenre, markResearchReused, nextGenreToStudy, objectiveResearchQueries, recordResearch, researchNeedsStudy, researchNote, reusableResearch } from './services/researchMemory'; // v302 SerpApi ligado às IAs + pesquisa que aprende; v322 estudo por género
import { canSpendSerpApi, loadSerpApiBudget, markSerpApiStudy, recordQuotaEvent, serpApiBudgetNote } from './services/serpApiBudget'; // v322 contador/teto SerpApi; v329 ledger quota
import { applyFeedbackToGenreRules } from './services/genreRules'; // v319 regras por categoria aprendem com feedback
import { recordGameDatabaseExample } from './services/gameDatabase'; // v323 base de dados cresce com feedback
import { applyFeedbackToVisualRefs, collectVisualReferences, compareSceneWithReferences, markVisualRefsReused, recordVisualRefs, reusableVisualRefs, visualRefsNote } from './services/visualGameReferences'; // referências visuais do género + comparação com a cena
import { appliedLearningNote, recordGenreDiagnosis } from './services/fpsLife'; // v298 autoaprendizagem no ciclo
import { ROLLBACK_CHAT_NOTE, redoSceneEdit, rollbackSceneEdit, snapshotBeforeEdit } from './services/sceneSnapshots'; // v294 snapshot/rollback por edição
import { generateClosedMap } from './services/mapLife'; // v301 gerar mapa à vontade
import { GAME_CHAT_HELP, applyGameChatCommand, parseGameChatCommand } from './services/gameChatLogic'; // game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218
import { parseFeedbackCommand } from './services/feedbackRouting'; // v284 feedback antes de sandbox/gamechat
import { gamePlanMessage, isGamePlanCommand, openQuestions, isPlanConfirmation, learnConfirmedBase, loadPendingGamePlan, looksLikeGameUpdate, parseTemplateChoice, savePendingGamePlan, templatesFor, validateGamePlan, wantsDirectCreation } from './services/gameGenreBases'; // v268 pesquisa-valida-confirma
import { parseSemanticMemoryCommand, rememberSemanticNow, semanticMemorySummary } from './services/semanticMemory'; // memoria-semantica-recast-mapa-projeto-partilha-v238
import { isMapBlueprintRequest, planMapFromImageDataUrl, planMapFromPrompt } from './services/mapBlueprint'; // v238 mapa prompt/foto/planta
import { deleteProjectMemory, findProjectJournal, loadProjectJournals, parseProjectMemoryCommand, projectJournalSummary, projectListSummary, recordProjectMemory } from './services/projectMemory'; // v238 memoria exata projeto
import { SHARE_OFFLINE_EXPLANATION, decodeSharedGameHash, encodeSharedGameLink, isShareGameRequest } from './services/shareGame'; // v238 partilha offline
import { normalizeWorld3D } from './services/terrain3d'; // v238 mapa
import { appearanceFromImage } from './services/gameView'; // v235 imagem->personagem
import { applyAppearanceToObject } from './services/studio3d';
import { parseTextDesignRequest, composeTextDesign } from './services/textDesign'; // texto-design-v440 ortografia composta
import { MODELING_HELP, MODELING_PRESETS, applyModelingToProject, parseModelingChatCommand } from './services/codeModeling'; // modelacao-codigo-sculta-v209
import { ASSETS_HELP, applyTextureToObject, assetSearchQuery, licensedAssetToGalleryItem, parseAssetChatCommand, rankAssetResults, textureSourceFromGallery } from './services/assets3d'; // assets-texturas-licenciados-v192
import { addSpriteAsset, buildJs3DCode, licensedSpriteToGalleryItem, loadSpriteAssets, loadSpriteProjects, parseSpriteChatCommand, rankSpriteResults, saveSpriteAssets, saveSpriteProjects, spriteSearchQuery, upsertSpriteProject, SPRITE_HELP } from './services/spriteStudio'; // sprites-licenciados-pintar-js3d-v185
import { Mascot } from './components/Mascot';
import { APP_VERSION, APP_VERSION_LABEL, fetchLatestVersion, hasUpdate } from './services/appVersion'; // v263 versao central; v329 hash de build
import { cascadeDecision, contractReportLine, runGenreContract } from './services/genreContract'; // v329 contrato local autoridade + cascata quota
import { continueItems, keyboardOpenFor } from './services/designSystem'; // v337
import { updateDismissKey, lessonsCountOf, capLessons } from './services/phoneTestFixes'; // v338
import { wantsManualDrawing } from './services/drawingHome'; // v331 desenho manual // v330 desenho app inteira: Continuar + fonte de verdade
import { WelcomeKeysModal } from './components/WelcomeKeysModal'; // auditoria-seguranca-boas-vindas-chaves-v239
import { markWelcomeOwnKeysDone, shouldShowWelcomeOwnKeys, welcomeOwnKeysDone } from './services/securityAudit'; // v239
import { MenuDrawer } from './components/MenuDrawer';
import { CharactersPanel } from './components/CharactersPanel'; // personagens-opsis-leve-v475
import { expandCharacterMentions, applyCharacterFragment, loadCharacterPhotos, referenceImageUrl, referenceRoleLabel, mentionOrigin } from './services/charactersV475'; // personagens-opsis-leve-v475 + biblioteca-personagens-fotos-v475
import { SettingsModal, SettingsSectionId } from './components/SettingsModal';
import { accountHeaderState, captureSessionFromUrl, clearEntryChoice, loadEntryChoice, loadRecoveryPending, loadSession, recordVisitOnce, sendCollectiveFeedback, shouldShowLoginGate, visitPathForTab, type AccountSession, type EntryChoice } from './services/account'; // contas-opcionais-feedback-coletivo-v432 // pagina-login-entrada-v433 // backend-real-visitas-admin-v434
import { LoginPage } from './components/LoginPage'; // pagina-login-entrada-v433
import {
  classifyDualAiRoute,
  generateRealImageFree,
  RealImageError,
  resetProviderCooldowns,
  searchWebWithSources,
  sendChatMessage,
  callStructuredModel,
} from './services/aiRouter';
import { abPreferenceNote, preferredAbMode, recordAbChoice, cleanAbPrompt, wantsAbFromPrompt, type AbMode } from './services/chatAb'; // chat-ab-dual-v409 segunda-opiniao-ab-v418
import { recordAbProjectPreference, recordProjectPreference } from './services/projectPrefs'; // preferencias-projeto-v412
import { buildMultimodalLesson } from './services/learningInbox';
import { recordLearningEvent } from './services/learningLoop'; // aprendizagem-feedback-distilacao-kaggle-v241
import { mergeSecrets, unlockKeyVault } from './services/keyVault'; // xss-csp-cofre-chaves-token-pessoa-v243
import { inspectUpload } from './services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244
import { recordTabMemory, tabMemoryContext } from './services/tabMemory'; // v246 memoria por aba
import { parseReferenceGame, taskEfficiencySummary } from './services/taskSteps'; // v246 referencia+tempo
import { deriveAutoSkills, loadSkills, recordSkillUse, saveSkills, type SpaceSkill } from './services/skills';
import { mergeSeededLessons } from './services/seededLessons';
import { traceFeedbackLesson } from './services/traceTools'; // feedback-trace-v157
import { analyzeExternalImage, applyImageLearning } from './services/imageLearning';
import { advanceStudyState, fetchDailyStudyItems, loadDatasetStudyState, nextConcept, saveDatasetStudyState, shouldRunDatasetStudy } from './services/datasetStudy';
import {
  buildUpdatedProjectSummary,
  containsSecret,
  detectChatProjectCommand,
  extractPersistentMemories,
  isInformationalQuestion,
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
  loadProjectsIndexedDb,
  mergeProjectsByUpdated,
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
  sanitizeBackup,
  mergeGalleryItems,
  markGalleryDeleted,
  mergeImageLearningFields,
  capGalleryItems,
  STORAGE_WARNING_EVENT,
} from './services/storage';
import { parseImportedSvgToLayers } from './services/svgStudio';
import {
  buildTaskSuggestions, CHAT_GALLERY_HELP, findGalleryItem, findProjectByName,
  folderNameFrom, galleryItemLabel, isExplicitImageGalleryPrompt, parseChatGalleryTask, parseCombinedGameImage, parseImageGenerationIntent, pureGenreAsk, scoreGalleryMatch, // v311
  type ChatGalleryTask, type ImageGenerationIntent,
} from './services/chatGalleryTasks'; // chat-galeria-tarefas-v175
import { GALLERY_EFFECTS, applyEffectToDataUrl, galleryEffectById } from './services/effectsGallery';
import { markBestCandidate, bestCandidate, MAX_CHAT_IMAGE_CANDIDATES, type ChatImageCandidate } from './services/chatImageCandidates'; // v339 imagem no chat
import { recordChatImage, updateImageMemory, applyImageFeedback, referenceHintForPrompt, similarValidatedReferences, tagsFromPrompt, validationLabel } from './services/imageMemory'; // v340 memória de imagens
import { searchSerpApiImageReferences, imageReferencesNote } from './services/serpApiImageReferences'; // v341 referências SerpApi
import { imageGenerationOn, searchImageReferenceCandidates, IMAGE_GENERATION_OFF_NOTE } from './services/imageReferenceMode'; // interruptor-imagem-v444
import { parseImageQa, imageQaPrompt } from './services/imageAssist'; // v326/v340 validação visão
import { favoritePreferenceSummary, findFavoriteStyle, loadFavoriteStyles, recordFavoriteUse, saveFavoriteStyles, upsertFavoriteStyle } from './services/favoriteStyles'; // estilos-favoritos-v181
import { applyNaturalEdit, parseNaturalEdit } from './services/naturalEdit';
import { applyCustomEffectRecipe, buildCustomEffectRecipe } from './services/customEffects'; // v254
import { searchLicensedImages, triggerUnsplashDownload, type LicensedImageSource } from './services/imageWebSearch';
import { detectBorderColor, hexToRgb, removeConnectedColorBackground } from './services/colorBackground';
import { compositeEnvironment, environmentPresetFor } from './services/environmentSwap'; // fundo-ambiente-v177
import { imageUrlToBackgroundDataUrl } from './services/backgrounds'; // fundo-ambiente-v177
import { completeContour, maskAlpha, maskCoverage, runU2NetpMask, U2NETP_SIZE } from './services/backgroundRemoval'; // fundo-ambiente-v177 completar-contorno-v328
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

// chat-galeria-tarefas-v175: utilitários de imagem da camada de tarefa.
async function ensureImageDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:image/')) return url;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} ao obter a imagem`);
  const blob = await res.blob();
  if (!blob.type.startsWith('image/')) throw new Error('o ficheiro obtido não é uma imagem');
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('leitura da imagem falhou'));
    r.readAsDataURL(blob);
  });
}

async function loadCanvasImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não consegui ler esta imagem para editar.'));
    img.src = dataUrl;
  });
}

async function removeBackgroundByColor(dataUrl: string): Promise<{ url: string; coverage: number }> {
  const img = await loadCanvasImage(dataUrl);
  const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível.');
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const border = detectBorderColor(data.data, w, h);
  const result = removeConnectedColorBackground(data.data, w, h, {
    color: hexToRgb(border.hex), tolerance: 46,
  });
  if (result.coverage < 0.003 || result.coverage > 0.93) {
    throw new Error('o fundo não se separou com segurança por cor — abre no editor e usa Remover fundo IA leve');
  }
  ctx.putImageData(data, 0, 0);
  return { url: canvas.toDataURL('image/png'), coverage: result.coverage };
}

// fundo-ambiente-v177: recorta o sujeito para trocar de ambiente.
// IA leve U²-Netp primeiro (mesma do editor); se falhar, cor das bordas.
async function cutoutSubject(dataUrl: string, onStage?: (s: string) => void): Promise<{ url: string; method: string }> {
  try {
    const img = await loadCanvasImage(dataUrl);
    const small = document.createElement('canvas');
    small.width = U2NETP_SIZE; small.height = U2NETP_SIZE;
    const sctx = small.getContext('2d');
    if (!sctx) throw new Error('Canvas indisponível.');
    sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(img, 0, 0, U2NETP_SIZE, U2NETP_SIZE);
    const rgba = sctx.getImageData(0, 0, U2NETP_SIZE, U2NETP_SIZE).data;
    const mask = await runU2NetpMask(rgba, (stage) => {
      if (stage === 'modelo') onStage?.('A descarregar a IA leve U²-Netp (4,6 MB, só na 1ª vez)…');
      else if (stage === 'inferencia') onStage?.('A recortar o sujeito no telemóvel…');
    });
    const coverage = maskCoverage(mask);
    if (coverage < 0.02 || coverage > 0.95) throw new Error('a IA leve não encontrou um sujeito claro');
    const scale = Math.min(1, 1536 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(8, Math.round(img.naturalWidth * scale));
    const h = Math.max(8, Math.round(img.naturalHeight * scale));
    const off = document.createElement('canvas'); off.width = w; off.height = h;
    const octx = off.getContext('2d');
    if (!octx) throw new Error('Canvas indisponível.');
    octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
    octx.drawImage(img, 0, 0, w, h);
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = U2NETP_SIZE; maskCanvas.height = U2NETP_SIZE;
    const mctx = maskCanvas.getContext('2d');
    if (!mctx) throw new Error('Canvas indisponível.');
    const maskData = mctx.createImageData(U2NETP_SIZE, U2NETP_SIZE);
    for (let i = 0; i < mask.length; i++) {
      maskData.data[i * 4] = 255; maskData.data[i * 4 + 1] = 255; maskData.data[i * 4 + 2] = 255;
      maskData.data[i * 4 + 3] = Math.round(maskAlpha(mask[i]) * 255);
    }
    mctx.putImageData(maskData, 0, 0);
    const scaled = document.createElement('canvas'); scaled.width = w; scaled.height = h;
    const smctx = scaled.getContext('2d');
    if (!smctx) throw new Error('Canvas indisponível.');
    smctx.imageSmoothingEnabled = true; smctx.imageSmoothingQuality = 'high';
    smctx.drawImage(maskCanvas, 0, 0, w, h);
    const imageData = octx.getImageData(0, 0, w, h);
    const alpha = smctx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < imageData.data.length; i += 4) {
      imageData.data[i + 3] = Math.round(imageData.data[i + 3] * (alpha[i + 3] / 255));
    }
    // completar-contorno-v328: fechar falhas, suavizar borda, limpar franja.
    completeContour(imageData.data, w, h);
    octx.putImageData(imageData, 0, 0);
    return { url: off.toDataURL('image/png'), method: `IA leve U²-Netp + contorno completado (sujeito ${Math.round(coverage * 100)}% da foto)` };
  } catch {
    const removed = await removeBackgroundByColor(dataUrl);
    return { url: removed.url, method: `cor das bordas (fundo removido ${Math.round(removed.coverage * 100)}%)` };
  }
}

async function drawTextOverlay(dataUrl: string, text: string): Promise<string> {
  const img = await loadCanvasImage(dataUrl);
  const scale = Math.min(1, 1536 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível.');
  ctx.drawImage(img, 0, 0, w, h);
  const fontSize = Math.max(20, Math.round(w / 14));
  ctx.font = `800 ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = Math.max(3, fontSize / 9);
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.fillStyle = '#ffffff';
  const y = h - Math.round(h * 0.045);
  ctx.strokeText(text, w / 2, y, w * 0.92);
  ctx.fillText(text, w / 2, y, w * 0.92);
  return canvas.toDataURL('image/png');
}


// v302: estudo/análise do jogo com o motor de busca do Joao (SerpApi nas
// Definições) ligado às IAs: consultas objetivas do género; pesquisa
// confirmada por «Fixe» é reutilizada sem pesquisar tudo de novo.
async function researchForGame(prompt: string, settings: AppSettings): Promise<{ sources: Array<{title:string;url:string;origin:string;snippet?:string;imageUrl?:string;license?:string;attribution?:string}>; note: string }> {
  const genre = guessResearchGenre(prompt);
  const serpOn = !!settings.serpApiKey?.trim();
  // v322: variante nova (penáltis/câmaras/esconde…) ou pesquisa velha/falhada
  // força estudo fresco; confirmada e recente reutiliza sem gastar quota.
  const variantAsk = /penalti|camaras|casa abandonada|esconde|ondas|sobreviv/i.test(prompt);
  const reused = reusableResearch(genre);
  if (reused && !researchNeedsStudy(genre) && !variantAsk) { markResearchReused(genre); recordQuotaEvent('poupança SerpApi', `género ${genre} conhecido com pesquisa confirmada — 0 consultas`); return { sources: reused.sources, note: researchNote({ genre, reused: true, serpApiOn: serpOn, sources: reused.sources.length }) }; }
  const queries = objectiveResearchQueries(prompt, genre);
  // Com chave e orçamento: 2 consultas objetivas (regras + HUD/exclusões);
  // a 3.ª (visual/YouTube) entra nas referências visuais. Sem chave/teto: 1
  // consulta só com fontes grátis, dito na nota.
  const wanted = serpOn && canSpendSerpApi(2).ok ? queries.slice(0, 2) : queries.slice(0, 1);
  const before = loadSerpApiBudget().monthCount;
  const results = await Promise.all(wanted.map((q) => searchWebWithSources(q, settings).catch(() => ({ sources: [] as never[] }))));
  const seen = new Set<string>();
  const sources = results.flatMap((r) => r.sources)
    .filter((x) => x.url && !seen.has(x.url) && seen.add(x.url))
    .slice(0, 8)
    .map((x) => ({ title: x.title, url: x.url, origin: x.origin || 'Web', snippet: x.snippet, imageUrl: x.imageUrl, license: x.license, attribution: x.attribution }));
  const relevant = validateGamePlan(prompt, sources).sources;
  recordResearch(genre, queries, relevant.length ? relevant : sources);
  const spent = Math.max(0, loadSerpApiBudget().monthCount - before);
  return { sources, note: researchNote({ genre, reused: false, serpApiOn: serpOn, sources: relevant.length, serpApiQueries: spent, budgetNote: serpOn ? serpApiBudgetNote() : undefined }) };
}
// v322 estudo periódico: 1 género/dia sem pesquisa confirmada ou com regra
// antiga, só com chave SerpApi + orçamento + pesquisa web ligada. Guarda
// como pesquisa aprendida (por confirmar) e nota visível nas Definições.
async function dailySerpApiStudy(settings: AppSettings): Promise<void> {
  if (!settings.serpApiKey?.trim() || !settings.webSearchEnabled) return;
  if (loadSerpApiBudget().lastStudyDay === new Date().toISOString().slice(0, 10)) return;
  const genre = nextGenreToStudy();
  if (!genre || !canSpendSerpApi(2).ok) return;
  const queries = objectiveResearchQueries(genre, genre).slice(0, 2);
  const before = loadSerpApiBudget().monthCount;
  const results = await Promise.all(queries.map((q) => searchWebWithSources(q, settings).catch(() => ({ sources: [] as never[] }))));
  const seen = new Set<string>();
  const sources = results.flatMap((r) => r.sources)
    .filter((x) => x.url && !seen.has(x.url) && seen.add(x.url))
    .slice(0, 8)
    .map((x) => ({ title: x.title, url: x.url, origin: x.origin || 'Web', snippet: x.snippet }));
  if (!sources.length) return; // sem fontes reais não se marca estudo feito
  recordResearch(genre, queries, sources);
  const spent = Math.max(0, loadSerpApiBudget().monthCount - before);
  markSerpApiStudy(`Estudo de hoje: pesquisei agora com SerpApi o género ${genre} (${spent} consulta(s), ${sources.length} fontes guardadas por confirmar — «Fixe» numa criação desse género confirma). ${serpApiBudgetNote()}`);
}

// v296: validação Super + confiança verificada na criação de jogo.
// Só não chama modelo quando a confiança local já é alta por provas
// (género claro + fontes + diagnóstico limpo); sem chave, fallback honesto.
async function aiGameCheckNote(settings: AppSettings, input: {
  prompt: string; genre: string; label: string; project: Studio3DProject;
  relevantSources: number; onStatus?: (s: string) => void;
}): Promise<string> {
  const problems = currentHybridProblems(input.project);
  const divergences = genreInheritanceIssues(input.project); // v314 herança nomeada baixa a confiança
  const genreKnown = !!input.genre && !/adventure|generic/i.test(input.genre);
  const contract = runGenreContract(input.project, input.genre); // v329 autoridade local
  const local = verifiedConfidence({ prompt: input.prompt, genreKnown, relevantSources: input.relevantSources, diagnosisClean: problems.length === 0 && contract.ok, divergences });
  const cascade = cascadeDecision({ contractOk: contract.ok, confidence: local.score, hybridProblems: problems.length });
  const need = needsAiValidation({ prompt: input.prompt, confidence: local.score, hybridProblems: problems.length + contract.failed });
  const learned = [appliedLearningNote(input.prompt), recordGenreDiagnosis(input.genre, problems.length)].filter(Boolean).join('\n'); // v298 aplica aprendido + mede diagnóstico (feedbackRulesNote continua no validador)
  if (!need.needed || !cascade.callCritic) {
    recordQuotaEvent('poupança crítico/visão', cascade.reason);
    return `\n${contractReportLine(contract)}\n${confidenceLine(local, `Validação IA: ${cascade.reason}.`)}${learned ? `\n${learned}` : ''}`;
  }
  input.onStatus?.(`🧠 Validação Super (${need.reasons.join(' · ')}) — principal + crítico…`);
  await new Promise((r) => setTimeout(r, 650)); // deixa o Estúdio desenhar para fotografar a cena
  const image = cascade.callVision ? captureSceneImage() : null; // v329 visão só quando vale a quota
  const result = await validateGameWithAi(settings, {
    prompt: input.prompt, localGenre: input.genre, localLabel: input.label,
    project: input.project, problems, imageDataUrl: image || undefined,
  });
  const final = verifiedConfidence({ prompt: input.prompt, genreKnown, relevantSources: input.relevantSources, diagnosisClean: problems.length === 0, aiVerdict: result.verdict, visionRan: !!image && result.ran, divergences });
  const visionNote = image && result.ran ? 'Visão da cena: sim (fotografia reduzida da cena aplicada).' : 'Visão da cena: não — comparei dados × plano (sem fotografia/modelo de visão agora).';
  const missingNote = result.verdict?.missing.length ? `\n🛠 Para corrigir num clique/chat: diz “corrige: ${result.verdict.missing.slice(0, 3).join(', ')}” ou abre Jogo 3D → Jogo jogável → Híbrido.` : '';
  // Referências visuais do género (licenciadas/YouTube leve) comparadas com
  // a fotografia da cena; aprendidas por género como a pesquisa de texto.
  let visualNote = '';
  try {
    const vGenre = guessResearchGenre(`${input.genre} ${input.prompt}`);
    const reusedRefs = reusableVisualRefs(vGenre);
    const refs = reusedRefs ? reusedRefs.refs : await collectVisualReferences(settings, input.prompt);
    if (reusedRefs) markVisualRefsReused(vGenre);
    const comparison = await compareSceneWithReferences(settings, { prompt: input.prompt, genre: vGenre, sceneImageDataUrl: image || undefined, refs });
    if (!reusedRefs && refs.length) recordVisualRefs(vGenre, refs, [...comparison.divergences, ...comparison.missing]);
    const fixList = [...comparison.divergences, ...comparison.missing.map((m) => `falta: ${m}`), ...comparison.extra.map((e) => `a mais: ${e}`)];
    visualNote = `\n${visualRefsNote(refs, { reused: !!reusedRefs, genre: vGenre, serpApiOn: !!settings.serpApiKey?.trim() })}\n${comparison.note}${fixList.length ? `\n🎨 Divergências face às referências: ${fixList.slice(0, 5).join(' · ')}. Para corrigir: diz “corrige: ${fixList[0]}” ou Jogo 3D → Jogo jogável → Híbrido.` : ''}`;
  } catch { visualNote = '\n🖼 Referências visuais: falhou a recolha/comparação agora — sem referências inventadas.'; }
  return `\n${contractReportLine(contract)}\n${confidenceLine(final, result.note)} ${visionNote}${missingNote}${visualNote}${learned ? `\n${learned}` : ''}`;
}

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
  const [projectsHydrated, setProjectsHydrated] = useState(false); // v268
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [skills, setSkills] = useState<SpaceSkill[]>(() => loadSkills());

  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const [openDrawingSignal, setOpenDrawingSignal] = useState(0); // v331 chat -> desenho manual
  const [entryChoice, setEntryChoice] = useState<EntryChoice | null>(() => loadEntryChoice()); // v433 gate login
  const [accountSession, setAccountSession] = useState<AccountSession | null>(() => loadSession());
  const [recoveryPending, setRecoveryPending] = useState(false); // v437
  useEffect(() => { void captureSessionFromUrl().then((sess) => { if (sess) { setAccountSession(sess); setEntryChoice('account'); } setRecoveryPending(loadRecoveryPending()); }); }, []); // v432/v433 link mágico // v437 recuperação
  useEffect(() => { const onReset = () => { setAccountSession(null); setEntryChoice(null); }; window.addEventListener('sm-entry-reset', onReset); return () => window.removeEventListener('sm-entry-reset', onReset); }, []); // v433 logout volta ao login
  useEffect(() => { recordVisitOnce(visitPathForTab(activeTab, shouldShowLoginGate(accountSession, entryChoice)), accountSession ? 'account' : entryChoice === 'guest' ? 'guest' : 'unknown'); }, []); // v434 contador visitas 1x/sessão, sem dados pessoais
  useEffect(() => { recordTabMemory(activeTab, activeProjectId, `Aba ${activeTab} aberta neste projeto`); }, [activeTab, activeProjectId]); // v246
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [charactersOpen, setCharactersOpen] = useState(false); // personagens-opsis-leve-v475
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId | null>(null);
  const [editingImage, setEditingImage] = useState<GalleryItem | null>(null);
  const [drawingTrace, setDrawingTrace] = useState<{ traceUrl: string; prompt?: string } | null>(null); // cv-visivel-v482
  // v239: boas-vindas so instalacao nova sem chaves e sem trabalho anterior.
  const [welcomeOpen, setWelcomeOpen] = useState(() => shouldShowWelcomeOwnKeys(settings, welcomeOwnKeysDone(), projects.some((project) => (project.conversations || []).some((conversation) => conversation.messages.length > 0)) || gallery.length > 0));
  const [pendingSharedGame, setPendingSharedGame] = useState<{ name: string; scene: unknown; world?: unknown } | null>(null);

  const [isThinking, setIsThinking] = useState(false);
  const [mascotDone, setMascotDone] = useState(false); // boneco-estados-v461
  const wasThinkingRef = useRef(false);
  useEffect(() => {
    if (wasThinkingRef.current && !isThinking) {
      setMascotDone(true);
      const t = setTimeout(() => setMascotDone(false), 2000);
      return () => clearTimeout(t);
    }
    wasThinkingRef.current = isThinking;
  }, [isThinking]);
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
  const chatRunRef = useRef(0);
  const chatBusyRef = useRef(false);
  const imageRunRef = useRef(0);
  const imageBusyRef = useRef(false);
  const [storageWarning, setStorageWarning] = useState('');
  const [updateVersion, setUpdateVersion] = useState<{version:number;hash:string} | null>(null); // v263 v338 hash junto
  useEffect(() => { let alive = true; const check = () => { void fetchLatestVersion().then((v) => { if (!alive) return; if (hasUpdate(v) && localStorage.getItem(updateDismissKey(v!.version, v!.hash)) !== '1') setUpdateVersion({version:v!.version,hash:v!.hash}); else setUpdateVersion(null); }); }; check(); const iv = window.setInterval(check, 60000); const vis = () => { if (!document.hidden) check(); }; document.addEventListener('visibilitychange', vis); return () => { alive = false; window.clearInterval(iv); document.removeEventListener('visibilitychange', vis); }; }, []); // v274 banner re-verifica (app aberta muito tempo / Pages atrasado) // v329 hash
  useEffect(() => { const t = window.setTimeout(() => { void dailySerpApiStudy(loadSettings()).catch(() => {}); }, 5000); return () => window.clearTimeout(t); }, []); // v322 estudo SerpApi 1 género/dia, só com chave+orçamento
  useEffect(() => {
    const onWarning = (e: Event) => setStorageWarning(String((e as CustomEvent).detail || 'Armazenamento cheio.'));
    window.addEventListener(STORAGE_WARNING_EVENT, onWarning);
    return () => window.removeEventListener(STORAGE_WARNING_EVENT, onWarning);
  }, []);

  // v238: abrir link partilhado #jogo= importa o jogo (offline, sem servidor),
  // com backup automatico do projeto atual antes de substituir.
  useEffect(() => {
    if (!window.location.hash.startsWith('#jogo=')) return;
    let alive = true;
    void decodeSharedGameHash(window.location.hash).then((shared) => {
      if (!alive || !shared) return;
      // v239: link externo nunca substitui sem confirmacao da pessoa.
      setPendingSharedGame({ name: shared.name, scene: shared.scene, world: shared.world });
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (projectsHydrated) saveProjects(projects); }, [projects, projectsHydrated]); // v268 nao apagar IDB antes de hidratar
  useEffect(() => { let alive = true; loadProjectsIndexedDb().then((stored) => { if (!alive) return; if (stored.length) setProjects((prev) => mergeProjectsByUpdated(prev, stored)); setProjectsHydrated(true); }).catch(() => { if (alive) setProjectsHydrated(true); }); return () => { alive = false; }; }, []);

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
        // Estado atual ganha; apagadas (tombstones) nunca ressuscitam.
        setGallery((prev) => mergeGalleryItems(prev, stored));
      }
      setGalleryHydrated(true);
    }).catch(() => { if (alive) setGalleryHydrated(true); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (galleryHydrated) saveGallery(gallery);
  }, [gallery, galleryHydrated]);

  useEffect(() => {
    let alive = true;
    void unlockKeyVault().then(() => { if (alive) setSettings((prev) => mergeSecrets(prev)); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // v208: propõe projeto pelo tema (Sim/Não), só em projeto genérico.
  const [suggestionTick, setSuggestionTick] = useState(0);
  const projectSuggestion = useMemo(() => {
    void suggestionTick;
    if (activeProject.topic || !/^(geral|conversa geral|projeto|novo projeto)$/i.test(activeProject.name.trim())) return null;
    const found = detectProjectSuggestion(
      activeConversation.messages.filter((m) => m.role === 'user').map((m) => m.content),
      projects.map((p) => p.name),
    );
    const lastUser=[...activeConversation.messages].reverse().find(m=>m.role==='user')?.content||''; if(/pre[- ]?visualizar|jogar|cria.*jogo|apaga.*jogo/i.test(lastUser)) return null; // v254 popup nao bloqueia preview
    return found && !isSuggestionDismissed(found.topic, activeConversation.id) ? found : null;
  }, [activeProject, activeConversation, projects, suggestionTick]);

  const applicableRules = useMemo(
    () =>
      rules.filter((r) => {
        if (!r.active) return false;
        if (r.scope === 'general') return true;
        if (r.scope === 'project') return r.projectId === activeProject.id;
        return r.chatId === activeConversation.id;
      }),
    [rules, activeProject.id, activeConversation.id]
  );

  const addLessonSilently = (lesson: Omit<LearnedLesson, 'id' | 'createdAt'>) => {
    if (!settings.autoLearnEnabled) return;
    recordLearningEvent(lesson.summary, lesson.context || lesson.category, lesson.sentiment); // v241
    setLessons((prev) => capLessons([
      {
        ...lesson,
        id: `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      },
      ...prev,
    ]));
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

  // chat-imagem-obrigatoria-v428: SDXL pendente no chat — importa a
  // inbox mesmo estando na Conversa e preenche a bolha quando chega
  // (antes só entrava na Galeria e o chat ficava só com texto).
  const chatInboxBusyRef = useRef(false);
  const projectsRef428 = useRef(projects); projectsRef428.current = projects;
  const galleryRef428 = useRef(gallery); galleryRef428.current = gallery;
  const settingsRef428 = useRef(settings); settingsRef428.current = settings;
  useEffect(() => {
    const tick = async () => {
      if (document.hidden || chatInboxBusyRef.current) return;
      const pending = projectsRef428.current.some((pr) => (pr.conversations || []).some((c) => c.messages.some((m) => m.generatedImage?.queueRequestId && m.generatedImage.state === 'gerando')));
      if (!pending) return;
      const st = settingsRef428.current;
      if (!st.renderApiUrl?.trim() || !st.renderToken?.trim()) return;
      chatInboxBusyRef.current = true;
      try {
        const items = await importImageInbox({ serverUrl: st.renderApiUrl, token: st.renderToken }, activeProjectId, galleryRef428.current.map((g) => g.id));
        if (items.length) setGallery((prev) => capGalleryItems([...items.filter((i) => !prev.some((g) => g.id === i.id)), ...prev]));
      } catch { /* recetor a acordar: tenta no próximo ciclo */ }
      finally { chatInboxBusyRef.current = false; }
    };
    void tick();
    const iv = window.setInterval(() => { void tick(); }, 12000);
    return () => window.clearInterval(iv);
  }, [activeProjectId]);
  useEffect(() => {
    // Chegou à Galeria com tag fila:<requestId> -> mesma imagem na bolha.
    const byQueue = new Map(gallery.flatMap((g) => (g.tags || []).filter((t) => t.startsWith('fila:')).map((t) => [t.slice(5), g] as const)));
    if (!byQueue.size) return;
    setProjects((prev) => {
      let changed = false;
      const next = prev.map((pr) => {
        const convs = (pr.conversations || []).map((c) => {
          const msgs = c.messages.map((m) => {
            const gi = m.generatedImage;
            if (!gi?.queueRequestId || gi.state !== 'gerando') return m;
            const item = byQueue.get(gi.queueRequestId);
            if (!item) return m;
            changed = true;
            return { ...m, providerLabel: 'Imagem gerada · SDXL no chat',
              content: `✅ **SDXL chegou** — imagem aqui no chat e guardada na **Galeria** (${item.provider}). Diz **Fixe** ou **Não fixe** para aprender.`,
              generatedImage: { ...gi, id: item.id, url: item.imageUrl, prompt: item.prompt, saved: true, state: 'pronta' as const, provider: item.provider, width: item.width, height: item.height } };
          });
          return msgs.some((m, i) => m !== c.messages[i]) ? { ...c, messages: msgs } : c;
        });
        if (!convs.some((c, i) => c !== (pr.conversations || [])[i])) return pr;
        const active = convs.find((c) => c.id === pr.activeConversationId) ?? convs[0];
        return { ...pr, conversations: convs, messages: active?.messages || pr.messages };
      });
      return changed ? next : prev;
    });
  }, [gallery]);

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

  // v208 aceitar/recusar projeto automático proposto pelo tema.
  const handleAcceptProjectSuggestion = () => {
    if (!projectSuggestion) return;
    const id = `proj_${Date.now()}`;
    const conv = { ...activeConversation, id: `conv_${Date.now()}`, updatedAt: Date.now() };
    const nextProject: Project = {
      id, name: projectSuggestion.name, icon: projectSuggestion.icon, color: projectSuggestion.color,
      topic: projectSuggestion.topic, skillSummary: projectSuggestion.skillSummary,
      memorySummary: projectSuggestion.skillSummary, topicKeywords: projectSuggestion.keywords,
      createdAt: Date.now(), updatedAt: Date.now(), messages: conv.messages,
      conversations: [conv], activeConversationId: conv.id,
    };
    setProjects((prev) => [...prev, nextProject]);
    setActiveProjectId(id);
    addLessonSilently({ category: 'fact', sentiment: 'positive',
      summary: `Projeto automático aceite: ${projectSuggestion.icon} ${projectSuggestion.name} — ${projectSuggestion.skillSummary}` });
  };
  const handleDismissProjectSuggestion = () => {
    if (!projectSuggestion) return;
    dismissSuggestion(projectSuggestion.topic, activeConversation.id);
    setSuggestionTick((v) => v + 1);
  };

  const handleUpdateProjectIcon = (id: string, icon: string) => {
    const clean = icon.trim().slice(0, 8);
    if (!clean) return;
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, icon: clean, updatedAt: Date.now() } : p)));
  };

  const handleRenameProject = (id: string, newName: string) => {
    const clean = newName.trim();
    if (!clean) return;
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: clean, updatedAt: Date.now() } : p))
    );
  };

  const handleDeleteProject = (id: string) => {
    // v270 (pedido do Joao): apagar o projeto no X apaga TUDO dele —
    // conversas e imagens desse projeto (antes as imagens mudavam de pasta
    // e parecia que o X nao funcionava). Confirmacao visivel no menu.
    setGallery((prev) => prev.filter((g) => (g.projectId || 'geral') !== id));
    deleteProjectMemory(id);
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

  const handleSelectProjectConversation = (projectId: string, convId: string) => {
    setProjects((prev) => prev.map((rawProj) => {
      if (rawProj.id !== projectId) return rawProj;
      const proj = normalizeProject(rawProj);
      const found = (proj.conversations || []).find((c) => c.id === convId);
      return found ? { ...proj, activeConversationId: found.id, messages: found.messages } : proj;
    }));
    setActiveProjectId(projectId);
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
    const ctrl = chatAbortRef.current;
    ctrl?.abort();
    setThinkingStatus('A parar…');
    // Não libertar já para um envio concorrente: espera o run assentar.
    // Se pendurar, força ao fim de 8s invalidando o token desse run.
    const runAtStop = chatRunRef.current;
    window.setTimeout(() => {
      if (chatRunRef.current === runAtStop && chatBusyRef.current) {
        chatRunRef.current += 1;
        chatBusyRef.current = false;
        if (chatAbortRef.current === ctrl) chatAbortRef.current = null;
        setIsThinking(false);
        setThinkingStatus('');
        setStreamingMessage(null);
      }
    }, 8000);
  };

  const handleForceLocalNow = () => {
    // Sem motor local enlatado: parar é parar; nova tentativa vai a modelo real.
    handleStopThinking();
  };

  // chat-galeria-tarefas-v175: camada de tarefa — executa pedidos de
  // galeria/imagem feitos no chat com as ferramentas reais da app.
  const executeChatGalleryTask = async (
    task: ChatGalleryTask,
    userMessage: ChatMessage,
    attachments: ChatAttachment[],
  ): Promise<void> => {
    const projectId = activeProject.id;
    const convId = activeConversation.id;
    mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage], {
      autoTitle: deriveConversationTitle(task.instruction),
    });
    setIsThinking(true);
    setThinkingStatus('Passo 1 · A perceber a tarefa da galeria (Galeria/editor)…'); // passos-vivos-chat-v193
    const done: string[] = [];
    const problems: string[] = [];
    let nextGallery = [...gallery];
    let nextProjects = [...projects];
    let targetFolder: Project | undefined;
    let focusItem: GalleryItem | undefined;
    let resultItem: GalleryItem | undefined;
    let listItems: GalleryItem[] = [];
    let openEditorItem: GalleryItem | undefined;

    const ensureFolder = (name: string): Project => {
      const existing = findProjectByName(nextProjects, name);
      if (existing) { targetFolder = existing; return existing; }
      const baseConv = createDefaultConversation('Conversa geral', []);
      const folder: Project = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name, createdAt: Date.now(), updatedAt: Date.now(), messages: [],
        conversations: [baseConv], activeConversationId: baseConv.id,
      };
      nextProjects = [...nextProjects, folder];
      targetFolder = folder;
      done.push(`📁 Pasta “${name}” criada`);
      return folder;
    };

    try {
      // Anexo de imagem vira foto da galeria e alvo da tarefa.
      const imageAttachment = attachments.find((a) => a.kind === 'image' && a.dataUrl);
      if (imageAttachment && !task.mention) {
        focusItem = {
          id: `img_chat_${Date.now()}`,
          projectId,
          prompt: imageAttachment.name.replace(/\.[^.]+$/, ''),
          name: imageAttachment.name.replace(/\.[^.]+$/, ''),
          mode: 'real', provider: 'Anexo do chat', imageUrl: imageAttachment.dataUrl!,
          createdAt: Date.now(), width: imageAttachment.width || 512,
          height: imageAttachment.height || 512, sourceKind: 'imported',
          originalFileName: imageAttachment.name, learningStatus: 'pending',
        };
        nextGallery = [focusItem, ...nextGallery];
        done.push(`🖼️ Foto anexada guardada na galeria (“${galleryItemLabel(focusItem)}”)`);
      } else if (task.mention) {
        const found = findGalleryItem(nextGallery, task.mention);
        if (found) {
          focusItem = found.item;
          if (found.alternatives.length && found.score < 90) {
            done.push(`🎯 Escolhi “${galleryItemLabel(found.item)}” para @${task.mention} (também havia: ${found.alternatives.map(galleryItemLabel).join(', ')})`);
          }
        } else {
          problems.push(`Não encontrei nenhuma foto para @${task.mention}. Escreve \`/myphotos\` para veres os nomes, ou \`/search ${task.mention}\` para importar das bibliotecas.`);
        }
      } else if (task.useLatest) {
        focusItem = nextGallery.find((g) => (g.projectId || 'geral') === projectId) || nextGallery[0];
        if (!focusItem) problems.push('A galeria ainda está vazia — anexa uma foto, gera uma imagem ou usa `/search gato`.');
      }

      for (const step of task.steps) {
        if (step.kind === 'help') { done.push('Ajuda da galeria abaixo 👇'); continue; }
        if (step.kind === 'list') {
          let pool = [...nextGallery].sort((a, b) => b.createdAt - a.createdAt);
          if (task.mention) pool = pool.filter((g) => scoreGalleryMatch(g, task.mention!) >= 30);
          listItems = pool.slice(0, 12);
          done.push(listItems.length
            ? `📸 ${pool.length} foto(s) na galeria — toca numa miniatura para abrir ou editar`
            : '📸 A galeria está vazia. Usa `/search gato` ou anexa uma foto.');
          continue;
        }
        if (step.kind === 'create-folder' && step.folderName) { ensureFolder(step.folderName); continue; }
        if (step.kind === 'web-search' && step.query) {
          setThinkingStatus(`A pesquisar “${step.query}” nas bibliotecas licenciadas…`);
          const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
          if (settings.pexelsKey.trim()) sources.push('Pexels');
          if (settings.pixabayKey.trim()) sources.push('Pixabay');
          if (settings.unsplashKey.trim()) sources.push('Unsplash');
          const outcome = await searchLicensedImages(step.query, {
            sources, limit: 12,
            keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey },
          });
          const moveStep = task.steps.find((s) => s.kind === 'move');
          const dest = moveStep?.folderName ? ensureFolder(moveStep.folderName) : undefined;
          const fresh = outcome.results
            .filter((r) => !nextGallery.some((g) => g.sourceUrl && g.sourceUrl === r.sourceUrl))
            .slice(0, 4);
          const imported: GalleryItem[] = fresh.map((r) => ({
            id: `img_web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            projectId: dest?.id || projectId, prompt: r.title, name: r.title, mode: 'real',
            provider: `${r.source} · ${r.license}`, imageUrl: r.imageUrl, createdAt: Date.now(),
            width: r.width || 512, height: r.height || 512, sourceKind: 'imported', tags: r.tags,
            description: r.attribution, sourceUrl: r.sourceUrl, creator: r.creator,
            license: r.license, attribution: r.attribution,
            learningStatus: r.trainingExcluded ? undefined : 'pending',
            trainingExcluded: r.trainingExcluded || undefined,
          }));
          for (const r of fresh) if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, settings.unsplashKey || '');
          nextGallery = [...imported, ...nextGallery];
          listItems = imported;
          focusItem = imported[0] || focusItem;
          resultItem = imported[0] || resultItem;
          done.push(imported.length
            ? `🌐 Importei ${imported.length} imagem(ns) licenciada(s) de “${step.query}”${dest ? ` para a pasta “${dest.name}”` : ''} (atribuição guardada)`
            : `🌐 Sem imagens novas para “${step.query}”${outcome.errors.length ? ` (${outcome.errors[0]})` : ''}`);
          continue;
        }

        if (step.kind === 'custom-effect') { // v254 inventa, aplica e guarda
          if (!focusItem) { problems.push('Anexa uma foto ou escolhe com @nome para eu criar e aplicar o efeito novo.'); continue; }
          const recipe = buildCustomEffectRecipe(task.instruction, step.customEffectName);
          setThinkingStatus(`A criar efeito novo “${recipe.name}”: ${recipe.description}…`);
          const source = focusItem;
          const url = await applyCustomEffectRecipe(await ensureImageDataUrl(source.imageUrl), recipe);
          const savedFav = upsertFavoriteStyle(loadFavoriteStyles(), { name:recipe.name, effectId:recipe.steps[0], effectLabel:recipe.name, kind:'code', intensity:88, opts:recipe.opts, recipe:recipe.steps, source:'chat', rating:'ok' });
          if (savedFav.saved) saveFavoriteStyles(savedFav.list);
          const dims = await loadCanvasImage(url).then((img)=>({width:img.naturalWidth,height:img.naturalHeight})).catch(()=>({width:source.width,height:source.height}));
          const moveStep = task.steps.find((x) => x.kind === 'move');
          const dest = moveStep?.folderName ? ensureFolder(moveStep.folderName) : undefined;
          resultItem = { ...source, id:`img_chat_custom_${Date.now()}`, projectId: dest?.id || source.projectId || projectId, name:`${galleryItemLabel(source)} · ✨ ${recipe.name}`.slice(0,60), imageUrl:url, originalUrl:source.originalUrl||source.imageUrl, layers:undefined, adjustments:undefined, svgCode:undefined, createdAt:Date.now(), width:dims.width, height:dims.height, provider:'Chat · efeito novo criado', feedbackNote:`Efeito novo criado pelo chat: ${recipe.name} = ${recipe.description}; receita ${recipe.steps.join('>')}. Reutilizar: aplica o meu favorito ${recipe.name} a @foto.`, learningStatus:source.trainingExcluded?undefined:'pending' };
          nextGallery=[resultItem,...nextGallery]; focusItem=resultItem;
          done.push(`✨ **Efeito novo criado: “${recipe.name}”** (${recipe.description}). Apliquei nesta foto, guardei cópia nova na galeria${dest ? `, na pasta “${dest.name}”` : ''} e guardei a receita nos favoritos — reutiliza com “aplica o meu favorito ${recipe.name} a @foto”. Original intacto. Ficou bom? Diz 👍/👎 para eu aprender.`);
          continue;
        }
        // estilos-favoritos-v181: ⭐ favoritos/receitas pelo chat
        if (step.kind === 'favorite-list') {
          const favs = loadFavoriteStyles();
          if (!favs.length) done.push('⭐ Ainda não tens estilos favoritos. Aplica um efeito no editor e toca 👍/⭐ Guardar estilo, ou diz aqui “guarda o efeito Flash como favorito”.');
          else {
            done.push(`⭐ Os teus estilos favoritos (${favs.length}) — diz “aplica o meu favorito <nome> a @foto” para reutilizar:`);
            for (const f of favs.slice(0, 12)) done.push(`• ⭐ ${f.name} — ${f.effectLabel}, ${f.intensity}%${f.uses ? `, usado ${f.uses}×` : ''}${f.rating === 'ok' ? ', avaliado 👍' : ''}`);
          }
          continue;
        }
        if (step.kind === 'favorite-save') {
          const hay = `${focusItem?.name || ''} ${focusItem?.feedbackNote || ''} ${task.instruction}`.toLowerCase();
          const inferred = step.effectId ? galleryEffectById(step.effectId)
            : GALLERY_EFFECTS.find((e) => e.id !== 'original' && hay.includes(e.label.replace(/^[^\p{L}]+/u, '').toLowerCase()));
          if (!inferred) {
            problems.push('Não percebi que efeito guardar. Diz por exemplo “guarda o efeito Flash como favorito chamado Flash suave”, ou guarda no editor → Efeitos → ⭐ depois de aplicar.');
            continue;
          }
          const { list, saved, updated } = upsertFavoriteStyle(loadFavoriteStyles(), {
            name: step.favoriteName, effectId: inferred.id, effectLabel: inferred.label,
            kind: inferred.kind, source: 'chat', rating: 'ok',
            adjustments: focusItem?.adjustments,
          });
          if (saved) {
            saveFavoriteStyles(list);
            done.push(updated ? `⭐ Favorito “${saved.name}” atualizado — a IA aprendeu que gostas deste estilo.` : `⭐ Guardado nos favoritos: “${saved.name}” (${saved.effectLabel}). Reutiliza: “aplica o meu favorito ${saved.name} a @foto” ou no editor → Efeitos → ⭐ Os meus favoritos.`);
          }
          continue;
        }
        if (step.kind === 'favorite-apply') {
          if (!focusItem) { problems.push('Escolhe a foto com @nome (ou /myphotos) para aplicar o favorito.'); continue; }
          const favs = loadFavoriteStyles();
          const fav = findFavoriteStyle(favs, step.favoriteQuery || '');
          if (!fav) {
            problems.push(favs.length ? `Não encontrei esse favorito. Tens: ${favs.map((f) => `⭐ ${f.name}`).join(' · ')}` : 'Ainda não tens favoritos guardados. Guarda um no editor → Efeitos → ⭐ ou diz “guarda o efeito Flash como favorito”.');
            continue;
          }
          setThinkingStatus(`A aplicar o teu favorito “${fav.name}”…`);
          const source = focusItem;
          const effect = galleryEffectById(fav.effectId);
          const codeId = effect?.kind === 'ai'
            ? ({ 'anime-ia': 'anime', 'cartoon3d-ia': 'cartoon', 'marcador-ia': 'esboco-marcador', 'noite-ia': 'noite' } as Record<string, string>)[fav.effectId] || 'auto-ajuste'
            : fav.effectId;
          const url = fav.recipe?.length ? await applyCustomEffectRecipe(await ensureImageDataUrl(source.imageUrl), {steps:fav.recipe,opts:fav.opts}) : await applyEffectToDataUrl(await ensureImageDataUrl(source.imageUrl), codeId, { intensity: fav.intensity / 100, ...fav.opts }, 1536); // v254 receita nova
          saveFavoriteStyles(recordFavoriteUse(favs, fav.id));
          const dims = await loadCanvasImage(url).then((img) => ({ width: img.naturalWidth, height: img.naturalHeight })).catch(() => ({ width: source.width, height: source.height }));
          const moveStep = task.steps.find((x) => x.kind === 'move');
          const dest = moveStep?.folderName ? ensureFolder(moveStep.folderName) : undefined;
          resultItem = {
            ...source, id: `img_chat_fav_${Date.now()}`, projectId: dest?.id || source.projectId || projectId,
            name: `${galleryItemLabel(source)} · ⭐ ${fav.name}`.slice(0, 60),
            imageUrl: url, originalUrl: source.originalUrl || source.imageUrl,
            layers: undefined, adjustments: fav.adjustments ? { ...(source.adjustments || {}), ...fav.adjustments } as GalleryItem['adjustments'] : undefined,
            svgCode: undefined, createdAt: Date.now(), width: dims.width, height: dims.height,
            provider: 'Chat · estilo favorito',
            feedbackNote: `Favorito aplicado pelo chat: “${fav.name}” (${fav.effectLabel}, ${fav.intensity}%). ${favoritePreferenceSummary(loadFavoriteStyles())}`,
            learningStatus: source.trainingExcluded ? undefined : 'pending',
          };
          nextGallery = [resultItem, ...nextGallery];
          focusItem = resultItem;
          done.push(`⭐ Favorito “${fav.name}” aplicado (${fav.effectLabel}, ${fav.intensity}%) e guardado como cópia nova${dest ? ` na pasta “${dest.name}”` : ''} — o original fica intacto. Ficou bom? Diz “ficou bom, guarda este estilo” para reforçar o teu gosto.`);
          continue;
        }
        if (!focusItem) continue;
        if (step.kind === 'move' && step.folderName) {
          if (task.steps.some((s) => ['web-search','environment','edit','custom-effect','favorite-apply'].includes(s.kind))) continue; // v260 resultado nasce na pasta; original não é deslocado
          const folder = ensureFolder(step.folderName);
          const moved = { ...focusItem, projectId: folder.id };
          nextGallery = nextGallery.map((g) => (g.id === focusItem!.id ? moved : g));
          focusItem = moved;
          done.push(`📁 “${galleryItemLabel(moved)}” movida para a pasta “${folder.name}”`);
        } else if (step.kind === 'rename' && step.newName) {
          const renamed = { ...focusItem, name: step.newName };
          nextGallery = nextGallery.map((g) => (g.id === focusItem!.id ? renamed : g));
          focusItem = renamed;
          done.push(`✏️ Nome mudado para “${step.newName}” (pesquisável por @${step.newName})`);
        } else if (step.kind === 'pin') {
          const pinned = { ...focusItem, pinned: !!step.pinned };
          nextGallery = nextGallery.map((g) => (g.id === focusItem!.id ? pinned : g));
          focusItem = pinned;
          done.push(step.pinned ? `★ “${galleryItemLabel(pinned)}” fixada` : `☆ “${galleryItemLabel(pinned)}” desafixada`);
        } else if (step.kind === 'feedback' && step.feedback) {
          const marked = { ...focusItem, feedback: step.feedback };
          nextGallery = nextGallery.map((g) => (g.id === focusItem!.id ? marked : g));
          focusItem = marked;
          done.push(step.feedback === 'ok' ? '👍 Marcada como boa (a IA aprende com ela)' : '👎 Marcada como má (não treina como exemplo positivo)');
        } else if (step.kind === 'learn') {
          setThinkingStatus('A aprender com a foto (visão)…');
          const learned = await learnGalleryImage(focusItem);
          nextGallery = nextGallery.map((g) => (g.id === focusItem!.id ? learned : g));
          focusItem = learned;
          if (learned.learningStatus === 'error') problems.push(`Aprender falhou: ${learned.learningError || 'sem visão a responder'}`);
          else done.push(`📚 Aprendida por visão: “${learned.visionTitle || galleryItemLabel(learned)}”`);
        } else if (step.kind === 'layer-name' && step.layerName) {
          // slash-aliases-camada-v176: nomeia a camada principal da foto
          // (cria a camada de imagem se a foto ainda não tiver camadas).
          const base = focusItem;
          const existing = base.layers?.length ? [...base.layers] : [{
            id: `layer_chat_${Date.now()}`, name: step.layerName, type: 'image' as const,
            visible: true, opacity: 1, blendMode: 'source-over' as const, dataUrl: base.imageUrl,
          }];
          const idx = Math.max(0, existing.findIndex((l) => l.visible && (l.type === 'image' || l.type === 'object')));
          existing[idx] = { ...existing[idx], name: step.layerName };
          const named = { ...base, layers: existing };
          nextGallery = nextGallery.map((g) => (g.id === base.id ? named : g));
          focusItem = named;
          if (resultItem?.id === base.id) resultItem = named;
          done.push(`🏷️ Camada nomeada “${step.layerName}” (vê em Editar → Camadas)`);
        } else if (step.kind === 'environment' && step.envQuery) {
          // fundo-ambiente-v177: -fundo noite → recorta, busca fundo
          // licenciado, harmoniza luz/sombra/cor, guarda chat + galeria.
          const source = focusItem;
          const preset = environmentPresetFor(step.envQuery);
          setThinkingStatus(`A trocar o ambiente para “${preset.label}”: a recortar o sujeito…`);
          const sourceUrl = await ensureImageDataUrl(source.imageUrl);
          const cutout = await cutoutSubject(sourceUrl, setThinkingStatus);
          setThinkingStatus(`A procurar um fundo de ${preset.label} nas bibliotecas licenciadas…`);
          let backgroundUrl: string | null = null;
          let bgAttribution = '';
          try {
            const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
            if (settings.pexelsKey.trim()) sources.push('Pexels');
            if (settings.pixabayKey.trim()) sources.push('Pixabay');
            if (settings.unsplashKey.trim()) sources.push('Unsplash');
            const outcome = await searchLicensedImages(preset.searchQuery, {
              sources, limit: 12,
              keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey },
            });
            for (const r of outcome.results.slice(0, 5)) {
              backgroundUrl = await imageUrlToBackgroundDataUrl(r.imageUrl, 1536);
              if (backgroundUrl) {
                bgAttribution = r.attribution || `${r.source} · ${r.license}`;
                if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, settings.unsplashKey || '');
                break;
              }
            }
          } catch { backgroundUrl = null; }
          setThinkingStatus('A adaptar luz, sombra e cor ao ambiente novo…');
          const composed = await compositeEnvironment(cutout.url, backgroundUrl, preset, 1536);
          const moveStep = task.steps.find((s) => s.kind === 'move');
          const dest = moveStep?.folderName ? ensureFolder(moveStep.folderName) : undefined;
          const subjectName = (task.steps.find((s) => s.kind === 'layer-name')?.layerName || galleryItemLabel(source)).slice(0, 48);
          resultItem = {
            ...source,
            id: `img_chat_env_${Date.now()}`,
            projectId: dest?.id || source.projectId || projectId,
            name: `${galleryItemLabel(source)} · ambiente ${preset.label}`.slice(0, 60),
            imageUrl: composed.url, originalUrl: source.originalUrl || source.imageUrl,
            layers: [
              { id: `layer_env_bg_${Date.now()}`, name: `Fundo ambiente: ${preset.label}`, type: 'image' as const, visible: true, opacity: 1, blendMode: 'source-over' as const, dataUrl: composed.backgroundLayerUrl, locked: true },
              { id: `layer_env_subject_${Date.now()}`, name: subjectName, type: 'image' as const, visible: true, opacity: 1, blendMode: 'source-over' as const, dataUrl: composed.subjectLayerUrl },
            ],
            editorWidth: composed.width, editorHeight: composed.height,
            adjustments: undefined, svgCode: undefined,
            createdAt: Date.now(), width: composed.width, height: composed.height,
            provider: 'Chat · fundo ambiente',
            attribution: bgAttribution ? [source.attribution, `Fundo: ${bgAttribution}`].filter(Boolean).join(' · ') : source.attribution,
            feedbackNote: `Ambiente trocado pelo chat: “${task.instruction}” → ${preset.label}; recorte ${cutout.method}; luz harmonizada (brilho ${composed.params.brightness}).`,
            learningStatus: source.trainingExcluded ? undefined : 'pending',
          };
          nextGallery = [resultItem, ...nextGallery];
          focusItem = resultItem;
          done.push(`🌆 Ambiente trocado para “${preset.label}”: sujeito recortado (${cutout.method}), ${backgroundUrl ? `fundo real licenciado (${bgAttribution})` : 'fundo de cor da app (as bibliotecas não responderam)'} e luz/sombra/cor adaptadas`);
          done.push(`💾 Guardado aqui no chat e na galeria${dest ? `, na pasta “${dest.name}”` : ''}, com camadas “Fundo ambiente: ${preset.label}” + “${subjectName}” — o original fica intacto`);
        } else if (step.kind === 'open-editor') {
          openEditorItem = focusItem;
          done.push(`🎨 A abrir “${galleryItemLabel(focusItem)}” no editor`);
        } else if (step.kind === 'edit') {
          setThinkingStatus('A editar a foto com as ferramentas da app…');
          const source = focusItem;
          let url = await ensureImageDataUrl(source.imageUrl);
          const labels: string[] = [];
          if (step.removeBackground) {
            const removed = await removeBackgroundByColor(url);
            url = removed.url;
            labels.push(`fundo removido por cor (${Math.round(removed.coverage * 100)}%)`);
          }
          if (step.effectId) {
            const effect = galleryEffectById(step.effectId);
            const codeId = effect?.kind === 'ai'
              ? ({ 'anime-ia': 'anime', 'cartoon3d-ia': 'cartoon', 'marcador-ia': 'esboco-marcador', 'noite-ia': 'noite' } as Record<string, string>)[step.effectId] || 'auto-ajuste'
              : step.effectId;
            url = await applyEffectToDataUrl(url, codeId, 1, 1536);
            labels.push(effect?.kind === 'ai'
              ? `${effect.label} por código (${galleryEffectById(codeId)?.label}); a versão IA em SVG faz-se no editor/trace`
              : (effect?.label || step.effectId));
          } else if (!step.removeBackground && !step.textOverlay) {
            const plan = parseNaturalEdit(task.instruction);
            if (!plan.actions.length) {
              problems.push(`Não percebi o ajuste em “${task.instruction}”. Tenta “mais luz”, “cores vivas”, “preto e branco” ou um efeito: Animé, Flash, Super HD…`);
              continue;
            }
            url = await applyNaturalEdit(url, plan);
            labels.push(plan.actions.join(', '));
            if (plan.unsupported.length) problems.push(plan.unsupported[0]);
          }
          if (step.textOverlay) {
            url = await drawTextOverlay(url, step.textOverlay);
            labels.push(`texto “${step.textOverlay}”`);
          }
          const moveStep = task.steps.find((s) => s.kind === 'move');
          const dest = moveStep?.folderName ? ensureFolder(moveStep.folderName) : undefined;
          const dims = await loadCanvasImage(url).then((img) => ({ width: img.naturalWidth, height: img.naturalHeight })).catch(() => ({ width: source.width, height: source.height }));
          resultItem = {
            ...source,
            id: `img_chat_edit_${Date.now()}`,
            projectId: dest?.id || source.projectId || projectId,
            name: `${galleryItemLabel(source)} · ${labels[0] || 'editada'}`.slice(0, 60),
            imageUrl: url, originalUrl: source.originalUrl || source.imageUrl,
            layers: undefined, adjustments: undefined, svgCode: undefined,
            createdAt: Date.now(), width: dims.width, height: dims.height,
            provider: 'Chat · camada de tarefa',
            feedbackNote: `Editada pelo chat: “${task.instruction}” → ${labels.join('; ')}`,
            learningStatus: source.trainingExcluded ? undefined : 'pending',
          };
          nextGallery = [resultItem, ...nextGallery];
          focusItem = resultItem;
          done.push(`✨ Edição aplicada (${labels.join('; ')}) e guardada como cópia nova${dest ? ` na pasta “${dest.name}”` : ''} — o original fica intacto`);
        }
      }
    } catch (err) {
      problems.push(err instanceof Error ? err.message : 'A tarefa falhou.');
    } finally {
      setGallery(nextGallery);
      if (nextProjects.length !== projects.length) setProjects(nextProjects);
      const shown = resultItem || focusItem;
      if (shown) setHighlightedImageId(shown.id);
      const isHelp = task.steps.some((s) => s.kind === 'help');
      const itemsForCard = (listItems.length ? listItems : shown ? [shown] : []).map((g) => ({
        id: g.id, name: galleryItemLabel(g), url: g.imageUrl, projectId: g.projectId || projectId, originalUrl: g.originalUrl && g.originalUrl !== g.imageUrl ? g.originalUrl : undefined, // antes-depois-download-exato-v182
      }));
      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: [
          ...(done.length ? done : []),
          ...(problems.length ? problems.map((p) => `⚠️ ${p}`) : []),
          ...(isHelp ? [CHAT_GALLERY_HELP] : []),
          ...(!done.length && !problems.length && !isHelp ? ['Não consegui executar essa tarefa na galeria. Escreve `/ajuda` para veres os comandos.'] : []),
        ].join('\n'),
        createdAt: Date.now(),
        providerLabel: 'Chat · Galeria',
        generatedImage: resultItem ? {
          id: resultItem.id, url: resultItem.imageUrl, prompt: galleryItemLabel(resultItem),
          mode: 'real', projectId: resultItem.projectId || projectId, folderName: [...nextProjects,...projects].find((x)=>x.id===(resultItem!.projectId||projectId))?.name,
          originalUrl: resultItem.originalUrl && resultItem.originalUrl !== resultItem.imageUrl ? resultItem.originalUrl : undefined, // antes-depois-download-exato-v182
        } : undefined,
        projectAction: targetFolder ? {
          projectId: targetFolder.id, projectName: targetFolder.name, action: 'created',
        } : undefined,
        galleryTask: {
          title: 'Camada de tarefa · chat ↔ galeria',
          steps: done,
          items: itemsForCard,
          suggestions: shown ? buildTaskSuggestions(galleryItemLabel(shown), targetFolder?.name) : ['/myphotos', '/search gato', '/ajuda'],
        },
      };
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, assistantMsg]);
      addLessonSilently({
        category: 'style', sentiment: problems.length ? 'neutral' : 'positive',
        summary: `Tarefa de galeria pelo chat: “${task.instruction.slice(0, 120)}” → ${done.join('; ').slice(0, 220) || problems.join('; ').slice(0, 220)}`,
        context: 'chat-galeria-tarefas-v175: o João edita/organiza imagens por linguagem natural no chat; repetir fluxos aprovados.',
      });
      setIsThinking(false);
      setThinkingStatus('');
      if (openEditorItem) setEditingImage(openEditorItem);
    }
  };

  // v264 combinado jogo+imagem: a resposta do jogo sai JÁ; a imagem (fila
  // pode demorar minutos) chega depois em mensagem própria — nunca fica
  // sem resposta à espera da imagem, em nenhuma rota de criação.
  const runCombinedGameImage = async (combined: ImageGenerationIntent, projectId: string, convId: string) => {
    if (!imageGenerationOn(settings)) { // interruptor-imagem-v444
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, { id: `msg_${Date.now()}_imgoff`, role: 'assistant' as const, content: IMAGE_GENERATION_OFF_NOTE, createdAt: Date.now(), providerLabel: 'Imagem · geração desligada' }]);
      return;
    }
    setThinkingStatus('🖼️ Jogo pronto — a gerar a imagem/capa pedida…');
    try {
      const realResult = await generateRealImageFree(combined.prompt, settings, (status) => setThinkingStatus(status), undefined, confirmPaidMetaImage);
      let dest = combined.folderName ? findProjectByName(projects, combined.folderName) : undefined;
      if (combined.folderName && !dest) {
        const baseConv = createDefaultConversation('Conversa geral', []);
        dest = { id: `proj_${Date.now()}`, name: combined.folderName, createdAt: Date.now(), updatedAt: Date.now(), messages: [], conversations: [baseConv], activeConversationId: baseConv.id };
        const folder = dest; setProjects((prev) => (findProjectByName(prev, folder.name) ? prev : [...prev, folder]));
      }
      const item: GalleryItem = { id: `img_${Date.now()}`, projectId: dest?.id || projectId, prompt: combined.prompt, mode: 'real', provider: realResult.provider, imageUrl: realResult.imageUrl, createdAt: Date.now(), width: realResult.width, height: realResult.height };
      setGallery((prev) => capGalleryItems([item, ...prev])); setHighlightedImageId(item.id);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
        id: `msg_${Date.now()}_img`, role: 'assistant' as const,
        content: `🖼️ Imagem/capa gerada via **${realResult.provider}** e guardada na galeria 📁 **${dest?.name || 'Capas de jogos'}**.`,
        generatedImage: { id: item.id, url: item.imageUrl, prompt: item.prompt, mode: 'real', projectId: dest?.id || projectId, folderName: dest?.name || 'Capas de jogos' },
        createdAt: Date.now(), providerLabel: 'Imagem real · combinado jogo+imagem',
      }]);
    } catch (e) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
        id: `msg_${Date.now()}_imgerr`, role: 'assistant' as const,
        content: `⚠️ O jogo ficou pronto, mas a imagem/capa falhou agora (${e instanceof RealImageError ? e.details.join(' · ') : e instanceof Error ? e.message : 'motores ocupados'}). Pede outra vez só a imagem — o jogo não se perde.`,
        createdAt: Date.now(), providerLabel: 'Imagem real · combinado jogo+imagem',
      }]);
    }
  };

  // chat-melhorias-v430: ramificar, editar/regenerar, fixar
  const handleBranchConversation430 = (upToMessageId: string) => {
    const idx = activeConversation.messages.findIndex((m) => m.id === upToMessageId);
    if (idx < 0) return;
    const branch = createDefaultConversation(`${activeConversation.title || 'Conversa'} · ramo`, activeConversation.messages.slice(0, idx + 1));
    setProjects((prev) => prev.map((rawProj) => {
      if (rawProj.id !== activeProject.id) return rawProj;
      const proj = normalizeProject(rawProj);
      return { ...proj, conversations: [branch, ...(proj.conversations || [])], activeConversationId: branch.id, messages: branch.messages, updatedAt: Date.now() };
    }));
    setActiveTab('chat');
  };
  const handleEditResend430 = (messageId: string, text: string, attachments: ChatAttachment[], quote?: ChatMessage['quote']) => {
    const idx = activeConversation.messages.findIndex((m) => m.id === messageId);
    if (idx < 0) { void handleSendMessage(text, attachments, quote); return; }
    const prior = activeConversation.messages.slice(0, idx);
    mutateProjectConversation(activeProject.id, activeConversation.id, () => prior);
    void handleSendMessage(text, attachments, quote, prior);
  };
  const handleTogglePin430 = (messageId: string) => {
    mutateProjectConversation(activeProject.id, activeConversation.id, (msgs) => msgs.map((m) => m.id === messageId ? { ...m, pinned: !m.pinned } : m));
  };

  const handleSendMessage = async (text: string, attachments: ChatAttachment[], quote?: ChatMessage['quote'], priorHistoryOverride?: ChatMessage[], targetOverride?: { projectId: string; convId: string }) => {
    // Um envio de cada vez: o segundo não aborta nem rouba o primeiro.
    if (chatBusyRef.current) {
      setThinkingStatus('Já há um pedido a correr — espera ou toca Parar.');
      return;
    }
    chatBusyRef.current = true;
    const runId = ++chatRunRef.current;
    // pedido-pendente-v461: sobrevive a sair/voltar durante o carregamento
    if (text.trim() && attachments.length === 0) savePendingChat({ projectId: targetOverride?.projectId || activeProject.id, convId: targetOverride?.convId || activeConversation.id, text, ts: Date.now() });
    try {
      await handleSendMessageInner(text, attachments, quote, priorHistoryOverride, targetOverride);
    } finally {
      if (chatRunRef.current === runId) {
        clearPendingChat();
        chatBusyRef.current = false;
        setIsThinking(false);
        setThinkingStatus('');
        setStreamingMessage(null);
      }
    }
  };

  // pedido-pendente-v461: ao voltar, retoma o pedido que ficou a meio
  const resumeTriedRef = useRef(false);
  useEffect(() => {
    if (resumeTriedRef.current) return;
    resumeTriedRef.current = true;
    const pending = loadPendingChat();
    if (!pending) return;
    const t = setTimeout(() => {
      clearPendingChat();
      // coerencia-saudacao-v462: só retoma se for a última mensagem sem
      // resposta NESSA conversa; se já há conversa nova por cima, descarta.
      const proj = projects.find((pr) => pr.id === pending.projectId);
      const conv = proj?.conversations?.find((c) => c.id === pending.convId);
      if (!proj || !conv || !shouldResumePending(conv.messages, pending.text)) return;
      const prior = conv.messages.slice(0, -1);
      setActiveProjectId(pending.projectId);
      setProjects((prev) => prev.map((pr) => pr.id !== pending.projectId ? pr : {
        ...pr,
        activeConversationId: pending.convId,
        conversations: (pr.conversations || []).map((c) => c.id !== pending.convId ? c : { ...c, messages: prior }),
      }));
      setTimeout(() => { void handleSendMessage(pending.text, [], undefined, prior, { projectId: pending.projectId, convId: pending.convId }); }, 350);
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendMessageInner = async (text: string, attachments: ChatAttachment[], quote?: ChatMessage['quote'], priorHistoryOverride?: ChatMessage[], targetOverride?: { projectId: string; convId: string }) => {
    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: text,
      createdAt: Date.now(),
      attachments: attachments.length > 0 ? attachments : undefined,
      quote,
    };

    // coerencia-saudacao-v462: retoma entrega na conversa certa, não na
    // que estiver aberta no momento (closure antiga trocava o destino).
    const currentProject = (targetOverride && projects.find((pr) => pr.id === targetOverride.projectId)) || activeProject;
    const projectId = targetOverride?.projectId || currentProject.id;
    const convId = targetOverride?.convId || activeConversation.id;
    const priorHistory = priorHistoryOverride ?? activeConversation.messages; // chat-melhorias-v430 editar/regenerar
    // filtro-conteudo-v458: guarda do chat antes de qualquer modelo/quota —
    // histórias 18+ explícitas e instruções ilegais recusadas aqui.
    const chatRefusal = chatRefusalIfBlocked(text);
    if (chatRefusal) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Segurança · filtro local v458', content: chatRefusal,
      }]);
      return;
    }
    // cv-visivel-v482: foto anexada + palavra trace/tracamento = linhas
    // locais (Sobel tipo OpenCV), sem IA/quota, guardadas na galeria.
    if (isTraceChatRequest(text)) {
      const photo = attachments.find((a) => a.kind === 'image' && a.dataUrl);
      if (!photo?.dataUrl) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: 'Trace local · sem IA v482',
          content: '✒️ Para fazer o trace: anexa uma foto aqui no chat (📎 ou 📷) e escreve só **trace**. Eu extraio as linhas localmente, sem IA nem quota, e guardo na galeria para desenhares por cima no Desenho.',
          suggestions: ['trace'],
        }]);
        return;
      }
      setIsThinking(true); setThinkingStatus('✒️ A extrair linhas da foto no aparelho (sem IA)…');
      try {
        const out = await traceLinesDataUrl(photo.dataUrl);
        const item: GalleryItem = { id: `img_trace_${Date.now()}`, projectId, prompt: 'Trace local da foto (contornos, sem IA)', mode: 'code', provider: 'Trace local · OpenCV-like sem IA', imageUrl: out.url, originalUrl: photo.dataUrl, createdAt: Date.now(), width: out.width, height: out.height };
        setGallery((prev) => capGalleryItems([item, ...prev])); setHighlightedImageId(item.id);
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: 'Trace local · sem IA v482',
          content: '✒️ **Trace feito** — linhas extraídas da tua foto no aparelho, sem IA nem quota, e guardadas na galeria. Abre no **Desenho** para desenhar por cima, ou no Editor → **Ferram. locais** para mais ferramentas.',
          generatedImage: { id: item.id, url: out.url, prompt: item.prompt, mode: 'code', projectId, originalUrl: photo.dataUrl, provider: item.provider, width: out.width, height: out.height, saved: true, state: 'pronta' },
          suggestions: ['trace'],
        }]);
      } catch {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: 'Trace local · sem IA v482',
          content: 'Não consegui ler essa foto para o trace. Tenta outra foto (JPG/PNG) anexada aqui e escreve **trace**.',
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // saudacao-local-sem-chaves-v473: saudação pura sem chave responde
    // local e grátis, sem erro nem modelo — conversa normal, não código.
    if (attachments.length === 0 && isGreetingOnly(text) && !hasAnyChatKeyV465(settings)) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Space Memory · local grátis v474',
        content: 'Olá! Tudo bem por aqui, obrigado. E contigo? Diz-me o que queres fazer — posso pesquisar com fonte, criar uma imagem ou ajudar com contas, mesmo sem chave.',
      }]);
      return;
    }
    // memoria-janela-v469: cada janela/projeto guarda contexto,
    // preferências e estado neste telemóvel; ao voltar, lembra sem
    // perguntar outra vez. Leve e local — chat simples não abranda.
    updateWindowMemory(projectId, convId, currentProject.name || 'Projeto', text);
    if (parseWindowRecall(text)) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Memória da janela · local v469',
        content: windowRecallReply(getWindowMemory(projectId, convId), currentProject.name || 'Projeto'),
      }]);
      return;
    }
    // primeiro-resultado-sem-chaves-v460: pesquisa/referências reais sem
    // chave nem quota, antes de qualquer modelo. Nunca finge geração IA.
    const firstResult = parseFirstResultRequest(text);
    if (firstResult && attachments.length === 0) {
      setIsThinking(true); setThinkingStatus('🔎 A pesquisar sem chaves (fonte real)…');
      let reply: string;
      try { reply = await firstResultReply(firstResult); }
      catch { reply = 'A pesquisa sem chaves falhou agora (rede/serviço). Não inventei uma resposta — tenta outra vez daqui a pouco.'; }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Primeiro resultado · sem chaves v460', content: reply,
      }]);
      return;
    }
    // modo-validar-v469: conselho de 3 olhares só em «valida isto»/
    // pedidos complexos; conversa simples nunca passa por aqui.
    // Rotas gratuitas existentes; sem modelo, checklist local rotulada.
    const councilReq = attachments.length === 0 && !isGreetingOnly(text) ? parseCouncilRequest(text) : null;
    if (councilReq) {
      setIsThinking(true); setThinkingStatus('🧭 Conselho a criticar a ideia…');
      try {
        const roles = [
          { role: '🔍 Céptico', prefer: 'critic' as const, system: 'És o olhar céptico de um conselho. Em português europeu, 2-3 frases: riscos, o que pode falhar, que prova falta. Direto, sem rodeios.' },
          { role: '🛠️ Prático', prefer: 'gemini' as const, system: 'És o olhar prático de um conselho. Em português europeu, 2-3 frases: próximo passo pequeno e barato, custo/tempo, como testar no telemóvel.' },
          { role: '🎓 Especialista', prefer: 'judge' as const, system: 'És o olhar especialista do assunto. Em português europeu, 2-3 frases: como o mercado/área faz isto, o que está acima/abaixo do padrão, um ajuste concreto.' },
        ];
        const answers = await Promise.all(roles.map((r) =>
          callStructuredModel(settings, { prefer: r.prefer, timeoutMs: 18000, system: r.system, user: councilReq.idea }).catch(() => null)));
        const voices = answers.map((a, i) => a?.text?.trim()
          ? { role: roles[i].role, text: a.text.trim().slice(0, 600) } : null).filter(Boolean) as { role: string; text: string }[];
        const simulation = councilReq.simulate ? simulateProfiles(councilReq.idea, councilReq.profiles) : undefined;
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: voices.length ? 'Modo Validar · conselho v469' : 'Modo Validar · checklist local v469',
          content: formatCouncilReply(councilReq.idea, voices.length ? voices : LOCAL_CHECKLIST, simulation),
          suggestions: ['valida isto: ', 'simula 30 perfis para testar o preço: '],
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // probabilidades-v470: matemática exata local (odds, margem, EV,
    // Kelly, binomial/Poisson) ANTES da análise desportiva; ao vivo só
    // com fonte+hora, sem dados fiáveis diz honestamente; garantia de
    // ganho recusada sem moralizar. Saudação não dispara.
    const probReq = attachments.length === 0 && !isGreetingOnly(text) ? parseProbabilityRequest(text) : null;
    if (probReq) {
      setIsThinking(true); setThinkingStatus(probReq.kind === 'ao-vivo' ? '📡 A procurar dados ao vivo com fonte…' : '🧮 A fazer as contas passo a passo…');
      try {
        const reply = await probabilityChatReply(probReq, (q) => searchWebWithSources(q, settings));
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: reply.providerLabel, content: reply.content,
          suggestions: ['odds 1.90 e 1.90, qual é a margem da casa?', 'probabilidade 60%, odd 1.90, banca 100'],
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // analise-desportiva-v469: casino/roleta/cartas = sorte
    // independente (resposta honesta, sem sistema de aposta) ANTES da
    // previsão; desporto usa a pesquisa web existente com fonte e
    // nunca inventa resultados; tendência é probabilidade, não certeza.
    const sportsReq = attachments.length === 0 && !isGreetingOnly(text) ? parseSportsRequest(text) : null;
    if (sportsReq) {
      setIsThinking(true); setThinkingStatus(sportsReq.kind === 'casino' ? '🎲 A pensar na matemática disto…' : '🏟️ A pesquisar dados reais com fonte…');
      try {
        const reply = await sportsReply(sportsReq, (q) => searchWebWithSources(q, settings));
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: reply.providerLabel, content: reply.content,
          suggestions: ['resultados recentes do Benfica', 'tendência de golos: 2, 1, 3, 0, 2, 2'],
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // pesquisa-focada-v469: assunto identificado (futebol, produto/
    // preço PT, comida, tecnologia, viagem) -> pesquisa focada com
    // fontes visíveis. Foto anexada: visão identifica primeiro (chave
    // da pessoa); sem identificação não inventa produto nem preço.
    const focusedImg = attachments.find((a) => a.kind === 'image' && a.dataUrl);
    const focusedReq = !isGreetingOnly(text) ? parseFocusedRequest(text, !!focusedImg) : null;
    if (focusedReq) {
      setIsThinking(true); setThinkingStatus('🔎 A identificar o assunto e pesquisar focado…');
      try {
        let identified: string | undefined;
        if (focusedReq.needsIdentification && focusedImg?.dataUrl) {
          const vis = await callStructuredModel(settings, { prefer: 'gemini', timeoutMs: 16000,
            system: 'Identifica o produto/assunto principal da foto em português, numa linha curta com marca/modelo só se estiverem visíveis. Se não tiveres a certeza, diz «não tenho a certeza» e descreve genericamente. Nunca inventes marca, modelo nem preço.',
            user: text, imageDataUrl: focusedImg.dataUrl }).catch(() => null);
          identified = vis?.text?.trim().split('\n')[0].slice(0, 120) || undefined;
          if (!identified) {
            mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
              id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
              providerLabel: 'Pesquisa focada · foto v469',
              content: '📷 Recebi a foto, mas sem modelo de visão disponível agora (chave Google nas Definições) não consigo identificar o produto — e não vou inventar. Diz-me o nome do produto e pesquiso o preço em Portugal com fontes.',
            }]);
            return;
          }
        }
        const found = await searchWebWithSources(focusedQuery(focusedReq, identified), settings);
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: 'Pesquisa focada · com fonte v469',
          content: formatFocusedReply(focusedReq, found.sources, identified, found.note),
          suggestions: ['quanto custa isto em Portugal?', 'pesquisa receita de bacalhau'],
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // previsao-timesfm-v469: pedido de previsão com números corre a
    // ferramenta dados.prever_serie (TimesFM no servidor ou estimativa
    // local rotulada); sem números pede o histórico, nunca inventa.
    // Saudação/conversa sem intenção de previsão não dispara.
    const forecastReq = attachments.length === 0 && !isGreetingOnly(text) ? parseForecastRequest(text) : null;
    if (forecastReq && (!forecastReq.needsData || !isInformationalQuestion(text))) {
      setIsThinking(true); setThinkingStatus('📈 A prever a partir do teu histórico…');
      try {
        const reply = await forecastReply(settings, forecastReq);
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: reply.providerLabel, content: reply.content,
          suggestions: ['prevê os próximos 3 meses: 120, 135, 128, 150, 162, 158'],
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // Pergunta informativa sobre um comando não o executa ("como crio um
    // projeto?" explica, não cria). Slash/imperativos continuam a executar;
    // consulta de créditos/orçamento é a exceção informativa intencional.
    const informational = isInformationalQuestion(text);
    const localCmdsEnabled = !informational;
    const gameCmdsEnabled = localCmdsEnabled && GAME_CHAT_ROUTES_ENABLED; // v388 nunca Build Game/jogo no chat

    // v284 FEEDBACK PRIMEIRO: "feedback: ..." / "/feedback ..." guarda
    // licao local ja, sem chave/modelo — nunca cai em sandbox (codigo),
    // Build Game Chat nem criacao de jogo.
    const fbFirst = localCmdsEnabled ? parseFeedbackCommand(text) : null;
    if (fbFirst) {
      addLessonSilently({ category: 'feedback', sentiment: fbFirst.vote === 'up' ? 'positive' : fbFirst.vote === 'mid' ? 'neutral' as never : 'negative',
        summary: `Feedback ${fbFirst.label} (chat): ${fbFirst.note.slice(0, 180) || loadStudio3DProject().name}`,
        context: `feedback-routing-v284: feedback local antes de sandbox/gamechat; meio nunca positivo. Jogo: ${loadStudio3DProject().name}. Nota: ${fbFirst.note.slice(0, 600)}` });
      // falhas-prompt-v470: «Não fixe» com motivo regista o tipo de
      // falha neste projeto/janela e reforça nos próximos prompts.
      const fbFailure = fbFirst.vote === 'down' ? classifyFailure(fbFirst.note) : null;
      if (fbFailure) recordPromptFailure(`${projectId}:${convId}`, fbFailure);
      recordLearningEvent(fbFirst.note || `Feedback ${fbFirst.label}`, loadStudio3DProject().name, fbFirst.vote === 'up' ? 'positive' : fbFirst.vote === 'mid' ? 'neutral' : 'negative');
      // v296: feedback altera comportamento — regra persistente visível,
      // aplicada nas próximas criações semelhantes; «Não fixe» valida com IA/visão.
      const fbProject = loadStudio3DProject();
      const fbGenre = String(fbProject.game?.controlProfile || '');
      const learnedRule = GAME_CHAT_ROUTES_ENABLED && fbFirst.vote !== 'mid' ? learnFeedbackRule(fbFirst.vote, fbFirst.note, `${fbProject.name} ${fbFirst.note}`, fbGenre) : null;
      const researchFbNote = GAME_CHAT_ROUTES_ENABLED && fbFirst.vote !== 'mid' ? [applyFeedbackToResearch(fbFirst.vote, guessResearchGenre(`${fbGenre} ${fbProject.name}`), fbFirst.note), applyFeedbackToVisualRefs(fbFirst.vote, guessResearchGenre(`${fbGenre} ${fbProject.name}`), fbFirst.note), applyFeedbackToGenreRules(fbFirst.vote, guessResearchGenre(`${fbGenre} ${fbProject.name}`), fbFirst.note), recordGameDatabaseExample(fbFirst.vote, guessResearchGenre(`${fbGenre} ${fbProject.name}`), fbFirst.note)].filter(Boolean).join('\n') : ''; // v302 + referências visuais aprendem com feedback
      const defaultsNote = GAME_CHAT_ROUTES_ENABLED && fbFirst.vote === 'up' ? learnBlueprintDefaults(fbProject) : null; // v305 Fixe guarda defaults do género
      let fbAiNote = '';
      if (GAME_CHAT_ROUTES_ENABLED && fbFirst.vote === 'down') {
        setIsThinking(true); setThinkingStatus('🧠 A validar o «Não fixe» com IA Super + visão da cena…');
        try {
          const problems = currentHybridProblems(fbProject);
          const image = captureSceneImage();
          const result = await validateGameWithAi(settings, { prompt: `Feedback Não fixe: ${fbFirst.note}. Jogo: ${fbProject.name}`, localGenre: fbGenre, localLabel: fbProject.name, project: fbProject, problems, imageDataUrl: image || undefined });
          fbAiNote = `\n${result.note} ${image && result.ran ? 'Visão da cena: sim.' : 'Visão da cena: não — só dados × plano.'}${result.verdict?.missing.length ? `\n🛠 Correção sugerida: diz “corrige: ${result.verdict.missing.slice(0, 3).join(', ')}”.` : ''}`;
        } finally { setIsThinking(false); setThinkingStatus(''); }
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: `⭐ Feedback **${fbFirst.label}** guardado já no telemóvel${fbFirst.note ? ` — “${fbFirst.note.slice(0, 240)}”` : ''}. ${fbFirst.vote === 'up' ? 'Vira preferência.' : fbFirst.vote === 'mid' ? 'Parte certa, parte a melhorar (nunca exemplo positivo).' : 'Vira correção a evitar.'}${learnedRule ? `\n🧠 Aprendi: ${learnedRule.vote === 'down' ? 'evitar' : 'manter'} — “${learnedRule.note}” (aplico nas próximas criações semelhantes).` : ''}${researchFbNote ? `\n${researchFbNote}` : ''}${defaultsNote ? `\n${defaultsNote}` : ''}${fbAiNote} Não tratei isto como código.`,
        createdAt: Date.now(), providerLabel: 'Feedback · local',
        suggestions: NO_GAME_RESIDUE_SUGGESTIONS,
      }]);
      return;
    }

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


    // projetos-so-quando-existem-icone-v210: ícone do projeto pelo chat.
    const iconCmd = localCmdsEnabled ? parseProjectIconCommand(text) : null;
    if (iconCmd) {
      if (isDefaultProject(currentProject)) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Projetos',
          content: 'Ainda não há um projeto criado — quando estivermos a trabalhar num tema eu proponho criá-lo, e aí escolhes o ícone (ex.: “muda o ícone do projeto para 🚀”).',
        }]);
      } else {
        handleUpdateProjectIcon(projectId, iconCmd);
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Projetos',
          content: `${iconCmd} Ícone do projeto **${currentProject.name}** atualizado. Também podes tocar no ícone no menu para escolher outro.`,
        }]);
      }
      return;
    }

    // chat-edicao-v478: edicao pedida no chat -> pedido de acabamento
    const chatEdit = localCmdsEnabled ? parseChatEditCommand(text) : null;
    if (chatEdit) {
      const { request, clipTitle, error } = createChatEditRequest(chatEdit, text);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Edição · chat',
        content: request && clipTitle ? chatEditReply(chatEdit, clipTitle) : `✂️ Não criei o pedido de edição: ${error}`,
        generatedVideo: request && clipTitle ? { id: request.id, title: request.title, modelId: 'ltx-video', seconds: 0, aspect: '9:16', requestId: request.id } : undefined,
        suggestions: ['põe legendas neste vídeo', 'melhora a qualidade do clipe'],
      }]);
      return;
    }

    // chat-audio-v478: musica/narracao pedida no chat cria pedido na
    // mesma fila Cinco Blocos (ACE-Step/Kokoro Kaggle gratis) e cartao
    // de audio na conversa — honesto, ainda nao gerou.
    const chatAudio = localCmdsEnabled ? parseChatAudioRequest(text) : null;
    if (chatAudio) {
      const reqId = `cinco_${Date.now()}`;
      saveCincoRequests([{
        id: reqId, tool: chatAudio.kind === 'musica' ? 'musica' : 'voz',
        title: chatAudio.kind === 'musica' ? `Música: ${chatAudio.prompt.slice(0, 50)}` : `Voz: ${chatAudio.texto.slice(0, 50)}`,
        prompt: chatAudio.prompt || undefined, texto: chatAudio.texto || undefined,
        vozMotor: chatAudio.kind === 'narracao' ? 'kokoro' : undefined,
        segundos: chatAudio.kind === 'musica' ? chatAudio.segundos : undefined,
        status: 'fila', createdAt: Date.now(),
      }, ...loadCincoRequests()]);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: chatAudio.kind === 'musica' ? 'Música · ACE-Step (MIT)' : 'Voz · Kokoro (Apache-2.0)',
        content: chatAudioReply(chatAudio),
        generatedAudio: {
          id: reqId, kind: chatAudio.kind, state: 'fila', requestId: reqId,
          title: chatAudio.kind === 'musica' ? chatAudio.prompt : chatAudio.texto,
          motor: chatAudio.kind === 'musica' ? 'ACE-Step 1.5' : 'Kokoro-82M',
          licenca: chatAudio.kind === 'musica' ? 'MIT' : 'Apache-2.0',
        },
        suggestions: ['cria uma música pop alegre de 30 segundos', 'abre a aba Vídeos'],
      }]);
      return;
    }

    // v363: pedido de vídeo no chat principal cria rascunho na aba
    // Vídeos (texto→vídeo ou imagem→vídeo com foto anexada), estado
    // honesto ainda-não-gerado + próximo passo Kaggle/Colab.
    // chat-video-plano-v478: resposta aos botoes de formato/duracao/modelo
    const pendingVideoPlan478 = localCmdsEnabled ? loadPendingVideoPlan() : null;
    if (pendingVideoPlan478 && /^(9:16|1:1|16:9|3:4|10 segundos|30 segundos|60 segundos|LTX|Wan|Agnes|CogVideoX)\b/i.test(text.trim())) {
      const plan: PendingVideoPlan = { ...pendingVideoPlan478 };
      const t = text.trim();
      if (/^9:16/.test(t)) plan.aspect = '9:16'; else if (/^1:1/.test(t)) plan.aspect = '1:1';
      else if (/^16:9/.test(t)) plan.aspect = '16:9'; else if (/^3:4/.test(t)) plan.aspect = '3:4';
      else if (/^\d+ segundos/.test(t)) plan.totalSeconds = Number(t.match(/\d+/)![0]);
      else if (/^LTX/i.test(t)) plan.modelId = 'ltx-video'; else if (/^Wan/i.test(t)) plan.modelId = 'ecto-wan';
      else if (/^Agnes/i.test(t)) plan.modelId = 'agnes'; else if (/^CogVideoX/i.test(t)) plan.modelId = 'cogvideox-2b';
      const prefs = loadVideoPrefs();
      if (!plan.aspect && prefs.aspect) plan.aspect = prefs.aspect;
      if (!plan.modelId && prefs.modelId) plan.modelId = prefs.modelId;
      const falta = !plan.aspect ? { q: 'Qual formato queres? (guardo como tua preferência para redes sociais)', opts: ['9:16 vertical', '1:1 quadrado', '16:9 horizontal'] }
        : !plan.modelId ? { q: 'Qual modelo? (guardo como tua preferência)', opts: ['LTX', 'Agnes', 'Wan', 'CogVideoX'] } : null;
      if (falta) {
        savePendingVideoPlan(plan);
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: 'Vídeo · plano no chat', content: videoPlanReply(plan, falta.q), suggestions: falta.opts,
        }]);
        return;
      }
      const reqs = createVideoPlanRequests(plan);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Vídeo · plano no chat',
        content: videoPlanReply(plan, `✅ ${reqs.length} pedido(s) em cadeia guardados no Estúdio/Biblioteca (${plan.aspect}, ${plan.modelId}). Preferências guardadas para os próximos pedidos. Estado honesto: na fila, ainda não gerou — corre os notebooks cena a cena.`),
        generatedVideo: { id: reqs[0].id, title: reqs[0].prompt, modelId: reqs[0].modelId, seconds: plan.totalSeconds, aspect: plan.aspect || '9:16', requestId: reqs[0].id },
        suggestions: ['abre a aba Vídeos'],
      }]);
      return;
    }
    const chatVideoDraft = localCmdsEnabled
      ? parseChatVideoRequest(text, { hasImageAttachment: attachments.some((a) => a.kind === 'image' && a.dataUrl) })
      : null;
    if (chatVideoDraft) {
      // chat-video-plano-v478: longo ou sem formato/modelo -> plano + pergunta
      const prefs = loadVideoPrefs();
      const aspect = chatVideoDraft.aspectExplicit ? chatVideoDraft.aspect : prefs.aspect;
      const modelId = chatVideoDraft.modelExplicit ? chatVideoDraft.modelId : prefs.modelId;
      const longo = chatVideoDraft.seconds > planScenes(chatVideoDraft.seconds, modelId || 'ltx-video')[0];
      if (longo || !aspect || !modelId) {
        const plan: PendingVideoPlan = { prompt: chatVideoDraft.prompt, mode: chatVideoDraft.mode,
          totalSeconds: chatVideoDraft.seconds, aspect, modelId, createdAt: Date.now() };
        if (aspect && modelId) {
          const reqs = createVideoPlanRequests(plan);
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
            id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
            providerLabel: 'Vídeo · plano no chat',
            content: videoPlanReply(plan, `✅ ${reqs.length} pedido(s) em cadeia no Estúdio/Biblioteca com as tuas preferências (${aspect}, ${modelId}). Na fila, ainda não gerou.`),
            generatedVideo: { id: reqs[0].id, title: reqs[0].prompt, modelId: reqs[0].modelId, seconds: plan.totalSeconds, aspect, requestId: reqs[0].id },
            suggestions: ['abre a aba Vídeos'],
          }]);
          return;
        }
        savePendingVideoPlan(plan);
        const falta = !aspect ? { q: 'Qual formato queres? (guardo como tua preferência para redes sociais)', opts: ['9:16 vertical', '1:1 quadrado', '16:9 horizontal'] }
          : { q: 'Qual modelo? (guardo como tua preferência)', opts: ['LTX', 'Agnes', 'Wan', 'CogVideoX'] };
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: 'Vídeo · plano no chat', content: videoPlanReply(plan, falta.q), suggestions: falta.opts,
        }]);
        return;
      }
      if (chatVideoDraft.aspectExplicit || chatVideoDraft.modelExplicit) saveVideoPrefs({ aspect: chatVideoDraft.aspect, modelId: chatVideoDraft.modelId });
      // personagens-opsis-leve-v475: @mia/@bigodes no vídeo do chat
      const charExpVideo = expandCharacterMentions(chatVideoDraft.prompt);
      if (charExpVideo.mentions.length) {
        chatVideoDraft.prompt = applyCharacterFragment(expandCharacterMentions(chatVideoDraft.prompt).sceneText, charExpVideo);
      }
      const imgAtt = attachments.find((a) => a.kind === 'image' && a.dataUrl);
      await loadCharacterPhotos(); // biblioteca-personagens-fotos-v475
      const charPrimary = charExpVideo.mentions.map((m) => m.references[0]).find(Boolean);
      const charUrl = charPrimary ? referenceImageUrl(charPrimary, gallery) : undefined;
      const thumb = chatVideoDraft.mode === 'imagem' ? await makeChatReferenceThumb(imgAtt?.dataUrl)
        : charUrl ? await makeChatReferenceThumb(charUrl) : undefined;
      const { request, error } = createChatVideoDraft(chatVideoDraft,
        chatVideoDraft.mode === 'imagem' && imgAtt ? { name: imgAtt.name, thumb, characterRefs: charExpVideo.mentions.map(mentionOrigin) }
          : charPrimary ? { name: `Personagem @${charExpVideo.mentions[0].character.handle} · ${referenceRoleLabel(charPrimary.role)}`, thumb, characterRefs: charExpVideo.mentions.map(mentionOrigin) }
          : undefined);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Vídeo · rascunho no chat',
        content: request ? chatVideoReply(request) + (charExpVideo.notes.length ? `\n\n${charExpVideo.notes.join('\n')}` : '')
          : `🎬 Não criei o rascunho ainda: ${error} Anexa a foto aqui no chat ou escolhe-a em **Vídeos → Rascunhos → Imagem → Vídeo**.`,
        generatedVideo: request ? { // chat-video-estudio-v478 cartao na conversa
          id: request.id, title: request.prompt, modelId: request.modelId,
          seconds: request.seconds, aspect: request.aspect || '3:4', requestId: request.id,
        } : undefined,
        suggestions: ['faz um vídeo de um gato a dançar na rua', 'abre a aba Vídeos'],
      }]);
      if (request) addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Pedido de vídeo no chat: “${request.prompt.slice(0, 110)}”`, context: 'chat-video-rascunho-v363: chat cria rascunho texto/imagem→vídeo na aba Vídeos, estado ainda-não-gerado, Kaggle/Colab é o próximo passo; nunca geração instantânea fingida.' });
      return;
    }

    // v385: pedido SD explícito no chat cria pedido no Estúdio SD
    // feedback-video-chat-v429: vídeo anexado -> feedback bom/mau/dicas/
    // prompt melhorado, com frames + visão + transcrição se existir.
    const videoAtt = attachments.find((a) => a.kind === 'video');
    if (localCmdsEnabled && videoAtt && isVideoFeedbackRequest(text, true)) {
      const frames = videoAtt.videoFrames?.length || (videoAtt.dataUrl ? 1 : 0);
      setIsThinking(true); setThinkingStatus(`🎬 A ver ${frames} fotograma(s)${videoAtt.transcriptText ? ' e a ouvir a transcrição' : ''} do vídeo…`);
      try {
        const res = await sendChatMessage({
          prompt: buildVideoFeedbackPrompt(text, { name: videoAtt.name, durationSec: videoAtt.durationSec, frames, transcript: videoAtt.transcriptText }),
          history: priorHistory.slice(-6), attachments, rules: [], lessons: [],
          settings: { ...settings, webSearchEnabled: false },
          onStatus: (st) => setThinkingStatus(st),
        });
        const basis = `\n\n— Base honesta: ${frames} fotograma(s) extraído(s) no browser${videoAtt.transcriptText ? ' + transcrição Whisper do áudio' : ' · sem transcrição de áudio (sem chave Groq, vídeo grande ou sem fala detetada) — não avaliei som'}.`;
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
          providerLabel: `Feedback vídeo · ${res.providerLabel || 'visão'}`,
          content: `${res.content}${basis}`,
          suggestions: ['melhora este prompt para vídeo', 'cria um vídeo a partir deste prompt'],
        }]);
      } catch (e) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Feedback vídeo · erro',
          content: `❌ Não consegui analisar o vídeo agora (${e instanceof Error ? e.message : 'erro'}). Os fotogramas ficaram anexados — tenta outra vez; não vou fingir feedback sem ver.`,
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // chat-imagem-obrigatoria-v428: só prompt/dica — modelo real responde
    // com prompt copiável, SEM gerar imagem/vídeo.
    if (localCmdsEnabled && isPromptOnlyRequest(text)) {
      setIsThinking(true); setThinkingStatus('✍️ A melhorar o prompt (sem gerar imagem)…');
      try {
        const ai = await callStructuredModel(settings, { prefer: 'gemini', timeoutMs: 20000,
          system: 'És especialista em prompts para imagem, vídeo e conteúdo. Responde em português europeu, curto e prático: 2-4 dicas rápidas e depois EXATAMENTE o formato:\nPrompt usado:\n<prompt final pronto a copiar, numa linha ou parágrafo>\nNão digas que geraste imagem/vídeo; isto é só o prompt.',
          user: text }).catch(() => null);
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Prompt · sem gerar',
          content: ai?.text?.trim() ? ai.text.trim() : '❌ Não consegui melhorar o prompt agora (modelos ocupados). Tenta outra vez daqui a pouco — não gerei nenhuma imagem.',
          suggestions: ['cria uma imagem de um gato', 'dá-me um prompt para vídeo de um gato a correr'],
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    const sdImgAtt = attachments.find((a) => a.kind === 'image' && a.dataUrl);
    // imagem-so-explicita-v464: sem contexto de projeto/motor a forçar
    // imagem — «Oii» gerou FLUX sem pedido. Só pedido explícito gera;
    // saudação/conversa normal segue para o modelo de texto.
    const chatSd = localCmdsEnabled && !isGreetingOnly(text) ? parseChatSdRequest(text, { hasImageAttachment: !!sdImgAtt }) : null;
    if (chatSd && !imageGenerationOn(settings)) {
      // interruptor-imagem-v444: desligado manda também neste caminho
      // (antes gerava FLUX/enfileirava SDXL ignorando o interruptor).
      setIsThinking(true); setThinkingStatus('🔎 Geração desligada — a buscar referências licenciadas…');
      try {
        const found = await searchImageReferenceCandidates(chatSd.prompt, settings, 4, { onProgress: (s) => setThinkingStatus(s) });
        if (!found.candidates.length) throw new Error(found.errors[0] || 'nenhuma referência licenciada encontrada');
        const items: GalleryItem[] = found.candidates.map((c) => ({ id: c.id, projectId, prompt: chatSd.prompt, mode: 'real' as const, provider: c.provider, imageUrl: c.url, createdAt: Date.now(), width: c.width, height: c.height, tags: tagsFromPrompt(chatSd.prompt), sourceKind: 'external' as const, attribution: c.attribution, trainingExcluded: c.trainingExcluded ?? true }));
        items.forEach((it) => recordChatImage({ id: it.id, prompt: chatSd.prompt, provider: it.provider, origin: 'licensed', attribution: it.attribution, sourceUrl: found.candidates.find((c) => c.id === it.id)?.sourceUrl }));
        setGallery((prev) => capGalleryItems([...items, ...prev.filter((g) => !items.some((it) => it.id === g.id))]));
        setHighlightedImageId(items[0].id);
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Referências licenciadas · geração desligada',
          content: `${IMAGE_GENERATION_OFF_NOTE}\n\nEncontrei **${items.length} referência(s) licenciada(s)** (não geradas por IA) e guardei na **Galeria** — a primeira está aqui. Valida com Fixe/Não fixe.`,
          generatedImage: { id: items[0].id, url: items[0].imageUrl, prompt: chatSd.prompt, mode: 'real' as const, projectId, saved: true, state: 'pronta' as const, provider: items[0].provider, width: items[0].width, height: items[0].height },
          suggestions: ['abre a aba Imagens', 'cria uma imagem de um elétrico em Lisboa'],
        }]);
      } catch (e) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Referências · geração desligada',
          content: `${IMAGE_GENERATION_OFF_NOTE}\n\nTambém não encontrei referências licenciadas agora (${e instanceof Error ? e.message : 'erro'}). Tenta outras palavras.`,
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    if (chatSd) {
      // personagens-opsis-leve-v475: @mia/@mia:praia/@bigodes expandem
      // para traços EN sujeito-primeiro; cena segue sem o @handle.
      const charExp = expandCharacterMentions(text);
      if (charExp.mentions.length) chatSd.prompt = expandCharacterMentions(chatSd.prompt).sceneText;
      const charNote = charExp.notes.length ? `\n\n${charExp.notes.join('\n')}` : '';
      await loadCharacterPhotos(); // biblioteca-personagens-fotos-v475 fotos importadas anexam no caminho local
      const charPrimary = charExp.mentions.map((m) => m.references[0]).find(Boolean);
      const charRefUrl = charPrimary ? referenceImageUrl(charPrimary, gallery) : undefined;
      const charRefItem = charRefUrl?.startsWith('data:') ? { imageUrl: charRefUrl, name: `Personagem @${charExp.mentions[0].character.handle}` } : undefined;
      const ai = await callStructuredModel(settings, { prefer: 'gemini', timeoutMs: 14000, system: SD_IMPROVE_SYSTEM, user: chatSd.prompt }).catch(() => null);
      const improved = parseSdImproved(ai?.text || '', chatSd.prompt);
      // sujeito-primeiro-en-v467: FLUX e Kaggle/SDXL usam o mesmo
      // prompt validado (sujeito primeiro em inglês); antes a fila
      // Kaggle ia com o prompt cru em português misturado.
      // identidade-preservada-v470: foto + pedido simples («põe-me numa
      // praia») -> prompt profissional completo com identidade exata;
      // sem foto nunca se inventa rosto.
      const identityPrompt = sdImgAtt && isIdentityRequest(text) ? buildIdentityPrompt(text, true) : null;
      const reinforced = reinforcePrompt(identityPrompt || improved.prompt, text, `${projectId}:${convId}`, { hasPhoto: !!sdImgAtt });
      const checkedBase = identityPrompt ? { prompt: reinforced.prompt, corrected: false }
        : chatSd.fromImage ? { prompt: reinforced.prompt, corrected: false } : validateDirectPrompt(chatSd.prompt, reinforced.prompt);
      const checkedChat = { ...checkedBase, prompt: applyCharacterFragment(checkedBase.prompt, charExp) }; // personagens-opsis-leve-v475 sujeito primeiro
      const sdThumb = chatSd.fromImage && sdImgAtt ? await makeChatReferenceThumb(sdImgAtt.dataUrl) : undefined;
      // tres-modos-imagem-v417 + fila-kaggle-v417: FLUX só, a nossa só
      // ou Ambas. A nossa/Ambas enfileiram DE VERDADE no Render
      // (/image/requests); com a sessão Kaggle ligada o aluno gera e a
      // imagem entra sozinha na Galeria pelo recetor. Sem token/servidor
      // diz-se honestamente — nunca «pedido criado» a fingir.
      // sdxl-galeria-melhorar-v427: «melhora esta imagem com SDXL» enfileira
      // SDXL mesmo com foto anexada / última da Galeria; original intacta.
      const textDesign = parseTextDesignRequest(text); // texto-design-v440
      const sdxlImprove = /(melhor\w*|corrige|empurr\w*)/i.test(text) && /(sdxl|a nossa|kaggle)/i.test(text);
      const imgEngine = sdxlImprove ? 'kaggle' : chatSd.fromImage ? 'flux' : resolveChatImageEngine(text);
      let queueNote = ''; let sdxlQueuedId = ''; // chat-imagem-obrigatoria-v428
      if (imgEngine === 'kaggle' || imgEngine === 'ambas') {
        const charRefThumb = charRefItem ? await makeChatReferenceThumb(charRefItem.imageUrl) : undefined;
        const req = createSdRequest({ ...chatSd, prompt: checkedChat.prompt, negative: improved.negative, reference: charRefThumb ? { name: charRefItem!.name || 'personagem', dataUrl: charRefThumb } : undefined }); // sujeito-primeiro-en-v467 + personagens-opsis-leve-v475 foto de referência anexada
        saveSdRequests([req, ...loadSdRequests()]);
        let queued: Awaited<ReturnType<typeof enqueueImageRequest>> = null;
        let queueError = '';
        try {
          const latestGallery = [...gallery].sort((a, b) => b.createdAt - a.createdAt)[0];
          queued = await enqueueImageRequest(
            { serverUrl: settings.renderApiUrl, token: settings.renderToken },
            sdxlImprove && !sdImgAtt && latestGallery
              ? buildSdxlImproveRequest(latestGallery)
              : sdxlImprove
                ? { ...buildSdxlImproveRequest({ id: 'chat-anexo', prompt: checkedChat.prompt, name: chatSd.prompt }), sourceId: undefined, sourceTitle: chatSd.prompt }
                : { prompt: checkedChat.prompt, negative: improved.negative, format: chatSd.format, model: 'sdxl', title: chatSd.prompt }); // sujeito-primeiro-en-v467
        } catch (e) { queueError = e instanceof Error ? e.message : 'erro'; }
        sdxlQueuedId = queued?.id || '';
        queueNote = queueHonestNote(queued ? 'queued' : queueError ? 'error' : 'not-configured', queueError);
        if (imgEngine === 'kaggle') {
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
            id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
            providerLabel: 'Imagem · a nossa (Kaggle SDXL)',
            content: sdxlImprove ? `🎓 **Melhorar com SDXL** (Kaggle, sem gastar FLUX): nova geração a partir do prompt/metadados, original intacta e resultado ligado a ela na Galeria. Honesto: ainda não é edição img2img dos mesmos píxeis.\n\n${queueNote}` : `🎨 Só **a nossa** (SDXL no Kaggle), sem gastar quota FLUX: «${chatSd.prompt}».\n\n${queueNote}\n\nHonesto: não é instantâneo no telemóvel — corre na GPU grátis do Kaggle. Para já e rápido, muda o seletor para **🎨 FLUX**.${charNote}`,
            suggestions: ['abre a aba Imagens', 'cria um gato com as duas'],
            generatedImage: { id: queued?.id || `sdxl_${Date.now()}`, url: '', prompt: chatSd.prompt, mode: 'real' as const, projectId, saved: false, state: queued ? 'gerando' as const : 'erro' as const, queueRequestId: queued?.id, engine: 'kaggle' as const, provider: 'SDXL · Kaggle (aluno)' },
          }]);
          return;
        }
      }
      if (!chatSd.fromImage) {
        // v398 bolha/estado/miniatura: pedido e skeleton aparecem já;
        // a mesma bolha passa a pronta/erro, sem duplicar mensagens.
        const pendingId = `msg_${Date.now()}_img`;
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
          id: pendingId, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Imagem · a criar',
          content: '🎨 A criar a imagem aqui no chat…',
          generatedImage: { id: pendingId, url: '', prompt: chatSd.prompt, mode: 'real' as const, projectId, saved: false, state: 'gerando' as const },
        }]);
        try {
          const finalPrompt = checkedChat.prompt + learnedPromptRules().suffix + (textDesign ? textDesign.cleanPromptSuffix : '');
          // ponte-cloudflare-v406: chat imagem só Cloudflare.
          setThinkingStatus('🎨 A criar imagem Cloudflare aqui no chat…');
          const res: any = await generateRealImageFree(finalPrompt, settings, (st) => setThinkingStatus(st), undefined, undefined, { skipEnhance: true });
          const composedUrl = textDesign ? await composeTextDesign(res.imageUrl, textDesign).catch(() => res.imageUrl) : res.imageUrl; // texto-design-v440
          const item = { id: `img_chat_${Date.now()}`, projectId, prompt: res.promptUsed || finalPrompt, name: (textDesign ? textDesign.title : chatSd.prompt).slice(0, 60), mode: 'real' as const,
            provider: textDesign ? `${res.provider} + design de texto` : res.provider, imageUrl: composedUrl, createdAt: Date.now(), width: res.width, height: res.height,
            sourceKind: 'generated' as const, tags: textDesign ? ['chat-v406','cloudflare','workers-ai','texto-design-v440'] : ['chat-v406','cloudflare','workers-ai'], description: `Gerada no chat principal: ${res.provider}`,
            license: 'FLUX.1 schnell Apache 2.0 (via Cloudflare Workers AI)', learningStatus: 'pending' as const };
          await handleImportGalleryItems([item]);
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs.map((m) => m.id !== pendingId ? m : {
            ...m, providerLabel: 'Imagem gerada · chat', content: `✅ Aqui está — criada no chat (${res.provider}) e guardada na **Galeria**. Diz **Fixe** ou **Não fixe** para aprender.${queueNote ? `\n\n${queueNote}` : ''}${charNote}`,
            generatedImage: { id: item.id, url: item.imageUrl, prompt: item.prompt, mode: 'real' as const, projectId, saved: true, state: 'pronta' as const, provider: res.provider, width: res.width, height: res.height },
            suggestions: ['cria um gato astronauta na lua', 'cria uma imagem de um elétrico em Lisboa'],
          }), ...(imgEngine === 'ambas' ? [{
            id: `msg_${Date.now()}_sdxl`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Imagem · SDXL pendente',
            content: sdxlQueuedId ? '🎓 **SDXL (a nossa)** está na fila Kaggle — quando chegar, a imagem aparece **aqui nesta bolha** e na Galeria, para comparares com o FLUX acima.' : `🎓 **SDXL (a nossa)** ainda não foi para a fila. ${queueNote}`,
            generatedImage: { id: sdxlQueuedId || `sdxl_${Date.now()}`, url: '', prompt: chatSd.prompt, mode: 'real' as const, projectId, saved: false, state: sdxlQueuedId ? 'gerando' as const : 'erro' as const, queueRequestId: sdxlQueuedId || undefined, engine: 'kaggle' as const, provider: 'SDXL · Kaggle (aluno)' },
          }] : [])]);
        } catch (e) {
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs.map((m) => m.id !== pendingId ? m : {
            ...m, providerLabel: 'Imagem · erro', content: `❌ Não gerou agora: ${e instanceof Error ? e.message : 'erro'} — toca **Gerar outra** para repetir o mesmo prompt.`,
            generatedImage: { id: pendingId, url: '', prompt: chatSd.prompt, mode: 'real' as const, projectId, saved: false, state: 'erro' as const },
            suggestions: [`cria uma imagem de ${chatSd.prompt}`],
          }), ...(imgEngine === 'ambas' && sdxlQueuedId ? [{
            id: `msg_${Date.now()}_sdxl`, role: 'assistant' as const, createdAt: Date.now(), providerLabel: 'Imagem · SDXL pendente',
            content: '🎓 O FLUX falhou, mas o **SDXL (a nossa)** está na fila Kaggle — quando chegar aparece **aqui** e na Galeria.',
            generatedImage: { id: sdxlQueuedId, url: '', prompt: chatSd.prompt, mode: 'real' as const, projectId, saved: false, state: 'gerando' as const, queueRequestId: sdxlQueuedId, engine: 'kaggle' as const, provider: 'SDXL · Kaggle (aluno)' },
          }] : [])]);
        }
        return;
      }
      const req = createSdRequest({ ...chatSd, prompt: improved.prompt, negative: improved.negative, reference: sdThumb && sdImgAtt ? { name: sdImgAtt.name, dataUrl: sdThumb } : undefined });
      saveSdRequests([req, ...loadSdRequests()]);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Imagem SD · pedido no chat', content: sdChatReply(req) + (identityPrompt ? `\n\n${identityPromptNote(identityPrompt)}` : ''),
        suggestions: ['abre a aba Imagens', 'cria uma imagem de um elétrico em Lisboa, paisagem'],
      }]);
      return;
    }

    // v364: comandos/atalhos antigos de jogo não executam nem são
    // sugeridos — backup fora da app, foco Conversa·Imagens·Vídeos.
    if (localCmdsEnabled && isGameResidueRequest(text)) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, createdAt: Date.now(),
        providerLabel: 'Space Memory · Conversa · Imagens · Vídeos',
        content: noGameResidueReply(),
        suggestions: NO_GAME_RESIDUE_SUGGESTIONS,
      }]);
      return;
    }

    // v255: imagem/efeito explícito NÃO cai nas rotas 3D/jogo.
    const earlyGalleryTask = localCmdsEnabled ? parseChatGalleryTask(text, { hasAttachment: attachments.some((a) => a.kind === 'image' && a.dataUrl) }) : null;
    if (earlyGalleryTask && isExplicitImageGalleryPrompt(text, earlyGalleryTask) && !isGameCreationPrompt(text)) {
      await executeChatGalleryTask(earlyGalleryTask, userMessage, attachments);
      return;
    }

    // 1a000aaaa. scene-document-commandbus-glb-preflight-credits-v203:
    // SceneDocument snapshot/restore/undo + CommandBus + guarda de créditos
    // pelo chat, sem roubar conversa normal.
    const creditsCmd = parseCreditsChatCommand(text);
    const sceneCmd = creditsCmd ? null : parseSceneChatCommand(text);
    if ((creditsCmd && (!informational || /cr[ée]dito|or[çc]amento|saldo/i.test(text))) || (sceneCmd && gameCmdsEnabled)) {
      let content = creditsBudgetSummary();
      let providerLabel = 'Guarda de créditos';
      if (sceneCmd) {
        providerLabel = 'SceneDocument · CommandBus';
        const currentScene = loadStudio3DProject();
        if (sceneCmd.kind === 'help') content = SCENE_DOCUMENT_HELP;
        else if (sceneCmd.kind === 'scene-info') content = sceneDocumentSummary(currentScene);
        else if (sceneCmd.kind === 'list-snapshots') content = sceneSnapshotsSummary();
        else if (sceneCmd.kind === 'command-history') content = commandReceiptsSummary();
        else if (sceneCmd.kind === 'snapshot') {
          const result = executeSceneCommand(currentScene, { type: 'snapshot', label: sceneCmd.label }, { source: 'chat' });
          content = `${result.message}\n\n${sceneSnapshotsSummary()}`;
        } else if (sceneCmd.kind === 'restore-latest') {
          const latest = loadSceneSnapshots()[0];
          if (!latest) content = '📸 Ainda não há snapshot para restaurar. Diz `/snapshot antes da alteração` primeiro.';
          else {
            const result = restoreSceneSnapshot(currentScene, latest.id, 'chat');
            if (result.receipt.ok) { saveStudio3DProject(result.project); setActiveTab('chat'); }
            content = result.message;
          }
        } else if (sceneCmd.kind === 'undo') {
          const result = undoLastSceneCommand(currentScene, 'chat');
          if (result.receipt.ok) { saveStudio3DProject(result.project); setActiveTab('chat'); }
          content = result.message;
        }
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel,
        suggestions: ['/snapshot antes da alteração', '/snapshots', 'desfaz o último comando', '/creditos'],
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `SceneDocument/CommandBus/créditos pelo chat: “${text.slice(0, 120)}”`, context: 'scene-document-commandbus-glb-preflight-credits-v203: snapshot versionado, comandos auditáveis com undo seguro, GLB preflight e guarda local de créditos anti-loop.' });
      return;
    }


    // 1a000aaaa2. audio-skill-adaptativa-fontes-unificadas-ceu-sol-v205:
    // skill de áudio adaptativa por projeto + sons externos pelo chat.
    const audioCmd = isGameCreationPrompt(text) ? null : parseAudioChatCommand(text); // v251 criar jogo vence áudio
    if (gameCmdsEnabled && audioCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      const scene = loadStudio3DProject();
      let profile = loadAudioProfile(scene);
      let content = GAME_AUDIO_HELP;
      try {
        if (audioCmd.kind === 'sources') content = commercialMusicSourcesText(); // musica-livre-comercial-fontes-v209
        else if (audioCmd.kind === 'summary') content = audioProfileSummary(profile);
        else if (audioCmd.kind === 'toggle') {
          profile = saveAudioProfile({ ...profile, enabled: audioCmd.enabled ?? true });
          content = profile.enabled ? '🔊 Som do jogo **ligado** neste projeto (música/ambiente/efeitos/UI). Toca Jogar — começa ao primeiro toque.' : '🔇 Som do jogo **desligado** neste projeto. Diz “liga o som do jogo” para voltar.';
          if (profile.enabled) playGameAudio(profile, 'ui');
        } else if (audioCmd.kind === 'volume' && audioCmd.bus) {
          profile = saveAudioProfile({ ...profile, volumes: { ...profile.volumes, [audioCmd.bus]: audioCmd.volume ?? 0.5 } });
          content = `🔊 ${AUDIO_BUS_LABEL[audioCmd.bus]} a **${Math.round((audioCmd.volume ?? 0.5) * 100)}%** neste projeto.\n\n${audioProfileSummary(profile)}`;
          playGameAudio(profile, 'ui');
        } else if (audioCmd.kind === 'test') {
          setActiveTab('chat');
          startSceneAudio(profile);
          (['jump', 'coin', 'attack', 'win'] as const).forEach((event, i) => window.setTimeout(() => playGameAudio(profile, event), i * 420));
          content = '🔊 A testar: música+ambiente da cena e salto → moeda → ataque → vitória. Ajusta buses/eventos em Jogo 3D → 🔊 Áudio.';
        } else if (audioCmd.kind === 'search' && audioCmd.query) {
          setIsThinking(true);
          setThinkingStatus('🔊 Passo 1/3 · A procurar sons CC0/CC BY no Openverse (sem chave)…');
          const sounds = await searchExternalSounds(audioCmd.query, audioCmd.soundKind || 'sound');
          setThinkingStatus('🔊 Passo 2/3 · A ligar o melhor ao evento do jogo…');
          const event = audioCmd.event || 'interact';
          const best = sounds[0];
          profile = saveAudioProfile({ ...profile, assignments: { ...profile.assignments, [event]: best },
            learned: { ...profile.learned, searches: [audioCmd.query, ...profile.learned.searches.filter((x) => x !== audioCmd.query)].slice(0, 10) } });
          profile = learnAudioPreference(profile, `${AUDIO_EVENT_LABEL[event]}: ${best.title} (${best.license})`);
          setThinkingStatus('🔊 Passo 3/3 · Skill de áudio aprendeu este projeto…');
          playGameAudio(profile, event === 'music' || event === 'ambience' ? 'interact' : event);
          setActiveTab('chat');
          content = `🔊 **Sons externos dentro da app** para “${audioCmd.query}” (Openverse CC0/CC BY):\n${sounds.slice(0, 6).map((snd) => `• ${snd.title} — ${snd.source} · ${snd.license}${snd.durationSec ? ` · ${snd.durationSec}s` : ''}`).join('\n')}\n\nLiguei **${best.title}** a ${AUDIO_EVENT_LABEL[event]} neste projeto. Atribuição: ${best.attribution}\nA skill de áudio guardou o gosto/ambiente deste jogo — quando voltares, reutiliza sem refazer. Troca no painel 🔊 Áudio ou diz “procura outro som de ${audioCmd.query} para o jogo”.`;
        }
      } catch (e) {
        content = `⚠️ ${e instanceof Error ? e.message : 'Áudio indisponível agora.'} Os sons sintetizados próprios continuam a funcionar no preview.`;
      } finally { setIsThinking(false); setThinkingStatus(''); }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Áudio do jogo · skill adaptativa',
        suggestions: ['/sons', '/fontes-musica', 'mete música de aventura no jogo', 'modela um foguete por código'],
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Áudio do jogo pelo chat: “${text.slice(0, 120)}”`, context: 'audio-skill-adaptativa-fontes-unificadas-ceu-sol-v205: skill de áudio por projeto, buses/ducking, Openverse CC0/CC BY dentro da app, síntese própria, céu/sol realista.' });
      return;
    }

    // 1a000aaa. ideias-jogo-sprites-assets-chat-v199: sugestões de ideias
    // para o jogo atual, executáveis com um toque (sprites/assets/câmara…).
    const ideasCmd = isGameCreationPrompt(text) ? null : parseGameIdeasCommand(text); // v251
    if (gameCmdsEnabled && ideasCmd) {
      const { content, suggestions } = gameIdeasMessage(loadStudio3DProject(), ideasCmd.theme);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Ideias do jogo', suggestions,
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Ideias de jogo pedidas pelo chat: “${text.slice(0, 120)}”`, context: 'ideias-jogo-sprites-assets-chat-v199: sugestões contextuais executáveis; sprites/assets licenciados pelo chat (game assets/game sprites).' });
      return;
    }

    // 1a000aa. ai-sandbox-compilar-testar-v198: a IA compila/testa na
    // sandbox própria e só atualiza o painel do jogo se passar.
    const sandboxCmd = parseSandboxCommand(text);
    if (gameCmdsEnabled && sandboxCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        setThinkingStatus('🧪 Sandbox local a compilar/testar o código (sem modelo nesta etapa)…');
        const sceneBeforeSandbox = loadStudio3DProject(); // v294
        const { result, project: nextProject } = await compileTestAndUpdate(sceneBeforeSandbox, sandboxCmd.code);
        if (result.ok) { snapshotBeforeEdit(sceneBeforeSandbox, 'Antes da edição da sandbox'); saveStudio3DProject(nextProject); }
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const,
          content: sandboxReport(result), createdAt: Date.now(), providerLabel: 'Sandbox da IA',
        }]);
        addLessonSilently({ category: 'style', sentiment: result.ok ? 'positive' : 'neutral', summary: `Sandbox compilar/testar pelo chat: ${result.ok ? 'passou e atualizou o jogo' : 'falhou, jogo intacto'}`, context: 'ai-sandbox-compilar-testar-v198: compilar->executar isolado->simular->atualizar painel; add folder/pasta; GLB imagens->jogo.' });
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }

    // game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218: Build Game
    // Chat — logica composta, moedas, menus, GPS/minimapa, objetivos e
    // posicoes editaveis falando; sandbox valida antes de aplicar.
    // v235 imagem -> personagem: cores da imagem + nome viram heroi editavel
    const imgAtt = attachments.find((a) => a.kind === 'image' && a.dataUrl);
    if (gameCmdsEnabled && imgAtt && /(personagem|heroi|boneco).*(desta|dessa|da) imagem|imagem.*(personagem|heroi|boneco)|redesenha.*3d/i.test(text)) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        setThinkingStatus('🖼️ Passo 1/3 · A ler cores/nome da imagem…');
        const colors = await new Promise<{top?:string;mid?:string;bottom?:string}>((resolve) => {
          const img = new Image();
          img.onload = () => { try {
            const c = document.createElement('canvas'); c.width = 24; c.height = 24;
            const ctx = c.getContext('2d'); if (!ctx) return resolve({});
            ctx.drawImage(img, 0, 0, 24, 24);
            const avg = (y0:number,y1:number) => { const d = ctx.getImageData(4,y0,16,y1-y0).data; let r=0,g=0,b=0,n=0;
              for (let i=0;i<d.length;i+=4){ if(d[i+3]<40)continue; r+=d[i];g+=d[i+1];b+=d[i+2];n++; }
              return n ? '#'+[r/n,g/n,b/n].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('') : undefined; };
            resolve({ top: avg(1,7), mid: avg(9,16), bottom: avg(17,23) });
          } catch { resolve({}); } };
          img.onerror = () => resolve({}); img.src = imgAtt.dataUrl!;
        });
        const nameM = text.match(/chamad[oa]\s+([\p{L}0-9 _-]{2,40})/iu);
        const made = appearanceFromImage({ name: nameM?.[1]?.trim() || imgAtt.name, prompt: text, ...colors });
        const scene = loadStudio3DProject();
        const playerObj = scene.objects.find((o) => o.role === 'player' && o.kind === 'character') || scene.objects.find((o) => o.kind === 'character');
        if (playerObj) {
          const next = { ...scene, objects: scene.objects.map((o) => o.id === playerObj.id ? { ...applyAppearanceToObject(o, made.appearance), name: made.name } : o), updatedAt: Date.now() };
          saveStudio3DProject(next); setActiveTab('chat');
        }
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const,
          content: `🖼️ **Personagem da imagem criado: ${made.name}** — redesenhado no herói articulado que anda (cores da imagem no cabelo/roupa/calças, nome+vida por cima no jogo). Edita no chat (“cabelo azul comprido”, “roupa vermelha”) ou em Jogo 3D → Skins, e pré-visualiza em Jogar/nova aba.\nHonesto: não é reconstrução 3D fotorealista da foto; para malha real, TripoSR/InstantMesh em GPU/Kaggle e importar o GLB.`,
          createdAt: Date.now(), providerLabel: 'Imagem → personagem · sandbox',
          suggestions: ['pré-visualizar jogo', 'mete primeira pessoa', 'feedback: personagem está bom'],
        }]);
        addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Imagem->personagem: ${made.name}`, context: 'imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235' });
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }


    // memoria-semantica-recast-mapa-projeto-partilha-v238: memoria semantica,
    // memoria exata de projeto, mapa prompt/foto/planta e partilha offline.
    const semanticCmd = localCmdsEnabled ? parseSemanticMemoryCommand(text) : null;
    const projectCmd = localCmdsEnabled ? parseProjectMemoryCommand(text) : null;
    const rememberCmd = localCmdsEnabled ? text.trim().match(/^(?:lembra-te que|lembra que|memoriza que|guarda na memória que)\s+(.+)$/i) : null;
    const shareCmd = gameCmdsEnabled && isShareGameRequest(text);
    const mapCmd = gameCmdsEnabled && !isGameCreationPrompt(text) && isMapBlueprintRequest(text); // v251 jogo com mapa continua jogo
    if (semanticCmd || projectCmd || rememberCmd || shareCmd || mapCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        const sceneNow = loadStudio3DProject();
        const gameName = sceneNow.name || 'Jogo Space Memory';
        let content = ''; let providerLabel = 'Memória · projeto';
        if (rememberCmd?.[1]) {
          const saved = rememberSemanticNow(rememberCmd[1], { projectId, scope: 'project', kind: 'user' });
          content = saved ? `🧠 Guardado na memória semântica deste projeto: “${rememberCmd[1]}”. Pergunta “o que lembras sobre …?” quando quiseres.` : '🧠 Não guardei: texto demasiado curto ou parece conter um segredo/chave (nunca guardo segredos).';
        } else if (semanticCmd) {
          content = semanticMemorySummary(semanticCmd.query, projectId);
        } else if (projectCmd?.type === 'list') {
          content = projectListSummary();
        } else if (projectCmd?.type === 'name') {
          const journal = recordProjectMemory(projectCmd.name, 'decision', `Nome do projeto definido: ${projectCmd.name}. Pedido: ${text}`);
          content = `📓 Projeto chamado **«${projectCmd.name}»**. A partir de agora guardo a memória exata (prompts e decisões).\n${journal ? projectJournalSummary(journal, 12) : ''}`;
          setActiveTab('chat');
        } else if (projectCmd?.type === 'continue' || projectCmd?.type === 'recall') {
          const wanted = projectCmd.name || gameName;
          const journal = findProjectJournal(loadProjectJournals(), wanted);
          content = journal ? projectJournalSummary(journal)
            : `📓 Ainda não tenho diário exato de «${wanted}». ${projectListSummary()}`;
          if (journal && projectCmd.type === 'continue') {
            recordProjectMemory(journal.name, 'system', 'Projeto retomado pelo chat para continuar exatamente daqui.');
            content += '\n\n✅ Retomado com esta memória. Diz o que queres fazer a seguir.';
            setActiveTab('chat');
          }
        } else if (projectCmd?.type === 'delete') {
          const journal = findProjectJournal(loadProjectJournals(), projectCmd.name);
          if (!journal) content = `📓 Não encontrei o projeto «${projectCmd.name}». ${projectListSummary()}`;
          else if (!/confirmo|confirmar|sim,? apaga|apaga mesmo/i.test(text)) {
            content = `⚠️ Apagar **«${journal.name}»** apaga também a memória exata e semântica desse projeto. Se é mesmo isso, escreve: **confirmo, apaga o projeto ${journal.name}**.`;
          } else {
            deleteProjectMemory(journal.id);
            content = `🗑️ Projeto «${journal.name}» e a sua memória foram apagados. Outros projetos ficaram intactos.`;
          }
        } else if (shareCmd) {
          setThinkingStatus('🔗 A comprimir o jogo para link offline (sem segredos/imagens pesadas)…');
          const made = await encodeSharedGameLink({
            name: gameName, scene: sceneNow, world: sceneNow.world,
            rules: sceneNow.game?.logic, missions: sceneNow.game?.logic?.missions,
          }, window.location.href);
          if (made.ok) {
            try { await navigator.clipboard.writeText(made.url); } catch { /* copiar manual */ }
            recordProjectMemory(gameName, 'decision', 'Link de partilha offline criado para amigos jogarem sozinhos.');
            content = `🔗 **Link do jogo «${gameName}» pronto** (copiado se o Android deixou):\n${made.url}\n\n${SHARE_OFFLINE_EXPLANATION}`;
          } else content = `⚠️ ${made.reason}\n\n${SHARE_OFFLINE_EXPLANATION}`;
          providerLabel = 'Partilhar jogo · offline';
        } else if (mapCmd) {
          const img = attachments.find((a) => a.kind === 'image' && a.dataUrl);
          setThinkingStatus(img ? '🗺️ A interpretar foto/planta em mapa jogável…' : '🗺️ A criar mapa pelo prompt…');
          const plan = img
            ? await planMapFromImageDataUrl(img.dataUrl!, /planta|blueprint|desenho|esquema/i.test(text))
            : planMapFromPrompt(text);
          // Preserva jogador/NPC/inimigos/animais/veiculos/missoes/regras;
          // substitui apenas objetos de mapa gerados antes (map238_).
          const keep = sceneNow.objects.filter((o) => !o.id.startsWith('map238_')
            && (o.role === 'player' || o.role === 'npc' || o.role === 'enemy'
              || o.kind === 'character' || o.kind === 'animal' || o.kind === 'vehicle' || o.kind === 'glb' || o.kind === 'sprite' || o.kind === 'ball'));
          const next = { ...sceneNow, objects: [...keep, ...plan.objects],
            world: normalizeWorld3D({ ...normalizeWorld3D(sceneNow.world), ...plan.worldPatch }),
            updatedAt: Date.now() };
          snapshotBeforeEdit(sceneNow, 'Antes de aplicar este mapa'); saveStudio3DProject(next); setActiveTab('chat'); // v294
          recordProjectMemory(gameName, 'map', `${plan.title} (${plan.source}): ${plan.summary.join('; ')}. Jogador/NPC/missões preservados.`);
          rememberSemanticNow(`Mapa do jogo ${gameName}: ${plan.summary.join(', ')}`, { projectId, scope: 'project', kind: 'game' });
          content = `🗺️ **${plan.title}** aplicado ao projeto «${gameName}».\n• ${plan.summary.join('\n• ')}\n• ${plan.objects.length} objeto(s) editáveis em Jogo 3D; jogador, NPC, missões e regras preservados.\n• NPC/inimigos contornam paredes/casas com Recast navmesh (fallback A*).\n${img ? 'Honesto: é uma interpretação jogável da foto/planta, não reconstrução arquitetónica exata — edita qualquer parede/casa no estúdio.' : 'Diz “mais casas”, “rio maior” ou anexa uma foto/planta e diz “faz mapa desta planta”.'}`;
          providerLabel = 'Mapa prompt/foto/planta · sandbox';
        }
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
          createdAt: Date.now(), providerLabel,
          suggestions: NO_GAME_RESIDUE_SUGGESTIONS,
        }]);
        addLessonSilently({ category: 'style', sentiment: 'positive', summary: `v238 memoria/projeto/mapa/partilha: “${text.slice(0, 100)}”`, context: 'memoria-semantica-recast-mapa-projeto-partilha-v238: memoria semantica local, Recast navmesh, mapa prompt/foto/planta, memoria exata projeto, link offline.' });
      } catch (e) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const,
          content: `⚠️ Não consegui concluir agora: ${e instanceof Error ? e.message : 'erro desconhecido'}. O projeto ficou como estava.`,
          createdAt: Date.now(), providerLabel: 'Memória · projeto · mapa · partilha v238',
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    // v238: decisoes significativas entram na memoria semantica do projeto
    // (sem segredos; comandos locais acima ja registaram as suas).
    if (settings.autoLearnEnabled && text.trim().length >= 24
      && /\b(quero|prefiro|sempre|nunca|decidi|decidimos|o jogo|a musica|o mapa|a missao)\b/i.test(text)) {
      rememberSemanticNow(text, { projectId, scope: 'project', kind: /jogo|mapa|missao/i.test(text) ? 'game' : 'decision' });
    }

    // v302 edição de arma/efeito/HUD pelo chat via híbrido: aplica direto
    // no jogo aberto (snapshot antes, «voltar atrás» desfaz), sem código
    // para copiar. Criação de jogo novo continua a vencer (v251).
    // v305 blueprint editável pelo chat: «blueprint: liga minimapa /
    // desliga moedas / câmara primeira pessoa» aplica no jogo aberto
    // (snapshot antes; versão anterior do blueprint guardada).
    const bpEdit = gameCmdsEnabled && !isGameCreationPrompt(text) ? parseBlueprintChatEdit(text) : null;
    if (bpEdit) {
      const sceneNow = loadStudio3DProject();
      snapshotBeforeEdit(sceneNow, 'Antes de editar o blueprint pelo chat');
      const r = bpEdit.camera ? editBlueprintCamera(sceneNow, bpEdit.camera)
        : bpEdit.key ? editBlueprintSystem(sceneNow, bpEdit.key, bpEdit.on) : null;
      if (r) { saveStudio3DProject(r.project); setActiveTab('chat'); }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: r ? `${r.note}\n${ROLLBACK_CHAT_NOTE}` : '🧩 O jogo aberto ainda não tem blueprint guardado — cria um jogo pelo chat e depois edita o blueprint aqui ou no painel Jogo jogável.',
        createdAt: Date.now(), providerLabel: 'Blueprint editável · v305',
        suggestions: ['blueprint: liga minimapa', 'pré-visualizar jogo', 'voltar atrás'],
      }]);
      return;
    }

    const weaponEdit = gameCmdsEnabled && !isGameCreationPrompt(text) ? parseWeaponChatEdit(text) : null;
    if (weaponEdit) {
      const sceneNow = loadStudio3DProject();
      const logicNow = sanitizeGameLogic(sceneNow.game?.logic);
      const genreNow = String(logicNow.blueprint?.genre || '');
      const shooterNow = ['fps','survival'].includes(genreNow) || logicNow.systems.ammoEnabled || logicNow.blueprint?.sceneKind === 'endless-metro-shooter' || logicNow.blueprint?.variant === 'sandbox-football-shooter';
      let content: string;
      if (!shooterNow) {
        content = `🎮 O jogo aberto (${sceneNow.name}) não tem armas — é do género ${genreNow || 'atual'} e fica puro, sem sistemas de outro jogo. Se queres mesmo armas nele, pede um híbrido (ex.: «cria Subway com tiros») e eu crio essa versão.`;
      } else {
        snapshotBeforeEdit(sceneNow, 'Antes de editar a arma pelo chat');
        const nextLogic = { ...logicNow };
        const changes: string[] = [];
        if (weaponEdit.weaponIndex != null && weaponEdit.weaponIndex >= 0) { nextLogic.weaponIndex = weaponEdit.weaponIndex; changes.push(`arma equipada: ${WEAPONS[weaponEdit.weaponIndex].icon} ${WEAPONS[weaponEdit.weaponIndex].name}`); }
        else if (weaponEdit.hudNote === 'próxima arma') { nextLogic.weaponIndex = ((logicNow.weaponIndex ?? 3) + 1) % WEAPONS.length; changes.push(`arma trocada para ${WEAPONS[nextLogic.weaponIndex].icon} ${WEAPONS[nextLogic.weaponIndex].name}`); }
        if (weaponEdit.effect) { nextLogic.weaponEffect = weaponEdit.effect === 'nenhum' ? undefined : weaponEdit.effect; changes.push(weaponEdit.effect === 'nenhum' ? 'efeito da arma removido' : `efeito ${weaponEdit.effect} na arma (HUD + troca)`); }
        if (weaponEdit.hudNote && weaponEdit.hudNote !== 'próxima arma') { nextLogic.weaponHudStyle = weaponEdit.hudNote; changes.push(`HUD da arma ${weaponEdit.hudNote} (arma atual + munições + próxima, toca para trocar)`); }
        if (weaponEdit.grenade) { nextLogic.grenadesEnabled = true; changes.push('granadas ligadas (só porque pediste)'); }
        saveStudio3DProject({ ...sceneNow, game: { ...(sceneNow.game || {}), logic: sanitizeGameLogic(nextLogic) } as typeof sceneNow.game, updatedAt: Date.now() });
        setActiveTab('chat');
        content = `🔫 **Arma editada no jogo aberto** — ${changes.join(' · ')}. ${ROLLBACK_CHAT_NOTE}`;
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Híbrido · arma/HUD v302',
        suggestions: ['pré-visualizar jogo', 'voltar atrás', 'troca a arma para pistola'],
      }]);
      return;
    }

    // v314 refinamento do jogo aberto aplica À CENA (objetos/mundo/HUD)
    // com snapshot antes — ou diz honestamente que não conseguiu.
    // Antes caía em Build Game Chat/Mapa, guardava lógica e dizia feito.
    if (gameCmdsEnabled && !isGameCreationPrompt(text) && isSceneRefinement(text)) {
      const sceneNow = loadStudio3DProject();
      const refined = applySceneRefinement(sceneNow, text);
      if (refined.ok) {
        snapshotBeforeEdit(sceneNow, 'Antes do refinamento pelo chat');
        saveStudio3DProject(refined.project); setActiveTab('chat');
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: refined.ok
          ? `🛠 **Aplicado na cena** — ${refined.changes.join(' · ')}. Abre Jogar para veres; ${ROLLBACK_CHAT_NOTE}`
          : `⚠️ ${refined.reason}`,
        createdAt: Date.now(), providerLabel: 'Híbrido · refinamento na cena v314',
        suggestions: ['pré-visualizar jogo', 'voltar atrás', 'põe pôr do sol'],
      }]);
      return;
    }

    const gameChatCmd = parseGameChatCommand(text);
    const fightingCorrection = /\b(luta|ringue|rondas?)\b/i.test(text) && (isGameCreationPrompt(text) || /^corrige/i.test(text.trim()));
    if (gameCmdsEnabled && gameChatCmd && !fightingCorrection) { // v311 correção de luta cria luta com rondas, não Build Game Chat genérico
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        setThinkingStatus('🎮 Passo 1/3 · Build Game Chat: a traduzir texto/código em lógica do jogo…');
        const sceneBeforeGameChat = loadStudio3DProject(); // v294
        const applied = gameChatCmd.kind === 'help'
          ? { ok: true, project: sceneBeforeGameChat, message: GAME_CHAT_HELP }
          : applyGameChatCommand(sceneBeforeGameChat, gameChatCmd);
        if (applied.ok && gameChatCmd.kind !== 'help') snapshotBeforeEdit(sceneBeforeGameChat, 'Antes da edição pelo chat');
        setThinkingStatus('🧪 Passo 2/3 · Sandbox: em pé, limites, física e regras…');
        if (applied.ok && gameChatCmd.kind !== 'help') { saveStudio3DProject(applied.project); setActiveTab('chat'); }
        setThinkingStatus('🎮 Passo 3/3 · Pronto no Estúdio 3D / Jogar…');
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, content: applied.message,
          createdAt: Date.now(), providerLabel: 'Build Game Chat · sandbox',
          suggestions: sanitizeGameLogic(sceneBeforeGameChat.game?.logic).blueprint?.genre === 'fighting'
            ? ['cria já, sem perguntas, um jogo de luta 1 contra 1 com rondas', 'pré-visualizar jogo', 'voltar atrás']
            : ['liga modo espectador quando morrer', 'respawn em 5 segundos com checkpoint', 'liga munições carregador 12 e kill feed', 'ronda de 90 segundos com placar e equipas', 'pré-visualizar jogo'], // v311 sem espectador/munições numa luta
        }]);
        recordTabMemory('chat', projectId, text.slice(0, 240)); addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Build Game Chat: “${text.slice(0, 120)}”`, context: 'modo-espectador-sistemas-tradicionais-v224 jogador-animado-npc-inimigos-spawn-v220 game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218: espectador/respawn/municoes/inventario/killfeed/placar/ronda/powerups, logica gatilho->acao composta, moedas/menu/GPS/minimapa, posicoes falando ou na aba, sandbox.' });
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }

    // v301 gerar mapa à vontade: layout novo dentro do género atual
    // (snapshot antes; «voltar atrás» desfaz). Criação de jogo novo vence.
    if (gameCmdsEnabled && !isGameCreationPrompt(text) && /\b(gera|gerar|cria|criar|faz|fazer|quero|outro|novo|muda|mudar|troca|trocar)\b[^.]{0,24}\bmapa\b/i.test(text) && /outro|novo|diferente|gera|gerar|muda|troca|à vontade|a vontade/i.test(text)) {
      const sceneNow = loadStudio3DProject();
      snapshotBeforeEdit(sceneNow, 'Antes de gerar outro mapa'); // v301
      const gen = generateClosedMap(sceneNow);
      saveStudio3DProject(gen.project); setActiveTab('chat');
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: `🎲 **${gen.summary}**\n${ROLLBACK_CHAT_NOTE}`,
        createdAt: Date.now(), providerLabel: 'Gerar mapa · vida/texturas v301',
        suggestions: ['gera outro mapa', 'pré-visualizar jogo', 'voltar atrás'],
      }]);
      return;
    }

    // v294 voltar atrás/refazer: rollback exato do snapshot guardado antes
    // da última edição do híbrido/chat ou criação/substituição de jogo.
    if (gameCmdsEnabled && /^(voltar atr[aá]s|desfazer|desfaz|undo|refazer|refaz|redo)\b/i.test(text.trim())) {
      const wantsRedo = /^(refazer|refaz|redo)\b/i.test(text.trim());
      const r = wantsRedo ? redoSceneEdit(loadStudio3DProject()) : rollbackSceneEdit(loadStudio3DProject());
      if (r) { saveStudio3DProject(r.project); setActiveTab('chat'); }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: r ? (wantsRedo ? `↪ **Edição refeita** — o jogo voltou ao estado depois da edição. Escreve «voltar atrás» para desfazer outra vez.` : `↩ **Voltou atrás** — restaurei exatamente o estado anterior (${r.label}). O jogo está como estava antes dessa edição; escreve «refazer» se afinal querias a edição.`)
          : (wantsRedo ? 'Não há edição desfeita para refazer.' : 'Não há snapshot anterior guardado para voltar atrás — o snapshot nasce antes de cada edição do híbrido/chat e de cada criação de jogo.'),
        createdAt: Date.now(), providerLabel: 'Snapshot · rollback v294',
        suggestions: wantsRedo ? ['voltar atrás', 'pré-visualizar jogo'] : ['refazer', 'pré-visualizar jogo'],
      }]);
      return;
    }
    // v331 desenho manual: «quero desenhar» abre Imagens + estúdio de desenho.
    if (localCmdsEnabled && wantsManualDrawing(text)) {
      setActiveTab('images'); setOpenDrawingSignal((n) => n + 1);
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: '🎨 **Estúdio de desenho aberto** em Imagens — desenha à mão, por cima de uma referência se quiseres, com camadas de traço e desfazer/refazer no topo. O desenho guardado fica na Galeria.',
        createdAt: Date.now(), providerLabel: 'Desenho manual · local',
        suggestions: ['cria uma imagem de um pôr do sol', 'faz um vídeo de um gato a dançar na rua'],
      }]);
      return;
    }
    // v275 repor mapa limpo (feedback v284 tratado no inicio).
    if (gameCmdsEnabled && /^(repor|repõe|repoe|reset|fechar jogo|fecha o jogo|mapa limpo|começar do zero|comecar do zero)\b/i.test(text.trim()) && /mapa|jogo|limpo|zero|repor|reset/i.test(text)) {
      const warn = backupProjectIfUnsaved(loadStudio3DProject());
      snapshotBeforeEdit(loadStudio3DProject(), 'Antes de repor o mapa limpo'); // v294
      const fresh = defaultStudio3DProject(); saveStudio3DProject(fresh); savePendingGamePlan(null); setActiveTab('chat');
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: `🧹 **Mapa genérico limpo reposto** — só personagem + mapa, tudo o resto desligado.${warn ? ` ${warn}` : ''} Pede um jogo e só ligo o que esse género precisa.`,
        createdAt: Date.now(), providerLabel: 'Estúdio · local',
        suggestions: ['faz um Subway no túnel fechado', 'faz um jogo de futebol', 'faz um jogo de pesca no lago'],
      }]);
      return;
    }

    // v321 CORREÇÃO FICA NO PROJETO ABERTO: «corrige…» nunca troca de
    // projeto/género (FPS→Futebol, Cidade→Pesca, estúdio Terror/chat Luta).
    // Aplica refinamento à cena aberta ou diz honestamente; criar outro
    // jogo só com pedido explícito («cria outro jogo», «e um jogo de…»).
    if (gameCmdsEnabled && isOpenGameCorrection(text)) {
      const sceneNow = loadStudio3DProject();
      const refined = applySceneRefinement(sceneNow, text);
      // v311 exceção: corrigir a luta ABERTA recria a luta com rondas (mesmo projeto/género)
      const openGenre = String(sceneNow.game?.logic?.blueprint?.genre || '');
      if (!refined.ok && openGenre === 'fighting' && /\b(luta|ringue|rondas?)\b/i.test(text)) { /* cai para a rota da luta abaixo */ }
      else {
      if (refined.ok) { snapshotBeforeEdit(sceneNow, 'Antes da correção pelo chat'); saveStudio3DProject(refined.project); setActiveTab('chat'); }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: refined.ok
          ? `🛠 **Correção aplicada no jogo aberto (${sceneNow.name})** — ${refined.changes.join(' · ')}. Não troquei de projeto nem de género. ${ROLLBACK_CHAT_NOTE}`
          : `⚠️ Não apliquei essa correção ao jogo aberto (**${sceneNow.name}**) para não trocar de projeto/género sem pedires: ${refined.reason || 'não percebi uma mudança concreta para esta cena.'} Diz a mudança concreta (ex.: «põe pôr do sol», «tira as árvores») ou pede explicitamente «cria outro jogo de …» se queres mesmo outro jogo.`,
        createdAt: Date.now(), providerLabel: 'Híbrido · correção no projeto aberto v321',
        suggestions: ['pré-visualizar jogo', 'voltar atrás', 'cria outro jogo'],
      }]);
      return;
      }
    }

    // v268 PESQUISAR -> VALIDAR -> CONFIRMAR -> GERAR: plano do género
    // com fontes e sistemas liga/desliga antes de criar; confirmação vira
    // base aprendida. "cria já/sem perguntas" salta direto.
    if (pureGenreAsk(text) && isGameCreationPrompt(text)) savePendingGamePlan(null); // v311 puro não herda plano híbrido pendente
    const pendingPlan = loadPendingGamePlan();
    // v271: comandos locais do plano (concorrentes: conceito visivel e
    // reabrivel) — nunca caem no modelo real nem falham sem chave.
    if (gameCmdsEnabled && isGamePlanCommand(text)) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: pendingPlan ? gamePlanMessage(pendingPlan) : '🎮 Ainda não há plano pendente. Diz o jogo que queres (ex.: “faz um Subway no túnel fechado”, “jogo de pesca no lago”, “shooter FPS em arena”) e eu mostro a ficha com loop, objetivo, sistemas liga/desliga e 3 templates antes de gerar.',
        createdAt: Date.now(), providerLabel: 'Plano do jogo · local',
        suggestions: pendingPlan ? ['1️⃣ Template 1 fiel', '2️⃣ Template 2 neon', '3️⃣ Template 3 leve', '✅ Confirmo, cria o jogo'] : ['faz um Subway no túnel fechado', 'faz um jogo de pesca no lago', 'faz um shooter FPS em arena fechada'],
      }]);
      return;
    }
    const templateChoice = pendingPlan ? parseTemplateChoice(text) : null;
    if (gameCmdsEnabled && pendingPlan && (isPlanConfirmation(text) || templateChoice)) {
      learnConfirmedBase(pendingPlan, true); savePendingGamePlan(null);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Base de género confirmada: ${pendingPlan.label}`, context: 'chat-jogo-pesquisa-valida-confirma-bases-v268: pessoa confirmou plano/fontes/sistemas; reutilizar esta base neste género.' });
      const chosen = templatesFor(pendingPlan).find((t) => t.n === (templateChoice || pendingPlan.template || 1));
      text = `${pendingPlan.prompt}. ${chosen ? chosen.promptSuffix : ''} cria já`;
    } else if (gameCmdsEnabled && !wantsDirectCreation(text) && !attachments.length) {
      const planPrompt = pendingPlan && /^corrige/i.test(text.trim()) ? `${pendingPlan.prompt}. Correção: ${text}` : text;
      const looksGame = Boolean(parseMultiPartGameRequest(planPrompt) || parseGameFromZero(planPrompt, false) || parseCreatorCommand(planPrompt)?.kind === 'game' || looksLikeGameUpdate(planPrompt));
      if (looksGame && !/ajuda|help/i.test(planPrompt)) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
        setIsThinking(true);
        try {
          setThinkingStatus('🔎 Passo 1/3 · A pesquisar o género e referências…');
          let planSources: Array<{title:string;url:string;origin:string;snippet?:string}> = [];
          let planResearchNote = '';
          try { const r = await researchForGame(planPrompt, settings); planSources = r.sources.slice(0,5); planResearchNote = r.note; } catch { planSources = []; } // v302
          setThinkingStatus('🧪 Passo 2/3 · A validar fontes contra a base do género…');
          const plan = validateGamePlan(planPrompt, planSources); savePendingGamePlan(plan);
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
            id: `msg_${Date.now()}_a`, role: 'assistant' as const, content: gamePlanMessage(plan) + (planResearchNote ? `\n${planResearchNote}` : ''), // v302
            createdAt: Date.now(), providerLabel: 'Plano do jogo · pesquisa + validação',
            suggestions: ['1️⃣ Template 1 fiel', '2️⃣ Template 2 neon', '3️⃣ Template 3 leve', '✅ Confirmo, cria o jogo', 'corrige: sem tiros', 'cria já sem perguntas'],
          }]);
        } finally { setIsThinking(false); setThinkingStatus(''); }
        return;
      }
    }

    // skill-criador-jogos-zero-fontes-datasets-imagem-v217: chat normal
    // cria jogo completo do zero (texto ou imagem) com blueprint/fontes/
    // datasets, sandbox valida e auto-evolucao regista.
    // v267 MULTI-PARTE: túnel fechado + pesca (+imagem) não cai em shooter
    // genérico nem obriga a repetir a correção/confirmação: cada parte é
    // construída com o seu blueprint, guardada na Biblioteca, e a imagem
    // chega a seguir. UMA mensagem de confirmação com checklist.
    const multiPart = gameCmdsEnabled ? parseMultiPartGameRequest(text) : null;
    if (multiPart) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        const backup = backupProjectIfUnsaved(loadStudio3DProject());
        snapshotBeforeEdit(loadStudio3DProject(), 'Antes do pedido multi-parte'); // v294
        let list = loadSavedGames(); const done: string[] = []; let current = loadStudio3DProject();
        for (let i = 0; i < multiPart.parts.length; i++) {
          const part = multiPart.parts[i];
          setThinkingStatus(`🧩 Parte ${i + 1}/${multiPart.parts.length} · ${part.label} (plano/controlos/sistemas próprios)…`);
          const bp = buildGameBlueprint(part.prompt, part.genre, part.environment, []);
          const autoPart = autocorrectSceneAtCreation(applyBlueprintToProject(current, bp)); current = autoPart.project; // v293
          const saved = saveGameToLibrary(list, current, { name: bp.title, folder: 'Os meus jogos', reference: `Multi-parte v267: ${text.slice(0, 90)}` });
          list = saved.list; recordBlueprintAttempt(part.prompt, bp.genre, bp.missingSystems, true);
          done.push(`✓ **${bp.title}** — ${bp.layout} Cena final: **${current.objects.length} objetos** com nomes únicos.${autoPart.corrected.length ? ` 🔀 Híbrido conferiu a cena com o plano e corrigiu: ${autoPart.corrected.join(' · ')}.` : ''} Guardado na Biblioteca.`); // v290 contagem final; v293 correção híbrida dita
        }
        persistSavedGames(list); saveStudio3DProject(current); // v338 resposta na conversa
        recordTabMemory('chat', projectId, text.slice(0, 240));
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const,
          content: [`🧩 **Pedido multi-parte feito de uma vez** — sem repetir correção nem confirmação:`, ...done,
            `No Estúdio ficou a última parte (**${current.name}**); as outras estão em **Projetos de jogos** para abrir/testar.`,
            ...(backup ? [backup] : []), ROLLBACK_CHAT_NOTE, // v294
            multiPart.wantsImage ? '🖼️ A gerar a imagem pedida a seguir…' : ''].filter(Boolean).join('\n'),
          createdAt: Date.now(), providerLabel: 'Multi-parte · plano por género',
          suggestions: ['pré-visualizar jogo', '/projetos', 'dá feedback deste jogo'],
        }]);
        addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Multi-parte v267: “${text.slice(0, 110)}”`, context: 'sistemas-genero-painel-sincronizado-v267: pedido com 2+ generos (tunel fechado+pesca) faz cada parte com blueprint proprio, guarda na Biblioteca, imagem a seguir, uma confirmacao; nunca shooter generico.' });
        if (multiPart.wantsImage) {
          const combined = parseCombinedGameImage(text) || { prompt: `Capa dos jogos: ${multiPart.parts.map((x) => x.label).join(' e ')}`, folderName: 'Capas de jogos' };
          await runCombinedGameImage(combined, projectId, convId);
        }
      } catch (e) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const,
          content: `⚠️ Multi-parte falhou agora: ${e instanceof Error ? e.message : 'erro desconhecido'}. Nada foi confirmado como feito.`,
          createdAt: Date.now(), providerLabel: 'Multi-parte · plano por género',
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }
    const zeroCmd = parseGameFromZero(text, attachments.some((a) => a.kind === 'image' && a.dataUrl));
    if (gameCmdsEnabled && zeroCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        const refGame = parseReferenceGame(text);
        let refNote = ''; let blueprintSources: Array<{title:string;url:string;origin:string;snippet?:string}> = []; // v252 fontes para blueprint
        if (true) {
          setThinkingStatus(`🔎 Passo 1/5 · A pesquisar referências/fontes do jogo (FreeToGame/Openverse/RAWG/GitHub/Wikipedia, sem copiar assets)…`); // v252
          try {
            const found = await researchForGame(refGame || text, settings); blueprintSources = found.sources; // v302 SerpApi+fontes, consultas objetivas, reutiliza aprendida
            const src = validateGamePlan(text, blueprintSources).sources.slice(0, 3).map((x) => `${x.title} (${x.origin})`).join(' · '); // v285 so fontes do genero no cabecalho
            const openQs = openQuestions(validateGamePlan(text, blueprintSources)); // v290 só perguntas do que falta
            refNote = `\n${found.note}\n🔎 Referência pesquisada: ${src || 'sem fontes relevantes deste género — uso a base do género e assinalo a incerteza (irrelevantes fora).'}${openQs.length ? `\n❓ Só falta saber: ${openQs.join(' ')} Podes responder agora ou ajustar depois.` : '\n✓ Sem perguntas redundantes — já disseste o essencial.'}`;
          } catch { const openQs = openQuestions(validateGamePlan(text, [])); refNote = `\n🔎 Não consegui pesquisar fontes agora; construí pela base do género sem copiar assets.${openQs.length ? ` ❓ Só falta saber: ${openQs.join(' ')}` : ' ✓ Sem perguntas redundantes.'}`; }
          recordTabMemory('chat', projectId, `Blueprint/fontes pesquisados: ${refGame || text.slice(0, 120)}`); // v252
        }
        setThinkingStatus(/subway|endless|metro|comboio/i.test(text) ? '🚇 Passo 2/5 · Endless: género + cidade/metro + loop + 3 faixas…' : '🎮 Passo 2/5 · Skill de jogos: plano género/ambiente/personagem/regras…'); // v250 passos visiveis
        const hint = attachments.map((a) => a.name || '').join(' ');
        setThinkingStatus(/subway|endless|metro|comboio/i.test(text) ? '🧪 Passo 3/5 · Sandbox: comboios, moedas, controlos endless e física…' : '🧪 Passo 3/5 · Código + sandbox (em pé/limites/física)…'); // v250
        const sceneBeforeZero = loadStudio3DProject(); // v294
        const made = /ajuda|help/.test(text.toLowerCase()) && text.trim().startsWith('/jogo-zero')
          ? { ok: true, project: sceneBeforeZero, message: GAME_CREATOR_HELP }
          : createGameFromZero(sceneBeforeZero, zeroCmd.instruction, zeroCmd.fromImage, hint);
        if (made.ok) snapshotBeforeEdit(sceneBeforeZero, 'Antes de criar este jogo');
        let blueprintNote = '';
        if (made.ok) { // v252 blueprint ECS a partir de prompt+fontes; sistemas em falta criados
          const bp = buildGameBlueprint(text, String(made.project.game?.controlProfile || 'adventure'), String(normalizeWorld3D(made.project.world).environment), blueprintSources);
          const sim = simulateBlueprintEcs(bp);
          if (sim.ok) { const auto = autocorrectSceneAtCreation(applyBlueprintToProject(made.project, bp)); made.project = auto.project; blueprintNote = `\n${blueprintMessage(bp, made.project)}${auto.corrected.length ? `\n🔀 Híbrido visual+código conferiu a cena com o plano antes desta mensagem e corrigiu: ${auto.corrected.join(' · ')}.` : ''}\n${ROLLBACK_CHAT_NOTE}`; } // v290 contagem final; v293 híbrido antes da mensagem; v294 rollback
          recordBlueprintAttempt(text, bp.genre, bp.missingSystems, sim.ok);
          saveStudio3DProject(made.project); // v338 fica na conversa: resposta visível, abrir no Estúdio pelo cartão/sugestão
          try { blueprintNote += await aiGameCheckNote(settings, { prompt: text, genre: bp.genre, label: bp.title, project: made.project, relevantSources: validateGamePlan(text, blueprintSources).sources.length, onStatus: setThinkingStatus }); } catch { blueprintNote += '\n⚠️ A validação IA não respondeu agora; o jogo ficou criado e guardado no Estúdio.'; } // v296 Super + confiança verificada · v338 erro não apaga a resposta
        }
        setThinkingStatus('🧬 Passo 5/5 · Fontes/datasets + memória da aba + auto-evolução…'); recordTabMemory('chat', projectId, text.slice(0, 240));
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, content: made.message + blueprintNote + refNote + `\n${taskEfficiencySummary()}`, // v252
          createdAt: Date.now(), providerLabel: 'Skill criador de jogos · sandbox',
          suggestions: ['pré-visualizar jogo', 'cria música de batalha para o jogo', 'câmara atrás do jogador', 'procura personagem robô animado nos assets'],
        }]);
        const combinedZero = made.ok ? parseCombinedGameImage(text) : null; // v264 combinado também nesta rota
        if (combinedZero) await runCombinedGameImage(combinedZero, projectId, convId);
        addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Jogo do zero pelo chat: “${text.slice(0, 120)}”`, context: 'skill-criador-jogos-zero-fontes-datasets-imagem-v217: blueprint completo, fontes licenciadas/datasets, imagem->jogo, sandbox, auto-evolucao local.' });
      } catch (e) { // v338 resposta sempre na conversa, mesmo com erro
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, { id: `msg_${Date.now()}_a`, role: 'assistant' as const, content: `⚠️ Não consegui criar o jogo agora: ${e instanceof Error ? e.message : 'erro desconhecido'}. Nada foi confirmado como feito — tenta outra vez ou diz «cria já, sem perguntas, um jogo de futebol puro».`, createdAt: Date.now(), providerLabel: 'Skill criador de jogos · sandbox', suggestions: ['cria já, sem perguntas, um jogo de futebol puro', 'pré-visualizar jogo'] }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }

    // chat-cria-personagem-jogo-musica-efeitos-sandbox-v216: linguagem
    // natural -> codigo -> sandbox valida -> aplica (personagem/jogo/
    // musica/efeitos). Falhou na sandbox = nada muda.
    const creatorCmd = parseCreatorCommand(text);
    if (gameCmdsEnabled && creatorCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        setThinkingStatus(creatorCmd.genre==='endless' ? '🚇 Passo 1/3 · Endless reconhecido: loop, 3 faixas, comboios e moedas…' : '✨ Passo 1/3 · A transformar o pedido em código…'); // v250
        let content = CREATOR_HELP;
        if (creatorCmd.kind === 'music') {
          setThinkingStatus('🎵 Passo 2/3 · Sandbox: a procurar música CC0/CC BY e ligar à cena…');
          const scene = loadStudio3DProject();
          const sounds = await searchExternalSounds(`${creatorCmd.theme || 'aventura'} music`, 'music');
          const best = sounds[0];
          let profile = loadAudioProfile(scene);
          profile = saveAudioProfile({ ...profile, assignments: { ...profile.assignments, music: best } });
          profile = learnAudioPreference(profile, `Música criada pelo chat: ${best.title} (${best.license})`);
          startSceneAudio(profile); setActiveTab('chat');
          content = `🎵 **Música ligada ao jogo pelo chat** — ${best.title} (${best.source} · ${best.license}). Atribuição: ${best.attribution}\n✓ Sandbox: licença CC0/CC BY verificada, ligada ao bus música deste projeto. Diz “volume da música 40” ou “cria música de batalha”.`;
        } else if (creatorCmd.kind !== 'help') {
          let sources: Array<{title:string;url:string;origin:string;snippet?:string}> = []; let creatorResearchNote = ''; // v302
          if (creatorCmd.kind === 'game') { // v252 pesquisar antes de construir
            setThinkingStatus('🔎 Passo 1/4 · A pesquisar referências/fontes do jogo…');
            try { const r = await researchForGame(text, settings); sources = r.sources; creatorResearchNote = r.note; } catch { sources = []; } // v302
          }
          setThinkingStatus('🧪 Passo 2/4 · Sandbox a compilar/validar (em pé, limites, física)…');
          const sceneBeforeCreator = loadStudio3DProject(); // v294
          const applied = applyCreatorCommand(sceneBeforeCreator, creatorCmd);
          if (applied.ok) snapshotBeforeEdit(sceneBeforeCreator, creatorCmd.kind === 'game' ? 'Antes de criar/substituir este jogo' : 'Antes da edição pelo chat');
          content = applied.message + (creatorResearchNote ? `\n${creatorResearchNote}` : ''); // v302
          if (applied.ok && creatorCmd.kind === 'game') {
            const bp = buildGameBlueprint(text, creatorCmd.genre || String(applied.project.game?.controlProfile || 'adventure'), String(creatorCmd.environment || normalizeWorld3D(applied.project.world).environment), sources);
            const sim = simulateBlueprintEcs(bp);
            if (sim.ok) { const auto = autocorrectSceneAtCreation(applyBlueprintToProject(applied.project, bp)); applied.project = auto.project; content += `\n${blueprintMessage(bp, applied.project)}${auto.corrected.length ? `\n🔀 Híbrido visual+código conferiu a cena com o plano antes desta mensagem e corrigiu: ${auto.corrected.join(' · ')}.` : ''}\n${ROLLBACK_CHAT_NOTE}`; } // v290 contagem final; v293 híbrido antes da mensagem; v294 rollback
            recordBlueprintAttempt(text, bp.genre, bp.missingSystems, sim.ok);
            if (sim.ok) { saveStudio3DProject(applied.project); setActiveTab('chat'); content += await aiGameCheckNote(settings, { prompt: text, genre: bp.genre, label: bp.title, project: applied.project, relevantSources: validateGamePlan(text, sources).sources.length, onStatus: setThinkingStatus }); } // v296
          }
          if (applied.ok) { saveStudio3DProject(applied.project); setActiveTab('chat'); }
        }
        setThinkingStatus(creatorCmd.genre==='endless' ? '🚇 Passo 3/3 · Pronto: Pré-visualizar e correr ◀ ▶ / saltar / agachar…' : '✨ Passo 3/3 · Pronto no Estúdio 3D…'); // v250
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
          createdAt: Date.now(), providerLabel: 'Chat criador · sandbox',
          suggestions: ['cria uma personagem robô azul com chapéu', 'cria um jogo de futebol na praia', 'cria música de batalha para o jogo', 'pré-visualizar jogo'],
        }]);
        addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Chat criou por código/sandbox: “${text.slice(0, 120)}”`, context: 'chat-cria-personagem-jogo-musica-efeitos-sandbox-v216: linguagem natural->DSL->sandbox(em pe/limites/fisica)->aplica; personagem articulada com vida; musica CC0/CC BY; efeitos.' });
        const combined = creatorCmd.kind === 'game' ? parseCombinedGameImage(text) : null; // v264 resposta já saiu; imagem a seguir
        if (combined) await runCombinedGameImage(combined, projectId, convId);
      } catch (e) {
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const,
          content: `⚠️ Não consegui criar agora: ${e instanceof Error ? e.message : 'erro desconhecido'}. Nada foi alterado sem validação.`,
          createdAt: Date.now(), providerLabel: 'Chat criador · sandbox',
        }]);
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }

    // 1a000ab. modelacao-codigo-sculta-v209: modelar 3D por código no chat.
    const modelingCmd = parseModelingChatCommand(text);
    if (gameCmdsEnabled && modelingCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      let content = MODELING_HELP;
      if (modelingCmd.kind !== 'help') {
        const code = modelingCmd.kind === 'preset' && modelingCmd.preset
          ? MODELING_PRESETS[modelingCmd.preset].code : (modelingCmd.code || '');
        const applied = applyModelingToProject(loadStudio3DProject(), code);
        if (applied.result.objects.length) { saveStudio3DProject(applied.project); setActiveTab('chat'); }
        content = applied.message;
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Modelação por código',
        suggestions: ['modela um foguete por código', 'modela um castelo por código', '/modela ajuda', 'pré-visualizar jogo'],
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Modelação por código pelo chat: “${text.slice(0, 120)}”`, context: 'modelacao-codigo-sculta-v209: DSL cubo/esfera/cilindro/cone com size/pos/cor/repeat, presets foguete/casa/árvore/carro/castelo; efeitos explosão/queda/partículas; música livre comercial CC0/CC BY.' });
      return;
    }

    // 1a000a. glb-datasets-gamestudio-ai-v198: chat = Game Studio AI
    // (GLB, datasets, preview de animação + feedback, gamepad, 3 IAs).
    const gameStudioCmd = parseGameStudioAiCommand(text);
    if (gameCmdsEnabled && gameStudioCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      setIsThinking(true);
      try {
        // v296 passos honestos: só o que corre mesmo (local; IA só na revisão abaixo).
        const steps = ['Estúdio local aplica/verifica o pedido'];
        setThinkingStatus('🎮 Estúdio local a aplicar/verificar…');
        const applied = applyGameStudioAiCommand(loadStudio3DProject(), gameStudioCmd);
        saveStudio3DProject(applied.project);
        // v200: revisão IA real (rotas configuradas/Dual) sobre a prova física.
        let aiReview = '';
        if (gameStudioCmd.kind === 'validate' || gameStudioCmd.kind === 'evolve') {
          setThinkingStatus('🧠 Passo 2/4 · IA configurada revê física, câmara e realismo…');
          try {
            const review = await sendChatMessage({
              prompt: `Revê este relatório do meu jogo 3D em português de Portugal, curto e prático. Três papéis: 1) criador Gemini/Gemma sugere 2 melhorias; 2) crítico OpenRouter/Nemotron aponta riscos de realismo/câmara/colisão; 3) verificador Groq/NVIDIA diz se os checks provam chão/paredes/salto. Não inventes testes que não estão no relatório. Relatório:\n${applied.message}`,
              history: priorHistory.slice(-6), attachments: [], rules, lessons, skills, settings,
              memoryProfile: latestProfile, activeProject: currentProject, allProjects: projects,
              onStatus: (status) => setThinkingStatus(`🧠 ${status}`),
            });
            aiReview = `\n\n🧠 **Revisão IA real (${review.providerLabel})**\n${review.content.slice(0, 2200)}`;
          } catch (e) {
            aiReview = `\n\n⚠️ Revisão IA indisponível agora (${e instanceof Error ? e.message.slice(0, 140) : 'sem rota'}). A simulação física local acima continua válida; não fingi resposta das 3 IAs.`;
          }
        }
        if (applied.preview) setActiveTab('videos');
        else if (applied.openStudio) setActiveTab('chat');
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
          id: `msg_${Date.now()}_a`, role: 'assistant' as const,
          content: `${applied.message}${aiReview}\n\n${steps.map((x) => `✓ ${x}`).join('\n')}${aiReview ? '\n✓ Revisão IA real acima (modelo indicado)' : ''}\n\n💡 Ideias a seguir para este jogo — toca numa sugestão ou diz \`/ideias\`:`,
          createdAt: Date.now(), providerLabel: 'Game Studio AI', suggestions: gameIdeaChips(applied.project), // ideias-jogo-sprites-assets-chat-v199
        }]);
        addLessonSilently({ category: 'style', sentiment: 'positive', summary: applied.lesson || `Game Studio AI pelo chat: “${text.slice(0, 120)}”`, context: 'fisicas-terreno-camara-sprites-3ias-v200: física sem atravessar chão/paredes, câmara perto, sprite desenhado real, validação 3 IAs vira lição/dataset.' });
      } finally { setIsThinking(false); setThinkingStatus(''); }
      return;
    }

    // 1a000. jogo-3d-chat-preview-v188: o chat principal programa o jogo 3D
    // (sem aba 2D) — criar/programar/animar/corrigir/pré-visualizar.
    const game3dCmd = parseGame3DChatCommand(text);
    if (gameCmdsEnabled && game3dCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      let content = GAME3D_HELP;
      if (game3dCmd.kind === 'open') {
        setActiveTab('chat');
        content = '🎮 Abri o **Estúdio Jogo 3D** — é aqui que o jogo vive (a aba 2D saiu). Diz “cria um jogo 3D com @personagem”, “programa o jogo: salto alto e 5 vidas” ou “pré-visualizar jogo”.';
      } else if (game3dCmd.kind !== 'help') {
        // biblioteca-jogos-guardados-v189: loading com passos numerados —
        // o Joao vê cada passo da tarefa a acontecer, depois fica no 3D.
        setIsThinking(true);
        try {
          const stepKind = game3dCmd.kind === 'save-game' || game3dCmd.kind === 'remix-game' || game3dCmd.kind === 'delete-game' || game3dCmd.kind === 'reuse-game' ? 'save' : game3dCmd.kind === 'open-game' ? 'open'
            : game3dCmd.kind === 'save-reference' ? 'save' : game3dCmd.kind;
          const steps = gameTaskSteps(stepKind);
          for (let i = 0; i < steps.length; i++) {
            setThinkingStatus(`🎮 Passo ${i + 1}/${steps.length} · ${steps[i]}…`);
            await new Promise((resolve) => setTimeout(resolve, 260));
          }
          if (game3dCmd.kind === 'remix-game' || game3dCmd.kind === 'delete-game' || game3dCmd.kind === 'reuse-game') {
            const src = findSavedGame(loadSavedGames(), game3dCmd.name || '');
            if (!src) content = `Não encontrei esse jogo nos Projetos de jogos.\n${savedGamesSummary(loadSavedGames())}`;
            else if (game3dCmd.kind === 'remix-game') {
              const r = remixSavedGame(loadSavedGames(), src.id);
              if (r) { saveStudio3DProject(r.game.project); setActiveTab('chat');
                content = `🔁 **Remix criado: ${r.game.name} (v${r.game.version})** — reutiliza mapa, regras, armas/tiro, cheats e música de **${src.name}**; o original ficou intacto. Edita esta versão no Estúdio ou pede alterações aqui.\n${stepsChecklist(steps)}`; }
            } else if (game3dCmd.kind === 'delete-game') {
              deleteSavedGame(loadSavedGames(), src.id);
              content = `🗑 **${src.name} apagado** dos Projetos de jogos, do menu e do chat (mesma lista sincronizada). A cena aberta no Estúdio não foi mexida.`;
            } else {
              const next = reuseFromGame(loadStudio3DProject(), src, game3dCmd.instruction);
              saveStudio3DProject(next); setActiveTab('chat');
              content = `♻️ Reutilizei de **${src.name}** o que pediste («${game3dCmd.instruction}») no jogo atual — sem apagar o original. Pré-visualiza para ver.\n${stepsChecklist(steps)}`;
            }
          } else if (game3dCmd.kind === 'list-games') {
            content = savedGamesSummary(loadSavedGames());
          } else if (game3dCmd.kind === 'save-game') {
            const scene = loadStudio3DProject();
            const { list, game, created } = saveGameToLibrary(loadSavedGames(), scene, { name: game3dCmd.name, folder: game3dCmd.folder });
            persistSavedGames(list);
            setActiveTab('chat');
            content = `📚 Jogo **${game.name}** ${created ? 'guardado' : 'atualizado'} na pasta **${game.folder}** (${game.objects} objetos, regras e câmara incluídas).\n${stepsChecklist(steps)}\nDiz \`/jogos\` para ver a biblioteca ou “abre o jogo ${game.name}” quando quiseres continuar.`;
          } else if (game3dCmd.kind === 'open-game') {
            const game = findSavedGame(loadSavedGames(), game3dCmd.name || '');
            if (!game) {
              content = `Não encontrei esse jogo guardado.\n${savedGamesSummary(loadSavedGames())}`;
            } else {
              saveStudio3DProject(game.project);
              setActiveTab('chat');
              content = `📚 Abri **${game.name}** (pasta ${game.folder}) no Estúdio 3D${game.reference ? ` — referência guardada: ${game.reference}` : ''}.\n${stepsChecklist(steps)}\nDiz “pré-visualizar jogo” para jogar ou pede alterações em linguagem natural.`;
            }
          } else if (game3dCmd.kind === 'save-reference') {
            const label = game3dCmd.instruction.replace(/^.*?refer[êe]ncia\s*[:\-]?\s*/i, '').trim() || game3dCmd.instruction;
            const url = game3dCmd.instruction.match(/https?:\/\/\S+/)?.[0];
            let list = loadSavedGames();
            if (!list.length) {
              const saved = saveGameToLibrary(list, loadStudio3DProject(), { reference: label });
              list = saved.list;
            } else {
              list = addGameReference(list, list[0].id, label, url);
            }
            persistSavedGames(list);
            content = `⭐ Referência guardada no jogo **${list[0].name}**: “${label}”. Fica na biblioteca para reutilizarmos (câmara, regras, estilo) nos próximos jogos.\n${stepsChecklist(steps)}`;
          } else {
            const found = game3dCmd.mention ? findGalleryItem(gallery, game3dCmd.mention)?.item : null;
            const applied = applyGame3DChatCommand(loadStudio3DProject(), game3dCmd, found);
            saveStudio3DProject(applied.project);
            content = `${applied.message}\n\n${stepsChecklist(steps)}`;
            if (applied.preview) setActiveTab('videos');
            else setActiveTab('chat');
          }
        } finally {
          setIsThinking(false);
          setThinkingStatus('');
        }
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const,
        content: game3dCmd.kind === 'help' ? content : `${content}\n\n💡 Ideias a seguir para este jogo — toca numa sugestão ou diz \`/ideias\`:`,
        createdAt: Date.now(), providerLabel: 'Jogo 3D · chat',
        suggestions: game3dCmd.kind === 'help' ? undefined : gameIdeaChips(loadStudio3DProject()), // ideias-jogo-sprites-assets-chat-v199
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Jogo 3D pelo chat: “${text.slice(0, 120)}”`, context: 'jogo-3d-chat-preview-v188: sem aba 2D; chat programa/anima/corrige o jogo 3D e abre pré-visualização separada.' });
      return;
    }



    // 1a00b. assets-texturas-licenciados-v192: /assets, /texturas, procura
    // licenciada/importar/galeria e aplicar textura real ao jogo pelo chat.
    const assetCmd = parseAssetChatCommand(text);
    if (gameCmdsEnabled && assetCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      let content = ASSETS_HELP;
      try {
        if (assetCmd.kind === 'open' || assetCmd.kind === 'import') {
          setActiveTab('chat');
          content = assetCmd.kind === 'import'
            ? '⬆ Abri o **Jogo 3D → 🧱 Assets/Texturas**: toca **Importar** para trazer uma textura/asset do telemóvel — entra na galeria e aplica logo ao objeto selecionado.'
            : '🧱 Abri o **Jogo 3D → 🧱 Assets/Texturas**: pesquisa licenciada, importar do telemóvel ou usar a galeria. Diz “/assets madeira” para procurar já.';
        } else if (assetCmd.kind === 'apply-gallery' && assetCmd.mention) {
          const found = findGalleryItem(gallery, assetCmd.mention)?.item;
          if (!found) content = `Não encontrei @${assetCmd.mention} na galeria. Escreve \`/myphotos\` ou “/assets ${assetCmd.mention}” para procurar licenciado.`;
          else {
            const applied = applyTextureToObject(loadStudio3DProject(), textureSourceFromGallery(found), assetCmd.targetHint);
            saveStudio3DProject(applied.project);
            setActiveTab('chat');
            content = applied.message;
          }
        } else if (assetCmd.kind === 'search' && assetCmd.query) {
          setIsThinking(true);
          const steps = ['A procurar em fontes DE JOGO na app (Poly Haven/ambientCG/Gobkit/Sketchfab CC)', 'A ordenar por licença e utilidade', 'A importar GLB/textura com atribuição', 'A aplicar ao jogo 3D'];
          for (let i = 0; i < steps.length; i++) {
            setThinkingStatus(`🧱 Passo ${i + 1}/${steps.length} · ${steps[i]}…`);
            await new Promise((resolve) => setTimeout(resolve, 220));
          }
          const folderName = assetCmd.folder || (assetCmd.assetKind === 'texture' ? 'Texturas' : assetCmd.assetKind === 'background' ? 'Fundos' : assetCmd.assetKind === 'character' || assetCmd.assetKind === 'animation' ? 'Personagens' : 'Assets'); // v201
          let dest = findProjectByName(projects, folderName);
          if (!dest) {
            const baseConv = createDefaultConversation('Conversa geral', []);
            dest = { id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, name: folderName, createdAt: Date.now(), updatedAt: Date.now(), messages: [], conversations: [baseConv], activeConversationId: baseConv.id };
            const folderProject = dest;
            setProjects((prev) => (findProjectByName(prev, folderName) ? prev : [...prev, folderProject]));
          }
          // v201: fontes de jogo primeiro; importa o melhor direto sem sair da app.
          let gameHandled = false;
          try {
            const game = await searchGameSources(assetCmd.query, assetCmd.assetKind);
            const direct = game.results.find((r) => !r.needsToken) || game.results[0];
            if (direct) {
              const token = (() => { try { return localStorage.getItem('sm_sketchfab_token_v201') || ''; } catch { return ''; } })();
              const importedGame = await importGameSource(direct, { sketchfabToken: token });
              const list = game.results.slice(0, 6).map((r) => `• ${r.title} — ${r.source} · ${r.license}${r.animated ? ' · 🎬 animado' : ''}${r.needsToken ? ' · token Sketchfab' : ''}`).join('\n');
              if (importedGame.type === 'audio') {
                const event = assetCmd.assetKind === 'music' ? 'music' as const : 'interact' as const;
                const profile = loadAudioProfile(loadStudio3DProject());
                saveAudioProfile({ ...profile, assignments: { ...profile.assignments, [event]: {
                  title: direct.title, url: importedGame.audioUrl, source: direct.source, license: direct.license,
                  creator: direct.creator, sourceUrl: direct.sourceUrl, attribution: direct.attribution, durationSec: direct.durationSec,
                } } });
                content = `🔊 **Fontes unificadas** para “${assetCmd.query}”:\n${list}\n\nLiguei **${direct.title}** (${direct.source} · ${direct.license}) ao áudio deste projeto. Atribuição: ${direct.attribution}\nAjusta evento/buses em Jogo 3D → 🔊 Áudio.`;
              } else if (importedGame.type === 'model') {
                const scene = loadStudio3DProject();
                const asNpc = assetCmd.assetKind === 'character' || assetCmd.assetKind === 'animation'; // v228 GLB so NPC
                const added = addGlbToProject(scene, await attachGlbSource(importedGame.parsed), asNpc ? 'npc' : 'prop');
                const nextScene = added.project;
                const command = executeSceneCommand(scene, { type: 'replace-project', project: nextScene, label: `Importar GLB ${importedGame.parsed.name}` }, { source: 'ai', snapshotBefore: true });
                saveStudio3DProject(command.project);
                content = `🎮 **Fontes de jogo na app** para “${assetCmd.query}”:\n${list}\n\n🧍 Importei **${importedGame.parsed.name}** (${direct.source} · ${direct.license}) ${asNpc ? 'como NPC (o herói animado continua jogador)' : 'para a cena'} — ${importedGame.parsed.triangleCount.toLocaleString('pt-PT')} triângulos${importedGame.parsed.animations.length ? `, animações: ${importedGame.parsed.animations.join(', ')}` : ''}.\n${importedGame.preflightSummary}\n${command.message}\nAtribuição: ${direct.attribution}\nDiz “cria uma animação de correr realista com IA”, “desfaz o último comando” ou “pré-visualizar jogo”.`;
              } else {
                const item: GalleryItem = {
                  id: `img_game_${Date.now()}`, projectId: dest!.id, prompt: direct.title, name: direct.title,
                  mode: 'real', provider: `${direct.source} · ${direct.license}`, imageUrl: importedGame.imageUrl,
                  createdAt: Date.now(), width: 1024, height: 1024, sourceKind: 'imported',
                  tags: ['asset-3d', assetCmd.assetKind, folderName], description: direct.attribution,
                  sourceUrl: direct.sourceUrl, creator: direct.creator, license: direct.license, attribution: direct.attribution,
                };
                setGallery((prev) => capGalleryItems([item, ...prev]));
                const applied = applyTextureToObject(loadStudio3DProject(),
                  { galleryId: item.id, imageUrl: importedGame.imageUrl, name: direct.title, attribution: direct.attribution, license: direct.license, sourceUrl: direct.sourceUrl },
                  assetCmd.assetKind === 'background' ? 'chão' : assetCmd.targetHint);
                saveStudio3DProject(applied.project);
                content = `🎮 **Fontes de jogo na app** para “${assetCmd.query}”:\n${list}\n\n${applied.message}\nGuardado na pasta “${folderName}” com licença/atribuição.`;
              }
              gameHandled = true;
            }
          } catch (gameError) {
            // Sem fingir: cai para imagens licenciadas e diz porquê no fim se também falhar.
            content = `Fontes de jogo: ${gameError instanceof Error ? gameError.message : 'indisponíveis'} — tento imagens licenciadas.`;
          }
          if (!gameHandled) {
          const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
          if (assetCmd.assetKind === 'background' && settings.pexelsKey.trim()) sources.push('Pexels');
          if (assetCmd.assetKind === 'background' && settings.pixabayKey.trim()) sources.push('Pixabay');
          if (assetCmd.assetKind === 'background' && settings.unsplashKey.trim()) sources.push('Unsplash');
          const outcome = await searchLicensedImages(assetSearchQuery(assetCmd.query, assetCmd.assetKind), {
            sources, limit: 24,
            keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey },
          });
          const ranked = rankAssetResults(outcome.results, assetCmd.query, assetCmd.assetKind)
            .filter((r) => !gallery.some((g) => g.sourceUrl && g.sourceUrl === r.sourceUrl))
            .slice(0, 4);
          const imported = ranked.map((r) => licensedAssetToGalleryItem(r, dest!.id, folderName, assetCmd.assetKind));
          if (imported.length) {
            setGallery((prev) => capGalleryItems([...imported, ...prev]));
            ranked.forEach((r) => { if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, settings.unsplashKey || ''); });
            if (assetCmd.assetKind === 'asset' || assetCmd.assetKind === 'character' || assetCmd.assetKind === 'animation') {
              const added = addGalleryCharacter3D(loadStudio3DProject(), imported[0], assetCmd.assetKind === 'character' || assetCmd.assetKind === 'animation' ? 'bounce' : 'idle', assetCmd.assetKind === 'character' || assetCmd.assetKind === 'animation' ? 'player' : 'prop');
              saveStudio3DProject(added.project);
              content = `${assetCmd.assetKind === 'character' ? '🧍' : '📦'} Importei ${imported.length} ${assetCmd.assetKind === 'character' ? 'personagem(ns)' : 'asset(s)'} licenciado(s) de “${assetCmd.query}” para a pasta “${folderName}”:\n${ranked.map((r) => `• ${r.title} — ${r.source} · ${r.license} · ${r.creator}`).join('\n')}\nO primeiro já entrou na cena como **${added.object.name}**; os outros estão na galeria/painel Assets.`;
            } else {
              const targetHint = assetCmd.assetKind === 'background' ? 'chão' : assetCmd.targetHint;
              const applied = applyTextureToObject(loadStudio3DProject(), { galleryId: imported[0].id, imageUrl: ranked[0].imageUrl, name: ranked[0].title, attribution: ranked[0].attribution, license: ranked[0].license, sourceUrl: ranked[0].sourceUrl }, targetHint);
              saveStudio3DProject(applied.project);
              content = `🧱 Importei ${imported.length} ${assetCmd.assetKind === 'background' ? 'fundo(s)' : 'textura(s)'} licenciado(s) de “${assetCmd.query}” para a pasta “${folderName}”:\n${ranked.map((r) => `• ${r.title} — ${r.source} · ${r.license} · ${r.creator}`).join('\n')}\n${applied.message}`;
            }
          } else {
            content = `Não encontrei assets de jogo nem imagens licenciadas novas para “${assetCmd.query}”${outcome.errors.length ? ` (${outcome.errors[0]})` : ''}. Tenta outro termo, importa do telemóvel no painel Assets, ou usa @foto da galeria como textura.`;
          }
          }
          setActiveTab('chat');
        }
      } catch (e) {
        content = `Assets/texturas: ${e instanceof Error ? e.message : 'algo falhou'}. Nada foi fingido — tenta outra vez ou importa no painel.`;
      } finally { setIsThinking(false); setThinkingStatus(''); }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Assets · Texturas 3D', suggestions: gameIdeaChips(loadStudio3DProject()), // ideias-jogo-sprites-assets-chat-v199
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Assets/texturas pelo chat: “${text.slice(0, 120)}”`, context: 'controles-generos-fontes-jogo-animacao-ia-v201: fontes de jogo Poly Haven/ambientCG/Gobkit/Sketchfab CC dentro da app; stock só fundo.' });
      return;
    }

    // 1a00. sprites-licenciados-pintar-js3d-v185: /sprites, pesquisa
    // licenciada, projetos/pastas, pintar/importar e código JS 3D pelo chat.
    const spriteCmd = parseSpriteChatCommand(text);
    if (gameCmdsEnabled && spriteCmd) {
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage]);
      const ensureAppFolder = (name: string): Project => {
        const existing = findProjectByName(projects, name);
        if (existing) return existing;
        const baseConv = createDefaultConversation('Conversa geral', []);
        const folder: Project = {
          id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name, createdAt: Date.now(), updatedAt: Date.now(), messages: [],
          conversations: [baseConv], activeConversationId: baseConv.id,
        };
        setProjects((prev) => (findProjectByName(prev, name) ? prev : [...prev, folder]));
        return folder;
      };
      let content = SPRITE_HELP;
      try {
        if (spriteCmd.kind === 'open' || spriteCmd.kind === 'paint' || spriteCmd.kind === 'import') {
          setActiveTab('chat');
          content = spriteCmd.kind === 'paint'
            ? '🎨 Abri o **pintor de sprites** no Estúdio 3D: escolhe cor, pinta na grelha 16×16, espelha/encher se quiseres e toca **Guardar sprite** — entra na galeria e na cena.'
            : spriteCmd.kind === 'import'
              ? '⬆ Abri **Sprites** no Estúdio 3D: toca **Escolher imagem / sprite** para importar de fora (PNG/JPG/WebP/GIF/SVG). Entra na galeria, na pasta escolhida e na cena.'
              : '🎨 Abri **Sprites** no Estúdio 3D: pesquisa licenciada, pintar, importar, projetos/pastas e código JS 3D. Diz “/sprites gato” para procurar já.';
        } else if (spriteCmd.kind === 'create-folder' && spriteCmd.folder) {
          ensureAppFolder(spriteCmd.folder);
          const { list, project } = upsertSpriteProject(loadSpriteProjects(), { name: spriteCmd.folder, folder: spriteCmd.folder });
          saveSpriteProjects(list);
          setActiveTab('chat');
          content = `📁 Pasta “${spriteCmd.folder}” criada na app e na biblioteca de sprites (projeto “${project.name}”). Pesquisa com “/sprites gato” ou pinta/importa no painel.`;
        } else if (spriteCmd.kind === 'create-project' && spriteCmd.projectName) {
          const folderName = spriteCmd.folder || 'Sprites';
          ensureAppFolder(folderName);
          const code = buildJs3DCode(loadStudio3DProject(), new Map(gallery.map((g) => [g.id, g.imageUrl])));
          const { list, project, created } = upsertSpriteProject(loadSpriteProjects(), { name: spriteCmd.projectName, folder: folderName, code });
          saveSpriteProjects(list);
          setActiveTab('chat');
          content = `📦 Projeto de sprites “${project.name}” ${created ? 'criado' : 'atualizado'} na pasta “${project.folder}”, já com código JavaScript 3D da cena guardado. No painel podes pesquisar/pintar/importar sprites e abrir o código.`;
        } else if (spriteCmd.kind === 'code') {
          const scene = loadStudio3DProject();
          const code = buildJs3DCode(scene, new Map(gallery.map((g) => [g.id, g.imageUrl])));
          const folderName = spriteCmd.folder || 'Sprites';
          const { list, project } = upsertSpriteProject(loadSpriteProjects(), { name: scene.name, folder: folderName, code });
          saveSpriteProjects(list);
          setActiveTab('chat');
          content = `💻 Código JavaScript 3D gerado da cena “${scene.name}” e guardado no projeto “${project.name}” (pasta “${project.folder}”). No painel podes editar, pré-visualizar e descarregar JS/HTML.\n\n\`\`\`js\n${code}\n\`\`\``;
        } else if (spriteCmd.kind === 'add-gallery' && spriteCmd.mention) {
          const found = findGalleryItem(gallery, spriteCmd.mention)?.item;
          if (!found) {
            content = `Não encontrei @${spriteCmd.mention} na galeria. Escreve \`/myphotos\` ou “/sprites ${spriteCmd.mention}” para procurar licenciado.`;
          } else {
            const folderName = spriteCmd.folder || 'Sprites';
            const added = addGalleryCharacter3D(loadStudio3DProject(), found);
            saveStudio3DProject(added.project);
            saveSpriteAssets(addSpriteAsset(loadSpriteAssets(), { name: galleryItemLabel(found), folder: folderName, source: 'gallery', galleryId: found.id }).list);
            setActiveTab('chat');
            content = `🎨 “${galleryItemLabel(found)}” entrou como sprite/personagem na cena 3D e na pasta “${folderName}”.`;
          }
        } else if (spriteCmd.kind === 'draw' && spriteCmd.query && !imageGenerationOn(settings)) {
          content = IMAGE_GENERATION_OFF_NOTE; // interruptor-imagem-v444
        } else if (spriteCmd.kind === 'draw' && spriteCmd.query) {
          // v200: sprite desenhado por geração de imagem real (não programado).
          setIsThinking(true);
          setThinkingStatus(`🎨 Passo 1/3 · A IA desenha o sprite “${spriteCmd.query}”…`);
          const folderName = spriteCmd.folder || 'Sprites';
          const dest = ensureAppFolder(folderName);
          const prompt = `sprite de videojogo de ${spriteCmd.query}, personagem/objeto inteiro bem visível, vista lateral três quartos, fundo branco liso limpo, contorno nítido, cores vivas, sem texto, sem moldura, arte de jogo profissional`;
          const result = await generateRealImageFree(prompt, settings,
            (status) => setThinkingStatus(`🎨 Passo 1/3 · ${status}`), undefined, confirmPaidMetaImage);
          setThinkingStatus('🎨 Passo 2/3 · Guardar sprite na galeria e na pasta…');
          const item: GalleryItem = {
            id: `img_sprite_${Date.now()}`, projectId: dest.id, prompt: `Sprite: ${spriteCmd.query}`,
            name: `Sprite ${spriteCmd.query}`.slice(0, 48), mode: 'real', provider: result.provider,
            imageUrl: result.imageUrl, createdAt: Date.now(), width: result.width, height: result.height,
            tags: ['sprite', folderName], description: `Sprite desenhado por IA a partir de: ${spriteCmd.query}`,
          };
          setGallery((prev) => capGalleryItems([item, ...prev]));
          saveSpriteAssets(addSpriteAsset(loadSpriteAssets(), { name: item.name || spriteCmd.query, folder: folderName, source: 'gallery', galleryId: item.id }).list);
          setThinkingStatus('🎨 Passo 3/3 · Meter o sprite no jogo como jogador…');
          const added = addGalleryCharacter3D(loadStudio3DProject(), item, 'walk', 'player');
          saveStudio3DProject(added.project);
          setActiveTab('chat');
          content = `🎨 Sprite desenhado pela IA: **${spriteCmd.query}** (${result.provider}).\nGuardado na galeria/pasta “${folderName}” e já entrou no jogo como jogador. Diz “pré-visualizar jogo” para ver, ou “a animação está artificial” para afinar. Se a geração real falhar, digo o erro — nunca substituo por desenho programado.`;
        } else if (spriteCmd.kind === 'search' && spriteCmd.query) {
          setIsThinking(true);
          setThinkingStatus(`A procurar sprites licenciados de “${spriteCmd.query}”…`);
          const folderName = spriteCmd.folder || 'Sprites';
          const dest = ensureAppFolder(folderName);
          const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
          if (settings.pexelsKey.trim()) sources.push('Pexels');
          if (settings.pixabayKey.trim()) sources.push('Pixabay');
          if (settings.unsplashKey.trim()) sources.push('Unsplash');
          const outcome = await searchLicensedImages(spriteSearchQuery(spriteCmd.query), {
            sources, limit: 18,
            keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey },
          });
          const ranked = rankSpriteResults(outcome.results, spriteCmd.query)
            .filter((r) => !gallery.some((g) => g.sourceUrl && g.sourceUrl === r.sourceUrl))
            .slice(0, 4);
          const imported = ranked.map((r) => licensedSpriteToGalleryItem(r, dest.id, folderName));
          if (imported.length) {
            setGallery((prev) => capGalleryItems([...imported, ...prev]));
            let assets = loadSpriteAssets();
            ranked.forEach((r, i) => {
              assets = addSpriteAsset(assets, { name: r.title, folder: folderName, source: 'licensed', galleryId: imported[i].id, imageUrl: r.imageUrl, attribution: r.attribution, license: r.license, sourceUrl: r.sourceUrl }).list;
              if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, settings.unsplashKey || '');
            });
            saveSpriteAssets(assets);
            const added = addGalleryCharacter3D(loadStudio3DProject(), imported[0]);
            saveStudio3DProject(added.project);
          }
          setActiveTab('chat');
          content = imported.length
            ? `🎨 Importei ${imported.length} sprite(s) licenciado(s) de “${spriteCmd.query}” para a pasta “${folderName}” (licença/atribuição guardadas):\n${ranked.map((r) => `• ${r.title} — ${r.source} · ${r.license} · ${r.creator}`).join('\n')}\nO primeiro já entrou na cena 3D; os outros estão na galeria/painel Sprites.`
            : `Não encontrei sprites licenciados novos para “${spriteCmd.query}”${outcome.errors.length ? ` (${outcome.errors[0]})` : ''}. Tenta outro termo, ou pinta/importa o teu no painel Sprites.`;
        }
      } catch (e) {
        content = `Sprites: ${e instanceof Error ? e.message : 'algo falhou'}. Nada foi fingido — tenta outra vez ou usa pintar/importar no painel.`;
      } finally {
        setIsThinking(false);
        setThinkingStatus('');
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Sprites · JS 3D', suggestions: gameIdeaChips(loadStudio3DProject()), // ideias-jogo-sprites-assets-chat-v199
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Sprites pelo chat: “${text.slice(0, 120)}”`, context: 'fisicas-terreno-camara-sprites-3ias-v200: sprite desenhado por imagem real pelo chat entra no jogo; sprites licenciados/pintados/importados e código JS 3D.' });
      return;
    }

    // motor-realista-webgl-godot-v202: modo realista/voxel/qualidade/Godot
    const realisticCmd = parseRealisticCommand(text);
    if (gameCmdsEnabled && realisticCmd) {
      const content = applyRealisticCommand(realisticCmd);
      setActiveTab('chat');
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Motor realista WebGL',
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `Motor gráfico pelo chat: “${text.slice(0, 120)}”`, context: 'motor-realista-webgl-godot-v202: WebGL terreno suave/luz/fog/tonemapping, qualidade leve/realista/ultra, voxel opcional, export Godot Mobile/Compatibility.' });
      return;
    }

    // 1a0. studio-3d-blender-v184: /3d, personagens/objetos e animações
    // criados pelo chat em linguagem natural, direto para o Estúdio 3D.
    const studio3dCmd = parseStudio3DChatCommand(text);
    if (gameCmdsEnabled && studio3dCmd) {
      let content = STUDIO3D_HELP;
      if (studio3dCmd.kind === 'open') {
        setActiveTab('chat');
        content = '🧊 Abri o **Estúdio 3D** estilo Blender: outliner, viewport orbitável, propriedades e timeline. Diz no chat “cria uma personagem 3D chamada Robo azul a dançar” ou adiciona objetos no painel.';
      } else if (studio3dCmd.kind !== 'help') {
        setIsThinking(true);
        try {
          const steps = gameTaskSteps('studio');
          for (let i = 0; i < steps.length; i++) {
            setThinkingStatus(`🧊 Passo ${i + 1}/${steps.length} · ${steps[i]}…`);
            await new Promise((resolve) => setTimeout(resolve, 240));
          }
          const found = studio3dCmd.mention ? findGalleryItem(gallery, studio3dCmd.mention)?.item : null;
          const applied = applyStudio3DChatCommand(loadStudio3DProject(), studio3dCmd, found);
          saveStudio3DProject(applied.project);
          setActiveTab('chat');
          content = `${applied.message}\n\n${stepsChecklist(steps)}`;
        } finally { setIsThinking(false); setThinkingStatus(''); }
      }
      mutateProjectConversation(projectId, convId, (msgs) => [...msgs, userMessage, {
        id: `msg_${Date.now()}_a`, role: 'assistant' as const, content,
        createdAt: Date.now(), providerLabel: 'Estúdio 3D',
      }]);
      addLessonSilently({ category: 'style', sentiment: 'positive', summary: `3D pelo chat: “${text.slice(0, 120)}”`, context: 'studio-3d-blender-v184: personagens/animações criadas pelo chat; SLM API opcional nas Definições.' });
      return;
    }

    // 1b. chat-galeria-tarefas-v175: camada de tarefa chat↔galeria
    // (-fotos, @foto, -buscar, editar/organizar por linguagem natural).
    const galleryTask = parseChatGalleryTask(text, {
      hasAttachment: attachments.some((a) => a.kind === 'image' && a.dataUrl),
    });
    if (localCmdsEnabled && galleryTask) {
      await executeChatGalleryTask(galleryTask, userMessage, attachments);
      return;
    }

    // 2. Deteta pedido direto no chat para montar/criar/abrir projeto
    const projCmd = detectChatProjectCommand(text, priorHistory, projects, currentProject);
    if (localCmdsEnabled && projCmd) {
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
    if (settings.autoLearnEnabled && !informational && !containsSecret(text)) {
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
            chatId: e.scope === 'chat' ? convId : undefined,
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

    const abortCtrl = new AbortController();
    chatAbortRef.current = abortCtrl;
    forcedLocalAbortRef.current = false;
    setIsThinking(true);
    setThinkingStatus(settings.reasoningMode === 'super' ? 'Passo 1 · Super raciocínio: a analisar o pedido (Memória + Gemini/Gemma)…' : settings.reasoningMode === 'basic' ? 'Passo 1 · A perceber o pedido (Memória)…' : 'Passo 1 · A perceber o pedido e o contexto (Memória)…'); // passos-vivos-chat-v193
    setStreamingMessage(null);

    const windowCtx = windowMemoryContext(getWindowMemory(projectId, convId)); // memoria-janela-v469
    const scopedRulesBase = updatedRules.filter(
      (r) =>
        r.active &&
        (r.scope === 'general' ||
          (r.scope === 'project' && r.projectId === projectId) ||
          (r.scope === 'chat' && r.chatId === convId))
    );
    const scopedRules = windowCtx
      ? [...scopedRulesBase, { id: 'memoria-janela-v469', text: windowCtx, scope: 'project' as const, projectId, active: true, source: 'auto' as const, createdAt: Date.now() }]
      : scopedRulesBase;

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
      const imageIntent = parseImageGenerationIntent(text); // v260 linguagem natural
      if (localCmdsEnabled && imageIntent) {
        const genFolderName = imageIntent.folderName;
        const genFolder = genFolderName ? findProjectByName(projects, genFolderName) : undefined;
        const imgPrompt = imageIntent.prompt;
        try {
          // v339: imagem dentro do chat normal. Gera candidata(s) reais,
          // mostra na conversa e a pessoa escolhe guardar na Galeria.
          const want = Math.min(MAX_CHAT_IMAGE_CANDIDATES, Math.max(1, imageIntent.count || 1));
          const rawCandidates: ChatImageCandidate[] = [];
          const failures: string[] = [];
          let lastWarning = '';
          const referenceMode = !imageGenerationOn(settings); // v342
          if (referenceMode) {
            const found = await searchImageReferenceCandidates(imgPrompt, settings, Math.max(want, 3), {
              onProgress: (status) => setThinkingStatus(status),
            });
            rawCandidates.push(...found.candidates);
            failures.push(...found.errors);
          } else for (let i = 0; i < want; i++) {
            try {
              const realResult = await generateRealImageFree(
                imgPrompt + referenceHintForPrompt(imgPrompt), settings, // v340 referência validada parecida (só lógica)
                (status) => setThinkingStatus(want > 1 ? `Candidata ${i + 1}/${want} · ${status}` : status),
                abortCtrl.signal, confirmPaidMetaImage
              );
              if (realResult.warning) lastWarning = realResult.warning;
              rawCandidates.push({ id: `img_${Date.now()}_${i}`, url: realResult.imageUrl, prompt: imgPrompt, provider: realResult.provider, width: realResult.width, height: realResult.height, licensedFallback: !!realResult.licensedFallback, saved: false });
            } catch (e) {
              if (e instanceof DOMException && e.name === 'AbortError') throw e;
              failures.push(e instanceof RealImageError ? e.details.join(' · ') : (e instanceof Error ? e.message : 'erro'));
            }
          }
          if (!rawCandidates.length) throw new RealImageError('sem candidatas', failures.length ? failures : [referenceMode ? 'nenhuma referência licenciada encontrada' : 'nenhum motor real respondeu']);
          let destProjectId = genFolder?.id || projectId;
          let destName = genFolder?.name || currentProject.name;
          if (genFolderName && !genFolder) {
            const baseConv = createDefaultConversation('Conversa geral', []);
            const folder: Project = { id: `proj_${Date.now()}`, name: genFolderName, createdAt: Date.now(), updatedAt: Date.now(), messages: [], conversations: [baseConv], activeConversationId: baseConv.id };
            setProjects((prev) => [...prev, folder]);
            destProjectId = folder.id; destName = folder.name;
          }
          const candidates = markBestCandidate(rawCandidates);
          const best = bestCandidate(candidates)!;
          // v340: cada imagem mostrada fica registada (pedido/etiquetas/origem);
          // a melhor é validada por visão quando houver modelo, senão honesto.
          candidates.forEach((c) => { recordChatImage({ id: c.id, prompt: imgPrompt, provider: c.provider, origin: c.licensedFallback ? 'licensed' : 'generated', license: c.license || (c.licensedFallback ? 'imagem licenciada (ver Galeria)' : undefined), attribution: c.attribution, sourceUrl: c.sourceUrl }); if (c.trainingExcluded !== undefined) updateImageMemory(c.id, { trainingExcluded: c.trainingExcluded }); }); // v342 origem/licença da referência
          let validationNote = '◐ Por validar: sem modelo de visão a confirmar se condiz com o pedido.';
          if (best.url.startsWith('data:image/')) {
            try {
              setThinkingStatus('A validar se a imagem condiz com o pedido…');
              const qa = await sendChatMessage({ prompt: imageQaPrompt(imgPrompt), history: [], attachments: [{ id: `qa_${Date.now()}`, name: 'imagem-chat.jpg', kind: 'image', mimeType: 'image/jpeg', size: Math.round(best.url.length * 0.75), dataUrl: best.url }], rules: [], lessons: [], settings: { ...settings, providerPreference: 'auto', reasoningMode: 'medium', webSearchEnabled: false }, signal: abortCtrl.signal, visionJsonOnly: true });
              const verdict = parseImageQa(qa.content);
              if (verdict) {
                const v = { status: verdict.matches ? 'matches' as const : 'mismatch' as const, score: verdict.score, missing: verdict.missing, note: verdict.note, at: Date.now() };
                updateImageMemory(best.id, { validation: v });
                best.validation = v; best.tags = tagsFromPrompt(imgPrompt);
                validationNote = `${validationLabel(v)}${verdict.note ? ` — ${verdict.note}` : ''}`;
              }
            } catch { /* sem visão: fica por validar, nunca inventado */ }
          }
          const refsUsed = similarValidatedReferences(imgPrompt).length;
          // v341: SerpApi Google Imagens como referência p/ validar (chave dele,
          // orçamento existente); registada na memória, nunca candidata/guardável.
          let serpRefsNote = '';
          if (settings.serpApiKey?.trim() && settings.webSearchEnabled) {
            try {
              const serpRefs = await searchSerpApiImageReferences(imgPrompt, settings.serpApiKey, { signal: abortCtrl.signal, limit: 3 });
              serpRefs.forEach((r) => recordChatImage({ id: r.id, prompt: imgPrompt, provider: r.origin, origin: 'reference', license: 'referência de terceiros (sem licença de reutilização)', attribution: r.sourceName, sourceUrl: r.sourceUrl }));
              serpRefsNote = imageReferencesNote(serpRefs);
            } catch { /* referência é bónus: sem ela, geração continua */ }
          }
          const assistantMsg: ChatMessage = {
            id: `msg_${Date.now()}_a`,
            role: 'assistant',
            content: candidates.length > 1
              ? `${referenceMode ? `Encontrei **${candidates.length} referências** de pesquisa aqui no chat (não geradas por IA — geração desligada por agora). A melhor foi a destacada ⭐ — ${best.provider}. Condiz com o que pediste? Valida com Fixe/Não fixe e toca **Guardar na Galeria** para ficar como referência etiquetada para aprendizagem/destilação.` : `Gerei **${candidates.length} candidatas** aqui no chat. A melhor que encontrei foi a destacada ⭐ — ${best.reason || best.provider}. Gostaste? Escolhe uma e toca **Guardar na Galeria**, abre no editor ou gera outra.`}${failures.length && !referenceMode ? `\n\n⚠️ ${failures.length} candidata(s) falharam nos motores reais.` : ''}${lastWarning ? `\n\n${lastWarning}` : ''}\n\n${validationNote}${serpRefsNote}`
              : `${referenceMode ? 'Encontrei esta **referência de pesquisa** (não gerada por IA)' : best.licensedFallback ? '⚠️ Não consegui gerar agora; trouxe uma imagem **licenciada** (não gerada)' : 'Gerei a imagem'} via **${best.provider}** e mostrei-a aqui no chat. Condiz com o que pediste? Valida com Fixe/Não fixe e toca **Guardar na Galeria** para a passar para a pasta **${destName}** como referência etiquetada.\n\n${validationNote}${refsUsed ? ` Usei ${refsUsed} referência(s) validada(s) parecida(s) da memória de imagens (só lógica, sem copiar).` : ''}${lastWarning ? `\n\n${lastWarning}` : ''}${serpRefsNote}`,
            createdAt: Date.now(),
            providerLabel: best.provider,
            generatedImage: {
              id: best.id, url: best.url, prompt: best.prompt, mode: 'real',
              projectId: destProjectId, folderName: destName,
              provider: best.provider, width: best.width, height: best.height,
              licensedFallback: best.licensedFallback, saved: false, candidates,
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
            content: `${imageGenerationOn(settings) ? 'Não foi possível gerar a imagem real gratuita' : 'Não encontrei referências licenciadas para esse pedido'} neste momento${
              details ? ` (${details})` : ''
            }. Tenta outra vez com outras palavras ou procura na aba **Imagens**.`,
            createdAt: Date.now(),
            providerLabel: 'Estúdio de Imagem',
          };
          mutateProjectConversation(projectId, convId, (msgs) => [...msgs, assistantMsg]);
          return;
        }
      }

      // segunda-opiniao-ab-v418: sem botão A/B — só quando a pessoa pede no
      // chat («compara duas respostas»). A = uma IA, B = Dual, em
      // paralelo; a escolha do Joao treina a preferência.
      // Desligado: a preferência aprendida (≥3 escolhas no tipo) manda
      // na rota por defeito, sem passar por cima de Básico/Super explícitos.
      recordProjectPreference({ prompt: text, signal: 'pedido' }); // v412: estilo dito no pedido aprende por tipo de projeto
      const abTier = classifyDualAiRoute({ prompt: text, reasoningMode: settings.reasoningMode || 'medium', hasAttachments: attachments.length > 0 }).tier;
      const abOn = wantsAbFromPrompt(text) && attachments.length === 0; // segunda-opiniao-ab-v418
      const learnedPref = !abOn && (settings.reasoningMode || 'medium') === 'medium' ? preferredAbMode(abTier) : null;
      const chatParams = {
        prompt: abOn ? cleanAbPrompt(text) : text, // segunda-opiniao-ab-v418 pergunta limpa p/ A e B
        quotedContext: quote ? { role: quote.role, content: quote.content || quote.excerpt } : undefined,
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
        onStatus: (status: string) => { if (chatAbortRef.current === abortCtrl) setThinkingStatus(status); },
      };
      let response;
      let abTest: ChatMessage['abTest'];
      if (abOn) {
        setThinkingStatus('⚖️ A/B: A = uma IA · B = Dual, a responder os dois…');
        const [ra, rb] = await Promise.allSettled([
          sendChatMessage({ ...chatParams, forceDual: false }),
          sendChatMessage({ ...chatParams, forceDual: true }),
        ]);
        if (ra.status === 'rejected' && rb.status === 'rejected') throw ra.reason;
        const a = ra.status === 'fulfilled' ? ra.value : null;
        const b = rb.status === 'fulfilled' ? rb.value : null;
        response = (b || a)!;
        if (a && b) {
          abTest = {
            prompt: cleanAbPrompt(text), tier: abTier,
            a: { content: a.content, providerLabel: a.providerLabel },
            b: { content: b.content, providerLabel: b.providerLabel },
          };
        }
      } else {
        response = await sendChatMessage({
          ...chatParams,
          forceDual: learnedPref ? learnedPref === 'dual' : undefined,
          onPartialText: (partial, providerLabel) => {
            if (!abortCtrl.signal.aborted) {
              setStreamingMessage({ content: partial, providerLabel });
              setThinkingStatus(`${providerLabel} · a escrever…`);
            }
          },
        });
      }

      if (forcedLocalAbortRef.current || abortCtrl.signal.aborted) return;

      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: abTest
          ? '⚖️ **A/B — qual está melhor?**\nA = uma IA (rápida) · B = Dual (principal + crítico). Toca em **👍 Esta é melhor** numa delas: a tua escolha treina a preferência para este tipo de pergunta.'
          : (()=>{const inbox=settings.autoLearnEnabled?buildMultimodalLesson(text,attachments,response.previews,response.content):null; return inbox?`${response.content}\n\n${inbox.notice}`:response.content;})(),
        createdAt: Date.now(),
        providerLabel: abTest ? 'A/B · uma IA vs Dual' : response.providerLabel,
        sources: response.sources,
        previews: response.previews,
        searchNote: response.searchNote,
        quality: abTest ? undefined : response.quality,
        abTest,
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
          // coerencia-v465: sem chaves, mensagem verdadeira + caminho
          // direto; com chaves, erro honesto sem jargão.
          content: hasAnyChatKeyV465(settings)
            ? `Não consegui obter resposta de um modelo real agora (${err instanceof Error ? err.message : 'erro de rede'}). Não vou inventar uma resposta local enlatada. Verifica a ligação e envia o pedido outra vez.`
            : NO_KEY_CHAT_MESSAGE_V465,
          createdAt: Date.now(),
          providerLabel: 'Erro — tentar outra vez', suggestions: [text], // chat-retry-v420
        };
        mutateProjectConversation(projectId, convId, (msgs) => [...msgs, recoveryMsg]);
      }
    } finally {
      pendingLocalRef.current = null;
      if (chatAbortRef.current === abortCtrl) {
        chatAbortRef.current = null;
        setStreamingMessage(null);
        setIsThinking(false);
        setThinkingStatus('');
      }
    }
  };

  // v339: guardar candidata do chat na Galeria (fonte de verdade), uma vez.
  const handleSaveChatImage = (msg: ChatMessage, candidateId: string, open: 'none' | 'gallery' | 'editor') => {
    const gi = msg.generatedImage; if (!gi) return;
    const cand: ChatImageCandidate | undefined = (gi.candidates || []).find((c) => c.id === candidateId)
      || (gi.id === candidateId ? { id: gi.id, url: gi.url, prompt: gi.prompt, provider: gi.provider || msg.providerLabel || 'Motor real', width: gi.width || 768, height: gi.height || 768, licensedFallback: gi.licensedFallback, saved: gi.saved } : undefined);
    if (!cand) return;
    const existing = gallery.find((g) => g.id === cand.id);
    const item: GalleryItem = existing || { id: cand.id, projectId: gi.projectId, prompt: cand.prompt, mode: 'real', provider: cand.provider, imageUrl: cand.url, createdAt: Date.now(), width: cand.width, height: cand.height, tags: tagsFromPrompt(cand.prompt), sourceKind: cand.licensedFallback ? 'external' : 'generated', attribution: cand.attribution, trainingExcluded: cand.trainingExcluded ?? !!cand.licensedFallback }; // v340/v342 referência etiquetada; stock fora de treino
    updateImageMemory(cand.id, { galleryId: cand.id });
    if (!existing) setGallery((prev) => prev.some((g) => g.id === item.id) ? prev : capGalleryItems([item, ...prev]));
    setHighlightedImageId(item.id);
    setProjects((prev) => prev.map((raw) => {
      const p = normalizeProject(raw);
      const patch = (msgs: ChatMessage[]) => msgs.map((m) => m.id !== msg.id || !m.generatedImage ? m : { ...m, generatedImage: { ...m.generatedImage, saved: m.generatedImage.id === cand.id ? true : m.generatedImage.saved, candidates: (m.generatedImage.candidates || []).map((c) => c.id === cand.id ? { ...c, saved: true } : c) } });
      const convs = (p.conversations || []).map((c) => ({ ...c, messages: patch(c.messages) }));
      const activeC = convs.find((c) => c.id === p.activeConversationId) ?? convs[0];
      return { ...p, conversations: convs, messages: activeC ? activeC.messages : patch(p.messages) };
    }));
    if (open === 'gallery') { setActiveProjectId(gi.projectId); setActiveTab('images'); }
    if (open === 'editor') setEditingImage(item);
  };

  const handleSubmitFeedback = (messageId: string, vote: 'up' | 'mid' | 'down', note?: string) => {
    // v272 feedback LOCAL imediato: guarda no telemóvel sem chave/backend e
    // mesmo com aprendizagem automática desligada (foi a pessoa que votou).
    const targetMsg = activeConversation.messages.find((m) => m.id === messageId);
    const already = !!targetMsg?.feedback;
    mutateProjectConversation(activeProject.id, activeConversation.id, (msgs) =>
      msgs.map((m) =>
        m.id === messageId
          ? { ...m, feedback: { vote, note: note || m.feedback?.note, savedAt: Date.now() } }
          : m
      )
    );
    if (vote === 'down' && targetMsg && !already) { const prevQ = [...activeConversation.messages].slice(0, activeConversation.messages.findIndex((m) => m.id === messageId)).reverse().find((m) => m.role === 'user'); recordNaoFixeFailure(prevQ?.content || '', targetMsg.content, note); } // avaliacao-nossa-v459: Não fixe vira falha registada + par de treino
    if (already && !note) return; // voto já guardado; nota nova vira lição de correção
    if (vote !== 'mid' && note) learnFeedbackRule(vote, note, `${loadStudio3DProject().name} ${note}`, String(loadStudio3DProject().game?.controlProfile || '')); // v296 regra persistente
    if (vote !== 'mid') { const g = guessResearchGenre(`${loadStudio3DProject().game?.controlProfile || ''} ${loadStudio3DProject().name}`); applyFeedbackToResearch(vote, g, note); applyFeedbackToVisualRefs(vote, g, note); applyFeedbackToGenreRules(vote, g, note); recordGameDatabaseExample(vote, g, note); } // v302+v319+v323 + referências visuais: Fixe confirma, Não fixe força nova pesquisa
    if (targetMsg?.generatedImage && vote !== 'mid') { applyImageFeedback(targetMsg.generatedImage.id, vote, note); addLessonSilently({ category: 'feedback', sentiment: vote === 'up' ? 'positive' : 'negative', summary: `${vote === 'up' ? 'Fixe' : 'Não fixe'} em imagem do chat: «${targetMsg.generatedImage.prompt.slice(0, 120)}»${note ? ` — ${note}` : ''}`, context: `Memória de imagens v340: ${vote === 'up' ? 'referência validada reutilizável (só lógica)' : 'não reutilizar como referência'}.` }); } // v340
    if (vote !== 'mid' && targetMsg) { const prevUser = [...activeConversation.messages].slice(0, activeConversation.messages.findIndex((m) => m.id === messageId)).reverse().find((m) => m.role === 'user'); recordProjectPreference({ prompt: prevUser?.content || note || '', content: targetMsg.content, signal: vote === 'up' ? 'fixe' : 'nao-fixe', note, id: `feedback:${messageId}:${vote}` }); } // v412 Fixe/Não fixe treina estilo por tipo
        sendCollectiveFeedback({ task: targetMsg?.generatedImage ? 'image' : 'chat', mode: targetMsg?.generatedImage ? 'chat-image' : 'chat', verdict: vote === 'up' ? 'fixe' : vote === 'mid' ? 'mais_ou_menos' : 'nao_fixe' }); // v432 só com conta+consentimento, sem conteúdo
    recordLearningEvent(note || `Feedback ${vote}`, targetMsg?.content.slice(0, 140) || 'feedback', vote === 'up' ? 'positive' : vote === 'mid' ? 'neutral' : 'negative');
    setLessons((prev) => [{ id: `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, createdAt: Date.now(), category: 'feedback' as const,
      sentiment: vote === 'up' ? 'positive' as const : vote === 'mid' ? 'neutral' as const : 'negative' as const,
      summary: note || (vote === 'up' ? 'Resposta aprovada pelo utilizador.' : vote === 'mid' ? 'Resposta mais ou menos: parte certa, parte a melhorar — não treinar como boa nem má.' : 'Resposta marcada para melhoria.'),
      context: targetMsg?.content.slice(0, 140) }, ...prev]);
  };

  // chat-ab-dual-v409: escolha A/B treina a preferência de rota e a
  // mensagem passa a ser a resposta escolhida (a outra fica no registo).
  const handleAbChoice = (messageId: string, winner: AbMode) => {
    const targetMsg = activeConversation.messages.find((m) => m.id === messageId);
    const ab = targetMsg?.abTest;
    if (!ab) return;
    const chosen = winner === 'dual' ? ab.b : ab.a;
    mutateProjectConversation(activeProject.id, activeConversation.id, (msgs) =>
      msgs.map((m) => m.id === messageId
        ? { ...m, content: chosen.content, providerLabel: chosen.providerLabel, abTest: { ...ab, winner } }
        : m)
    );
    recordAbChoice({
      id: messageId, prompt: ab.prompt, tier: ab.tier,
      aContent: ab.a.content, aProvider: ab.a.providerLabel,
      bContent: ab.b.content, bProvider: ab.b.providerLabel,
      winner, createdAt: Date.now(),
    });
    addLessonSilently({ category: 'preference', sentiment: 'positive',
      summary: `A/B chat: ${winner === 'dual' ? 'Dual (B)' : 'uma IA (A)'} melhor em pergunta ${ab.tier === 'simple' ? 'simples' : ab.tier === 'medium' ? 'média' : 'complexa'}: «${ab.prompt.slice(0, 100)}»`,
      context: `chat-ab-dual-v409: ${abPreferenceNote(ab.tier)} Preferência registada não é treino de pesos feito.` });
    recordAbProjectPreference({ prompt: ab.prompt, chosen: chosen.content, rejected: (winner === 'dual' ? ab.a : ab.b).content, id: messageId }); // v412 escolha A/B treina estilo por tipo
        recordLearningEvent(`A/B ${winner}`, ab.prompt.slice(0, 140), 'positive');
  };

  const confirmPaidMetaImage = (info: { costLabel: string; budgetLabel: string; warning: string }) =>
    window.confirm(`Usar Meta Muse Image paga?\n\nCusto: ${info.costLabel} por imagem.\nTeto duro: 200 imagens / €2,00 estimados.\nAgora: ${info.budgetLabel}.${info.warning ? `\n${info.warning}` : ''}\n\nOK = gerar e gastar. Cancelar = não gastar.`);

  const handleCancelImageGeneration = () => {
    imageRunRef.current += 1;
    imageBusyRef.current = false;
    imageAbortRef.current?.abort();
    imageAbortRef.current = null;
    setIsGeneratingImage(false);
    setImageProgress('');
  };

  const handleGenerateImage = async (
    prompt: string,
    _mode: ImageGenerationMode,
    referenceDataUrl?: string
  ) => {
    void _mode; // v137: só imagem real; modo programado removido
    if (imageBusyRef.current) { setImageProgress('Já há uma imagem a gerar/aprender — espera ou cancela.'); return; }
    imageBusyRef.current = true;
    const imageRun = ++imageRunRef.current;
    setImageError(null);
    const imgCtrl = new AbortController();
    imageAbortRef.current = imgCtrl;
    setIsGeneratingImage(true);

    try {
      {
        const finalPrompt = referenceDataUrl
          ? `${prompt} (inspirado na imagem de referência anexada)`
          : prompt;
        if (!imageGenerationOn(settings)) { // v342 galeria: referências, não geração
          const found = await searchImageReferenceCandidates(prompt, settings, 4, {
            onProgress: (status) => { if (imageRunRef.current === imageRun) setImageProgress(status); },
          });
          if (!found.candidates.length) throw new RealImageError('Não encontrei referências licenciadas para esse pedido.', found.errors.length ? found.errors : ['Tenta outras palavras.']);
          const items: GalleryItem[] = found.candidates.map((c) => ({ id: c.id, projectId: activeProject.id, prompt, mode: 'real', provider: c.provider, imageUrl: c.url, createdAt: Date.now(), width: c.width, height: c.height, tags: tagsFromPrompt(prompt), sourceKind: 'external', attribution: c.attribution, trainingExcluded: c.trainingExcluded ?? true }));
          items.forEach((it) => recordChatImage({ id: it.id, prompt, provider: it.provider, origin: 'licensed', license: found.candidates.find((c) => c.id === it.id)?.license, attribution: it.attribution, sourceUrl: found.candidates.find((c) => c.id === it.id)?.sourceUrl }));
          setGallery((prev) => capGalleryItems([...items, ...prev.filter((g) => !items.some((it) => it.id === g.id))]));
          setHighlightedImageId(items[0].id);
          setImageProgress(`🔎 ${items.length} referência(s) licenciada(s) guardada(s) na Galeria (não geradas). Valida com Fixe/Não fixe para alimentar a aprendizagem.`);
          return;
        }
        const result = await generateRealImageFree(
          finalPrompt,
          settings,
          (status) => { if (imageRunRef.current === imageRun) setImageProgress(status); },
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
        setGallery((prev) => capGalleryItems([newItem, ...prev]));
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
          mode: 'real',
        });
      } else {
        setImageError({
          message: err instanceof Error ? err.message : 'Erro ao gerar imagem.',
          details: [],
          prompt,
          mode: 'real',
        });
      }
    } finally {
      if (imageRunRef.current === imageRun) {
        imageBusyRef.current = false;
        if (imageAbortRef.current === imgCtrl) imageAbortRef.current = null;
        setIsGeneratingImage(false);
        setImageProgress('');
      }
    }
  };

  const learnGalleryImage = async (item: GalleryItem): Promise<GalleryItem> => {
    if (item.trainingExcluded) {
      return { ...item, learningStatus: undefined, learningError: 'Banco de imagens stock: uso pessoal/edição; fora de aprendizagem/dataset pelos termos da fonte.' };
    }
    // v155 Aprender: imagem da galeria pode ser URL remota (Wikimedia/OVH)
    // ou blob: — antes o Aprender recusava logo. Busca e converte; a
    // redução para a visão acontece em prepareVisionDataUrl.
    let visionDataUrl = item.imageUrl;
    if (!visionDataUrl.startsWith('data:image/')) {
      try {
        const res = await fetch(visionDataUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (!blob.type.startsWith('image/') || blob.type.includes('svg')) throw new Error('formato não analisável por visão');
        visionDataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = () => reject(new Error('leitura falhou'));
          r.readAsDataURL(blob);
        });
      } catch (err) {
        return { ...item, learningStatus: 'error', learningError: `Não consegui obter esta imagem para a visão (${err instanceof Error ? err.message : 'rede/CORS'}). Importa-a com “Aprender imagem” ou guarda-a primeiro no editor.` };
      }
    }
    try {
      const result = await analyzeExternalImage({
        settings,
        dataUrl: visionDataUrl,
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
    if (imageBusyRef.current) { setImageProgress('Já há uma imagem a gerar/aprender — espera ou cancela.'); return; }
    imageBusyRef.current = true;
    const imageRun = ++imageRunRef.current;
    setImageError(null);
    setIsGeneratingImage(true);
    // v155: estado visível imediato no cartão (antes parecia que o botão
    // não fazia nada enquanto a visão demorava/falhava em silêncio).
    setGallery((prev) => prev.map((g) => (g.id === item.id ? { ...g, learningStatus: 'pending' as const, learningError: undefined } : g)));
    setImageProgress('A aprender com esta imagem: contexto, estilo, tags e prompt…');
    try {
      const learned = await learnGalleryImage(item);
      setGallery((prev) => prev.map((g) => (g.id === item.id ? mergeImageLearningFields(g, learned) : g)));
      setHighlightedImageId(item.id);
      if (learned.learningStatus === 'error') {
        setImageError({
          message: 'A imagem ficou na galeria, mas ainda não foi aprendida.',
          details: [learned.learningError || 'Sem modelo de visão a responder. Verifica a chave Google/OpenRouter nas Definições e toca em Aprender outra vez.'],
          prompt: item.prompt,
          mode: item.mode,
        });
        setImageProgress('');
      } else {
        setImageProgress(`✓ Aprendida por visão: ${learned.visionTitle || learned.name || 'imagem'} — descrição, objetos e prompt guardados.`);
        window.setTimeout(() => setImageProgress(''), 5000);
      }
    } finally {
      if (imageRunRef.current === imageRun) { imageBusyRef.current = false; setIsGeneratingImage(false); }
    }
  };

  const handleImportFilesToGallery = async (files: File[]) => {
    if (imageBusyRef.current) { setImageProgress('Já há uma imagem a gerar/aprender — espera ou cancela.'); return; }
    imageBusyRef.current = true;
    const imageRun = ++imageRunRef.current;
    const imported: GalleryItem[] = [];
    setImageError(null);
    setIsGeneratingImage(true);
    setImageProgress('A importar imagem externa e a aprender com ela…');
    try {
    for (const file of files.slice(0, 8)) {
      const scan = await inspectUpload(file, 'image'); // v244
      if (!scan.ok) { setImageProgress('⚠️ '+scan.reason); continue; }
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
        setGallery((prev) => prev.map((g) => (g.id === baseItem.id ? mergeImageLearningFields(g, learned) : g)));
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
      if (imageRunRef.current === imageRun) { imageBusyRef.current = false; setIsGeneratingImage(false); }
      setImageProgress('');
    }
  };

  const handleImportGalleryItems = async (items: GalleryItem[]) => {
    if (imageBusyRef.current) { // v393: nunca perder imagem nova por aprendizagem anterior
      setGallery((prev) => capGalleryItems([...items, ...prev])); setHighlightedImageId(items[0]?.id || null); return;
    }
    imageBusyRef.current = true;
    const imageRun = ++imageRunRef.current;
    if (!items.length) return;
    setGallery((prev) => capGalleryItems([...items, ...prev]));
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
        setGallery((prev) => prev.map((g) => (g.id === item.id ? mergeImageLearningFields(g, learned) : g)));
      }
    } finally { if (imageRunRef.current === imageRun) { imageBusyRef.current = false; setIsGeneratingImage(false); setImageProgress(''); } }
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
      if (imageBusyRef.current) { datasetStudyRanRef.current = false; return; }
      void (async () => {
        try {
          const existing = new Set(gallery.map((g) => g.sourceUrl).filter(Boolean) as string[]);
          const { concept, items, errors } = await fetchDailyStudyItems(state, activeProject.id, existing);
          if (items.length) {
            setGallery((prev) => capGalleryItems([...items, ...prev]));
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
              setGallery((prev) => prev.map((g) => (g.id === item.id ? mergeImageLearningFields(g, learned) : g)));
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
    // feedback-fundo-v144: lição específica da remoção de fundo.
    const bgFb = updated.bgRemovalFeedback;
    if (bgFb && bgFb.at !== prevItem?.bgRemovalFeedback?.at) {
      addLessonSilently({
        category: 'feedback', sentiment: bgFb.vote === 'ok' ? 'positive' : 'negative',
        summary: bgFb.vote === 'ok'
          ? `Remoção de fundo BOA (${bgFb.method}) em ${bgFb.subject || 'sujeito'}: repetir método${bgFb.tolerance ? ` e tolerância ${bgFb.tolerance}` : ''}${bgFb.color ? `, cor ${bgFb.color}` : ''} em imagens parecidas.`
          : `Remoção de fundo MÁ (${bgFb.method}) em ${bgFb.subject || 'sujeito'}: ${bgFb.note || 'ficou mau'}. ${bgFb.note?.includes('sobrou') ? 'Da próxima subir a tolerância ou marcar à volta do sujeito.' : bgFb.note?.includes('cortou') ? 'Da próxima baixar a tolerância e proteger mais a caixa do sujeito.' : 'Da próxima cuidar das bordas (feather/menos tolerância).'}`,
        context: `feedback-fundo-v144 | Título: ${updated.visionTitle || updated.name || updated.prompt.slice(0, 120)} | Objetos: ${(updated.objects || []).join(', ')} | Cobertura removida: ${bgFb.coverage ? Math.round(bgFb.coverage * 100) + '%' : 'n/d'}`,
      });
    }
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
    // Validar outra vez aqui: endpoints/rotas/Meta/chaves nunca importam,
    // mesmo que quem chamou não tenha sanitizado.
    const clean = sanitizeBackup(backup);
    if (!clean) { setStorageWarning('Backup inválido: nada foi importado.'); return; }
    setProjects(clean.projects);
    setActiveProjectId(clean.activeProjectId);
    setRules(clean.rules);
    setLessons(mergeSeededLessons(clean.lessons));
    if (clean.memoryProfile) setMemoryProfile(clean.memoryProfile);
    setGallery((prev) => mergeGalleryItems(clean.gallery, prev.filter((g) => g.pinned)));
    if (clean.settings) {
      setSettings((prev) => ({ ...prev, ...clean.settings }));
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
    // v337: no Android o teclado encolhe a janela (innerHeight cai junto),
    // por isso innerHeight-visualViewport da ~0 e a classe desligava-se com
    // o teclado aberto (capturas v335: navegacao+Continuar visiveis).
    // Campo editavel focado = teclado aberto, ate perder o foco.
    const vv = window.visualViewport;
    let baseline = window.innerHeight;
    const editableFocused = () => !!document.activeElement?.matches?.('textarea, input[type="text"], input[type="search"], input[type="url"], input[type="password"], input:not([type])');
    const update = () => {
      if (!editableFocused()) baseline = Math.max(baseline, window.innerHeight);
      const visual = vv ? vv.height + vv.offsetTop : window.innerHeight;
      const open = keyboardOpenFor(editableFocused(), window.innerHeight, visual, baseline);
      const kb = open && !editableFocused() ? Math.max(0, window.innerHeight - visual) : 0;
      document.documentElement.style.setProperty('--kb', `${kb > 120 ? kb : 0}px`);
      // teclado-paisagem-v453: altura VISIVEL real (acima do teclado) e
      // pan do browser — a raiz escalada em paisagem dimensiona-se por
      // aqui, senao fica com a altura total atras do teclado e o browser
      // desloca a vista para mostrar o campo (cabecalho/chips cortados).
      document.documentElement.style.setProperty('--sm-vvh', `${vv ? vv.height : window.innerHeight}px`);
      document.documentElement.style.setProperty('--sm-vv-top', `${vv ? vv.offsetTop : 0}px`);
      document.body.classList.toggle('kb-open', open);
      // paisagem-forte-v450: deteccao explicita de orientacao — telemovel
      // virado deitado (paisagem baixa) recebe a escala compacta do CSS;
      // a media query faz o mesmo sem JS, a classe reforca e documenta.
      const paisagemBaixa = window.matchMedia('(orientation: landscape) and (max-height: 560px) and (min-width: 600px)').matches;
      document.body.classList.toggle('sm-paisagem-baixa', paisagemBaixa);
      // escala-adaptativa-v454 + legibilidade-paisagem-v464: fotos
      // v463 — deitado estava tudo muito pequeno (escala 0.70 e o
      // texto do chat ainda por cima cortado por regra posterior).
      // Legibilidade primeiro: fator 0.82–0.95 (0.88 nos ~412px do
      // telemovel dele); o conteudo rola, nada corta, letra legivel.
      if (paisagemBaixa) {
        const altura = baseline > 0 ? baseline : Math.min(window.screen.width, window.screen.height);
        const fator = Math.min(0.95, Math.max(0.82, 0.88 + (altura - 412) * 0.0006));
        document.documentElement.style.setProperty('--sm-escala-js', fator.toFixed(3));
      } else {
        document.documentElement.style.removeProperty('--sm-escala-js');
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if ((e.target as HTMLElement)?.matches?.('textarea, input')) {
        document.body.classList.add('kb-open');
        setTimeout(update, 350);
      }
    };
    const onFocusOut = () => setTimeout(update, 150);
    const onRotate = () => { document.documentElement.style.setProperty('--kb','0px'); document.body.classList.remove('kb-open'); setTimeout(() => { baseline = window.innerHeight; update(); }, 120); setTimeout(() => { baseline = window.innerHeight; update(); }, 450); }; // v448 baseline depois da rotacao assentar, senao kb-open fica preso em paisagem
    window.addEventListener('orientationchange', onRotate);
    window.addEventListener('resize', update);
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    update();
    return () => { window.removeEventListener('orientationchange', onRotate); window.removeEventListener('resize', update); vv?.removeEventListener('resize', update); vv?.removeEventListener('scroll', update); document.removeEventListener('focusin', onFocusIn); document.removeEventListener('focusout', onFocusOut); };
  }, []);

  const statusText = isThinking
    ? (streamingMessage && /a escrever/.test(thinkingStatus) ? 'A responder' : /Dual|crítico|sandbox|verificar|fundir/i.test(thinkingStatus) ? 'A verificar' : 'A pensar')
    : isGeneratingImage
      ? 'A gerar'
      : 'Pronto';

  if (recoveryPending || shouldShowLoginGate(accountSession, entryChoice)) {
    return <LoginPage recovery={recoveryPending} onGuest={() => { setRecoveryPending(false); setEntryChoice(accountSession ? 'account' : 'guest'); }} onLoggedIn={(sess) => { setAccountSession(sess); setEntryChoice('account'); setRecoveryPending(false); }} />;
  }

  return (
    <div data-design="design-system-profissional-v419" className="sm-app-root no-swipe-paginas-v210 w-full bg-[#050706] text-zinc-100 flex flex-col overflow-hidden" style={{ height: 'calc(100dvh - var(--kb, 0px))' }}>
      <header className="sm-app-header min-h-[52px] px-1.5 py-1 bg-[#070b09]/95 backdrop-blur-md flex items-center gap-1 shrink-0 pt-safe z-30">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menu"
          className="h-[44px] w-[44px] rounded-xl hover:bg-white/6 text-zinc-200 flex items-center justify-center shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* topo-boneco-v462: boneco centrado e presente, como nos grandes —
            menu à esquerda, identidade ao centro, ações à direita. */}
        <div className="flex items-center justify-center gap-2 min-w-0 flex-1" data-header="topo-boneco-v463">
          <span className="sm-mascot-halo shrink-0 flex items-center justify-center">
            <Mascot size={48} className="shrink-0" state={isThinking || isGeneratingImage ? 'working' : mascotDone ? 'done' : 'idle'} />
          </span>
          <span className="flex flex-col items-start leading-tight min-w-0">
            <span className="font-display text-[15px] font-bold text-zinc-50 whitespace-nowrap truncate">
              Space Memory
            </span>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 whitespace-nowrap">
              <span title={statusText} aria-label={statusText} className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusText === 'Pronto' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
              {statusText} · {APP_VERSION_LABEL}
            </span>
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/5 border border-white/8" role="tablist" aria-label="Navegação principal">
          <button type="button" role="tab" aria-selected={activeTab === 'chat'} onClick={() => setActiveTab('chat')} className={`min-h-[48px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 ${activeTab === 'chat' ? 'bg-white/12 text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'}`}><MessageSquare className="w-4 h-4" /> Conversa</button>
          <button type="button" role="tab" aria-selected={activeTab === 'images'} onClick={() => setActiveTab('images')} className={`min-h-[48px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 ${activeTab === 'images' ? 'bg-white/12 text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'}`}><ImageIcon className="w-4 h-4" /> Imagens</button>
          <button type="button" role="tab" aria-selected={activeTab === 'videos'} onClick={() => setActiveTab('videos')} className={`min-h-[48px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 ${activeTab === 'videos' ? 'bg-white/12 text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'}`}><Clapperboard className="w-4 h-4" /> Vídeos</button>
        </div>
        {(()=>{const hs=accountHeaderState(accountSession);return (
        <button type="button" data-account-header="botao-entrar-topo-v435" aria-label={hs.ariaLabel}
          onClick={()=>{ if(hs.loggedIn){ setSettingsSection('account'); setSettingsOpen(true); } else { clearEntryChoice(); setEntryChoice(null); } }}
          className={hs.loggedIn ? "h-[40px] min-w-[40px] px-2.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-sm font-black flex items-center justify-center shrink-0 self-center" : "h-[40px] px-4 rounded-full bg-emerald-500 text-zinc-950 text-sm leading-none font-black flex items-center justify-center shrink-0 self-center"}>
          {hs.label}
        </button>);})()}
      </header>

      {updateVersion && (
        <div className="sm-update shrink-0 mx-3 mt-2 flex items-stretch gap-1.5">
          <button type="button" onClick={() => { const u = new URL(window.location.href); u.searchParams.set('v', String(updateVersion.version)); u.searchParams.set('r', String(Date.now())); void (async () => { try { const regs = await navigator.serviceWorker?.getRegistrations?.() || []; await Promise.all(regs.map((r) => r.unregister())); const ks = await caches?.keys?.() || []; await Promise.all(ks.map((k) => caches.delete(k))); } catch { /* sem SW */ } window.location.replace(u.toString()); })(); }}
            className="flex-1 min-h-[44px] rounded-xl bg-emerald-500 text-zinc-950 px-3 py-2 text-xs font-black text-left">
            🔄 Nova versão v{updateVersion.version} pronta — toca para atualizar (estás na {APP_VERSION_LABEL}; dados/chaves ficam)
          </button>
          <button type="button" aria-label="Dispensar aviso de atualização" onClick={() => { try { localStorage.setItem(updateDismissKey(updateVersion.version, updateVersion.hash), '1'); } catch { /* privado */ } setUpdateVersion(null); }}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 text-zinc-100 text-sm font-black">✕</button>
        </div>
      )}
      {storageWarning && (
        <div role="alert" className="sm-alert shrink-0 mx-3 mt-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 flex items-start gap-2">
          <p className="flex-1 text-xs text-amber-100">{storageWarning}</p>
          <button type="button" aria-label="Fechar aviso" className="min-h-[32px] min-w-[32px] text-amber-200" onClick={() => setStorageWarning('')}>✕</button>
        </div>
      )}
      {/* v330 Continuar: último de cada área, uma fonte de verdade por resultado */}
      <div className="sm-continue shrink-0 w-full max-w-[880px] mx-auto px-3 pt-2 pb-2 gap-1.5" aria-label="Continuar">
        <span className="sm-continue-label min-h-[48px] items-center text-[11px] font-black text-zinc-400 shrink-0">Continuar</span>
        {continueItems({ conversationTitle: activeConversation.title, imageName: gallery[0]?.name || gallery[0]?.visionTitle, videoName: loadVideoClips()[0]?.title }).map((it) => (
          <button key={it.area} type="button" onClick={() => setActiveTab(it.area)} aria-current={activeTab === it.area || undefined}
            className={`min-h-[48px] px-2.5 rounded-xl text-left min-w-0 ${activeTab === it.area ? 'bg-emerald-500/20 border border-emerald-400/40' : 'bg-white/5 border border-white/10'}`}>
            <span className="block text-[10px] font-black text-zinc-400">{it.label}</span>
            <span className="block text-xs font-bold line-clamp-2 break-words" title={it.title}>{it.title}</span> {/* truncados-v420 */}
          </button>
        ))}
      </div>
      <main className="sm-app-main flex-1 min-h-0 overflow-hidden">
        {activeTab === 'videos' ? (
          <VideosView gallery={gallery} userLabel={accountSession?.email || 'Convidado'} agnesKey={settings.agnesKey} inbox={{ serverUrl: settings.renderApiUrl, token: settings.renderToken }} onImprovePrompt={async (promptText, mode, imageDataUrl) => {
            const r = await callStructuredModel(settings, {
              prefer: 'gemini', timeoutMs: 14000, imageDataUrl,
              system: 'Melhoras prompts de vídeo curto (3-6s) para modelos abertos (Wan/CogVideoX/LTX). Mantém o sujeito e a ideia da pessoa, sem inventar outra cena. Acrescenta só o que falta: movimento concreto, câmara, luz e emoção, em português europeu, 1-3 frases. Se houver imagem, descreve o movimento a dar à foto sem mudar a pessoa/lugar. Responde SÓ com o prompt melhorado, sem aspas nem explicações.',
              user: `Modo: ${mode === 'imagem' ? 'Imagem → Vídeo' : 'Texto → Vídeo'}\nPrompt: ${promptText}`,
            }).catch(() => null);
            const text = r?.text?.trim().replace(/^["“]|["”]$/g, '');
            return r && text ? { text, label: r.label } : null;
          }} onFeedback={(clip, vote) => { sendCollectiveFeedback({ task: 'video', mode: String(clip.modelId || 'video').slice(0,40), verdict: vote === 'fixe' ? 'fixe' : 'nao_fixe' }); addLessonSilently({ category: 'feedback', sentiment: vote === 'fixe' ? 'positive' : 'negative', summary: `Clipe de vídeo ${vote === 'fixe' ? 'APROVADO (Fixe)' : 'REJEITADO (Não fixe)'}: ${clip.title}`, context: `Modelo: ${clip.modelId} | Prompt: ${clip.prompt.slice(0, 320)} | ${clip.seconds}s. Feedback v357 aba Vídeos para destilação/aprendizagem.` }); }} />
        ) : activeTab === 'chat' ? (
          <ChatView
            userName={settings.userName || 'amigo'}
            groqKey={settings.groqKey}
            projects={projects}
            gallery={gallery}
            activeProject={activeProject}
            activeConversation={activeConversation}
            activeRulesCount={applicableRules.length}
            lessonsCount={lessonsCountOf(lessons)}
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
            onUpdateProjectIcon={handleUpdateProjectIcon}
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
            onSaveChatImage={handleSaveChatImage}
            onSendMessage={handleSendMessage}
            onBranchConversation={handleBranchConversation430}
            onEditResend={handleEditResend430}
            onTogglePinMessage={handleTogglePin430}
            onSubmitFeedback={handleSubmitFeedback}
            onAbChoice={handleAbChoice}
            projectSuggestion={projectSuggestion}
            onAcceptProjectSuggestion={handleAcceptProjectSuggestion}
            onDismissProjectSuggestion={handleDismissProjectSuggestion}
          />
        ) : (
          <ImagesView openDrawingSignal={openDrawingSignal} onImproveSdPrompt={async (pt) => { const r = await callStructuredModel(settings, { prefer: 'gemini', timeoutMs: 14000, system: SD_IMPROVE_SYSTEM, user: pt }).catch(() => null); return r?.text?.trim() ? { text: r.text, label: r.label } : null; }}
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
            onSendImageToChat={(item) => { // v393 imagem da Galeria -> conversa ativa
              mutateProjectConversation(activeProject.id, activeConversation.id, (msgs) => [...msgs, {
                id: `msg_${Date.now()}_img`, role: 'assistant' as const, createdAt: Date.now(),
                providerLabel: 'Imagem gerada · Galeria',
                content: `🖼️ Aqui está a imagem que geraste: “${item.name || item.prompt.slice(0, 80)}” (também está na **Galeria**).`,
                generatedImage: { id: item.id, url: item.imageUrl, prompt: item.prompt, mode: 'real', projectId: item.projectId || activeProject.id },
              }]);
              setActiveTab('chat');
            }}
            onOpenGameStudio={() => setActiveTab('chat')} // ai-sandbox-compilar-testar-v198: GLB imagens->jogo
            onGenerate={handleGenerateImage}
            onCancelGenerate={handleCancelImageGeneration}
            onEditItem={setEditingImage}
            onLearnItem={(item) => void handleLearnGalleryItem(item)}
            onDeleteItem={(id) => { markGalleryDeleted([id]); setGallery((prev) => prev.filter((item) => item.id !== id)); }}
            onDeleteItems={(ids) => { markGalleryDeleted(ids); const gone = new Set(ids); setGallery((prev) => prev.filter((item) => !gone.has(item.id))); }}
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
              setGallery((prev) => {
                const target = prev.find((item) => item.id === id);
                if (target && !target.pinned && prev.filter((item) => item.pinned).length >= 240) {
                  setStorageWarning('Já tens 240 imagens fixadas (limite da galeria): desafixa uma antes de fixar outra, senão ela pode sair na limpeza.');
                }
                return prev.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item));
              })
            }
            onDrawingFeedback={(f) => { const lesson = traceFeedbackLesson(f); addLessonSilently({ category: 'feedback', sentiment: lesson.sentiment, summary: lesson.summary, context: lesson.context }); }}
            onSaveDrawing={(p) => {
              const item: GalleryItem = { id: `img_draw_${Date.now()}`, projectId: activeProject.id, prompt: p.traced ? `Desenho trace manual: ${p.guess}` : `Desenho manual: ${p.guess}`, mode: 'code', provider: 'Estúdio de desenho manual', imageUrl: p.dataUrl, createdAt: Date.now(), width: p.width, height: p.height, sourceKind: 'imported', tags: ['desenho-manual', p.traced ? 'trace' : 'esboco'], description: `Desenho feito à mão no estúdio; assistente local percebeu: ${p.guess}.`, originalUrl: undefined, drawingGuess: p.guess, learningStatus: 'pending', feedback: p.feedback?.vote, feedbackNote: p.feedback ? `Trace ${p.feedback.vote === 'ok' ? 'bom' : 'mau'}${p.feedback.reason ? `: ${p.feedback.reason}` : ''} (ferramentas: ${p.feedback.tools.join(', ') || 'básicas'})` : undefined };
              setGallery((prev) => capGalleryItems([item, ...prev]));
              setHighlightedImageId(item.id);
              addLessonSilently({ category: 'style', sentiment: 'positive', summary: `João desenhou à mão (${p.traced ? 'trace de foto' : 'esboço livre'}); assistente percebeu: ${p.guess}`, context: 'Estúdio de desenho v153 desenho-guardar-final-v153: camadas, lápis/caneta/pincel/borracha, formas e sugestões. Guardado na galeria para aprendizagem/Kaggle.' });
            }}
            onDeleteProject={handleDeleteProject}
            onMoveItemToProject={(itemId, projectId) => {
              setGallery((prev) => prev.map((g) => (g.id === itemId ? { ...g, projectId } : g)));
              const item = gallery.find((g) => g.id === itemId);
              const folder = projects.find((x) => x.id === projectId);
              if (item && folder) addLessonSilently({ category: 'style', sentiment: 'neutral', summary: `Imagem organizada na pasta “${folder.name}”: ${(item.description || item.prompt).slice(0, 140)}`, context: 'Pastas de projeto v121: organização da galeria ajuda a IA a perceber temas/projetos do João.' });
            }}
            onNaturalEdit={(item, editedUrl, prompt, actions) => {
              // v138: dimensões reais do resultado (rodar troca largura/altura) e
              // camadas antigas fora, para o editor não reaplicar a imagem antiga.
              setGallery((prev) => prev.map((g) => (g.id === item.id ? { ...g, imageUrl: editedUrl, originalUrl: g.originalUrl || g.imageUrl, layers: undefined, adjustments: undefined, feedbackNote: `Ajuste por prompt: “${prompt}” → ${actions.join(', ')}` } : g)));
              const probe = new Image();
              probe.onload = () => setGallery((prev) => prev.map((g) => (g.id === item.id && g.imageUrl === editedUrl ? { ...g, width: probe.naturalWidth, height: probe.naturalHeight, editorWidth: probe.naturalWidth, editorHeight: probe.naturalHeight } : g)));
              probe.src = editedUrl;
              setHighlightedImageId(item.id);
              addLessonSilently({ category: 'feedback', sentiment: 'neutral', summary: `Edição por linguagem natural pedida: “${prompt}” (aplicado: ${actions.join(', ')}) em ${(item.description || item.prompt).slice(0, 140)}`, context: 'Ajuste com ferramentas da app v121; antes/depois guardado para o João validar e a IA aprender o gosto dele.' });
            }}
            onEditFeedback={(item, ok, note) => {
              setGallery((prev) => prev.map((g) => (g.id === item.id ? { ...g, feedback: ok ? 'ok' as const : 'nok' as const, feedbackNote: note } : g)));
              addLessonSilently({ category: 'feedback', sentiment: ok ? 'positive' : 'negative', summary: ok ? `Antes/depois APROVADO: ${note}. Imagem: ${(item.description || item.prompt).slice(0, 140)}` : `Antes/depois REJEITADO: ${note}. Imagem: ${(item.description || item.prompt).slice(0, 140)}`, context: `Prompt: ${(item.recreationPrompt || item.prompt).slice(0, 280)} | Feedback de edição v121: repetir o que ele aprova, evitar o que rejeita.` });
            }}
            onSwipeFeedback={(item, ok, why) => { sendCollectiveFeedback({ task: 'image', mode: String(item.mode || 'gallery').slice(0,40), verdict: ok ? 'fixe' : 'nao_fixe' }); // v432
              setGallery((prev) => prev.map((g) => g.id === item.id ? { ...g, feedback: ok ? 'ok' as const : 'nok' as const, feedbackNote: ok ? g.feedbackNote : why, swipeReviewedAt: Date.now() } : g));
              addLessonSilently({ category: 'feedback', sentiment: ok ? 'positive' : 'negative', summary: ok ? `Swipe BOM: imagem aprovada para aprendizagem: ${(item.description || item.prompt).slice(0, 180)}` : `Swipe MAU: imagem rejeitada. Porquê: ${why}. Imagem: ${(item.description || item.prompt).slice(0, 160)}`, context: `Prompt: ${(item.recreationPrompt || item.prompt).slice(0, 320)} | Estilo: ${item.style || 'não analisado'} | Tags: ${(item.tags || []).join(', ')} | Rever swipe v119: feedback guardado para não repetir o erro.` });
            }}
          />
        )}
      </main>

      <nav
        aria-label="Navegação principal"
        className="sm-app-nav kb-nav h-[52px] md:hidden border-t border-white/10 bg-[#070b09]/95 backdrop-blur-md grid grid-cols-3 shrink-0 pb-safe z-30"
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
            activeTab === 'images' ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>Imagens</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('videos')}
          className={`min-h-[48px] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'videos' ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Clapperboard className="w-4 h-4" />
          <span>Vídeos</span>
        </button>

      </nav>


      <MenuDrawer
        open={menuOpen}
        projects={projects}
        activeProject={activeProject}
        activeConversationId={activeConversation.id}
        memoryFactsCount={memoryProfile.facts.length}
        lessonsCount={lessonsCountOf(lessons)}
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
        onUpdateProjectIcon={handleUpdateProjectIcon}
        onDeleteProject={handleDeleteProject}
        onOpenSettingsSection={(sec) => {
          setSettingsSection(sec === 'all' ? null : sec);
          setSettingsOpen(true);
        }}
        onOpenCharacters={() => setCharactersOpen(true)}
        onSelectProjectConversation={handleSelectProjectConversation}
          onDeleteCurrentConversation={() => handleDeleteConversation(activeConversation.id)}
      />

      <ErrorBoundary label="O editor de imagem" onClose={() => setEditingImage(null)}>
        <ImageEditorModal
          item={editingImage}
          onClose={() => setEditingImage(null)}
          onSave={handleSaveEditedImage}
          onSendToDrawing={(it) => { setEditingImage(null); setDrawingTrace({ traceUrl: it.imageUrl, prompt: it.prompt }); }}
          onPatchItem={(id, patch) => {
            const safe = { pinned: patch.pinned, feedback: patch.feedback, bgRemovalFeedback: patch.bgRemovalFeedback };
            setGallery((prev) => prev.map((g) => g.id === id ? { ...g, ...Object.fromEntries(Object.entries(safe).filter(([, v]) => v !== undefined)) } : g));
            setEditingImage((prev) => prev && prev.id === id ? { ...prev, ...Object.fromEntries(Object.entries(safe).filter(([, v]) => v !== undefined)) } : prev);
          }}
        />
      </ErrorBoundary>
      {drawingTrace && (
        <DrawingStudio settings={settings} initialTraceUrl={drawingTrace.traceUrl} initialPrompt={drawingTrace.prompt}
          onClose={() => setDrawingTrace(null)}
          onSave={(p) => {
            const item: GalleryItem = { id: `img_draw_${Date.now()}`, projectId: activeProject.id, prompt: p.traced ? `Desenho trace manual: ${p.guess}` : `Desenho manual: ${p.guess}`, mode: 'code', provider: 'Estúdio de desenho manual', imageUrl: p.dataUrl, createdAt: Date.now(), width: p.width, height: p.height, tags: ['desenho-manual', 'trace'] };
            setGallery((prev) => capGalleryItems([item, ...prev])); setHighlightedImageId(item.id); setDrawingTrace(null);
          }} />
      )}

      <WelcomeKeysModal
        open={welcomeOpen}
        onConfigureKeys={() => { markWelcomeOwnKeysDone(); setWelcomeOpen(false); setSettingsSection('connections'); setSettingsOpen(true); }}
        onContinueWithoutKeys={() => { markWelcomeOwnKeysDone(); setWelcomeOpen(false); }}
      />
      {pendingSharedGame && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3" role="dialog" aria-modal="true" aria-label="Confirmar jogo partilhado">
          <section className="w-full max-w-md rounded-3xl border border-sky-400/25 bg-[#08100c] p-5 space-y-3 shadow-2xl">
            <h2 className="text-lg font-black text-zinc-50">Abrir jogo partilhado?</h2>
            <p className="text-sm leading-relaxed text-zinc-300">Recebeste o jogo <b className="text-zinc-50">“{pendingSharedGame.name}”</b> por link. Se abrires, o teu jogo atual fica guardado como backup na Biblioteca e este entra validado/sanitizado. Nada é enviado para servidor.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="min-h-[52px] rounded-2xl bg-white/8 font-bold" onClick={() => { setPendingSharedGame(null); window.history.replaceState(null, '', window.location.pathname + window.location.search); }}>Cancelar</button>
              <button type="button" className="min-h-[52px] rounded-2xl bg-emerald-500 text-zinc-950 font-black" onClick={() => {
                try {
                  const current = loadStudio3DProject();
                  persistSavedGames(saveGameToLibrary(loadSavedGames(), current, { name: `${current.name || 'Jogo'} (backup antes de link partilhado)` }).list);
                  const clean = sanitizeStudio3DProject({ ...(pendingSharedGame.scene as object), name: pendingSharedGame.name, world: normalizeWorld3D((pendingSharedGame.world || (pendingSharedGame.scene as { world?: unknown }).world) as never), updatedAt: Date.now() } as never);
                  saveStudio3DProject(clean);
                  recordProjectMemory(clean.name, 'system', 'Jogo importado de link partilhado offline apos confirmacao; projeto anterior guardado como backup.');
                  setActiveTab('chat');
                } catch { /* link invalido: nao parte a app */ }
                setPendingSharedGame(null);
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
              }}>Abrir jogo</button>
            </div>
          </section>
        </div>
      )}
      <CharactersPanel open={charactersOpen} gallery={gallery} onClose={() => setCharactersOpen(false)} />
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
