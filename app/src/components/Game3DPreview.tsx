// jogo-3d-chat-preview-v187: pré-visualização jogável numa página à parte.
// O projeto continua no Estúdio 3D; aqui só se joga/testa (teclado+toque).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUp, ChevronLeft, ChevronRight, Heart, RotateCcw, Trophy } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import {
  DEFAULT_GAME3D, projectGrid, projectScene,
  type Studio3DProject,
} from '../services/studio3d';

interface Runtime {
  x: number; y: number; vy: number; dir: number;
  score: number; lives: number; collected: Set<string>;
  enemyDir: number; enemyOffset: number; invincibleUntil: number;
  state: 'playing' | 'won' | 'lost';
}

export function Game3DPreview({ project, gallery, onClose }: {
  project: Studio3DProject;
  gallery: GalleryItem[];
  onClose: () => void;
}) {
  const game = { ...DEFAULT_GAME3D, ...(project.game || {}) };
  const player = project.objects.find((o) => o.role === 'player' && o.visible)
    || project.objects.find((o) => (o.kind === 'character' || o.kind === 'sprite') && o.visible);
  const imageById = useMemo(() => new Map(gallery.map((g) => [g.id, g.imageUrl])), [gallery]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef(new Set<string>());
  const imageCacheRef = useRef(new Map<string, HTMLImageElement>());
  const [hud, setHud] = useState({ score: 0, lives: game.lives, state: 'playing' as Runtime['state'] });
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !player) return;
    const W = canvas.width, H = canvas.height;
    const groundY = Math.max(-0.1, player.y);
    const rt: Runtime = {
      x: player.x, y: groundY, vy: 0, dir: 1, score: 0, lives: game.lives,
      collected: new Set(), enemyDir: 1, enemyOffset: 0, invincibleUntil: 0, state: 'playing',
    };
    let raf = 0;
    let last = performance.now();
    let frame = 0;

    const imageFor = (url: string) => {
      let img = imageCacheRef.current.get(url);
      if (!img) { img = new Image(); img.src = url; imageCacheRef.current.set(url, img); }
      return img;
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame += 1;
      if (rt.state === 'playing') {
        const left = keysRef.current.has('left');
        const right = keysRef.current.has('right');
        if (left) { rt.x -= game.moveSpeed * dt; rt.dir = -1; }
        if (right) { rt.x += game.moveSpeed * dt; rt.dir = 1; }
        rt.x = Math.max(-4.4, Math.min(4.4, rt.x));
        if (keysRef.current.has('jump') && rt.y <= groundY + 0.02) rt.vy = game.jumpPower;
        rt.vy -= game.gravity * dt;
        rt.y += rt.vy * dt;
        if (rt.y < groundY) { rt.y = groundY; rt.vy = 0; }
        rt.enemyOffset += rt.enemyDir * game.enemySpeed * dt;
        if (Math.abs(rt.enemyOffset) > 1.15) rt.enemyDir *= -1;

        for (const item of project.objects.filter((o) => o.role === 'item' && o.visible && !rt.collected.has(o.id))) {
          if (Math.abs(rt.x - item.x) < 0.55 && Math.abs(rt.y - item.y) < 0.85) {
            rt.collected.add(item.id);
            rt.score += 10;
            if (rt.score >= game.scoreTarget) rt.state = 'won';
          }
        }
        for (const enemy of project.objects.filter((o) => o.role === 'enemy' && o.visible)) {
          const ex = enemy.x + rt.enemyOffset;
          if (now > rt.invincibleUntil && Math.abs(rt.x - ex) < 0.5 && rt.y < groundY + 0.55) {
            rt.lives -= 1;
            rt.invincibleUntil = now + 1400;
            rt.x = player.x; rt.y = groundY; rt.vy = 0;
            if (rt.lives <= 0) rt.state = 'lost';
          }
        }
        setHud((prev) => (prev.score === rt.score && prev.lives === rt.lives && prev.state === rt.state
          ? prev : { score: rt.score, lives: rt.lives, state: rt.state }));
      }

      const follow = game.cameraFollow ? -rt.x * 0.38 : 0;
      const runtimeProject: Studio3DProject = {
        ...project,
        objects: project.objects.map((o) => {
          if (o.id === player.id) return { ...o, x: rt.x + follow, y: rt.y, ry: rt.dir < 0 ? -24 : 24, animation: keysRef.current.size ? 'walk' as const : o.animation };
          if (o.role === 'enemy') return { ...o, x: o.x + rt.enemyOffset + follow };
          if (o.role === 'item' && rt.collected.has(o.id)) return { ...o, visible: false };
          return { ...o, x: o.x + follow };
        }),
      };
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#172554'); grad.addColorStop(0.62, '#14532d'); grad.addColorStop(1, '#052e16');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.18)';
      for (const line of projectGrid({ yaw: game.cameraYaw ?? -24, pitch: game.cameraPitch ?? 18, zoom: game.cameraZoom ?? 1.05 }, W, H)) { // skill-3d-inteligente-v188
        ctx.beginPath(); ctx.moveTo(line[0][0], line[0][1]); ctx.lineTo(line[1][0], line[1][1]); ctx.stroke();
      }
      for (const poly of projectScene(runtimeProject, frame, { yaw: game.cameraYaw ?? -24, pitch: game.cameraPitch ?? 18, zoom: game.cameraZoom ?? 1.05 }, W, H)) {
        if (poly.spriteGalleryId || poly.spriteImageUrl) {
          const url = (poly.spriteGalleryId ? imageById.get(poly.spriteGalleryId) : '') || poly.spriteImageUrl || '';
          const img = url ? imageFor(url) : null;
          ctx.beginPath();
          ctx.ellipse(poly.cx, poly.cy + 4, Math.max(18, poly.size * 0.34), Math.max(5, poly.size * 0.07), 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
          if (img?.complete && img.naturalWidth) {
            const ratio = img.naturalWidth / img.naturalHeight;
            const h = poly.size, w = h * Math.min(1.5, Math.max(0.4, ratio));
            ctx.drawImage(img, poly.cx - w / 2, poly.cy - h, w, h);
          } else {
            ctx.font = `${Math.max(30, poly.size * 0.62)}px serif`; ctx.textAlign = 'center';
            ctx.fillText('🧍', poly.cx, poly.cy - poly.size * 0.3);
          }
          if (poly.spriteName) {
            ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
            ctx.fillText(poly.spriteName.slice(0, 24), poly.cx, poly.cy + 22);
          }
          continue;
        }
        ctx.beginPath();
        poly.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath(); ctx.fillStyle = poly.fill; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.stroke();
      }
      if (rt.state !== 'playing') {
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
        ctx.font = 'bold 42px system-ui';
        ctx.fillText(rt.state === 'won' ? '🏆 Ganhaste!' : '💥 Fim do jogo', W / 2, H / 2 - 10);
        ctx.font = '18px system-ui';
        ctx.fillText(`Pontos: ${rt.score}`, W / 2, H / 2 + 28);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // runId reinicia a partida; project/game são a fotografia ao abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keysRef.current.add('left');
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keysRef.current.add('right');
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key.toLowerCase() === 'w') { keysRef.current.add('jump'); e.preventDefault(); }
      if (e.key === 'Escape') onClose();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keysRef.current.delete('left');
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keysRef.current.delete('right');
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key.toLowerCase() === 'w') keysRef.current.delete('jump');
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [onClose]);

  const hold = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); keysRef.current.add(key); },
    onPointerUp: () => keysRef.current.delete(key),
    onPointerLeave: () => keysRef.current.delete(key),
    onPointerCancel: () => keysRef.current.delete(key),
  });

  const openNewTab = () => { // skill-3d-inteligente-v188: jogo jogável em nova aba (blob autónomo)
    const data = JSON.stringify({ name: project.name, game, objects: project.objects.filter((o)=>o.visible).map((o)=>({name:o.name,kind:o.kind,role:o.role,color:o.color,x:o.x,y:o.y,img:o.galleryId?imageById.get(o.galleryId)||o.imageUrl||'':o.imageUrl||''})) }).replace(/</g,'\\u003c');
    const html = `<!doctype html><html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${project.name.replace(/</g,'')}</title>
<body style="margin:0;background:#050706;color:#fff;font-family:system-ui;text-align:center"><h2>▶ ${project.name.replace(/</g,'')}</h2><p id="hud"></p>
<canvas id="c" width="960" height="560" style="width:100%;max-width:960px;height:auto;background:linear-gradient(#172554,#14532d);border-radius:16px;touch-action:none"></canvas>
<div><button id="l" style="font-size:28px;padding:16px 34px">◀</button> <button id="j" style="font-size:20px;padding:16px 34px">⬆ Saltar</button> <button id="r" style="font-size:28px;padding:16px 34px">▶</button></div>
<script>const D=${data},cv=document.getElementById('c'),x=cv.getContext('2d'),keys=new Set();let px=0,py=0,vy=0,score=0,lives=D.game.lives||3,got=new Set(),last=performance.now();
const P=D.objects.find(o=>o.role==='player')||D.objects[0];px=P?P.x:0;const imgs={};D.objects.forEach(o=>{if(o.img){const i=new Image();i.src=o.img;imgs[o.name]=i}});
addEventListener('keydown',e=>keys.add(e.key));addEventListener('keyup',e=>keys.delete(e.key));
[['l','ArrowLeft'],['r','ArrowRight'],['j','ArrowUp']].forEach(([id,k])=>{const b=document.getElementById(id);b.onpointerdown=e=>{e.preventDefault();keys.add(k)};b.onpointerup=b.onpointerleave=()=>keys.delete(k)});
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(keys.has('ArrowLeft')||keys.has('a'))px-=(D.game.moveSpeed||3.2)*dt;if(keys.has('ArrowRight')||keys.has('d'))px+=(D.game.moveSpeed||3.2)*dt;
if((keys.has('ArrowUp')||keys.has(' '))&&py<=0.01)vy=D.game.jumpPower||6.2;vy-=(D.game.gravity||14)*dt;py+=vy*dt;if(py<0){py=0;vy=0}px=Math.max(-4.4,Math.min(4.4,px));
D.objects.filter(o=>o.role==='item'&&!got.has(o.name)).forEach(o=>{if(Math.abs(px-o.x)<.55&&Math.abs(py-o.y)<.9){got.add(o.name);score+=10}});
document.getElementById('hud').textContent='Pontos '+score+'/'+(D.game.scoreTarget||30)+' · Vidas '+lives+' · '+(D.game.objective||'');
x.clearRect(0,0,960,560);x.fillStyle='#14532d';x.fillRect(0,430,960,130);const sx=v=>480+v*95,sy=v=>430-v*95;
D.objects.forEach(o=>{if(o.role==='item'&&got.has(o.name))return;const isP=o===P,cx=sx(isP?px:o.x),cy=sy(isP?py:o.y);const img=imgs[o.name];
if(img&&img.complete&&img.naturalWidth){x.drawImage(img,cx-35,cy-95,70,95)}else{x.fillStyle=o.color||'#10b981';x.fillRect(cx-28,cy-70,56,70)}x.fillStyle='#fff';x.font='bold 13px system-ui';x.textAlign='center';x.fillText(o.name,cx,cy+18)});
if(score>=(D.game.scoreTarget||30)){x.fillStyle='rgba(0,0,0,.6)';x.fillRect(0,0,960,560);x.fillStyle='#fff';x.font='bold 44px system-ui';x.fillText('🏆 Ganhaste!',480,280)}
requestAnimationFrame(loop)}requestAnimationFrame(loop)</`+`script></body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type:'text/html' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050706] text-zinc-100 flex flex-col" role="dialog" aria-label="Pré-visualização do jogo 3D">
      <header className="min-h-[56px] px-3 pt-safe flex items-center gap-2 border-b border-white/10 bg-black/60">
        <button type="button" onClick={onClose} className="min-h-[44px] px-3 rounded-xl bg-white/8 text-sm font-bold flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Voltar ao estúdio
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold truncate">▶ {project.name}</h2>
          <p className="text-[11px] text-zinc-400 truncate">{game.objective}</p>
        </div>
        <span className="text-sm font-bold flex items-center gap-1"><Trophy className="w-4 h-4 text-amber-300" /> {hud.score}/{game.scoreTarget}</span>
        <span className="text-sm font-bold flex items-center gap-1"><Heart className="w-4 h-4 text-red-400" /> {Math.max(0, hud.lives)}</span>
      </header>
      <main className="flex-1 min-h-0 overflow-y-auto p-3 pb-safe">
        <div className="max-w-5xl mx-auto space-y-3">
          {player ? (
            <canvas ref={canvasRef} width={960} height={640} className="w-full h-auto rounded-2xl border border-white/12 bg-black touch-none" />
          ) : (
            <div className="rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4 text-sm">
              Ainda não há jogador visível. Volta ao estúdio e diz no chat: “corrige o jogo” ou “cria um jogo 3D com @personagem”.
            </div>
          )}
          <div className="grid grid-cols-3 gap-2 max-w-xl mx-auto select-none">
            <button type="button" {...hold('left')} className="min-h-[64px] rounded-2xl bg-white/10 text-2xl font-black flex items-center justify-center touch-none" aria-label="Andar para a esquerda"><ChevronLeft className="w-9 h-9" /></button>
            <button type="button" {...hold('jump')} className="min-h-[64px] rounded-2xl bg-emerald-400 text-emerald-950 font-black flex items-center justify-center gap-1 touch-none"><ArrowUp className="w-6 h-6" /> Saltar</button>
            <button type="button" {...hold('right')} className="min-h-[64px] rounded-2xl bg-white/10 text-2xl font-black flex items-center justify-center touch-none" aria-label="Andar para a direita"><ChevronRight className="w-9 h-9" /></button>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => { setHud({ score: 0, lives: game.lives, state: 'playing' }); setRunId((v) => v + 1); }}
              className="min-h-[44px] px-4 rounded-xl bg-orange-400 text-orange-950 font-bold text-sm flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Jogar outra vez
            </button>
            <button type="button" onClick={openNewTab} className="min-h-[44px] px-4 rounded-xl bg-sky-400 text-sky-950 font-bold text-sm">↗ Abrir jogo em nova aba</button>
            <p className="w-full text-center text-[11px] text-zinc-400">Teclado: ◀ ▶ ou A/D para andar · ⬆/espaço para saltar · Esc volta ao estúdio. Página separada só para testar — o projeto fica guardado no Estúdio 3D.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
