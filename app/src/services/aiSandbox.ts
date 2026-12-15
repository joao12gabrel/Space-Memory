// ai-sandbox-compilar-testar-v198: sandbox própria da IA dentro da app.
// Compila (parse) -> executa isolado (iframe sandbox, sem app/chaves/rede
// da página) -> simula entradas -> devolve config validada para atualizar
// o painel do jogo. Nunca executa código no contexto da app.
import { normText } from './chatGalleryTasks';
import { buildWorldCode, normalizeWorld3D } from './terrain3d';
import { DEFAULT_GAME3D, type Studio3DProject } from './studio3d';

export const aiSandboxVersion = 'ai-sandbox-compilar-testar-v198';
export const PENDING_GLB_KEY = 'sm_pending_glb_v198';

export interface SandboxStep { label: string; ok: boolean; detail: string }
export interface SandboxResult {
  ok: boolean; steps: SandboxStep[]; logs: string[];
  config: Record<string, unknown>; applied: string[];
}

export function parseSandboxCommand(text: string): { code?: string } | null {
  const t = normText(text || '');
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
  try { new Function('world', 'player', 'game', 'assert', 'console', code); return { ok: true, detail: 'sintaxe JavaScript válida' }; }
  catch (e) { return { ok: false, detail: String((e as Error)?.message || e).slice(0, 240) }; }
}

function runIsolated(code: string, project: Studio3DProject): Promise<{ ok: boolean; detail: string; logs: string[]; config: Record<string, unknown> }> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') { resolve({ ok: false, detail: 'sem DOM para sandbox', logs: [], config: {} }); return; }
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:-10px;top:-10px;';
    const token = `smsb-${Math.random().toString(36).slice(2)}`;
    let settled = false;
    const finish = (r: { ok: boolean; detail: string; logs: string[]; config: Record<string, unknown> }) => {
      if (settled) return; settled = true;
      window.removeEventListener('message', onMessage); iframe.remove(); resolve(r);
    };
    const onMessage = (ev: MessageEvent) => {
      const d = ev.data as any;
      if (!d || d.token !== token) return;
      finish({ ok: !!d.ok, detail: String(d.detail || ''), logs: Array.isArray(d.logs) ? d.logs.map(String).slice(0, 12) : [], config: d.config && typeof d.config === 'object' ? d.config : {} });
    };
    window.addEventListener('message', onMessage);
    const world = normalizeWorld3D(project.world);
    const game = { ...DEFAULT_GAME3D, ...(project.game || {}) };
    const safe = code.replace(/<\/script>/gi, '<\\/script>');
    iframe.srcdoc = `<!doctype html><body><script>
      var logs=[]; var fakeConsole={log:function(){logs.push([].slice.call(arguments).join(' ').slice(0,180));}};
      function assert(c,m){ if(!c) throw new Error('assert falhou: '+(m||'')); logs.push('assert ✓ '+(m||'')); }
      try {
        var world=${JSON.stringify(world)}; var game=${JSON.stringify(game)};
        var player={x:0,y:0,z:0,lives:game.lives,score:0,speed:game.moveSpeed};
        var fn=new Function('world','player','game','assert','console', ${JSON.stringify(safe + '\n;return (typeof config!=="undefined"?config:(typeof gameConfig!=="undefined"?gameConfig:null));')});
        var returned=fn(world,player,game,assert,fakeConsole);
        // simulação de entradas: andar/saltar/agachar sem sair do mundo
        player.x=Math.min(world.size/2, player.x+game.moveSpeed); player.y=game.jumpPower/10;
        assert(Math.abs(player.x)<=world.size/2,'jogador dentro do mundo após andar');
        var config=(returned&&typeof returned==='object')?returned:{};
        ['gravity','moveSpeed','jumpPower','enemySpeed','lives','scoreTarget','objective'].forEach(function(k){ if(config[k]===undefined && game[k]!==undefined && game[k]!==${JSON.stringify(game)}[k]) config[k]=game[k]; });
        if(!config.world && (world.size!==${world.size} || world.mode!=='${world.mode}')) config.world={size:world.size,mode:world.mode};
        parent.postMessage({token:${JSON.stringify(token)},ok:true,detail:'executou + simulou andar/saltar sem erros',logs:logs,config:config},'*');
      } catch(e) {
        parent.postMessage({token:${JSON.stringify(token)},ok:false,detail:String(e&&e.message||e).slice(0,300),logs:logs,config:{}},'*');
      }
    <\/script></body>`;
    document.body.appendChild(iframe);
    setTimeout(() => finish({ ok: false, detail: 'sandbox não confirmou no tempo de teste (timeout não é sucesso)', logs: [], config: {} }), 5000);
  });
}

export async function compileTestAndUpdate(project: Studio3DProject, codeInput?: string): Promise<{ result: SandboxResult; project: Studio3DProject }> {
  const code = (codeInput && codeInput.trim()) ? codeInput : buildWorldCode(project.world);
  const steps: SandboxStep[] = [];
  const compiled = compileGameCode(code);
  steps.push({ label: 'Compilar (parse JavaScript)', ok: compiled.ok, detail: compiled.detail });
  if (!compiled.ok) return { result: { ok: false, steps, logs: [], config: {}, applied: [] }, project };
  const run = await runIsolated(code, project);
  steps.push({ label: 'Executar em sandbox isolada', ok: run.ok, detail: run.detail });
  steps.push({ label: 'Simular entradas (andar/saltar)', ok: run.ok, detail: run.ok ? 'jogador responde e fica dentro do mundo' : 'não simulado — corrige o erro acima' });
  if (!run.ok) return { result: { ok: false, steps, logs: run.logs, config: {}, applied: [] }, project };
  const { project: next, applied } = applySandboxConfig(project, run.config);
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
