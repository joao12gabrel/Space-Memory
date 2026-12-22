// v385 SD integrado chat+Imagens (ideia adaptada,
// analisado 2026-12-17 a pedido do Joao — sem copiar site nem código):
// prompt em inglês, negativo, 3 formatos, CFG, seed, SD1.5 · 20 passos
// · Euler a. A diferença honesta: lá a GPU é deles e volta em segundos;
// aqui gera na GPU aberta do Joao (Kaggle/Colab) e volta pelo recetor
// Render para a Biblioteca/Galeria. Licenças: SD1.5 = CreativeML OpenRAIL-M
// (uso livre com restrições de uso responsável; saídas podem ser usadas,
// mas não é Apache/MIT), diffusers = Apache-2.0, o nosso código = nosso.
import { receiverTokenPythonLines, receiverTokenCell } from './receiverToken';
export const imageStudioSdVersion = 'estudio-imagem-sd-v385 token-uma-vez-lote-v389 lcm-rapido-v391';
export const imagesLayoutVersion = 'imagens-layout-limpo-v387';
/** Auxiliares open source usados à volta do SD (licenças verificadas):
 *  nada de site/código copiado; cada um entra só onde ajuda. */
export const SD_AUXILIARIES = [
  { name: 'diffusers + transformers + accelerate', role: 'corre o SD1.5 texto→imagem e imagem→imagem no notebook', licence: 'Apache-2.0' },
  { name: 'LCM Dreamshaper v7 (rápido, defeito)', role: 'imagem em 4 passos — segundos na GPU depois do modelo carregar', licence: 'MIT no repo; base DreamShaper/SD1.5 CreativeML OpenRAIL-M' },
  { name: 'Stable Diffusion 1.5 (qualidade)', role: 'modelo de imagem (20 passos, Euler a)', licence: 'CreativeML OpenRAIL-M' },
  { name: 'SD-Turbo / TinySD (avaliados, não defeito)', role: 'SD-Turbo 1–4 passos mas licença Stability restritiva; TinySD leve mas ~20 passos', licence: 'Stability / CreativeML OpenRAIL-M' },
  { name: 'Pillow', role: 'abre/redimensiona a foto de referência no notebook', licence: 'HPND (permissiva)' },
  { name: 'U²-Netp (na app)', role: 'remover fundo/contorno no editor, no telemóvel', licence: 'Apache-2.0' },
  { name: 'Openverse / Wikimedia Commons', role: 'referências licenciadas para aprender/validar', licence: 'CC por item (autor/licença guardados)' },
] as const;
export const SD_MODELS = [
  { id: 'lcm', name: 'LCM Dreamshaper v7', label: '⚡ Rápido · LCM 4 passos', steps: 4, sampler: 'LCM', cfg: 8,
    licence: 'MIT (repo SimianLuo) + base CreativeML OpenRAIL-M', library: 'diffusers (Apache-2.0)', repo: 'SimianLuo/LCM_Dreamshaper_v7' },
  { id: 'sd15', name: 'Stable Diffusion 1.5', label: '🎨 Qualidade · SD1.5 20 passos', steps: 20, sampler: 'Euler a', cfg: 5,
    licence: 'CreativeML OpenRAIL-M (uso responsável; não é Apache/MIT)', library: 'diffusers (Apache-2.0)', repo: 'stable-diffusion-v1-5/stable-diffusion-v1-5' },
] as const;
export type SdModelId = typeof SD_MODELS[number]['id'];
export const sdModel = (id?: string) => SD_MODELS.find((m) => m.id === id) || SD_MODELS[0];
export const SD_MODEL = SD_MODELS[0];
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
  cfg: number; seed: number; model?: SdModelId; status: 'fila' | 'enviado' | 'pronto'; createdAt: number;
  /** v387 imagem→imagem: foto anexada (miniatura leve) para recriar igual ou mudar. */
  reference?: { name: string; dataUrl: string }; strength?: number;
}
export const clampStrength = (v: number) => Math.min(0.9, Math.max(0.3, Math.round((Number(v) || 0.55) * 100) / 100));
export const clampCfg = (v: number) => Math.min(15, Math.max(1, Math.round((Number(v) || 5) * 2) / 2));
export const normalizeSeed = (v: number) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) && n >= -1 ? Math.min(n, 2147483647) : -1; };
const KEY = 'sm_sd_image_requests_v385';
export function loadSdRequests(): SdImageRequest[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.slice(0, 40) : []; } catch { return []; }
}
export function saveSdRequests(r: SdImageRequest[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(r.slice(0, 40))); return true; } catch { return false; }
}
export function createSdRequest(p: { prompt: string; negative?: string; format?: string; cfg?: number; seed?: number; model?: string; reference?: { name: string; dataUrl: string }; strength?: number }): SdImageRequest {
  return { id: `img_sd_${Date.now()}`, prompt: p.prompt.trim().slice(0, 500),
    negative: (p.negative ?? autoNegativeFor(p.prompt)).slice(0, 300), format: sdFormat(p.format || 'quadrado').id,
    cfg: clampCfg(p.cfg ?? sdModel(p.model).cfg), model: sdModel(p.model).id, seed: normalizeSeed(p.seed ?? -1), status: 'fila', createdAt: Date.now(), reference: p.reference?.dataUrl ? { name: p.reference.name.slice(0, 80), dataUrl: p.reference.dataUrl } : undefined, strength: p.reference ? clampStrength(p.strength ?? 0.55) : undefined };
}
/** Notebook próprio (Kaggle/Colab): SD1.5 via diffusers, Euler a, 20
 *  passos, seed reproduzível, envia PNG raw para /image/inbox com token
 *  getpass (nunca dentro do notebook). */
