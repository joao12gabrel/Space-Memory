// v385 SD integrado chat+Imagens (ideia adaptada de stablediffusion.fr/webui,
// analisado 2026-12-17 a pedido do Joao — sem copiar site nem código):
// prompt em inglês, negativo, 3 formatos, CFG, seed, SD1.5 · 20 passos
// · Euler a. A diferença honesta: lá a GPU é deles e volta em segundos;
// aqui gera na GPU aberta do Joao (Kaggle/Colab) e volta pelo recetor
// Render para a Biblioteca/Galeria. Licenças: SD1.5 = CreativeML OpenRAIL-M
// (uso livre com restrições de uso responsável; saídas podem ser usadas,
// mas não é Apache/MIT), diffusers = Apache-2.0, o nosso código = nosso.
export const imageStudioSdVersion = 'estudio-imagem-sd-v385';
export const SD_MODEL = { id: 'sd15', name: 'Stable Diffusion 1.5', steps: 20, sampler: 'Euler a',
  licence: 'CreativeML OpenRAIL-M (uso responsável; não é Apache/MIT)', library: 'diffusers (Apache-2.0)' } as const;
export const SD_FORMATS = [
  { id: 'quadrado', label: 'Quadrado 512×512', width: 512, height: 512 },
  { id: 'retrato', label: 'Retrato 512×768', width: 512, height: 768 },
  { id: 'paisagem', label: 'Paisagem 768×512', width: 768, height: 512 },
] as const;
export type SdFormatId = typeof SD_FORMATS[number]['id'];
export const sdFormat = (id: string) => SD_FORMATS.find((f) => f.id === id) || SD_FORMATS[0];
export const SD_NEGATIVE_DEFAULT = 'blurry, deformed hands, watermark, low quality, distorted';
export interface SdImageRequest {
  id: string; prompt: string; negative: string; format: SdFormatId;
  cfg: number; seed: number; status: 'fila' | 'enviado' | 'pronto'; createdAt: number;
}
export const clampCfg = (v: number) => Math.min(15, Math.max(1, Math.round((Number(v) || 5) * 2) / 2));
export const normalizeSeed = (v: number) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) && n >= -1 ? Math.min(n, 2147483647) : -1; };
const KEY = 'sm_sd_image_requests_v385';
export function loadSdRequests(): SdImageRequest[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.slice(0, 40) : []; } catch { return []; }
}
export function saveSdRequests(r: SdImageRequest[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(r.slice(0, 40))); return true; } catch { return false; }
}
export function createSdRequest(p: { prompt: string; negative?: string; format?: string; cfg?: number; seed?: number }): SdImageRequest {
  return { id: `img_sd_${Date.now()}`, prompt: p.prompt.trim().slice(0, 500),
    negative: (p.negative ?? autoNegativeFor(p.prompt)).slice(0, 300), format: sdFormat(p.format || 'quadrado').id,
    cfg: clampCfg(p.cfg ?? 5), seed: normalizeSeed(p.seed ?? -1), status: 'fila', createdAt: Date.now() };
}
/** Notebook próprio (Kaggle/Colab): SD1.5 via diffusers, Euler a, 20
 *  passos, seed reproduzível, envia PNG raw para /image/inbox com token
 *  getpass (nunca dentro do notebook). */
