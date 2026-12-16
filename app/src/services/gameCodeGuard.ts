// guarda-codigo-jogo-malicioso-v243: codigo de jogo so pode usar a API do
// jogo (world/player/game/assert/console) e regras allowlist. Rede, storage,
// DOM, eval dinamico, workers, navegacao e ofuscacao sao bloqueados ANTES
// de executar; a sandbox Worker terminavel e a segunda barreira.
export const gameCodeGuardVersion = 'guarda-codigo-jogo-malicioso-v243 linguagem-confinada-cena-v294'; // v294 fecho de buracos (caches/crypto/Blob/URL/protótipos)
export const GAME_CODE_GUARD_KNOWLEDGE = 'GUARDA CODIGO JOGO v243: codigo/regras do jogo so usam API do jogo e gatilhos/acoes allowlist; fetch/XHR/WebSocket/importScripts/eval/Function/storage/DOM/navegacao/workers e ofuscacao sao detetados e bloqueados antes da sandbox, sem aplicar nada nem afetar servidor/maquina/outras pessoas.';
export interface GameCodeGuardResult { ok: boolean; blocked: string[]; detail: string }

const BLOCKED: Array<[RegExp, string]> = [
  [/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|Worker|SharedWorker|BroadcastChannel|RTCPeerConnection)\b/, 'rede/worker'],
  [/\b(eval|Function|setTimeout|setInterval|requestAnimationFrame|queueMicrotask)\b/, 'execucao dinamica/timers'],
  [/\b(localStorage|sessionStorage|indexedDB|document|window|navigator|location|history|parent|top|opener|postMessage|self|globalThis)\b/, 'DOM/storage/navegacao'],
  [/\b(constructor|__proto__|prototype|Reflect|Proxy|import|require|process|Deno|Bun|getPrototypeOf|setPrototypeOf|defineProperty|__defineGetter__|__defineSetter__)\b/, 'escape de sandbox'],
  [/\b(caches|crypto|Notification|Blob|URL|OffscreenCanvas|ImageBitmap|createImageBitmap|AudioContext|webkitAudioContext|SpeechSynthesis|clipboard|geolocation|mediaDevices|serviceWorker|PushManager|RTCDataChannel)\b/, 'API do browser fora da cena'], // v294
  [/\b(atob|btoa|TextDecoder|decodeURIComponent|unescape|fromCharCode)\b/, 'descodificacao/ofuscacao'],
  [/https?:\/\/|wss?:\/\/|data:text\/html|javascript:/i, 'URL externa'],
  [/\\u[0-9a-f]{4}|\\x[0-9a-f]{2}/i, 'escape ofuscado'],
  [/\[\s*['"`][^'"`]{1,40}['"`]\s*\]/, 'acesso por string'],
  [/['"`][^'"`]{1,20}['"`]\s*\+/, 'concatenacao de strings'],
  [/<\s*(script|iframe|img|form|a)\b/i, 'HTML ativo'],
];
export function scanGameCode(code: string): GameCodeGuardResult {
  const src = String(code || '');
  const blocked: string[] = [];
  if (src.length > 60000) blocked.push('codigo demasiado grande');
  for (const [re, label] of BLOCKED) if (re.test(src) && !blocked.includes(label)) blocked.push(label);
  // Objetivo/mensagens nao podem carregar HTML/URL/segredo.
  if (/\b(api[_-]?key|token|password|secret|bearer)\b/i.test(src)) blocked.push('segredo no codigo');
  return { ok: blocked.length === 0, blocked, detail: blocked.length ? `bloqueado antes de executar: ${blocked.join(', ')} — jogo nao alterado` : 'so API do jogo/regras permitidas; sem rede/storage/DOM/eval' };
}
export function validateGameCodeGuard(): boolean {
  return scanGameCode('const config={gravity:10,update(player,input,dt){player.x+=input.right?dt:0}}').ok
    && !scanGameCode('fetch("https://evil.example")').ok
    && !scanGameCode('player["con"+"structor"]').ok
    && !scanGameCode('const x=\\u0066etch').ok
    && !scanGameCode('localStorage.getItem("k")').ok
    && !scanGameCode('caches.open("x")').ok // v294
    && !scanGameCode('Object.getPrototypeOf(player)').ok
    && !scanGameCode('new Blob(["x"])').ok
    && scanGameCode('const config={gravity:9.8,objective:"chegar à meta"}').ok;
}
