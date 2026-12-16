# Backup do Jogo 3D — v357 (2026-12-16)

Joao decidiu remover a aba Jogo 3D e focar Conversa · Imagens · Vídeos.
Este backup guarda o estado/documentação do jogo antes da remoção (v358).

- Código do jogo NÃO foi apagado: continua dormente no repo (componentes/serviços abaixo), só saiu da navegação/fluxos. Restaurar = voltar a ligar a aba (reverter v358).
- Dados do utilizador no telemóvel (projetos/jogos guardados, lições, feedback) NÃO foram apagados.
- Cópias aqui: regras de género, base de dados de jogos, contrato de género e docs-chave v319–v357.
- Pacote de treino: `training/colab-kaggle-v355/` (146 lições/melhorias + 5 regras/base).

## Componentes preservados
- `app/src/components/Assets3DPanel.tsx`
- `app/src/components/Game3DPreview.tsx`
- `app/src/components/GameAudioPanel.tsx`
- `app/src/components/GameStudioAiPanel.tsx`
- `app/src/components/RealisticViewport.tsx`
- `app/src/components/SpriteStudioPanel.tsx`
- `app/src/components/Studio3DView.tsx`
- `app/src/components/ThreeViewport.tsx`

## Serviços preservados
- `app/src/services/aiGameValidation.ts`
- `app/src/services/auxEngine.ts`
- `app/src/services/blueprintEditor.ts`
- `app/src/services/cityLife.ts`
- `app/src/services/cleanGenreScene.ts`
- `app/src/services/deathWinLife.ts`
- `app/src/services/endlessLife.ts`
- `app/src/services/enemyPlates.ts`
- `app/src/services/fightingRounds.ts`
- `app/src/services/game3d.ts`
- `app/src/services/gameAudio.ts`
- `app/src/services/gameBlueprintEcs.ts`
- `app/src/services/gameBrains.ts`
- `app/src/services/gameCamera.ts`
- `app/src/services/gameCameraSwipe.ts`
- `app/src/services/gameChat.ts`
- `app/src/services/gameChatLogic.ts`
- `app/src/services/gameCheats.ts`
- `app/src/services/gameCodeGuard.ts`
- `app/src/services/gameControls.ts`
- `app/src/services/gameCreatorSkill.ts`
- `app/src/services/gameDataSources.ts`
- `app/src/services/gameDatabase.ts`
- `app/src/services/gameEffects.ts`
- `app/src/services/gameExport.ts`
- `app/src/services/gameGenreBases.ts`
- `app/src/services/gameHome.ts`
- `app/src/services/gameHud.ts`
- `app/src/services/gameIdeas.ts`
- `app/src/services/gameLife.ts`
- `app/src/services/gamePresentation.ts`
- `app/src/services/gameReferenceSources.ts`
- `app/src/services/gameSkill3d.ts`
- `app/src/services/gameSkins.ts`
- `app/src/services/gameSources.ts`
- `app/src/services/gameStudioAi.ts`
- `app/src/services/gameSwap.ts`
- `app/src/services/gameSystems.ts`
- `app/src/services/gameView.ts`
- `app/src/services/genreAccessories.ts`
- `app/src/services/genreContract.ts`
- `app/src/services/genreRules.ts`
- `app/src/services/horrorTower.ts`
- `app/src/services/hybridFix.ts`
- `app/src/services/mapBlueprint.ts`
- `app/src/services/savedGames.ts`
- `app/src/services/sceneBudget.ts`
- `app/src/services/sceneDocument.ts`
- `app/src/services/sceneRefine.ts`
- `app/src/services/sceneSnapshots.ts`
- `app/src/services/shareGame.ts`
- `app/src/services/spriteStudio.ts`
- `app/src/services/studio3d.ts`
- `app/src/services/studioTemplates.ts`
- `app/src/services/svgStudio.ts`
- `app/src/services/videoStudio.ts`
- `app/src/services/visualGameReferences.ts`
- `app/src/services/voxelLife.ts`