export function sdImageNotebook(req: SdImageRequest, serverUrl = ''): string {
  const f = sdFormat(req.format);
  const server = /^https:\/\//.test(serverUrl.trim()) ? serverUrl.trim().replace(/\/$/, '') : '';
  const qs = new URLSearchParams({ requestId: req.id, title: req.prompt.slice(0, 80), prompt: req.prompt.slice(0, 400),
    model: 'sd15', format: req.format, cfg: String(req.cfg), seed: String(req.seed) });
  const cells = [
    '# 🎨 Space Memory — Estúdio de Imagem SD (v385)\n# SD1.5 (CreativeML OpenRAIL-M) via diffusers (Apache-2.0). GPU grátis ligada + Internet on.',
    '!pip -q install -U diffusers transformers accelerate',
    ['import json, torch',
     `PEDIDO = json.loads(${JSON.stringify(JSON.stringify({ prompt: req.prompt, negative: req.negative, width: f.width, height: f.height, cfg: req.cfg, seed: req.seed, steps: 20, sampler: 'Euler a' }))})`,
     'print(PEDIDO)',
     'print("GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "SEM GPU — ativa a GPU grátis nas definições")'].join('\n'),
    ['import time, random',
     'from diffusers import StableDiffusionPipeline, EulerAncestralDiscreteScheduler',
     'pipe = StableDiffusionPipeline.from_pretrained("stable-diffusion-v1-5/stable-diffusion-v1-5", torch_dtype=torch.float16)',
     'pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(pipe.scheduler.config)  # Euler a',
     'pipe = pipe.to("cuda")',
     'seed = PEDIDO["seed"] if PEDIDO["seed"] >= 0 else random.randint(0, 2147483647)',
     'print("SEED usada:", seed, "(guarda-a para repetir/refinar)")',
     'inicio = time.time()',
     'img = pipe(prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negative"], width=PEDIDO["width"], height=PEDIDO["height"], num_inference_steps=20, guidance_scale=PEDIDO["cfg"], generator=torch.Generator("cuda").manual_seed(seed)).images[0]',
     'print("GERAÇÃO segundos:", round(time.time() - inicio, 1))',
     'img.save("imagem.png")',
     'print("imagem.png pronta")'].join('\n'),
    ['# Enviar para a app (caixa do servidor Render, grátis) — token escondido',
     'import getpass, urllib.request, urllib.error, os',
     `SERVIDOR = ${JSON.stringify(server)}`,
     `PEDIDO_QS = ${JSON.stringify(qs.toString())}`,
     'if not os.path.exists("imagem.png"):',
     '    print("Sem imagem.png — a geração falhou antes.")',
     'elif not SERVIDOR:',
     '    print("Recetor não configurado: descarrega imagem.png e importa na Galeria.")',
     'else:',
     '    token = getpass.getpass("Token do recetor (o mesmo das Definições; escondido): ").strip()',
     '    dados = open("imagem.png","rb").read()',
     '    pedido = urllib.request.Request(SERVIDOR + "/image/inbox?" + PEDIDO_QS, data=dados, method="POST", headers={"X-Space-Token": token, "Content-Type": "image/png"})',
     '    try:',
     '        with urllib.request.urlopen(pedido, timeout=120) as r:',
     '            print("ENVIADO para a caixa do servidor:", r.status, "— abre Imagens e a imagem entra na Galeria.")',
     '    except urllib.error.HTTPError as e:',
     '        print("TOKEN RECUSADO (401): copia outra vez sem espaços e corre só esta célula." if e.code == 401 else f"Servidor recusou: {e.code} — importa imagem.png à mão.")'].join('\n'),
  ];
  return JSON.stringify({ cells: cells.map((s) => ({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: s.split('\n').map((l) => l + '\n') })),
    metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } }, nbformat: 4, nbformat_minor: 5 }, null, 1);
}
/** Chat: só pedidos explícitos SD/estúdio — não rouba a pesquisa de
 *  referências licenciadas nem a conversa normal. */
export function parseChatSdRequest(text: string): { prompt: string; format: SdFormatId } | null {
  const t = text.trim();
  if (!/(stable diffusion|\bSD1\.5\b|est[úu]dio (de )?imagem|gera(r)? (uma )?imagem (no|com|pelo) (SD|stable))/i.test(t)) return null;
  if (/^(o que|como|porqu[eê]|quando|qual)/i.test(t)) return null;
  const format: SdFormatId = /retrato|vertical|9:16/i.test(t) ? 'retrato' : /paisagem|horizontal|16:9/i.test(t) ? 'paisagem' : 'quadrado';
  const prompt = t.replace(/^(por favor[, ]*)?(cria|criar|faz|fazer|gera|gerar|quero|queria)\s+/i, '')
    .replace(/^(uma\s+)?imagem\s+(no|com|pelo|em)\s+(stable diffusion|SD1\.5|SD|est[úu]dio( de imagem)?)\s*(de|com|:)?\s*/i, '')
    .replace(/\b(stable diffusion|SD1\.5|retrato|paisagem|quadrado|vertical|horizontal)\b/gi, '')
    .replace(/\s{2,}/g, ' ').replace(/^[\s:,-]+|[\s,]+$/g, '').trim();
  return prompt ? { prompt: prompt.slice(0, 500), format } : null;
}
export function sdChatReply(req: SdImageRequest): string {
  return [`🎨 **Pedido SD criado** nas Imagens/Galeria existentes (sem área nova).`,
    `${sdFormat(req.format).label} · CFG ${req.cfg} · seed ${req.seed} · SD1.5 · 20 passos · Euler a`,
    `Prompt EN: “${req.prompt}”`,
    `Negativo automático (editável nas Imagens): “${req.negative}”`,
    `⏳ **Ainda não gerado** — aqui não há GPU deles: gera na tua GPU aberta (Kaggle/Colab) com o notebook pronto e volta pelo recetor para a Galeria.`].join('\n');
}
export function validateImageStudioSd(): boolean {
  const req = createSdRequest({ prompt: 'a red tram in Lisbon, golden light', format: 'retrato', cfg: 5, seed: -1 });
  const nb = sdImageNotebook(req, 'https://space-memory-api.onrender.com');
  const chat = parseChatSdRequest('gera uma imagem no SD de um gato astronauta, retrato');
  return imageStudioSdVersion.includes('v385') && SD_FORMATS.length === 3
    && sdFormat('paisagem').width === 768 && clampCfg(99) === 15 && normalizeSeed(-5) === -1
    && nb.includes('EulerAncestralDiscreteScheduler') && nb.includes('num_inference_steps=20')
    && nb.includes('/image/inbox?') && nb.includes('getpass') && !/smp_[a-z0-9]/i.test(nb)
    && JSON.parse(nb).cells.length === 5
    && chat?.format === 'retrato' && !!chat.prompt.includes('gato astronauta')
    && parseChatSdRequest('o que é stable diffusion?') === null
    && parseChatSdRequest('procura imagens de gatos') === null
    && sdChatReply(req).includes('Ainda não gerado') && SD_MODEL.licence.includes('OpenRAIL');
}

