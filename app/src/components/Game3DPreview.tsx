// preview-fullscreen-controlos-v190: página de jogo separada, tela cheia,
// controlos completos pré-definidos (teclado + toque + gamepad standard).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Expand, Gamepad2, Heart, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import { CAMERA_FOLLOW_LABEL, DEFAULT_GAME3D, ensureAnimatedPlayer, isActorCharacter, isPlayableCharacter, followCameraPitch, followCameraYaw, nextCameraFollowMode, projectGrid, projectPoint3D, projectScene, sanitizeCameraFollowMode, sanitizeGameLogic, type CameraFollowMode, type Studio3DProject } from '../services/studio3d'; // camara-segue-frente-tras-toast-v215
import { evaluateLogicRules } from '../services/gameChatLogic'; // game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218
import { particleAlpha, particleGrow, screenShake, spawnEffect, stepParticles, type EffectKind, type Particle } from '../services/gameEffects'; // efeitos-explosao-queda-particulas-v209
import { drawTexturedPolygon } from '../services/materials3d'; // texturas-materiais-animacao-realista-v191
import { actionForKey, CONTROL_PROFILES, controlProfile, controlsSummary, readGamepadActions, type GameAction } from '../services/gameControls';
import { endlessObstacles, normalizeWorld3D, terrainHeightAt, waterY, worldHalf, worldLabel, wrapLoop } from '../services/terrain3d'; // mundo-grande-terreno-ambientes-v194 mundo-infinito-loop-mapa-ia-viewport-v195
import { createRapierPropWorld, isRapierDynamicProp, type RapierPose, type RapierPropWorld } from '../services/rapierPhysics'; // rapier-kaykit-kenney-v233
import { createNavPathService, segmentCrossesObstacle, type NavBox, type NavPathService, type NavPoint } from '../services/recastNavmesh'; // memoria-semantica-recast-mapa-projeto-partilha-v238
import { collidersFromDecor, collidersFromObjects, feetY, firstSegmentHit, hasLineOfSight, makePhysicsBody, stepPhysics, type Collider3D, type PhysicsBody } from '../services/physics3d'; // soco-fisica-sem-atravessar-vida-hud-opcional-v227
import { advanceGaitPhase, footfallsBetween, genreAttackAnimation } from '../services/rigAnimation'; // andar-realista-bracos-pes-poeira-sons-v219
import { ThreeViewport } from './ThreeViewport'; // preview-threejs-personagem-mapa-realista-v212: Three.js open source também no jogo
import { loadQuality, qualityProfile } from '../services/realistic3d';
import { DAMAGE, damageHealth, healHealth, healthPercent, heartsFilled } from '../services/gameHud'; // v227 vida/HUD
import { loadShopWallet, saveShopWallet, shopEarn } from '../services/horrorTower'; // v317 moedas ganhas a jogar para a loja
import { drowningDamage, lavaDangerAt, volcanoSpot, waterInteraction, waterWarning } from '../services/environmentFx'; // sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231 // agua-fisica-lava-vulcao-gelo-poeiras-v222
import { cameraRelativeVelocity, screenInputVelocity, charSwapPhase, nextWeaponIndex, nextLoadoutIndex, loadoutForGenre, rainEnabledFor, weaponAt, WEAPONS } from '../services/gameSwap'; // v315 loadout shooter // comandos-ecra-troca-arma-personagem-chuva-v223
import { finishReload, fireAmmo, makeAmmo, nextSpectatorId, powerupActive, powerupAt, pushKillFeed, respawnReadyAt, respawnSecondsLeft, roundExpired, roundSecondsLeft, shouldEnterSpectator, startReload, teamForRole, type AmmoState, type KillFeedEntry } from '../services/gameSystems'; // modo-espectador-sistemas-tradicionais-v224
import { decideBrain } from '../services/gameBrains'; // npc-ia-local-menus-agua-controlos-v225
import { gameControlsVisible, previewTimeOfDay } from '../services/phoneTestFixes'; // v338
import { previewCameraZoom } from '../services/uxStepFixes'; // lista-ux-teste-passo-v343
import { initialPreviewZoom, PREVIEW_SKY_BACKGROUND } from '../services/mobileUx'; // ux-telemovel-ecra-pequeno-v349
import { frameDelta, physicsSubsteps } from '../services/frameFluidity'; // v356 fluidez: dt real sem câmara lenta
import { chatAlert, cleanChatText, npcChatReply, pushChatMessage, type InGameChatMessage } from '../services/gameChat'; // agua-real-todos-glb-cara-heroi-chat-opcional-v226
import { clampSwipePitchOffset, resolveSwipeCamera, swipeCameraDelta, swipeInertiaStep, swipePitch } from '../services/gameCameraSwipe';
import { ambientLifeFor, animSpeedForVelocity } from '../services/movementLife'; // v303 velocidade/vida // swipe-animais-semaforos-som-espacial-v236 ligado em todos os jogos
import { animalById, trafficShouldStop } from '../services/gameLife'; // v236 animais/semaforos/som espacial
import { CHEATS, cheatCode, cheatLayoutLabel, cheatSequence, cheatSequenceLabel, matchCheat, matchCheatSequence, sanitizeCheats, type CheatId, type CheatToken } from '../services/gameCheats'; // v245+v246
import { enemyNearAlert, enemyNearMessage, insideHouse, missionProgress, nearDoor, staminaStep, structureGroundOffset, undergroundAt } from '../services/gameHome'; // v237 casas/escadas/folego/missoes
import { vehicleById } from '../services/gameSkins'; // skins-acessorios-armas-veiculos-fontes-glb-v229
import { countdownAt, countdownEnabledFor, countdownWordFor, deathBanner, envMessageDue, type EnvTrigger } from '../services/gamePresentation'; // morte-mensagens-ambiente-contagem-publico-v232
import { defaultPerspectiveFor, findCoverSpot, perspectiveLabel, type Perspective } from '../services/gameView'; // v235
import { loadAudioProfile, playGameAudio, saveAudioProfile, startSceneAudio, stopSceneAudio, type AudioEvent } from '../services/gameAudio'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204
import { recordTestFeedback } from '../services/gameCamera';
import { carRoutePoints, pedestrianRoutePoints, stepPedestrian, stepTrafficCar } from '../services/cityLife'; // v297 cidade viva
import { loadYuka, yukaSteeringVelocity } from '../services/auxEngine'; // v297 Yuka preguiçoso // v256 feedback de cada teste
import { viewmodelPose, viewmodelState } from '../services/fpsLife'; // v298 braço+arma 1ª pessoa
import { ENDLESS_POWERUPS, endlessPowerupForRow } from '../services/genreAccessories';
import { advanceFightRound, fightRoundLabel, fightRoundWinner, newFightRoundState, type FightRoundState } from '../services/fightingRounds'; // v311 rondas luta // v300 power-ups endless + HUD arma
import { enemyPlatesFor } from '../services/enemyPlates'; // v312 placas nome+vida inimigos
import { plateScreenPos } from '../services/visualFixes'; // v327 placas visíveis ao abrir
import { crouchButtonBottomPx, layoutPlates } from '../services/framingFixes'; // v355 placas sem sobreposição, AGACHAR fora das munições
import { celebrateHop, endLifeFor, fallPose } from '../services/deathWinLife'; // v313 morte/queda/vitoria por genero
import { cleanMenuSubtitle, menuStatsFor } from '../services/flowFixes'; // v351 menu sem vazamentos
import { endlessChaserStep, endlessHitOutcome, endlessMultiplier, endlessMissionForHud, endlessSpeedAt, loadEndlessBest, newEndlessRun, saveEndlessBest, type EndlessRunState } from '../services/endlessLife'; // v318 endless runner logicas do genero

interface Runtime {
  body:PhysicsBody;dir:number;score:number;lives:number;health:number;camX:number;camY:number;camZ:number;
  collected:Set<string>;enemyDir:number;enemyOffset:number;enemyKnock:number;
  invincibleUntil:number;attackUntil:number;attackReadyAt:number;attackStartedAt:number;attackSide:number;animalSoundAt:number;trafficWarnAt:number;message:string;messageUntil:number;
  cameraYaw:number;cameraMode:CameraFollowMode;faceVx:number;faceVz:number;state:'playing'|'won'|'lost';distance:number;lane:number;hitIds:Set<string>;
  particles:Particle[];shakeAt:number;shakePower:number;wasAirborne:boolean;fallSpeed:number;trailAt:number; // v209 efeitos
  coins:number;elapsed:number;firedRules:Set<string>;timerLast:Map<string,number>;blueprintVars:Record<string,number>;blueprintLast:number;speedMul:number;jumpMul:number;gpsReached:boolean; // v218 logica
  gaitPhase:number;footSide:number; // v219 passada ligada à distância
  actors:Map<string,{x:number;z:number;vx:number;vz:number;phase:number;health:number;seed:number;dead:boolean;deadAt:number}>; // v220 NPC/inimigos
  inWater:boolean;deepWater:boolean;deepSeconds:number;lavaWarnAt:number;waterWarnAt:number; // v230 agua funda/lava
  activeId:string;weaponIndex:number;weaponSwapUntil:number;swapStart:number;pendingSwapId:string;swapApplied:boolean;faceRy:number; // v223
  spectator:boolean;spectatorId:string;freeCam:boolean;freeX:number;freeZ:number;diedAt:number;respawnAt:number;dead:boolean; // v224 espectador/respawn
  ammo:AmmoState;ammoByWeapon:Map<number,AmmoState>;feed:KillFeedEntry[];checkpoint:{x:number;z:number;label:string}|null;
  powerCollected:Map<string,number>;powerUntil:Record<string,number>;fight:FightRoundState;fightRoundStart:number;brainAttackAt:Map<string,number>;cityWp:Map<string,number>;yuka:unknown;speedUntil:number;jumpUntil:number;roundEnded:boolean;
  vehicleId:string;vehicles:Map<string,{x:number;z:number;ry:number}>; // v229 conduzir
  envLast:Map<string,number>;envLastAny:number;envCheckAt:number;deathReason:string; // v232
  fishState:'idle'|'cast'|'bite';fishBiteAt:number;fishEscapeAt:number;goalAt:number; // v283 pesca/golo
  endlessRun:EndlessRunState;stumbleSlowUntil:number;bestSaved:boolean; // v318
  doors:Map<string,boolean>;cheatsOn:Set<CheatId>;cheatCar:boolean;stamina:number;staminaMul:number;breathAt:number;enemyAlertAt:number;talked:Set<string>;defeated:number;missionDone:Set<string>;missionLabel:string;inHouse:boolean;underground:boolean; // v237
}

