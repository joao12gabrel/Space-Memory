// ai-sandbox-compilar-testar-v198: sandbox própria da IA dentro da app.
// Compila (parse) -> executa isolado (iframe sandbox, sem app/chaves/rede
// da página) -> simula entradas -> devolve config validada para atualizar
// o painel do jogo. Nunca executa código no contexto da app.
import { normText } from './chatGalleryTasks';
import { buildWorldCode, normalizeWorld3D } from './terrain3d';
import { DEFAULT_GAME3D, type Studio3DProject } from './studio3d';
import { validateGamePhysics } from './physics3d';
import { scanGameCode } from './gameCodeGuard'; // guarda-codigo-jogo-malicioso-v243

export const aiSandboxVersion = 'ai-sandbox-compilar-testar-v198 guarda-codigo-jogo-malicioso-v243 linguagem-confinada-cena-v294'; // v294 sombras completas + strict (this não escapa)
export const PENDING_GLB_KEY = 'sm_pending_glb_v198';

export interface SandboxStep { label: string; ok: boolean; detail: string }
export interface SandboxResult {
  ok: boolean; steps: SandboxStep[]; logs: string[];
  config: Record<string, unknown>; applied: string[];
}

export function parseSandboxCommand(text: string): { code?: string } | null {
  const t = normText(text || '');
  if (/^\/?feedback\b/.test(t)) return null; // v284 feedback nunca sandbox/codigo
  const fence = (text || '').match(/```(?:js|javascript)?\s*\n([\s\S]*?)```/i);
  if (/^\/(sandbox|compilar|testarjogo)\b/.test(t)) return { code: fence?.[1] };
  if (/\b(compila|compilar|testa|testar|executa|executar|corre|correr)\b[^.?!]{0,40}\b(codigo|jogo|sandbox|app)\b/.test(t) && /\b(sandbox|compil|testa|executa|corre)\b/.test(t)) return { code: fence?.[1] };
  if (/\bsandbox\b/.test(t) && /\b(jogo|codigo|compil|test)/.test(t)) return { code: fence?.[1] };
  return null;
}

