// casas-portas-escadas-subterraneo-folego-missoes-projeto-v237 swipe-animais-semaforos-som-espacial-v236 comandos-ecra-troca-arma-personagem-chuva-v223 agua-fisica-lava-vulcao-gelo-poeiras-v222 biomas-zonas-sem-chip-v221 andar-realista-bracos-pes-poeira-sons-v219 preview-threejs-personagem-mapa-realista-v212 botoes-novo-mapa-glb-visivel-v211 threejs-glb-texturas-skinning-v208: motor Three.js (MIT) carregado só no
// Estúdio 3D. GLB/glTF original com texturas PBR, skinning e clips reais
// (AnimationMixer), terreno HD com detalhe/água/pássaros/nuvens/sol e
// sombras. Sem original guardado, o pai cai para o WebGL leve de reserva.
import React, { useEffect, useRef } from 'react';
import { biomeAt, decorSpots, normalizeWorld3D, terrainHeightAt, waterY } from '../services/terrain3d'; // biomas-zonas-sem-chip-v221
import { ambientFxFor, rippleHeightAt, volcanoSpot, waveHeightAt } from '../services/environmentFx'; // agua-fisica-lava-vulcao-gelo-poeiras-v222
import { rainEnabledFor, stepRainDrop } from '../services/gameSwap'; // v223 chuva
import { transformAtFrame, type Camera3D, type Object3D, type Studio3DProject } from '../services/studio3d';
import { qualityProfile, realisticCameraFraming, type Quality3D } from '../services/realistic3d';
import { boneRole, bodyLife, heroArmOutwardZ, HERO_ARM_RADIUS, HERO_SHOULDER_X, poseAngles, poseRad, type BoneRole } from '../services/rigAnimation'; // glb-npc-inimigo-heroi-bracos-swipe-camara-v228 // animacoes-genero-rig-arma-chute-vida-v214
import { loadGlbSource } from '../services/glbSourceStore';
import { CHARACTER_SOLE_Y, gripForWeapon, sanitizeAppearance, skinById, vehicleById } from '../services/gameSkins'; // pes-chao-personagens-variados-export-pwa-apk-v234 // skins-acessorios-armas-veiculos-fontes-glb-v229
import type { RealisticStats } from './RealisticViewport';
import { animalById, trafficAxisForRy, trafficLightState } from '../services/gameLife'; // v236
import { obstacleFromObject, resolveCameraPose } from '../services/gameCamera'; // v256 camara sem tunel/inclinacao
import { smoothVec } from '../services/optimizationFlow'; // v259 camara independente FPS
import { drawTexturedPolygon, type Material3DKind } from '../services/materials3d'; // v301 textura procedural do material no objeto
import { phoneScenePlan, renderObjectsFor } from '../services/sceneBudget'; // v354 orçamento telemóvel: redução automática leve
import { cappedRenderScale, decorAllowedForGenre, fishRenderRz } from '../services/framingFixes'; // v355 enquadramento/HUD/placas
import { frameDelta, fxDue, initialFluidity, stepFluidity, tierPlan } from '../services/frameFluidity'; // v356 fluidez adaptativa