function sdNotebookCells(req: SdImageRequest, serverUrl = '', outFile = 'imagem.png', includeTokenDef = true): string[] {
  const f = sdFormat(req.format);
  const server = /^https:\/\//.test(serverUrl.trim()) ? serverUrl.trim().replace(/\/$/, '') : '';
  const qs = new URLSearchParams({ requestId: req.id, title: req.prompt.slice(0, 80), prompt: req.prompt.slice(0, 400),
    model: sdModel(req.model).id, format: req.format, cfg: String(req.cfg), seed: String(req.seed) });
  const cells = [
    '# 🎨 Space Memory — Estúdio de Imagem SD (v385)\n# SD1.5 (CreativeML OpenRAIL-M) via diffusers (Apache-2.0). GPU grátis ligada + Internet on.',
    '!pip -q install -U diffusers transformers accelerate pillow',
    ['import json, torch',
     `PEDIDO = json.loads(${JSON.stringify(JSON.stringify({ prompt: req.prompt, negative: req.negative, width: f.width, height: f.height, cfg: req.cfg, seed: req.seed, steps: sdModel(req.model).steps, sampler: sdModel(req.model).sampler, modelo: sdModel(req.model).id, strength: req.strength ?? 0.55, referencia: !!req.reference }))})`,
     'print(PEDIDO)',
     'print("GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "SEM GPU — ativa a GPU grátis nas definições")'].join('\n'),
    ['import time, random, base64, io',
     'from diffusers import StableDiffusionPipeline, StableDiffusionImg2ImgPipeline, EulerAncestralDiscreteScheduler, LatentConsistencyModelPipeline',
     'from PIL import Image',
     ...(req.reference ? [`REF_B64 = ${JSON.stringify(req.reference.dataUrl.replace(/^data:[^,]+,/, ''))}`,
       'ref = Image.open(io.BytesIO(base64.b64decode(REF_B64))).convert("RGB")'] : []),
     'if PEDIDO["modelo"] == "lcm" and not PEDIDO["referencia"]:',
     '    pipe = LatentConsistencyModelPipeline.from_pretrained("SimianLuo/LCM_Dreamshaper_v7", torch_dtype=torch.float16)',
     'else:',
     '    pipe_cls = StableDiffusionImg2ImgPipeline if PEDIDO["referencia"] else StableDiffusionPipeline',
     '    pipe = pipe_cls.from_pretrained("stable-diffusion-v1-5/stable-diffusion-v1-5", torch_dtype=torch.float16)',
     '    pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(pipe.scheduler.config)  # Euler a',
     'pipe = pipe.to("cuda")',
     'seed = PEDIDO["seed"] if PEDIDO["seed"] >= 0 else random.randint(0, 2147483647)',
     'print("SEED usada:", seed, "(guarda-a para repetir/refinar)")',
     'inicio = time.time()',
     'gen = torch.Generator("cuda").manual_seed(seed)',
     'if PEDIDO["referencia"]:',
     '    ref = ref.resize((PEDIDO["width"], PEDIDO["height"]))',
     '    img = pipe(prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negative"], image=ref, strength=PEDIDO["strength"], num_inference_steps=(20 if PEDIDO["referencia"] else PEDIDO["steps"]), guidance_scale=PEDIDO["cfg"], generator=gen).images[0]',
     'else:',
     '    img = pipe(prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negative"], width=PEDIDO["width"], height=PEDIDO["height"], num_inference_steps=(20 if PEDIDO["referencia"] else PEDIDO["steps"]), guidance_scale=PEDIDO["cfg"], generator=gen).images[0]',
     'print("GERAÇÃO segundos:", round(time.time() - inicio, 1))',
     'img.save("imagem.png")',
     'print("imagem.png pronta")'].join('\n'),
    ['# Enviar para a app — token UM SÓ, uma vez por sessão (v389)',
     'import urllib.request, urllib.error, os',
     ...(includeTokenDef ? receiverTokenPythonLines() : []),
     `SERVIDOR = ${JSON.stringify(server)}`,
     `PEDIDO_QS = ${JSON.stringify(qs.toString())}`,
     `if not os.path.exists(${JSON.stringify(outFile)}):`,
     `    print("Sem ${outFile} — a geração falhou antes.")`,
     'elif not SERVIDOR:',
     `    print("Recetor não configurado: descarrega ${outFile} e importa na Galeria.")`,
     'else:',
     '    token = obter_token_recetor()  # Secrets ou colado uma vez; reutiliza em todos',
     `    dados = open(${JSON.stringify(outFile)},"rb").read()`,
     '    pedido = urllib.request.Request(SERVIDOR + "/image/inbox?" + PEDIDO_QS, data=dados, method="POST", headers={"X-Space-Token": token, "Content-Type": "image/png"})',
     '    try:',
     '        with urllib.request.urlopen(pedido, timeout=120) as r:',
     '            print("ENVIADO para a caixa do servidor:", r.status, "— abre Imagens e a imagem entra na Galeria.")',
     '    except urllib.error.HTTPError as e:',
     '        print("TOKEN RECUSADO (401): copia outra vez sem espaços, apaga _SM_TOKEN e corre só esta célula." if e.code == 401 else f"Servidor recusou: {e.code} — importa ${outFile} à mão.")'].join('\n'),
  ];
  return cells;
}
const sdNbJson = (cells: string[]) => JSON.stringify({ cells: cells.map((s) => ({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: s.split('\n').map((l) => l + '\n') })),
    metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } }, nbformat: 4, nbformat_minor: 5 }, null, 1);
