// ponte-stablediffusion-fr-v404 — reserva manual honesta.
// Verificado 2026-12-17: POST /api2/jobs/txt2img-public existe, mas sem
// CORS e exige Referer do próprio site (403 de outra origem); o browser
// não pode falsificar Referer e não contornamos com proxy. O site suporta
// ?prompt= para preencher o prompt: abre, a pessoa toca Generate lá,
// descarrega e importa. Limites deles: 2/min, 42/h, 1000/dia/visitante;
// SD1.5 20 passos Euler a 512px, CreativeML OpenRAIL-M, sem conta.
export const SD_FR_BRIDGE_V404 = {
  base: 'https://stablediffusion.fr/webui',
  model: 'Stable Diffusion 1.5 · 20 passos · Euler a · 512px',
  licence: 'CreativeML OpenRAIL-M',
  limits: '2/min · 42/h · até 1000/dia por visitante (GPU partilhada, pode pausar)',
  note: 'Ponte manual: abre com o prompt preenchido; toca Generate lá e importa a imagem. Não volta sozinha — o site bloqueia pedidos de outra origem (sem CORS).',
} as const;
export function sdFrPromptUrl(prompt: string): string {
  return `${SD_FR_BRIDGE_V404.base}?prompt=${encodeURIComponent(prompt.replace(/\s+/g, ' ').trim().slice(0, 1000))}`;
}
export function validateSdFrBridgeV404(): boolean {
  return sdFrPromptUrl('orange cat').endsWith('?prompt=orange%20cat')
    && SD_FR_BRIDGE_V404.licence.includes('OpenRAIL-M')
    && /Não volta sozinha/.test(SD_FR_BRIDGE_V404.note);
}
