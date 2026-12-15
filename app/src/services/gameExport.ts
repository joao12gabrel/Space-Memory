// pes-chao-personagens-variados-export-pwa-apk-v234: exportar o jogo
// criado no Estudio para jogar offline: HTML unico, ZIP PWA instalavel e
// ZIP de projeto Capacitor (compilar APK no Android Studio/CI).
import type { Studio3DProject } from './studio3d';
import { normalizeWorld3D } from './terrain3d';

export const gameExportVersion = 'pes-chao-personagens-variados-export-pwa-apk-v234';
const esc = (s: string) => String(s || 'O meu jogo').replace(/[<>&"]/g, '').slice(0, 80);
export const exportSlug = (name: string) => (name || 'o-meu-jogo').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'o-meu-jogo';

export function buildPlayableGameHtml(p: Studio3DProject, imageById: Map<string, string> = new Map(), opts: { pwa?: boolean } = {}): string {
  const logic: any = (p.game as any)?.logic || {};
  const data = JSON.stringify({
    name: p.name, world: normalizeWorld3D(p.world), game: p.game,
    hud: logic.hud || {}, menuTitle: logic.menuTitle || p.name,
    objects: p.objects.filter((o) => o.visible).slice(0, 120).map((o) => ({
      name: o.name, kind: o.kind, role: o.role, color: o.color, x: o.x, y: o.y, z: o.z,
      sx: o.sx, sy: o.sy, sz: o.sz, appearance: o.appearance, skinId: o.skinId,
      img: (o.galleryId ? imageById.get(o.galleryId) || '' : '') || o.imageUrl || '',
    })),
  }).replace(/</g, '\\u003c');
  const pwaHead = opts.pwa ? '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#064e3b">' : '';
  const pwaScript = opts.pwa ? "if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});" : '';
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">${pwaHead}
<title>${esc(p.name)}</title><style>
html,body{margin:0;height:100%;background:#050706;color:#fff;font-family:system-ui;overflow:hidden}
canvas{position:fixed;inset:0;width:100%;height:100%;touch-action:none}
#hud{position:fixed;top:0;left:0;right:0;padding:12px;text-align:center;font-weight:900;text-shadow:0 2px 8px #000;z-index:3}
#menu{position:fixed;inset:0;z-index:5;display:grid;place-items:center;background:rgba(2,20,14,.72);text-align:center;padding:20px}
#menu button,#fs{padding:14px 26px;border:0;border-radius:16px;background:#34d399;color:#052e22;font-size:20px;font-weight:1000}
.pad{position:fixed;left:14px;bottom:18px;z-index:4;display:grid;grid-template-columns:repeat(3,min(14vw,58px));grid-template-rows:repeat(3,min(14vw,58px));gap:4px}
.acts{position:fixed;right:12px;bottom:18px;z-index:4;display:grid;grid-template-columns:repeat(2,min(16vw,64px));gap:8px}
.pad button,.acts button{border-radius:999px;border:1px solid #ffffff66;background:#ffffff26;color:#fff;font-size:22px;font-weight:1000;touch-action:none;min-height:52px}
#fs{position:fixed;top:52px;right:12px;z-index:4;padding:10px 14px;font-size:15px}
</style></head><body><canvas id="c"></canvas><div id="hud"></div><button id="fs">⛶ Tela cheia</button>
<div id="menu"><div><h1 id="title"></h1><p>Controlos: D-pad / WASD / setas · A salta · X ataca · gamepad</p><button id="start">▶ Jogar</button></div></div>
<div class="pad"><span></span><button data-a="up">▲</button><span></span><button data-a="left">◀</button><button data-a="down">▼</button><button data-a="right">▶</button></div>
<div class="acts"><button data-a="attack">X</button><button data-a="interact">Y</button><button data-a="run">LT</button><button data-a="jump">A</button></div>
<script>${pwaScript}
const D=${data},cv=document.getElementById('c'),x=cv.getContext('2d'),keys=new Set();
document.getElementById('title').textContent=D.menuTitle||D.name;
let started=false,px=0,pz=0,py=0,vy=0,score=0,coins=0,lives=(D.game&&D.game.lives)||3,got=new Set(),hurtAt=0,last=performance.now(),msg='';
const P=D.objects.find(o=>o.role==='player')||D.objects[0]; if(P){px=P.x;pz=P.z||0}
const imgs={};D.objects.forEach((o,i)=>{if(o.img){const im=new Image();im.src=o.img;imgs[i]=im}});
const enemies=D.objects.map((o,i)=>({o,i,x:o.x,z:o.z||0,dir:1,dead:false})).filter(e=>e.o.role==='enemy');
document.getElementById('start').onclick=()=>{started=true;document.getElementById('menu').style.display='none'};
document.getElementById('fs').onclick=async()=>{await document.documentElement.requestFullscreen().catch(()=>{});if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})};
function resize(){cv.width=innerWidth*Math.min(2,devicePixelRatio||1);cv.height=innerHeight*Math.min(2,devicePixelRatio||1)}addEventListener('resize',resize);resize();
const KM={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',' ':'jump',Shift:'run',j:'attack',f:'attack',e:'interact'};
addEventListener('keydown',e=>{const a=KM[e.key]||KM[String(e.key).toLowerCase()];if(a){e.preventDefault();keys.add(a)}});
addEventListener('keyup',e=>keys.delete(KM[e.key]||KM[String(e.key).toLowerCase()]));
document.querySelectorAll('[data-a]').forEach(b=>{const a=b.dataset.a,ptrs=new Set();b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}ptrs.add(e.pointerId);keys.add(a)};const up=e=>{ptrs.delete(e.pointerId);if(!ptrs.size)keys.delete(a)};b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up});
function padKeys(){const g=[...(navigator.getGamepads?navigator.getGamepads():[])].find(Boolean),s=new Set();if(!g)return s;const ax=g.axes[0]||0,ay=g.axes[1]||0,b=i=>g.buttons[i]&&g.buttons[i].pressed;
if(ax<-.28||b(14))s.add('left');if(ax>.28||b(15))s.add('right');if(ay<-.28||b(12))s.add('up');if(ay>.28||b(13))s.add('down');
if(b(0))s.add('jump');if(b(2)||b(7))s.add('attack');if(b(3))s.add('interact');if(b(6)||b(4))s.add('run');return s}
const FORM_ICON={man:'👨',woman:'👩',child:'🧒',elder:'🧓',alien:'👽',fish:'🐠',anime:'🌸',robot:'🤖',cat:'🐱'};
function drawPerson(cx,groundY,s,o,phase){
  const a=o.appearance||{},shirt=a.shirt||o.color||'#10b981',pants=a.pants||'#1e3a5f',skin=a.skinTone||'#e8b58c',hair=a.hairColor||'#3b2a20';
  const h=s*(a.heightScale||1),swing=Math.sin(phase)*s*.12;
  x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.ellipse(cx,groundY+4,s*.36,s*.07,0,0,7);x.fill(); // sombra nos pes
  x.strokeStyle=pants;x.lineWidth=Math.max(5,s*.13);x.lineCap='round';
  x.beginPath();x.moveTo(cx-s*.1,groundY-h*.42);x.lineTo(cx-s*.13+swing,groundY);x.moveTo(cx+s*.1,groundY-h*.42);x.lineTo(cx+s*.13-swing,groundY);x.stroke(); // pes no chao
  x.fillStyle=a.shoes||'#fff';x.fillRect(cx-s*.2+swing,groundY-4,s*.18,5);x.fillRect(cx+s*.03-swing,groundY-4,s*.18,5);
  x.fillStyle=shirt;x.beginPath();x.roundRect(cx-s*.24,groundY-h*.78,s*.48,h*.4,s*.12);x.fill();
  x.strokeStyle=shirt;x.lineWidth=Math.max(5,s*.11);
  x.beginPath();x.moveTo(cx-s*.24,groundY-h*.72);x.lineTo(cx-s*.38-swing,groundY-h*.42);x.moveTo(cx+s*.24,groundY-h*.72);x.lineTo(cx+s*.38+swing,groundY-h*.42);x.stroke();
  x.fillStyle=skin;x.beginPath();x.arc(cx,groundY-h*.9,s*.19,0,7);x.fill();
  if(a.hairStyle!=='bald'){x.fillStyle=hair;x.beginPath();x.arc(cx,groundY-h*.96,s*.2,Math.PI,0);x.fill();
    if(a.hairStyle==='long')x.fillRect(cx-s*.2,groundY-h*.96,s*.4,h*.34);
    if(a.hairStyle==='spiky')for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(cx+i*s*.08,groundY-h*1.02);x.lineTo(cx+i*s*.1,groundY-h*1.22);x.lineTo(cx+i*s*.08+s*.07,groundY-h*1.02);x.fill()}}
  x.fillStyle=a.eyeColor||'#111';x.beginPath();x.arc(cx-s*.07,groundY-h*.9,Math.max(2,s*.025),0,7);x.arc(cx+s*.07,groundY-h*.9,Math.max(2,s*.025),0,7);x.fill();
  if(a.form&&a.form!=='man'&&a.form!=='woman'){x.font=Math.round(s*.28)+'px serif';x.textAlign='center';x.fillText(FORM_ICON[a.form]||'',cx+s*.3,groundY-h*1.02)}
}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;const A=new Set([...keys,...padKeys()]);
if(started&&lives>0){const sp=((D.game&&D.game.moveSpeed)||3.2)*(A.has('run')?1.65:1);
let dx=((A.has('right')?sp:0)-(A.has('left')?sp:0))*dt,dz=((A.has('down')?sp*.82:0)-(A.has('up')?sp*.82:0))*dt;
const solids=D.objects.filter(o=>o.role!=='player'&&o.role!=='item'&&o.role!=='enemy'&&o.role!=='npc'&&o.kind!=='plane');
const hit=(nx,nz)=>solids.some(o=>Math.abs(nx-o.x)<.34+Math.max(.22,Math.abs(o.sx||1)*.46)&&Math.abs(nz-(o.z||0))<.34+Math.max(.22,Math.abs(o.sz||1)*.46));
if(!hit(px+dx,pz))px+=dx;if(!hit(px,pz+dz))pz+=dz;
if(A.has('jump')&&py<=.01)vy=(D.game&&D.game.jumpPower)||6.2;vy=Math.max(-22,vy-((D.game&&D.game.gravity)||14)*dt);py+=vy*dt;if(py<0){py=0;vy=0}
const halfW=Math.max(4,((D.world&&D.world.size)||48)/2-.6);px=Math.max(-halfW,Math.min(halfW,px));pz=Math.max(-halfW,Math.min(halfW,pz));
D.objects.forEach((o,i)=>{if(o.role==='item'&&!got.has(i)&&Math.abs(px-o.x)<.6&&Math.abs(pz-(o.z||0))<.85){got.add(i);score+=10;coins++;msg='⭐ +10'}});
enemies.forEach(e=>{if(e.dead)return;const d=Math.hypot(px-e.x,pz-e.z);if(d<7){e.x+=(px-e.x)/Math.max(.1,d)*dt*1.15;e.z+=(pz-e.z)/Math.max(.1,d)*dt*1.15}else{e.x+=e.dir*dt*.7;if(Math.abs(e.x-e.o.x)>3)e.dir*=-1}
if(A.has('attack')&&d<1.35){e.dead=true;score+=25;msg='🥊 Inimigo derrotado +25'}
else if(d<.62&&now-hurtAt>1100){hurtAt=now;lives--;msg='💥 -1 vida';px+=(px-e.x)*1.4;pz+=(pz-e.z)*1.4}});
}
const hud=D.hud||{};let hudText='▶ '+D.name;
if(hud.scoreEnabled!==false)hudText+=' · 🏆 '+score+'/'+((D.game&&D.game.scoreTarget)||30);
if(hud.coinsEnabled)hudText+=' · 🪙 '+coins;
if(hud.healthEnabled!==false)hudText+=' · ❤️ '+Math.max(0,lives);
document.getElementById('hud').textContent=hudText+(msg?' · '+msg:'');
const W=cv.width,H=cv.height,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1d6fd1');g.addColorStop(.55,'#9fd3f2');g.addColorStop(.78,'#b7e4c7');g.addColorStop(1,'#40916c');x.fillStyle=g;x.fillRect(0,0,W,H);
x.beginPath();x.arc(W*.84,H*.13,Math.min(W,H)*.045,0,7);x.fillStyle='#fff3c4';x.fill();
const sx=v=>W/2+(v-px)*W*.085,sy=(z,up)=>H*.74+(z-pz)*H*.052-(up||0)*H*.15;
const phase=now/180;
D.objects.map((o,i)=>({o,i})).sort((a,b)=>(a.o.z||0)-(b.o.z||0)).forEach(({o,i})=>{
if(o.kind==='plane'||(o.role==='item'&&got.has(i)))return;
const enemy=enemies.find(e=>e.i===i);if(enemy&&enemy.dead)return;
const isP=o===P,ox=isP?px:enemy?enemy.x:o.x,oz=isP?pz:enemy?enemy.z:o.z||0;
const cx=sx(ox),groundY=sy(oz,isP?py:0),s=H*.19*(1+(oz-pz)*.035),img=imgs[i];
if(o.kind==='character'){drawPerson(cx,groundY,s,o,(isP&&(A.has('left')||A.has('right')||A.has('up')||A.has('down'))||enemy)?phase+i:0)}
else if(img&&img.complete&&img.naturalWidth){const ratio=img.naturalWidth/img.naturalHeight;let h=s,w=s*.75;if(w/h>ratio)w=h*ratio;else h=w/ratio;x.drawImage(img,cx-w/2,groundY-h,w,h)}
else{x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(cx,groundY+4,s*.34,s*.07,0,0,7);x.fill();x.fillStyle=o.color||'#10b981';
if(o.kind==='sphere'||o.kind==='ball'||o.role==='item'){x.beginPath();x.arc(cx,groundY-s*.32,s*.3,0,7);x.fill()}else x.fillRect(cx-s*.32,groundY-s*.72,s*.64,s*.72)}
x.fillStyle='#fff';x.font='bold 13px system-ui';x.textAlign='center';x.fillText(o.name,cx,groundY+20)});
if(lives<=0||score>=((D.game&&D.game.scoreTarget)||30)){x.fillStyle='rgba(0,0,0,.62)';x.fillRect(0,0,W,H);x.fillStyle='#fff';x.font='bold 46px system-ui';x.textAlign='center';x.fillText(lives<=0?'💀 WASTED':'🏆 Ganhaste!',W/2,H/2)}
requestAnimationFrame(loop)}requestAnimationFrame(loop);
</script></body></html>`;
}

export interface ExportFile { name: string; content: string }
const iconSvg = (name: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#064e3b"/><circle cx="256" cy="190" r="92" fill="#fde68a"/><rect x="146" y="292" width="220" height="130" rx="54" fill="#34d399"/><text x="256" y="478" text-anchor="middle" font-family="sans-serif" font-size="42" font-weight="bold" fill="white">${esc(name).slice(0, 18)}</text></svg>`;
const manifest = (p: Studio3DProject) => JSON.stringify({
  name: p.name, short_name: esc(p.name).slice(0, 24), start_url: './index.html', scope: './',
  display: 'fullscreen', orientation: 'landscape', background_color: '#050706', theme_color: '#064e3b',
  icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
}, null, 2);
const sw = `const C='space-memory-game-v234';const F=['./','index.html','manifest.webmanifest','icon.svg','game.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));`;

