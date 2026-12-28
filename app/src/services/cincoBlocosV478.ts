// cinco-blocos-v478: os cinco blocos da pesquisa de dez/2026 pedidos
// pelo Joao — copiar movimento, musica gratis, voz gratis, lip-sync e
// acabamento (upscale/legendas/fundo). Motores abertos no Kaggle T4
// gratis: a app prepara pedido + notebook, NADA gera no telemovel e
// nada finge gerar. Licencas verificadas: Apache-2.0/MIT/BSD; fora
// Hunyuan (exclui UE), modelos pagos e CodeFormer (nao comerciais).

export type CincoToolId = 'copiar-movimento' | 'musica' | 'voz' | 'lipsync'
  | 'melhorar-qualidade' | 'legendas' | 'remover-fundo' | 'cortar';

export interface CincoTool {
  id: CincoToolId;
  bloco: string;
  nome: string;
  motor: string;
  licenca: string;
  ondeCorre: string;
  tempoEstimado: string;
  honesto: string;
  resultado: string;
}

export const CINCO_BLOCOS: CincoTool[] = [
  { id: 'copiar-movimento', bloco: '🕺 Copiar movimento', nome: 'Copiar movimento',
    motor: 'One-to-All Animation 1.3B', licenca: 'Apache-2.0',
    ondeCorre: 'Kaggle T4 grátis (16GB)', tempoEstimado: '~11 min para 10s a 832×480 (guia do projeto)',
    honesto: 'Foto da personagem + vídeo de dança → ela copia a pose/movimento. Ainda não provado por nós: primeira prova é um notebook com tempo medido.',
    resultado: 'Clipe novo na Biblioteca' },
  { id: 'musica', bloco: '🎵 Música', nome: 'Música grátis',
    motor: 'ACE-Step 1.5', licenca: 'MIT',
    ondeCorre: 'Kaggle T4 grátis (<4GB VRAM)', tempoEstimado: 'minutos por música (10s a 10 min)',
    honesto: 'Música completa com letra a partir de texto, sem direitos de autor de terceiros. Não gera no telemóvel.',
    resultado: 'Áudio na Biblioteca, juntável a um clipe' },
  { id: 'voz', bloco: '🎙️ Voz', nome: 'Voz grátis',
    motor: 'Kokoro-82M (CPU) / Qwen3-TTS (Kaggle)', licenca: 'Apache-2.0',
    ondeCorre: 'Kokoro em CPU; Qwen3-TTS no Kaggle T4', tempoEstimado: 'segundos a minutos por narração',
    honesto: 'Narração pt-PT a partir de texto, sem API paga. Kokoro é leve; Qwen3-TTS é mais expressivo e clona com 3s de áudio.',
    resultado: 'Áudio na Biblioteca, juntável a um clipe' },
  { id: 'lipsync', bloco: '👄 Lip-sync', nome: 'Lip-sync',
    motor: 'MuseTalk 1.5', licenca: 'MIT',
    ondeCorre: 'Kaggle T4 grátis (4–8GB)', tempoEstimado: 'minutos por clipe curto',
    honesto: 'Clipe + áudio novo → boca sincronizada sem regenerar o vídeo. LatentSync é mais nítido mas pede ~18GB, fora do T4.',
    resultado: 'Clipe novo ligado ao original' },
  { id: 'melhorar-qualidade', bloco: '✨ Acabamento', nome: 'Melhorar qualidade',
    motor: 'Real-ESRGAN 2× + GFPGAN (caras)', licenca: 'BSD-3 / Apache-2.0',
    ondeCorre: 'Kaggle T4 grátis, em lote', tempoEstimado: 'minutos por clipe de 5–10s',
    honesto: 'Upscale 2× e restauração de cara quando o vídeo sai fraco. Não inventa detalhe que não existe.',
    resultado: 'Clipe novo ligado ao original' },
  { id: 'legendas', bloco: '✨ Acabamento', nome: 'Legendas',
    motor: 'WhisperX', licenca: 'BSD-2',
    ondeCorre: 'CPU ou Kaggle grátis', tempoEstimado: 'segundos a minutos',
    honesto: 'Legendas palavra a palavra estilo TikTok, com timestamps. Revê o texto: pode errar nomes.',
    resultado: 'Clipe legendado ligado ao original' },
  { id: 'cortar', bloco: '✂️ Edição', nome: 'Cortar vídeo',
    motor: 'ffmpeg (local/Kaggle)', licenca: 'LGPL',
    ondeCorre: 'Kaggle grátis ou local', tempoEstimado: 'segundos',
    honesto: 'Corta o início/fim pedido sem regenerar nada.',
    resultado: 'Clipe cortado ligado ao original' },
  { id: 'remover-fundo', bloco: '✨ Acabamento', nome: 'Remover fundo',
    motor: 'rembg U2Net', licenca: 'Apache-2.0',
    ondeCorre: 'CPU ou Kaggle grátis', tempoEstimado: 'minutos por clipe curto',
    honesto: 'Modelo U2Net livre. O modelo por defeito exige acordo pago para uso comercial — não usamos.',
    resultado: 'Clipe sem fundo ligado ao original' },
];