const num = (v: unknown, a: number, b: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : undefined;

/** Aplica só config validada (números limitados) ao projeto do jogo. */
export function applySandboxConfig(project: Studio3DProject, config: Record<string, unknown>): { project: Studio3DProject; applied: string[] } {
  const applied: string[] = [];
  const game = { ...DEFAULT_GAME3D, ...(project.game || {}) };
  const fields: Array<[string, keyof typeof game, number, number, string]> = [
    ['gravity', 'gravity', 1, 40, 'gravidade'], ['gravidade', 'gravity', 1, 40, 'gravidade'],
    ['moveSpeed', 'moveSpeed', 0.5, 12, 'velocidade'], ['velocidade', 'moveSpeed', 0.5, 12, 'velocidade'],
    ['jumpPower', 'jumpPower', 1, 16, 'salto'], ['salto', 'jumpPower', 1, 16, 'salto'],
    ['enemySpeed', 'enemySpeed', 0, 8, 'inimigo'], ['lives', 'lives', 1, 99, 'vidas'], ['vidas', 'lives', 1, 99, 'vidas'],
    ['scoreTarget', 'scoreTarget', 1, 9999, 'pontos'], ['pontos', 'scoreTarget', 1, 9999, 'pontos'],
  ];
  for (const [key, field, a, b, label] of fields) {
    const v = num(config[key], a, b);
    if (v !== undefined) { (game as any)[field] = field === 'lives' || field === 'scoreTarget' ? Math.round(v) : v; applied.push(`${label}=${(game as any)[field]}`); }
  }
  if (typeof config.objective === 'string' && config.objective.trim()) { game.objective = config.objective.trim().slice(0, 120); applied.push('objetivo'); }
  let world = normalizeWorld3D(project.world);
  const w = (config.world && typeof config.world === 'object') ? config.world as Record<string, unknown> : config;
  const size = num(w.size ?? w.tamanho, 16, 96);
  if (size !== undefined) { world = normalizeWorld3D({ ...world, enabled: true, size: Math.round(size) }); applied.push(`mundo ${world.size}×${world.size}`); }
  if (w.mode === 'endless' || w.infinito === true) { world = normalizeWorld3D({ ...world, enabled: true, mode: 'endless' }); applied.push('mundo infinito'); }
  return { project: { ...project, game, world, updatedAt: Date.now() }, applied };
}

export function compileGameCode(code: string): { ok: boolean; detail: string } {
  // v242 sem eval na pagina: parse real acontece no Worker isolado.
  if (!code.trim()) return { ok: false, detail: 'codigo vazio' };
  if (code.length > 60000) return { ok: false, detail: 'codigo demasiado grande' };
  return { ok: true, detail: 'pronto para parse/execucao no Worker isolado (sem eval)' };
}

// v207: Worker terminável — um while(true) no iframe antigo bloqueava a
// thread principal e o timeout nunca disparava. Worker pode ser morto.
function runIsolated(code: string, project: Studio3DProject): Promise<{ ok: boolean; detail: string; logs: string[]; config: Record<string, unknown>; simulated: boolean }> {
  return new Promise((resolve) => {
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
      resolve({ ok: false, detail: 'Worker indisponível neste browser — código não executado (não fingido)', logs: [], config: {}, simulated: false });
      return;
    }
    const world = normalizeWorld3D(project.world);
    const game = { ...DEFAULT_GAME3D, ...(project.game || {}) };
    const workerSrc = `
      var logs = [];
      var fakeConsole = { log: function(){ if (logs.length < 24) logs.push([].slice.call(arguments).join(' ').slice(0,180)); } };
      function assert(c, m){ if (!c) throw new Error('assert falhou: ' + (m || '')); logs.push('assert \u2713 ' + (m || '')); }
      onmessage = function(ev){
        var d = ev.data;
        try {
          var world = d.world, game = d.game;
          var player = { x:0, y:0, z:0, lives:game.lives, score:0, speed:game.moveSpeed };
          var fn = function(world,player,game,assert,console,fetch,XMLHttpRequest,WebSocket,EventSource,sendBeacon,importScripts,Worker,SharedWorker,BroadcastChannel,RTCPeerConnection,eval,Function,setTimeout,setInterval,requestAnimationFrame,queueMicrotask,localStorage,sessionStorage,indexedDB,document,window,navigator,location,history,parent,top,opener,postMessage,self,globalThis,caches,crypto,Notification,Blob,URL,OffscreenCanvas,createImageBitmap,AudioContext,atob,btoa,TextDecoder){ 'use strict'; ${code}
;return (typeof config!=="undefined"?config:(typeof gameConfig!=="undefined"?gameConfig:(typeof update!=="undefined"?{update:update}:null))); };
          var returned = fn(world, player, game, assert, fakeConsole);
          var config = (returned && typeof returned === 'object') ? returned : {};
          var simulated = false;
          // Simulação REAL só se o código expuser update/step: 180 passos com
          // entradas variadas, estado tem de ficar finito e dentro do mundo.
          var stepFn = typeof config.update === 'function' ? config.update
            : typeof config.step === 'function' ? config.step
            : typeof game.update === 'function' ? game.update : null;
          if (stepFn) {
            var inputs = [{right:true},{right:true,jump:true},{left:true},{up:true},{down:true,crouch:true},{}];
            for (var i = 0; i < 180; i++) stepFn(player, inputs[i % inputs.length], 1/60, world, game);
            if (![player.x, player.y, player.z].every(isFinite)) throw new Error('simulação: posição do jogador ficou NaN/infinita');
            if (Math.abs(player.x) > world.size && world.mode !== 'endless') throw new Error('simulação: jogador saiu do mundo (x=' + player.x.toFixed(1) + ')');
            simulated = true;
            logs.push('simulação update() 180 passos \u2713 jogador em (' + player.x.toFixed(1) + ',' + player.y.toFixed(1) + ',' + player.z.toFixed(1) + ')');
          }
          var clean = {};
          ['gravity','moveSpeed','jumpPower','enemySpeed','lives','scoreTarget','objective'].forEach(function(k){
            if (config[k] !== undefined && typeof config[k] !== 'function') clean[k] = config[k];
            else if (game[k] !== undefined && game[k] !== d.game[k]) clean[k] = game[k];
          });
          if (config.world && typeof config.world === 'object') clean.world = config.world;
          else if (world.size !== d.world.size || world.mode !== d.world.mode) clean.world = { size: world.size, mode: world.mode };
          postMessage({ ok:true, simulated:simulated,
            detail: simulated ? 'executou + simulou update() 180 passos sem erros'
              : 'executou sem erros (sem update() exposto: simulação de entradas não aplicável — não fingida)',
            logs: logs, config: clean });
        } catch (e) {
          postMessage({ ok:false, simulated:false, detail:String(e && e.message || e).slice(0,300), logs: logs, config:{} });
        }
      };`;
    let worker: Worker | null = null;
    let url = '';
    let settled = false;
    const finish = (r: { ok: boolean; detail: string; logs: string[]; config: Record<string, unknown>; simulated: boolean }) => {
      if (settled) return; settled = true;
      try { worker?.terminate(); } catch { /* já morto */ }
      if (url) URL.revokeObjectURL(url);
      resolve(r);
    };
    try {
      url = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (e) {
      finish({ ok: false, detail: `Não consegui criar sandbox Worker: ${String((e as Error)?.message || e)}`, logs: [], config: {}, simulated: false });
      return;
    }
    worker.onmessage = (ev: MessageEvent) => {
      const d = ev.data as any;
      finish({ ok: !!d?.ok, detail: String(d?.detail || ''), logs: Array.isArray(d?.logs) ? d.logs.map(String).slice(0, 12) : [],
        config: d?.config && typeof d.config === 'object' ? d.config : {}, simulated: !!d?.simulated });
    };
    worker.onerror = (ev) => finish({ ok: false, detail: `Erro na sandbox: ${String((ev as ErrorEvent).message || 'desconhecido').slice(0, 240)}`, logs: [], config: {}, simulated: false });
    const timer = setTimeout(() => finish({ ok: false, detail: 'sandbox excedeu 5s e foi terminada (loop infinito? timeout não é sucesso)', logs: [], config: {}, simulated: false }), 5000);
    void timer;
    worker.postMessage({ code, world, game });
  });
}

export async function compileTestAndUpdate(project: Studio3DProject, codeInput?: string): Promise<{ result: SandboxResult; project: Studio3DProject }> {
  const code = (codeInput && codeInput.trim()) ? codeInput : buildWorldCode(project.world);
  const steps: SandboxStep[] = [];
  const guard = scanGameCode(code);
  steps.push({ label: 'Guarda anti-malicioso (so regras/API do jogo)', ok: guard.ok, detail: guard.detail });
  if (!guard.ok) return { result: { ok: false, steps, logs: [], config: {}, applied: [] }, project };
  const compiled = compileGameCode(code);
  steps.push({ label: 'Compilar (parse JavaScript)', ok: compiled.ok, detail: compiled.detail });
  if (!compiled.ok) return { result: { ok: false, steps, logs: [], config: {}, applied: [] }, project };
  const run = await runIsolated(code, project);
  steps.push({ label: 'Executar em sandbox isolada', ok: run.ok, detail: run.detail });
  steps.push({ label: 'Simular entradas (update 180 passos)', ok: run.ok, detail: !run.ok ? 'não simulado — corrige o erro acima'
    : run.simulated ? 'update() respondeu a entradas e o jogador ficou finito/dentro do mundo'
    : 'sem update() exposto pelo código — execução validada, simulação não fingida (expõe const config={update(player,input,dt){…}} para simular)' });
  if (!run.ok) return { result: { ok: false, steps, logs: run.logs, config: {}, applied: [] }, project };
  const { project: next, applied } = applySandboxConfig(project, run.config);
  const phys = validateGamePhysics(next);
  steps.push({ label: 'Validar física do projeto resultante', ok: phys.ok, detail: phys.checks.filter((c) => !c.ok).map((c) => c.name).join(', ') || 'queda/salto/parede/limites/spawn verificados' });
  if (!phys.ok) return { result: { ok: false, steps, logs: run.logs, config: run.config, applied: [] }, project };
  steps.push({ label: 'Atualizar painel do jogo', ok: true, detail: applied.length ? applied.join(' · ') : 'sem alterações de config — jogo validado como está' });
  return { result: { ok: true, steps, logs: run.logs, config: run.config, applied }, project: next };
}

export function sandboxReport(result: SandboxResult): string {
  return [
    result.ok ? '🧪 **Sandbox da IA: compilou, testou e atualizou o jogo** (ai-sandbox-compilar-testar-v198)' : '⚠️ **Sandbox da IA: o código falhou — jogo NÃO foi alterado**',
    ...result.steps.map((s, i) => `${s.ok ? '✓' : '✗'} Passo ${i + 1} · ${s.label} — ${s.detail}`),
    ...(result.logs.length ? [`Registos: ${result.logs.slice(0, 5).join(' · ')}`] : []),
    result.ok ? 'Diz “pré-visualizar jogo” para veres a correr, ou cola código ```js … ``` com `const config={gravity:10,moveSpeed:4}` e diz “compila e testa o jogo”.' : 'Corrige o erro e volta a dizer “compila e testa o jogo”.',
  ].join('\n');
}