/** v386 português natural → EN: a pessoa escreve como fala; a IA
 *  traduz/melhorar e cria o negativo automático editável por pedido.
 *  Simples para inexperientes: um toque, tudo editável depois. */
export const sdPromptPtVersion = 'sd-prompt-pt-en-v386';
export const SD_IMPROVE_SYSTEM = 'Transformas pedidos de imagem em português natural num prompt Stable Diffusion em inglês. Mantém exatamente o sujeito/ideia da pessoa, sem inventar outra cena. Acrescenta só o que falta: estilo, luz, composição, qualidade. Cria também um negative prompt em inglês à medida deste pedido (o que evitar nesta imagem). Responde SÓ JSON válido: {"prompt":"...","negative":"..."} sem explicações.';
export function autoNegativeFor(promptPt: string): string {
  const t = promptPt.toLowerCase();
  const parts = ['blurry', 'low quality', 'distorted', 'watermark', 'text', 'logo'];
  if (/pessoa|homem|mulher|criança|crianca|rosto|mão|mao|retrato|gente/.test(t)) parts.push('deformed hands', 'extra fingers', 'bad anatomy', 'deformed face');
  if (/animal|gato|cão|cao|cavalo|pássaro|passaro/.test(t)) parts.push('extra legs', 'deformed paws', 'bad anatomy');
  if (/carro|mota|comboio|elétrico|eletrico|avião|aviao/.test(t)) parts.push('deformed wheels', 'warped vehicle', 'extra wheels');
  if (/casa|edifício|edificio|cidade|rua|ponte/.test(t)) parts.push('warped architecture', 'crooked lines', 'deformed building');
  return Array.from(new Set(parts)).join(', ');
}
export function parseSdImproved(raw: string, originalPt: string): { prompt: string; negative: string } {
  const fallback = { prompt: originalPt.trim().slice(0, 500), negative: autoNegativeFor(originalPt) };
  try {
    const m = raw.match(/\{[\s\S]*\}/); if (!m) return fallback;
    const j = JSON.parse(m[0]) as { prompt?: unknown; negative?: unknown };
    const prompt = String(j.prompt || '').trim().slice(0, 500);
    const negative = String(j.negative || '').trim().slice(0, 300);
    return prompt ? { prompt, negative: negative || fallback.negative } : fallback;
  } catch { return fallback; }
}
export function validateSdPromptPt(): boolean {
  const a = parseSdImproved('{"prompt":"a cat astronaut on the moon, golden light, photorealistic","negative":"blurry, extra legs, watermark"}', 'um gato astronauta na lua');
  const b = parseSdImproved('lixo', 'uma mulher a sorrir na rua');
  return sdPromptPtVersion.includes('v386') && a.prompt.includes('cat astronaut') && a.negative.includes('extra legs')
    && b.negative.includes('deformed hands') && autoNegativeFor('um carro vermelho').includes('deformed wheels')
    && SD_IMPROVE_SYSTEM.includes('português natural') && SD_IMPROVE_SYSTEM.includes('JSON');
}