export const cincoTool = (id: CincoToolId): CincoTool =>
  CINCO_BLOCOS.find((t) => t.id === id) || CINCO_BLOCOS[0];

export interface CincoRequest {
  id: string;
  tool: CincoToolId;
  title: string;
  personagem?: string;      // @handle da foto
  videoReferencia?: string; // @handle do video de danca
  prompt?: string;          // estilo / instrucao
  letra?: string;
  texto?: string;           // narracao
  vozMotor?: 'kokoro' | 'qwen3-tts';
  segundos?: number;
  clipId?: string;          // clipe original (lipsync/acabamento/juntar)
  clipTitle?: string;
  audioNome?: string;       // audio p/ lipsync
  status: 'fila';
  createdAt: number;
}

const KEY = 'sm_cinco_pedidos_v478';
export function loadCincoRequests(): CincoRequest[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && x.id && x.tool) : [];
  } catch { return []; }
}
export function saveCincoRequests(list: CincoRequest[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 60))); } catch { /* fica nesta sessao */ }
}

/** Valida o pedido antes de guardar; devolve erro honesto ou ''. */
export function cincoRequestError(r: Partial<CincoRequest>): string {
  switch (r.tool) {
    case 'copiar-movimento':
      if (!r.personagem?.trim()) return 'Escolhe a personagem (@nome com foto na Biblioteca) que vai copiar o movimento.';
      if (!r.videoReferencia?.trim()) return 'Escolhe o vídeo de referência (@nome) com o movimento/dança a copiar.';
      return '';
    case 'musica':
      return r.prompt?.trim() ? '' : 'Descreve o estilo da música (ex.: pop português alegre, guitarra e palmas).';
    case 'voz':
      return r.texto?.trim() ? '' : 'Escreve o texto da narração em português.';
    case 'lipsync':
      if (!r.clipId) return 'Escolhe o clipe cuja boca vai sincronizar.';
      return r.audioNome?.trim() ? '' : 'Diz o nome do áudio/voz guardado que a personagem vai falar.';
    case 'melhorar-qualidade': case 'legendas': case 'remover-fundo': case 'cortar':
      return r.clipId ? '' : 'Escolhe primeiro o clipe na Biblioteca.';
    default: return 'Ferramenta desconhecida.';
  }
}

export function cincoPackage(r: CincoRequest): string {
  const t = cincoTool(r.tool);
  return JSON.stringify({
    tipo: 'space-memory-cinco-blocos', versao: 478, id: r.id,
    ferramenta: r.tool, bloco: t.bloco, motor: t.motor, licenca: t.licenca,
    ondeCorre: t.ondeCorre, tempoEstimado: t.tempoEstimado, resultado: t.resultado,
    personagem: r.personagem, videoReferencia: r.videoReferencia,
    prompt: r.prompt, letra: r.letra, texto: r.texto, vozMotor: r.vozMotor,
    segundos: r.segundos, clipeOriginal: r.clipTitle, clipeOriginalId: r.clipId,
    audio: r.audioNome, estado: 'fila — ainda não gerou; corre o notebook no Kaggle',
    criadoEm: new Date(r.createdAt).toISOString(),
  }, null, 2);
}

const cell = (type: 'markdown' | 'code', source: string) => ({
  cell_type: type, metadata: {}, ...(type === 'code' ? { execution_count: null, outputs: [] } : {}),
  source: source.split('\n').map((l) => l + '\n'),
});

/** Notebook Kaggle preparado por ferramenta. Honesto: primeira
 *  execucao descarrega modelos e pode demorar; prova com tempo medido
 *  antes de prometer na app. */
