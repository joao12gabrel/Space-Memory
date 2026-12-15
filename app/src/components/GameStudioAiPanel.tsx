// glb-datasets-gamestudio-ai-v197: painel Game Studio AI no Estúdio 3D.
// Importar GLB real, fontes/datasets licenciados, feedback de animação,
// gamepad profissional e exportar dataset do jogo.
import React, { useRef, useState } from 'react';
import { Download, Gamepad2, Sparkles, ThumbsDown, ThumbsUp, Upload } from 'lucide-react';
import {
  GAME_DATASET_SOURCES, addGlbToProject, attachGlbSource, gameDatasetExport, glbPreflightSummary, loadGameFeedback,
  parseGlb, preflightGlb, recordGameFeedback, type GlbPreflightReport,
} from '../services/gameStudioAi';
import { executeSceneCommand } from '../services/sceneDocument'; // scene-document-commandbus-glb-preflight-credits-v203
import { ANIMATION_LABEL, downloadStudio3D, repairGlbMesh, type GlbRepairRotation, type Studio3DProject } from '../services/studio3d'; // glb-endireitar-camara-closeup-audio-v205
import { buildGameIdeas } from '../services/gameIdeas'; // ideias-jogo-sprites-assets-chat-v199
import { validateGamePhysics } from '../services/physics3d'; // fisicas-terreno-camara-sprites-3ias-v200
import { aiAnimationRecipe } from '../services/gameStudioAi'; // controles-generos-fontes-jogo-animacao-ia-v201
import { MODELING_PRESETS, applyModelingToProject, sceneToModelingCode } from '../services/codeModeling'; // modelacao-codigo-sculta-v209
import { GAME_EFFECTS_HELP } from '../services/gameEffects'; // efeitos-explosao-queda-particulas-v209
import { inspectUpload } from '../services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244