type AnyObj = any;
const hash = (s: number, x: number, z: number) => { let h = s ^ Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const PAL: Record<string, [string, string, string, string]> = {
  plains: ['#4d7c0f', '#3f9e2c', '#7cb342', '#1e6b2e'], forest: ['#1b5e20', '#2e7d32', '#558b2f', '#14532d'],
  mountains: ['#5b7a3a', '#8d8577', '#f5f7fa', '#1e6b2e'], desert: ['#d9a441', '#e8bc62', '#f2d492', '#3e8e4f'],
  snow: ['#cfe3f5', '#eef6fd', '#ffffff', '#1e5b34'], island: ['#ecd28a', '#43a047', '#2e7d32', '#00897b'],
  city: ['#4b5563', '#6b7280', '#9ca3af', '#2e7d32'], canyon: ['#a85b24', '#c47a35', '#e0a458', '#6b8e3a'],
  arena: ['#475569', '#64748b', '#94a3b8', '#334155'], // v293 betão da arena FPS
};

export function ThreeViewport({ project, frame, camera, quality, imageById, onStats, focusId, onError, projectRef, cameraRef, frameRef, className, weaponId }: {
  project: Studio3DProject; frame: number; camera: Camera3D; quality: Quality3D; focusId?: string | null;
  imageById: Map<string, string>; onStats?: (s: RealisticStats) => void; onError?: () => void;
  // v212: preview jogável alimenta projeto/câmara/frame por refs (sem
  // re-render React a 60fps); o tick lê sempre o estado físico atual.
  projectRef?: React.MutableRefObject<Studio3DProject | null>;
  cameraRef?: React.MutableRefObject<Camera3D | null>;
  frameRef?: React.MutableRefObject<number>;
  className?: string; weaponId?: string; // v229 arma na mao do jogador
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ project, frame, camera, quality, imageById, focusId, projectRef, cameraRef, frameRef, weaponId });
  propsRef.current = { project, frame, camera, quality, imageById, focusId, projectRef, cameraRef, frameRef, weaponId };
  const statsRef = useRef(onStats); statsRef.current = onStats;
  const errorRef = useRef(onError); errorRef.current = onError;

  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    let disposed = false; let raf = 0; let cleanup: (() => void) | null = null;
    const liveProject = () => propsRef.current.projectRef?.current || propsRef.current.project;
    (async () => {
      try {
        const THREE: AnyObj = await import('three');
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
        const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js');
        const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
        const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
        const SkeletonUtils: AnyObj = await import('three/addons/utils/SkeletonUtils.js');
        // v297 three-mesh-bvh (MIT) preguiçoso: raycast/colisão precisa em
        // malhas grandes sem pesar no arranque; falha = raycast normal.
        try { const aux = await import('../services/auxEngine'); aux.enableBvhRaycast(THREE, await aux.loadMeshBvh()); } catch { /* fallback */ }
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }) // v296 permite fotografar a cena p/ visão IA;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#79b8ec');
        scene.fog = new THREE.Fog('#a9cdf2', 26, 78);
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        const cam = new THREE.PerspectiveCamera(58, 1, 0.05, 220); cam.up.set(0, 1, 0); // v256 horizonte direito, perto sem cortar
        const hemi = new THREE.HemisphereLight('#cfe8ff', '#4a6b3a', 1.15); scene.add(hemi); // v251 noite
        const sun = new THREE.DirectionalLight('#fff1cf', 2.6);
        sun.position.set(-14, 22, 9); sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 2, far: 60 });
        sun.shadow.bias = -0.0004;
        scene.add(sun);

        const detailTexture = (base: string, fleck: string, blades: boolean) => {
          const c = document.createElement('canvas'); c.width = c.height = 256;
          const g = c.getContext('2d')!; g.fillStyle = base; g.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 5200; i++) {
            g.fillStyle = i % 3 ? fleck : 'rgba(255,255,255,.20)';
            g.globalAlpha = 0.08 + hash(17, i, 3) * 0.22;
            g.fillRect(hash(19, i, 1) * 256, hash(23, i, 2) * 256, 1 + hash(29, i, 4) * 3, 1 + hash(31, i, 5) * 3);
          }
          if (blades) {
            g.globalAlpha = 0.5; g.strokeStyle = fleck; g.lineWidth = 1;
            for (let i = 0; i < 900; i++) {
              const x = hash(37, i, 1) * 256, y = hash(41, i, 2) * 256;
              g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(43, i, 3) - 0.5) * 5, y - 3 - hash(47, i, 4) * 6); g.stroke();
            }
          }
          g.globalAlpha = 1;
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(30, 30);
          tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          return tex;
        };
        const spriteTexture = (draw: (g: CanvasRenderingContext2D) => void) => {
          const c = document.createElement('canvas'); c.width = c.height = 256;
          draw(c.getContext('2d')!);
          const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
        };
        // Sol + nuvens com vida.
        const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: spriteTexture((g) => { const gr = g.createRadialGradient(128, 128, 8, 128, 128, 126); gr.addColorStop(0, 'rgba(255,252,225,1)'); gr.addColorStop(0.28, 'rgba(255,224,130,.95)'); gr.addColorStop(1, 'rgba(255,205,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }),
          transparent: true, depthWrite: false,
        }));
        sunSprite.position.set(-26, 24, -42); sunSprite.scale.setScalar(17); scene.add(sunSprite);
        const cloudTex = spriteTexture((g) => {
          g.fillStyle = 'rgba(255,255,255,.88)';
          [[80, 145, 52], [128, 122, 66], [178, 146, 50], [112, 158, 58], [154, 160, 54]].forEach(([x, y, r]) => { g.beginPath(); g.ellipse(x, y, r, r * 0.52, 0, 0, Math.PI * 2); g.fill(); });
        });
        const clouds: AnyObj[] = [];
        for (let i = 0; i < 11; i++) {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.72, depthWrite: false }));
          sp.position.set(-42 + hash(53, i, 1) * 84, 13 + hash(59, i, 2) * 10, -48 + hash(61, i, 3) * 58);
          sp.scale.set(10 + hash(67, i, 4) * 11, 3.4 + hash(71, i, 5) * 2.6, 1);
          clouds.push(sp); scene.add(sp);
        }
        // Pássaros: dois arcos que batem as asas e atravessam o céu.
        const birds: AnyObj[] = [];
        const birdMat = new THREE.LineBasicMaterial({ color: '#22384f', transparent: true, opacity: 0.82 });
        for (let i = 0; i < 9; i++) {
          const geo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-0.55, 0.16, 0), new THREE.Vector3(-0.18, 0, 0), new THREE.Vector3(0, 0.08, 0),
            new THREE.Vector3(0.18, 0, 0), new THREE.Vector3(0.55, 0.16, 0),
          ]);
          const bird = new THREE.Line(geo, birdMat);
          bird.userData = { off: hash(73, i, 1) * 90, y: 8.5 + hash(79, i, 2) * 5, z: -24 + hash(83, i, 3) * 34, sp: 0.65 + hash(89, i, 4) * 0.5 };
          birds.push(bird); scene.add(bird);
        }

        const worldGroup = new THREE.Group(); scene.add(worldGroup);
        const objectGroup = new THREE.Group(); scene.add(objectGroup);
        const playerRing = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.68, 40),
          new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
        playerRing.rotation.x = -Math.PI / 2;
        const contactShadow=new THREE.Mesh(new THREE.CircleGeometry(0.62,36),new THREE.MeshBasicMaterial({color:'#052e16',transparent:true,opacity:0.34,depthWrite:false}));
        contactShadow.rotation.x=-Math.PI/2; contactShadow.name='contact-shadow-v219';
        let water: AnyObj = null; let worldKey = ''; let treeCount = 0;
        // v222: ripples/salpicos/vulcão/poeiras ambientais
        let volcanoFx: AnyObj = null; let ambientFxSys: AnyObj = null;
        const ripples: Array<{ x: number; z: number; born: number; power: number }> = [];
        let lastRippleAt = 0; let lastPlayerPos: { x: number; z: number } | null = null;
        const splashN = 260; const splashPos = new Float32Array(splashN * 3); const splashVel = new Float32Array(splashN * 3); const splashLife = new Float32Array(splashN);
        let splashIdx = 0;
        const splashGeo = new THREE.BufferGeometry(); splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
        const splashPoints = new THREE.Points(splashGeo, new THREE.PointsMaterial({ color: '#dff6ff', size: 0.14, transparent: true, opacity: 0.95, depthWrite: false }));
        splashPoints.frustumCulled = false; scene.add(splashPoints);
        // v223 🌧️ chuva: riscos a cair + anéis de impacto no chão/água
        const rainN = 650; const rainPos = new Float32Array(rainN * 6);
        const rainDrops = Array.from({ length: rainN }, () => ({ x: (Math.random() - 0.5) * 38, y: Math.random() * 17, z: (Math.random() - 0.5) * 38, speed: 13 + Math.random() * 9 }));
        const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
        const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.55 }));
        rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);
        const impactGeo = new THREE.RingGeometry(0.09, 0.13, 18);
        const impacts: AnyObj[] = [];
        for (let i = 0; i < 90; i++) {
          const m = new THREE.Mesh(impactGeo, new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
          m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.life = 0; scene.add(m); impacts.push(m);
        }
        let impactIdx = 0;
        const spawnImpact = (x: number, y: number, z: number, waterHit: boolean) => {
          const m = impacts[impactIdx]; impactIdx = (impactIdx + 1) % impacts.length;
          m.position.set(x, y + 0.04, z); m.scale.setScalar(waterHit ? 1.5 : 1); m.userData.life = 1; m.visible = true;
        };
        const spawnSplash = (x: number, y: number, z: number, power: number) => {
          const n = Math.round(16 * power);
          for (let i = 0; i < n; i++) { const k = splashIdx; splashIdx = (splashIdx + 1) % splashN;
            const a = Math.random() * Math.PI * 2, sp = 0.4 + Math.random() * 1.5 * power;
            splashPos.set([x, y, z], k * 3);
            splashVel.set([Math.cos(a) * sp, 1.6 + Math.random() * 2.4 * power, Math.sin(a) * sp], k * 3);
            splashLife[k] = 0.45 + Math.random() * 0.5; }
        };
        const disposeGroup = (group: AnyObj) => {
          group.traverse((node: AnyObj) => {
            node.geometry?.dispose?.();
            const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
            mats.forEach((m: AnyObj) => { Object.values(m).forEach((v: AnyObj) => { if (v?.isTexture) v.dispose(); }); m.dispose?.(); });
          });
          group.clear();
        };
        // v356: plano em cache 500ms — estimar triângulos a cada frame
        // (resize/buildWorld/sombras chamavam planFor 3×/frame) era lixo.
        let planCache: AnyObj = null; let planCacheAt = 0; let planCacheKey = '';
        const planFor = () => { const p = liveProject(); const bp = (p as AnyObj).game?.logic?.blueprint;
          const key = `${bp?.genre || ''}|${bp?.sceneKind || ''}|${p.objects.length}|${propsRef.current.quality}`;
          const now = performance.now();
          if (planCache && key === planCacheKey && now - planCacheAt < 500) return planCache;
          planCacheKey = key; planCacheAt = now;
          planCache = phoneScenePlan(String(bp?.genre || ''), String(bp?.sceneKind || ''), p.objects, qualityProfile(propsRef.current.quality));
          return planCache; }; // v354+v356
        const buildWorld = () => {
          const p = liveProject(); const { quality: q } = propsRef.current;
          const w = normalizeWorld3D(p.world);
          const plan = planFor();
          const key = [q, plan.reduced ? 'leve' : '', plan.grid, plan.waterSeg, plan.trees, w.enabled, w.environment, w.mode, w.seed, w.size, w.waterLevel, w.volcano, w.ambientFx, w.biomes.join(','), w.loopLength, String((p as AnyObj).game?.logic?.blueprint?.sceneKind || '')].join('|'); // v356 chave barata sem JSON por frame
          if (key === worldKey) return;
          worldKey = key; disposeGroup(worldGroup); water = null; volcanoFx = null; ambientFxSys = null; treeCount = 0;
          if (!w.enabled) {
            const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 48),
              new THREE.MeshStandardMaterial({ map: detailTexture('#3f7d32', '#79b657', true), roughness: 0.95 }));
            ground.rotation.x = -Math.PI / 2; ground.position.y = -1.06; ground.receiveShadow = true; worldGroup.add(ground);
            return;
          }
          const prof = qualityProfile(q);
          const view = Math.min(w.size, 52), seg = plan.grid; // v354 terreno dentro do orçamento
          const geo = new THREE.PlaneGeometry(view, view, seg, seg);
          geo.rotateX(-Math.PI / 2);
          const pos = geo.attributes.position;
          const colors = new Float32Array(pos.count * 3);
          const palCache = new Map<string, AnyObj[]>();
          const palFor = (env: string) => { if (!palCache.has(env)) palCache.set(env, (PAL[env] || PAL.plains).map((c) => new THREE.Color(c))); return palCache.get(env)!; };
          const pal = palFor(w.environment);
          const sand = new THREE.Color('#ecd28a');
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), z = pos.getZ(i), y = terrainHeightAt(w, x, z);
            const envHere = biomeAt(w, x, z); const pal = palFor(envHere); // v221 cor da zona
            const rock = new THREE.Color(envHere === 'desert' || envHere === 'canyon' ? '#9a5a28' : '#7d7668');
            pos.setY(i, y);
            const e = view / seg;
            const slope = Math.min(1, Math.abs(terrainHeightAt(w, x + e, z) - y) + Math.abs(terrainHeightAt(w, x, z + e) - y));
            let col = y < -0.45 ? pal[0].clone().lerp(pal[1], Math.max(0, (y + 1.7) / 1.25))
              : pal[1].clone().lerp(pal[2], Math.min(1, (y + 0.45) / 2.3));
            if (y < waterY(w) + 0.22 && envHere !== 'city' && envHere !== 'arena') col.lerp(sand, 0.72); // v293 arena sem areia/água
            if (envHere === 'city') { // v212 ruas/passeios legíveis, sem placas escuras gigantes
              const rx = Math.abs(((x % 6) + 6) % 6), rz = Math.abs(((z % 6) + 6) % 6);
              const road = Math.min(rx, 6 - rx) < 0.62 || Math.min(rz, 6 - rz) < 0.62;
              const walk = Math.min(rx, 6 - rx) < 0.95 || Math.min(rz, 6 - rz) < 0.95;
              col = road ? new THREE.Color('#3f4756') : walk ? new THREE.Color('#9aa5b1') : new THREE.Color('#6f7d6a');
            }
            col.lerp(rock, Math.min(0.82, slope * 1.15));
            const vary = 0.93 + hash(w.seed + 7, Math.round(x * 3), Math.round(z * 3)) * 0.14;
            colors.set([col.r * vary, col.g * vary, col.b * vary], i * 3);
          }
          geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          geo.computeVertexNormals();
          const detail = detailTexture('#ffffff', w.environment === 'desert' || w.environment === 'canyon' ? '#8a5a24' : '#2e6b2e',
            !['desert', 'snow', 'city', 'canyon', 'arena'].includes(w.environment)); // v293 sem textura de relva na arena
          const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
            vertexColors: true, map: detail, bumpMap: detail, bumpScale: 0.55, roughness: 0.96, metalness: 0,
          }));
          terrain.receiveShadow = true; worldGroup.add(terrain);
          // Água animada com brilho do sol.
          const waterTex = detailTexture('#1b7fc1', '#cdefff', false); waterTex.repeat.set(9, 9);
          // v222: malha segmentada — ondas reais nos vértices, não folha lisa
          const waterGeo = new THREE.PlaneGeometry(view, view, plan.waterSeg, plan.waterSeg); // v354 água leve acima do teto waterGeo.rotateX(-Math.PI / 2); // v227 agua horizontal (rotacao estava comentada)
          water = new THREE.Mesh(waterGeo,
            new THREE.MeshPhysicalMaterial({ color: '#0e8fd0', map: waterTex, transparent: true, opacity: 0.66, depthWrite: false, roughness: 0.03, metalness: 0.02, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5, emissive: new THREE.Color('#043d63'), emissiveIntensity: 0.42 }));
          water.visible = !(w.biomes.length < 2 && (w.environment === 'city' || w.environment === 'arena')); water.position.y = waterY(w); // v293 arena fechada sem água
          water.receiveShadow = true; worldGroup.add(water); // v219 água entra mesmo na cena (antes ficava no comentário)
          const foamTex=detailTexture('#dff6ff','#ffffff',false); foamTex.repeat.set(16,16);
          const foam=new THREE.Mesh(new THREE.PlaneGeometry(view,view,1,1),new THREE.MeshBasicMaterial({map:foamTex,transparent:true,opacity:0.34,depthWrite:false}));
          foam.rotation.x=-Math.PI/2; foam.position.y=waterY(w)+0.025; foam.visible=water.visible; foam.name='water-foam-v219'; worldGroup.add(foam); water.userData.foam=foam;
          // Árvores/cactos/prédios/rochas instanciados (draw calls baixos).
          const sceneKind277 = String((p as AnyObj).game?.logic?.blueprint?.sceneKind || ''); const genre277 = String((p as AnyObj).game?.logic?.blueprint?.genre || ''); const spots = decorAllowedForGenre(genre277, sceneKind277) ? decorSpots(w, plan.trees) : []; // v355 futebol sem árvores nem nas bordas; Subway fechado; voxel sem decor procedural
          treeCount = spots.length;
          const dummy = new THREE.Object3D();
          const addInstanced = (geometry: AnyObj, material: AnyObj, place: (spot: typeof spots[number], index: number) => void, subset: typeof spots = spots) => {
            if (!subset.length) return;
            const mesh = new THREE.InstancedMesh(geometry, material, subset.length);
            subset.forEach((spot, i) => { place(spot, i); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
            mesh.castShadow = plan.decorCastShadow; mesh.receiveShadow = true; worldGroup.add(mesh); // v354 sombra decor só dentro do teto
          };
          // v221: cada zona com a sua decoração — prédios na cidade, cactos
          // no deserto/cânion, palmeiras na ilha, pinheiros no resto.
          const groupOf = (env: string) => env === 'city' ? 'city' : (env === 'desert' || env === 'canyon') ? 'cactus' : env === 'island' ? 'palm' : 'tree';
          for (const kind of ['city', 'cactus', 'palm', 'tree'] as const) {
            const subset = spots.filter((sp) => groupOf(sp.env) === kind);
            if (!subset.length) continue;
            if (kind === 'city') {
              addInstanced(new THREE.BoxGeometry(1.25, 1, 1.25),
                new THREE.MeshStandardMaterial({ map: spriteTexture((g) => { g.fillStyle = '#93a7bd'; g.fillRect(0,0,256,256); for (let wy=14; wy<240; wy+=30) for (let wx=14; wx<240; wx+=30) { g.fillStyle = hash(w.seed, wx, wy) > 0.35 ? '#cfe9ff' : '#42566e'; g.fillRect(wx, wy, 18, 20); } }), roughness: 0.5, metalness: 0.15 }),
                (spot) => { const h = spot.h; dummy.position.set(spot.x, spot.y + h / 2, spot.z); dummy.rotation.set(0, spot.r, 0); dummy.scale.set(1, h, 1); }, subset);
            } else if (kind === 'cactus') {
              addInstanced(new THREE.CapsuleGeometry(0.17, 0.95, 5, 10),
                new THREE.MeshStandardMaterial({ color: '#3e8e4f', roughness: 0.85 }),
                (spot) => { dummy.position.set(spot.x, spot.y + 0.62 * spot.s, spot.z); dummy.rotation.set(0, spot.r, 0); dummy.scale.setScalar(spot.s); }, subset);
            } else {
              addInstanced(new THREE.CylinderGeometry(0.09, 0.15, 0.95, 8),
                new THREE.MeshStandardMaterial({ map: detailTexture('#6b4423', '#3f2812', false), roughness: 0.95 }),
                (spot) => { dummy.position.set(spot.x, spot.y + 0.45 * spot.s, spot.z); dummy.rotation.set(0, spot.r, 0); dummy.scale.setScalar(spot.s); }, subset);
              const crownMat = new THREE.MeshStandardMaterial({ color: '#2e7d32', map: detailTexture('#ffffff', '#1d5c2a', true), roughness: 0.92 });
              if (kind === 'palm') {
                addInstanced(new THREE.SphereGeometry(0.72, 14, 10), crownMat,
                  (spot) => { dummy.position.set(spot.x, spot.y + 1.45 * spot.s, spot.z); dummy.rotation.set(0, spot.r, 0); dummy.scale.set(spot.s, spot.s * 0.55, spot.s); }, subset);
              } else {
                for (let k = 0; k < 3; k++) {
                  addInstanced(new THREE.ConeGeometry(0.68 - k * 0.17, 1.05, 12), crownMat,
                    (spot) => { dummy.position.set(spot.x, spot.y + (1.05 + k * 0.55) * spot.s, spot.z); dummy.rotation.set(0, spot.r, 0); dummy.scale.setScalar(spot.s); }, subset);
                }
              }
            }
          }
          const rocks = spots.slice(0, 46);
          if (rocks.length) {
            const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.34, 0),
              new THREE.MeshStandardMaterial({ map: detailTexture('#8a8378', '#575046', false), roughness: 0.98 }), rocks.length);
            rocks.forEach((spot, i) => {
              const x = spot.x + 1.3, z = spot.z - 1.1;
              dummy.position.set(x, terrainHeightAt(w, x, z) + 0.1, z);
              dummy.rotation.set(i, i * 1.7, 0); dummy.scale.set(1, 0.68, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
            });
            mesh.castShadow = true; mesh.receiveShadow = true; worldGroup.add(mesh);
          }

          // v222 🌋 vulcão com lava a escorrer, fogo e luz que tremeluz
          if (w.volcano) {
            const spot = volcanoSpot(w.size, w.seed);
            const baseY = Math.max(terrainHeightAt(w, spot.x, spot.z), waterY(w) + 0.1);
            const rockMat = new THREE.MeshStandardMaterial({ map: detailTexture('#4a4038', '#241c16', false), roughness: 0.98 });
            const cone = new THREE.Mesh(new THREE.ConeGeometry(spot.radius, spot.height, 36, 6), rockMat);
            cone.position.set(spot.x, baseY + spot.height / 2 - 0.4, spot.z); cone.castShadow = true; cone.receiveShadow = true; worldGroup.add(cone);
            const craterY = baseY + spot.height - 0.42;
            const lavaMat = new THREE.MeshStandardMaterial({ color: '#ff5a00', emissive: new THREE.Color('#ff6a00'), emissiveIntensity: 2.4, roughness: 0.35 });
            const crater = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28), lavaMat);
            crater.rotation.x = -Math.PI / 2; crater.position.set(spot.x, craterY, spot.z); worldGroup.add(crater);
            const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.28, 10, 28), rockMat);
            rim.rotation.x = Math.PI / 2; rim.position.set(spot.x, craterY + 0.05, spot.z); rim.castShadow = true; worldGroup.add(rim);
            // lava a escorrer pela encosta virada ao spawn
            const dirX = -Math.sign(spot.x || 1), dirZ = 0.55;
            for (let i = 0; i < 7; i++) {
              const f = i / 6; const lx = spot.x + dirX * (0.9 + f * 3.4); const lz = spot.z + dirZ * f * 2.2;
              const ly = craterY - f * (spot.height - 0.9) + 0.12;
              const flow = new THREE.Mesh(new THREE.SphereGeometry(0.42 - f * 0.12, 12, 10), lavaMat);
              flow.scale.set(1.5, 0.32, 0.8); flow.position.set(lx, ly, lz); flow.rotation.y = Math.atan2(dirX, dirZ); worldGroup.add(flow);
            }
            const lavaLight = new THREE.PointLight('#ff7a1a', 60, 26, 1.8);
            lavaLight.position.set(spot.x, craterY + 1.2, spot.z); worldGroup.add(lavaLight);
            // fogo/brasas/fumo a subir da cratera
            const fireN = 0; // v299 sem brasas/fumo constantes da cratera (lava e luz ficam)
            const firePos = new Float32Array(fireN * 3); const fireSeed = new Float32Array(fireN * 2);
            for (let i = 0; i < fireN; i++) { fireSeed.set([Math.random(), Math.random()], i * 2); }
            const fireGeo = new THREE.BufferGeometry(); fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3));
            const fire = new THREE.Points(fireGeo, new THREE.PointsMaterial({ color: '#ffb347', size: 0.22, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
            fire.frustumCulled = false; worldGroup.add(fire);
            volcanoFx = { spot, craterY, lavaMat, lavaLight, fire, firePos, fireSeed, fireN };
          }
          // v222 ❄️ cristais de gelo nas zonas de neve/montanha
          {
            const envs = w.biomes.length > 1 ? w.biomes : [w.environment];
            if (envs.includes('snow') || envs.includes('mountains')) {
              const iceSpots: Array<{ x: number; y: number; z: number; s: number }> = [];
              for (let i = 0; i < 500 && iceSpots.length < 80; i++) {
                const x = (hash(w.seed + 131, i, 3) - 0.5) * (view - 4), z = (hash(w.seed + 137, i, 5) - 0.5) * (view - 4);
                const env = biomeAt(w, x, z); if (env !== 'snow' && env !== 'mountains') continue;
                const y = terrainHeightAt(w, x, z); if (y < waterY(w) + 0.05 || Math.hypot(x, z) < 4) continue;
                iceSpots.push({ x, y, z, s: 0.5 + hash(w.seed, i, 7) * 1.1 });
              }
              if (iceSpots.length) {
                const mesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 1.15, 6),
                  new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.82, roughness: 0.12, clearcoat: 1, emissive: new THREE.Color('#1d4e6b'), emissiveIntensity: 0.4 }), iceSpots.length);
                iceSpots.forEach((sp, i) => { dummy.position.set(sp.x, sp.y + 0.5 * sp.s, sp.z); dummy.rotation.set((hash(w.seed, i, 1) - 0.5) * 0.5, i, (hash(w.seed, i, 2) - 0.5) * 0.5); dummy.scale.setScalar(sp.s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
                mesh.castShadow = true; worldGroup.add(mesh);
              }
            }
          }
          // v222 poeiras ambientais: calor / frio-neve / brasas / pólen
          {
            const kind = ambientFxFor(w.environment, w.biomes, w.volcano, w.ambientFx);
            if (kind !== 'off') {
              const n = 420; const pos = new Float32Array(n * 3); const seedArr = new Float32Array(n * 3);
              for (let i = 0; i < n; i++) {
                pos.set([(hash(w.seed + 201, i, 1) - 0.5) * view, hash(w.seed + 203, i, 2) * 7 - 0.5, (hash(w.seed + 205, i, 3) - 0.5) * view], i * 3);
                seedArr.set([hash(w.seed, i, 4), hash(w.seed, i, 5), hash(w.seed, i, 6)], i * 3);
              }
              const geo2 = new THREE.BufferGeometry(); geo2.setAttribute('position', new THREE.BufferAttribute(pos, 3));
              const color = kind === 'heat' ? '#f2c879' : kind === 'cold' ? '#ffffff' : kind === 'embers' ? '#ffb347' : '#cdea9a';
              const points = new THREE.Points(geo2, new THREE.PointsMaterial({ color, size: kind === 'cold' ? 0.13 : 0.1, transparent: true, opacity: kind === 'cold' ? 0.9 : 0.65, depthWrite: false, blending: kind === 'embers' ? THREE.AdditiveBlending : THREE.NormalBlending }));
              points.frustumCulled = false; worldGroup.add(points);
              ambientFxSys = { kind, points, pos, seedArr, n, view };
            }
          }
        };

        const loader = new GLTFLoader();
        const draco = new DRACOLoader();
        draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/draco/gltf/');
        loader.setDRACOLoader(draco);
        const ktx2 = new KTX2Loader();
        ktx2.setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/basis/');
        ktx2.detectSupport(renderer);
        loader.setKTX2Loader(ktx2);
        loader.setMeshoptDecoder(MeshoptDecoder);
        const glbCache = new Map<string, Promise<AnyObj>>();
        const loadGlb = (o: Object3D): Promise<AnyObj> => {
          const key = o.glb?.sourceKey || o.glb?.sourceUrl || o.id;
          const hit = glbCache.get(key); if (hit) return hit;
          const promise = (async () => {
            const blob = await loadGlbSource(o.glb?.sourceKey);
            const url = blob ? URL.createObjectURL(blob) : o.glb?.sourceUrl;
            if (!url) throw new Error('GLB original não guardado');
            try { return await loader.loadAsync(url); }
            finally { if (blob) URL.revokeObjectURL(url); }
          })();
          glbCache.set(key, promise);
          promise.catch(() => glbCache.delete(key));
          return promise;
        };
        const clipFor = (clips: AnyObj[], animation: string) => {
          const patterns: Record<string, RegExp> = {
            idle: /idle|stand|respir/i, walk: /walk|andar/i, walkback: /walk|andar/i, run: /run|sprint|corr/i,
            attack: /attack|hit|sword|espada|atac/i, aim: /aim|shoot|fire|rifle|pistol|mirar|dispar/i, kick: /kick|soccer|football|chut|remat/i, punch: /punch|boxing|fight|murro|soco/i, jump: /jump|salt/i, dance: /dance|danc/i,
            wave: /wave|acenar/i, swim: /swim|nadar/i, crouch: /crouch|agach/i, bounce: /bounce|jump/i,
          };
          return clips.find((c) => patterns[animation]?.test(c.name)) || clips.find((c) => /idle|walk/i.test(c.name)) || clips[0];
        };
        // v226: clip EXATO da acao. So idle nao conta como andar: sem clip
        // exato, ossos posados por codigo / vida do corpo inteiro mexem.
        const exactClipFor = (clips: AnyObj[], animation: string) => {
          const patterns: Record<string, RegExp> = {
            idle: /idle|stand|respir/i, walk: /walk|andar|locomotion/i, walkback: /walk|andar/i, run: /run|sprint|corr/i,
            attack: /attack|hit|sword|espada|atac/i, aim: /aim|shoot|fire|rifle|pistol|mirar|dispar/i, kick: /kick|soccer|football|chut|remat/i, punch: /punch|boxing|fight|murro|soco/i, jump: /jump|salt/i, dance: /dance|danc/i,
            wave: /wave|acenar/i, swim: /swim|nadar/i, crouch: /crouch|agach/i, bounce: /bounce|jump/i,
          };
          return clips.find((c) => patterns[animation]?.test(c.name));
        };

        interface Entry { group: AnyObj; object: Object3D; mixer?: AnyObj; action?: AnyObj; clipName?: string; bones?: Partial<Record<BoneRole, AnyObj>>; rest?: Map<AnyObj, AnyObj>; pivots?: Partial<Record<BoneRole, AnyObj>> }
        const entries = new Map<string, Entry>();
        let objectsKey = '';
        // v301 textura procedural leve por material (cache 128px, tiling
        // pela escala do objeto): parede de betão/tijolo, chão de relva/
        // asfalto, lona do ringue — nunca quadrado liso sem textura.
        const materialTexCache = new Map<string, AnyObj>();
        const materialTexture = (mat: Material3DKind, repeat: number) => {
          const key = `${mat}:${repeat}`;
          const hit = materialTexCache.get(key); if (hit) return hit;
          const c = document.createElement('canvas'); c.width = c.height = 128;
          const g = c.getContext('2d')!;
          drawTexturedPolygon(g, { points: [[0, 0], [128, 0], [128, 128], [0, 128]], fill: '#e8edf2', material: mat, textureScale: 1.6, textureStrength: 0.85, seed: 7 });
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat, repeat);
          tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          materialTexCache.set(key, tex); return tex;
        };
        const materialFor = (o: Object3D) => {
          const mat = new THREE.MeshStandardMaterial({
            color: o.color, roughness: o.roughness ?? 0.55, metalness: o.metallic ?? 0.08,
            transparent: (o.opacity ?? 1) < 0.99, opacity: o.opacity ?? 1,
            emissive: new THREE.Color(o.color), emissiveIntensity: (o.emissive ?? 0) * 0.7,
          });
          if (o.material && o.material !== 'smooth' && !o.textureImageUrl
            && ['cube', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'plane', 'house', 'stairs'].includes(o.kind)) {
            const repeat = Math.max(1, Math.min(12, Math.round(Math.max(o.sx, o.sz, o.sy) * (o.textureScale || 1))));
            mat.map = materialTexture(o.material, repeat);
          }
          return mat;
        };
        const primitive = (o: Object3D): AnyObj => {
          const group = new THREE.Group();
          const mat = materialFor(o);
          const add = (geo: AnyObj, x = 0, y = 0, z = 0, material = mat, rx = 0, rz = 0) => {
            const mesh = new THREE.Mesh(geo, material); mesh.position.set(x, y, z); mesh.rotation.set(rx, 0, rz);
            mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh;
          };
          if (o.kind === 'character') {
            const skinDef = skinById(o.skinId); const app = sanitizeAppearance(o.appearance, o.id); // v234 forma/idade/cara proprias
            const skin = new THREE.MeshStandardMaterial({ color: app.skinTone, roughness: app.form==='robot'?0.35:0.65, metalness: app.form==='robot'?0.55:0 });
            const pants = new THREE.MeshStandardMaterial({ color: app.pants, roughness: 0.8 }); const shirtMat = new THREE.MeshStandardMaterial({ color: app.shirt, roughness: 0.72 });
            // v231 roupa com forma: casaco curto/tapered, peito, fecho e gola —
            // nao um tubo comprido. Bracos/pernas com proporcao humana.
            const torso = add(new THREE.CylinderGeometry(0.24, 0.19, 0.62, 20), 0, 0.12, 0, shirtMat); torso.scale.set(1, 1, 0.82);
            const chest = add(new THREE.SphereGeometry(0.25, 24, 16), 0, 0.34, 0.01, shirtMat); chest.scale.set(1.02, 0.72, 0.82);
            const trim = new THREE.MeshStandardMaterial({ color: skinDef.accessoryColor, roughness: 0.65 });
            add(new THREE.BoxGeometry(0.045, 0.52, 0.025), 0, 0.12, 0.205, trim); // fecho
            add(new THREE.TorusGeometry(0.13, 0.035, 10, 24), 0, 0.47, 0, trim).rotation.x = Math.PI / 2; // gola
            for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.13, 0.1, 0.025), side * 0.13, -0.02, 0.175, trim); // bolsos
            // v226 cara do heroi: olhos/sobrancelhas/nariz/boca/orelhas/
            // bochechas (frente = +Z, como os sapatos). Cabelo atras/cima,
            // nunca a tapar os olhos.
            add(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 14), 0, 0.52, 0, skin); // pescoco
            const head = add(new THREE.SphereGeometry(0.24, 28, 22), 0, 0.76, 0, skin);
            head.scale.set(app.form==='alien'?1.12:app.form==='child'?1.08:0.92, app.form==='alien'?1.18:1.05, 0.98);
            const hairMat = new THREE.MeshStandardMaterial({ color: app.hairColor, roughness: 0.92 });
            if (app.hairStyle !== 'bald') { const hair = add(new THREE.SphereGeometry(0.255, 28, 18), 0, 0.86, -0.055, hairMat); hair.scale.set(0.98, 0.78, 1.0); }
            if (app.hairStyle === 'long') { const back = add(new THREE.BoxGeometry(0.42, 0.72, 0.14), 0, 0.48, -0.22, hairMat); back.rotation.x = 0.08; for (const side of [-1,1]) add(new THREE.BoxGeometry(0.11,0.58,0.12), side*0.24,0.55,-0.08,hairMat); }
            else if (app.hairStyle === 'ponytail') { const tail = add(new THREE.CapsuleGeometry(0.075,0.42,5,10), 0,0.62,-0.3,hairMat); tail.rotation.x=0.35; }
            else if (app.hairStyle === 'bun') add(new THREE.SphereGeometry(0.13,18,12),0,1.02,-0.14,hairMat);
            else if (app.hairStyle === 'spiky') for(let i=-2;i<=2;i++){const spike=add(new THREE.ConeGeometry(0.075,0.34,8),i*0.09,1.05,-0.02,hairMat);spike.rotation.z=-i*0.18;}
            else if (app.hairStyle === 'mohawk') add(new THREE.BoxGeometry(0.07,0.34,0.42),0,1.04,-0.02,hairMat);
            if (app.form === 'woman') { const skirt=add(new THREE.ConeGeometry(0.34,0.42,24),0,-0.28,0,shirtMat); skirt.scale.set(1,1,0.82); }
            if (app.form === 'alien') for(const side of [-1,1]){const ant=add(new THREE.CylinderGeometry(0.018,0.018,0.34,8),side*0.13,1.08,0,skin);ant.rotation.z=side*-0.35;add(new THREE.SphereGeometry(0.055,12,10),side*0.19,1.25,0,new THREE.MeshStandardMaterial({color:'#a3e635',emissive:new THREE.Color('#65a30d'),emissiveIntensity:0.8}));}
            if (app.form === 'fish') { const tail=add(new THREE.ConeGeometry(0.3,0.62,4),0,-0.05,-0.48,new THREE.MeshStandardMaterial({color:'#f97316',roughness:0.6,side:THREE.DoubleSide}));tail.rotation.x=-Math.PI/2;tail.scale.set(1.5,1,0.35);const fin=add(new THREE.ConeGeometry(0.2,0.42,4),0,0.52,-0.18,new THREE.MeshStandardMaterial({color:'#f97316',side:THREE.DoubleSide}));fin.scale.set(0.25,1,1); }
            if (app.form === 'cat') { for(const side of [-1,1]){const ear=add(new THREE.ConeGeometry(0.1,0.24,4),side*0.16,1.02,0,skin);ear.rotation.z=side*-0.15;} const tail=add(new THREE.CapsuleGeometry(0.045,0.55,5,10),0.28,-0.25,-0.3,skin);tail.rotation.z=-0.7; }
            if (app.form === 'robot') { add(new THREE.CylinderGeometry(0.02,0.02,0.3,8),0,1.08,0,skin);add(new THREE.SphereGeometry(0.06,12,10),0,1.26,0,new THREE.MeshStandardMaterial({color:'#38bdf8',emissive:new THREE.Color('#0284c7'),emissiveIntensity:1}));add(new THREE.BoxGeometry(0.24,0.18,0.03),0,0.18,0.22,new THREE.MeshStandardMaterial({color:'#0ea5e9',emissive:new THREE.Color('#0369a1'),emissiveIntensity:0.7})); }
            if (app.age >= 60 && app.form === 'man') { const beard=add(new THREE.ConeGeometry(0.16,0.42,16),0,0.48,0.16,hairMat); beard.rotation.x=0.15; }
            const eyeWhite = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });
            const iris = new THREE.MeshStandardMaterial({ color: app.eyeColor, roughness: 0.25 });
            const browMat = new THREE.MeshStandardMaterial({ color: '#2e2018', roughness: 0.9 });
            for (const side of [-1, 1]) {
              const eye = add(new THREE.SphereGeometry(app.form==='anime'||app.form==='alien'?0.062:0.045, 16, 12), side * 0.085, 0.79, 0.205, eyeWhite);
              eye.scale.set(1, 1.15, 0.55);
              add(new THREE.SphereGeometry(app.form==='anime'||app.form==='alien'?0.038:0.024, 14, 10), side * 0.085, 0.79, 0.238, iris);
              add(new THREE.SphereGeometry(0.008, 8, 6), side * 0.077, 0.805, 0.256, eyeWhite);
              const brow = add(new THREE.BoxGeometry(0.095, 0.018, 0.02), side * 0.088, 0.875, 0.215, browMat);
              brow.rotation.z = side * -0.12;
              const ear = add(new THREE.SphereGeometry(0.055, 12, 10), side * 0.225, 0.76, 0, skin);
              ear.scale.set(0.45, 0.8, 0.65);
              const cheek = add(new THREE.SphereGeometry(0.045, 12, 10), side * 0.13, 0.68, 0.185,
                new THREE.MeshStandardMaterial({ color: '#e59a7a', roughness: 0.8 }));
              cheek.scale.set(1, 0.7, 0.4);
            }
            const nose = add(new THREE.ConeGeometry(0.035, 0.09, 12), 0, 0.72, 0.235, skin);
            nose.rotation.x = Math.PI / 2.25;
            const mouth = add(new THREE.TorusGeometry(0.055, 0.012, 8, 18, Math.PI), 0, 0.645, 0.215,
              new THREE.MeshStandardMaterial({ color: '#8a4638', roughness: 0.6 }));
            mouth.rotation.z = Math.PI; // sorriso
            add(new THREE.BoxGeometry(0.4, 0.09, 0.32), 0, -0.17, 0, pants); add(new THREE.BoxGeometry(0.12, 0.055, 0.03), 0, -0.17, 0.175, trim); // cinto + fivela
            // v214: braços/pernas em pivôs no ombro/anca — mexem de verdade
            const pivot = (role: string, x: number, y: number, geo: AnyObj, material: AnyObj, drop: number) => {
              const g = new THREE.Group(); g.position.set(x, y, 0);
              const m = new THREE.Mesh(geo, material); m.position.y = -drop; m.castShadow = true; g.add(m);
              group.add(g); (group.userData.pivots ||= {})[role] = g; return g;
            };
            const limb=(upper:string,lower:string,end:string,x:number,y:number,upperGeo:AnyObj,lowerGeo:AnyObj,upperMat:AnyObj,lowerMat:AnyObj,upperDrop:number,lowerDrop:number,endGeo:AnyObj,endMat:AnyObj,endForward=0)=>{
              const up=pivot(upper,x,y,upperGeo,upperMat,upperDrop);
              const low=new THREE.Group(); low.position.y=-upperDrop*2; up.add(low); (group.userData.pivots ||= {})[lower]=low;
              const lm=new THREE.Mesh(lowerGeo,lowerMat); lm.position.y=-lowerDrop; lm.castShadow=true; low.add(lm);
              const en=new THREE.Group(); en.position.y=-lowerDrop*2; low.add(en); (group.userData.pivots ||= {})[end]=en;
              const em=new THREE.Mesh(endGeo,endMat); em.position.set(0,-0.03,endForward); em.castShadow=true; en.add(em);
            };
            const shoe=new THREE.MeshStandardMaterial({color:app.shoes,roughness:0.55});
            for (const side of [-1, 1]) { const sh = add(new THREE.SphereGeometry(0.105, 16, 12), side * 0.36, 0.4, 0, shirtMat); sh.scale.set(1, 0.9, 0.95); } // v231 ombros fora, manga curta
            limb('armL','foreL','handL',-HERO_SHOULDER_X,0.38,new THREE.CapsuleGeometry(HERO_ARM_RADIUS,0.3,5,10),new THREE.CapsuleGeometry(0.062,0.28,5,10),shirtMat,skin,0.20,0.19,new THREE.SphereGeometry(0.08,14,10),skin);
            limb('armR','foreR','handR',HERO_SHOULDER_X,0.38,new THREE.CapsuleGeometry(HERO_ARM_RADIUS,0.3,5,10),new THREE.CapsuleGeometry(0.062,0.28,5,10),shirtMat,skin,0.20,0.19,new THREE.SphereGeometry(0.08,14,10),skin);
            limb('legL','shinL','footL',-0.155,-0.18,new THREE.CapsuleGeometry(0.125,0.25,5,12),new THREE.CapsuleGeometry(0.102,0.22,5,12),pants,pants,0.18,0.1525,new THREE.BoxGeometry(0.18,0.09,0.36),shoe,0.09); // v234 sola em CHARACTER_SOLE_Y=-0.92
            limb('legR','shinR','footR',0.155,-0.18,new THREE.CapsuleGeometry(0.125,0.25,5,12),new THREE.CapsuleGeometry(0.102,0.22,5,12),pants,pants,0.18,0.1525,new THREE.BoxGeometry(0.18,0.09,0.36),shoe,0.09);
            // v229 acessorio da skin/escolhido (nunca tapa os olhos)
            const acc = o.accessory || skinDef.accessory;
            const accMat = new THREE.MeshStandardMaterial({ color: skinDef.accessoryColor, roughness: 0.6 });
            if (acc === 'cap') { const c = add(new THREE.SphereGeometry(0.26, 24, 14), 0, 0.9, -0.02, accMat); c.scale.set(1, 0.62, 1); add(new THREE.BoxGeometry(0.3, 0.035, 0.24), 0, 0.86, 0.3, accMat); }
            else if (acc === 'hat') { add(new THREE.CylinderGeometry(0.36, 0.38, 0.035, 28), 0, 0.92, 0, accMat); add(new THREE.CylinderGeometry(0.21, 0.23, 0.24, 24), 0, 1.04, 0, accMat); }
            else if (acc === 'helmet') { const h = add(new THREE.SphereGeometry(0.285, 28, 18), 0, 0.82, -0.02, new THREE.MeshStandardMaterial({ color: skinDef.accessoryColor, roughness: 0.3, metalness: 0.15 })); h.scale.set(1, 0.92, 1); }
            else if (acc === 'crown') { add(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 18), 0, 1.02, 0, new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.25, metalness: 0.75 })); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.ConeGeometry(0.045, 0.14, 8), Math.sin(a) * 0.19, 1.15, Math.cos(a) * 0.19, accMat); } }
            else if (acc === 'glasses') { for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.14, 0.09, 0.03), side * 0.09, 0.79, 0.24, new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2, metalness: 0.3 })); add(new THREE.BoxGeometry(0.06, 0.02, 0.02), 0, 0.81, 0.24, accMat); }
            else if (acc === 'backpack') { const b = add(new THREE.BoxGeometry(0.4, 0.52, 0.2), 0, 0.12, -0.3, accMat); b.rotation.x = 0.06; add(new THREE.BoxGeometry(0.3, 0.2, 0.06), 0, 0.02, -0.42, accMat); }
            else if (acc === 'cape') { const c = add(new THREE.BoxGeometry(0.52, 0.95, 0.045), 0, -0.05, -0.3, new THREE.MeshStandardMaterial({ color: skinDef.accessoryColor, roughness: 0.85, side: THREE.DoubleSide })); c.rotation.x = 0.14; }
            else if (acc === 'shield') { const sh = add(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 28), -0.52, 0.05, 0.1, new THREE.MeshStandardMaterial({ color: skinDef.accessoryColor, roughness: 0.35, metalness: 0.55 })); sh.rotation.z = Math.PI / 2; sh.rotation.y = 0.35; }
            else if (acc === 'headphones') { const band = add(new THREE.TorusGeometry(0.26, 0.035, 10, 24, Math.PI), 0, 0.8, 0, accMat); band.rotation.z = 0; for (const side of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 18), side * 0.25, 0.76, 0, accMat).rotation.z = Math.PI / 2; }
            // v229 arma com pega real na mao direita do jogador
            const wid = o.role === 'player' ? (propsRef.current.weaponId || 'punho') : 'punho';
            if (wid !== 'punho') {
              const grip = gripForWeapon(wid);
              const hand = (group.userData.pivots || {}).handR;
              if (hand) {
                const wg = new THREE.Group(); wg.position.set(0, -0.05, 0.06); wg.rotation.x = -0.5;
                const metal = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.8 });
                const dark = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.5, metalness: 0.3 });
                const wadd = (geo: AnyObj, x: number, y: number, z: number, m: AnyObj, rx = 0, rz = 0) => { const mm = new THREE.Mesh(geo, m); mm.position.set(x, y, z); mm.rotation.set(rx, 0, rz); mm.castShadow = true; wg.add(mm); return mm; };
                if (wid === 'faca') { wadd(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 10), 0, 0, 0.01, dark, Math.PI / 2); wadd(new THREE.BoxGeometry(0.14, 0.03, 0.04), 0, 0, 0.11, metal); wadd(new THREE.BoxGeometry(0.045, 0.01, grip.length), 0, 0, 0.13 + grip.length / 2, metal); wadd(new THREE.ConeGeometry(0.032, 0.11, 4), 0, 0, 0.16 + grip.length, metal, Math.PI / 2); }
                else if (wid === 'espada') { wadd(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), 0, 0, 0.02, dark, Math.PI / 2); wadd(new THREE.BoxGeometry(0.2, 0.035, 0.05), 0, 0, 0.14, metal); const blade = wadd(new THREE.BoxGeometry(0.055, 0.012, grip.length), 0, 0, 0.16 + grip.length / 2, metal); blade.rotation.y = 0.02; wadd(new THREE.ConeGeometry(0.04, 0.16, 4), 0, 0, 0.2 + grip.length, metal, Math.PI / 2); }
                else if (wid === 'pistola') { wadd(new THREE.BoxGeometry(0.06, 0.16, 0.08), 0, -0.05, 0.02, dark, 0.35); wadd(new THREE.BoxGeometry(0.055, 0.07, grip.length), 0, 0.03, 0.16, dark); }
                else if (wid === 'espingarda') { wadd(new THREE.BoxGeometry(0.07, 0.12, 0.34), 0, -0.02, 0.05, new THREE.MeshStandardMaterial({ color: '#7c4a21', roughness: 0.7 })); wadd(new THREE.CylinderGeometry(0.028, 0.028, grip.length, 12), 0, 0.05, 0.45, dark, Math.PI / 2); }
                else if (wid === 'arco') { const bow = wadd(new THREE.TorusGeometry(0.42, 0.025, 8, 24, Math.PI * 1.15), 0, 0.1, 0.18, new THREE.MeshStandardMaterial({ color: '#7c4a21', roughness: 0.7 })); bow.rotation.z = Math.PI / 2 + 0.24; wadd(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), 0, 0.1, 0.05, metal, 0, 0); }
                else if (wid === 'varinha') { wadd(new THREE.CylinderGeometry(0.02, 0.028, grip.length, 10), 0, 0, 0.2, new THREE.MeshStandardMaterial({ color: '#5b3a1e', roughness: 0.7 }), Math.PI / 2); wadd(new THREE.SphereGeometry(0.055, 14, 10), 0, 0, 0.46, new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: new THREE.Color('#a855f7'), emissiveIntensity: 0.9, roughness: 0.3 })); }
                hand.add(wg);
              }
            }
          } else if (o.kind === 'animal') { // v236 animal vivo: corpo/cabeca/orelhas/cauda/pernas (asas no passaro)
            const def = animalById(o.animalKind);
            const fur = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.85 });
            const belly = new THREE.MeshStandardMaterial({ color: def.belly, roughness: 0.9 });
            const darkM = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.6 });
            const parts: Record<string, AnyObj> = {};
            const body = add(new THREE.CapsuleGeometry(0.30, 0.62, 6, 14), 0, 0.02, 0, fur); body.rotation.x = Math.PI / 2; body.scale.set(0.92, 1, 1);
            const chest = add(new THREE.SphereGeometry(0.27, 18, 12), 0, -0.05, 0.34, belly); chest.scale.set(0.9, 0.95, 1);
            const headG = new THREE.Group(); headG.position.set(0, 0.30, 0.58); group.add(headG); parts.head = headG;
            const hadd = (geo: AnyObj, x: number, y: number, z: number, m: AnyObj) => { const mm = new THREE.Mesh(geo, m); mm.position.set(x, y, z); mm.castShadow = true; headG.add(mm); return mm; };
            const skull = hadd(new THREE.SphereGeometry(def.id === 'horse' ? 0.24 : 0.27, 22, 16), 0, 0, 0, fur); skull.scale.set(0.92, 0.95, 1.05);
            const snout = hadd(new THREE.CapsuleGeometry(def.id === 'bird' ? 0.07 : 0.13, def.id === 'horse' ? 0.34 : 0.18, 5, 10), 0, -0.06, 0.30, def.id === 'bird' ? new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.6 }) : belly);
            snout.rotation.x = Math.PI / 2; if (def.id === 'bird') snout.scale.set(0.7, 1, 0.7);
            hadd(new THREE.SphereGeometry(0.045, 10, 8), 0, -0.03, def.id === 'horse' ? 0.52 : 0.44, darkM); // nariz/bico
            for (const side of [-1, 1]) {
              hadd(new THREE.SphereGeometry(0.045, 12, 10), side * 0.13, 0.09, 0.22, darkM); // olhos
              const ear = hadd(new THREE.ConeGeometry(def.id === 'rabbit' ? 0.07 : 0.10, def.id === 'rabbit' ? 0.52 : 0.26, 8), side * 0.15, def.id === 'rabbit' ? 0.42 : 0.28, -0.04, fur);
              ear.rotation.z = side * -0.18; if (def.id === 'dog') { ear.scale.set(1, 1, 0.45); ear.rotation.x = 0.5; }
            }
            if (def.id === 'horse') { const mane = add(new THREE.BoxGeometry(0.10, 0.62, 0.30), 0, 0.38, 0.34, darkM); mane.rotation.x = 0.45; }
            if (def.id === 'fox' || def.id === 'cat' || def.id === 'dog') {
              const tailG = new THREE.Group(); tailG.position.set(0, 0.16, -0.58); group.add(tailG); parts.tail = tailG;
              const tail = new THREE.Mesh(new THREE.CapsuleGeometry(def.id === 'fox' ? 0.13 : 0.07, def.id === 'fox' ? 0.55 : 0.42, 5, 10), def.id === 'fox' ? belly : fur);
              tail.position.set(0, 0.16, -0.26); tail.rotation.x = -0.85; tail.castShadow = true; tailG.add(tail);
            } else if (def.id === 'rabbit') add(new THREE.SphereGeometry(0.14, 14, 10), 0, 0.05, -0.58, belly);
            else if (def.id === 'horse') { const tail = add(new THREE.CapsuleGeometry(0.07, 0.62, 5, 10), 0, -0.05, -0.62, darkM); tail.rotation.x = 0.35; }
            if (def.id === 'bird') {
              for (const side of [-1, 1]) {
                const wing = new THREE.Group(); wing.position.set(side * 0.24, 0.18, 0.02); group.add(wing);
                const wm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.34), fur);
                wm.position.x = side * 0.32; wm.castShadow = true; wing.add(wm);
                parts[side < 0 ? 'wingL' : 'wingR'] = wing;
              }
              const tailF = add(new THREE.BoxGeometry(0.30, 0.03, 0.34), 0, 0.08, -0.58, fur); tailF.rotation.x = -0.35;
            }
            const legAt = (name: string, x: number, z: number) => {
              const g = new THREE.Group(); g.position.set(x, -0.20, z); group.add(g);
              const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.30, 5, 10), fur);
              leg.position.y = -0.20; leg.castShadow = true; g.add(leg);
              const paw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.22), belly);
              paw.position.set(0, -0.42, 0.05); paw.castShadow = true; g.add(paw);
              parts[name] = g;
            };
            legAt('legFL', -0.20, 0.36); legAt('legFR', 0.20, 0.36); legAt('legBL', -0.20, -0.38); legAt('legBR', 0.20, -0.38);
            group.userData.animalParts = parts; group.userData.animalKind = def.id;
          } else if (o.kind === 'house') { // v237 casa entravel: paredes, telhado, janelas, porta que abre, interior vivo
            const W = Math.max(2.6, Math.abs(o.sx || 5)), D = Math.max(2.6, Math.abs(o.sz || 4.5)), H = 3.1 * Math.min(1.8, Math.max(0.7, Math.abs(o.sy || 1)));
            const floorY = -1.6, wallY = floorY + H / 2, t = 0.26, doorW = 1.15;
            const wall = new THREE.MeshStandardMaterial({ color: o.color || '#f59e0b', roughness: 0.85 });
            const wallIn = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9, side: THREE.DoubleSide });
            const roofM = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.8 });
            const wood = new THREE.MeshStandardMaterial({ color: '#7c4a21', roughness: 0.75 });
            const glass = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.15, metalness: 0.3, emissive: new THREE.Color('#fde68a'), emissiveIntensity: 0.35 });
            add(new THREE.BoxGeometry(W, 0.14, D), 0, floorY - 0.02, 0, wood); // chao interior
            const segLen = Math.max(0.2, (W - doorW) / 2);
            add(new THREE.BoxGeometry(segLen, H, t), -(doorW / 2 + segLen / 2), wallY, D / 2, wall);
            add(new THREE.BoxGeometry(segLen, H, t), doorW / 2 + segLen / 2, wallY, D / 2, wall);
            add(new THREE.BoxGeometry(doorW + 0.2, H - 2.25, t), 0, floorY + 2.25 + (H - 2.25) / 2, D / 2, wall); // verga da porta
            add(new THREE.BoxGeometry(W, H, t), 0, wallY, -D / 2, wallIn);
            add(new THREE.BoxGeometry(t, H, D), -W / 2, wallY, 0, wallIn);
            add(new THREE.BoxGeometry(t, H, D), W / 2, wallY, 0, wallIn);
            for (const side of [-1, 1]) { // janelas frente/lados com luz quente
              add(new THREE.BoxGeometry(0.85, 0.95, 0.08), side * (W / 2 - 1.0), floorY + 1.85, D / 2 + 0.1, glass);
              add(new THREE.BoxGeometry(0.08, 0.95, 0.85), side * (W / 2 + 0.1), floorY + 1.85, 0, glass);
            }
            const roofL = add(new THREE.BoxGeometry(W * 0.62, 0.16, D + 0.7), -W * 0.24, floorY + H + 0.55, 0, roofM); roofL.rotation.z = 0.52;
            const roofR = add(new THREE.BoxGeometry(W * 0.62, 0.16, D + 0.7), W * 0.24, floorY + H + 0.55, 0, roofM); roofR.rotation.z = -0.52;
            add(new THREE.BoxGeometry(0.45, 0.9, 0.45), W * 0.28, floorY + H + 0.75, -D * 0.2, new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.9 })); // chamine
            const pivot = new THREE.Group(); pivot.position.set(-doorW / 2, floorY, D / 2); group.add(pivot);
            const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, 2.2, 0.1), wood);
            door.position.set(doorW / 2, 1.1, 0); door.castShadow = true; pivot.add(door);
            const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.8, roughness: 0.25 }));
            knob.position.set(doorW - 0.16, 1.05, 0.1); pivot.add(knob);
            group.userData.doorPivot = pivot;
            // interior: mesa, cama, tapete, candeeiro quente
            add(new THREE.BoxGeometry(1.5, 0.1, 0.95), -W * 0.22, floorY + 0.78, -D * 0.18, wood);
            for (const [lx, lz] of [[-0.65, -0.38], [0.65, -0.38], [-0.65, 0.38], [0.65, 0.38]] as const)
              add(new THREE.BoxGeometry(0.09, 0.78, 0.09), -W * 0.22 + lx, floorY + 0.39, -D * 0.18 + lz, wood);
            add(new THREE.BoxGeometry(1.15, 0.32, 2.0), W * 0.28, floorY + 0.28, -D * 0.22, new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.85 }));
            add(new THREE.BoxGeometry(0.95, 0.16, 0.5), W * 0.28, floorY + 0.5, -D * 0.22 - 0.65, new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
            const rug = add(new THREE.CylinderGeometry(1.05, 1.05, 0.035, 28), 0, floorY + 0.06, D * 0.08, new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.95 })); rug.scale.set(1.25, 1, 0.8);
            const lamp = new THREE.PointLight(0xffd9a0, 14, 9, 1.6); lamp.position.set(0, floorY + H - 0.45, 0); group.add(lamp);
            add(new THREE.SphereGeometry(0.16, 16, 12), 0, floorY + H - 0.45, 0, new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 1.6 }));
          } else if (o.kind === 'stairs') { // v237 escadas a descer para baixo da terra
            const W = Math.max(1.4, Math.abs(o.sx || 2.4)), D = Math.max(1.8, Math.abs(o.sz || 4.4));
            const depth = Math.min(7, Math.max(1.2, Math.abs(o.sy || 1.6) * 1.8)), steps = 8, topY = -0.65;
            const stone = new THREE.MeshStandardMaterial({ color: o.color || '#78716c', roughness: 0.95 });
            const dark = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 1 });
            add(new THREE.BoxGeometry(W + 0.5, 0.1, D + 0.5), 0, topY + 0.03, 0, dark); // boca escura
            for (let i = 0; i < steps; i++) {
              const p = (i + 0.5) / steps;
              add(new THREE.BoxGeometry(W, 0.22, D / steps + 0.06), 0, topY - depth * ((i + 1) / steps) + 0.11, -D / 2 + p * D, stone);
            }
            for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.22, depth + 0.5, D), side * (W / 2 + 0.11), topY - depth / 2, 0, dark); // paredes do poco
            add(new THREE.BoxGeometry(W + 1.6, 0.2, 2.6), 0, topY - depth - 0.05, D / 2 + 1.2, stone); // chao/sala subterranea
            const glow = new THREE.PointLight(0xffb36b, 9, 8, 1.7); glow.position.set(0, topY - depth + 1.2, D / 2 + 0.6); group.add(glow);
          } else if (o.kind === 'hole') { // v237 buraco com rampa e fundo escuro
            const W = Math.max(1.4, Math.abs(o.sx || 3.2)), D = Math.max(1.8, Math.abs(o.sz || 3.2));
            const depth = Math.min(7, Math.max(1.2, Math.abs(o.sy || 1.5) * 1.8)), topY = -0.65;
            const earth = new THREE.MeshStandardMaterial({ color: '#44403c', roughness: 1 });
            const dark = new THREE.MeshStandardMaterial({ color: '#0c0a09', roughness: 1 });
            const mouth = add(new THREE.CylinderGeometry(Math.max(W, D) / 2 + 0.25, Math.max(W, D) / 2 + 0.25, 0.12, 28), 0, topY + 0.02, 0, dark);
            mouth.scale.set(W / Math.max(W, D), 1, D / Math.max(W, D));
            const pit = add(new THREE.CylinderGeometry(Math.max(W, D) / 2, Math.max(W, D) * 0.32, depth, 28, 1, true), 0, topY - depth / 2, 0,
              new THREE.MeshStandardMaterial({ color: '#292524', roughness: 1, side: THREE.DoubleSide }));
            pit.scale.set(W / Math.max(W, D), 1, D / Math.max(W, D));
            add(new THREE.CylinderGeometry(Math.max(W, D) * 0.34, Math.max(W, D) * 0.34, 0.18, 24), 0, topY - depth - 0.02, 0, earth);
            for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; add(new THREE.SphereGeometry(0.16 + (i % 3) * 0.05, 10, 8), Math.cos(a) * W * 0.52, topY + 0.08, Math.sin(a) * D * 0.52, earth); }
          } else if (o.kind === 'traffic-light') { // v236 semaforo: poste + 3 luzes reais por eixo
            const pole = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.45, metalness: 0.55 });
            add(new THREE.CylinderGeometry(0.09, 0.13, 0.22, 14), 0, -0.88, 0, pole);
            add(new THREE.CylinderGeometry(0.055, 0.055, 2.55, 12), 0, 0.32, 0, pole);
            add(new THREE.BoxGeometry(0.46, 1.08, 0.34), 0, 1.42, 0, pole);
            const lamps: Record<string, AnyObj> = {};
            ([['red', '#ef4444', 1.76], ['yellow', '#facc15', 1.42], ['green', '#22c55e', 1.08]] as const).forEach(([name, color, y]) => {
              const lampMat = new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.08, roughness: 0.3 });
              const lamp = add(new THREE.SphereGeometry(0.125, 20, 14), 0, y, 0.19, lampMat); lamp.scale.set(1, 1, 0.55);
              const hood = add(new THREE.BoxGeometry(0.34, 0.045, 0.24), 0, y + 0.15, 0.22, pole); hood.rotation.x = 0.35;
              lamps[name] = lampMat;
            });
            group.userData.trafficLamps = lamps;
          } else if (o.kind === 'vehicle') {
            // v229 veiculo procedural com rodas/rotor (spin no tick)
            const def = vehicleById(o.vehicleKind);
            const bodyMat = new THREE.MeshStandardMaterial({ color: o.color || def.color, roughness: 0.35, metalness: 0.25 });
            const glass = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.15, metalness: 0.4 });
            const tyre = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 });
            const spin: AnyObj[] = [];
            const wheel = (x: number, z: number, r = 0.34) => { const w = add(new THREE.CylinderGeometry(r, r, 0.22, 22), x, -0.62, z, tyre); w.rotation.z = Math.PI / 2; spin.push(w); const hub = add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.24, 14), x, -0.62, z, glass); hub.rotation.z = Math.PI / 2; spin.push(hub); };
            if (def.id === 'helicopter') {
              const cab = add(new THREE.SphereGeometry(0.72, 28, 20), 0, 0.1, 0.25, bodyMat); cab.scale.set(0.95, 0.85, 1.25);
              add(new THREE.SphereGeometry(0.5, 24, 16), 0, 0.22, 0.72, glass).scale.set(0.9, 0.8, 0.9);
              const tail = add(new THREE.CylinderGeometry(0.13, 0.2, 1.9, 14), 0, 0.28, -1.35, bodyMat); tail.rotation.x = Math.PI / 2 - 0.08;
              add(new THREE.BoxGeometry(0.06, 0.62, 0.34), 0, 0.5, -2.25, bodyMat);
              const rotor = new THREE.Group(); rotor.position.set(0, 0.78, 0.15); group.add(rotor);
              for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.035, 0.2), tyre); b.rotation.y = i * Math.PI / 2; b.castShadow = true; rotor.add(b); }
              spin.push(rotor);
              for (const sx of [-0.55, 0.55]) { add(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8), sx, -0.72, 0.15, tyre).rotation.x = Math.PI / 2; }
            } else if (def.id === 'boat') {
              const hull = add(new THREE.BoxGeometry(1.25, 0.55, 2.7), 0, -0.45, 0, bodyMat); hull.scale.set(1, 1, 1);
              const bow = add(new THREE.ConeGeometry(0.62, 1.0, 4), 0, -0.45, 1.8, bodyMat); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1.4, 1, 0.75);
              add(new THREE.BoxGeometry(1.05, 0.12, 2.3), 0, -0.14, 0, new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.8 }));
              add(new THREE.CylinderGeometry(0.045, 0.055, 2.1, 10), 0, 0.85, 0.25, tyre);
              const sail = add(new THREE.BoxGeometry(0.03, 1.55, 1.05), 0, 0.95, -0.28, new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85, side: THREE.DoubleSide })); sail.rotation.y = 0.12;
            } else if (def.id === 'motorbike' || def.id === 'bicycle') {
              const wr = def.id === 'motorbike' ? 0.42 : 0.46;
              for (const z of [0.85, -0.85]) { const w = add(new THREE.TorusGeometry(wr, 0.09, 12, 28), 0, -0.55, z, tyre); spin.push(w); }
              const frame = add(new THREE.BoxGeometry(0.16, 0.22, 1.35), 0, -0.18, 0, bodyMat); frame.rotation.x = -0.1;
              add(new THREE.BoxGeometry(0.34, 0.12, 0.62), 0, 0.08, -0.35, tyre); // banco
              add(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), 0, 0.28, 0.82, tyre).rotation.z = Math.PI / 2; // guiador
              if (def.id === 'motorbike') add(new THREE.BoxGeometry(0.4, 0.42, 0.8), 0, -0.28, 0.25, bodyMat);
            } else {
              const truck = def.id === 'truck';
              add(new THREE.BoxGeometry(1.5, 0.55, truck ? 3.4 : 2.9), 0, -0.32, 0, bodyMat);
              const cabin = add(new THREE.BoxGeometry(1.34, 0.62, truck ? 1.0 : 1.45), 0, 0.22, truck ? 1.05 : -0.12, def.id === 'police' ? new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.4 }) : bodyMat);
              add(new THREE.BoxGeometry(1.2, 0.44, truck ? 0.9 : 1.3), 0, 0.28, truck ? 1.05 : -0.12, glass);
              if (truck) add(new THREE.BoxGeometry(1.46, 1.15, 1.9), 0, 0.28, -0.85, new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.6 }));
              for (const sx of [-0.72, 0.72]) for (const z of [1.05, -1.05]) wheel(sx, z, truck ? 0.42 : 0.36);
              for (const sx of [-0.5, 0.5]) add(new THREE.SphereGeometry(0.11, 14, 10), sx, -0.28, (truck ? 1.72 : 1.48), new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.7 }));
              if (def.id === 'police') { add(new THREE.BoxGeometry(0.72, 0.16, 0.34), 0, 0.62, -0.12, new THREE.MeshStandardMaterial({ color: '#2563eb', emissive: new THREE.Color('#2563eb'), emissiveIntensity: 1.2 })); add(new THREE.BoxGeometry(0.36, 0.17, 0.35), 0.19, 0.62, -0.12, new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.2 })); }
            }
            group.userData.spin = spin; group.userData.vehicleKind = def.id;
          } else if (/^moeda\b/i.test(o.name)) { // v351 moeda em forma de moeda: disco dourado com aro, nunca esfera
            const gold = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.85, emissive: new THREE.Color('#a16207'), emissiveIntensity: 0.45 });
            const disc = add(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 32), 0, 0, 0, gold); disc.rotation.x = Math.PI / 2;
            add(new THREE.TorusGeometry(0.42, 0.045, 10, 36), 0, 0, 0, gold);
            const face = add(new THREE.CylinderGeometry(0.3, 0.3, 0.11, 28), 0, 0, 0,
              new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.2, metalness: 0.9, emissive: new THREE.Color('#b45309'), emissiveIntensity: 0.35 }));
            face.rotation.x = Math.PI / 2;
          } else if (/estrela/i.test(o.name)) { // v347 estrela em forma de estrela, nunca esfera
            const shape = new THREE.Shape();
            for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.26 : 0.58;
              const px = Math.cos(a) * r, py = Math.sin(a) * r; i ? shape.lineTo(px, py) : shape.moveTo(px, py); }
            shape.closePath();
            const star = add(new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }), 0, 0, -0.09);
            star.rotation.y = 0.2;
          } else if (/[aá]rvore|palmeira/i.test(o.name) && (o.kind === 'cone' || o.kind === 'cylinder')) { // v347 árvore: tronco + copa, nunca cone liso
            const trunkM = new THREE.MeshStandardMaterial({ map: detailTexture('#6b4423', '#3f2812', false), roughness: 0.95 });
            const leafM = new THREE.MeshStandardMaterial({ color: o.color || '#16a34a', map: detailTexture('#ffffff', '#14532d', true), roughness: 0.92 });
            add(new THREE.CylinderGeometry(0.09, 0.15, 0.75, 10), 0, -0.28, 0, trunkM);
            add(new THREE.SphereGeometry(0.46, 18, 14), 0, 0.28, 0, leafM);
            add(new THREE.SphereGeometry(0.34, 16, 12), 0.3, 0.08, 0.12, leafM);
            add(new THREE.SphereGeometry(0.32, 16, 12), -0.3, 0.12, -0.1, leafM);
            add(new THREE.SphereGeometry(0.28, 16, 12), 0, 0.58, 0, leafM);
          } else if (/peixe/i.test(o.name) && o.kind === 'capsule') { // v347 peixe: corpo, cauda e olho
            const body = add(new THREE.CapsuleGeometry(0.34, 0.72, 8, 18)); body.rotation.z = Math.PI / 2; body.scale.set(1, 1, 0.55);
            const tail = add(new THREE.ConeGeometry(0.34, 0.55, 4), -0.72, 0, 0); tail.rotation.z = Math.PI / 2; tail.scale.set(1, 1, 0.3);
            add(new THREE.SphereGeometry(0.07, 12, 10), 0.42, 0.12, 0.16, new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
          } else if (/bandeira/i.test(o.name) && o.kind === 'cone') { // v347 bandeira: mastro + pano
            add(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 10), -0.3, 0, 0, new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.5 }));
            add(new THREE.BoxGeometry(0.72, 0.42, 0.05), 0.08, 0.36, 0);
          } else if (/^cone\b/i.test(o.name) && o.kind === 'cone') { // v347 cone de trânsito listrado com base
            add(new THREE.BoxGeometry(0.85, 0.1, 0.85), 0, -0.52, 0, new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.85 }));
            add(new THREE.ConeGeometry(0.42, 1.05, 24), 0, 0.02, 0);
            const band = add(new THREE.CylinderGeometry(0.27, 0.33, 0.2, 24), 0, -0.02, 0, new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 }));
            band.scale.set(1, 1, 1);
          } else if (/junco/i.test(o.name) && o.kind === 'cone') { // v347 juncos: caules finos, não cone liso
            const reedM = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.9 });
            for (const [rx, rz, tilt] of [[-0.16, 0, -0.14], [0, 0.1, 0.05], [0.16, -0.08, 0.16]] as const) {
              const reed = add(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 8), rx, 0, rz, reedM); reed.rotation.z = tilt;
              add(new THREE.CapsuleGeometry(0.06, 0.16, 5, 10), rx - tilt * 0.55, 0.62, rz, new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.9 }));
            }
          } else if (/painel|cartaz/i.test(o.name) && o.kind === 'cube') { // v347 painel com moldura, não bloco liso
            add(new THREE.BoxGeometry(1.02, 1.02, 0.1), 0, 0, -0.04, new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6, metalness: 0.3 }));
            add(new THREE.BoxGeometry(0.88, 0.88, 0.08), 0, 0, 0.03);
          } else if (o.kind === 'ball' || o.kind === 'sphere') add(new THREE.SphereGeometry(0.52, 36, 24));
          else if (o.kind === 'cylinder') add(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 28));
          else if (o.kind === 'cone') add(new THREE.ConeGeometry(0.55, 1.15, 28));
          else if (o.kind === 'torus') add(new THREE.TorusGeometry(0.42, 0.17, 18, 36));
          else if (o.kind === 'capsule') add(new THREE.CapsuleGeometry(0.34, 0.72, 8, 18));
          else if (o.kind === 'plane') add(new THREE.BoxGeometry(1, 0.06, 1));
          else if (o.kind === 'sprite') {
            const url = (o.galleryId ? propsRef.current.imageById.get(o.galleryId) : '') || o.imageUrl || '';
            if (url) {
              const tex = new THREE.TextureLoader().load(url);
              tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
              add(new THREE.PlaneGeometry(1, 1.35), 0, 0, 0,
                new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.8 }));
            } else add(new THREE.CapsuleGeometry(0.34, 0.72, 8, 18));
          } else if (o.kind === 'glb' && o.glb?.positions?.length) {
            // Reserva (modelo antigo sem original): malha leve com cor por face.
            const positions = new Float32Array(o.glb.positions);
            const colors = new Float32Array(positions.length);
            const tmp = new THREE.Color();
            o.glb.indices.forEach((vi, i) => {
              if (i % 3 === 0) tmp.set(o.glb!.faceColors[i / 3] || o.color);
              colors.set([tmp.r, tmp.g, tmp.b], vi * 3);
            });
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            geo.setIndex(o.glb.indices); geo.computeVertexNormals();
            add(geo, 0, 0, 0, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, emissive: new THREE.Color('#1a1a1a'), emissiveIntensity: 0.35 }));
            // v212: malha antiga esparsa (pontinhos verdes) ganha corpo sólido
            // por baixo — o personagem está lá e vê-se, nunca um fantasma.
            if (o.glb.indices.length < 9000) {
              const bodyMat = new THREE.MeshStandardMaterial({ color: o.color || '#10b981', roughness: 0.65 });
              add(new THREE.CapsuleGeometry(0.3, 0.72, 6, 14), 0, -0.08, -0.03, bodyMat);
              add(new THREE.SphereGeometry(0.27, 20, 14), 0, 0.72, 0, new THREE.MeshStandardMaterial({ color: '#e8b58c', roughness: 0.65 }));
            }
          } else add(new THREE.BoxGeometry(0.95, 0.95, 0.95));
          if (o.textureImageUrl && o.kind !== 'sprite' && o.kind !== 'glb') {
            const tex = new THREE.TextureLoader().load(o.textureImageUrl);
            tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(Math.max(1, o.textureScale || 2), Math.max(1, o.textureScale || 2)); tex.anisotropy = 8;
            group.traverse((node: AnyObj) => { if (node.isMesh) { node.material = node.material.clone(); node.material.map = tex; node.material.needsUpdate = true; } });
          }
          return group;
        };
        let syncCacheSig = '';
        const syncObjects = () => {
          const p = liveProject();
          // v356: assinatura estrutural barata (ids/tipo/cor/skin/arma);
          // igual = só posições mudaram, lidas no tick. Sem JSON de
          // 140 objetos com appearance aninhado a cada frame.
          let sig = propsRef.current.weaponId || '';
          for (const o of p.objects) sig += `|${o.id}:${o.kind}:${o.color || ''}:${o.skinId || ''}:${o.accessory || ''}:${o.visible ? 1 : 0}:${o.glb?.sourceKey || o.glb?.sourceUrl || ''}:${o.textureImageUrl || ''}:${o.material || ''}`;
          if (sig === syncCacheSig && entries.size) {
            for (const o of p.objects) { const e = entries.get(o.id); if (e) e.object = o; }
            return;
          }
          syncCacheSig = sig;
          const w = normalizeWorld3D(p.world);
          const bp354 = (p as AnyObj).game?.logic?.blueprint;
          const visible = renderObjectsFor(p.objects.filter((o) => o.visible && !(w.enabled && o.kind === 'plane')), String(bp354?.genre || ''), String(bp354?.sceneKind || '')); // v354 teto de objetos, essenciais ficam
          const key = JSON.stringify(visible.map((o) => [o.id, o.kind, o.color, o.role, o.skinId, o.accessory, o.vehicleKind, o.animalKind, o.appearance, o.role === 'player' ? propsRef.current.weaponId : '', o.glb?.sourceKey, o.glb?.sourceUrl, o.glb?.fileName, o.textureImageUrl, o.galleryId, o.imageUrl, o.opacity, o.roughness, o.metallic, o.material, o.textureScale]));
          if (key === objectsKey) {
            visible.forEach((o) => { const e = entries.get(o.id); if (e) e.object = o; });
            return;
          }
          objectsKey = key;
          const keep = new Set(visible.map((o) => o.id));
          for (const [id, entry] of entries) if (!keep.has(id)) { disposeGroup(entry.group); objectGroup.remove(entry.group); entries.delete(id); }
          for (const o of visible) {
            const signature = JSON.stringify([o.kind, o.color, o.skinId, o.accessory, o.vehicleKind, o.animalKind, o.appearance, o.role === 'player' ? propsRef.current.weaponId : '', o.glb?.sourceKey, o.glb?.sourceUrl, o.glb?.fileName, o.textureImageUrl, o.galleryId, o.imageUrl, o.opacity, o.roughness, o.metallic, o.material, o.textureScale]);
            const existing = entries.get(o.id);
            if (existing && existing.group.userData.signature === signature) { existing.object = o; continue; }
            if (existing) { disposeGroup(existing.group); objectGroup.remove(existing.group); entries.delete(o.id); }
            const group = primitive(o);
            group.userData.signature = signature;
            const entry: Entry = { group, object: o, pivots: group.userData.pivots };
            entries.set(o.id, entry); objectGroup.add(group);
            const glbActors = visible.filter((x) => x.kind === 'glb' && (x.role === 'player' || x.role === 'npc' || x.role === 'enemy'));
            const glbAllowed = new Set([...glbActors].sort((a, b) => (a.role === 'player' ? -1 : b.role === 'player' ? 1 : 0)).slice(0, planFor().maxGlbActors).map((x) => x.id)); // v354 GLB pesado só jogador+poucos
            if (o.kind === 'glb' && (o.glb?.sourceKey || o.glb?.sourceUrl) && glbAllowed.has(o.id)) {
              loadGlb(o).then((gltf) => {
                if (disposed || entries.get(o.id) !== entry) return;
                const model = SkeletonUtils.clone(gltf.scene);
                model.traverse((node: AnyObj) => {
                  if (node.isMesh || node.isSkinnedMesh) {
                    node.castShadow = true; node.receiveShadow = true; node.frustumCulled = false;
                    const mats = Array.isArray(node.material) ? node.material : [node.material];
                    mats.forEach((m: AnyObj) => { if (m) { m.envMapIntensity = 0.85; if (m.map) m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); } });
                  }
                });
                const box = new THREE.Box3().setFromObject(model);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                // v283 escala Knight: bounds guardados errados (0.2 ou 8m)
                // nao deformam atores; jogador/NPC/inimigo = altura humana.
                const actorGlb = o.role === 'player' || o.role === 'npc' || o.role === 'enemy';
                const targetH = actorGlb ? Math.max(1.72, Math.min(1.95, o.glb?.bounds?.[1] || 1.86)) : (o.glb?.bounds?.[1] || 1.9);
                const widthCap = actorGlb ? targetH * 1.75 : 2.9;
                const scale = Math.min(targetH / Math.max(0.001, size.y), widthCap / Math.max(0.001, size.x, size.z));
                const inner = new THREE.Group();
                inner.scale.setScalar(scale);
                inner.position.set(-center.x * scale, -(box.min.y * scale) - targetH / 2, -center.z * scale);
                inner.add(model);
                disposeGroup(entry.group); entry.group.clear(); entry.group.add(inner);
                // v214: ossos por papel + pose de repouso p/ animação procedural
                entry.bones = {}; entry.rest = new Map();
                model.traverse((node: AnyObj) => {
                  if (node.isBone || /bone/i.test(node.type || '')) {
                    const role = boneRole(node.name || '');
                    if (role && !entry.bones![role]) { entry.bones![role] = node; entry.rest!.set(node, node.quaternion.clone()); }
                  }
                });
                if (gltf.animations?.length) {
                  entry.mixer = new THREE.AnimationMixer(model); entry.group.userData.clips = gltf.animations;
                  const clip = clipFor(gltf.animations, o.animation);
                  entry.clipName = clip?.name;
                  if (clip) { entry.action = entry.mixer.clipAction(clip); entry.action.play(); }
                }
              }).catch(() => { /* fica a malha de reserva, sem fingir HD */ });
            }
          }
        };

        let lastSize = '';
        const resize = () => {
          const rect = canvas.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const prof = qualityProfile(propsRef.current.quality);
          const dpr = Math.min(prof.dpr, planFor().dpr) * tierPlan(fluidity.tier).dprScale; // v354 orçamento + v356 nível adaptativo
          const sizeKey = `${Math.round(rect.width)}x${Math.round(rect.height)}@${dpr}`;
          if (sizeKey === lastSize) return;
          lastSize = sizeKey;
          renderer.setPixelRatio(Math.min(dpr, window.devicePixelRatio || 1));
          renderer.setSize(rect.width, rect.height, false);
          cam.aspect = rect.width / rect.height; cam.updateProjectionMatrix();
        };
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        ro?.observe(canvas); resize();
        const clock = new THREE.Clock();
        let lastStats = '';
        // v356 fluidez: nível adaptativo + temporários reutilizados
        // (sem alocar Quaternion/Euler/Vector3/obstáculos por frame).
        let fluidity = initialFluidity(); let frameNo = 0; let lastTier = 0;
        const tmpQuat = new THREE.Quaternion(); const tmpEuler = new THREE.Euler();
        let obstaclesCache: AnyObj[] = []; let obstaclesAt = 0; let obstaclesKey = '';
        const tick = () => {
          if (disposed) return;
          raf = requestAnimationFrame(tick);
          const p = liveProject(); const fr = propsRef.current.frameRef?.current ?? propsRef.current.frame; const c = propsRef.current.cameraRef?.current || propsRef.current.camera; const { quality: q, focusId: fid } = propsRef.current; const w = normalizeWorld3D(p.world);
          buildWorld(); syncObjects(); // v356 resize só por ResizeObserver/nível, sem layout por frame
          const rawDt = clock.getDelta();
          const dt = frameDelta(rawDt); // v356 delta real, sem câmara lenta
          frameNo += 1;
          fluidity = stepFluidity(fluidity, rawDt * 1000);
          if (fluidity.tier !== lastTier) { lastTier = fluidity.tier; lastSize = ''; resize(); }
          const tier = tierPlan(fluidity.tier);
          const t = clock.elapsedTime;
          if (water && fxDue(frameNo, tier.waterStride)) { // v222 ondas; v356 stride adaptativo
            water.material.map.offset.set(t * 0.012, t * 0.007);
            water.position.y = waterY(w);
            const wp = water.geometry.attributes.position;
            for (let i = 0; i < wp.count; i++) {
              const vx = wp.getX(i), vz = wp.getZ(i);
              let y = waveHeightAt(vx + worldGroup.position.x, vz + worldGroup.position.z, t);
              for (const r of ripples) y += rippleHeightAt(r, vx, vz - worldGroup.position.z, t);
              wp.setY(i, y);
            }
            wp.needsUpdate = true;
            if (fxDue(frameNo, tier.waterNormalsStride)) water.geometry.computeVertexNormals(); // v356 normais não são por frame
            const foam = water.userData.foam; if (foam) { foam.material.map.offset.set(-t * 0.02, t * 0.011); foam.position.y = water.position.y + 0.06; }
            for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].born > 1.7) ripples.splice(i, 1);
          }
          // v222 salpicos (partículas com gravidade); v356 stride adaptativo
          if (fxDue(frameNo, tier.fxStride)) for (let i = 0; i < splashN; i++) {
            if (splashLife[i] <= 0) { splashPos[i * 3 + 1] = -50; continue; }
            splashLife[i] -= dt; splashVel[i * 3 + 1] -= 9.8 * dt;
            splashPos[i * 3] += splashVel[i * 3] * dt; splashPos[i * 3 + 1] += splashVel[i * 3 + 1] * dt; splashPos[i * 3 + 2] += splashVel[i * 3 + 2] * dt;
          }
          splashGeo.attributes.position.needsUpdate = true;
          // v222 vulcão: lava pulsa, luz tremeluz, fogo/brasas sobem
          if (volcanoFx) {
            volcanoFx.lavaMat.emissiveIntensity = 2.2 + Math.sin(t * 3.1) * 0.55 + Math.sin(t * 7.7) * 0.25;
            volcanoFx.lavaLight.intensity = 55 + Math.sin(t * 5.3) * 14 + Math.sin(t * 11.7) * 8;
            const { spot, craterY, firePos, fireSeed, fireN } = volcanoFx;
            for (let i = 0; i < fireN; i++) {
              const life = (t * (0.22 + fireSeed[i * 2] * 0.3) + fireSeed[i * 2 + 1]) % 1;
              const ang = fireSeed[i * 2] * Math.PI * 2 + t * 0.7;
              const rad = (0.25 + life * 1.5) * (0.4 + fireSeed[i * 2 + 1]);
              firePos.set([spot.x + Math.cos(ang) * rad, craterY + life * 6.5, spot.z + Math.sin(ang) * rad], i * 3);
            }
            volcanoFx.fire.geometry.attributes.position.needsUpdate = true;
          }
          // v222 poeiras: calor sobe/deriva, neve cai, brasas sobem, pólen flutua
          if (ambientFxSys && fxDue(frameNo, tier.fxStride)) {
            const { kind, pos, seedArr, n, view } = ambientFxSys;
            for (let i = 0; i < n; i++) {
              const sd = seedArr[i * 3];
              if (kind === 'cold') { pos[i * 3 + 1] -= dt * (0.7 + sd); pos[i * 3] += Math.sin(t * 1.3 + sd * 9) * dt * 0.5; if (pos[i * 3 + 1] < -0.8) pos[i * 3 + 1] = 7; }
              else if (kind === 'heat') { pos[i * 3] += dt * (0.8 + sd * 1.4); pos[i * 3 + 1] += Math.sin(t * 2 + sd * 12) * dt * 0.35; if (pos[i * 3] > view / 2) pos[i * 3] = -view / 2; }
              else if (kind === 'embers') { pos[i * 3 + 1] += dt * (0.5 + sd); pos[i * 3] += Math.sin(t * 2.4 + sd * 14) * dt * 0.7; if (pos[i * 3 + 1] > 8) pos[i * 3 + 1] = -0.4; }
              else { pos[i * 3] += Math.sin(t * 0.8 + sd * 10) * dt * 0.45; pos[i * 3 + 1] += Math.cos(t * 1.1 + sd * 8) * dt * 0.25; }
            }
            ambientFxSys.points.geometry.attributes.position.needsUpdate = true;
          }
          { // v223 chuva a cair, impactos e ripples na água
            const raining = w.enabled && rainEnabledFor(w.weather, w.environment) && fxDue(frameNo, tier.fxStride); // v356
            rainLines.visible = raining;
            if (raining) {
              const cx = cam.position.x, cz = cam.position.z;
              for (let i = 0; i < rainN; i++) {
                let d = rainDrops[i];
                if (Math.abs(d.x - cx) > 20) d.x = cx + (Math.random() - 0.5) * 38;
                if (Math.abs(d.z - cz) > 20) d.z = cz + (Math.random() - 0.5) * 38;
                const gy = terrainHeightAt(w, d.x, d.z); const wy = water?.visible ? waterY(w) : -99;
                const stepped = stepRainDrop(d, dt, gy, wy);
                if (stepped.impact) {
                  if (Math.random() < 0.5) spawnImpact(d.x, stepped.drop.y, d.z, stepped.impact === 'water');
                  if (stepped.impact === 'water' && Math.random() < 0.06 && ripples.length < 14)
                    ripples.push({ x: d.x, z: d.z - worldGroup.position.z, born: t, power: 0.55 });
                  /* v299 chuva pedida sem salpicos extra */
                  d = { x: cx + (Math.random() - 0.5) * 38, y: 13 + Math.random() * 6, z: cz + (Math.random() - 0.5) * 38, speed: 13 + Math.random() * 9 };
                } else d = stepped.drop;
                rainDrops[i] = d;
                rainPos.set([d.x, d.y, d.z, d.x - 0.07, d.y + 0.55, d.z], i * 6);
              }
              rainGeo.attributes.position.needsUpdate = true;
            }
            for (const m of impacts) {
              if (m.userData.life > 0) { m.userData.life -= dt * 2.4; const k = 1 - Math.max(0, m.userData.life);
                m.scale.setScalar((1 + k * 3.2)); m.material.opacity = Math.max(0, m.userData.life) * 0.75;
                if (m.userData.life <= 0) m.visible = false; }
            }
          }
          clouds.forEach((cloud, i) => { cloud.position.x += dt * (0.22 + i * 0.012); if (cloud.position.x > 52) cloud.position.x = -52; });
          birds.forEach((bird, i) => {
            const u = bird.userData;
            bird.position.set(((u.off + t * u.sp * 2.2) % 96) - 48, u.y + Math.sin(t * 1.7 + i) * 0.35, u.z);
            bird.scale.y = 0.55 + Math.abs(Math.sin(t * 7 + i * 1.3)) * 0.9;
            bird.rotation.y = Math.PI / 2;
          });
          for (const entry of entries.values()) {
            const o = entry.object;
            const tr = transformAtFrame(o, fr, p.fps);
            // v211: jogador/GLB nunca enterrado debaixo do terreno/água.
            const groundY = w.enabled ? terrainHeightAt(w, tr.x, tr.z) : -1.05;
            const app = o.kind === 'character' ? sanitizeAppearance(o.appearance, o.id) : null;
            const halfH = o.kind === 'character' ? -CHARACTER_SOLE_Y * Math.abs(tr.sy || 1) : ((o.glb?.bounds?.[1] || 1.9) / 2) * Math.abs(tr.sy || 1);
            const nominalY = o.kind === 'character' || o.role === 'player' || o.kind === 'glb' ? Math.max(tr.y, groundY + halfH) : tr.y; // v234 pes nunca abaixo do terreno
            const safeY = app ? nominalY - halfH * (1 - app.heightScale) : nominalY;
            entry.group.position.set(tr.x, safeY, tr.z);
            entry.group.rotation.set(tr.rx * Math.PI / 180, tr.ry * Math.PI / 180, fishRenderRz(o, tr.rz) * Math.PI / 180); // v355 peixe horizontal mesmo em projeto antigo
            const structKind = o.kind === 'house' || o.kind === 'stairs' || o.kind === 'hole'; // v237 tamanho ja na geometria
            const cap355 = cappedRenderScale(o, tr.sx * (app?.bodyScale || 1), tr.sy * (app?.heightScale || 1), tr.sz * (app?.bodyScale || 1)); entry.group.scale.set(structKind ? 1 : cap355.sx, structKind ? 1 : cap355.sy, structKind ? 1 : cap355.sz); // v355 nada gigante a tapar a vista
            if (entry.mixer && entry.group.userData.clips?.length) {
              const want = clipFor(entry.group.userData.clips, o.animation);
              if (want && want.name !== entry.clipName) { const next = entry.mixer.clipAction(want); next.reset().fadeIn(0.18).play(); entry.action?.fadeOut(0.18); entry.action = next; entry.clipName = want.name; }
            }
            if (entry.mixer) {
              entry.mixer.timeScale = Math.max(0.1, o.animSpeed || 1) * (o.animation === 'walkback' ? -0.82 : o.animation === 'run' ? 1.35 : 1); // v213 clip real ao contrário p/ trás
              entry.mixer.update(dt);
            }
            // v214 vida por género: clip real manda; sem clip do género,
            // ossos posados por código; sem ossos, corpo inteiro respira/mexe.
            {
              const animT = t * Math.max(0.1, o.animSpeed || 1);
              const clips: AnyObj[] = entry.group.userData.clips || [];
              const hasClip = !!exactClipFor(clips, o.animation); // v226 exato
              const gaitPhase=(o as AnyObj).animPhase as number|undefined; const pose = poseAngles(o.animation, animT, gaitPhase);
              if (entry.bones && Object.keys(entry.bones).length >= 4 && !hasClip) {
                for (const [role, bone] of Object.entries(entry.bones)) {
                  const rest = entry.rest?.get(bone); if (!rest) continue;
                  const a = pose[role as BoneRole];
                  if (a) { const [x, y, z] = poseRad(a); tmpEuler.set(x, y, z); bone.quaternion.copy(rest).multiply(tmpQuat.setFromEuler(tmpEuler)); } // v356 sem alocar por osso/frame
                  else bone.quaternion.copy(rest);
                }
              } else if (entry.pivots) {
                for (const role of ['armL','armR','foreL','foreR','legL','legR','shinL','shinR','footL','footR'] as BoneRole[]) {
                  const g = entry.pivots[role]; const a = pose[role]; if (!g) continue;
                  if (a) { const [x, y, z] = poseRad(a); g.rotation.set(x, y, z + heroArmOutwardZ(role)); } // v228 braco para FORA
                }
              } else if ((o.kind === 'glb' || o.kind === 'character' || o.kind === 'sprite') && o.animation !== 'none' && !hasClip) {
                const life = bodyLife(o.animation, gaitPhase!==undefined&&(o.animation==='walk'||o.animation==='walkback'||o.animation==='run')?gaitPhase/(o.animation==='run'?9.5:5.6):animT);
                entry.group.rotation.x += life.rx * Math.PI / 180;
                entry.group.rotation.y += life.ry * Math.PI / 180;
                entry.group.rotation.z += life.rz * Math.PI / 180;
                entry.group.position.y += life.bob;
              }
            }
          }
          for (const entry of entries.values()) { const spin: AnyObj[] = entry.group.userData.spin || []; const moving = Math.abs((entry.object as AnyObj).animPhase || 0) > 0 || entry.object.animation === 'run'; for (const part of spin) { if (entry.group.userData.vehicleKind === 'helicopter') part.rotation.y += dt * 22; else part.rotation.x += dt * (moving ? 9 : 1.2); } } // v229 rodas/rotor
          for (const entry of entries.values()) { // v236 animais vivos + luzes do semaforo
            const parts = entry.group.userData.animalParts;
            if (parts) {
              const phase = (entry.object as AnyObj).animPhase as number | undefined;
              const moving = entry.object.animation === 'walk' || entry.object.animation === 'run';
              const g = phase !== undefined ? phase : t * 5.2;
              const amp = moving ? 0.62 : 0.06;
              if (parts.legFL) parts.legFL.rotation.x = Math.sin(g) * amp;
              if (parts.legBR) parts.legBR.rotation.x = Math.sin(g) * amp;
              if (parts.legFR) parts.legFR.rotation.x = Math.sin(g + Math.PI) * amp;
              if (parts.legBL) parts.legBL.rotation.x = Math.sin(g + Math.PI) * amp;
              if (parts.tail) parts.tail.rotation.y = Math.sin(t * (moving ? 7 : 3.2)) * 0.55;
              if (parts.head) { parts.head.rotation.y = Math.sin(t * 0.9 + entry.object.x) * (moving ? 0.12 : 0.38); parts.head.rotation.x = Math.sin(t * 1.7) * 0.07 + (moving ? Math.abs(Math.sin(g)) * 0.08 : 0); }
              if (parts.wingL) parts.wingL.rotation.z = 0.25 + Math.sin(t * 11) * 0.75;
              if (parts.wingR) parts.wingR.rotation.z = -0.25 - Math.sin(t * 11) * 0.75;
              entry.group.position.y += moving ? Math.abs(Math.cos(g)) * 0.045 : Math.sin(t * 2.1) * 0.012;
            }
            const doorPivot = entry.group.userData.doorPivot; // v237 porta abre/fecha suave
            if (doorPivot) { const target = entry.object.doorOpen ? -1.95 : 0; doorPivot.rotation.y += (target - doorPivot.rotation.y) * Math.min(1, dt * 7); }
            const lamps = entry.group.userData.trafficLamps;
            if (lamps) {
              const state = trafficLightState(t, trafficAxisForRy(entry.object.ry || 0));
              for (const [name, lampMat] of Object.entries(lamps)) (lampMat as AnyObj).emissiveIntensity = name === state ? 2.6 : 0.07;
            }
          }
          const player = p.objects.find((o) => o.id === fid) || p.objects.find((o) => o.role === 'player');
          const target = { x: player?.x || 0, y: (player?.y || 0) + 0.25, z: player?.z || 0 }; // v356 sem Vector3 por frame
          // v222 jogador na água: ripple + salpico ao mexer/entrar
          if (player && w.enabled && water?.visible) {
            const gy = terrainHeightAt(w, player.x, player.z || 0); const wy = waterY(w);
            const feet = (player.y || 0) - 0.95;
            const moved = lastPlayerPos ? Math.hypot(player.x - lastPlayerPos.x, (player.z || 0) - lastPlayerPos.z) : 0;
            if (gy < wy - 0.14 && feet < wy - 0.05 && (moved > 0.012 || t - lastRippleAt > 0.9)) { // v226 margem seca sem ripple
              if (t - lastRippleAt > 0.26) { lastRippleAt = t; ripples.push({ x: player.x, z: (player.z || 0) - worldGroup.position.z, born: t, power: Math.min(2, 0.7 + moved * 22) }); if (ripples.length > 14) ripples.shift(); }
              /* v299 mover na agua sem salpicos constantes; ripple discreto fica */
            }
            lastPlayerPos = { x: player.x, z: player.z || 0 };
          }
          const aspect = cam.aspect || 1;
          const { vfov, dist } = realisticCameraFraming(aspect, c.zoom, Math.max(1.72, Math.min(1.95, player?.glb?.bounds?.[1] || 1.86)), Math.max(0.7, Math.min(1.6, player?.glb?.bounds?.[0] || 0.9)));
          cam.fov = vfov * 180 / Math.PI; cam.updateProjectionMatrix();
          // v256: colisão da câmara — pára antes de parede/túnel/comboio/
          // cobertura (nunca dentro da geometria), roll 0, 1ª pessoa nos olhos.
          // v356 obstáculos da câmara em cache 250ms (filter+map+spread
          // de 140 objetos por frame era lixo); estruturas não fogem.
          const obKey = `${p.objects.length}|${player?.id || ''}`;
          if (obKey !== obstaclesKey || t * 1000 - obstaclesAt > 250) {
            obstaclesKey = obKey; obstaclesAt = t * 1000;
            obstaclesCache = p.objects.filter((o) => o.visible && o.id !== player?.id && o.role !== 'item' && o.role !== 'npc' && o.role !== 'enemy'
              && !['plane','sphere','ball','sprite','animal'].includes(o.kind) && (o.opacity ?? 1) > 0.5)
              .map((o) => obstacleFromObject(o));
          }
          const obstacles = obstaclesCache;
          const pose = resolveCameraPose({ target: { x: target.x, y: target.y, z: target.z }, yawDeg: c.yaw, pitchDeg: c.pitch,
            distance: dist, obstacles, firstPerson: !!(c as AnyObj).firstPerson,
            groundYAt: w.enabled ? (x, z) => terrainHeightAt(w, x, z) : undefined });
          cam.up.set(0, 1, 0);
          const smoothPos = smoothVec((cam as AnyObj).__smPos || null, pose.position, dt, pose.firstPerson ? 22 : 9); // v259 sem saltos por FPS
          const smoothLook = smoothVec((cam as AnyObj).__smLook || null, pose.lookAt, dt, pose.firstPerson ? 24 : 11);
          (cam as AnyObj).__smPos = smoothPos; (cam as AnyObj).__smLook = smoothLook;
          cam.position.set(smoothPos.x, smoothPos.y, smoothPos.z);
          cam.lookAt(smoothLook.x, smoothLook.y, smoothLook.z); // v276 up=(0,1,0)+lookAt = roll 0; mexer rotation.z depois inclinava
          // v212: mundo acompanha o jogador no endless (por múltiplos do
          // loop, altura idêntica) e anel luminoso marca o personagem.
          worldGroup.position.z = w.mode === 'endless' ? Math.round(target.z / Math.max(1, w.loopLength)) * w.loopLength : 0;
          sun.position.set(target.x - 14, 22, target.z + 9); sun.target.position.set(target.x, target.y, target.z); sun.target.updateMatrixWorld();
          if (!playerRing.parent) scene.add(playerRing);
          playerRing.position.set(target.x, (w.enabled ? terrainHeightAt(w, target.x, target.z) : -1.05) + 0.07, target.z);
          const pulse = 1 + Math.sin(t * 4) * 0.08; playerRing.scale.set(pulse, pulse, 1);
          playerRing.visible = !!player;
          if(!contactShadow.parent)scene.add(contactShadow);
          const airH=Math.max(0,(player?.y||0)-((w.enabled?terrainHeightAt(w,target.x,target.z):-1.05)+0.95));
          contactShadow.position.set(target.x,(w.enabled?terrainHeightAt(w,target.x,target.z):-1.05)+0.045,target.z);
          const shScale=Math.max(0.55,1.15-airH*0.16); contactShadow.scale.set(shScale,shScale*0.72,1);
          contactShadow.material.opacity=Math.max(0.10,0.36-airH*0.07); contactShadow.visible=!!player;
          scene.fog.near = qualityProfile(q).fog * 0.55;
          scene.fog.far = qualityProfile(q).fog * 1.75;
          // v251 noite/pôr do sol pedidos no prompt: céu e luz mudam mesmo.
          const tod = w.timeOfDay;
          scene.background.set(tod === 'night' ? '#0b1026' : tod === 'sunset' ? '#f2a65a' : '#79b8ec');
          scene.fog.color.set(tod === 'night' ? '#0d1329' : tod === 'sunset' ? '#f6c177' : '#a9cdf2');
          // v311 noite escurece de verdade (paredes/chão claros demais no
          // teste): luz ambiente/sol baixos + exposição menor, sem preto total.
          hemi.intensity = tod === 'night' ? 0.32 : tod === 'sunset' ? 0.8 : 1.15;
          sun.intensity = tod === 'night' ? 0.38 : tod === 'sunset' ? 1.7 : 2.6;
          renderer.toneMappingExposure = tod === 'night' ? 0.62 : tod === 'sunset' ? 0.95 : 1.08;
          sun.color.set(tod === 'night' ? '#bcd3ff' : '#fff1cf');
          sunSprite.visible = tod !== 'night';
          const shadowSize = Math.min(planFor().shadowMap, tier.shadowMapCap); // v354 orçamento + v356 nível adaptativo
          if (sun.shadow.mapSize.x !== shadowSize) { sun.shadow.mapSize.set(shadowSize, shadowSize); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
          renderer.render(scene, cam);
          const tris = renderer.info.render.triangles;
          const key = `${tris}-${treeCount}-${q}`;
          if (key !== lastStats) { lastStats = key; statsRef.current?.({ triangles: tris, vertices: 0, trees: treeCount }); }
        };
        tick();
        cleanup = () => {
          ro?.disconnect();
          disposeGroup(worldGroup); disposeGroup(objectGroup);
          draco.dispose(); ktx2.dispose(); pmrem.dispose();
          scene.environment?.dispose?.();
          renderer.dispose();
        };
      } catch {
        if (!disposed) errorRef.current?.();
      }
    })();
    return () => { disposed = true; cancelAnimationFrame(raf); cleanup?.(); };
  }, []);

  return <canvas ref={ref} data-scene-canvas="1" aria-label="Viewport Three.js HD: GLB com texturas e animação por ossos, arrasta para orbitar, pinça para zoom"
    className={className || "block w-full h-[min(62dvh,128vw)] lg:h-[78dvh] rounded-xl touch-none cursor-grab active:cursor-grabbing"} />;
}