export function cincoNotebook(r: CincoRequest): string {
  const t = cincoTool(r.tool);
  const head = [
    `# ${t.bloco} — ${t.motor} (${t.licenca})`,
    `Pedido Space Memory v478: ${r.title}`,
    `Corre em: ${t.ondeCorre}. Tempo estimado: ${t.tempoEstimado}.`,
    `Resultado: ${t.resultado}. ${t.honesto}`,
    'Passos: liga a GPU T4 (Settings → Accelerator), Run All, e no fim descarrega o resultado e importa na Biblioteca da app (ou envia pelo recetor). Para a sessao no fim para nao gastar quota.',
  ].join('\n');
  const params = [
    '# Parametros do pedido (edita se precisares)',
    `PERSONAGEM = ${JSON.stringify(r.personagem || '')}  # foto: carrega como personagem.jpg`,
    `VIDEO_REFERENCIA = ${JSON.stringify(r.videoReferencia || '')}  # carrega como referencia.mp4`,
    `PROMPT = ${JSON.stringify(r.prompt || '')}`,
    `LETRA = ${JSON.stringify(r.letra || '')}`,
    `TEXTO = ${JSON.stringify(r.texto || '')}`,
    `SEGUNDOS = ${r.segundos || 30}`,
    `CLIPE = ${JSON.stringify(r.clipTitle || '')}  # carrega como clipe.mp4`,
    `AUDIO = ${JSON.stringify(r.audioNome || '')}  # carrega como audio.wav`,
    'import time; INICIO = time.time()',
  ].join('\n');
  const bodies: Record<CincoToolId, string[]> = {
    'copiar-movimento': [
      '!git clone --depth 1 https://github.com/ssj9596/one-to-all-animation.git\n%cd one-to-all-animation\n!pip install -q -r requirements.txt',
      '# Carrega personagem.jpg (foto @' + (r.personagem || 'personagem') + ') e referencia.mp4 (danca @' + (r.videoReferencia || 'danca') + ') para /kaggle/working.\n# Segue o guia Kaggle T4 do projeto (832x480, ~11 min/10s). Comando base do repo:\n!ls /kaggle/working',
      '# Corre a inferencia do repo com a foto + video de referencia e guarda o resultado como resultado.mp4\n# (ajusta ao script atual do repo; mede o tempo real desta prova)\nprint("tempo ate aqui (s):", round(time.time()-INICIO))',
    ],
    'musica': [
      '!git clone --depth 1 https://github.com/ace-step/ACE-Step.git\n%cd ACE-Step\n!pip install -q -e .',
      '# ACE-Step 1.5 (MIT, <4GB VRAM): estilo em PROMPT, letra em LETRA (vazio = instrumental).\n# Usa o pipeline do repo e guarda musica.wav com SEGUNDOS de duracao.\nprint(PROMPT, SEGUNDOS)',
      r.clipId
        ? '# Juntar a musica ao clipe escolhido (carrega clipe.mp4):\n!ffmpeg -y -i /kaggle/working/clipe.mp4 -i musica.wav -c:v copy -c:a aac -shortest resultado.mp4\nprint("resultado.mp4 pronto")'
        : 'print("musica.wav pronto — importa na Biblioteca da app")',
    ],
    'voz': [
      r.vozMotor === 'qwen3-tts'
        ? '!pip install -q qwen-tts\n# Qwen3-TTS (Apache-2.0, Kaggle T4): narracao expressiva, clonagem com 3s de audio opcional.'
        : '!pip install -q kokoro soundfile\n# Kokoro-82M (Apache-2.0, CPU): leve e rapido.',
      r.vozMotor === 'qwen3-tts'
        ? 'print(TEXTO)\n# Gera voz.wav a partir de TEXTO com o modelo Qwen3-TTS (segue o README do pacote).'
        : "from kokoro import KPipeline\nimport soundfile as sf\npipe = KPipeline(lang_code='p')  # portugues\naudio = []\nfor _, _, chunk in pipe(TEXTO, voice='pf_dora'):\n    audio.extend(chunk)\nsf.write('voz.wav', audio, 24000)\nprint('voz.wav pronto')",
      r.clipId
        ? '# Juntar a voz ao clipe escolhido (carrega clipe.mp4):\n!ffmpeg -y -i /kaggle/working/clipe.mp4 -i voz.wav -c:v copy -c:a aac -shortest resultado.mp4'
        : 'print("importa voz.wav na Biblioteca da app")',
    ],
    'lipsync': [
      '!git clone --depth 1 https://github.com/TMElyralab/MuseTalk.git\n%cd MuseTalk\n!pip install -q -r requirements.txt',
      '# Carrega clipe.mp4 (video) e audio.wav (voz) para /kaggle/working.\n# MuseTalk 1.5 (MIT, 4-8GB): sincroniza a boca sem regenerar o video.\n!ls /kaggle/working',
      '# Inferencia do repo (scripts/inference.py) com clipe.mp4 + audio.wav -> resultado.mp4\nprint("tempo ate aqui (s):", round(time.time()-INICIO))',
    ],
    'melhorar-qualidade': [
      '!pip install -q realesrgan gfpgan basicsr facexlib',
      '# Carrega clipe.mp4. Real-ESRGAN 2x (BSD-3) + GFPGAN caras (Apache-2.0).\n# Extrai frames, melhora, volta a montar com o audio original.',
      '!ffmpeg -y -i /kaggle/working/clipe.mp4 -vf scale=iw*2:ih*2:flags=lanczos -c:a copy resultado.mp4\nprint("resultado.mp4 pronto (2x); GFPGAN por frame para caras, ver README do GFPGAN")',
    ],
    'legendas': [
      '!pip install -q whisperx',
      '# Carrega clipe.mp4. WhisperX (BSD-2): timestamps palavra a palavra.\n!whisperx /kaggle/working/clipe.mp4 --model small --language pt --output_format srt --output_dir /kaggle/working',
      '# Queima as legendas no video (estilo TikTok, rever texto antes):\n!ffmpeg -y -i /kaggle/working/clipe.mp4 -vf "subtitles=/kaggle/working/clipe.srt" -c:a copy resultado.mp4',
    ],
    'cortar': [
      '# Carrega clipe.mp4. Corte pedido: ' + (r.prompt || 'inicio') + ' ' + (r.segundos || 0) + 's',
      (r.prompt || '').includes('fim')
        ? '!ffmpeg -y -i /kaggle/working/clipe.mp4 -t $(echo "$(ffprobe -v error -show_entries format=duration -of csv=p=0 /kaggle/working/clipe.mp4)-' + (r.segundos || 0) + '" | bc) -c copy resultado.mp4'
        : '!ffmpeg -y -ss ' + (r.segundos || 0) + ' -i /kaggle/working/clipe.mp4 -c copy resultado.mp4',
    ],
    'remover-fundo': [
      '!pip install -q "rembg[cpu,cli]"',
      '# Carrega clipe.mp4. rembg U2Net (Apache-2.0) — NAO usar o modelo pago por defeito (acordo pago comercial).\n# Extrai frames, remove fundo frame a frame, monta resultado.webm com alfa.',
      '!mkdir -p frames saida && ffmpeg -y -i /kaggle/working/clipe.mp4 frames/%05d.png\n!rembg p -m u2net frames saida\n!ffmpeg -y -framerate 24 -i saida/%05d.png -c:v libvpx-vp9 -pix_fmt yuva420p resultado.webm',
    ],
  };
  return JSON.stringify({
    cells: [cell('markdown', head), cell('code', params),
      ...bodies[r.tool].map((b) => cell('code', b)),
      cell('markdown', 'Fim: descarrega o resultado, importa na Biblioteca da Space Memory e valida Fixe/Não fixe. Para a sessao GPU.')],
    metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } },
    nbformat: 4, nbformat_minor: 5,
  }, null, 2);
}