export function GameStudioAiPanel({ project, onUpdate, onPreview, onNotice, onFocusPlayer }: {
  project: Studio3DProject;
  onUpdate: (p: Studio3DProject) => void;
  onPreview: () => void;
  onNotice: (msg: string) => void;
  onFocusPlayer?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedbackCount, setFeedbackCount] = useState(() => loadGameFeedback().length);
  const [preflight, setPreflight] = useState<GlbPreflightReport | null>(null);
  const [pendingGlb, setPendingGlb] = useState<File | null>(null);
  const [modelCode, setModelCode] = useState(MODELING_PRESETS.foguete.code); // v209
  const player = project.objects.find((o) => o.role === 'player');
  const layout = project.game?.gamepadLayout || 'xbox';

  const importGlb = async (file: File, force = false) => {
    setError('');
    const scan = await inspectUpload(file, 'glb'); if (!scan.ok) { setError(scan.reason); return; }
    if (!/\.glb$/i.test(file.name)) { setError('Escolhe um ficheiro .glb (glTF binário). Se tiveres .gltf + .bin/texturas, exporta como GLB no Blender/site de origem.'); return; }
    setBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const report = preflightGlb(buffer, file.name); // v203: validar antes de parsear
      setPreflight(report);
      if (report.verdict === 'block') {
        setPendingGlb(null);
        setError(glbPreflightSummary(report));
        return;
      }
      if (report.verdict === 'warn' && !force) {
        setPendingGlb(file);
        onNotice(`${glbPreflightSummary(report)} Confirma “Importar mesmo assim” se aceitares os avisos.`);
        return;
      }
      setPendingGlb(null);
      const parsed = await attachGlbSource(parseGlb(buffer, file.name)); // v208 original HD em IndexedDB
      const added = addGlbToProject(project, parsed);
      const command = executeSceneCommand(project, { type: 'replace-project', project: added.project, label: `Importar GLB ${parsed.name}` }, { source: 'studio', snapshotBefore: true });
      onUpdate(command.project);
      onFocusPlayer?.(); // v205 close-up imediato na personagem importada
      onNotice(`🧍 GLB “${parsed.name}” importado como NPC (GLB nunca é jogador; o herói animado é quem controlas), endireitado/centrado: ${parsed.triangleCount.toLocaleString('pt-PT')} triângulos, ${parsed.meshCount} malha(s)${parsed.animations.length ? `, animações detetadas: ${parsed.animations.join(', ')}` : ''}. ${glbPreflightSummary(report)} ${command.message}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não consegui importar esse GLB.');
    } finally { setBusy(false); }
  };

  const feedback = (verdict: 'ok' | 'nok' | 'adjust', note: string, adjust?: (p: Studio3DProject) => Studio3DProject) => {
    if (adjust) {
      const adjusted = adjust(project);
      const command = executeSceneCommand(project, { type: 'replace-project', project: adjusted, label: `Feedback animação: ${note}` }, { source: 'studio', snapshotBefore: true });
      onUpdate(command.project);
    }
    setFeedbackCount(recordGameFeedback(verdict, note, player?.animation || 'walk').length);
    onNotice(`⭐ Feedback guardado no dataset do jogo: ${note}. As próximas animações partem daqui.`);
  };
  const tune = (speedMul: number, ampMul: number) => (p: Studio3DProject): Studio3DProject => ({
    ...p,
    objects: p.objects.map((o) => o.id === player?.id
      ? { ...o, animSpeed: Math.max(0.35, Math.min(2.2, o.animSpeed * speedMul)), animAmp: Math.max(0.3, Math.min(2, o.animAmp * ampMul)) } : o),
    updatedAt: Date.now(),
  });

  return (
    <section id="studio3d-gamestudio" aria-label="Game Studio AI, GLB e datasets" className="rounded-2xl border border-fuchsia-300/25 bg-gradient-to-br from-fuchsia-400/[.07] to-transparent p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-black flex-1 flex items-center gap-2"><Sparkles className="w-4 h-4 text-fuchsia-300" /> Game Studio AI · GLB &amp; datasets</h3>
        <span className="text-[10px] px-2 py-1 rounded-full bg-fuchsia-400/15 text-fuchsia-100 border border-fuchsia-300/25">chat comanda · 3 IAs · feedback {feedbackCount}</span>
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-400">
        Importa uma personagem <b className="text-zinc-200">.glb</b> real ou pesquisa em <b className="text-zinc-200">Assets</b> (Poly Haven/Gobkit CC0 animados, Sketchfab CC) sem sair da app; a IA cria/refaz a animação e diz no chat o que está bem/mal.
        Jogador atual: <b className="text-zinc-200">{player ? `${player.name} · ${ANIMATION_LABEL[player.animation]}` : 'nenhum'}</b>
        {player?.glb ? ` · GLB ${player.glb.fileName} (${player.glb.triangleCount.toLocaleString('pt-PT')} triângulos${player.glb.animations.length ? `; animações: ${player.glb.animations.join(', ')}` : ''})` : ''}.
      </p>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" disabled={busy} onClick={() => fileRef.current?.click()}
          className="min-h-[48px] px-4 rounded-xl bg-fuchsia-400 text-fuchsia-950 text-sm font-black flex items-center gap-1.5 disabled:opacity-50">
          <Upload className="w-4 h-4" /> {busy ? 'A importar GLB…' : 'Importar GLB'}
        </button>
        <input ref={fileRef} type="file" accept=".glb,model/gltf-binary" className="hidden" aria-label="Importar personagem GLB"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void importGlb(f); e.target.value = ''; }} />
        <button type="button" onClick={onPreview} className="min-h-[48px] px-4 rounded-xl bg-emerald-400 text-emerald-950 text-sm font-black">▶ Ver animação / jogar</button>
        <button type="button" disabled={!player} onClick={() => {
            if (!player) return;
            const recipe = aiAnimationRecipe(`cria animação ${player.animation} realista suave`, player);
            onUpdate(executeSceneCommand(project, { type: 'set-animation', objectId: player.id, animation: recipe.animation, speed: recipe.speed, amp: recipe.amp }, { source: 'ai', snapshotBefore: true }).project);
            setFeedbackCount(recordGameFeedback('adjust', `Animação IA painel: ${recipe.label}`, recipe.animation).length);
            onNotice(`✨ Animação refeita com IA: ${recipe.label}. ${recipe.clipNote}`);
            onPreview();
          }}
          className="min-h-[48px] px-3 rounded-xl bg-violet-400 text-violet-950 text-xs font-black disabled:opacity-50">✨ IA refazer animação</button>
        <button type="button" onClick={() => { const v = validateGamePhysics(project); recordGameFeedback(v.ok ? 'ok' : 'nok', `Validação física painel: ${v.checks.filter((c) => c.ok).length}/${v.checks.length}`, player?.animation || 'walk'); setFeedbackCount(loadGameFeedback().length); onNotice(`🧪 Física ${v.ok ? 'aprovada' : 'com falhas'} — ${v.summary.replace(/\n/g, ' · ')}`); }}
          className="min-h-[48px] px-3 rounded-xl bg-emerald-400/15 border border-emerald-300/30 text-xs font-black">🧪 Validar física · 3 IAs</button>
        <button type="button" onClick={() => { downloadStudio3D('space-memory-game-dataset.json', gameDatasetExport(project), 'application/json'); onNotice('📚 Dataset do jogo exportado (fontes, regras, gamepad, feedback e validação física — sem chaves).'); }}
          className="min-h-[48px] px-3 rounded-xl bg-white/8 text-xs font-black flex items-center gap-1.5"><Download className="w-4 h-4" /> Exportar dataset</button>
      </div>
      {error && <p role="status" className="text-[11px] text-amber-100 bg-amber-400/10 border border-amber-300/25 rounded-xl px-3 py-2 whitespace-pre-line">{error}</p>}
      {preflight && (
        <div role="status" aria-label="Relatório GLB preflight" className={`rounded-xl border px-3 py-2 text-[11px] leading-relaxed ${preflight.verdict === 'block' ? 'border-red-400/40 bg-red-500/10 text-red-100' : preflight.verdict === 'warn' ? 'border-amber-300/35 bg-amber-400/10 text-amber-100' : 'border-emerald-300/30 bg-emerald-400/10 text-emerald-100'}`}>
          <p className="font-black">{preflight.verdict === 'block' ? '⛔ GLB preflight bloqueou' : preflight.verdict === 'warn' ? '⚠️ GLB preflight com avisos' : '✅ GLB preflight OK'} · {preflight.fileName}</p>
          <p>{(preflight.bytes / 1048576).toFixed(2)} MB · {preflight.estimatedTriangles.toLocaleString('pt-PT')} triângulos · {preflight.estimatedVertices.toLocaleString('pt-PT')} vértices · {preflight.meshes} malha(s) · {preflight.textures} textura(s) · {preflight.animations.length} animação(ões){preflight.skins ? ` · ${preflight.skins} skin(s)` : ''}</p>
          {!!preflight.warnings.length && <p>Avisos: {preflight.warnings.join(' ')}</p>}
          {!!preflight.notes.length && <p>{preflight.notes.join(' ')}</p>}
          {pendingGlb && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" disabled={busy} onClick={() => void importGlb(pendingGlb, true)} className="min-h-[44px] px-3 rounded-xl bg-amber-300 text-amber-950 font-black disabled:opacity-50">Importar mesmo assim</button>
              <button type="button" onClick={() => { setPendingGlb(null); onNotice('Importação GLB cancelada depois do preflight; cena intacta.'); }} className="min-h-[44px] px-3 rounded-xl bg-white/10 font-black">Cancelar</button>
            </div>
          )}
        </div>
      )}
      {player?.glb && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Endireitar personagem GLB">
          <span className="text-[11px] font-bold text-zinc-300">🧍 Personagem estranha/deitada?</span>
          {([['none', '🎯 Centrar + escala'], ['x', '↕ Endireitar (rodar X)'], ['z', '↔ Endireitar de lado'], ['y', '🔄 Virar frente']] as Array<[GlbRepairRotation, string]>).map(([rot, label]) => (
            <button key={rot} type="button" className="min-h-[44px] px-3 rounded-full bg-cyan-300/15 border border-cyan-300/35 text-xs font-black"
              onClick={() => {
                const fixed = { ...project, objects: project.objects.map((o) => o.id === player.id && o.glb ? { ...o, glb: repairGlbMesh(o.glb, rot), x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 } : o), updatedAt: Date.now() };
                onUpdate(executeSceneCommand(project, { type: 'replace-project', project: fixed, label: `Endireitar GLB ${player.name}` }, { source: 'studio', snapshotBefore: true }).project);
                onFocusPlayer?.();
                onNotice(`🧍 “${player.name}” endireitado/centrado em close-up. Se continuar partido, reimporta o GLB: a v205 já lê o esqueleto (bind-pose) na importação.`);
              }}>{label}</button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Feedback da animação">
        <span className="text-[11px] font-bold text-zinc-300">Animação:</span>
        <button type="button" onClick={() => feedback('ok', 'animação boa')} className="min-h-[42px] px-3 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-xs font-black flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> Boa</button>
        <button type="button" onClick={() => feedback('nok', 'animação má/artificial', tune(0.88, 0.72))} className="min-h-[42px] px-3 rounded-full bg-red-400/15 border border-red-300/30 text-xs font-black flex items-center gap-1"><ThumbsDown className="w-3.5 h-3.5" /> Artificial</button>
        <button type="button" onClick={() => feedback('adjust', 'mais lenta e suave', tune(0.8, 0.85))} className="min-h-[42px] px-3 rounded-full bg-white/7 border border-white/12 text-xs font-bold">Mais lenta/suave</button>
        <button type="button" onClick={() => feedback('adjust', 'mais rápida', tune(1.2, 1))} className="min-h-[42px] px-3 rounded-full bg-white/7 border border-white/12 text-xs font-bold">Mais rápida</button>
        <button type="button" onClick={() => feedback('adjust', 'mais realista', tune(0.9, 0.75))} className="min-h-[42px] px-3 rounded-full bg-white/7 border border-white/12 text-xs font-bold">Mais realista</button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Layout da gamepad">
        <span className="text-[11px] font-bold text-zinc-300 flex items-center gap-1"><Gamepad2 className="w-4 h-4" /> Gamepad:</span>
        {([['xbox', 'Xbox A/B/X/Y'], ['playstation', 'PlayStation ✕○□△'], ['switch-pro', 'Switch Pro']] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={layout === id}
            onClick={() => { onUpdate(executeSceneCommand(project, { type: 'set-game-config', patch: { gamepadLayout: id } }, { source: 'studio', snapshotBefore: true }).project); onNotice(`🎮 Gamepad ${label} aplicada via CommandBus — liga por Bluetooth/USB e prime um botão no preview.`); }}
            className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${layout === id ? 'bg-fuchsia-400 text-fuchsia-950 border-fuchsia-300' : 'bg-white/7 border-white/12'}`}>{label}</button>
        ))}
      </div>
      <details className="rounded-xl bg-black/25 border border-white/8 p-2.5">
        <summary className="text-[11px] font-black cursor-pointer">📚 Onde buscar personagens/assets grátis (datasets/fontes)</summary>
        <ul className="mt-2 space-y-1.5">
          {GAME_DATASET_SOURCES.map((s) => (
            <li key={s.name} className="text-[11px] leading-relaxed text-zinc-400">
              <a href={s.url} target="_blank" rel="noreferrer" className="font-black text-fuchsia-200 underline">{s.name}</a>
              {' '}· {s.kind} · <b className="text-zinc-200">{s.license}</b><br />{s.note}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] text-zinc-500">Descarrega o .glb e importa acima. Só licenças permitidas; atribuição guardada quando exigida. Pelo chat: /datasets jogos · /gamestudio.</p>
      </details>
      <div className="rounded-xl bg-amber-400/[.06] border border-amber-300/25 p-2.5" aria-label="Ideias seguintes para este jogo">
        <p className="text-[11px] font-black text-amber-100">💡 Ideias a seguir para este jogo</p>
        <ul className="mt-1.5 space-y-1.5">
          {buildGameIdeas(project, undefined, 4).ideas.map((idea) => (
            <li key={idea.command} className="text-[11px] leading-relaxed text-zinc-400">
              <b className="text-zinc-200">{idea.title}</b> — {idea.why}<br />
              <span className="text-amber-200">No chat: “{idea.command}”</span>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-[10px] text-zinc-500">Ou diz <b>/ideias</b> no chat e toca numa sugestão para executar já.</p>
      </div>
      <div className="rounded-xl bg-cyan-400/[.06] border border-cyan-300/25 p-2.5" aria-label="Modelação por código estilo Sculta">
        <p className="text-[11px] font-black text-cyan-100">🧱 Modelação por código (estilo Sculta)</p>
        <p className="mt-1 text-[10px] leading-relaxed text-zinc-400">Escreve comandos curtos e a cena constrói-se já — sem GPU. Formas: cubo, esfera, cilindro, cone, torus, capsula, plano. Ex.: <code>cubo Caixa size=2,1,1 pos=0,1,0 cor=azul repeat=3 step=2.2,0,0</code>. No chat: “modela um foguete por código”.</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {Object.entries(MODELING_PRESETS).map(([id, preset]) => (
            <button key={id} type="button" onClick={() => setModelCode(preset.code)}
              className="min-h-[40px] px-3 rounded-full bg-white/7 border border-white/12 text-[11px] font-black">{preset.label}</button>
          ))}
        </div>
        <textarea value={modelCode} onChange={(e) => setModelCode(e.target.value)} rows={5} spellCheck={false}
          aria-label="Código de modelação 3D"
          className="mt-2 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-[11px] font-mono leading-relaxed outline-none focus:border-cyan-300/60" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" className="min-h-[44px] px-3 rounded-xl bg-cyan-300 text-cyan-950 text-xs font-black"
            onClick={() => {
              const applied = applyModelingToProject(project, modelCode);
              if (applied.result.objects.length) onUpdate(executeSceneCommand(project, { type: 'replace-project', project: applied.project, label: 'Modelação por código' }, { source: 'studio', snapshotBefore: true }).project);
              onNotice(applied.message.replace(/\n/g, ' · '));
            }}>▶ Executar código na cena</button>
          <button type="button" className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black"
            onClick={() => { setModelCode(sceneToModelingCode(project) || MODELING_PRESETS.casa.code); onNotice('🧱 Código da cena atual carregado no editor — edita e executa para reconstruir.'); }}>↩ Código da cena</button>
          <button type="button" className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black"
            onClick={() => { downloadStudio3D('space-memory-modelacao.txt', modelCode, 'text/plain'); onNotice('🧱 Código de modelação exportado (.txt reutilizável).'); }}>⬇ Exportar código</button>
        </div>
        <details className="mt-2">
          <summary className="text-[11px] font-black cursor-pointer text-zinc-300">💥 Efeitos especiais + 🎵 música livre comercial</summary>
          <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-400 whitespace-pre-line">{GAME_EFFECTS_HELP}</p>
          <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-400">🎵 Música grátis comercial/jogos: Openverse CC0/CC BY dentro da app (chat “mete música de aventura no jogo”, /fontes-musica para Kevin MacLeod CC BY, Pixabay, Uppbeat, Kenney CC0, BandLab para criar e importar).</p>
        </details>
      </div>
      <p className="text-[10px] leading-relaxed text-zinc-500">Motor Three.js HD (v208): GLB original com texturas PBR, skinning e clips de animação reais no viewport; a malha leve fica só como reserva para preview/export. Modelos antigos sem original guardado precisam de reimportar uma vez.</p>
    </section>
  );
}