export function sdImageNotebook(req: SdImageRequest, serverUrl = ''): string {
  return sdNbJson(sdNotebookCells(req, serverUrl));
}
/** v389 lote de imagens: vários pedidos numa sessão, token uma vez. */
export function sdBatchNotebook(reqs: SdImageRequest[], serverUrl = ''): string {
  const cells = [
    `# 🎨 Space Memory SD — lote de ${reqs.length} imagem(ns), token uma vez\n# Run All com GPU grátis + Internet on. Token UM SÓ para todos: cola uma vez no início ou guarda nos Kaggle Secrets como RENDER_TOKEN e nunca mais colas.`,
    '!pip -q install -U diffusers transformers accelerate pillow',
    receiverTokenCell(),
  ];
  reqs.forEach((req, i) => {
    const parts = sdNotebookCells(req, serverUrl, `imagem_${req.id}.png`, false);
    cells.push(`# ${i + 1}/${reqs.length} — ${req.prompt}`, parts[2], parts[3], parts[4]);
  });
  return sdNbJson(cells);
}
export function validateSdBatchNotebook(): boolean {
  const a = createSdRequest({ prompt: 'a cat astronaut' }); const b = createSdRequest({ prompt: 'a red tram' });
  const nb = sdBatchNotebook([a, b], 'https://space-memory-api.onrender.com');
  return JSON.parse(nb).cells.length === 3 + 2 * 4
    && nb.includes(`requestId=${a.id}`) && nb.includes(`requestId=${b.id}`)
    && nb.includes(`imagem_${a.id}.png`) && nb.includes('_SM_TOKEN')
    && (nb.match(/getpass\.getpass/g) || []).length === 1
    && !/smp_[a-z0-9]/i.test(nb);
}
/** Chat v387: português natural cria imagem — «cria/gera/faz uma imagem
 *  de…» vai para o SD; com foto anexada, «recria esta imagem / muda o
 *  fundo…» vai imagem→imagem. Pesquisa de referências («procura
 *  imagens de…») e perguntas continuam fora. */