export function Game3DPreview({ project: projectIn, gallery, onClose }: {
  project: Studio3DProject; gallery: GalleryItem[]; onClose: () => void;
}) {
  const project = ensureAnimatedPlayer(projectIn); // v220 jogador animado por omissão
  const game = { ...DEFAULT_GAME3D, ...(project.game || {}) };
  const logic = sanitizeGameLogic(game.logic); // v218 moedas/menu/GPS/minimapa/regras
  const bpRel = logic.blueprint?.relevant || {}; // v253 so sistemas deste jogo
  const weaponsOn = (bpRel.weapons===true || logic.systems.ammoEnabled || logic.systems.inventoryEnabled) && !['fishing','platform','sports'].includes(String(logic.blueprint?.genre||game.controlProfile||'')); // v347 pesca/plataformas/futebol sem armas herdadas
  // v315 HUD por zonas: loadout real do género, hotbar só sandbox, minimapa só onde pertence
  const hudGenre = logic.blueprint?.genre || game.controlProfile || '';
  const loadout = loadoutForGenre(hudGenre, logic.blueprint?.sceneKind || '');
  const loadoutRef = useRef(loadout); loadoutRef.current = loadout;
  const hotbarOn = weaponsOn && logic.systems.inventoryEnabled && (hudGenre==='sandbox' || String(logic.blueprint?.sceneKind||'').startsWith('sandbox'));
  const minimapOn = logic.minimapEnabled && (logic.gpsEnabled || ['racing','city'].includes(hudGenre));
  const ammoCfgFor = (idx:number) => { const w=weaponAt(idx); return w.magazine>0 ? {...logic.systems, magazineSize:w.magazine, reserveAmmo:w.reserve, reloadSeconds:w.reloadSeconds||logic.systems.reloadSeconds} : logic.systems; };
  const ammoCfgRef = useRef(ammoCfgFor); ammoCfgRef.current = ammoCfgFor;
  const hybridShooter = logic.blueprint?.sceneKind==='endless-metro-shooter'; const gameLabel = hybridShooter ? 'Metro Infinito: Tiros · híbrido Subway + shooter' : (logic.blueprint?.title || project.name); // v262 etiqueta híbrida visível
  const perspectiveOn = !!logic.blueprint && ['fps','survival'].includes(logic.blueprint.genre); const coverOn = logic.coverEnabled===true && (!logic.blueprint || bpRel.cover===true); // v273 só género/pedido
  const rainOnRelevant = !!logic.blueprint && (logic.blueprint.systems||[]).some((x:any)=>x.id==='clima'); // v273 chuva só se o jogo a tem
  const player = project.objects.find((o) => o.role === 'player' && o.visible)
    || project.objects.find((o) => (o.kind === 'character' || o.kind === 'ball' || o.kind === 'sprite' || o.kind === 'glb') && o.visible); // v280 GLB animado e o jogador
  const imageById = useMemo(() => new Map(gallery.map((g) => [g.id, g.imageUrl])), [gallery]);
  const rootRef = useRef<HTMLDivElement|null>(null);
  const canvasRef = useRef<HTMLCanvasElement|null>(null);
  const actionsRef = useRef(new Set<GameAction>());
  const pressedRef = useRef(new Set<GameAction>());
  const imageCacheRef = useRef(new Map<string,HTMLImageElement>());
  const pausedRef = useRef(false);
  const [profileId,setProfileId]=useState(()=>logic.blueprint?.sceneKind==='fishing'?'fishing':String(logic.blueprint?.sceneKind||'').startsWith('endless-metro')?'endless':logic.blueprint?.genre||game.controlProfile||'platform'); // v274 cena manda: pesca=controlos pesca, metro=endless
  const profile=controlProfile(profileId);
  const swipeCameraOn=resolveSwipeCamera(logic.swipeCamera,profileId); // v236 ligado em TODOS os jogos, so desliga a pedido
  const profileRef=useRef(profile); profileRef.current=profile;
  const [paused,setPaused]=useState(false);
  const [showControls,setShowControls]=useState(false); const [showMore,setShowMore]=useState(false); // v273 HUD limpo: secundários atrás de ⋯
  const [padName,setPadName]=useState('');
  const [isFullscreen,setIsFullscreen]=useState(false);
  const [hud,setHud]=useState({score:0,lives:game.lives,health:logic.hud.healthMax,state:'playing' as Runtime['state'],message:'',distance:0,coins:0,px:0,pz:0,collected:[] as string[],actors:{} as Record<string,{x:number;z:number;dead:boolean;health:number}>,spectator:false,spectatorId:'',spectatorName:'',freeCam:false,dead:false,respawnLeft:0,ammo:logic.systems.magazineSize,reserve:logic.systems.reserveAmmo,reloading:false,feed:[] as KillFeedEntry[],deathReason:'',roundLeft:logic.systems.roundTimerSeconds,checkpoint:'',camYaw:logic.blueprint?.camera?.yaw??game.cameraYaw??0,camPitch:logic.blueprint?.camera?.pitch??game.cameraPitch??24,camZoom:logic.blueprint?.camera?.zoom??game.cameraZoom??1.35,camX:0,camY:0,camZ:0,stamina:100,missionLabel:'',vars:{...logic.variables} as Record<string,number>,vm:'idle',power:'',endlessChip:'',endlessMission:''});
  const [menuOpen,setMenuOpen]=useState(logic.menuEnabled); const menuOpenRef=useRef(logic.menuEnabled); // v218 menu inicial
  const setMenu=(v:boolean)=>{menuOpenRef.current=v;setMenuOpen(v);};
  const [runId,setRunId]=useState(0);
  // v232 contagem 3-2-1 (luta/corrida/desporto ou pedido) + banner de morte
  const pres=logic.presentation; const endLife={...endLifeFor(profileId,logic.blueprint?.genre||''),drama:pres.deathDrama||1}; // v313 const countdownOn=countdownEnabledFor(pres,profileId);
  const [countLabel,setCountLabel]=useState(''); const countingRef=useRef(false);
  const beginCountdown=useCallback(()=>{ if(!countdownEnabledFor(logic.presentation,profileId)){countingRef.current=false;setCountLabel('');return;}
    countingRef.current=true; const word=countdownWordFor(logic.presentation,profileId); const t0=performance.now(); let last='';
    const tick=()=>{const label=countdownAt(performance.now()-t0,word);
      if(label!==last){last=label||'';setCountLabel(label||'');
        if(label&&/^\d$/.test(label))playGameAudio(audioProfileRef.current,'count');
        if(label===word){playGameAudio(audioProfileRef.current,'go');if(logic.presentation.crowdSounds){playGameAudio(audioProfileRef.current,'cheer');playGameAudio(audioProfileRef.current,'clap');}}}
      if(label!==null)window.setTimeout(tick,60); else countingRef.current=false;};
    tick(); },[logic.presentation,profileId]);
  const [deathShown,setDeathShown]=useState(false);
  const [audioOn,setAudioOn]=useState(()=>loadAudioProfile(project).enabled); // v204
  const [threeFailed,setThreeFailed]=useState(false); // v212 reserva canvas
  const candidates=project.objects.filter(isPlayableCharacter); // v228 trocaveis sem GLB (GLB so NPC/inimigo)
  const [activeId,setActiveId]=useState(player?.id||''); const activeIdRef=useRef(player?.id||'');
  const [weaponIndex,setWeaponIndex]=useState(logic.weaponIndex??(profileId==='fps'||logic.systems.ammoEnabled?3:0)); // v261 pistola; v300 arma escolhida pelo chat
  const [perspective,setPerspective]=useState<Perspective>(logic.perspective||defaultPerspectiveFor(profileId)); const perspectiveRef=useRef(perspective); perspectiveRef.current=perspective; const coverRequestRef=useRef(false); const [inCover,setInCover]=useState(false); const inCoverRef=useRef(false); // v235
  const [rainOn,setRainOn]=useState(()=>rainEnabledFor(normalizeWorld3D(project.world).weather,normalizeWorld3D(project.world).environment));
  const switchRequestRef=useRef(''); const weaponRequestRef=useRef(false); const weaponIndexRequestRef=useRef(-1); const spectatorRequestRef=useRef(0); const reloadRequestRef=useRef(false); const respawnRequestRef=useRef(false); const [showScoreboard,setShowScoreboard]=useState(false); const [menuTab,setMenuTab]=useState<'main'|'shop'|'settings'>('main'); const shopRequestRef=useRef(''); const cheatRequestRef=useRef<CheatId|''>(''); const cheatBufferRef=useRef<CheatToken[]>([]); const cheatBufferAtRef=useRef(0); // v246 sequencia
  const [cheatsOpen,setCheatsOpen]=useState(false); const [cheatDraft,setCheatDraft]=useState(''); const [cheatsOnUi,setCheatsOnUi]=useState<CheatId[]>(sanitizeCheats(logic.cheats).active||[]); const [shopNote,setShopNote]=useState(''); // v225 menus/shop/settings
  const rainOnRef=useRef(rainOn); rainOnRef.current=rainOn;
  // v228 camara por deslize do dedo: deltas consumidos pelo loop do jogo
  const swipeRef=useRef({pointerId:-1,x:0,y:0,sx:0,sy:0,fired:false,yawDelta:0,pitchOffset:0,manualUntil:0,vel:0}); // v236 inercia · v318 deslize endless
  const swipeHandlers={
    onPointerDown:(e:React.PointerEvent)=>{if(menuOpenRef.current||pausedRef.current)return;startAudio();
      swipeRef.current.pointerId=e.pointerId;swipeRef.current.x=e.clientX;swipeRef.current.y=e.clientY;swipeRef.current.sx=e.clientX;swipeRef.current.sy=e.clientY;swipeRef.current.fired=false;
      try{(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);}catch{/* ok */}},
    onPointerMove:(e:React.PointerEvent)=>{const sw=swipeRef.current;if(sw.pointerId!==e.pointerId)return;
      // v318 endless: deslizar = mudar de faixa/saltar/rolar (natural ao dedo), não rodar câmara
      if(profileId==='endless'&&!sw.fired){const dx=e.clientX-sw.sx,dy=e.clientY-sw.sy;
        if(Math.max(Math.abs(dx),Math.abs(dy))>28){sw.fired=true;
          if(Math.abs(dx)>Math.abs(dy))pressedRef.current.add(dx>0?'right':'left');
          else if(dy<0)pressedRef.current.add('jump');
          else{actionsRef.current.add('crouch');window.setTimeout(()=>actionsRef.current.delete('crouch'),650);}}
        sw.x=e.clientX;sw.y=e.clientY;return;}
      const d=swipeCameraDelta(e.clientX-sw.x,e.clientY-sw.y);sw.x=e.clientX;sw.y=e.clientY;
      sw.yawDelta+=d.yawDelta;sw.vel=d.yawDelta*22;sw.pitchOffset=clampSwipePitchOffset(sw.pitchOffset+d.pitchDelta);
      sw.manualUntil=performance.now()+2600;}, // camara manual nao luta com o follow
    onPointerUp:(e:React.PointerEvent)=>{if(swipeRef.current.pointerId===e.pointerId)swipeRef.current.pointerId=-1;},
    onPointerCancel:(e:React.PointerEvent)=>{if(swipeRef.current.pointerId===e.pointerId)swipeRef.current.pointerId=-1;},
    onContextMenu:(e:React.MouseEvent)=>e.preventDefault(),
  };
  // v226 chat no jogo OPCIONAL: estado existe sempre, UI so se logic.chatEnabled
  const [feedbackOpen,setFeedbackOpen]=useState(false); const [feedbackNote,setFeedbackNote]=useState(''); const [feedbackDone,setFeedbackDone]=useState(''); // v256
  const [chatOpen,setChatOpen]=useState(false);
  const [chatDraft,setChatDraft]=useState('');
  const [chatMessages,setChatMessages]=useState<InGameChatMessage[]>([]);
  const chatAlertAtRef=useRef(new Map<string,number>());
  const pushChat=useCallback((author:string,text:string,kind:InGameChatMessage['kind'])=>{
    setChatMessages(prev=>pushChatMessage(prev,author,text,kind,Date.now()));
  },[]);
  const sendChat=useCallback(()=>{
    const text=cleanChatText(chatDraft); if(!text||!logic.chatEnabled)return;
    setChatDraft(''); pushChat(player?.name||'Jogador',text,'player');
    const actors=project.objects.filter(o=>o.visible&&o.id!==activeIdRef.current&&(o.role==='npc'||o.role==='enemy'||isPlayableCharacter(o)));
    const nearest=actors.sort((a,b)=>{
      const da=Math.hypot((hud.actors[a.id]?.x??a.x)-hud.px,(hud.actors[a.id]?.z??(a.z||0))-hud.pz);
      const db=Math.hypot((hud.actors[b.id]?.x??b.x)-hud.px,(hud.actors[b.id]?.z??(b.z||0))-hud.pz);
      return da-db;})[0];
    window.setTimeout(()=>{
      if(nearest)pushChat(nearest.name,npcChatReply({name:nearest.name,role:nearest.role||'npc',objective:nearest.objective,dialogue:nearest.dialogue},text,game.objective),nearest.role==='enemy'?'enemy':'npc');
      else pushChat('Sistema','Sem NPC/inimigos neste jogo para responder. Adiciona um NPC ou guarda no Estúdio/chat.','system');
    },450);
  },[chatDraft,logic.chatEnabled,player?.name,pushChat,project.objects,hud.actors,hud.px,hud.pz,game.objective]);
  const runtimeProjectRef=useRef<Studio3DProject|null>(project);
  const runtimeCameraRef=useRef<{yaw:number;pitch:number;zoom:number;firstPerson?:boolean}|null>({yaw:logic.blueprint?.camera?.yaw??game.cameraYaw??0,pitch:logic.perspective==='first'?0:(logic.blueprint?.camera?.pitch??game.cameraPitch??24),zoom:logic.perspective==='first'?0.22:(logic.blueprint?.camera?.zoom??game.cameraZoom??1.35),firstPerson:logic.perspective==='first'}); // v257 sem cache camara antiga
  const runtimeFrameRef=useRef(0);
  const threeActive=!threeFailed; const threeActiveRef=useRef(true); threeActiveRef.current=threeActive;
  const audioProfileRef=useRef(loadAudioProfile(project));
  const audioStartedRef=useRef(false);
  const startAudio=useCallback(()=>{ if(audioStartedRef.current||!audioProfileRef.current.enabled)return; audioStartedRef.current=true; startSceneAudio(audioProfileRef.current); },[]);
  const sfx=useCallback((event:AudioEvent)=>{ startAudio(); playGameAudio(audioProfileRef.current,event); },[startAudio]);

  const restart=useCallback(()=>{feedbackPausedRef.current=false;setFeedbackOpen(false);setPaused(false);pausedRef.current=false;menuOpenRef.current=false;setMenuOpen(false);setHud({score:0,lives:game.lives,health:logic.hud.healthMax,state:'playing',message:'',distance:0,coins:0,px:0,pz:0,collected:[],actors:{},spectator:false,spectatorId:'',spectatorName:'',freeCam:false,dead:false,respawnLeft:0,ammo:logic.systems.magazineSize,reserve:logic.systems.reserveAmmo,reloading:false,feed:[],deathReason:'',roundLeft:logic.systems.roundTimerSeconds,checkpoint:'',camYaw:logic.blueprint?.camera?.yaw??game.cameraYaw??0,camPitch:logic.blueprint?.camera?.pitch??game.cameraPitch??24,camZoom:logic.blueprint?.camera?.zoom??game.cameraZoom??1.35,camX:0,camY:0,camZ:0,stamina:100,missionLabel:'',vars:{...logic.variables},vm:'idle',power:'',endlessChip:'',endlessMission:''});setRunId(v=>v+1);beginCountdown();},[game.lives,beginCountdown]);
  const togglePause=useCallback(()=>{setPaused(p=>{pausedRef.current=!p;return !p;});},[]);
  const feedbackPausedRef=useRef(false); // v261 feedback pausa o jogo
  const toggleFeedback=useCallback((open?:boolean)=>{setFeedbackOpen(prev=>{const next=open??!prev;
    if(next&&!prev&&!pausedRef.current&&!menuOpenRef.current){feedbackPausedRef.current=true;pausedRef.current=true;setPaused(true);}
    if(!next&&prev&&feedbackPausedRef.current){feedbackPausedRef.current=false;pausedRef.current=false;setPaused(false);}
    return next;});},[]);
  const enterFullscreen=useCallback(async()=>{
    try{
      if(!document.fullscreenElement) await rootRef.current?.requestFullscreen();
      const orientation=screen.orientation as ScreenOrientation & {lock?:(o:string)=>Promise<void>};
      await orientation.lock?.('landscape').catch(()=>undefined);
    }catch{/* Android pode exigir toque; a página já ocupa todo o ecrã */}
  },[]);
  useEffect(()=>{void enterFullscreen();
    const onFs=()=>setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange',onFs);
    return()=>{document.removeEventListener('fullscreenchange',onFs);
      if(document.fullscreenElement)void document.exitFullscreen().catch(()=>undefined);};
  },[enterFullscreen]);
  useEffect(()=>{try{localStorage.setItem('sm_control_profile_v190',profileId);}catch{/* privado */}},[profileId]);
  useEffect(()=>()=>stopSceneAudio(),[]); // v204 para música/ambiente ao sair
  // v232 banner de morte aparece e sai sozinho (~2,8s), nunca tapa o ecra
  useEffect(()=>{ if(hud.dead||hud.state==='lost'){setDeathShown(true);const id=window.setTimeout(()=>setDeathShown(false),2800);return()=>window.clearTimeout(id);} setDeathShown(false); },[hud.dead,hud.state]);
  // v232 sem menu inicial: contagem comeca ao abrir (so generos com contagem)
  useEffect(()=>{ if(!logic.menuEnabled)beginCountdown(); // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  useEffect(()=>{
    const press=(action:GameAction|null,down:boolean)=>{
      if(!action)return;
      if(down){if(!actionsRef.current.has(action))pressedRef.current.add(action);actionsRef.current.add(action);}
      else actionsRef.current.delete(action);
      if(down&&action==='pause')togglePause();
      if(down&&action==='restart')restart();
    };
    const down=(e:KeyboardEvent)=>{if((e.target as HTMLElement)?.closest?.('input,textarea,select'))return;startAudio();const a=actionForKey(profileRef.current,e.key);
      if(a){e.preventDefault();press(a,true);} if(e.key==='Escape'&&!document.fullscreenElement)onClose();};
    const up=(e:KeyboardEvent)=>press(actionForKey(profileRef.current,e.key),false);
    const connected=(e:GamepadEvent)=>setPadName(e.gamepad.id.slice(0,42));
    const disconnected=()=>setPadName('');
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    window.addEventListener('gamepadconnected',connected);window.addEventListener('gamepaddisconnected',disconnected);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
      window.removeEventListener('gamepadconnected',connected);window.removeEventListener('gamepaddisconnected',disconnected);};
  },[onClose,restart,togglePause,startAudio]);

  useEffect(()=>{
    const canvas=canvasRef.current,ctx=canvas?.getContext('2d');
    if(!canvas||!ctx||!player)return;
    const resize=()=>{const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
      const scale=Math.min(2,window.devicePixelRatio||1,1920/r.width,1400/r.height);
      canvas.width=Math.max(2,Math.round(r.width*scale));canvas.height=Math.max(2,Math.round(r.height*scale));};
    resize();window.addEventListener('resize',resize);
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;ro?.observe(canvas);
    const world=normalizeWorld3D(project.world);const half=Math.max(4,worldHalf(world)-0.6);
    const groundAt=(x:number,z:number)=>terrainHeightAt(world,x,z)+structureGroundOffset(project.objects,x,z); // v237 escadas/buraco: chao desce degrau/rampa, pes seguem
    const groundY=groundAt(player.x,player.z||0);
    const decorColliders:Collider3D[]=world.mode==='endless'?[]:collidersFromDecor(world,qualityProfile(loadQuality()).trees,String(logic.blueprint?.sceneKind||'')); // v227 arvores/predios/rochas solidos
    const collidersRef={current:decorColliders};
    const halfHeight=player.kind==='ball'?0.55:player.kind==='sprite'||player.kind==='character'||player.kind==='glb'?0.95:0.6;
    const rt:Runtime={body:makePhysicsBody(player.x,groundY,player.z||0,0.34,halfHeight),dir:1,score:0,lives:game.lives,health:logic.hud.healthMax,
      camX:player.x,camY:groundY+0.8,camZ:player.z||0,
      collected:new Set(),enemyDir:1,enemyOffset:0,enemyKnock:0,actors:new Map(),invincibleUntil:(profileId==='fps'||profileId==='survival'||hybridShooter)?performance.now()+3500:0,attackUntil:0,attackStartedAt:0,attackSide:0,animalSoundAt:0,trafficWarnAt:0,
      attackReadyAt:0,message:'',messageUntil:0,cameraYaw:game.cameraYaw??0,cameraMode:sanitizeCameraFollowMode(game.cameraFollowMode),faceVx:0,faceVz:-1,state:'playing',distance:0,lane:0,hitIds:new Set(),particles:[],shakeAt:-9999,shakePower:0,wasAirborne:false,fallSpeed:0,trailAt:0,coins:0,elapsed:0,firedRules:new Set(),timerLast:new Map(),blueprintVars:{...((profileId==='sports'||profileId==='sandbox-sports'||profileId==='sandbox-sports-shooter')?{golos:0}:{}),...(profileId==='fishing'?{peixes:0}:{}),...logic.variables},blueprintLast:0,speedMul:1,jumpMul:1,gpsReached:false,gaitPhase:0,footSide:0,inWater:false,deepWater:false,deepSeconds:0,lavaWarnAt:0,waterWarnAt:0,activeId:player.id,weaponIndex:logic.weaponIndex??(profileId==='fps'||logic.systems.ammoEnabled?3:0),weaponSwapUntil:0,swapStart:0,pendingSwapId:'',swapApplied:false,faceRy:180,spectator:false,spectatorId:'',freeCam:false,freeX:player.x,freeZ:player.z||0,diedAt:0,respawnAt:0,dead:false,ammo:makeAmmo(ammoCfgRef.current(logic.weaponIndex??3)),ammoByWeapon:new Map(),feed:[],checkpoint:null,powerCollected:new Map(),powerUntil:{},fight:newFightRoundState(),fightRoundStart:0,brainAttackAt:new Map(),cityWp:new Map(),yuka:null,speedUntil:0,jumpUntil:0,roundEnded:false,vehicleId:'',vehicles:new Map(project.objects.filter(o=>o.kind==='vehicle').map(o=>[o.id,{x:o.x,z:o.z||0,ry:o.ry||0}])),envLast:new Map(),envLastAny:-99999,envCheckAt:0,deathReason:'',doors:new Map(project.objects.filter(o=>o.kind==='house').map(o=>[o.id,o.doorOpen===true])),stamina:100,staminaMul:1,breathAt:0,enemyAlertAt:-99999,talked:new Set(),defeated:0,missionDone:new Set(),missionLabel:'',inHouse:false,underground:false,cheatsOn:new Set(sanitizeCheats(logic.cheats).active||[]),cheatCar:false,fishState:'idle',fishBiteAt:0,fishEscapeAt:0,goalAt:0,endlessRun:newEndlessRun(),stumbleSlowUntil:0,bestSaved:false}; // v318 // v237+v245

    // v220 spawn NPC/inimigos: fixo no ponto marcado ou aleatório no raio,
    // nunca em cima do jogador; cada um com posição/comportamento próprios.
    for(const o of project.objects.filter(a=>isActorCharacter(a)||a.id===player.id)){ // v228 GLB NPC/inimigo com ator/cerebro, sem ser jogador
      let ax=o.x,az=o.z||0;
      if(o.spawnMode==='random'){const r=Math.max(1,o.spawnRadius??5);const ang=Math.random()*Math.PI*2;const dist=r*(0.35+Math.random()*0.65);ax+=Math.cos(ang)*dist;az+=Math.sin(ang)*dist;
        if(Math.hypot(ax-player.x,az-(player.z||0))<2.6){ax=player.x+3.2;az=(player.z||0)-2.4;}}
      // v283 spawn shooter seguro tambem em cenas guardadas: inimigo de
      // combate nunca nasce a menos de 8m do jogador.
      if(o.role==='enemy'&&(profileId==='fps'||profileId==='survival'||hybridShooter)){
        const dx=ax-player.x,dz=az-(player.z||0),d=Math.hypot(dx,dz);
        if(d<8){const ux=d>0.01?dx/d:0,uz=d>0.01?dz/d:-1;ax=player.x+ux*8.5;az=(player.z||0)+uz*8.5;}
        rt.brainAttackAt.set(o.id,performance.now()+2500); // primeiro tiro com tempo de reacao
      }
      rt.actors.set(o.id,{x:ax,z:az,vx:0,vz:0,phase:Math.random()*6,health:o.actorHealth??3,seed:Math.random()*100,dead:false,deadAt:0});
    }
    // rapier-kaykit-kenney-v233: props dinamicos Rapier (lazy WASM); se
    // falhar, jogo continua com controlador proprio sem props dinamicos.
    let rapier:RapierPropWorld|null=null;let rapierPoses=new Map<string,RapierPose>();let rapierDisposed=false;
    if(world.mode!=='endless')createRapierPropWorld(project.objects,
      [...collidersFromObjects(project.objects.filter(o=>o.id!==player.id&&o.role!=='item'&&!isRapierDynamicProp(o)),groundAt,{}),...decorColliders],
      groundAt,half,game.gravity).then(sim=>{if(rapierDisposed)sim.free();else rapier=sim;}).catch(()=>{rapier=null;});
    // v238 Recast navmesh (lazy WASM) + fallback A*: NPC/inimigos/animais
    // contornam casas/arvores/paredes; cerebros mantem objetivo/ataque.
    let nav:NavPathService|null=null;let navDisposed=false;
    const navObstacles:NavBox[]=[...collidersFromObjects(project.objects.filter(o=>o.visible&&o.role!=='item'&&!isActorCharacter(o)&&o.kind!=='plane'&&o.kind!=='stairs'&&o.kind!=='hole'),groundAt,{}),...decorColliders]
      .map(c=>({x:(c.minX+c.maxX)/2,z:(c.minZ+c.maxZ)/2,halfX:Math.max(0.25,(c.maxX-c.minX)/2),halfZ:Math.max(0.25,(c.maxZ-c.minZ)/2),y:c.bottom,height:Math.max(1.2,c.top-c.bottom)}));
    if(world.mode!=='endless')void createNavPathService({halfExtent:half,heightAt:(x,z)=>terrainHeightAt(world,x,z),obstacles:navObstacles})
      .then(svc=>{if(navDisposed)svc.dispose();else nav=svc;}).catch(()=>{nav=null;});
    const navPaths=new Map<string,{points:NavPoint[];idx:number;at:number;tx:number;tz:number}>();
    let raf=0,last=performance.now(),frame=0,padPrev=new Set<GameAction>();
    const imageFor=(url:string)=>{let img=imageCacheRef.current.get(url);
      if(!img){img=new Image();img.src=url;imageCacheRef.current.set(url,img);}return img;};
    const say=(message:string,now:number)=>{rt.message=message;rt.messageUntil=now+2200;};
    // efeitos-explosao-queda-particulas-v209: explosão/queda/faíscas/confete
    const fx=(kind:EffectKind,x:number,y:number,z:number,intensity=1,dirX=rt.dir)=>{
      rt.particles=[...rt.particles,...spawnEffect(kind,x,y,z,{intensity,floorY:groundAt(x,z),dirX,seed:Math.floor(performance.now())+rt.particles.length})].slice(-80); // v299 teto baixo de particulas pontuais
    };
    const shake=(power:number)=>{rt.shakeAt=performance.now();rt.shakePower=power;};

    // v224 sistemas tradicionais: espectador/respawn/checkpoint/kill feed
    const feed=(text:string,now:number)=>{ if(logic.systems.killFeedEnabled) rt.feed=pushKillFeed(rt.feed,text,now); };
    const spectatorTargets=()=>project.objects.filter(o=>o.visible&&(o.role==='npc'||o.role==='enemy')&&!rt.actors.get(o.id)?.dead).map(o=>o.id);
    const enterSpectator=(now:number,reason:string)=>{
      if(!logic.systems.spectatorEnabled){ if(rt.dead)rt.state='lost'; return; }
      rt.spectator=true; rt.freeCam=false;
      if(!spectatorTargets().includes(rt.spectatorId)) rt.spectatorId=nextSpectatorId(spectatorTargets(),'',1);
      const target=project.objects.find(o=>o.id===rt.spectatorId);
      say(target?`👁️ Espectador — a ver ${target.name} (◀ ▶ troca)`:'👁️ Espectador — câmara livre (D-pad move)',now);
      feed(`👁️ ${reason}`,now); playGameAudio(audioProfileRef.current,'ui');
    };
    const respawnPlayer=(now:number)=>{
      const at=logic.systems.checkpointEnabled&&rt.checkpoint?rt.checkpoint:{x:player.x,z:player.z||0,label:'spawn'};
      rt.body.x=at.x; rt.body.z=at.z; rt.body.y=groundAt(at.x,at.z)+halfHeight;
      rt.body.vx=0; rt.body.vz=0; rt.body.vy=0; rt.body.grounded=true;
      rt.lives=Math.max(1,game.lives); rt.health=logic.hud.healthMax; rt.dead=false; rt.spectator=false; rt.freeCam=false; rt.state='playing';
      rt.invincibleUntil=now+1800; rt.ammo=makeAmmo(ammoCfgRef.current(rt.weaponIndex)); rt.ammoByWeapon.clear();
      rt.camX=rt.body.x; rt.camZ=rt.body.z; rt.camY=rt.body.y;
      say(`♻️ Renasceu em ${at.label}`,now); feed(`♻️ Jogador renasceu (${at.label})`,now);
      playGameAudio(audioProfileRef.current,'win'); fx('confetti',rt.body.x,rt.body.y+0.8,rt.body.z,1);
    };
    const handleDeath=(now:number,reason='Jogador morreu')=>{
      if(profileId==='sports'||profileId==='fishing'||profileId==='puzzle'||profileId==='fighting')return; // v282+v311 luta: KO decide a ronda, não morte genérica
      if(rt.dead)return; rt.dead=true; rt.diedAt=now; rt.respawnAt=respawnReadyAt(now,logic.systems);
      rt.deathReason=reason; feed(`💀 ${reason}`,now); fireLogic('death',now); playGameAudio(audioProfileRef.current,'death'); if(logic.presentation.crowdSounds)playGameAudio(audioProfileRef.current,'boo'); shake(1);
      if(shouldEnterSpectator(rt.lives,logic.systems)) enterSpectator(now,reason);
      else rt.state='lost';
    };
    // v227 vida em pontos (estilo GTA): dano tira pontos, 0 morre.
    const syncLives=()=>{rt.lives=rt.health<=0?0:Math.max(1,Math.ceil(rt.health/logic.hud.healthMax*Math.max(1,game.lives)));};
    const hurt=(amount:number,now:number,reason:string)=>{ if(profileId==='sports'||profileId==='fishing'||profileId==='puzzle')return; // v282 sem dano/morte herdados
      if(rt.dead||rt.cheatsOn.has('god'))return; // v245 vida infinita
      rt.health=damageHealth(rt.health,amount); syncLives();
      if(rt.health<=0&&profileId!=='fighting')handleDeath(now,reason); }; // v311 KO da ronda trata abaixo
    const heal=(amount:number)=>{ rt.health=healHealth(rt.health,amount,logic.hud.healthMax); syncLives(); };
    // v218 logica ilimitada: regras do projeto disparam nos eventos reais
    const fireLogic=(trigger:Parameters<typeof evaluateLogicRules>[1],now:number)=>{
      // v252 sistemas ECS criados do zero avancam nos eventos reais
      for(const sys of logic.blueprint?.systems||[]){ if(sys.trigger===trigger){ rt.blueprintVars[sys.variable]=(rt.blueprintVars[sys.variable]||0)+sys.delta; if(sys.created) say(`🧩 ${sys.name}: ${sys.variable}=${Math.round(rt.blueprintVars[sys.variable])}`,now); } }
      for(const fxRule of evaluateLogicRules(logic.rules,trigger,{score:rt.score,coins:rt.coins,lives:rt.lives,elapsed:rt.elapsed},rt.firedRules)){
        if(fxRule.action==='score')rt.score+=fxRule.value;
        else if(fxRule.action==='coins')rt.coins+=fxRule.value;
        else if(fxRule.action==='lives'){if(fxRule.value<0)hurt(Math.abs(fxRule.value)/Math.max(1,game.lives)*logic.hud.healthMax,now,'Sem vidas');else heal(fxRule.value/Math.max(1,game.lives)*logic.hud.healthMax);}
        else if(fxRule.action==='win')rt.state='won';
        else if(fxRule.action==='lose')rt.state='lost';
        else if(fxRule.action==='speed')rt.speedMul=Math.max(0.3,Math.min(3,fxRule.value||1.4));
        else if(fxRule.action==='jump')rt.jumpMul=Math.max(0.4,Math.min(3,fxRule.value||1.35));
        else if(fxRule.action==='teleport-spawn'){rt.body.x=player.x;rt.body.z=player.z||0;rt.body.y=groundAt(player.x,player.z||0)+halfHeight;rt.body.vx=0;rt.body.vz=0;}
        else if(fxRule.action==='effect')fx('confetti',rt.body.x,rt.body.y+0.8,rt.body.z,1.2);
        else if(fxRule.action==='spectator')enterSpectator(now,'Regra: modo espectador');
        else if(fxRule.action==='respawn')respawnPlayer(now);
        else if(fxRule.action==='ammo'){rt.ammo={...rt.ammo,reserve:rt.ammo.reserve+Math.max(1,fxRule.value||12)};}
        else if(fxRule.action==='health'){heal(Math.max(10,(fxRule.value||1)*10));}
        if(fxRule.message)say(fxRule.message,now);
      }
    };
    let logicStarted=false;

    const loop=(now:number)=>{
      const dt=frameDelta((now-last)/1000);last=now;frame+=1; // v356 delta real (teto anti-espiral 0,1s), nunca câmara lenta a FPS baixo
      const W=canvas.width,H=canvas.height;
      // Gamepad standard: analógico/D-pad + A/B/X/Y/LT/RT/RB/Start/Back.
      const pads=navigator.getGamepads?.()||[];const pad=[...pads].find(Boolean)||null;
      const padActions=readGamepadActions(pad,profileId); // v292 RT disparar no triplo
      if(pad&&!padName)setPadName(pad.id.slice(0,42));
      for(const a of padActions)if(!padPrev.has(a)){pressedRef.current.add(a);
        if(a==='pause')togglePause();if(a==='restart')restart();}
      padPrev=padActions;
      const active=new Set([...actionsRef.current,...padActions]);
      const pressed=new Set(pressedRef.current);pressedRef.current.clear();
      // v246 cheat por sequencia: toque/teclado/gamepad entram pelo mesmo
      // caminho (pressed), conforme layout guardado; janela 2,5s entre botoes.
      if(sanitizeCheats(logic.cheats).enabled&&pressed.size){
        const tokenFor=(a:GameAction):CheatToken|null=>a==='up'||a==='down'||a==='left'||a==='right'||a==='jump'||a==='attack'||a==='interact'||a==='crouch'||a==='run'||a==='weapon'||a==='camera'?a:null;
        for(const a of pressed){const tok=tokenFor(a);if(!tok)continue;
          if(now-cheatBufferAtRef.current>2500)cheatBufferRef.current=[];
          cheatBufferAtRef.current=now;cheatBufferRef.current=[...cheatBufferRef.current,tok].slice(-10);
          const hit=matchCheatSequence(sanitizeCheats(logic.cheats),cheatBufferRef.current);
          if(hit){cheatRequestRef.current=hit;cheatBufferRef.current=[];break;}}
      }
      if(cheatRequestRef.current){const cid=cheatRequestRef.current;cheatRequestRef.current='';
        if(cid==='god'||cid==='speed'||cid==='jump'){rt.cheatsOn.has(cid)?rt.cheatsOn.delete(cid):rt.cheatsOn.add(cid);
          if(cid==='speed')rt.speedMul=rt.cheatsOn.has(cid)?1.8:1; if(cid==='jump')rt.jumpMul=rt.cheatsOn.has(cid)?1.7:1;}
        else rt.cheatsOn.add(cid);
        if(cid==='health')heal(logic.hud.healthMax);
        if(cid==='money'){rt.coins+=500;rt.score+=500;}
        if(cid==='ammo'){rt.ammo={magazine:ammoCfgRef.current(rt.weaponIndex).magazineSize,reserve:Math.max(rt.ammo.reserve,ammoCfgRef.current(rt.weaponIndex).reserveAmmo),reloadingUntil:0};}
        if(cid==='car'){rt.cheatCar=true;const existing=project.objects.find(o=>o.kind==='vehicle');if(existing){rt.vehicles.set(existing.id,{x:rt.body.x+2.2,z:rt.body.z,ry:rt.faceRy});}}
        const def=CHEATS.find(c=>c.id===cid);say(`🎮 Cheat ${def?.icon||''} ${def?.label||cid} ${rt.cheatsOn.has(cid)?'ON':'OFF'}`,now);playGameAudio(audioProfileRef.current,'coin');fx('confetti',rt.body.x,rt.body.y+0.8,rt.body.z,0.8);
        setCheatsOnUi([...rt.cheatsOn]);setHud(prev=>({...prev,coins:rt.coins,health:rt.health,lives:rt.lives,ammo:rt.ammo.magazine,reserve:rt.ammo.reserve}));}
      if(shopRequestRef.current){const buy=shopRequestRef.current;shopRequestRef.current='';
        const prices:Record<string,number>={life:3,ammo:2,speed:4,jump:4,weapon:6};const price=prices[buy]||0;
        if(rt.coins<price){setShopNote(`🪙 Precisas de ${price} moedas (tens ${rt.coins}). Apanha moedas no jogo.`);}
        else{rt.coins-=price;
          if(buy==='life')heal(50); else if(buy==='ammo')rt.ammo={...rt.ammo,reserve:rt.ammo.reserve+24};
          else if(buy==='speed')rt.speedUntil=now+30000; else if(buy==='jump')rt.jumpUntil=now+30000;
          else if(buy==='weapon'){rt.weaponIndex=nextLoadoutIndex(rt.weaponIndex,loadoutRef.current);setWeaponIndex(rt.weaponIndex);}
          setShopNote(`✅ Comprado! Moedas restantes: ${rt.coins}`);playGameAudio(audioProfileRef.current,'coin');}
        setHud(prev=>({...prev,coins:rt.coins,lives:rt.lives,health:rt.health,ammo:rt.ammo.magazine,reserve:rt.ammo.reserve}));}

      if(rt.state==='playing'&&!pausedRef.current&&!menuOpenRef.current&&!countingRef.current){ // v218 menu + v232 contagem bloqueiam ate comecar
        rt.elapsed+=dt;
        if(!logicStarted){logicStarted=true;fireLogic('start',now);}
        if(logic.blueprint&&rt.elapsed-rt.blueprintLast>=5){rt.blueprintLast=rt.elapsed;fireLogic('timer',now);} // v252 sistemas por tempo
        for(const r of logic.rules){if(r.enabled&&r.trigger==='timer'&&r.threshold&&rt.elapsed-(rt.timerLast.get(r.id)||0)>=r.threshold){rt.timerLast.set(r.id,rt.elapsed);fireLogic('timer',now);}}
        if(logic.gpsEnabled&&!rt.gpsReached&&Math.hypot(rt.body.x-logic.gpsX,rt.body.z-logic.gpsZ)<1.1){rt.gpsReached=true;if(logic.systems.checkpointEnabled){rt.checkpoint={x:logic.gpsX,z:logic.gpsZ,label:logic.gpsLabel};feed(`📍 Checkpoint: ${logic.gpsLabel}`,now);}say(`📍 Chegaste a ${logic.gpsLabel}!`,now);fireLogic('reach-gps',now);}

        // v224 espectador/respawn/recarregar/ronda/power-ups temporarios
        { const before=rt.ammo; rt.ammo=finishReload(rt.ammo,ammoCfgRef.current(rt.weaponIndex),now);
          if(before.reloadingUntil&&!rt.ammo.reloadingUntil){say(`🧨 Recarregado ${rt.ammo.magazine}/${rt.ammo.reserve}`,now);fireLogic('reload',now);} }
        if(profileId==='fighting'&&!rt.fight.finished){ // v311 rondas melhor de 3: KO/tempo, vitórias, reposição
          const rivalObj=project.objects.find(o=>o.role==='enemy'&&o.visible);
          const rivalSt=rivalObj?rt.actors.get(rivalObj.id):undefined;
          const rivalMax=rivalObj?.actorHealth??10;
          const rivalPct=rivalSt?Math.max(0,rivalSt.health)/rivalMax*100:100;
          const timeUp=rt.elapsed-rt.fightRoundStart>=rt.fight.roundSeconds;
          const end=fightRoundWinner(rt.health,rivalPct,timeUp);
          if(end){if(end==='ko-player'&&rivalSt){rivalSt.dead=true;rivalSt.deadAt=now;}if(end==='ko-rival'&&!rt.dead){rt.dead=true;rt.diedAt=now;}const prev=rt.fight;rt.fight=advanceFightRound(prev,end);
            rt.blueprintVars.ronda=rt.fight.round;rt.blueprintVars.vitorias_jogador=rt.fight.winsPlayer;rt.blueprintVars.vitorias_rival=rt.fight.winsRival;rt.blueprintVars.tempo_ronda=rt.fight.roundSeconds;
            const label=end==='draw'?'Empate na ronda':end.endsWith('player')?'Ganhaste a ronda!':'Rival ganhou a ronda';
            if(rt.fight.finished){rt.state=rt.fight.winner==='player'?'won':'lost';say(`🥊 ${label} — combate ${rt.fight.winsPlayer}–${rt.fight.winsRival}. ${rt.fight.winner==='player'?'Vitória!':'Derrota.'}`,now);feed(`🥊 Fim do combate ${rt.fight.winsPlayer}–${rt.fight.winsRival}`,now);}
            else{say(`🥊 ${label} · ${fightRoundLabel(rt.fight)}`,now);feed(`🥊 ${fightRoundLabel(rt.fight)}`,now);
              rt.health=logic.hud.healthMax;rt.dead=false;rt.body.x=player.x;rt.body.z=player.z||0;rt.body.vx=0;rt.body.vz=0;
              if(rivalSt&&rivalObj){rivalSt.dead=false;rivalSt.deadAt=0;rivalSt.health=rivalMax;rivalSt.x=rivalObj.x;rivalSt.z=rivalObj.z||0;rivalSt.vx=0;rivalSt.vz=0;}
              rt.fightRoundStart=rt.elapsed;}
            if(logic.presentation.crowdSounds)playGameAudio(audioProfileRef.current,'cheer');}
        }
        if(profileId!=='fighting'&&!rt.roundEnded&&roundExpired(rt.elapsed,logic.systems)){rt.roundEnded=true;
          // v277 futebol: apito final decide pelo placar/golos, nunca mata o
          // jogador nem acaba cedo por scoreTarget herdado de outro genero.
          if(profileId==='sports'){const golos=rt.blueprintVars.golos||0;rt.state=golos>0?'won':'lost';say(golos>0?`🏁 Apito final — ganhaste ${golos} golo(s)!`:'🏁 Apito final — sem golos desta vez',now);feed('🏁 Apito final',now);}
          else if(rt.score>=game.scoreTarget){rt.state='won';say('⏱️ Ronda terminou — ganhaste!',now);feed('⏱️ Ronda terminou',now);}
          else if(profileId==='fishing'||profileId==='puzzle'){rt.state=rt.score>0?'won':'lost';say('⏱️ Tempo terminou',now);feed('⏱️ Tempo terminou',now);}else{say('⏱️ Ronda terminou',now);rt.health=0;rt.lives=0;handleDeath(now,'Ronda terminou');feed('⏱️ Ronda terminou',now);}}
        if(pressed.has('scoreboard'))setShowScoreboard(v=>!v);
        if((pressed.has('spectator')||spectatorRequestRef.current===9)&&logic.systems.spectatorEnabled){
          spectatorRequestRef.current=0;
          if(rt.spectator&&!rt.dead){rt.spectator=false;rt.freeCam=false;say('🧍 Voltaste ao jogador',now);}
          else enterSpectator(now,'Modo espectador manual');
        }
        if(spectatorRequestRef.current===1||spectatorRequestRef.current===-1){
          const dir=spectatorRequestRef.current as 1|-1; spectatorRequestRef.current=0;
          if(rt.spectator){rt.freeCam=false;rt.spectatorId=nextSpectatorId(spectatorTargets(),rt.spectatorId,dir);
            const target=project.objects.find(o=>o.id===rt.spectatorId);say(target?`👁️ A ver ${target.name}`:'👁️ Sem outros em campo',now);playGameAudio(audioProfileRef.current,'ui');}
        }
        if(spectatorRequestRef.current===7){spectatorRequestRef.current=0;if(rt.spectator){rt.freeCam=!rt.freeCam;const st=rt.actors.get(rt.spectatorId);rt.freeX=st?.x??rt.body.x;rt.freeZ=st?.z??rt.body.z;say(rt.freeCam?'🎥 Câmara livre — D-pad move o foco':'👁️ Câmara no jogador observado',now);}}
        if(rt.spectator){
          if(pressed.has('left'))spectatorRequestRef.current=-1;
          if(pressed.has('right'))spectatorRequestRef.current=1;
          if(rt.freeCam){const rel=cameraRelativeVelocity(rt.cameraYaw,(active.has('right')?1:0)-(active.has('left')?1:0),(active.has('down')?1:0)-(active.has('up')?1:0),7);
            rt.freeX=Math.max(-half,Math.min(half,rt.freeX+rel.vx*dt));rt.freeZ=Math.max(-half,Math.min(half,rt.freeZ+rel.vz*dt));}
          if(respawnRequestRef.current){respawnRequestRef.current=false;
            if(rt.dead&&now>=rt.respawnAt){respawnPlayer(now);fireLogic('respawn',now);}
            else if(rt.dead)say(`♻️ Respawn em ${respawnSecondsLeft(now,rt.respawnAt)}s — continua a espectar`,now);}
        }
        if(pressed.has('reload')||reloadRequestRef.current){reloadRequestRef.current=false;
          const next=startReload(rt.ammo,ammoCfgRef.current(rt.weaponIndex),now);
          if(next!==rt.ammo){rt.ammo=next;say('🧨 A recarregar…',now);playGameAudio(audioProfileRef.current,'ui');}}
        { // v237 folego: correr/subir cansa (uff), abranda, recupera parado/a andar
          const movingIn=active.has('left')||active.has('right')||active.has('up')||active.has('down')||world.mode==='endless';
          const aheadX=rt.body.x+Math.sin(rt.faceRy*Math.PI/180)*1.3, aheadZ=rt.body.z+Math.cos(rt.faceRy*Math.PI/180)*1.3;
          const uphill=Math.max(0,groundAt(aheadX,aheadZ)-groundAt(rt.body.x,rt.body.z));
          const st=staminaStep(rt.stamina,{running:active.has('run')&&!rt.vehicleId,moving:movingIn&&!rt.vehicleId,uphill,dt,enabled:logic.staminaEnabled!==false});
          rt.stamina=st.stamina; rt.staminaMul=rt.vehicleId?1:st.speedMul;
          if(st.breath&&now>rt.breathAt){rt.breathAt=now+950;playGameAudio(audioProfileRef.current,'breath');if(st.tired&&now%7000<dt*1000)say('😮‍💨 Uff… cansado — abranda um pouco',now);}
        }
        const vehObj=rt.vehicleId?project.objects.find(o=>o.id===rt.vehicleId):undefined; const speed=game.moveSpeed*rt.speedMul*rt.staminaMul*(vehObj?vehicleById(vehObj.vehicleKind).speed:1)*(powerupActive(rt.speedUntil,now)?1.45:1)*(active.has('run')?1.8:active.has('crouch')?0.45:1); // v229 veiculo conduz + v237 folego
        if(pressed.has('weapon')||weaponRequestRef.current||weaponIndexRequestRef.current>=0){weaponRequestRef.current=false;rt.ammoByWeapon.set(rt.weaponIndex,rt.ammo);rt.weaponIndex=weaponIndexRequestRef.current>=0?weaponIndexRequestRef.current:nextLoadoutIndex(rt.weaponIndex,loadoutRef.current);weaponIndexRequestRef.current=-1;rt.ammo=rt.ammoByWeapon.get(rt.weaponIndex)||makeAmmo(ammoCfgRef.current(rt.weaponIndex));rt.weaponSwapUntil=now+420;rt.attackUntil=Math.max(rt.attackUntil,now+300);setWeaponIndex(rt.weaponIndex);say(`${weaponAt(rt.weaponIndex).icon} ${weaponAt(rt.weaponIndex).name}${logic.weaponEffect&&logic.weaponEffect!=='nenhum'?` · efeito ${logic.weaponEffect}`:''}`,now);playGameAudio(audioProfileRef.current,'ui');}
        const swapReq=switchRequestRef.current; switchRequestRef.current='';
        if((pressed.has('switch')||swapReq)&&!rt.pendingSwapId&&candidates.length>1){
          const idx=candidates.findIndex(c=>c.id===rt.activeId);
          const target=swapReq?candidates.find(c=>c.id===swapReq&&c.id!==rt.activeId):candidates[(idx+1)%candidates.length];
          if(target){rt.pendingSwapId=target.id;rt.swapStart=now;rt.swapApplied=false;say(`🔄 A trocar para ${target.name}…`,now);playGameAudio(audioProfileRef.current,'ui');}
        }
        const swapping=!!rt.pendingSwapId;
        if(swapping){const ph=charSwapPhase(now-rt.swapStart);
          if(ph.switched&&!rt.swapApplied){rt.swapApplied=true;
            const old=rt.actors.get(rt.activeId)||{x:rt.body.x,z:rt.body.z,vx:0,vz:0,phase:rt.gaitPhase,health:3,seed:1,dead:false,deadAt:0};
            old.x=rt.body.x;old.z=rt.body.z;old.vx=0;old.vz=0;rt.actors.set(rt.activeId,old);
            const target=candidates.find(c=>c.id===rt.pendingSwapId);const st=rt.actors.get(rt.pendingSwapId);
            rt.activeId=rt.pendingSwapId;activeIdRef.current=rt.activeId;setActiveId(rt.activeId);
            rt.body.x=st?.x??target?.x??rt.body.x;rt.body.z=st?.z??target?.z??rt.body.z;
            rt.body.y=groundAt(rt.body.x,rt.body.z)+halfHeight;rt.body.vx=0;rt.body.vz=0;rt.body.vy=0;
            rt.camX=rt.body.x;rt.camZ=rt.body.z;rt.camY=rt.body.y;
            say(`🧍 Agora és ${target?.name||'outro personagem'}`,now);}
          if(ph.done){rt.pendingSwapId='';rt.swapStart=0;}}
        const endless=world.mode==='endless'; // mundo-infinito-loop-v195
        // fisicas-terreno-camara-sprites-3ias-v200: corpo físico único.
        let desiredVx=0,desiredVz=0;
        if(endless&&!rt.spectator){
          // v318 velocidade sobe com a distância; tropeçar abranda um instante
          const runSpeed=endlessSpeedAt(world.autoRunSpeed,rt.distance)*(now<rt.stumbleSlowUntil?0.45:active.has('run')?1.25:active.has('crouch')?0.7:1);
          rt.distance+=runSpeed*dt;
          rt.endlessRun=endlessChaserStep(rt.endlessRun,rt.distance,dt); // v318 perseguidor
          const maxLane=Math.floor(world.lanes/2);
          if(pressed.has('left'))rt.lane=Math.max(-maxLane,rt.lane-1);
          if(pressed.has('right'))rt.lane=Math.min(maxLane,rt.lane+1);
          desiredVx=(rt.lane*1.7-rt.body.x)*8;rt.dir=rt.lane<0?-1:1;
          rt.body.z=-rt.distance;desiredVz=0;
          const powerOn=(id:string)=>(rt.powerUntil[id]||0)>now; // v300
          const mul=endlessMultiplier(rt.distance,powerOn('multiplier')); // v318 multiplicador
          rt.score=Math.max(rt.score,Math.floor(rt.distance/10)*mul);
          if(pressed.has('jump'))rt.endlessRun.jumps+=1;
          if(pressed.has('crouch'))rt.endlessRun.rolls+=1;
          if(powerOn('jetpack')){rt.body.y=Math.max(rt.body.y,groundAt(rt.body.x,rt.body.z)+3.1);rt.body.vy=Math.max(rt.body.vy,0);} // v300 voa sobre obstaculos
          for(const ob of endlessObstacles(world,rt.distance,3)){
            if(ob.distance>rt.distance+0.4||rt.hitIds.has(ob.id))continue;
            rt.hitIds.add(ob.id);
            if(ob.lane!==rt.lane&&!(ob.kind==='coin'&&powerOn('magnet')))continue; // v300 iman atrai moedas vizinhas
            const groundNow=groundAt(rt.body.x,rt.body.z);
            if(ob.kind==='ramp'){rt.body.vy=Math.max(rt.body.vy,7.5);rt.score+=5*mul;say('🛤️ Rampa! Para cima do comboio +'+(5*mul),now);playGameAudio(audioProfileRef.current,'jump');} // v318 rampa
            else if(ob.kind==='powerup'){const row=Number(ob.id.replace('endless-power-',''))||0;const def=endlessPowerupForRow(row);rt.powerUntil[def.id]=now+def.seconds*1000;rt.endlessRun.powerups+=1;if(def.id==='sneakers')rt.jumpUntil=now+def.seconds*1000;say(`${def.icon} ${def.name} — ${def.effect}`,now);playGameAudio(audioProfileRef.current,'coin');fx('confetti',rt.body.x,rt.body.y+0.8,rt.body.z,1);fireLogic('powerup',now);}
            else if(ob.kind==='coin'){rt.coins+=1;rt.endlessRun.coins+=1;saveShopWallet(shopEarn(loadShopWallet(),1));rt.score+=logic.coinValue*mul;say(`🪙 ${rt.coins} moedas${mul>1?` · ×${mul}`:''}`,now);playGameAudio(audioProfileRef.current,'coin');fx('confetti',rt.body.x,rt.body.y+0.6,rt.body.z,0.7);fireLogic('coin',now);fireLogic('score',now);}
            else if(ob.kind==='jump'&&feetY(rt.body)>groundNow+0.55){rt.score+=5*mul;say('✨ Saltaste a barreira +'+(5*mul),now);}
            else if(ob.kind==='duck'&&active.has('crouch')){rt.score+=5*mul;say('✨ Rolaste por baixo +'+(5*mul),now);}
            else if(powerOn('jetpack')){rt.score+=5*mul;say('🚀 Por cima do obstáculo +'+(5*mul),now);} else if(powerOn('hoverboard')){rt.powerUntil.hoverboard=0;rt.invincibleUntil=now+1600;say('🛹 A prancha protegeu-te da batida!',now);playGameAudio(audioProfileRef.current,'hit');shake(0.7);}
            else if(now>rt.invincibleUntil){
              if(hybridShooter){hurt(DAMAGE.obstacle,now,'Jogador morreu no obstáculo');rt.invincibleUntil=now+1400;say('💥 Bateste num obstáculo!',now);}
              else{ // v318 puro: tropeçar vs bater, sem barra de vida
                const hit=endlessHitOutcome(ob.kind,rt.endlessRun,now);rt.endlessRun=hit.run;
                if(hit.outcome==='stumble'){rt.stumbleSlowUntil=now+900;rt.invincibleUntil=now+1400;say('😵 Tropeçaste! O guarda está perto — não tropeces outra vez!',now);shake(0.8);navigator.vibrate?.(50);}
                else{rt.state='lost';rt.deathReason=hit.outcome==='caught'?'O guarda apanhou-te':'Bateste de frente';say(hit.outcome==='caught'?'👮 O guarda apanhou-te!':'💥 Bateste de frente!',now);shake(1.4);navigator.vibrate?.([60,40,60]);}
              }
              playGameAudio(audioProfileRef.current,'hit');fx('explosion',rt.body.x,rt.body.y+0.4,rt.body.z,1.15);feed('💥 Jogador bateu num obstáculo',now);}
          }
          if(rt.state==='lost'&&!rt.bestSaved){rt.bestSaved=true;const best=saveEndlessBest(rt.distance,rt.score);say(`🏆 Recorde: ${best.distance}m · ${best.score} pontos · 🪙 ${rt.coins} para a loja`,now);} // v318 recorde
        }else if(!swapping&&!rt.spectator){
          const inputX=(active.has('right')?1:0)-(active.has('left')?1:0);
          const inputZ=(active.has('down')?1:0)-(active.has('up')?1:0);
          const rel=screenInputVelocity(rt.cameraYaw,inputX,inputZ,speed,rt.cameraMode); // v225 frente do personagem
          desiredVx=rel.vx;desiredVz=rel.vz;
          if(desiredVx<-0.1)rt.dir=-1;else if(desiredVx>0.1)rt.dir=1;
        }
        if(!rt.yuka){rt.yuka='loading';loadYuka().then(y=>{rt.yuka=y||'off';}).catch(()=>{rt.yuka='off';});} // v297 Yuka só quando o jogo corre
        // v297 trânsito NPC: carros em rotas param no vermelho e travam por peões/jogador
        if(profileId==='city'){
          const route=carRoutePoints(true);
          const obstacles=[{x:rt.body.x,z:rt.body.z},...[...rt.actors.values()].filter(a=>!a.dead).map(a=>({x:a.x,z:a.z}))];
          for(const o of project.objects.filter(x=>x.kind==='vehicle'&&x.role==='npc'&&x.visible&&rt.vehicleId!==x.id)){
            const vs=rt.vehicles.get(o.id)||{x:o.x,z:o.z||0,ry:o.ry||0};
            const step=stepTrafficCar({x:vs.x,z:vs.z,wp:rt.cityWp.get(o.id)??1},route,dt,now/1000,obstacles);
            rt.cityWp.set(o.id,step.wp);
            rt.vehicles.set(o.id,{x:step.x,z:step.z,ry:step.ry});
          }
        }
        // npc-ia-local-menus-agua-controlos-v225: cérebros locais por género (sem API)
        for(const o of project.objects.filter(a=>isActorCharacter(a)&&a.id!==rt.activeId)){ // v236 animais/GLB NPC tambem com cerebro
          const st=rt.actors.get(o.id); if(!st||st.dead)continue;
          const item=project.objects.find(x=>x.role==='item'&&x.visible&&!rt.collected.has(x.id));
          const brain=decideBrain({role:o.role==='enemy'?'enemy':'npc',behavior:(o.behavior==='fly'?'wander':o.behavior)||(o.role==='enemy'?'patrol':'wander'),objective:o.objective,genre:`${profileId} ${game.objective||''}`,
            x:st.x,z:st.z,homeX:o.x,homeZ:o.z||0,spawnRadius:o.spawnRadius,playerX:rt.body.x,playerZ:rt.body.z,
            health:st.health,seed:st.seed,nowMs:now,speed:(o.kind==='animal'?animalById(o.animalKind).speed:o.role==='enemy'?game.enemySpeed:0.85)*(o.actorSpeed??1),
            goalX:logic.gpsX,goalZ:logic.gpsZ,itemX:item?.x,itemZ:item?.z});
          st.vx=brain.vx+st.vx*0.35;st.vz=brain.vz+st.vz*0.35;
          if(profileId==='city'&&/peão|peao/i.test(`${o.name} ${o.objective||''}`)){ // v297 peões nos passeios
            const others=[...rt.actors.entries()].filter(([id,a])=>id!==o.id&&!a.dead).map(([,a])=>({x:a.x,z:a.z}));
            const ped=stepPedestrian({x:st.x,z:st.z,wp:rt.cityWp.get(o.id)??1},pedestrianRoutePoints(st.seed),dt,others);
            rt.cityWp.set(o.id,ped.wp);st.vx=ped.vx;st.vz=ped.vz;
          }else if(rt.yuka&&typeof rt.yuka==='object'){ // v297 steering Yuka: chegada suave + separação
            const neighbors=[...rt.actors.entries()].filter(([id,a])=>id!==o.id&&!a.dead).map(([,a])=>({x:a.x,z:a.z}));
            const speedNow=Math.max(0.6,Math.hypot(brain.vx,brain.vz));
            const yv=yukaSteeringVelocity(rt.yuka as never,{x:st.x,z:st.z,vx:st.vx,vz:st.vz},{x:brain.targetX,z:brain.targetZ},neighbors,speedNow);
            if(yv&&(Math.abs(brain.vx)>0.05||Math.abs(brain.vz)>0.05)){st.vx=yv.vx;st.vz=yv.vz;}
          }
          { // v238 Recast: se o caminho direto cruza solido, segue waypoints
            const speedNow=Math.hypot(brain.vx,brain.vz);
            if(nav&&speedNow>0.05&&segmentCrossesObstacle({x:st.x,z:st.z},{x:brain.targetX,z:brain.targetZ},navObstacles)){
              let cached=navPaths.get(o.id);
              if(!cached||now-cached.at>1100||Math.hypot(cached.tx-brain.targetX,cached.tz-brain.targetZ)>2.5){
                cached={points:nav.findPath({x:st.x,z:st.z},{x:brain.targetX,z:brain.targetZ}),idx:0,at:now,tx:brain.targetX,tz:brain.targetZ};
                navPaths.set(o.id,cached);
              }
              while(cached.idx<cached.points.length&&Math.hypot(cached.points[cached.idx].x-st.x,cached.points[cached.idx].z-st.z)<0.65)cached.idx++;
              const wp=cached.points[cached.idx];
              if(wp){const dx=wp.x-st.x,dz=wp.z-st.z,d=Math.max(0.001,Math.hypot(dx,dz));st.vx=dx/d*speedNow;st.vz=dz/d*speedNow;}
            }
          }
          {const lights=project.objects.filter(x=>x.visible&&x.kind==='traffic-light');
           if(lights.length&&trafficShouldStop({x:st.x,z:st.z,vx:st.vx,vz:st.vz},lights,now/1000)){st.vx*=0.1;st.vz*=0.1;}} // v236 param no vermelho
          const stepLen=Math.hypot(st.vx,st.vz)*dt;st.x+=st.vx*dt;st.z+=st.vz*dt;
          st.x=Math.max(-half,Math.min(half,st.x));st.z=Math.max(-half,Math.min(half,st.z));
          for(const c of collidersRef.current){ if(c.id===o.id)continue; const gyA=groundAt(st.x,st.z);
            if(gyA>c.top-0.48||gyA+1.8<c.bottom)continue;
            if(st.x+0.34>c.minX&&st.x-0.34<c.maxX&&st.z+0.34>c.minZ&&st.z-0.34<c.maxZ){
              const pushes=[c.minX-0.34-st.x,c.maxX+0.34-st.x,c.minZ-0.34-st.z,c.maxZ+0.34-st.z];
              const m=pushes.reduce((a,b)=>Math.abs(b)<Math.abs(a)?b:a,pushes[0]);
              if(m===pushes[0]||m===pushes[1]){st.x+=m;st.vx=0;}else{st.z+=m;st.vz=0;} } } // v227 NPC/inimigo nao atravessa arvore/parede
          if(stepLen>0.001)st.phase+=stepLen*5.2;
          if(logic.chatEnabled&&o.role==='enemy'&&Math.hypot(rt.body.x-st.x,rt.body.z-st.z)<6.5&&now-(chatAlertAtRef.current.get(o.id)||0)>14000){
            chatAlertAtRef.current.set(o.id,now);
            pushChat(o.name,chatAlert({name:o.name,role:'enemy',objective:o.objective},'spotted'),'enemy'); // v226 policia/inimigo avisa
          }
          if(profileId!=='sports'&&profileId!=='sandbox-sports'&&profileId!=='fishing'&&(profileId!=='sandbox-sports-shooter'||/shooter/i.test(o.name))&&brain.attack&&o.role==='enemy' /* v292 adversário futebol não mata; inimigo shooter sim */&&!rt.spectator&&!rt.dead&&now>rt.invincibleUntil&&now-(rt.brainAttackAt.get(o.id)||0)>2200
            &&hasLineOfSight({x:st.x,y:groundAt(st.x,st.z)+1.3,z:st.z},{x:rt.body.x,y:rt.body.y+0.3,z:rt.body.z},collidersRef.current.filter(c=>c.id!==o.id))){ // v227 nao dispara atraves de parede/arvore
            rt.brainAttackAt.set(o.id,now);hurt(DAMAGE.enemyShot,now,`Jogador morreu (${o.name})`);rt.invincibleUntil=now+1400;
            say(`🎯 ${o.name}: ${brain.label}`,now);feed(`💥 ${o.name} acertou no jogador`,now);
            playGameAudio(audioProfileRef.current,'shot',{listener:rt.body,source:{x:st.x,z:st.z},cameraYaw:rt.cameraYaw});playGameAudio(audioProfileRef.current,'hit',{distance:0.4});fx('sparks',rt.body.x,rt.body.y+0.5,rt.body.z,1);shake(0.8); // v236 tiro espacial: longe baixo/abafado
          }
        }
        const actorOffsets:Record<string,{x:number;z:number}>={};
        for(const o of project.objects){const st=rt.actors.get(o.id);if(st)actorOffsets[o.id]={x:st.x-o.x,z:st.z-(o.z||0)};}
        { // v237 porta abre ao aproximar (bater/entrar), com som uma vez
          for(const h of project.objects.filter(o=>o.visible&&o.kind==='house')){
            if(nearDoor(h,rt.body.x,rt.body.z,2.0)&&!rt.doors.get(h.id)){rt.doors.set(h.id,true);playGameAudio(audioProfileRef.current,'door');say(`🚪 Porta da ${h.name} aberta — entra!`,now);}
          }
          rt.inHouse=project.objects.some(o=>o.visible&&o.kind==='house'&&insideHouse(o,rt.body.x,rt.body.z));
          rt.underground=undergroundAt(project.objects,rt.body.x,rt.body.z);
        }
        const colliderObjects=project.objects.filter(o=>o.id!==rt.activeId&&o.id!==rt.vehicleId&&!isRapierDynamicProp(o)).map(o=>{const st=rt.actors.get(o.id);return st?{...o,x:st.x,z:st.z,y:groundAt(st.x,st.z)+0.95}
          :o.kind==='plane'?o:{...o,doorOpen:o.kind==='house'?rt.doors.get(o.id)===true:o.doorOpen,y:(o.kind==='house'||o.kind==='stairs'||o.kind==='hole'?terrainHeightAt(world,o.x,o.z||0):groundAt(o.x,o.z||0))+Math.max(0.25,o.y+1.05)};}); // v237 casa/escadas assentam no terreno, porta manda na colisao
        const colliders=endless?[]:[...collidersFromObjects(colliderObjects.filter(o=>!rt.actors.get(o.id)?.dead),groundAt,{}),...decorColliders]; collidersRef.current=colliders; // v227
        if(coverRequestRef.current){coverRequestRef.current=false;
          if(inCoverRef.current){inCoverRef.current=false;setInCover(false);say('🧱 Saíste do cover',now);}
          else{const spot=findCoverSpot(rt.body.x,rt.body.z,colliders.map(c=>({minX:c.minX,maxX:c.maxX,minZ:c.minZ,maxZ:c.maxZ,label:c.name})));
            if(spot){rt.body.x=spot.x;rt.body.z=spot.z;rt.body.vx=0;rt.body.vz=0;rt.faceRy=spot.faceRy;inCoverRef.current=true;setInCover(true);say(`🧱 Encostado: ${spot.label} — ◀▶ espreita, Encostar sai`,now);playGameAudio(audioProfileRef.current,'interact');}
            else say('🧱 Sem parede perto para encostar',now);}} // v235 cover
        // v222 física da água: entrar abranda/arrasta/flutua; fundo = nadar
        {
          const gyW=terrainHeightAt(world,rt.body.x,rt.body.z); const wyW=waterY(world); // v237 subterraneo nao conta como agua
          const wi=waterInteraction({groundY:gyW,waterY:wyW,feetY:feetY(rt.body),vy:rt.body.vy,speed:Math.hypot(rt.body.vx,rt.body.vz)});
          const activeWater=world.enabled&&world.environment!=='city'&&wi.inWater;
          if(activeWater&&!rt.inWater){fx('splash',rt.body.x,wyW+0.06,rt.body.z,wi.splash);playGameAudio(audioProfileRef.current,'splash');if(wi.chest)say('💦 Água ao peito — estás a afogar-te, volta para a margem!',now);} // v231 rasa/cintura anda sem mensagem
          rt.inWater=activeWater; rt.deepWater=activeWater&&wi.chest; // v231 peito/fundo = afogar, nao nadar
          // v230 aviso/perda de vida SO dentro de agua funda (margem seca: nada)
          rt.deepSeconds=rt.deepWater?rt.deepSeconds+dt:0;
          {const warn=waterWarning(rt.deepWater,rt.deepSeconds);
           if(warn&&now-rt.waterWarnAt>3500){rt.waterWarnAt=now;say(warn,now);}
           const dmg=drowningDamage(rt.deepSeconds,dt);
           if(dmg>0&&!rt.dead&&!rt.spectator)hurt(dmg,now,'Afogaste-te com água ao peito');}
          // v230 lava do vulcao mata na hora; perto so avisa; longe nada
          if(world.enabled&&world.volcano&&!rt.dead&&!rt.spectator){
            const spot=volcanoSpot(world.size,world.seed);
            const baseY=Math.max(groundAt(spot.x,spot.z),waterY(world)+0.1);
            const danger=lavaDangerAt({volcano:true,size:world.size,seed:world.seed,baseY,x:rt.body.x,z:rt.body.z,feetY:feetY(rt.body)});
            if(danger.touching){fx('explosion',rt.body.x,rt.body.y+0.5,rt.body.z,1.6);playGameAudio(audioProfileRef.current,'hit');navigator.vibrate?.(80);say('🌋 Tocaste na lava — morreste!',now);hurt(logic.hud.healthMax+1,now,'Tocaste na lava do vulcão');}
            else if(danger.near&&now-rt.lavaWarnAt>5000){rt.lavaWarnAt=now;say('🔥 Perto da lava — afasta-te, tocar mata!',now);}
          }
          // v232 mensagens raras do ambiente: uma vez, sai sozinha, cooldown
          if(now-rt.envCheckAt>2000&&!rt.dead&&!rt.spectator){rt.envCheckAt=now;
            const trig:EnvTrigger|null=rt.deepWater?'drown':world.environment==='snow'?'cold':(world.environment==='desert'||world.environment==='canyon')?'heat':rainOnRef.current?'rain':activeWater?'water':groundAt(rt.body.x,rt.body.z)>3.2?'high':null;
            if(trig){const msg=envMessageDue(logic.presentation,trig,now,rt.envLast,rt.envLastAny);
              if(msg){rt.envLast.set(trig,now);rt.envLastAny=now;say(msg,now);}}}
          if(activeWater){
            desiredVx*=wi.speedFactor; desiredVz*=wi.speedFactor;
            const dragF=Math.max(0,1-wi.drag*dt); rt.body.vx*=dragF; rt.body.vz*=dragF;
            rt.body.vy+=wi.buoyancy*dt; rt.body.vy*=Math.max(0,1-2.6*dt);
            if(active.has('jump'))rt.body.vy=Math.min(wi.chest?1.15:2.2,rt.body.vy+(wi.chest?7:12)*dt); // v231 ao peito so luta/bob, nao nada para cima
            if(wi.chest){const maxFeet=wyW-0.92; if(feetY(rt.body)>maxFeet){rt.body.y=maxFeet+rt.body.halfHeight;rt.body.vy=Math.min(rt.body.vy,0);}}
            /* v299 sem salpicos constantes ao mover na agua */
          }
        }
        {const lights=project.objects.filter(x=>x.visible&&x.kind==='traffic-light');
         if(rt.vehicleId&&lights.length&&Math.hypot(desiredVx,desiredVz)>1.2&&trafficShouldStop({x:rt.body.x,z:rt.body.z,vx:desiredVx,vz:desiredVz},lights,now/1000,5.2)){
           desiredVx*=0.16;desiredVz*=0.16;
           if(now>rt.trafficWarnAt){rt.trafficWarnAt=now+6000;say('🚦 Semáforo vermelho — abranda e para',now);}}} // v236
        const phys=stepPhysics(rt.body,{vx:desiredVx,vz:desiredVz,jumpPressed:pressed.has('jump')&&!active.has('crouch')&&!rt.deepWater,now},dt,
          {gravity:game.gravity,jumpPower:game.jumpPower*rt.jumpMul*(powerupActive(rt.jumpUntil,now)?1.35:1),bounds:endless?Math.max(half,Math.abs(rt.body.z)+half):half,groundAt,colliders});
        rt.body=phys.body;
        {const floorY=groundAt(rt.body.x,rt.body.z); if(rt.body.y-rt.body.halfHeight<floorY){rt.body.y=floorY+rt.body.halfHeight;rt.body.vy=Math.max(0,rt.body.vy);rt.body.grounded=true;}} // v257 shooter/jogador nunca debaixo do chao
        if(rapier){const sub=physicsSubsteps(dt);for(let i=0;i<sub.steps;i++)rapier.step(sub.stepDt); // v233 corpos reais; v356 subpassos <=1/45s sem saltos
          if(Math.hypot(rt.body.vx,rt.body.vz)>1.1)rapier.impulseAt(rt.body.x,rt.body.y,rt.body.z,1.25,dt*3.2,rt.body.vx,rt.body.vz);
          rapierPoses=rapier.poses();}
        // v283 pesca: boia morde com janela de reacao; contador so no recolher.
        if(profileId==='fishing'&&rt.fishState==='cast'&&now>=rt.fishBiteAt){
          rt.fishState='bite';rt.fishEscapeAt=now+2600;say('🐟 Peixe a morder! Recolhe com Y',now);playGameAudio(audioProfileRef.current,'coin');navigator.vibrate?.(35);
        } else if(profileId==='fishing'&&rt.fishState==='bite'&&now>rt.fishEscapeAt){
          rt.fishState='idle';say('🐟 O peixe escapou — lança outra vez com X',now);
        }
        // v283 futebol: golo real da bola Rapier na baliza de ataque
        // (z=-18, postes x=+-2.6); contador sobe e bola volta ao centro.
        // So o apito final (180s) termina — nunca morte/pontos herdados.
        if(profileId==='sports'&&now>rt.goalAt){
          const ball=project.objects.find(o=>o.kind==='ball'&&o.visible);
          const pose=ball?rapierPoses.get(ball.id):undefined;
          if(ball&&pose&&Math.abs(pose.x)<=2.6&&pose.y<2.6&&(pose.z<=-18.1||pose.z>=6.1)){
            const own=pose.z>=6.1;rt.goalAt=now+2500;
            if(!own){rt.blueprintVars.golos=(rt.blueprintVars.golos||0)+1;rt.score+=10;
              say(`⚽ GOLO! ${rt.blueprintVars.golos} golo(s)`,now);feed('⚽ Golo do jogador',now);
              playGameAudio(audioProfileRef.current,'cheer');fx('confetti',pose.x,pose.y+1,pose.z,1.6);}
            else say('⚽ Golo na própria baliza — bola ao centro',now);
            rapier?.resetBody(ball.id,0,groundAt(0,-6)+0.45,-6);
            rapierPoses.set(ball.id,{x:0,y:groundAt(0,-6)+0.45,z:-6,rx:0,ry:0,rz:0});
          }
        }
        if(endless)rt.body.z=-rt.distance;
        if(phys.landed&&phys.impact>1.2&&rt.inWater){fx('splash',rt.body.x,waterY(world)+0.06,rt.body.z,Math.min(2.4,0.7+phys.impact/4));playGameAudio(audioProfileRef.current,'splash');}
        else if(phys.landed&&phys.impact>6){shake(Math.min(1.6,phys.impact/7));} // v299 aterrar sem poeira/anel no chao
        if(phys.landed&&phys.impact>2.2)playGameAudio(audioProfileRef.current,'land');
        /* v299 cair sem rasto de poeira */
        { // v219 pés/poeira/som sincronizados com a distância percorrida
          const hSpeed=endless?world.autoRunSpeed*(active.has('run')?1.45:1):Math.hypot(rt.body.vx,rt.body.vz);
          const moving=rt.body.grounded&&hSpeed>0.45&&!active.has('crouch');
          if(moving){
            const prev=rt.gaitPhase; const running=active.has('run')||endless;
            rt.gaitPhase=advanceGaitPhase(prev,hSpeed,dt,running);
            const falls=footfallsBetween(prev,rt.gaitPhase);
            for(let i=0;i<falls;i++){
              rt.footSide=(rt.footSide+1)%2;
              const side=rt.footSide?0.22:-0.22;
              const fxX=rt.body.x+(Math.abs(rt.body.vz)>Math.abs(rt.body.vx)?side:0);
              const fxZ=rt.body.z+(Math.abs(rt.body.vz)>Math.abs(rt.body.vx)?0:side);
              const gy=groundAt(fxX,fxZ); const inWater=world.enabled&&world.environment!=='city'&&gy<waterY(world)-0.14; // v226 margem seca = poeira
              if(inWater){playGameAudio(audioProfileRef.current,'splash');} // v299 passo na agua: som, sem particulas no chao
              else{playGameAudio(audioProfileRef.current,running?'run':'step');} // v278 sem fumo/rasto constante
            }
          }
        }
        if(pressed.has('jump')&&phys.body.vy>2){playGameAudio(audioProfileRef.current,'jump');fireLogic('jump',now);}
        if(phys.landed&&phys.impact>4.5){navigator.vibrate?.(18);if(phys.impact>8)say('🦶 Aterragem forte',now);}
        // v231 sem mensagem de obstaculo: para/sobe rampa em silencio
        if(pressed.has('camera')&&!(profileId==='fps'&&perspectiveRef.current==='first')){rt.cameraMode=nextCameraFollowMode(rt.cameraMode);say(`📷 ${CAMERA_FOLLOW_LABEL[rt.cameraMode]} do jogador`,now);} // v215 📷/Q/RB · v298 no FPS 1ª pessoa segurar câmara = mirar
        // v283 acoes do genero primeiro: pesca lancar/recolher e futebol
        // chutar/passar nunca caem no ataque generico (arma/inimigo/pontos).
        if(profileId==='fishing'&&!rt.spectator&&(pressed.has('attack')||pressed.has('interact'))){
          if(pressed.has('attack')){
            if(rt.fishState==='idle'){rt.fishState='cast';rt.fishBiteAt=now+1700+((rt.blueprintVars.peixes||0)%3)*450;
              say('🎣 Cana lançada — espera a bóia mexer…',now);playGameAudio(audioProfileRef.current,'interact');
              fx('splash',rt.body.x+Math.sin(rt.faceRy*Math.PI/180)*2.2,waterY(world)+0.05,rt.body.z+Math.cos(rt.faceRy*Math.PI/180)*2.2,0.9);}
            else say(rt.fishState==='bite'?'🐟 Recolhe com Y, rápido!':'🎣 Já lançaste — espera a mordida',now);
          } else if(rt.fishState==='bite'){
            rt.fishState='idle';rt.blueprintVars.peixes=(rt.blueprintVars.peixes||0)+1;rt.score+=10;
            say(`🐟 Apanhaste um peixe! Peixes: ${rt.blueprintVars.peixes}`,now);feed(`🐟 Peixe apanhado (${rt.blueprintVars.peixes})`,now);
            playGameAudio(audioProfileRef.current,'coin');fx('confetti',rt.body.x,rt.body.y+0.9,rt.body.z,1);fireLogic('item',now);
          } else if(rt.fishState==='cast'){rt.fishState='idle';say('🎣 Recolheste cedo — o peixe assustou-se. Lança com X',now);}
          else say('🎣 Lança a cana com X primeiro',now);
        }
        if((profileId==='sports'||profileId==='sandbox-sports'||profileId==='sandbox-sports-shooter')&&!rt.spectator&&(pressed.has('attack')||pressed.has('interact'))&&now>=rt.attackReadyAt){ // v292 X chuta no triplo
          const ball=project.objects.find(o=>o.kind==='ball'&&o.visible);
          const pose=ball?rapierPoses.get(ball.id):undefined;
          const bx=pose?.x??ball?.x??0,bz=pose?.z??ball?.z??0;
          rt.attackStartedAt=now;rt.attackUntil=now+520;rt.attackReadyAt=now+420;
          if(ball&&Math.hypot(rt.body.x-bx,rt.body.z-bz)<2.4){
            const pass=pressed.has('interact')&&!pressed.has('attack');
            const mate=pass?project.objects.filter(o=>o.role==='npc'&&o.visible&&/Companheiro/.test(o.name))
              .sort((a,b)=>Math.hypot(bx-(rt.actors.get(a.id)?.x??a.x),bz-(rt.actors.get(a.id)?.z??(a.z||0)))-Math.hypot(bx-(rt.actors.get(b.id)?.x??b.x),bz-(rt.actors.get(b.id)?.z??(b.z||0))))[0]:undefined;
            const tx=mate?(rt.actors.get(mate.id)?.x??mate.x):bx+Math.sin(rt.faceRy*Math.PI/180)*6;
            const tz=mate?(rt.actors.get(mate.id)?.z??(mate.z||0)):bz+Math.cos(rt.faceRy*Math.PI/180)*6;
            const dx=tx-bx,dz=tz-bz,d=Math.max(0.001,Math.hypot(dx,dz));
            rapier?.impulseAt(bx,(pose?.y??rt.body.y),bz,1.4,pass?3.2:6.2,dx/d,dz/d);
            say(pass?`⚽ Passe para ${mate?.name||'companheiro'}`:'⚽ Remate!',now);
            playGameAudio(audioProfileRef.current,'hit');navigator.vibrate?.(25);
          } else say('⚽ Aproxima-te da bola para chutar (X) ou passar (Y)',now);
        }
        if(profileId==='platform'&&pressed.has('attack')&&!rt.spectator&&now>=rt.attackReadyAt){ // v347 X=impulso nas plataformas, nunca atacar
          rt.attackReadyAt=now+650;rt.body.vx+=Math.sin(rt.faceRy*Math.PI/180)*5.5;rt.body.vz+=Math.cos(rt.faceRy*Math.PI/180)*5.5;
          say('💨 Impulso!',now);playGameAudio(audioProfileRef.current,'jump');navigator.vibrate?.(15);
        }
        if(((pressed.has('attack')&&profileId!=='fishing'&&profileId!=='platform'&&profileId!=='sports'&&profileId!=='sandbox-sports'&&profileId!=='sandbox-sports-shooter')||pressed.has('shoot'))&&!rt.spectator&&now>=rt.attackReadyAt){ // v292 F/RT dispara, X chuta
          const weapon=weaponAt(rt.weaponIndex);
          const ranged=weapon.range>2;
          const shot=ranged?fireAmmo(rt.ammo,ammoCfgRef.current(rt.weaponIndex),now):{ammo:rt.ammo,fired:true,needsReload:false};
          rt.ammo=shot.ammo;
          if(!shot.fired){say(shot.needsReload?'🧨 Sem munições — a recarregar (L)':'🧨 A recarregar…',now);
            if(shot.needsReload)rt.ammo=startReload(rt.ammo,ammoCfgRef.current(rt.weaponIndex),now);playGameAudio(audioProfileRef.current,'ui');}
          else{
          rt.attackStartedAt=now;rt.attackSide=rt.attackSide?0:1;rt.attackUntil=now+(weapon.id==='punho'?620:weapon.id==='faca'?420:weapon.id==='espada'?780:380);rt.attackReadyAt=now+weapon.cooldownMs; // v236 golpe com antecipacao/impacto/recuperacao, braco alterna
          rapier?.impulseAt(rt.body.x+Math.sin(rt.faceRy*Math.PI/180)*1.1,rt.body.y,rt.body.z+Math.cos(rt.faceRy*Math.PI/180)*1.1,ranged?2.2:1.7,ranged?5.5:3.4,Math.sin(rt.faceRy*Math.PI/180),Math.cos(rt.faceRy*Math.PI/180)); // v233 ataque empurra props Rapier
          const enemy=project.objects.filter(o=>o.role==='enemy'&&o.visible&&o.id!==rt.activeId&&!rt.actors.get(o.id)?.dead)
            .sort((a,b)=>Math.hypot(rt.body.x-(rt.actors.get(a.id)?.x??a.x),rt.body.z-(rt.actors.get(a.id)?.z??(a.z||0)))-Math.hypot(rt.body.x-(rt.actors.get(b.id)?.x??b.x),rt.body.z-(rt.actors.get(b.id)?.z??(b.z||0))))[0];
          const est=enemy?rt.actors.get(enemy.id):undefined;
          // v227 raycast: bala/espada/soco param na 1a parede/arvore/objeto.
          const fr2=rt.faceRy*Math.PI/180;
          const origin={x:rt.body.x,y:rt.body.y+0.35,z:rt.body.z};
          const end={x:rt.body.x+Math.sin(fr2)*weapon.range,y:rt.body.y+0.35,z:rt.body.z+Math.cos(fr2)*weapon.range};
          const blockHit=firstSegmentHit(origin,end,collidersRef.current.filter(c=>c.id!==enemy?.id&&c.id!==rt.activeId));
          const enemyDist=enemy&&est?Math.hypot(rt.body.x-est.x,rt.body.z-est.z):Infinity;
          const blocked=!!blockHit&&blockHit.distance<Math.min(weapon.range,enemyDist-0.25);
          if(blocked&&blockHit){playGameAudio(audioProfileRef.current,'hit');
            fx('sparks',blockHit.x,blockHit.y,blockHit.z,1);navigator.vibrate?.(20);fireLogic('attack',now);}
          else if(enemy&&est&&enemyDist<weapon.range){
            est.health-=weapon.damage;est.vx+=rt.dir*2.6;est.vz+=(est.z>=rt.body.z?1:-1)*1.1;rt.score+=5;fireLogic('attack',now);
            if(est.health<=0){est.dead=true;est.deadAt=now;rt.defeated+=1;rt.score+=15;feed(`⚔️ Jogador derrotou ${enemy.name}`,now);say(`🏆 ${enemy.name} derrotado! +20`,now);if(logic.presentation.crowdSounds){playGameAudio(audioProfileRef.current,'cheer');playGameAudio(audioProfileRef.current,'clap');}
              // v295 SOBREVIVÊNCIA POR ONDAS: contador real no HUD; limpar a
              // onda avança a onda, repõe inimigos mais resistentes pelo
              // fundo da arena e reabastece munições/vida entre ondas.
              if(logic.variables.onda!==undefined){rt.blueprintVars.inimigos_abatidos=(rt.blueprintVars.inimigos_abatidos||0)+1;
                const alive=project.objects.filter(o=>o.role==='enemy'&&o.visible&&!rt.actors.get(o.id)?.dead);
                rt.blueprintVars.inimigos_restantes=alive.length;
                if(!alive.length){const wave=(rt.blueprintVars.onda||1)+1;rt.blueprintVars.onda=wave;
                  const foes=project.objects.filter(o=>o.role==='enemy'&&o.visible);
                  foes.forEach((o,i)=>{const st=rt.actors.get(o.id);if(st){st.dead=false;st.deadAt=0;st.health=(o.actorHealth??3)+wave-1;st.x=(i-(foes.length-1)/2)*4.2;st.z=-14.5;st.vx=0;st.vz=0;}});
                  rt.blueprintVars.inimigos_restantes=foes.length;
                  rt.ammo={...rt.ammo,reserve:rt.ammo.reserve+24};rt.health=Math.min(logic.hud.healthMax,rt.health+30);
                  say(`🌊 Onda ${wave}! Inimigos mais resistentes pelo portão — munições/vida reabastecidas`,now);feed(`🌊 Onda ${wave} começou`,now);playGameAudio(audioProfileRef.current,'go');}
                else say(`🌊 Onda ${rt.blueprintVars.onda||1} · faltam ${alive.length} inimigo(s)`,now);}
            }else say(`⚔️ ${enemy.name} · vida ${est.health}`,now);
            navigator.vibrate?.(35);playGameAudio(audioProfileRef.current,weapon.id==='punho'?'punch':weapon.id==='espada'?'sword':weapon.id==='faca'?'knife':ranged?'shot':'attack');fx('sparks',est.x,rt.body.y+0.5,est.z,1.25);fx('explosion',est.x,rt.body.y+0.35,est.z,0.55);
          }else{say(`${weapon.icon} ${weapon.name}`,now);playGameAudio(audioProfileRef.current,weapon.id==='punho'?'punch':weapon.id==='espada'?'sword':weapon.id==='faca'?'knife':ranged?'shot':'attack');fx('sparks',rt.body.x+Math.sin(rt.faceRy*Math.PI/180)*0.9,rt.body.y+0.45,rt.body.z+Math.cos(rt.faceRy*Math.PI/180)*0.9,0.85);}}
        }
        if(pressed.has('interact')&&profileId!=='fishing'&&profileId!=='sports'&&profileId!=='sandbox-sports'&&profileId!=='sandbox-sports-shooter'&&!rt.spectator){
          const nearHouse=project.objects.find(o=>o.visible&&o.kind==='house'&&nearDoor(o,rt.body.x,rt.body.z,2.4));
          if(nearHouse){const open=!rt.doors.get(nearHouse.id);rt.doors.set(nearHouse.id,open);say(open?`🚪 Abriste a porta da ${nearHouse.name} — entra!`:`🚪 Fechaste a porta da ${nearHouse.name}`,now);playGameAudio(audioProfileRef.current,'door');fireLogic('interact',now);}
          else {
          const nearVeh=project.objects.find(o=>o.kind==='vehicle'&&o.visible&&Math.hypot(rt.body.x-(rt.vehicles.get(o.id)?.x??o.x),rt.body.z-(rt.vehicles.get(o.id)?.z??(o.z||0)))<2.4);
          if(rt.vehicleId){const v=project.objects.find(o=>o.id===rt.vehicleId);rt.vehicleId='';rt.body.x+=1.6;say(`🚪 Saíste do ${v?.name||'veículo'}`,now);playGameAudio(audioProfileRef.current,'interact');}
          else if(nearVeh){rt.vehicleId=nearVeh.id;const def=vehicleById(nearVeh.vehicleKind);say(`${def.icon} A conduzir ${nearVeh.name} — D-pad conduz, Y sai`,now);playGameAudio(audioProfileRef.current,'interact');fireLogic('interact',now);}
          else{
          const npc=project.objects.find(o=>{const st=rt.actors.get(o.id);return o.role==='npc'&&o.visible&&Math.abs(rt.body.x-(st?.x??o.x))<1.35&&Math.abs(rt.body.z-(st?.z??(o.z||0)))<1.35;});
          const item=project.objects.find(o=>o.role==='item'&&o.visible&&!rt.collected.has(o.id)&&Math.abs(rt.body.x-o.x)<1);
          if(npc){rt.talked.add(npc.name);if(npc.kind==='animal')playGameAudio(audioProfileRef.current,'animal',{listener:rt.body,source:{x:rt.actors.get(npc.id)?.x??npc.x,z:rt.actors.get(npc.id)?.z??(npc.z||0)},cameraYaw:rt.cameraYaw});say(`${npc.kind==='animal'?'🐾':'💬'} ${npc.name}: “${npc.dialogue||'Boa sorte!'}”${npc.objective?` · Objetivo: ${npc.objective}`:''}`,now);playGameAudio(audioProfileRef.current,'interact');fireLogic('interact',now);}
          else if(item){rt.collected.add(item.id);const isCoin=/^moeda/i.test(item.name);if(isCoin){rt.coins+=1;saveShopWallet(shopEarn(loadShopWallet(),1));} rt.score+=isCoin?logic.coinValue:10;say(isCoin?`🪙 ${rt.coins}/${logic.coinTarget}`:`✨ ${item.name} +10`,now);playGameAudio(audioProfileRef.current,'coin');fx('confetti',item.x,groundAt(item.x,item.z||0)+1.1,item.z||0,0.9);fireLogic(isCoin?'coin':'item',now);fireLogic('score',now);}
          else say('👋 Interagir: aproxima-te de um NPC/item/veículo/porta',now);
          }
          }
        }
        for(const item of project.objects.filter(o=>o.role==='item'&&o.visible&&!rt.collected.has(o.id)&&!(profileId==='fishing'&&/^peixe/i.test(o.name))&&!((profileId==='sports'||profileId==='sandbox-sports'||profileId==='sandbox-sports-shooter')&&o.kind==='ball'))){ // v283 peixe/bola nao sao itens apanhaveis
          if(Math.abs(rt.body.x-item.x)<0.6&&Math.abs(rt.body.z-(item.z||0))<0.85&&Math.abs(feetY(rt.body)-groundAt(item.x,item.z||0))<1.25){
            rt.collected.add(item.id);const isCoin=/^moeda/i.test(item.name);if(isCoin){rt.coins+=1;saveShopWallet(shopEarn(loadShopWallet(),1));} rt.score+=isCoin?logic.coinValue:10;say(isCoin?`🪙 ${rt.coins}/${logic.coinTarget} +${logic.coinValue}`:'⭐ +10 pontos',now);navigator.vibrate?.(20);playGameAudio(audioProfileRef.current,'coin');fx('confetti',item.x,groundAt(item.x,item.z||0)+1.1,item.z||0,0.9);fireLogic(isCoin?'coin':'item',now);fireLogic('score',now);
          }
        }

        // v224 power-ups apanhaveis (vida/velocidade/salto/municoes)
        if(logic.systems.powerupsEnabled&&!rt.spectator&&world.mode!=='endless'){
          for(let i=0;i<4;i++){const def=powerupAt(i);const px2=player.x+Math.cos(i*Math.PI/2+0.6)*5.2,pz2=(player.z||0)+Math.sin(i*Math.PI/2+0.6)*5.2;
            const key=`power_${i}`;const backAt=rt.powerCollected.get(key)||0;
            if(now<backAt)continue;
            if(Math.hypot(rt.body.x-px2,rt.body.z-pz2)<0.85){
              rt.powerCollected.set(key,now+20000);
              if(def.kind==='health')heal(35);
              else if(def.kind==='speed')rt.speedUntil=now+def.seconds*1000;
              else if(def.kind==='jump')rt.jumpUntil=now+def.seconds*1000;
              else rt.ammo={...rt.ammo,reserve:rt.ammo.reserve+24};
              say(`${def.icon} Power-up: ${def.name}`,now);feed(`${def.icon} Jogador apanhou ${def.name}`,now);
              playGameAudio(audioProfileRef.current,'coin');fx('confetti',px2,groundAt(px2,pz2)+1,pz2,1);fireLogic('powerup',now);
            }}
        }
        if(world.mode!=='endless'&&profileId!=='sports'&&profileId!=='fishing'&&!rt.dead&&rt.score>=game.scoreTarget)rt.state='won'; // v280 futebol/pesca nao acabam por pontos
        for(const enemy of profileId==='sports'?[]:project.objects.filter(o=>o.role==='enemy'&&o.visible&&o.id!==rt.activeId&&!rt.actors.get(o.id)?.dead)){ // v280 adversario de futebol pressiona, nao mata
          const est=rt.actors.get(enemy.id);const ex=est?.x??enemy.x,ez=est?.z??(enemy.z||0);
          if(!rt.spectator&&!rt.dead&&now>rt.invincibleUntil&&now>rt.attackUntil&&Math.abs(rt.body.x-ex)<0.72&&Math.abs(rt.body.z-ez)<0.85&&feetY(rt.body)<groundAt(ex,ez)+0.75){
            hurt(DAMAGE.enemyTouch,now,`Jogador morreu (${enemy.name})`);rt.invincibleUntil=now+1400;
            rt.body.vx=(rt.body.x<ex?-1:1)*3.4;rt.body.vz=(rt.body.z<ez?-1:1)*1.6;rt.body.vy=Math.max(rt.body.vy,2.4);rt.body.grounded=false;
            fireLogic('enemy-hit',now);feed(`💥 ${enemy.name} atingiu o jogador`,now);say(`💥 ${enemy.name} empurrou-te!`,now);navigator.vibrate?.([60,40,60]);playGameAudio(audioProfileRef.current,'hit');fx('explosion',rt.body.x,rt.body.y+0.35,rt.body.z,1);shake(1.15);
          }
        }
        if(rt.state!=='playing'&&!rt.hitIds.has('__end_sound__')){rt.hitIds.add('__end_sound__');playGameAudio(audioProfileRef.current,rt.state==='won'?'win':'lose');if(rt.state==='won'&&logic.presentation.crowdSounds){playGameAudio(audioProfileRef.current,'cheer');playGameAudio(audioProfileRef.current,'clap');}if(rt.state==='won')fx('confetti',rt.body.x,rt.body.y+1.2,rt.body.z,2.2);else{shake(1);}}
        {if(now>rt.animalSoundAt){rt.animalSoundAt=now+5200+Math.random()*4200;
          const near=project.objects.filter(o=>o.kind==='animal'&&o.visible&&rt.actors.get(o.id)&&Math.hypot(rt.actors.get(o.id)!.x-rt.body.x,rt.actors.get(o.id)!.z-rt.body.z)<26);
          const one=near[Math.floor(Math.random()*near.length)];const st=one?rt.actors.get(one.id):undefined;
          if(one&&st)playGameAudio(audioProfileRef.current,'animal',{listener:rt.body,source:{x:st.x,z:st.z},cameraYaw:rt.cameraYaw});}} // v236
        { // v237 inimigo perto: avisa uma vez (mensagem + chat se ligado), sem spam
          if(logic.enemyAlertEnabled!==false&&!rt.spectator&&!rt.dead){
            let best: {name:string;dist:number}|null=null;
            for(const e of project.objects.filter(o=>o.role==='enemy'&&o.visible&&o.id!==rt.activeId&&!rt.actors.get(o.id)?.dead)){
              const st=rt.actors.get(e.id);const d=Math.hypot(rt.body.x-(st?.x??e.x),rt.body.z-(st?.z??(e.z||0)));
              if(!best||d<best.dist)best={name:e.name,dist:d};
            }
            if(best&&enemyNearAlert(best.dist,now,rt.enemyAlertAt)){rt.enemyAlertAt=now;const msg=enemyNearMessage(best.name,best.dist);
              say(msg,now);feed(msg,now);playGameAudio(audioProfileRef.current,'interact');navigator.vibrate?.(25);
              if(logic.chatEnabled)pushChat('Sistema',msg,'system');}
          }
          // v237 missoes por prompt: progresso no HUD, recompensa ao completar
          const missions=(logic.missions||[]).filter(m=>m.enabled&&!rt.missionDone.has(m.id));
          const current=missions[0];
          if(current){
            const talked=current.targetName?([...rt.talked].some(n=>n.toLowerCase().includes(current.targetName!.toLowerCase()))?1:0):rt.talked.size;
            const prog=missionProgress(current,{coins:rt.coins,talked,defeated:rt.defeated,score:rt.score,reached:rt.gpsReached,inHouse:rt.inHouse,underground:rt.underground});
            rt.missionLabel=prog.label;
            if(prog.done){rt.missionDone.add(current.id);rt.score+=current.reward;say(`🎯 Missão completa: ${current.title} +${current.reward}`,now);
              feed(`🎯 Missão completa: ${current.title}`,now);playGameAudio(audioProfileRef.current,'win');fx('confetti',rt.body.x,rt.body.y+1,rt.body.z,1.4);rt.missionLabel='';}
          } else rt.missionLabel='';
        }
        const message=now<rt.messageUntil?rt.message:'';
        const dist=Math.floor(rt.distance);if(frame%8===0||rt.state!=='playing')setHud(prev=>({score:rt.score,lives:rt.lives,health:rt.health,state:rt.state,message,distance:dist,coins:rt.coins,px:rt.body.x,pz:rt.body.z,collected:[...rt.collected],actors:Object.fromEntries([...rt.actors.entries()].map(([id,a])=>[id,{x:a.x,z:a.z,dead:a.dead,health:a.health}])),
            spectator:rt.spectator,spectatorId:rt.spectatorId,spectatorName:project.objects.find(o=>o.id===rt.spectatorId)?.name||'',freeCam:rt.freeCam,dead:rt.dead,
            respawnLeft:rt.dead?respawnSecondsLeft(now,rt.respawnAt):0,ammo:rt.ammo.magazine,reserve:rt.ammo.reserve,reloading:now<rt.ammo.reloadingUntil,
            feed:[...rt.feed],stamina:Math.round(rt.stamina),missionLabel:profileId==='endless'?'':rt.missionLabel,vars:{...rt.blueprintVars},deathReason:rt.deathReason,roundLeft:profileId==='fighting'?Math.max(0,Math.ceil(rt.fight.roundSeconds-(rt.elapsed-rt.fightRoundStart))):roundSecondsLeft(rt.elapsed,logic.systems),checkpoint:rt.checkpoint?.label||'',camYaw:rt.cameraYaw,camPitch:perspectiveRef.current==='first'?0:(logic.blueprint?.camera?.pitch??game.cameraPitch??24),camZoom:perspectiveRef.current==='first'?0.22:(logic.blueprint?.camera?.zoom??game.cameraZoom??1.35),camX:rt.camX,camY:rt.camY,camZ:rt.camZ,power:ENDLESS_POWERUPS.filter(d=>(rt.powerUntil[d.id]||0)>now).map(d=>`${d.icon} ${Math.ceil(((rt.powerUntil[d.id]||0)-now)/1000)}s`).join(' '),endlessChip:profileId==='endless'?`🏃 ${dist}m · 🏆 ${rt.score} · 🪙 ${rt.coins} · ×${endlessMultiplier(rt.distance,(rt.powerUntil.multiplier||0)>now)}${rt.endlessRun.chaserGap<2.6?' · 👮 perto!':''}`:'',endlessMission:profileId==='endless'?endlessMissionForHud(rt.endlessRun,rt.distance,rt.coins):'',vm:viewmodelState({firing:now<rt.attackUntil,reloading:now<rt.ammo.reloadingUntil,aiming:profileId==='fps'&&perspectiveRef.current==='first'&&active.has('camera'),crouching:active.has('crouch'),inCover:inCoverRef.current,sprinting:active.has('run'),moving:Math.hypot(rt.body.vx,rt.body.vz)>0.45})})); // v218 · v298 viewmodel
      }

      const endlessWorld=world.mode==='endless';
      const crouch=(active.has('crouch')||inCoverRef.current)&&rt.body.grounded; // v235 cover agachado
      const squash=now<rt.body.squashUntil?0.82:1;
      const airborne=!rt.body.grounded;
      if(Math.hypot(rt.body.vx,rt.body.vz)>0.35)rt.faceRy=Math.atan2(rt.body.vx,rt.body.vz)*180/Math.PI;
      const runtimeProject:Studio3DProject={...project,world:{...normalizeWorld3D(project.world),weather:rainOnRef.current?'rain':'clear'},objects:project.objects.map(o=>{
        if(o.id===rt.activeId){const fall=rt.dead&&pres.deathAnim?fallPose(now-rt.diedAt,endLife.playerFall,endLife.drama):null;const hop=rt.state==='won'&&endLife.celebrate?celebrateHop(now,0):null;return{...o,visible:o.visible&&(!rt.dead||!!fall?.visible)&&perspectiveRef.current!=='first',x:rt.body.x,y:rt.body.y+(rt.vehicleId?0.55:0)-(fall?.yDrop||0)+(hop?.yHop||0) /* v234 sem desvio: sola no chao */,z:rt.body.z,rx:fall?.rx||hop?.rx||0,rz:0,ry:rt.faceRy, // personagem-em-pe-v216
          sy:o.sy*(crouch?0.62:squash),animSpeed:animSpeedForVelocity(Math.hypot(rt.body.vx,rt.body.vz),active.has('run')),animPhase:now<rt.attackUntil?Math.max(0,(now-rt.attackStartedAt)/1000)+rt.attackSide*10:rt.gaitPhase,animation: /* v236 pose desde o ataque */rt.spectator?'idle' as const:now<rt.weaponSwapUntil?'wave' as const:now<rt.attackUntil?weaponAt(rt.weaponIndex).animation:rt.deepWater?'drown' as const:crouch?'crouch' as const:airborne?'jump' as const:(active.has('down')&&!active.has('up')&&!active.has('left')&&!active.has('right'))?'walkback' as const:active.has('run')&&(active.has('left')||active.has('right')||active.has('up')||active.has('down')||endlessWorld)?'run' as const:(active.has('left')||active.has('right')||active.has('up')||endlessWorld)?'walk' as const:'idle' as const};} // andar-realista-bracos-pes-poeira-sons-v219
        if(o.kind==='vehicle'){const vs=rt.vehicles.get(o.id);const driving=rt.vehicleId===o.id;
          if(driving&&vs){vs.x=rt.body.x;vs.z=rt.body.z;vs.ry=rt.faceRy;}
          const vx=vs?.x??o.x,vz=vs?.z??(o.z||0);const def=vehicleById(o.vehicleKind);
          return{...o,x:vx,z:vz,ry:vs?.ry??o.ry,rx:0,rz:0,animPhase:driving?rt.gaitPhase:0,animation:driving?'run' as const:'none' as const,
            y:groundAt(vx,vz)+(def.flies?1.15:def.floats?Math.max(0.35,waterY(world)-groundAt(vx,vz)+0.55):0.95)};} // v229
        if(endlessWorld)return{...o,visible:false};
        {const pose=rapierPoses.get(o.id);if(pose)return{...o,x:pose.x,y:pose.y,z:pose.z,rx:pose.rx,ry:pose.ry,rz:pose.rz,animation:'none' as const};} // v233 pose Rapier
        {const st=rt.actors.get(o.id);if(st){if(st.dead&&!st.deadAt)st.deadAt=now;if(!st.dead)st.deadAt=0;const fall=st.dead&&pres.deathAnim&&o.role==='enemy'?fallPose(now-st.deadAt,endLife.enemyFall,endLife.drama):null;const hop=rt.state==='won'&&endLife.celebrate&&!st.dead&&(o.role==='npc'||profileId==='sports')?celebrateHop(now,st.seed):null;const moving=Math.hypot(st.vx,st.vz)>0.18;return{...o,visible:o.visible&&(!st.dead||!!fall?.visible),x:st.x,z:st.z,
          y:groundAt(st.x,st.z)+(o.behavior==='fly'?1.65+Math.sin(now/280+st.seed)*0.22:o.kind==='animal'?0.62*(o.sy||1):0.92)-(fall?.yDrop||0)+(hop?.yHop||0),rx:fall?.rx||hop?.rx||0,rz:0,
          ry:moving?Math.atan2(st.vx,st.vz)*180/Math.PI:o.ry,animSpeed:animSpeedForVelocity(Math.hypot(st.vx,st.vz),false),animPhase:st.phase,
          animation:o.behavior==='fly'?'bounce' as const:moving?'walk' as const:o.kind==='animal'?'idle' as const:o.role==='npc'?'wave' as const:'idle' as const};}}
        if(o.role==='item'&&rt.collected.has(o.id))return{...o,visible:false};
        return{...o,doorOpen:o.kind==='house'?rt.doors.get(o.id)===true:o.doorOpen,y:o.kind==='plane'?o.y:(o.kind==='house'||o.kind==='stairs'||o.kind==='hole'?terrainHeightAt(world,o.x,o.z||0):groundAt(o.x,o.z||0))+Math.max(0.25,o.y+1.05)}; // v237 porta anima, estruturas no terreno
      })};
      // v229 arma na mao (pega real no ThreeViewport), sem objeto flutuante
      // v224 power-ups visiveis + foco da camara livre do espectador
      if(logic.systems.powerupsEnabled&&!endlessWorld){for(let i=0;i<4;i++){if(now<(rt.powerCollected.get(`power_${i}`)||0))continue;const def=powerupAt(i);
        const px2=player.x+Math.cos(i*Math.PI/2+0.6)*5.2,pz2=(player.z||0)+Math.sin(i*Math.PI/2+0.6)*5.2;
        runtimeProject.objects.push({...player,id:`__power_${i}`,name:`Power-up ${def.name}`,kind:'sphere',role:'item',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
          x:px2,z:pz2,y:groundAt(px2,pz2)+0.55+Math.sin(now/380+i)*0.12,sx:0.55,sy:0.55,sz:0.55,color:def.color,material:'lava',emissive:0.9,animation:'spin',visible:true} as typeof player);}}
      {const life=ambientLifeFor(world.environment,profileId); // v303 vida natural mapas abertos
       if(!endlessWorld&&(life.birds||life.groundAnimals)){const t=now/1000;
        for(let i=0;i<life.birds;i++){const a=t*0.14+i*(Math.PI*2/Math.max(1,life.birds)),r=11+i*2.3,bx=rt.body.x+Math.cos(a)*r,bz=rt.body.z+Math.sin(a)*r;
          runtimeProject.objects.push({...player,id:`__vida_passaro_${i}`,name:'Pássaro',kind:'animal',animalKind:'bird',role:'npc',behavior:'fly',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
            x:bx,z:bz,y:groundAt(bx,bz)+5.5+Math.sin(t*1.7+i)*0.7,ry:Math.atan2(-Math.sin(a),Math.cos(a))*180/Math.PI,sx:0.55,sy:0.55,sz:0.55,animation:'bounce',animSpeed:1.6,visible:true} as typeof player);}
        for(let i=0;i<life.groundAnimals;i++){const kind=life.kinds[1+i%Math.max(1,life.kinds.length-1)]||'rabbit';const a=t*0.05+i*2.4,r=6.5+i*1.8,ax=player.x+Math.cos(a)*r,az=(player.z||0)+Math.sin(a)*r;
          runtimeProject.objects.push({...player,id:`__vida_animal_${i}`,name:kind==='fox'?'Raposa':kind==='cat'?'Gato':'Coelho',kind:'animal',animalKind:kind as never,role:'npc',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
            x:ax,z:az,y:groundAt(ax,az)+0.45,ry:Math.atan2(-Math.sin(a),Math.cos(a))*180/Math.PI,sx:0.8,sy:0.8,sz:0.8,animation:'walk',animSpeed:1.1,visible:true} as typeof player);}}}
      if(rt.cheatCar&&!project.objects.some(o=>o.kind==='vehicle'))runtimeProject.objects.push({...player,id:'__cheat_car__',name:'Carro (cheat)',kind:'vehicle',vehicleKind:'car',role:'prop',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
        x:rt.vehicleId==='__cheat_car__'?rt.body.x:rt.body.x+2.2,z:rt.vehicleId==='__cheat_car__'?rt.body.z:rt.body.z,y:groundAt(rt.body.x+2.2,rt.body.z)+0.95,ry:rt.faceRy,animation:rt.vehicleId==='__cheat_car__'?'run':'none',visible:true} as typeof player); // v245
      if(rt.spectator&&rt.freeCam)runtimeProject.objects.push({...player,id:'__spectator_cam__',name:'Câmara livre',kind:'sphere',role:'prop',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
        x:rt.freeX,z:rt.freeZ,y:groundAt(rt.freeX,rt.freeZ)+0.95,sx:0.35,sy:0.35,sz:0.35,color:'#67e8f9',emissive:0.8,animation:'bounce',visible:true} as typeof player);
      if(endlessWorld){
        // v265 MAPA FECHADO Subway: o preview escondia os objetos estáticos
        // da cena no endless, por isso o corredor parecia cidade aberta.
        // Recicla paredes/arcos/luzes/carris com a distância: só 3 faixas
        // dentro, paredes junto à 1.ª/3.ª faixa, comboios no caminho.
        const closedMetro=String(logic.blueprint?.sceneKind||'').startsWith('endless-metro')||world.environment==='city';
        if(closedMetro){
          const seg=8, first=Math.floor((rt.distance-8)/seg)*seg;
          const addClosed=(id:string,name:string,x:number,yOff:number,z:number,sx:number,sy:number,sz:number,color:string,emissive=0,material='stone')=>{
            runtimeProject.objects.push({...player,id,name,kind:'cube',role:'prop',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
              x,z,y:groundAt(0,z)+yOff,sx,sy,sz,color,material,metallic:material==='metal'?0.5:0.05,emissive,animation:'none',visible:true} as typeof player);
          };
          for(let i=0;i<10;i++){
            const d=first+i*seg, z=-d-seg/2;
            for(const side of [-1,1] as const){
              addClosed(`__tunel-parede-${d}-${side}`,side<0?'Parede esquerda do túnel':'Parede direita do túnel',side*3.25,1.55,z,0.38,3.5,seg+0.08,'#475569');
              addClosed(`__tunel-plataforma-${d}-${side}`,side<0?'Plataforma esquerda':'Plataforma direita',side*2.82,0.22,z,0.55,0.28,seg+0.08,'#94a3b8');
              addClosed(`__tunel-luz-${d}-${side}`,'Luz do túnel',side*3.02,2.95,z,0.1,0.16,1.6,'#fef9c3',1.1,'smooth');
              addClosed(`__tunel-painel-${d}-${side}`,'Painel da estação',side*3.03,1.75,z+1.6,0.08,1.15,2.6,i%2?'#0ea5e9':'#f97316',0.22,'smooth');
            }
            addClosed(`__tunel-arco-${d}`,'Arco do túnel',0,3.32,z-seg/2+0.4,6.9,0.38,0.42,'#334155',0,'metal');
            addClosed(`__tunel-sinal-${d}`,'Sinal do metro',0,2.92,z-seg/2+0.12,1.7,0.42,0.1,'#16a34a',0.55,'smooth');
          }
          const railZ=-(rt.distance+28);
          for(const lane of [-1,0,1]){
            addClosed(`__via-balastro-${lane}`,'Via · balastro',lane*1.7,0.02,railZ,1.5,0.1,84,'#2f3742');
            for(const side of [-0.45,0.45]) addClosed(`__carril-${lane}-${side}`,'Carril',lane*1.7+side,0.12,railZ,0.09,0.09,84,'#cbd5e1',0,'metal');
          }
        }
        if(!hybridShooter&&rt.endlessRun.chaserGap<6)runtimeProject.objects.push({...player,id:'__perseguidor__',name:'Guarda perseguidor',kind:'character',role:'npc',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
          x:rt.body.x*0.7,z:rt.body.z+rt.endlessRun.chaserGap,y:groundAt(rt.body.x,rt.body.z+rt.endlessRun.chaserGap)+0.92,ry:180,sx:0.95,sy:0.95,sz:0.95,color:'#1e3a8a',animation:'run',animSpeed:1.4,animPhase:rt.gaitPhase,visible:true} as typeof player); // v318 perseguidor
        for(const ob of endlessObstacles(world,rt.distance,64)){
          const ahead=ob.distance-rt.distance; if(ahead<-1||ahead>64)continue;
          const train=ob.kind==='train'; // v250 comboio comprido na faixa, com frente/janelas
          const pdef=ob.kind==='powerup'?endlessPowerupForRow(Number(ob.id.replace('endless-power-',''))||0):null; // v300
          runtimeProject.objects.push({...player,id:ob.id,name:pdef?`Power-up ${pdef.name}`:ob.kind==='coin'?'Moeda':train?'Comboio':ob.kind==='ramp'?'Rampa para o comboio':ob.kind==='duck'?'Barra alta (rolar)':ob.kind==='jump'?'Barreira baixa (saltar)':'Bloco',
            kind:ob.kind==='coin'||pdef?'sphere':'cube',role:'prop',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
            x:ob.lane*1.7,z:-ob.distance-(train?3.2:0),y:groundAt(ob.lane*1.7,-ob.distance)+(ob.kind==='duck'?1.55:ob.kind==='coin'?1.15+(ob.y||0):pdef?1.25:train?1.05:ob.kind==='ramp'?0.35:0.75),
            sx:ob.kind==='coin'?0.34:pdef?0.58:train?1.45:1.25,sy:ob.kind==='duck'?0.5:ob.kind==='coin'?0.34:pdef?0.58:train?1.9:ob.kind==='ramp'?0.7:1.1,sz:train?7.5:ob.kind==='ramp'?2.6:0.6,rx:ob.kind==='ramp'?-24:0,
            color:pdef?pdef.color:ob.kind==='coin'?'#facc15':train?'#2563eb':ob.kind==='ramp'?'#22c55e':ob.kind==='duck'?'#f97316':ob.kind==='jump'?'#ef4444':'#64748b',material:train?'metal':'smooth',metallic:train?0.55:0.1,emissive:pdef?0.9:0,animation:pdef?'spin':'none',visible:true} as typeof player);
          if(train)runtimeProject.objects.push({...player,id:`${ob.id}-frente`,name:'Frente do comboio',kind:'cube',role:'prop',galleryId:undefined,imageUrl:undefined,textureGalleryId:undefined,textureImageUrl:undefined,glb:undefined,
            x:ob.lane*1.7,z:-ob.distance+0.62,y:groundAt(ob.lane*1.7,-ob.distance)+1.35,sx:1.18,sy:0.72,sz:0.12,color:'#bae6fd',material:'metal',emissive:0.35,animation:'none',visible:true} as typeof player);
        }
      }
      // Câmara perto e estável: segue o jogador com suavização, sem balançar.
      const camBlend=Math.min(1,dt*5.5);
      rt.camX+=(rt.body.x-rt.camX)*camBlend;rt.camY+=(rt.body.y-rt.camY)*Math.min(1,dt*4);rt.camZ+=(rt.body.z-rt.camZ)*(endlessWorld?1:camBlend);
      if(rt.spectator){const st=rt.actors.get(rt.spectatorId);const tx=rt.freeCam?rt.freeX:(st?.x??rt.body.x);const tz=rt.freeCam?rt.freeZ:(st?.z??rt.body.z);
        rt.camX+=(tx-rt.camX)*Math.min(1,dt*6);rt.camZ+=(tz-rt.camZ)*Math.min(1,dt*6);rt.camY+=((groundAt(tx,tz)+0.95)-rt.camY)*Math.min(1,dt*5);} // v224 camara no observado
      // v215 câmara segue sempre: direção do movimento define atrás/frente/lado/topo, yaw suavizado sem saltos
      if(Math.hypot(rt.body.vx,rt.body.vz)>0.35){rt.faceVx=rt.body.vx;rt.faceVz=rt.body.vz;}
      const anyDir=active.has('left')||active.has('right')||active.has('up')||active.has('down');
      // v228 deslize do dedo roda a camara (direita/esquerda/cima/baixo)
      {const sw=swipeRef.current;if(sw.yawDelta){rt.cameraYaw+=sw.yawDelta;sw.yawDelta=0;}
      else if(sw.pointerId<0&&sw.vel){const inertia=swipeInertiaStep(sw.vel,dt);rt.cameraYaw+=inertia.yawDelta;sw.vel=inertia.velocity;sw.manualUntil=Math.max(sw.manualUntil,performance.now()+350);}} // v236 inercia ao soltar
      const swipeManual=performance.now()<swipeRef.current.manualUntil||swipeRef.current.pointerId>=0;
      // v275 camara com logica: parado NUNCA roda sozinha; so realinha devagar
      // enquanto a pessoa anda e depois do deslize manual expirar. No endless
      // o deslize manual manda (offset limitado) e volta ao centro devagar.
      if(endlessWorld){const baseYaw=followCameraYaw(0,-1,rt.cameraMode,rt.cameraYaw);
        let off=((rt.cameraYaw-baseYaw+540)%360)-180;
        if(!swipeManual)off*=Math.exp(-1.1*dt);
        off=Math.max(-38,Math.min(38,off));rt.cameraYaw=baseYaw+off;}
      else if(anyDir&&!swipeManual){const targetYaw=followCameraYaw(rt.faceVx,rt.faceVz,rt.cameraMode,rt.cameraYaw);
        let yawDiff=((targetYaw-rt.cameraYaw+540)%360)-180;
        if(Math.abs(yawDiff)>2)rt.cameraYaw+=yawDiff*Math.min(1,dt*1.6);}
      const swapPh=rt.pendingSwapId?charSwapPhase(now-rt.swapStart):null;
      const firstPerson=perspectiveRef.current==='first'&&!rt.spectator; const cam={yaw:rt.cameraYaw,pitch:firstPerson?swipePitch(0,swipeRef.current.pitchOffset):swipePitch(followCameraPitch(rt.cameraMode,endlessWorld?24:(logic.blueprint?.camera?.pitch??game.cameraPitch??24))+(swapPh?.pitchAdd||0),swipeRef.current.pitchOffset),zoom:previewCameraZoom(endlessWorld?1.12:(logic.blueprint?.camera?.zoom??game.cameraZoom??1.35),firstPerson)*(swapPh?.zoomMul||1),firstPerson}; // v235 1a pessoa nos olhos, sem corpo a tapar
      runtimeProjectRef.current=runtimeProject; runtimeCameraRef.current=cam; runtimeFrameRef.current=frame; // v212 Three.js lê o estado físico
      // v204 céu a sério: azul, horizonte claro, sol e nuvens (nunca preto)
      if(threeActiveRef.current){ctx.clearRect(0,0,W,H);} // v212 cena é Three.js; canvas só partículas/pausa
      const skyTop=world.environment==='desert'?'#2f7fd0':world.environment==='snow'?'#7fb6e8':world.environment==='city'?'#3b6ea5':'#1d6fd1';
      if(!threeActiveRef.current){const grad=ctx.createLinearGradient(0,0,0,H);
      grad.addColorStop(0,skyTop);grad.addColorStop(0.55,'#9fd3f2');grad.addColorStop(0.78,'#e8f6ff');grad.addColorStop(1,'#cfe8d8');
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
      const sunX=W*0.82,sunY=H*0.14,sunR=Math.min(W,H)*0.045;
      const glow=ctx.createRadialGradient(sunX,sunY,sunR*0.4,sunX,sunY,sunR*5);
      glow.addColorStop(0,'rgba(255,236,170,.95)');glow.addColorStop(0.35,'rgba(255,214,110,.45)');glow.addColorStop(1,'rgba(255,214,110,0)');
      ctx.fillStyle=glow;ctx.fillRect(sunX-sunR*5,sunY-sunR*5,sunR*10,sunR*10);
      ctx.beginPath();ctx.arc(sunX,sunY,sunR,0,Math.PI*2);ctx.fillStyle='#fff3c4';ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.88)';
      for(let ci=0;ci<7;ci++){const cx=((ci*0.173+frame*0.00006)%1.15-0.07)*W,cy=H*(0.07+(ci%3)*0.055),cw=W*0.055;
        ctx.beginPath();ctx.ellipse(cx,cy,cw,cw*0.32,0,0,Math.PI*2);ctx.ellipse(cx+cw*0.55,cy+cw*0.08,cw*0.7,cw*0.26,0,0,Math.PI*2);ctx.fill();}}
      // graficos-3d-limpos-fullscreen-bola-v196: sem grelha sobre o terreno
      if(!world.enabled){ctx.strokeStyle='rgba(255,255,255,.12)';
      for(const line of projectGrid(cam,W,H,world)){ctx.beginPath();ctx.moveTo(line[0][0],line[0][1]);ctx.lineTo(line[1][0],line[1][1]);ctx.stroke();}}
      const [shakeX,shakeY]=screenShake(rt.shakePower,(now-rt.shakeAt)/1000);ctx.save();ctx.translate(shakeX,shakeY); // v209 tremor da cena
      for(const poly of (threeActiveRef.current?[]:projectScene(runtimeProject,frame,cam,W,H,{focusX:game.cameraFollow===false?player.x:rt.camX,focusY:rt.camY,focusZ:game.cameraFollow===false?(player.z||0):rt.camZ}))){ // v200 foco no jogador
        if(poly.spriteGalleryId||poly.spriteImageUrl){
          const url=(poly.spriteGalleryId?imageById.get(poly.spriteGalleryId):'')||poly.spriteImageUrl||'';
          const img=url?imageFor(url):null;
          ctx.beginPath();ctx.ellipse(poly.cx,poly.cy+4,Math.max(18,poly.size*0.34),Math.max(5,poly.size*0.07),0,0,Math.PI*2);
          ctx.fillStyle='rgba(0,0,0,.4)';ctx.fill();
          if(img?.complete&&img.naturalWidth){const ratio=img.naturalWidth/img.naturalHeight;
            let h=poly.size,w=poly.sizeX||poly.size;if(w/h>ratio)w=h*ratio;else h=w/ratio;
            ctx.drawImage(img,poly.cx-w/2,poly.cy-h,w,h);}
          else{ctx.font=`${Math.max(30,poly.size*0.62)}px serif`;ctx.textAlign='center';ctx.fillText('🧍',poly.cx,poly.cy-poly.size*0.3);}
          if(poly.spriteName){ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(poly.spriteName.slice(0,24),poly.cx,poly.cy+22);}
          continue;
        }
        const textureUrl=(poly.textureGalleryId?imageById.get(poly.textureGalleryId):'')||poly.textureImageUrl||'';drawTexturedPolygon(ctx,poly,textureUrl?imageFor(textureUrl):null); // assets-texturas-licenciados-v192ctx.beginPath();poly.points.forEach(([x,y],i)=>(i?ctx.lineTo(x,y):ctx.moveTo(x,y)));ctx.closePath();if(poly.objectId!=='__terrain__'&&poly.objectId!=='__water__'){ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=1;ctx.stroke();}
      }
      // v209 partículas por cima da cena, projetadas com a mesma câmara
      if(!pausedRef.current)rt.particles=stepParticles(rt.particles,dt);
      for(const pt of rt.particles){
        const [px,py,ps]=projectPoint3D([pt.x,pt.y,pt.z],cam,W,H,[game.cameraFollow===false?player.x:rt.camX,rt.camY,game.cameraFollow===false?(player.z||0):rt.camZ]);
        const r=Math.max(1.2,pt.size*ps*particleGrow(pt));
        ctx.globalAlpha=Math.max(0,Math.min(1,particleAlpha(pt)));
        ctx.fillStyle=pt.color;
        if(pt.kind==='confetti'){ctx.save();ctx.translate(px,py);ctx.rotate(pt.life*pt.spin);ctx.fillRect(-r,-r*0.45,r*2,r*0.9);ctx.restore();}
        else{ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
          if(pt.kind==='explosion'||pt.kind==='sparks'){ctx.globalAlpha*=0.35;ctx.beginPath();ctx.arc(px,py,r*2.1,0,Math.PI*2);ctx.fill();}}
      }
      ctx.restore();ctx.globalAlpha=1;
      if((pausedRef.current&&!logic.menuEnabled)||rt.state!=='playing'){
        ctx.fillStyle='rgba(0,0,0,.58)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff';ctx.textAlign='center';
        ctx.font=`bold ${Math.max(30,W*0.045)}px system-ui`;
        ctx.fillText(pausedRef.current?'⏸ Pausa':rt.state==='won'?'🏆 Ganhaste!':'💥 Fim do jogo',W/2,H/2-10);
        ctx.font='18px system-ui';ctx.fillText(pausedRef.current?'P / Start para continuar':`Pontos: ${rt.score} · R para jogar outra vez`,W/2,H/2+30);
      }
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop);
    return()=>{rapierDisposed=true;rapier?.free();navDisposed=true;nav?.dispose();nav=null;navPaths.clear();cancelAnimationFrame(raf);window.removeEventListener('resize',resize);ro?.disconnect();};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[runId]);

  const holdPointersRef=useRef(new Map<GameAction,Set<number>>());
  const [touchUI,setTouchUI]=useState(()=>typeof window!=='undefined'&&(window.matchMedia?.('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&Math.min(window.innerWidth,window.innerHeight)<900))); // v281 telemovel analogico; PC (rato fino) sem pad
  useEffect(()=>{ // v281: se o 1o toque chega depois (Android hibrido), analogico aparece; rato fino nunca
    if(typeof window==='undefined'||window.matchMedia?.('(pointer:fine)').matches&&!window.matchMedia?.('(pointer:coarse)').matches)return;
    const on=()=>{if(navigator.maxTouchPoints>0)setTouchUI(true);};
    window.addEventListener('touchstart',on,{passive:true,once:true});
    const mq=window.matchMedia?.('(pointer:coarse)'); const ch=()=>setTouchUI(!!mq?.matches);
    mq?.addEventListener?.('change',ch);
    return ()=>{window.removeEventListener('touchstart',on);mq?.removeEventListener?.('change',ch);};
  },[]);
  const [stick,setStick]=useState({x:0,y:0}); const stickRef=useRef(-1);
  const stickMove=(e:React.PointerEvent)=>{const r=(e.currentTarget as HTMLElement).getBoundingClientRect();let dx=(e.clientX-(r.left+r.width/2))/(r.width/2);let dy=(e.clientY-(r.top+r.height/2))/(r.height/2);const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}setStick({x:dx,y:dy});
    const set=(a:GameAction,on:boolean)=>{if(on){if(!actionsRef.current.has(a))pressedRef.current.add(a);actionsRef.current.add(a);}else actionsRef.current.delete(a);};
    set('left',dx<-0.35);set('right',dx>0.35);if(profileId!=='endless'){set('up',dy<-0.35);set('down',dy>0.35);}};
  const stickEnd=()=>{stickRef.current=-1;setStick({x:0,y:0});for(const a of ['left','right','up','down'] as GameAction[])actionsRef.current.delete(a);};
  const hold=(action:GameAction)=>({
    onPointerDown:(e:React.PointerEvent)=>{e.preventDefault();startAudio();
      try{(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);}catch{/* ok */}
      const set=holdPointersRef.current.get(action)||new Set<number>();set.add(e.pointerId);holdPointersRef.current.set(action,set);
      if(!actionsRef.current.has(action))pressedRef.current.add(action);actionsRef.current.add(action);},
    onPointerUp:(e:React.PointerEvent)=>{const set=holdPointersRef.current.get(action);set?.delete(e.pointerId);
      if(!set?.size)actionsRef.current.delete(action);},
    onPointerCancel:(e:React.PointerEvent)=>{const set=holdPointersRef.current.get(action);set?.delete(e.pointerId);
      if(!set?.size)actionsRef.current.delete(action);},
    onLostPointerCapture:(e:React.PointerEvent)=>{const set=holdPointersRef.current.get(action);set?.delete(e.pointerId);
      if(!set?.size)actionsRef.current.delete(action);},
    onContextMenu:(e:React.MouseEvent)=>e.preventDefault(),
  });
  const btn='rounded-full bg-white/14 backdrop-blur border border-white/25 text-white font-black flex items-center justify-center touch-none select-none active:bg-emerald-400 active:text-emerald-950 shadow-xl';

  const openNewTab=()=>{
    const data=JSON.stringify({name:project.name,world:normalizeWorld3D(project.world),game:{...game,controlProfile:profileId},
      objects:project.objects.filter(o=>o.visible).map(o=>({name:o.name,kind:o.kind,role:o.role,color:o.color,x:o.x,y:o.y,z:o.z,sx:o.sx,sy:o.sy,sz:o.sz,
        glb:o.kind==='glb'&&o.glb?{positions:o.glb.positions,indices:o.glb.indices,faceColors:o.glb.faceColors}:undefined,
        img:o.galleryId?imageById.get(o.galleryId)||o.imageUrl||'':o.imageUrl||''}))}).replace(/</g,'\\u003c');
    const html=`<!doctype html><html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${project.name.replace(/</g,'')}</title>
<style>html,body{margin:0;height:100%;background:#050706;color:#fff;font-family:system-ui;overflow:hidden}canvas{position:fixed;inset:0;width:100%;height:100%;touch-action:none}
#hud{position:fixed;top:0;left:0;right:0;padding:12px;text-align:center;font-weight:800;text-shadow:0 2px 8px #000;z-index:2}
.pad{position:fixed;bottom:18px;z-index:2;display:grid;grid-template-columns:repeat(3,min(14vw,58px));grid-template-rows:repeat(3,min(14vw,58px));gap:4px}
.pad button,.acts button{border-radius:999px;border:1px solid #ffffff55;background:#ffffff22;color:#fff;font-size:22px;font-weight:900;touch-action:none}
.acts{position:fixed;right:12px;bottom:18px;z-index:2;display:grid;grid-template-columns:repeat(2,min(16vw,64px));gap:8px}.acts button{height:min(16vw,64px)}
#fs{position:fixed;top:48px;right:12px;z-index:3;padding:10px 14px;border-radius:12px;border:0;background:#34d399;font-weight:900}</style>
<canvas id="c"></canvas><div id="hud"></div><button id="fs">⛶ Tela cheia</button>
<div class="pad" style="left:14px"><span></span><button data-a="up">▲</button><span></span><button data-a="left">◀</button><button data-a="down">▼</button><button data-a="right">▶</button></div>
<div class="acts"><button data-a="attack">X</button><button data-a="interact">Y</button><button data-a="crouch">B</button><button data-a="jump">A</button></div>
<script>const D=${data},cv=document.getElementById('c'),x=cv.getContext('2d'),keys=new Set();let px=0,py=0,pz=0,vy=0,score=0,lives=D.game.lives||3,got=new Set(),last=performance.now(),paused=false,msg='';
const P=D.objects.find(o=>o.role==='player')||D.objects[0];px=P?P.x:0;pz=P?P.z||0:0;const imgs={};D.objects.forEach(o=>{if(o.img){const i=new Image();i.src=o.img;imgs[o.name]=i}});
function resize(){cv.width=innerWidth*Math.min(2,devicePixelRatio||1);cv.height=innerHeight*Math.min(2,devicePixelRatio||1)}addEventListener('resize',resize);resize();
document.getElementById('fs').onclick=async()=>{await document.documentElement.requestFullscreen().catch(()=>{});screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})};
const KM={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',' ':'jump',c:'crouch',Shift:'run',j:'attack',f:'attack',e:'interact',q:'camera',p:'pause',r:'restart'};
addEventListener('keydown',e=>{const a=KM[e.key]||KM[e.key.toLowerCase()];if(a){e.preventDefault();if(a==='pause')paused=!paused;if(a==='restart')location.reload();keys.add(a)}});
addEventListener('keyup',e=>keys.delete(KM[e.key]||KM[e.key.toLowerCase()]));
document.querySelectorAll('[data-a]').forEach(b=>{const a=b.dataset.a,ptrs=new Set();b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}ptrs.add(e.pointerId);keys.add(a)};const up=e=>{ptrs.delete(e.pointerId);if(!ptrs.size)keys.delete(a)};b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up});
function padKeys(){const g=[...(navigator.getGamepads?navigator.getGamepads():[])].find(Boolean),s=new Set();if(!g)return s;const ax=g.axes[0]||0,ay=g.axes[1]||0,b=i=>g.buttons[i]&&g.buttons[i].pressed;
if(ax<-.28||b(14))s.add('left');if(ax>.28||b(15))s.add('right');if(ay<-.28||b(12))s.add('up');if(ay>.28||b(13))s.add('down');
if(b(0))s.add('jump');if(b(1))s.add('crouch');if(b(2)||b(7))s.add('attack');if(b(3))s.add('interact');if(b(6)||b(4))s.add('run');if(b(5))s.add('camera');return s}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;const A=new Set([...keys,...padKeys()]),sp=(D.game.moveSpeed||3.2)*(A.has('run')?1.8:A.has('crouch')?.45:1);
if(!paused){let dx=((A.has('right')?sp:0)-(A.has('left')?sp:0))*dt,dz=((A.has('down')?sp*.82:0)-(A.has('up')?sp*.82:0))*dt;
const solids=D.objects.filter(o=>o.role!=='player'&&o.role!=='item'&&o.kind!=='plane');
const hit=(x,z)=>solids.some(o=>Math.abs(x-o.x)<.34+Math.max(.22,Math.abs(o.sx||1)*.46)&&Math.abs(z-(o.z||0))<.34+Math.max(.22,Math.abs(o.sz||1)*.46)&&py<Math.max(.25,(o.y||0)+1.05)+Math.max(.2,o.sy||1)*.5-.48);
if(!hit(px+dx,pz))px+=dx;if(!hit(px,pz+dz))pz+=dz;
if(A.has('jump')&&py<=.01)vy=D.game.jumpPower||6.2;vy=Math.max(-22,vy-(D.game.gravity||14)*dt);py+=vy*dt;if(py<0){py=0;vy=0} // v200 nunca atravessa chão/paredes
const halfW=Math.max(4,(D.world?D.world.size:48)/2-0.6);px=Math.max(-halfW,Math.min(halfW,px));if(D.world&&D.world.mode==='endless'){pz=((pz%D.world.loopLength)+D.world.loopLength)%D.world.loopLength-D.world.loopLength/2}else{pz=Math.max(-halfW,Math.min(halfW,pz))}
D.objects.filter(o=>o.role==='item'&&!got.has(o.name)).forEach(o=>{if(Math.abs(px-o.x)<.55&&Math.abs(pz-(o.z||0))<.8&&Math.abs(py-o.y)<.9){got.add(o.name);score+=10;msg='⭐ +10'}})}
document.getElementById('hud').textContent='▶ '+D.name+' · 🏆 '+score+'/'+(D.game.scoreTarget||30)+' · ❤️ '+lives+' · WASD/setas · Espaço saltar · J atacar · E interagir · Shift correr · C agachar · Q câmara · P pausa · gamepad '+(msg?'· '+msg:'');
const W=cv.width,H=cv.height,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1d6fd1');g.addColorStop(.55,'#9fd3f2');g.addColorStop(.8,'#e8f6ff');g.addColorStop(1,'#cfe8d8');x.fillStyle=g;x.fillRect(0,0,W,H);x.beginPath();x.arc(W*.82,H*.14,Math.min(W,H)*.045,0,7);x.fillStyle='#fff3c4';x.fill();
const sx=v=>W/2+v*W*.11,sy=(v,z)=>H*.72-v*H*.16+(z||0)*H*.045;
D.objects.slice().sort((a,b)=>(a.z||0)-(b.z||0)).forEach(o=>{if(o.role==='item'&&got.has(o.name))return;const isP=o===P,cx=sx(isP?px:o.x),cy=sy(isP?py:o.y,isP?pz:o.z),s=H*.16*(1+(isP?pz:o.z||0)*.06),img=imgs[o.name];
x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.ellipse(cx,cy+5,s*.36,s*.07,0,0,7);x.fill();
if(o.glb&&o.glb.positions){const P2=o.glb.positions,I2=o.glb.indices,sc=s/1.9;
for(let t=0;t+2<I2.length;t+=3){x.beginPath();for(let k=0;k<3;k++){const vi=I2[t+k]*3,vx=cx+P2[vi]*sc*(o.sx||1),vy=cy-s/2-P2[vi+1]*sc*(o.sy||1);k?x.lineTo(vx,vy):x.moveTo(vx,vy)}x.closePath();x.fillStyle=(o.glb.faceColors&&o.glb.faceColors[t/3])||o.color||'#10b981';x.fill()}}
else if(img&&img.complete&&img.naturalWidth){const ratio=img.naturalWidth/img.naturalHeight;let h=s,w=s*.72;if(w/h>ratio)w=h*ratio;else h=w/ratio;x.drawImage(img,cx-w/2,cy-h,w,h)}else{x.fillStyle=o.color||'#10b981';x.fillRect(cx-s*.3,cy-s*.78,s*.6,s*.78)}
x.fillStyle='#fff';x.font='bold 13px system-ui';x.textAlign='center';x.fillText(o.name,cx,cy+20)});
if(paused||score>=(D.game.scoreTarget||30)){x.fillStyle='rgba(0,0,0,.6)';x.fillRect(0,0,W,H);x.fillStyle='#fff';x.font='bold 44px system-ui';x.textAlign='center';x.fillText(paused?'⏸ Pausa':'🏆 Ganhaste!',W/2,H/2)}
requestAnimationFrame(loop)}requestAnimationFrame(loop)</`+`script></html>`;
    const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));
    window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000);
  };

  return (
    <div ref={rootRef} data-game-preview="memoria-semantica-recast-mapa-projeto-partilha-v238 casas-portas-escadas-subterraneo-folego-missoes-projeto-v237 imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235 pes-chao-personagens-variados-export-pwa-apk-v234 rapier-kaykit-kenney-v233 morte-mensagens-ambiente-contagem-publico-v232 sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231 swipe-opcional-lava-mortal-agua-aviso-v230 skins-acessorios-armas-veiculos-fontes-glb-v229 glb-npc-inimigo-heroi-bracos-swipe-camara-v228 soco-fisica-sem-atravessar-vida-hud-opcional-v227 agua-real-todos-glb-cara-heroi-chat-opcional-v226 modo-espectador-sistemas-tradicionais-v224 comandos-ecra-troca-arma-personagem-chuva-v223 game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218 camara-segue-frente-tras-toast-v215 preview-threejs-personagem-mapa-realista-v212 audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204 fisicas-terreno-camara-sprites-3ias-v200 preview-fullscreen-controlos-v190 texturas-materiais-animacao-realista-v191 assets-texturas-licenciados-v192 mundo-grande-terreno-ambientes-v194 mundo-infinito-loop-mapa-ia-viewport-v195"
      className="fixed inset-0 z-[80] text-zinc-100 overflow-hidden" data-preview="lista-ux-teste-passo-v343" style={{background:PREVIEW_SKY_BACKGROUND}} role="dialog" aria-label="Jogo em tela cheia">
      <style>{`[role=dialog] button{min-height:44px;min-width:44px}`}</style>
      {player&&threeActive&&<ThreeViewport project={{...project,world:{...normalizeWorld3D(project.world),weather:rainOn?'rain':'clear',timeOfDay:previewTimeOfDay(profileId,normalizeWorld3D(project.world).timeOfDay) as any}}} frame={0} camera={{yaw:logic.blueprint?.camera?.yaw??game.cameraYaw??0,pitch:logic.perspective==='first'?0:(logic.blueprint?.camera?.pitch??game.cameraPitch??24),zoom:initialPreviewZoom(logic.blueprint?.camera?.zoom??game.cameraZoom,logic.perspective==='first'),firstPerson:logic.perspective==='first'} as any}
        quality={loadQuality()} imageById={imageById} focusId={hud.spectator?(hud.freeCam?'__spectator_cam__':hud.spectatorId||activeId||player.id):activeId||player.id} onError={()=>setThreeFailed(true)}
        projectRef={runtimeProjectRef} cameraRef={runtimeCameraRef} frameRef={runtimeFrameRef} weaponId={weaponsOn?weaponAt(weaponIndex).id:'punho'}
        className="absolute inset-0 block w-full h-full touch-none" />}
      {player
        ? <canvas ref={canvasRef} className="absolute inset-0 w-full h-full touch-none" />
        : <div className="absolute inset-0 grid place-items-center p-6 text-center">Ainda não há jogador visível. Volta ao estúdio e diz no chat: “corrige o jogo”.</div>}
      {/* v228 deslizar o dedo no ecra roda a camara; botoes/HUD ficam por cima (z-20+) */}
      {player&&swipeCameraOn&&<div {...swipeHandlers} aria-label="Desliza o dedo para rodar a câmara" data-swipe-camera="swipe-animais-semaforos-som-espacial-v236"
        className="absolute inset-0 z-[5] touch-none select-none" />}

      <header className="absolute top-0 inset-x-0 z-20 pointer-events-none [&_button]:pointer-events-auto px-3 pt-safe pb-2 flex items-center gap-2 bg-gradient-to-b from-black/75 to-transparent">
        <button type="button" onClick={onClose} className="min-h-[44px] px-3 rounded-xl bg-white/14 backdrop-blur text-sm font-bold flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4"/> Estúdio</button>
        <div className="flex-1 min-w-0">
          <h2 className="font-black truncate drop-shadow">▶ {gameLabel}</h2>
          <p className="hidden sm:block text-[11px] text-zinc-200 truncate">{game.objective} · {worldLabel(project.world)} · {profile.icon} {profile.name}{padName?` · 🎮 ${padName}`:''}</p>
        </div>
        <button type="button" onClick={()=>{if(logic.menuEnabled)setMenu(true);else togglePause();}} aria-label={paused?'Continuar':'Pausa'} className="min-h-[48px] px-3 rounded-xl bg-white/14 backdrop-blur flex items-center justify-center gap-1.5 text-sm font-black">
          {paused?<Play className="w-5 h-5"/>:<Pause className="w-5 h-5"/>}{paused?'Continuar':'Pausa'}</button>
        {!menuOpen&&<button type="button" onClick={()=>setShowMore(v=>!v)} aria-expanded={showMore} aria-label="Mais opções do jogo" className="w-11 h-11 rounded-xl bg-white/14 backdrop-blur flex items-center justify-center text-lg font-black">⋯</button>}
        {!menuOpen&&<button type="button" onClick={()=>void enterFullscreen()} aria-label="Tela cheia" className="w-11 h-11 rounded-xl bg-emerald-400 text-emerald-950 flex items-center justify-center"><Expand className="w-5 h-5"/></button>}
      </header>
      {/* v315 zona topo-centro: só o essencial do género, um chip, sem sobrepor */}
      {(()=>{const parts:string[]=[];
        if(hud.vars?.onda!=null)parts.push(`🌊 Onda ${Math.round(hud.vars.onda)} · restam ${Math.round(hud.vars.inimigos_restantes||0)}`);
        if(profileId==='sports'||profileId==='sandbox-sports'||profileId==='sandbox-sports-shooter')parts.push(`⚽ ${Math.round(hud.vars?.golos||0)} golos`);
        if(logic.systems.roundTimerSeconds>0&&profileId!=='hide')parts.push(`⏱️ ${hud.roundLeft}s`); // v332 esconde mostra Tempo+Estado próprio
        if(profileId==='fishing')parts.push(`🐟 ${Math.round(hud.vars?.peixes||0)} peixes`);
        // v332 HUD nomeado terror/esconde: Flash/Bateria, Lanterna, Tempo+Estado
        if(profileId==='horror'&&logic.blueprint?.variant==='horror-cameras')parts.push(`📹 CAM ${Math.round(hud.vars?.camara_atual||1)} · ${['Cozinha','Corredor','Biblioteca','Quarto','Entrada'][Math.max(0,Math.min(4,Math.round(hud.vars?.camara_atual||1)-1))]} · ⚡ Flash ${Math.round(hud.vars?.flashes_certos||0)}/3 · 🔋 Bateria ${Math.round(hud.vars?.bateria??100)}%`);
        else if(profileId==='horror'&&logic.blueprint?.variant==='horror-house')parts.push(`🔦 Lanterna · 🔋 Bateria ${Math.round(hud.vars?.bateria??100)}% · 😱 Sustos ${Math.round(hud.vars?.sustos||0)} · 🚪 SAÍDA`);
        else if(profileId==='horror')parts.push(`🔦 Lanterna · 🔋 Bateria ${Math.round(hud.vars?.bateria??100)}% · 🔑 Chaves ${Math.round(hud.vars?.chaves||0)}/${Math.round(hud.vars?.chaves_total||3)}`);
        if(profileId==='hide')parts.push(`⏱️ Tempo ${Math.max(0,Math.round(hud.vars?.tempo_restante??90))}s · Estado: ${(hud.vars?.detetado||0)>0?'👀 À vista':'🫥 Escondido'}`);
        if(profileId==='endless'&&hud.endlessChip)parts.push(hud.endlessChip); // v318 chip único: distância·pontos·moedas·×
        else if(profileId==='platform')parts.push(`⭐ ${hud.collected.filter(id=>/estrela/i.test(project.objects.find(o=>o.id===id)?.name||'')).length}/4 estrelas`); // v347 só estrelas, sem taça/moedas/corações
        else if(logic.hud.scoreEnabled&&profileId==='puzzle')parts.push(`🏆 ${hud.score}`);
        if(logic.hud.coinsEnabled&&logic.coinsEnabled&&hudGenre==='adventure')parts.push(`🪙 ${hud.coins}`);
        if(hud.power)parts.push(hud.power);
        return parts.length?<div className="absolute z-20 top-[64px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 w-[min(92vw,560px)] pointer-events-none"><p className="px-3.5 py-1.5 rounded-2xl bg-black/60 backdrop-blur border border-white/20 text-sm font-black text-center leading-snug break-words max-w-full" aria-label="Estado do jogo">{parts.join('  ·  ')}</p>{hud.endlessMission&&<p className="px-3 py-0.5 rounded-2xl bg-black/45 backdrop-blur text-[11px] font-bold text-emerald-200 text-center leading-snug break-words max-w-full">{hud.endlessMission}</p>}</div>:null;})()}
      {/* v315 zona baixo-centro: arma atual + munições grandes, toca/desliza para trocar */}
      {weaponsOn&&logic.systems.ammoEnabled&&weaponAt(weaponIndex).magazine>0&&!menuOpen&&<button type="button" aria-label={`Arma atual ${weaponAt(weaponIndex).name}, munições ${hud.ammo} de ${hud.reserve}. Tocar para trocar de arma`}
        onClick={()=>{startAudio();weaponRequestRef.current=true;}}
        onTouchStart={(e)=>{(e.currentTarget as any)._sx=e.touches[0].clientX;}}
        onTouchEnd={(e)=>{const dx=e.changedTouches[0].clientX-((e.currentTarget as any)._sx||0);if(Math.abs(dx)>36){startAudio();weaponRequestRef.current=true;}}}
        className="absolute z-30 left-1/2 -translate-x-1/2 bottom-[max(14px,env(safe-area-inset-bottom))] min-h-[56px] px-4 rounded-2xl bg-black/65 backdrop-blur border border-white/25 text-left shadow-xl">
        <span className="block text-[11px] font-black uppercase tracking-wide text-zinc-300">{weaponAt(weaponIndex).icon} {weaponAt(weaponIndex).name}{logic.weaponEffect&&logic.weaponEffect!=='nenhum'?` · ${logic.weaponEffect}`:''} <span className="text-zinc-400 normal-case">⇄ {weaponAt(nextLoadoutIndex(weaponIndex,loadout)).name}</span></span>
        <span className={`block text-2xl leading-none font-black ${hud.ammo===0?'text-red-400':hud.ammo<=3?'text-amber-300':'text-white'}`}>{hud.reloading?'A recarregar…':<>{hud.ammo}<span className="text-base text-zinc-400"> / {hud.reserve}</span></>}</span>
      </button>}

      {logic.hud.healthEnabled&&!(profileId==='endless'&&!hybridShooter)&&logic.hud.healthStyle!=='bar'&&<p className="absolute z-20 top-[118px] left-3 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur border border-white/20 font-black flex items-center gap-1" aria-label={`Vida ${Math.round(hud.health)} de ${logic.hud.healthMax}`}>
        {logic.hud.healthStyle==='hearts'?Array.from({length:5},(_,i)=><Heart key={i} className="w-4 h-4" style={{color:i<heartsFilled(hud.health,logic.hud.healthMax)?logic.hud.healthColor:'rgba(255,255,255,.25)'}} fill={i<heartsFilled(hud.health,logic.hud.healthMax)?logic.hud.healthColor:'transparent'}/>):<>{logic.hud.healthIcon} {Math.round(hud.health)}/{logic.hud.healthMax}</>}</p>}
      {logic.hud.healthEnabled&&!(profileId==='endless'&&!hybridShooter)&&logic.hud.healthStyle==='bar'&&<div className="absolute z-20 top-[118px] left-3 w-[min(38vw,200px)]" role="meter" aria-label="Barra de vida" aria-valuemin={0} aria-valuemax={logic.hud.healthMax} aria-valuenow={Math.round(hud.health)}>
        <div className="flex items-center gap-1.5 text-[11px] font-black drop-shadow">
          {logic.hud.healthIconUrl?<img src={logic.hud.healthIconUrl} alt="" className="w-5 h-5 rounded object-cover"/>:<span aria-hidden>{logic.hud.healthIcon}</span>}
          <span>{Math.round(hud.health)}/{logic.hud.healthMax} · {Math.round(healthPercent(hud.health,logic.hud.healthMax))}%</span></div>
        {/* v229 barra estilo GTA: segmentada, baixa com dano, fantasma branco */}
        <div className="relative h-3.5 rounded-[4px] bg-black/70 border border-white/40 overflow-hidden shadow-lg">
          <div className="absolute inset-y-0 left-0 bg-white/70 transition-[width] duration-700 delay-300" style={{width:`${healthPercent(hud.health,logic.hud.healthMax)}%`}}/>
          <div className="absolute inset-y-0 left-0 transition-[width] duration-200" style={{width:`${healthPercent(hud.health,logic.hud.healthMax)}%`,background:healthPercent(hud.health,logic.hud.healthMax)<=25?'linear-gradient(180deg,#fdba74,#ea580c)':`linear-gradient(180deg,${logic.hud.healthColor}cc,${logic.hud.healthColor})`}}/>
          <div className="absolute inset-0" style={{background:'repeating-linear-gradient(90deg,transparent 0 18px,rgba(0,0,0,.55) 18px 20px)'}}/>
        </div>
      </div>}
      {profileId==='fighting'&&(()=>{const rival=project.objects.find(o=>o.role==='enemy'&&o.visible);const rivalMax=rival?.actorHealth??10;const rivalHp=rival?Math.max(0,hud.actors[rival.id]?.health??rivalMax):rivalMax;const rivalPct=Math.round(rivalHp/rivalMax*100);return <div className="absolute z-20 top-[118px] right-3 w-[min(38vw,200px)]" role="meter" aria-label={`Vida do rival ${rivalPct}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={rivalPct}>
        <div className="flex items-center justify-end gap-1.5 text-[11px] font-black drop-shadow"><span>🥊 Ronda {hud.vars.ronda||1}/3 · Vitórias {hud.vars.vitorias_jogador||0}–{hud.vars.vitorias_rival||0} · Rival {rivalPct}%</span></div>
        <div className="relative h-3.5 rounded-[4px] bg-black/70 border border-white/40 overflow-hidden shadow-lg"><div className="absolute inset-y-0 right-0 bg-violet-400 transition-[width] duration-200" style={{width:`${rivalPct}%`}}/></div>
      </div>;})()}
      {!!hud.message&&<div className="absolute z-20 top-[168px] left-1/2 max-w-[92vw] text-center -translate-x-1/2 px-4 py-2 rounded-full bg-black/65 backdrop-blur font-bold text-sm">{hud.message}</div>}
      {!!hud.missionLabel&&<div className="absolute z-20 top-[214px] left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-amber-400/90 text-amber-950 font-black text-xs max-w-[92vw] truncate" aria-label="Missão atual">{hud.missionLabel}</div>}
      {logic.staminaEnabled!==false&&hud.stamina<99&&<div className="absolute z-20 left-3 top-[166px] w-[min(34vw,170px)]" role="meter" aria-label="Fôlego" aria-valuemin={0} aria-valuemax={100} aria-valuenow={hud.stamina}>
        <p className="text-[11px] font-black drop-shadow">😮‍💨 Fôlego {hud.stamina}%{hud.stamina<=1?' · cansado':''}</p>
        <div className="h-2.5 rounded-full bg-black/70 border border-white/40 overflow-hidden"><div className="h-full transition-[width] duration-150" style={{width:`${hud.stamina}%`,background:hud.stamina<25?'#f97316':'#38bdf8'}}/></div>
      </div>}
      {!menuOpen&&showMore&&<div className="absolute z-30 left-3 top-[64px] flex flex-col gap-1.5 max-w-[78vw] rounded-2xl bg-zinc-950/90 backdrop-blur border border-white/20 p-2 pointer-events-auto">        {candidates.length>1&&<div className="flex gap-1.5 overflow-x-auto max-w-[72vw] pb-1" aria-label="Trocar personagem">
          {candidates.map(c=><button key={c.id} type="button" aria-pressed={c.id===activeId}
            onClick={()=>{startAudio();switchRequestRef.current=c.id;}}
            className={`min-h-[44px] px-2.5 rounded-full backdrop-blur border text-xs font-black ${c.id===activeId?'bg-emerald-400 text-emerald-950 border-emerald-200':'bg-black/55 text-white border-white/25'}`}>🧍 {c.name.slice(0,14)}</button>)}
        </div>}
        <div className="flex flex-wrap gap-1.5 max-w-[72vw]">
          <button type="button" onClick={()=>{setShowMore(false);setShowControls(true);}} aria-label="Controlos" className="min-h-[44px] px-3 rounded-full bg-black/55 backdrop-blur border border-white/25 text-xs font-black">🎮 Controlos</button>
          <button type="button" aria-label={audioOn?'Desligar som':'Ligar som'} aria-pressed={audioOn} onClick={()=>{const next=saveAudioProfile({...audioProfileRef.current,enabled:!audioOn});audioProfileRef.current=next;setAudioOn(next.enabled);if(next.enabled){audioStartedRef.current=false;startAudio();playGameAudio(next,'ui');}else{stopSceneAudio();audioStartedRef.current=false;}}} className="min-h-[44px] px-3 rounded-full bg-black/55 backdrop-blur border border-white/25 text-xs font-black">{audioOn?'🔊 Som':'🔇 Som'}</button>
          {weaponsOn&&loadout.length>1&&<button type="button" onClick={()=>{startAudio();weaponRequestRef.current=true;}} aria-label="Trocar arma"
            className="min-h-[44px] px-3 rounded-full bg-black/55 backdrop-blur border border-white/25 text-xs font-black">🔄 {weaponAt(weaponIndex).icon} {weaponAt(weaponIndex).name}</button>}
          {logic.systems.spectatorEnabled&&<button type="button" onClick={()=>{startAudio();spectatorRequestRef.current=9;}} aria-pressed={hud.spectator} aria-label="Modo espectador"
            className={`min-h-[44px] px-3 rounded-full backdrop-blur border text-xs font-black ${hud.spectator?'bg-cyan-300 text-cyan-950 border-cyan-100':'bg-black/55 text-white border-white/25'}`}>👁️ Espectador</button>}
          {logic.systems.ammoEnabled&&<button type="button" onClick={()=>{reloadRequestRef.current=true;}} aria-label="Recarregar"
            className="min-h-[44px] px-3 rounded-full bg-black/55 backdrop-blur border border-white/25 text-xs font-black">🧨 Recarregar</button>}
          {logic.systems.scoreboardEnabled&&<button type="button" onClick={()=>setShowScoreboard(v=>!v)} aria-pressed={showScoreboard} aria-label="Placar"
            className="min-h-[44px] px-3 rounded-full bg-black/55 backdrop-blur border border-white/25 text-xs font-black">🏆 Placar</button>}
          {sanitizeCheats(logic.cheats).enabled&&<button type="button" onClick={()=>setCheatsOpen(v=>!v)} aria-pressed={cheatsOpen} aria-label="Cheats deste jogo"
            className={`min-h-[44px] px-3 rounded-full backdrop-blur border text-xs font-black ${cheatsOpen?'bg-amber-400 text-amber-950 border-amber-200':'bg-black/55 text-white border-white/25'}`}>🎮 Cheats{cheatsOnUi.length?` ${cheatsOnUi.length}`:''}</button>}
          {logic.chatEnabled&&<button type="button" onClick={()=>setChatOpen(v=>!v)} aria-pressed={chatOpen} aria-label="Chat do jogo"
            className={`min-h-[44px] px-3 rounded-full backdrop-blur border text-xs font-black ${chatOpen?'bg-emerald-400 text-emerald-950 border-emerald-200':'bg-black/55 text-white border-white/25'}`}>💬 Chat{chatMessages.length?` ${chatMessages.length}`:''}</button>}
          {rainOnRelevant&&<button type="button" onClick={()=>setRainOn(v=>!v)} aria-pressed={rainOn} aria-label="Chuva"
            className={`min-h-[44px] px-3 rounded-full backdrop-blur border text-xs font-black ${rainOn?'bg-sky-400 text-sky-950 border-sky-200':'bg-black/55 text-white border-white/25'}`}>🌧️ Chuva</button>}
          {perspectiveOn&&<button type="button" onClick={()=>setPerspective(v=>v==='first'?'third':'first')} aria-pressed={perspective==='first'} aria-label="Primeira ou terceira pessoa"
            className="min-h-[44px] px-3 rounded-full bg-black/55 backdrop-blur border border-white/25 text-xs font-black">{perspectiveLabel(perspective)}</button>}
          {coverOn&&<button type="button" onClick={()=>{startAudio();coverRequestRef.current=true;}} aria-pressed={inCover} aria-label="Encostar à parede"
            className={`min-h-[44px] px-3 rounded-full backdrop-blur border text-xs font-black ${inCover?'bg-amber-300 text-amber-950 border-amber-100':'bg-black/55 text-white border-white/25'}`}>🧱 Encostar</button>}
        </div>
      </div>}
      {/* v226 chat OPCIONAL: so existe se logic.chatEnabled (pedido da pessoa) */}
      {sanitizeCheats(logic.cheats).enabled&&cheatsOpen&&<section className="absolute z-40 right-2 bottom-[min(58vw,236px)] w-[min(88vw,340px)] max-h-[62dvh] overflow-y-auto rounded-2xl bg-zinc-950/94 backdrop-blur border border-amber-300/40 p-2.5 space-y-2" aria-label="Cheats deste jogo">
          <p className="text-xs font-black">🎮 Cheats deste jogo <span className="font-semibold text-zinc-400">(só porque pediste)</span></p>
          <div className="grid grid-cols-2 gap-1.5">{CHEATS.map(c=><button key={c.id} type="button" aria-pressed={cheatsOnUi.includes(c.id)} onClick={()=>{cheatRequestRef.current=c.id;}}
            className={`min-h-[48px] rounded-xl px-2 text-left text-xs font-black ${cheatsOnUi.includes(c.id)?'bg-amber-400 text-amber-950':'bg-white/8 text-zinc-100'}`}>{c.icon} {c.label}<span className="block text-[10px] font-semibold opacity-75">«{cheatCode(sanitizeCheats(logic.cheats),c.id)}»{cheatSequence(sanitizeCheats(logic.cheats),c.id).length?` · ${cheatSequenceLabel(cheatSequence(sanitizeCheats(logic.cheats),c.id),sanitizeCheats(logic.cheats).layout||'xbox')}`:''} · {c.desc}</span></button>)}</div>
          <div className="flex gap-1.5"><input value={cheatDraft} onChange={e=>setCheatDraft(e.target.value)} placeholder="Escreve um código cheat…" aria-label="Código cheat"
            className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-black/50 border border-white/15 px-3 text-base"
            onKeyDown={e=>{if(e.key==='Enter'){const id=matchCheat(sanitizeCheats(logic.cheats),cheatDraft);if(id){cheatRequestRef.current=id;setCheatDraft('');}}}} />
          <button type="button" className="min-h-[44px] px-3 rounded-xl bg-amber-400 text-amber-950 text-xs font-black" onClick={()=>{const id=matchCheat(sanitizeCheats(logic.cheats),cheatDraft);if(id){cheatRequestRef.current=id;setCheatDraft('');}}}>Usar</button></div>
        </section>}
      {logic.chatEnabled&&chatOpen&&<section className="absolute z-40 left-2 bottom-[min(58vw,236px)] w-[min(88vw,340px)] rounded-2xl bg-zinc-950/92 backdrop-blur border border-emerald-300/35 p-2.5 space-y-2" aria-label={logic.chatTitle}>
        <div className="flex items-center gap-2"><h3 className="font-black flex-1 text-sm">💬 {logic.chatTitle}</h3>
          <button type="button" onClick={()=>setChatOpen(false)} className="min-h-[44px] px-3 rounded-xl bg-white/10 text-xs font-black">Fechar</button></div>
        <div className="space-y-1.5 max-h-[32dvh] overflow-y-auto pr-1" aria-live="polite">
          {!chatMessages.length&&<p className="text-xs text-zinc-300">Escreve uma mensagem — NPC responde, polícia/inimigos avisam os outros quando te veem.</p>}
          {chatMessages.map(m=><p key={m.id} className={`text-xs leading-snug rounded-xl px-2.5 py-2 ${m.kind==='player'?'bg-emerald-400/20 ml-8':m.kind==='enemy'?'bg-red-400/15 mr-8':m.kind==='system'?'bg-white/8 text-zinc-300':'bg-sky-400/15 mr-8'}`}>
            <b>{m.author}:</b> {m.text}</p>)}
        </div>
        <div className="flex gap-1.5">
          <input value={chatDraft} onChange={e=>setChatDraft(e.target.value.slice(0,180))}
            onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();sendChat();}}}
            placeholder="Escreve para o jogo…" aria-label="Mensagem do chat do jogo"
            className="flex-1 min-w-0 min-h-[48px] rounded-xl bg-black/50 border border-white/15 px-3 text-sm" />
          <button type="button" onClick={sendChat} disabled={!chatDraft.trim()}
            className="min-h-[48px] px-4 rounded-xl bg-emerald-400 text-emerald-950 font-black disabled:opacity-40">Enviar</button>
        </div>
      </section>}
      {/* placas nome+vida só inimigos/combate, género certo, máx. 12 perto */}
      {player&&<div className="absolute inset-0 z-[15] pointer-events-none" aria-label="Nome e vida dos inimigos">
        {(()=>{const plates=enemyPlatesFor(project.objects.filter(o=>o.visible).map(o=>({id:o.id,name:o.name,role:o.role,behavior:o.behavior,x:hud.actors[o.id]?.x??o.x,z:hud.actors[o.id]?.z??(o.z||0),health:hud.actors[o.id]?.health??o.actorHealth??3,maxHealth:Math.max(o.actorHealth??3,hud.actors[o.id]?.health??0),dead:!!hud.actors[o.id]?.dead})),
          {genre:logic.blueprint?.genre||profileId,sceneKind:logic.blueprint?.sceneKind||'',variant:logic.blueprint?.variant||'',enabled:logic.nameplates!==false,playerX:hud.px,playerZ:hud.pz});
          const raw=plates.map(plate=>({plate,pos:plateScreenPos(plate,{x:hud.px||player.x,z:hud.pz||player.z||0},{yaw:hud.camYaw,pitch:hud.camPitch,zoom:hud.camZoom,firstPerson:logic.perspective==='first'})})).filter((r):r is {plate:typeof plates[number];pos:{leftPct:number;topPct:number}}=>!!r.pos);
          const laid=new Map(layoutPlates(raw.map(r=>({id:r.plate.id,leftPct:r.pos.leftPct,topPct:r.pos.topPct}))).map(p=>[p.id,p])); // v355 desencontradas, legíveis
          return raw.map(({plate})=>{const pos=laid.get(plate.id)!;
            return <div key={plate.id} className="absolute -translate-x-1/2 -translate-y-full text-center rounded-lg bg-black/45 px-1.5 py-0.5" style={{left:`${pos.leftPct}%`,top:`${pos.topPct}%`}} role="meter" aria-label={`${plate.name} vida ${plate.healthPct}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={plate.healthPct}>
              <p className="text-[11px] leading-tight font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,.95)] whitespace-nowrap">{plate.name}</p>
              <div className="w-16 h-[7px] mx-auto rounded-full bg-black/75 border border-white/50 overflow-hidden"><div className="h-full rounded-full transition-[width] duration-150" style={{width:`${plate.healthPct}%`,background:plate.color}}/></div>
            </div>;});})()}
      </div>}
      {/* v218 minimapa + GPS: jogador, moedas/itens, inimigos, NPC e alvo */}
      {minimapOn&&player&&(()=>{const halfM=Math.max(6,normalizeWorld3D(project.world).size/2);const mx=(x:number)=>50+(x/halfM)*46;const mz=(z:number)=>50+(z/halfM)*46;
        const gpsDist=Math.hypot(logic.gpsX-hud.px,logic.gpsZ-hud.pz);const bearing=Math.atan2(logic.gpsX-hud.px,-(logic.gpsZ-hud.pz))*180/Math.PI;
        return <div className="absolute z-20 right-3 top-[118px] w-[84px] rounded-2xl bg-black/55 backdrop-blur border border-white/20 p-1.5" aria-label="Minimapa e GPS">
          <svg viewBox="0 0 100 100" className="w-full aspect-square rounded-xl bg-emerald-950/70">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="1"/>
            {project.objects.filter(o=>o.visible&&o.role!=='background'&&o.kind!=='plane'&&!hud.collected.includes(o.id)&&!hud.actors[o.id]?.dead).map(o=>(
              <circle key={o.id} cx={mx(hud.actors[o.id]?.x??o.x)} cy={mz(hud.actors[o.id]?.z??(o.z||0))} r={o.role==='enemy'?3.4:o.role==='item'?2.8:2.4}
                fill={o.role==='enemy'?'#f87171':o.role==='item'?'#facc15':o.role==='npc'?'#67e8f9':'rgba(255,255,255,.55)'}/>))}
            {logic.gpsEnabled&&<><line x1={mx(hud.px)} y1={mz(hud.pz)} x2={mx(logic.gpsX)} y2={mz(logic.gpsZ)} stroke="#f472b6" strokeWidth="1.6" strokeDasharray="3 2"/>
              <text x={mx(logic.gpsX)} y={mz(logic.gpsZ)+3} textAnchor="middle" fontSize="9">📍</text></>}
            <circle cx={mx(hud.px)} cy={mz(hud.pz)} r="4" fill="#34d399" stroke="#fff" strokeWidth="1.6"/>
          </svg>
          {logic.gpsEnabled&&<p className="text-[10px] font-bold text-center leading-tight pt-1"><span style={{display:'inline-block',transform:`rotate(${bearing}deg)`}}>➤</span> {logic.gpsLabel} · {gpsDist.toFixed(1)}m</p>}
        </div>;})()}


      {/* v224 kill feed + espectador + inventario/hotbar + placar/equipas */}
      {logic.systems.killFeedEnabled&&hud.feed.length>0&&<div className={`absolute z-20 right-2 ${minimapOn?'top-[214px]':'top-[118px]'} w-[190px] space-y-1 pointer-events-none`} aria-label="Kill feed">
        {hud.feed.slice(-2).map(f=><p key={f.id} className="text-[11px] font-bold bg-black/55 backdrop-blur rounded-lg px-2 py-1 text-right">{f.text}</p>)}
      </div>}
      {hud.spectator&&<div className="absolute z-30 left-1/2 -translate-x-1/2 bottom-[min(58vw,224px)] w-[min(94vw,520px)] rounded-2xl bg-zinc-950/88 backdrop-blur border border-cyan-300/40 p-2 flex items-center gap-1.5" aria-label="Modo espectador">
        <button type="button" onClick={()=>{spectatorRequestRef.current=-1;}} aria-label="Jogador anterior" className="min-h-[48px] min-w-[48px] rounded-xl bg-white/12 text-2xl font-black">◀</button>
        <div className="flex-1 min-w-0 text-center">
          <p className="font-black truncate">👁️ {hud.freeCam?'Câmara livre':hud.spectatorName?`A ver ${hud.spectatorName}`:'Sem outros em campo'}</p>
          <p className="text-[11px] text-zinc-300">{hud.dead?(hud.respawnLeft>0?`Respawn em ${hud.respawnLeft}s · continua a espectar`:'Podes renascer ou continuar a espectar'):'◀ ▶ troca de jogador · 👁️ volta ao teu'}</p>
        </div>
        <button type="button" onClick={()=>{spectatorRequestRef.current=1;}} aria-label="Jogador seguinte" className="min-h-[48px] min-w-[48px] rounded-xl bg-white/12 text-2xl font-black">▶</button>
        <button type="button" onClick={()=>{spectatorRequestRef.current=7;}} aria-pressed={hud.freeCam} className="min-h-[48px] px-2.5 rounded-xl bg-white/12 text-xs font-black">🎥 Livre</button>
        {hud.dead
          ? <button type="button" disabled={hud.respawnLeft>0} onClick={()=>{respawnRequestRef.current=true;}} className="min-h-[48px] px-3 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-black disabled:opacity-45">♻️ Renascer</button>
          : <button type="button" onClick={()=>{spectatorRequestRef.current=9;}} className="min-h-[48px] px-3 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-black">🧍 Voltar</button>}
      </div>}
      {hotbarOn&&<div className="absolute z-20 left-1/2 -translate-x-1/2 bottom-[calc(min(42vw,168px)+84px)] max-w-[96vw] overflow-x-auto flex items-end gap-1 rounded-2xl bg-black/55 backdrop-blur border border-white/20 p-1.5" aria-label="Inventário e armas">
        {WEAPONS.map((w,i)=><button key={w.id} type="button" aria-pressed={i===weaponIndex} aria-label={`Arma ${i+1}: ${w.name}`}
          onClick={()=>{startAudio();weaponIndexRequestRef.current=i;}}
          className={`min-h-[44px] min-w-[40px] rounded-xl text-lg relative ${i===weaponIndex?'bg-emerald-400 text-emerald-950':'bg-white/10'}`}>{w.icon}<span className="absolute top-0 right-1 text-[9px] font-black">{i+1}</span></button>)}
        <span className="px-1.5 pb-1 text-[11px] font-black leading-tight">🎒 {hud.collected.length}{logic.hud.coinsEnabled&&<><br/>🪙 {hud.coins}</>}</span>
      </div>}
      {showScoreboard&&logic.systems.scoreboardEnabled&&<section className="absolute z-40 inset-x-3 top-[70px] max-w-md mx-auto rounded-2xl bg-zinc-950/94 backdrop-blur border border-amber-300/30 p-3 space-y-1.5 max-h-[70dvh] overflow-y-auto" aria-label="Placar">
        <div className="flex items-center gap-2"><h3 className="font-black flex-1">🏆 Placar{logic.systems.teamsEnabled?' · equipas':''}</h3>
          <button type="button" onClick={()=>setShowScoreboard(false)} className="min-h-[44px] px-3 rounded-xl bg-white/10 font-bold">Fechar</button></div>
        <p className="text-sm font-bold rounded-xl bg-white/8 px-3 py-2">{logic.systems.teamsEnabled?`${teamForRole('player').icon} ${teamForRole('player').name} · `:''}🧍 {player?.name||'Jogador'} · ❤️ {Math.max(0,hud.lives)} · 🏆 {hud.score} · 🪙 {hud.coins}{hud.dead?' · 💀 espectador':''}{hud.checkpoint?` · 📍 ${hud.checkpoint}`:''}</p>
        {project.objects.filter(o=>o.visible&&(o.role==='npc'||o.role==='enemy')).map(o=>{const a=hud.actors[o.id];const team=teamForRole(o.role||'npc');
          return <p key={o.id} className="text-sm rounded-xl bg-white/6 px-3 py-2">{logic.systems.teamsEnabled?`${team.icon} ${team.name} · `:''}{o.role==='enemy'?'👹':'🧑'} {o.name} · ❤️ {a?Math.max(0,a.health):3}{a?.dead?' · 💀 derrotado':' · em campo'}{hud.spectatorId===o.id?' · 👁️ a ver':''}</p>;})}
        {!project.objects.some(o=>o.visible&&(o.role==='npc'||o.role==='enemy'))&&<p className="text-xs text-zinc-400">Sem NPC/inimigos em campo. No chat: “adiciona um inimigo chamado Guarda”.</p>}
      </section>}

      {/* npc-ia-local-menus-agua-controlos-v225: menu personalizado Start/Loja/Configurações */}
      {(menuOpen||(paused&&!feedbackOpen))&&logic.menuEnabled&&(
        <section className="absolute z-40 inset-0 grid place-items-center p-3 overflow-y-auto" aria-label="Menu do jogo"> {/* v254 popup nao bloqueia camara */}
          <div className={`w-[min(92vw,28rem)] max-h-[86dvh] overflow-y-auto rounded-3xl border p-4 text-center space-y-3 shadow-2xl ${logic.menuStyle==='neon'?'bg-zinc-950/95':logic.menuStyle==='fantasy'?'bg-[#1c1207]/95':logic.menuStyle==='racing'?'bg-[#160b0b]/95':'bg-zinc-950/92'}`}
            style={{borderColor:logic.menuColor,boxShadow:`0 0 34px ${logic.menuColor}55`}}>
            <p className="text-4xl" aria-hidden>{logic.menuStyle==='fantasy'?'🏰':logic.menuStyle==='racing'?'🏁':logic.menuStyle==='neon'?'🕹️':'🎮'}</p>
            <h3 className="text-2xl font-black" style={{color:logic.menuColor}}>{logic.menuTitle||project.name}</h3>
            <p className="text-sm text-zinc-300">{cleanMenuSubtitle(logic.menuSubtitle, profileId)}</p>
            {profileId==='fighting'&&<div aria-label="Ringue de luta" className="mx-auto w-[min(78vw,300px)] rounded-xl border-4 border-red-500/80 bg-blue-700/70 px-3 py-4 text-sm font-black text-white shadow-inner">🥊 RINGUE · Ronda {hud.vars.ronda||1}/3 · Vitórias {hud.vars.vitorias_jogador||0}–{hud.vars.vitorias_rival||0}</div>}
            {(profileId==='sports'||profileId==='sandbox-sports')&&<div aria-label="Campo de futebol" className="mx-auto w-[min(78vw,300px)] rounded-xl border-2 border-white/70 bg-emerald-700/70 px-3 py-3 text-sm font-black text-white shadow-inner">⚽ CAMPO · {Math.round(hud.vars?.golos||0)} golos · ⏱️ {hud.roundLeft}s</div>}
            {(()=>{const stats=menuStatsFor({profileId,lives:hud.lives,score:hud.score,coins:hud.coins,coinTarget:logic.coinTarget,coinsEnabled:logic.coinsEnabled,healthEnabled:logic.hud.healthEnabled,scoreEnabled:logic.hud.scoreEnabled,goals:hud.vars?.golos,roundLeft:hud.roundLeft,ronda:hud.vars.ronda,vitoriasJogador:hud.vars.vitorias_jogador,vitoriasRival:hud.vars.vitorias_rival,peixes:hud.vars?.peixes});return stats.length?<p className="text-xs text-zinc-300 font-bold">{stats.join(' · ')}</p>:null;})()}
            {(logic.shopEnabled||logic.settingsEnabled)&&<div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Secções do menu">
              <button type="button" role="tab" aria-selected={menuTab==='main'} onClick={()=>setMenuTab('main')} className={`min-h-[46px] rounded-2xl font-black ${menuTab==='main'?'text-zinc-950':'bg-white/10'}`} style={menuTab==='main'?{background:logic.menuColor}:{}}>▶ Start</button>
              {logic.shopEnabled&&<button type="button" role="tab" aria-selected={menuTab==='shop'} onClick={()=>setMenuTab('shop')} className={`min-h-[46px] rounded-2xl font-black ${menuTab==='shop'?'text-zinc-950':'bg-white/10'}`} style={menuTab==='shop'?{background:logic.menuColor}:{}}>🛒 Loja</button>}
              {logic.settingsEnabled&&<button type="button" role="tab" aria-selected={menuTab==='settings'} onClick={()=>setMenuTab('settings')} className={`min-h-[46px] rounded-2xl font-black ${menuTab==='settings'?'text-zinc-950':'bg-white/10'}`} style={menuTab==='settings'?{background:logic.menuColor}:{}}>⚙️ Config.</button>}
            </div>}
            {menuTab==='main'&&<>
              <button type="button" onClick={()=>{setMenu(false);if(paused)togglePause();startAudio();sfx('ui');if(!(hud.score||hud.coins))beginCountdown();}}
                className="w-full min-h-[56px] rounded-2xl text-zinc-950 text-lg font-black" style={{background:logic.menuColor}}>▶ {hud.score||hud.coins?'Continuar':logic.startLabel||'Jogar'}</button>
              <button type="button" onClick={restart} className="w-full min-h-[48px] rounded-2xl bg-orange-400 text-orange-950 font-black">↻ Recomeçar</button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={()=>{setMenu(false);setShowControls(true);}} className="min-h-[48px] rounded-2xl bg-white/10 font-bold">🎮 Controlos</button>
                <button type="button" onClick={onClose} className="min-h-[48px] rounded-2xl bg-white/10 font-bold">← Estúdio</button>
              </div></>}
            {menuTab==='shop'&&logic.shopEnabled&&<div className="space-y-2 text-left">
              <p className="text-sm font-black text-center">🛒 Loja · tens 🪙 {hud.coins} moedas</p>
              {([['life','❤️ Vida extra',3],['ammo','🧨 +24 munições',2],['speed','⚡ Velocidade 30s',4],['jump','🦘 Salto alto 30s',4],['weapon','🔫 Trocar/desbloquear arma',6]] as const).map(([id,label,price])=>(
                <button key={id} type="button" disabled={hud.coins<price} onClick={()=>{shopRequestRef.current=id;}}
                  className="w-full min-h-[50px] rounded-2xl bg-white/10 font-bold flex items-center justify-between px-4 disabled:opacity-40"><span>{label}</span><span>🪙 {price}</span></button>))}
              {!!shopNote&&<p className="text-xs text-center text-amber-100">{shopNote}</p>}
            </div>}
            {menuTab==='settings'&&logic.settingsEnabled&&<div className="space-y-2">
              <p className="text-sm font-black">⚙️ Configurações do jogo</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" aria-pressed={audioOn} onClick={()=>{const next=saveAudioProfile({...audioProfileRef.current,enabled:!audioOn});audioProfileRef.current=next;setAudioOn(next.enabled);if(next.enabled){audioStartedRef.current=false;startAudio();}}} className="min-h-[48px] rounded-2xl bg-white/10 font-bold">{audioOn?'🔊 Som ligado':'🔇 Som desligado'}</button>
                <button type="button" aria-pressed={rainOn} onClick={()=>setRainOn(v=>!v)} className="min-h-[48px] rounded-2xl bg-white/10 font-bold">{rainOn?'🌧️ Chuva ligada':'☀️ Sem chuva'}</button>
                <button type="button" onClick={()=>{setMenu(false);setShowControls(true);}} className="min-h-[48px] rounded-2xl bg-white/10 font-bold">🎮 Controlos/género</button>
                <button type="button" onClick={()=>void enterFullscreen()} className="min-h-[48px] rounded-2xl bg-white/10 font-bold">⛶ Tela cheia</button>
              </div>
              <p className="text-[11px] text-zinc-400">Estilo {logic.menuStyle} · cor {logic.menuColor} · pelo chat: “menu neon azul com loja e configurações, botão Start”.</p>
            </div>}
            {!!logic.rules.length&&<p className="text-[11px] text-zinc-500">Regras ativas: {logic.rules.filter(r=>r.enabled).length}</p>}
          </div>
        </section>)}


      {/* v232 contagem 3-2-1-LUTA/START + morte estilo do jogo (sai sozinho) */}
      {!!countLabel&&<div className="absolute z-40 inset-0 grid place-items-center pointer-events-none" aria-live="assertive" data-countdown="morte-mensagens-ambiente-contagem-publico-v232">
        <p className="font-black drop-shadow-[0_6px_24px_rgba(0,0,0,.9)]" style={{fontSize:/^\d$/.test(countLabel)?'34vmin':'16vmin',color:/^\d$/.test(countLabel)?'#fff':'#34d399'}}>{countLabel}</p></div>}
      {(hud.dead||hud.state==='lost')&&deathShown&&(()=>{const b=deathBanner(pres,hud.deathReason);return <div className="absolute z-40 inset-0 grid place-items-center pointer-events-none" style={{background:b.bg}} aria-live="assertive" data-death-style={pres.deathStyle}>
        <div className="text-center px-6"><p className="font-black tracking-[.18em] drop-shadow-[0_6px_24px_rgba(0,0,0,.95)]" style={{fontSize:'13vmin',color:b.color}}>{b.text}</p>
        {!!b.sub&&<p className="mt-2 text-base font-bold text-zinc-100 drop-shadow">{b.sub}</p>}</div></div>;})()}
      {(hud.state==='won'||hud.state==='lost')&&!deathShown&&(()=>{const won=hud.state==='won';const title=won?endLife.victoryTitle:(endLife.defeatTitle||'🎣 Fim da pescaria');const sub=won?endLife.victorySub:(endLife.defeatSub||'Da próxima vez os peixes são teus.');return <div className="absolute z-40 inset-0 grid place-items-center bg-black/45" aria-live="assertive" data-end-screen={won?'vitoria':'derrota'}>
        <div className="text-center px-6 space-y-3"><p className="font-black drop-shadow-[0_6px_24px_rgba(0,0,0,.95)]" style={{fontSize:'9vmin',color:won?'#34d399':'#f8fafc'}}>{title}</p>
        <p className="text-base font-bold text-zinc-100 drop-shadow">{sub}</p>
        <button type="button" onClick={restart} className="min-h-[48px] px-5 rounded-xl bg-emerald-400 text-emerald-950 font-black">↻ {won?'Jogar outra vez':'Tentar outra vez'}</button></div></div>;})()}
      {showControls&&(
        <section className="absolute z-30 inset-x-3 top-[70px] max-w-2xl mx-auto rounded-2xl bg-zinc-950/92 backdrop-blur border border-white/15 p-3 space-y-2 max-h-[72dvh] overflow-y-auto">
          <h3 className="font-black">🎮 Controlos pré-definidos</h3>
          <div className="flex flex-wrap gap-1.5">{CONTROL_PROFILES.map(p=>(
            <button key={p.id} type="button" onClick={()=>setProfileId(p.id)}
              className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${p.id===profileId?'bg-emerald-400 text-emerald-950':'bg-white/8 border-white/15'}`}>{p.icon} {p.name}</button>))}
          </div>
          <p className="text-xs text-zinc-300">{profile.description}</p>
          <p className="text-xs leading-6">{controlsSummary(profileId)}</p>
          <p className="text-[11px] text-zinc-400">Gamepad: {padName?`ligado — ${padName}`:'liga por Bluetooth/USB e prime um botão; analógico/D-pad, A/B/X/Y, LT correr, RT atacar, RB câmara, Start pausa.'}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={restart} className="min-h-[44px] px-4 rounded-xl bg-orange-400 text-orange-950 font-black flex items-center gap-1.5"><RotateCcw className="w-4 h-4"/> Jogar outra vez</button>
            <button type="button" onClick={openNewTab} className="min-h-[44px] px-4 rounded-xl bg-sky-400 text-sky-950 font-black">↗ Abrir em nova aba · tela cheia</button>
            <button type="button" onClick={()=>setShowControls(false)} className="min-h-[44px] px-4 rounded-xl bg-white/10 font-bold">Fechar</button>
          </div>
        </section>)}

      {/* v278 analogico PSP (telemovel) · PC nao mostra pad */}
      {touchUI&&gameControlsVisible(menuOpen)&&<div className="absolute z-20 left-3 bottom-[max(16px,env(safe-area-inset-bottom))] w-[min(38vw,150px)] aspect-square rounded-full bg-white/10 backdrop-blur border border-white/25 touch-none select-none" aria-label="Analogico de movimento"
        onPointerDown={(e)=>{e.preventDefault();startAudio();stickRef.current=e.pointerId;try{(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);}catch{/*ok*/}stickMove(e);}}
        onPointerMove={(e)=>{if(stickRef.current===e.pointerId)stickMove(e);}}
        onPointerUp={stickEnd} onPointerCancel={stickEnd} onLostPointerCapture={stickEnd} onContextMenu={(e)=>e.preventDefault()}>
        <span className="absolute left-1/2 top-1 text-white/60 text-xs">▲</span><span className="absolute left-1/2 bottom-1 text-white/60 text-xs">▼</span>
        <span className="absolute left-1.5 top-1/2 text-white/60 text-xs">◀</span><span className="absolute right-1.5 top-1/2 text-white/60 text-xs">▶</span>
        <span className="absolute left-1/2 top-1/2 w-[44%] aspect-square rounded-full bg-white/25 border border-white/40 shadow-xl" style={{transform:`translate(calc(-50% + ${stick.x*34}px),calc(-50% + ${stick.y*34}px))`}} />
      </div>}
      {profile.crouchHint!=='—'&&touchUI&&gameControlsVisible(menuOpen)&&<button type="button" {...hold('crouch')} style={{bottom:`max(${crouchButtonBottomPx(weaponsOn&&logic.systems.ammoEnabled&&weaponAt(weaponIndex).magazine>0)}px,env(safe-area-inset-bottom))`}} className={`${btn} absolute z-20 left-[min(42vw,170px)] min-w-[56px] min-h-[44px] px-2 text-[10px]`}>{profile.crouchHint.toUpperCase()}</button>}
      {!touchUI&&<p className="absolute z-20 bottom-2 left-1/2 -translate-x-1/2 text-[11px] font-bold text-white/85 bg-black/55 rounded-full px-3 py-1.5 whitespace-nowrap">⌨️ WASD/setas mover · Espaço {profile.touch[0].hint} · J {profile.touch[1].hint||'ação'} · K {profile.touch[2].hint||'interagir'}{profileId==='sandbox-sports-shooter'?' · F disparar · L recarregar':''} · arrasta o rato: câmara</p>}
      {touchUI&&gameControlsVisible(menuOpen)&&profileId==='sandbox-sports-shooter'&&<button type="button" {...hold('shoot')} className={`${btn} absolute z-20 right-[76px] bottom-[min(52vw,196px)] min-w-[64px] min-h-[52px] px-1 flex-col !bg-red-500/85`} aria-label="Disparar"><span className="text-lg leading-none">🎯</span><span className="text-[9px] font-black leading-none">Disparar</span></button>}

      {/* Botões de ação estilo PSP */}

      {touchUI&&gameControlsVisible(menuOpen)&&<div className="absolute z-20 right-2 bottom-[max(14px,env(safe-area-inset-bottom))] grid grid-cols-2 gap-2 w-[min(38vw,142px)]" aria-label="Ações PSP">
        {profile.touch[1].hint?<button type="button" {...hold('attack')} className={`${btn} w-full aspect-square flex-col`}><span className="text-xl leading-none">□</span><span className="text-[9px]">{profile.touch[1].hint}</span></button>:<span/>}
        {profile.touch[2].hint?<button type="button" {...hold('interact')} className={`${btn} w-full aspect-square flex-col`}><span className="text-xl leading-none">△</span><span className="text-[9px]">{profile.touch[2].hint}</span></button>:<span/>}
        {profile.runHint!=='—'?<button type="button" {...hold('run')} className={`${btn} w-full aspect-square flex-col`}><span className="text-xl leading-none">○</span><span className="text-[9px]">{profile.runHint}</span></button>:<span/>}
        <button type="button" {...hold('jump')} className={`${btn} w-full aspect-square flex-col !bg-emerald-400 !text-emerald-950`}><span className="text-xl leading-none">✕</span><span className="text-[9px]">{profile.touch[0].hint}</span></button>
      </div>}
      {weaponsOn&&!menuOpen&&<div className="absolute inset-0 z-[16] pointer-events-none" aria-label={perspective==='first'?'Mira e arma em primeira pessoa':'Mira central e arma'} data-crosshair="mira-hibrido-v262">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white text-3xl font-black drop-shadow-[0_1px_5px_rgba(0,0,0,.95)]" aria-hidden>+</div>
        
        {perspective==='first'&&(()=>{const pose=viewmodelPose((hud.vm||'idle') as any);return <div className="absolute right-[3%] bottom-[10%] text-right drop-shadow-[0_6px_10px_rgba(0,0,0,.8)] transition-transform duration-150" style={{transform:`translate(${pose.x}px,${pose.y}px) rotate(${pose.rotate}deg) scale(${pose.scale})`}} data-viewmodel-state={hud.vm||'idle'} aria-label={`Braço e arma: ${pose.label}`}>
          <svg viewBox="0 0 220 150" className="w-[min(32vw,180px)] h-auto" role="img" aria-label={`Braço do jogador com ${weaponAt(weaponIndex).name}`} data-weapon-viewmodel="braco-arma-fps-vida-v298">
            <path d="M220 150 L150 150 L96 104 L118 82 L168 116 L220 118 Z" fill="#14532d" stroke="#052e16" strokeWidth="4" strokeLinejoin="round"/><path d="M150 150 L96 104 L118 82 L142 100 L176 150 Z" fill="#f0c297" stroke="#92400e" strokeWidth="3" strokeLinejoin="round"/><ellipse cx="104" cy="96" rx="17" ry="13" transform="rotate(-32 104 96)" fill="#f0c297" stroke="#92400e" strokeWidth="3"/>
            <defs><linearGradient id="sm-gun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e2e8f0"/><stop offset=".45" stopColor="#475569"/><stop offset="1" stopColor="#111827"/></linearGradient></defs>
            {weaponAt(weaponIndex).id==='faca'||weaponAt(weaponIndex).id==='espada' ? <><path d="M55 118 L178 28 L196 18 L188 42 L82 132 Z" fill="url(#sm-gun)" stroke="#0f172a" strokeWidth="4"/><rect x="28" y="112" width="58" height="18" rx="8" transform="rotate(-38 57 121)" fill="#3f2a18"/></>
            : weaponAt(weaponIndex).id==='arco' ? <><path d="M150 8 Q205 75 150 142" fill="none" stroke="#7c4a21" strokeWidth="10" strokeLinecap="round"/><path d="M150 8 L92 75 L150 142" fill="none" stroke="#e2e8f0" strokeWidth="3"/><path d="M70 75 H188" stroke="#cbd5e1" strokeWidth="5"/><path d="M188 75 l-18-8 v16 Z" fill="#e2e8f0"/></>
            : weaponAt(weaponIndex).id==='varinha' ? <><path d="M42 132 L164 34" stroke="#5b3a1e" strokeWidth="13" strokeLinecap="round"/><circle cx="176" cy="28" r="17" fill="#a855f7" stroke="#e9d5ff" strokeWidth="4"/></>
            : weaponAt(weaponIndex).id==='punho' ? <><ellipse cx="132" cy="88" rx="52" ry="42" fill="#f0c297" stroke="#92400e" strokeWidth="4"/><path d="M96 66 q38-28 72 0" fill="none" stroke="#92400e" strokeWidth="5"/></>
            : <><path d="M38 92 L150 58 L206 48 L210 66 L158 82 L142 128 L104 138 L92 96 L48 112 Z" fill="url(#sm-gun)" stroke="#020617" strokeWidth="4" strokeLinejoin="round"/><rect x="150" y="38" width="34" height="12" rx="4" transform="rotate(-8 167 44)" fill="#111827"/><circle cx="202" cy="57" r="6" fill="#020617"/><path d="M104 96 L142 86 L132 132 L104 138 Z" fill="#1f2937"/></>}
          </svg>
        </div>;})()}
      </div>}
      {!menuOpen&&<button type="button" onClick={()=>toggleFeedback()} aria-expanded={feedbackOpen} aria-label="Feedback deste teste (pausa o jogo)"
        className="absolute z-20 left-3 bottom-[min(52vw,196px)] min-h-[44px] min-w-[44px] px-2 rounded-full bg-black/60 backdrop-blur border border-white/25 text-sm font-black">⭐{feedbackOpen?' ⏸':''}</button>}
      {feedbackOpen&&<section className="absolute z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(92vw,340px)] max-h-[92%] overflow-y-auto rounded-2xl bg-zinc-950/95 backdrop-blur border border-emerald-300/40 p-3 space-y-2 shadow-2xl" aria-label="Feedback deste teste de jogo">
        <p className="text-sm font-black">Como correu este teste? <span className="text-emerald-300">⏸ jogo em pausa</span></p>
        <input value={feedbackNote} onChange={e=>setFeedbackNote(e.target.value.slice(0,300))} placeholder="Ex.: câmara dentro da parede, arma invisível…" aria-label="Nota do feedback"
          className="w-full min-h-[48px] rounded-xl bg-black/50 border border-white/15 px-3 text-base" />
        <div className="flex gap-2">
          {([['ok','👍 Funcionou'],['mid','😐 Mais ou menos'],['nok','👎 Falhou']] as const).map(([vote,label])=><button key={vote} type="button" className={`flex-1 min-h-[48px] rounded-xl font-black ${vote==='ok'?'bg-emerald-400 text-emerald-950':vote==='mid'?'bg-amber-300 text-amber-950':'bg-red-400 text-red-950'}`}
            onClick={()=>{const fb=recordTestFeedback(project.name,profileId,vote,feedbackNote,[`câmara ${perspective==='first'?'1ª pessoa':'3ª pessoa'}`,`arma ${weaponAt(weaponIndex).name}`,`inimigos ${project.objects.filter(o=>o.role==='enemy'&&o.visible).length}`]);
              setFeedbackDone(fb.saved?(vote==='ok'?'Guardado 👍 Obrigado!':vote==='mid'?'Guardado 😐 Mais ou menos — vamos melhorar o que falta.':'Guardado 👎 Vamos corrigir.'):'Feedback registado nesta sessão; armazenamento cheio/privado não deixou guardar.');setFeedbackNote('');}}>{label}</button>)}
        </div>
        {!!feedbackDone&&<p className="text-xs font-bold text-emerald-200" aria-live="polite">{feedbackDone}</p>}
        <button type="button" onClick={()=>toggleFeedback(false)} className="w-full min-h-[44px] rounded-xl bg-white/10 font-bold">Fechar e continuar ▶</button>
      </section>}
      {!menuOpen&&<button type="button" {...hold('camera')} className={`${btn} absolute z-20 right-3 bottom-[min(52vw,196px)] min-w-[52px] min-h-[52px] px-1 flex-col`} aria-label="Câmara: alternar atrás, frente, lado e topo" title="Câmara"><span className="text-lg leading-none">📷</span><span className="text-[9px] font-black leading-none">Câmara</span></button>} {/* v255 etiqueta visivel · v261 sem duplicar no menu */}
      {!isFullscreen&&<p className="absolute z-10 bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-white/70 whitespace-nowrap">Toca ⛶ para tela cheia horizontal</p>}
    </div>
  );
}
