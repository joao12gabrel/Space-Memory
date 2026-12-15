// game-studio-v183: painel estilo Godot — árvore da cena (Scene), viewport
// jogável, Inspetor do nó selecionado e personagens vindos da galeria/chat.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, EyeOff, Gamepad2, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel } from '../services/chatGalleryTasks';
import {
  addGalleryCharacter, buildGdScript, buildPlayableHtml, downloadTextFile,
  GAME_HELP, loadGameProject, ROLE_EMOJI, ROLE_LABEL, saveGameProject, triageLocal,
  type GameNode, type GameProject, type GameRole,
} from '../services/gameStudio';

const ROLES: GameRole[] = ['player', 'enemy', 'npc', 'item', 'background'];

export function GameStudioView({ gallery, onOpenGallery }: {
  gallery: GalleryItem[];
  onOpenGallery: () => void;
}) {
  const [project, setProject] = useState<GameProject>(() => loadGameProject());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addRole, setAddRole] = useState<GameRole>('player');
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [notice, setNotice] = useState('');
  const [triageText, setTriageText] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const stateRef = useRef({ px: 130, py: 360, vy: 0, t: 0, got: new Set<string>() });

  const selected = project.nodes.find((n) => n.id === selectedId) || project.nodes[0] || null;
  const imageById = useMemo(() => new Map(gallery.map((g) => [g.id, g.imageUrl])), [gallery]);

  const update = (next: GameProject) => { setProject(next); saveGameProject(next); };
  const patchNode = (id: string, patch: Partial<GameNode>) =>
    update({ ...project, nodes: project.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) });

  // Viewport jogável (canvas 720x440, escala para o telemóvel).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgs = new Map<string, HTMLImageElement>();
    for (const n of project.nodes) {
      const url = n.galleryId ? imageById.get(n.galleryId) : '';
      if (url) { const img = new Image(); img.src = url; imgs.set(n.id, img); }
    }
    let raf = 0;
    const drawNode = (n: GameNode, nx: number, ny: number) => {
      const s = 64 * n.scale;
      const img = imgs.get(n.id);
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, nx - s / 2, ny - s, s, s);
      else { ctx.font = `${s}px serif`; ctx.textAlign = 'center'; ctx.fillText(n.emoji, nx, ny); }
      ctx.font = '11px system-ui'; ctx.fillStyle = 'rgba(0,0,0,.65)';
      ctx.fillText(n.name, nx, ny + 14);
    };
    const frame = () => {
      const st = stateRef.current;
      const ground = 360;
      const grad = ctx.createLinearGradient(0, 0, 0, 440);
      grad.addColorStop(0, '#38bdf8'); grad.addColorStop(0.7, '#bbf7d0');
      grad.addColorStop(0.71, '#65a30d'); grad.addColorStop(1, '#3f6212');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 720, 440);
      const visible = project.nodes.filter((n) => n.visible);
      visible.filter((n) => n.role === 'background').forEach((n) => drawNode(n, n.x / 100 * 720, n.y / 100 * 440 + 80));
      const player = visible.find((n) => n.role === 'player');
      if (playing && player) {
        st.t += 0.016;
        const sp = player.speed / 60;
        if (keysRef.current.ArrowLeft) st.px -= sp;
        if (keysRef.current.ArrowRight) st.px += sp;
        st.vy += 0.6; st.py += st.vy;
        if (st.py > ground) { st.py = ground; st.vy = 0; }
        st.px = Math.max(30, Math.min(690, st.px));
      }
      visible.filter((n) => n.role === 'npc').forEach((n) => drawNode(n, n.x / 100 * 720, ground + 8));
      visible.filter((n) => n.role === 'enemy').forEach((n) =>
        drawNode(n, n.x / 100 * 720 + (playing ? Math.sin(st.t * 1.6) * 70 : 0), ground + 8));
      visible.filter((n) => n.role === 'item').forEach((n) => {
        if (st.got.has(n.id)) return;
        const sx = n.x / 100 * 720, sy = n.y / 100 * 440;
        drawNode(n, sx, sy);
        if (playing && Math.abs(st.px - sx) < 46 && Math.abs(st.py - sy) < 70) {
          st.got.add(n.id); setScore((s) => s + 10);
        }
      });
      if (player) drawNode(player, playing ? st.px : player.x / 100 * 720, (playing ? st.py : ground) + 8);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [project, playing, imageById]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.key] = true;
      if (e.key === ' ' && stateRef.current.py >= 359) stateRef.current.vy = -13;
    };
    const up = (e: KeyboardEvent) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const hold = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); keysRef.current[key] = true; },
    onPointerUp: () => { keysRef.current[key] = false; },
    onPointerLeave: () => { keysRef.current[key] = false; },
  });

  const triage = triageText.trim() ? triageLocal(triageText) : null;

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-[#0d1117] text-zinc-100" data-game-studio="game-studio-v183">
      <div className="max-w-6xl mx-auto p-3 space-y-3 pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold flex items-center gap-2"><Gamepad2 className="w-5 h-5 text-emerald-300" /> Game Studio</h2>
          <input aria-label="Nome do jogo" value={project.name}
            onChange={(e) => update({ ...project, name: e.target.value.slice(0, 40) })}
            className="min-h-[40px] rounded-xl bg-white/5 border border-white/10 px-3 text-sm flex-1 min-w-[140px]" />
          <button type="button" onClick={() => { setPlaying((p) => !p); if (!playing) { stateRef.current = { px: 130, py: 360, vy: 0, t: 0, got: new Set() }; setScore(0); } }}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-400 text-emerald-950 font-bold text-sm flex items-center gap-1.5">
            <Play className="w-4 h-4" /> {playing ? 'Parar' : 'Jogar'}
          </button>
          <span className="text-sm font-semibold">Pontos: {score}</span>
        </div>
        {notice && <p className="text-xs text-emerald-200 bg-emerald-400/10 border border-emerald-400/20 rounded-xl px-3 py-2">{notice}</p>}

        <div className="grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
          {/* Scene tree estilo Godot */}
          <section aria-label="Árvore da cena" className="rounded-2xl border border-white/10 bg-white/[.03] p-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-400">Scene · {project.sceneName}</h3>
            <ul className="mt-2 space-y-1 text-sm">
              <li className="px-2 py-1 text-zinc-300">▾ {project.sceneName} <span className="text-zinc-500">(Node2D)</span></li>
              {project.nodes.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => setSelectedId(n.id)}
                    className={`w-full min-h-[40px] text-left px-2.5 rounded-lg flex items-center gap-2 ${selected?.id === n.id ? 'bg-sky-400/20 text-sky-100' : 'hover:bg-white/5'}`}>
                    <span>{n.emoji}</span><span className="flex-1 truncate">{n.name}</span>
                    <span className="text-[10px] text-zinc-400">{ROLE_LABEL[n.role]}</span>
                  </button>
                </li>
              ))}
            </ul>
            <label className="block mt-3 text-xs text-zinc-400">Gravidade
              <input type="range" min={0} max={2000} step={20} value={project.gravity}
                onChange={(e) => update({ ...project, gravity: Number(e.target.value) })} className="w-full accent-emerald-400" />
              <span>{project.gravity} px/s²</span>
            </label>
          </section>

          {/* Viewport */}
          <section aria-label="Viewport do jogo" className="rounded-2xl border border-white/10 bg-black/40 p-2">
            <canvas ref={canvasRef} width={720} height={440} className="w-full h-auto rounded-xl touch-none" />
            <div className="flex justify-center gap-2 mt-2">
              <button type="button" aria-label="Mover esquerda" {...hold('ArrowLeft')} className="min-h-[48px] px-6 rounded-xl bg-white/10 font-bold">◀</button>
              <button type="button" aria-label="Saltar" onClick={() => { if (stateRef.current.py >= 359) stateRef.current.vy = -13; }} className="min-h-[48px] px-6 rounded-xl bg-emerald-400 text-emerald-950 font-bold">⬆ Saltar</button>
              <button type="button" aria-label="Mover direita" {...hold('ArrowRight')} className="min-h-[48px] px-6 rounded-xl bg-white/10 font-bold">▶</button>
            </div>
            <p className="text-[11px] text-zinc-400 text-center mt-1.5">▶ Jogar + setas/espaço ou botões. Apanha as estrelas ⭐.</p>
          </section>

          {/* Inspector */}
          <section aria-label="Inspetor" className="rounded-2xl border border-white/10 bg-white/[.03] p-2.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-400">Inspector</h3>
            {selected ? (<>
              <label className="block text-xs text-zinc-400">Nome do nó
                <input value={selected.name} onChange={(e) => patchNode(selected.id, { name: e.target.value.replace(/\s+/g, '_').slice(0, 28) })}
                  className="mt-1 w-full min-h-[40px] rounded-lg bg-white/5 border border-white/10 px-2.5 text-sm text-zinc-100" />
              </label>
              <label className="block text-xs text-zinc-400">Papel
                <select value={selected.role} onChange={(e) => patchNode(selected.id, { role: e.target.value as GameRole, emoji: ROLE_EMOJI[e.target.value as GameRole] })}
                  className="mt-1 w-full min-h-[40px] rounded-lg bg-zinc-900 border border-white/10 px-2 text-sm">
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
              </label>
              {([['Velocidade', 'speed', 0, 420, 10], ['Tamanho', 'scale', 0.4, 2.4, 0.1], ['Posição X %', 'x', 2, 98, 1], ['Posição Y %', 'y', 5, 95, 1]] as const).map(([label, key, min, max, step]) => (
                <label key={key} className="block text-xs text-zinc-400">{label}: {selected[key]}
                  <input type="range" min={min} max={max} step={step} value={selected[key]}
                    onChange={(e) => patchNode(selected.id, { [key]: Number(e.target.value) })} className="w-full accent-emerald-400" />
                </label>
              ))}
              <label className="block text-xs text-zinc-400">Script / comportamento
                <input value={selected.script} onChange={(e) => patchNode(selected.id, { script: e.target.value.slice(0, 90) })}
                  className="mt-1 w-full min-h-[40px] rounded-lg bg-white/5 border border-white/10 px-2.5 text-sm text-zinc-100" />
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => patchNode(selected.id, { visible: !selected.visible })}
                  className="min-h-[44px] flex-1 rounded-lg bg-white/8 text-xs font-semibold flex items-center justify-center gap-1.5">
                  {selected.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />} {selected.visible ? 'Visível' : 'Oculto'}
                </button>
                <button type="button" aria-label="Apagar nó" onClick={() => { update({ ...project, nodes: project.nodes.filter((n) => n.id !== selected.id) }); setSelectedId(null); }}
                  className="min-h-[44px] px-3 rounded-lg bg-red-400/15 text-red-200"><Trash2 className="w-4 h-4" /></button>
              </div>
            </>) : <p className="text-xs text-zinc-400">Sem nós — adiciona um personagem da galeria abaixo.</p>}
          </section>
        </div>

        {/* Personagens da galeria */}
        <section aria-label="Personagens da galeria" className="rounded-2xl border border-white/10 bg-white/[.03] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold flex-1">Personagens da galeria / chat</h3>
            <select aria-label="Papel ao adicionar" value={addRole} onChange={(e) => setAddRole(e.target.value as GameRole)}
              className="min-h-[40px] rounded-lg bg-zinc-900 border border-white/10 px-2 text-sm">
              {ROLES.map((r) => <option key={r} value={r}>como {ROLE_LABEL[r]}</option>)}
            </select>
            <button type="button" onClick={onOpenGallery} className="min-h-[40px] px-3 rounded-lg bg-white/8 text-xs font-semibold">Abrir galeria</button>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">Toca numa imagem para a meter na cena. Pelo chat também: “cria um jogo com @personagem”.</p>
          {gallery.length ? (
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {gallery.slice(0, 40).map((g) => (
                <button key={g.id} type="button" title={`Adicionar ${galleryItemLabel(g)} como ${ROLE_LABEL[addRole]}`}
                  onClick={() => { const next = addGalleryCharacter(project, g, addRole); update(next); setSelectedId(next.nodes[next.nodes.length - 1]?.id || null); setNotice(`✓ “${galleryItemLabel(g)}” entrou na cena como ${ROLE_LABEL[addRole]}.`); }}
                  className="shrink-0 w-[76px] rounded-xl border border-white/10 bg-black/30 p-1 hover:border-emerald-300/50">
                  <img src={g.imageUrl} alt={galleryItemLabel(g)} className="w-full h-[64px] object-contain rounded-lg" loading="lazy" />
                  <span className="block text-[10px] truncate mt-1">{galleryItemLabel(g)}</span>
                  <span className="flex items-center justify-center gap-0.5 text-[10px] text-emerald-300"><Plus className="w-3 h-3" /> cena</span>
                </button>
              ))}
            </div>
          ) : <p className="text-xs text-zinc-400 mt-2">Galeria vazia — gera/importa uma imagem em Imagens e volta aqui.</p>}
        </section>

        {/* Export + triagem SLM opcional */}
        <div className="grid gap-3 md:grid-cols-2">
          <section aria-label="Exportar jogo" className="rounded-2xl border border-white/10 bg-white/[.03] p-3 space-y-2">
            <h3 className="text-sm font-bold">Exportar</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { downloadTextFile('player.gd', buildGdScript(project)); setNotice('✓ GDScript descarregado — cola no Godot 4 (nó raiz Node2D).'); }}
                className="min-h-[44px] px-3 rounded-xl bg-sky-400/20 text-sky-100 text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> GDScript (Godot)</button>
              <button type="button" onClick={() => { downloadTextFile('jogo.html', buildPlayableHtml(project, imageById), 'text/html'); setNotice('✓ HTML jogável descarregado — abre no telemóvel.'); }}
                className="min-h-[44px] px-3 rounded-xl bg-emerald-400/20 text-emerald-100 text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> HTML jogável</button>
              <button type="button" onClick={() => { downloadTextFile('projeto-jogo.json', JSON.stringify(project, null, 2), 'application/json'); setNotice('✓ Projeto JSON descarregado.'); }}
                className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> Projeto JSON</button>
              <button type="button" onClick={() => { stateRef.current = { px: 130, py: 360, vy: 0, t: 0, got: new Set() }; setScore(0); setNotice('↺ Prévia reposta.'); }}
                className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-bold flex items-center gap-1.5"><RotateCcw className="w-4 h-4" /> Repor prévia</button>
            </div>
            <pre className="text-[10px] leading-relaxed text-zinc-400 whitespace-pre-wrap max-h-32 overflow-y-auto">{GAME_HELP}</pre>
          </section>

          <section aria-label="Triagem local SLM opcional" className="rounded-2xl border border-violet-300/20 bg-violet-400/[.05] p-3 space-y-2">
            <label className="flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" checked={project.slmTriage}
                onChange={(e) => update({ ...project, slmTriage: e.target.checked })} className="w-5 h-5 accent-violet-400" />
              Triagem local rápida (estilo SLM) — opcional
            </label>
            <p className="text-[11px] text-zinc-400">
              Pedidos simples resolvem-se no aparelho; complexos vão para os cérebros maiores.
              Honesto: nenhum modelo é descarregado — um SLM tipo SLM4ALL-v1 (~257 MB) pesaria
              demais no telemóvel; se o correres localmente, liga-o em Definições → Endpoint próprio/Ollama.
            </p>
            <input aria-label="Testar triagem" value={triageText} onChange={(e) => setTriageText(e.target.value)}
              placeholder="Testa: “adiciona @gato como inimigo” ou “explica a física…”"
              className="w-full min-h-[44px] rounded-xl bg-black/30 border border-white/10 px-3 text-sm" />
            {triage && (
              <p className="text-xs rounded-xl px-3 py-2 border border-white/10 bg-black/25">
                {project.slmTriage
                  ? <><b>{triage.route === 'local' ? '⚡ Local' : '🧠 Cérebro maior'}</b> — {triage.reason}</>
                  : 'Triagem desligada — tudo vai para os cérebros maiores.'}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