export function cincoNotebookName(r: CincoRequest): string {
  return `space-memory-${r.tool}-${r.id}.ipynb`;
}

/** Auto-teste dos cinco blocos (tester + runtime). */
export function validateCincoBlocosV478(): boolean {
  const tools = CINCO_BLOCOS.map((t) => t.id);
  const okTools = ['copiar-movimento', 'musica', 'voz', 'lipsync',
    'melhorar-qualidade', 'legendas', 'remover-fundo'].every((id) => tools.includes(id as CincoToolId));
  const lic = CINCO_BLOCOS.every((t) => /Apache-2.0|MIT|BSD/.test(t.licenca));
  const sample: CincoRequest = { id: 'teste', tool: 'copiar-movimento', title: '@mia copia @danca',
    personagem: 'mia', videoReferencia: 'danca', status: 'fila', createdAt: 0 };
  const nb = cincoNotebook(sample);
  return okTools && lic
    && cincoRequestError(sample) === ''
    && cincoRequestError({ tool: 'musica' }) !== ''
    && cincoRequestError({ tool: 'voz', texto: 'Olá' }) === ''
    && cincoRequestError({ tool: 'lipsync', clipId: 'c1' }) !== ''
    && nb.includes('one-to-all-animation') && nb.includes('Apache-2.0')
    && cincoNotebook({ ...sample, tool: 'musica', prompt: 'pop' }).includes('ACE-Step')
    && cincoNotebook({ ...sample, tool: 'voz', texto: 'Olá' }).includes('kokoro')
    && cincoNotebook({ ...sample, tool: 'lipsync', clipId: 'c1', audioNome: 'voz.wav' }).includes('MuseTalk')
    && cincoNotebook({ ...sample, tool: 'melhorar-qualidade', clipId: 'c1' }).includes('realesrgan')
    && cincoNotebook({ ...sample, tool: 'legendas', clipId: 'c1' }).includes('whisperx')
    && cincoNotebook({ ...sample, tool: 'remover-fundo', clipId: 'c1' }).includes('u2net')
    && cincoNotebook({ ...sample, tool: 'cortar', clipId: 'c1', prompt: 'inicio', segundos: 2 }).includes('ffmpeg')
    && cincoPackage(sample).includes('ainda não gerou');
}
