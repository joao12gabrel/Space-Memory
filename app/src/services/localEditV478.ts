// edicao-leve-local-v478: ffmpeg.wasm so quando a pessoa edita
// (lazy load do CDN, nao pesa no arranque) — cortar, juntar audio,
// legendas simples e converter formato no telemovel, sem GPU nem
// tokens. Aviso honesto: videos longos demoram no telemovel; se
// falhar, o pedido Kaggle continua como reserva.

export type LocalEditOp = 'cortar-inicio' | 'cortar-fim' | 'juntar-audio' | 'legendas' | 'converter-916' | 'converter-11' | 'converter-169';

export const LOCAL_EDIT_NOTE = 'Edição leve no telemóvel (ffmpeg.wasm, sem GPU nem tokens). Vídeos longos demoram e gastam bateria — clipes curtos são o ideal. O motor só carrega quando editas.';

let ffmpegPromise: Promise<any> | null = null;
async function loadFfmpeg(onNote: (m: string) => void): Promise<any> {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      onNote('A carregar o editor leve (ffmpeg.wasm, só agora)…');
      // @ts-ignore modulo CDN carregado so ao editar
      const mod: any = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js');
      // @ts-ignore modulo CDN carregado so ao editar
      const util: any = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js');
      const ff = new mod.FFmpeg();
      const base = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
      await ff.load({
        coreURL: await util.toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await util.toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      return { ff, util };
    })();
  }
  return ffmpegPromise;
}

const dataUrlToBytes = (url: string): Uint8Array => {
  const b64 = url.split(',')[1] || '';
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

export async function runLocalEdit(
  op: LocalEditOp,
  clipUrl: string,
  opts: { segundos?: number; audioUrl?: string; legenda?: string; onNote?: (m: string) => void } = {},
): Promise<Blob> {
  if (!clipUrl.startsWith('data:')) throw new Error('Edição local precisa do clipe guardado neste telemóvel (não só link). Importa o ficheiro primeiro.');
  const onNote = opts.onNote || (() => {});
  const { ff } = await loadFfmpeg(onNote);
  onNote('A editar no telemóvel… vídeos longos demoram.');
  await ff.writeFile('entrada.mp4', dataUrlToBytes(clipUrl));
  const args: string[] = [];
  if (op === 'cortar-inicio') args.push('-ss', String(opts.segundos || 2), '-i', 'entrada.mp4', '-c', 'copy', 'saida.mp4');
  else if (op === 'cortar-fim') args.push('-i', 'entrada.mp4', '-t', String(Math.max(1, (opts.segundos || 5))), '-c', 'copy', 'saida.mp4');
  else if (op === 'juntar-audio') {
    if (!opts.audioUrl?.startsWith('data:')) throw new Error('Escolhe um áudio da Biblioteca de áudio primeiro.');
    await ff.writeFile('audio.wav', dataUrlToBytes(opts.audioUrl));
    args.push('-i', 'entrada.mp4', '-i', 'audio.wav', '-c:v', 'copy', '-c:a', 'aac', '-shortest', 'saida.mp4');
  } else if (op === 'legendas') {
    const texto = (opts.legenda || '').trim() || 'Space Memory';
    await ff.writeFile('legenda.srt', new TextEncoder().encode(`1\n00:00:00,000 --> 00:00:10,000\n${texto}\n`));
    args.push('-i', 'entrada.mp4', '-vf', 'subtitles=legenda.srt:force_style=FontSize=22,Alignment=2', '-c:a', 'copy', 'saida.mp4');
  } else {
    const vf = op === 'converter-916' ? 'crop=ih*9/16:ih,scale=720:1280'
      : op === 'converter-11' ? 'crop=min(iw\\,ih):min(iw\\,ih),scale=720:720'
      : 'crop=iw:iw*9/16,scale=1280:720';
    args.push('-i', 'entrada.mp4', '-vf', vf, '-c:a', 'copy', 'saida.mp4');
  }
  const code = await ff.exec(args);
  if (code !== 0) throw new Error('O editor local falhou neste clipe — usa o pedido Kaggle como reserva.');
  const data = await ff.readFile('saida.mp4');
  return new Blob([data.buffer as ArrayBuffer], { type: 'video/mp4' });
}

export function validateLocalEditV478(): boolean {
  return LOCAL_EDIT_NOTE.includes('ffmpeg.wasm') && LOCAL_EDIT_NOTE.includes('demoram')
    && LOCAL_EDIT_NOTE.includes('só quando editas');
}