export function buildPwaExportFiles(p: Studio3DProject, imageById: Map<string, string> = new Map()): ExportFile[] {
  return [
    { name: 'index.html', content: buildPlayableGameHtml(p, imageById, { pwa: true }) },
    { name: 'manifest.webmanifest', content: manifest(p) },
    { name: 'sw.js', content: sw },
    { name: 'icon.svg', content: iconSvg(p.name) },
    { name: 'game.json', content: JSON.stringify(p, null, 2) },
    { name: 'README.md', content: `# ${p.name}\n\nJogo exportado do Space Memory (${gameExportVersion}).\n\n## Jogar offline / instalar PWA\n1. Publica esta pasta em qualquer alojamento HTTPS (GitHub Pages, Netlify, etc.) ou abre index.html.\n2. No Android/Chrome: menu ⋮ → Instalar app / Adicionar ao ecrã principal.\n3. Depois da primeira abertura, funciona offline (service worker).\n` },
  ];
}
export function buildCapacitorExportFiles(p: Studio3DProject, imageById: Map<string, string> = new Map()): ExportFile[] {
  const slug = exportSlug(p.name);
  const www = buildPwaExportFiles(p, imageById).map((f) => ({ name: `www/${f.name}`, content: f.content }));
  return [
    ...www,
    { name: 'package.json', content: JSON.stringify({ name: slug, version: '1.0.0', private: true, scripts: { sync: 'npx cap sync android', open: 'npx cap open android' }, dependencies: { '@capacitor/android': '^7.0.0', '@capacitor/core': '^7.0.0' }, devDependencies: { '@capacitor/cli': '^7.0.0' } }, null, 2) },
    { name: 'capacitor.config.ts', content: `import type { CapacitorConfig } from '@capacitor/cli';\nconst config: CapacitorConfig = { appId: 'pt.spacememory.${slug.replace(/-/g, '')}', appName: ${JSON.stringify(p.name)}, webDir: 'www' };\nexport default config;\n` },
    { name: 'README-APK.md', content: `# ${p.name} — compilar APK Android\n\nProjeto Capacitor exportado do Space Memory (${gameExportVersion}). O navegador não compila APK assinado sozinho; compila-se com Android Studio ou CI.\n\n## Passos (PC ou CI)\n\`\`\`bash\nnpm install\nnpx cap add android\nnpx cap sync android\nnpx cap open android\n\`\`\`\nNo Android Studio: Build → Build APK(s). Para publicar na Play Store gera um Android App Bundle (.aab) assinado com a tua chave.\n\nSem PC: usa a pasta www/ como PWA offline instalável no Android.\n` },
  ];
}