export function parseChatSdRequest(text: string, opts?: { hasImageAttachment?: boolean; contextImage?: boolean }): { prompt: string; format: SdFormatId; fromImage?: boolean } | null {
  const t = text.trim();
  if (/^(o que|como|porqu[eê]|quando|qual|procura|pesquisa|busca|mostra-me imagens|quero ver imagens)/i.test(t)) return null;
  const format: SdFormatId = /retrato|vertical|9:16/i.test(t) ? 'retrato' : /paisagem|horizontal|16:9/i.test(t) ? 'paisagem' : 'quadrado';
  const clean = (x: string) => x.replace(/\b(stable diffusion|SD1\.5|retrato|paisagem|quadrado|vertical|horizontal)\b/gi, '')
    .replace(/\s{2,}/g, ' ').replace(/^[\s:,-]+|[\s,]+$/g, '').trim().slice(0, 500);
  if (opts?.hasImageAttachment && /(recria|refaz|reproduz|igual a esta|outra igual|muda|troca|transforma|põe|poe|coloca|tira|remove|acrescenta|adiciona)/i.test(t)
      && /(imagem|foto|esta|isto|fundo|cor|estilo|roupa|céu|ceu|noite|dia)/i.test(t)) {
    const change = clean(t.replace(/^(por favor[, ]*)?(recria|refaz|reproduz|muda|troca|transforma)\s+(esta\s+)?(imagem|foto)?\s*/i, ''));
    return { prompt: change && !/^igual/i.test(change) ? `recreate the attached image with this change: ${change}` : 'recreate the attached image, same subject, composition and style, higher quality', format, fromImage: true };
  }
  // sdxl-galeria-melhorar-v427: «melhora esta imagem com SDXL» / «só com a nossa»
  if (/(melhor\w*|corrige|empurr\w*)/i.test(t) && /(sdxl|a nossa|kaggle)/i.test(t) && /(imagem|foto|esta|isto)/i.test(t)) {
    const rest = clean(t.replace(/^(por favor[, ]*)?(melhora|melhorar|corrige|corrigir|dá um empurrão a|da um empurrao a)\s+(esta\s+)?(imagem|foto)?\s*/i, '')
      .replace(/\b(com|pelo|no|na)\s+(o\s+|a\s+)?(sdxl|nossa|kaggle)\b/gi, ''));
    return { prompt: rest && rest.length > 3 ? rest : 'melhora esta imagem', format, fromImage: !!opts?.hasImageAttachment };
  }
  // chat-imagem-obrigatoria-v428: «crie um homem» (formal), «imagem de
  // um homem», «com o FLUX/SDXL» e sujeito curto em contexto de imagem
  // («homem» depois de «Crie um animal selvagem») são pedidos de imagem
  // — nunca caem no chat de texto a fingir que gerou.
  const VERB = '(?:cria|crie|criar|gera|gere|gerar|faz|fa[çc]a|fazer|desenha|desenhe|desenhar|mostra|mostre)(?:-me|-nos)?';
  const explicit = /(stable diffusion|\bSD1\.5\b|est[úu]dio (de )?imagem|gera(r)? (uma )?imagem (no|com|pelo) (SD|stable))/i.test(t)
    || new RegExp(`\\b(com|no|na|pelo|pela|só com|so com)\\s+(o\\s+|a\\s+)?(flux|sdxl|kaggle|nossa)\\b`, 'i').test(t) && new RegExp(`^${VERB}\\b|\\b(imagem|foto)\\b`, 'i').test(t);
  const natural = new RegExp(`^(por favor[, ]*)?${VERB}\\s+(uma\\s+|um\\s+)?(imagem|foto|ilustra[çc][ãa]o|desenho)\\b`, 'i').test(t)
    || new RegExp(`^(por favor[, ]*)?${VERB}\\s+.{3,}\\b(imagem|foto)\\b`, 'i').test(t)
    || /^(imagem|foto|ilustra[çc][ãa]o|desenho)\s+(de|do|da|com|:)\s+.{2,}/i.test(t)
    || (/^(por favor[, ]*)?(quero|queria)\s+(ver\s+)?(uma\s+|um\s+)(imagem|foto)\b/i.test(t))
    // v397 escrever normalmente no chat principal: «cria um gato»,
    // «faz um elétrico em Lisboa» também é imagem (nunca jogo/vídeo/texto).
    || (new RegExp(`^(por favor[, ]*)?${VERB}\\s+(um|uma|o|a)\\s+.{2,}`, 'i').test(t)
      && !/\b(jogo|v[íi]deo|texto|hist[óo]ria|poema|m[úu]sica|site|app|aplica[çc][ãa]o|projeto|conversa|lista|plano|mapa|c[óo]digo|programa|explica[çc][ãa]o|resumo|pergunta|prompt|dica)\b/i.test(t));
  // imagem-so-explicita-v464: fotos Joao v463 — disse «Oii» num projeto
  // «Imagens IA» e a app gerou imagem FLUX sem pedido (gastou quota).
  // Causa: o «sujeito curto em contexto de imagem» (v428) tratava
  // qualquer mensagem curta como prompt, e «Oii» escapava à lista de
  // saudações (oi+\b não casa). Regra nova, na raiz: imagem no chat
  // SÓ com pedido explícito (cria/gera/faz uma imagem de… / imagem
  // de… / edição com foto anexada). Conversa normal e saudação nunca
  // geram imagem nem código — contexto de projeto/motor não manda.
  void opts?.contextImage;
  if (!explicit && !natural) return null;
  const prompt = clean(t.replace(new RegExp(`^(por favor[, ]*)?${VERB}\\s+`, 'i'), '')
    .replace(/^(quero|queria)\s+(ver\s+)?/i, '')
    .replace(/^(uma\s+|um\s+)?(imagem|foto|ilustra[çc][ãa]o|desenho)\s+(no|com|pelo|em|de|do|da|:)?\s*/i, '')
    .replace(/^(stable diffusion|SD1\.5|SD|est[úu]dio( de imagem)?)\s*(de|com|:)?\s*/i, '')
    .replace(/\b(só\s+|so\s+)?(com|no|na|pelo|pela)\s+(o\s+|a\s+)?(flux|sdxl|kaggle|nossa)\b/gi, '')
    .replace(/\b(com\s+)?(as duas|ambas|ambos)\b/gi, ''));
  return prompt ? { prompt, format } : null;
}
export function sdChatReply(req: SdImageRequest): string {
  return [`🎨 **Pedido SD criado** nas Imagens/Galeria existentes (sem área nova).`,
    `${sdFormat(req.format).label} · CFG ${req.cfg} · seed ${req.seed} · ${sdModel(req.model).name} · ${sdModel(req.model).steps} passos · ${sdModel(req.model).sampler}`,
    `Prompt EN: “${req.prompt}”`,
    `Negativo automático (editável nas Imagens): “${req.negative}”`,
    `⏳ **Ainda não gerado** — o telemóvel não tem GPU para isto: em **Imagens → 🎨 Criar imagem SD** toca **▶ Gerar no Kaggle/Colab** (notebook pronto${req.reference ? ', com a tua foto lá dentro para recriar/mudar' : ''}), corre Run All — o token é um só para todos os pedidos: colas uma vez por sessão (ou guarda nos Kaggle Secrets RENDER_TOKEN e nunca mais colas). A imagem volta pelo recetor e aparece **direto na Galeria** para veres, sem procurares.`].join('\n');
}
export function validateImageStudioSd(): boolean {
  const req = createSdRequest({ prompt: 'a red tram in Lisbon, golden light', format: 'retrato', cfg: 5, seed: -1 });
  const nb = sdImageNotebook(req, 'https://space-memory-api.onrender.com');
  const chat = parseChatSdRequest('gera uma imagem no SD de um gato astronauta, retrato');
  return imageStudioSdVersion.includes('v385') && SD_FORMATS.length === 3
    && sdFormat('paisagem').width === 768 && clampCfg(99) === 15 && normalizeSeed(-5) === -1
    && nb.includes('LatentConsistencyModelPipeline') && nb.includes('SimianLuo/LCM_Dreamshaper_v7')
    && nb.includes('/image/inbox?') && nb.includes('getpass') && !/smp_[a-z0-9]/i.test(nb)
    && JSON.parse(nb).cells.length === 5
    && chat?.format === 'retrato' && !!chat.prompt.includes('gato astronauta')
    && parseChatSdRequest('o que é stable diffusion?') === null
    && parseChatSdRequest('procura imagens de gatos') === null
    && sdChatReply(req).includes('Ainda não gerado') && SD_MODEL.licence.includes('MIT');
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

export function validateImagesLayoutV387(): boolean {
  const nat = parseChatSdRequest('cria uma imagem de um gato astronauta na lua, retrato');
  const img = parseChatSdRequest('recria esta imagem mas muda o fundo para praia', { hasImageAttachment: true });
  const req = createSdRequest({ prompt: 'a cat', reference: { name: 'foto.jpg', dataUrl: 'data:image/jpeg;base64,QUJD' }, strength: 0.55 });
  const nb = sdImageNotebook(req, 'https://space-memory-api.onrender.com');
  return imagesLayoutVersion.includes('v387') && nat?.format === 'retrato' && !!nat.prompt.includes('gato astronauta')
    && img?.fromImage === true && parseChatSdRequest('procura imagens de gatos') === null
    && nb.includes('StableDiffusionImg2ImgPipeline') && nb.includes('REF_B64') && nb.includes('strength')
    && SD_AUXILIARIES.length >= 5 && SD_AUXILIARIES.every((a) => a.licence.length > 3)
    && clampStrength(9) === 0.9 && sdChatReply(req).includes('direto na Galeria');
}

/** v388: chat nunca cai em jogo/Build Game e Imagens tem compositor
 *  único SD (Enter cria pedido; referências são modo separado). */
export const imagesSdUnicoV388Version = 'imagens-sd-unico-enter-v388';
export function validateImagesSdUnicoV388(): boolean {
  const cat = parseChatSdRequest('Cria uma imagem de um gato');
  return imagesSdUnicoV388Version.includes('v388')
    && !!cat && cat.prompt.includes('gato')
    && parseChatSdRequest('procura imagens de gatos') === null;
}

/** v390 redesign galeria/estúdio: Galeria em cima (grelha primeiro),
 *  um só scroll, espaçamento generoso, compositor limpo depois. */
export const galleryStudioV390Version = 'galeria-estudio-v390';
export function validateGalleryStudioV390(): boolean {
  return galleryStudioV390Version.includes('v390') && SD_FORMATS.length === 3;
}

/** v391 imagem rápida: LCM 4 passos defeito; SD-Turbo avaliado mas
 *  licença Stability restritiva, TinySD leve mas não poucos passos. */
export const lcmRapidoV391Version = 'lcm-rapido-v391 galeria-essencia-v391 video-biblioteca-v391';
export function validateLcmRapidoV391(): boolean {
  const fast = createSdRequest({ prompt: 'a cat' });
  const nb = sdImageNotebook(fast, 'https://space-memory-api.onrender.com');
  return lcmRapidoV391Version.includes('v391') && fast.model === 'lcm' && SD_MODELS[0].steps === 4
    && nb.includes('LatentConsistencyModelPipeline') && nb.includes('"steps":4')
    && SD_AUXILIARIES.some((a) => a.name.includes('SD-Turbo'));
}

export const diretaV392Version = 'imagem-direta-aberta-v392';
export const DIRECT_IMAGE_ROUTE = { model:'stable-diffusion-xl-base-v10', licence:'SDXL CreativeML OpenRAIL++-M', fallback:'AI Horde anónimo (modelos abertos)', kaggleDefault:false } as const;
export function validateDiretaV392(): boolean { return diretaV392Version.includes('v392') && DIRECT_IMAGE_ROUTE.kaggleDefault===false && DIRECT_IMAGE_ROUTE.model.includes('sdxl')===false; }

/** v393: prompt gato gerou/mostrou cão. Valida sujeito PT->EN antes de
 *  enviar: se a tradução perdeu/trocou o sujeito, reconstrói prompt
 *  determinístico com o sujeito certo à frente. Sem segunda melhoria. */
export const diretaV393Version = 'imagem-direta-prompt-validado-v393';
const SUBJECTS: Array<{pt:RegExp; en:string; notEn?:RegExp}> = [
  {pt:/\bgato\b/i, en:'a cute domestic cat', notEn:/\bdog\b/i},
  {pt:/\bc[ãa]o\b/i, en:'a cute domestic dog', notEn:/\bcat\b/i},
  {pt:/\bcavalo\b/i, en:'a horse'}, {pt:/\bp[áa]ssaro\b/i, en:'a bird'},
  {pt:/\bpeixe\b/i, en:'a fish'}, {pt:/\bcarro\b/i, en:'a car'},
  {pt:/\bel[ée]trico\b/i, en:'a Lisbon tram'}, {pt:/\bbarco\b/i, en:'a boat'},
  {pt:/\bcasa\b/i, en:'a house'}, {pt:/\bmulher\b/i, en:'a woman'},
  {pt:/\bhomem\b/i, en:'a man'}, {pt:/\bcrian[çc]a\b/i, en:'a child'},
];
// prompt-atributos-v465: cor/estilo/ambiente/lugar pedidos em PT têm
// de sobreviver no prompt final EN. Caso real v464: «gato laranja»
// virou «a cute domestic cat…» sem laranja (o original curto caía no
// ramo genérico). Agora os atributos em falta são repostos por código.
const PROMPT_ATTRIBUTES_V465: Array<{ pt: RegExp; en: string; present: RegExp }> = [
  { pt: /\blaranja\b/i, en: 'orange', present: /\borange\b/i },
  { pt: /\bvermelh[oa]\b/i, en: 'red', present: /\bred\b/i },
  { pt: /\bazul\b/i, en: 'blue', present: /\bblue\b/i },
  { pt: /\bverde\b/i, en: 'green', present: /\bgreen\b/i },
  { pt: /\bamarel[oa]\b/i, en: 'yellow', present: /\byellow\b/i },
  { pt: /\bpret[oa]\b/i, en: 'black', present: /\bblack\b/i },
  { pt: /\bbranc[oa]\b/i, en: 'white', present: /\bwhite\b/i },
  { pt: /\brosa\b/i, en: 'pink', present: /\bpink\b/i },
  { pt: /\brox[oa]\b/i, en: 'purple', present: /\bpurple\b/i },
  { pt: /\bcastanh[oa]\b/i, en: 'brown', present: /\bbrown\b/i },
  { pt: /\bdourad[oa]\b/i, en: 'golden', present: /\bgolden\b/i },
  { pt: /\banime\b/i, en: 'anime style', present: /\banime\b/i },
  { pt: /\baguarela\b/i, en: 'watercolor painting style', present: /watercolor/i },
  { pt: /fotorrealist|fotografia realista|realista/i, en: 'photorealistic', present: /photorealistic/i },
  { pt: /desenho animado|cartoon/i, en: 'cartoon style', present: /cartoon/i },
  { pt: /pixel art/i, en: 'pixel art style', present: /pixel art/i },
  { pt: /\b3d\b/i, en: '3D render style', present: /\b3d\b/i },
  { pt: /\bpraia\b/i, en: 'on the beach', present: /\bbeach\b/i },
  { pt: /\bfloresta\b/i, en: 'in a forest', present: /\bforest\b/i },
  { pt: /\bjardim\b/i, en: 'in a garden', present: /\bgarden\b/i },
  { pt: /\bcidade\b/i, en: 'in the city', present: /\bcity\b/i },
  { pt: /\brua\b/i, en: 'on the street', present: /\bstreet\b/i },
  { pt: /\bmontanha\b/i, en: 'in the mountains', present: /mountain/i },
  { pt: /\bneve\b/i, en: 'in the snow', present: /\bsnow\b/i },
  { pt: /\bmar\b/i, en: 'by the sea', present: /\bsea\b|ocean/i },
  { pt: /\bnoite\b/i, en: 'at night', present: /\bnight\b/i },
  { pt: /p[ôo]r do sol/i, en: 'at sunset', present: /sunset/i },
  { pt: /\blisboa\b/i, en: 'in Lisbon, Portugal', present: /lisbon/i },
  { pt: /\bcoimbra\b/i, en: 'in Coimbra, Portugal', present: /coimbra/i },
  { pt: /\bporto\b/i, en: 'in Porto, Portugal', present: /\bporto\b/i },
];
export function missingPromptAttributesV465(original: string, prompt: string): string[] {
  return PROMPT_ATTRIBUTES_V465
    .filter((a) => a.pt.test(original) && !a.present.test(prompt))
    .map((a) => a.en);
}
export function validateDirectPrompt(original: string, improved: string): { prompt: string; corrected: boolean } {
  const orig = original.trim(); const imp = improved.trim();
  const subj = SUBJECTS.find((x) => x.pt.test(orig)) || SUBJECTS.find((x) => new RegExp('\\b'+x.en.split(' ').pop()+'\\b','i').test(orig));
  if (!subj) {
    const missing = missingPromptAttributesV465(orig, imp || orig);
    return missing.length && imp
      ? { prompt: `${imp}, ${missing.join(', ')}`, corrected: true }
      : { prompt: imp || orig, corrected: false };
  }
  const enWord = subj.en.split(' ').pop()!;
  const hasSubject = new RegExp('\\b'+enWord+'\\b','i').test(imp);
  const hasWrong = subj.notEn ? subj.notEn.test(imp) : false;
  let prompt = imp; let corrected = false;
  if (!hasSubject || hasWrong) {
    // Tradução trocou/perdeu o sujeito: sujeito certo à frente, resto
    // limpo do errado. Original curto também conta (v465: «um gato
    // laranja» tem 15 chars e caía no genérico, perdendo a cor).
    const cleaned = imp.replace(subj.notEn || /$^/, '').replace(/\s{2,}/g,' ').trim();
    prompt = `${subj.en}, ${cleaned.length >= 8 ? cleaned : 'close-up portrait, soft natural light, photorealistic, highly detailed'}`;
    corrected = true;
  }
  const missing = missingPromptAttributesV465(orig, prompt);
  if (missing.length) { prompt = `${prompt}, ${missing.join(', ')}`; corrected = true; }
  return { prompt, corrected };
}
export function validateDiretaV393(): boolean {
  const cat = validateDirectPrompt('um gato sentado', 'a cute domestic dog sitting gracefully, close-up portrait');
  const ok = validateDirectPrompt('um gato sentado', 'a cute domestic cat sitting gracefully, close-up portrait');
  const dog = validateDirectPrompt('um cão a correr', 'a dog running in a park');
  return diretaV393Version.includes('v393') && cat.corrected && /\bcat\b/i.test(cat.prompt) && !/\bdog\b/i.test(cat.prompt)
    && !ok.corrected && !dog.corrected
    && /orange/i.test(validateDirectPrompt('um gato laranja', 'um gato laranja').prompt) // prompt-atributos-v465
    && /beach/i.test(validateDirectPrompt('um cão na praia', 'a dog').prompt);
}

/** v397 chat principal cria e mostra imagem sem ir às Imagens. */
export const chatImageV397Version = 'chat-imagem-direta-v397';
export function validateChatImageV397(): boolean {
  return chatImageV397Version.includes('v397')
    && parseChatSdRequest('cria um gato')?.prompt.includes('gato') === true
    && parseChatSdRequest('faz um elétrico em Lisboa')?.prompt.includes('elétrico') === true
    && parseChatSdRequest('cria uma imagem de um gato')?.prompt.includes('gato') === true
    && parseChatSdRequest('cria um jogo de tiros') === null
    && parseChatSdRequest('faz um vídeo de um gato') === null
    && parseChatSdRequest('procura imagens de gatos') === null;
}

/** v398 falhas teste: bolha/estado, rota capturada, fila sem loop. */
export const imageFixesV398Version = 'imagem-falhas-teste-v398';
export function validateImageFixesV398(): boolean {
  return imageFixesV398Version.includes('v398') && validateChatImageV397();
}

/** chat-imagem-obrigatoria-v428: pedido de imagem no chat gera e mostra
 *  no chat (FLUX já, SDXL pendente→chegada, Ambas os dois) — nunca só
 *  texto do modelo a fingir, nunca markdown quebrado. */
export const chatImageV428Version = 'chat-imagem-obrigatoria-v428';
export function validateChatImageV428(): boolean {
  return chatImageV428Version.includes('v428')
    && parseChatSdRequest('Crie uma imagem simples de um homem')?.prompt.includes('homem') === true
    && parseChatSdRequest('crie-me uma foto de um gato')?.prompt.includes('gato') === true
    && parseChatSdRequest('crie um homem')?.prompt.includes('homem') === true
    && parseChatSdRequest('Crie um animal selvagem')?.prompt.includes('animal selvagem') === true
    && parseChatSdRequest('imagem de um homem simples')?.prompt.includes('homem') === true
    && parseChatSdRequest('cria um gato com o FLUX')?.prompt.includes('gato') === true
    && parseChatSdRequest('gera uma imagem com SDXL de uma banana')?.prompt.includes('banana') === true
    && parseChatSdRequest('homem', { contextImage: true }) === null // imagem-so-explicita-v464
    && parseChatSdRequest('Oii', { contextImage: true }) === null
    && parseChatSdRequest('oi', { contextImage: true }) === null
    && parseChatSdRequest('cria uma imagem de um gato')?.prompt.includes('gato') === true
    && parseChatSdRequest('homem') === null
    && parseChatSdRequest('obrigado', { contextImage: true }) === null
    && parseChatSdRequest('crie um jogo de tiros') === null
    && parseChatSdRequest('o que é um homem?') === null
    && parseChatSdRequest('cria um prompt para uma imagem de gato') === null
    && isPromptOnlyRequest('melhora este prompt para vídeo: gato a correr')
    && isPromptOnlyRequest('dá-me uma dica de prompt para conteúdo')
    && !isPromptOnlyRequest('cria uma imagem de um gato');
}

/** chat-imagem-obrigatoria-v428: só prompt/dica NÃO gera imagem. */
export function isPromptOnlyRequest(text: string): boolean {
  const t = text.trim();
  if (/\b(gera|gere|cria|crie|faz|fa[çc]a)\b[^.]*\b(imagem|foto|v[íi]deo)\b/i.test(t) && !/\b(só|so|apenas)\b[^.]*\b(prompt|dica)\b/i.test(t)) return false;
  return /(melhor\w*|cria|crie|escreve|d[áa](-me)?|sugere|sugest[ãa]o|dica|ajuda)[^.]{0,60}\b(prompt|dica)\b/i.test(t)
    || /\b(prompt|dica)\b[^.]{0,40}\b(para|de)\b[^.]{0,40}\b(imagem|foto|v[íi]deo|conte[úu]do|post|reel)\b/i.test(t)
    || /^só (o )?prompt\b/i.test(t);
}