// ZIP store (sem compressao) com CRC32 — suficiente e sem dependencias.
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(bytes: Uint8Array): number { let c = 0xffffffff; for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function buildZipBlob(files: ExportFile[]): Blob {
  const enc = new TextEncoder(); const chunks: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0;
  const u16 = (v: number) => new Uint8Array([v & 255, (v >> 8) & 255]);
  const u32 = (v: number) => new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255]);
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.content), crc = crc32(data);
    const local = [u32(0x04034b50), u16(20), u16(0x800), u16(0), u16(0), u16(0), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), name, data];
    const localLen = local.reduce((n, c) => n + c.length, 0);
    chunks.push(...local);
    central.push(u32(0x02014b50), u16(20), u16(20), u16(0x800), u16(0), u16(0), u16(0), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name);
    offset += localLen;
  }
  const centralLen = central.reduce((n, c) => n + c.length, 0);
  chunks.push(...central, u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(centralLen), u32(offset), u16(0));
  return new Blob(chunks as BlobPart[], { type: 'application/zip' });
}
export function downloadBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 6000);
}
export function validateGameExport(p: Studio3DProject): { ok: boolean; detail: string } {
  const html = buildPlayableGameHtml(p);
  const pwa = buildPwaExportFiles(p), cap = buildCapacitorExportFiles(p);
  const ok = html.includes('data-a="jump"') && html.includes('drawPerson') && pwa.some((f) => f.name === 'sw.js')
    && cap.some((f) => f.name === 'capacitor.config.ts') && cap.some((f) => f.name === 'www/index.html')
    && crc32(new TextEncoder().encode('123456789')) === 0xcbf43926;
  return { ok, detail: `HTML jogável ${Math.round(html.length / 1024)}KB · PWA ${pwa.length} ficheiros · Capacitor ${cap.length} ficheiros` };
}
