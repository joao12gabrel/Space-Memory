// mediabunny-webcodecs-fotogramas-v248: fotogramas leves de video local.
// Mediabunny (MPL-2.0) le o contentor e o WebCodecs do proprio browser/
// telemovel descodifica (hardware quando existe) — sem ffmpeg.wasm pesado,
// sem enviar/guardar o video. Carregado lazy so quando ha video local.
// Se nao houver WebCodecs/codec suportado, devolve null e o chamador usa o
// fallback <video>+seek+canvas (webReader.analyzeLocalVideoFile).
import type { VideoKeyframe } from '../types/spaceMemory';

export const mediabunnyFramesVersion = 'mediabunny-webcodecs-fotogramas-v248';

export interface MediabunnyFramesResult {
  frames: VideoKeyframe[];
  durationSec: number;
  width: number;
  height: number;
}

export function frameTimestamps(durationSec: number): number[] {
  if (!Number.isFinite(durationSec) || durationSec <= 0.3) return [];
  return [0.05, 0.35, 0.65, 0.92].map((ratio) =>
    Math.min(Math.max(0.1, durationSec * ratio), Math.max(0.1, durationSec - 0.1)),
  );
}

export function formatFrameTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function hasWebCodecs(): boolean {
  return typeof globalThis !== 'undefined'
    && typeof (globalThis as { VideoDecoder?: unknown }).VideoDecoder === 'function';
}

const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
  Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout mediabunny')), ms)),
  ]);

/**
 * Extrai ate 4 fotogramas JPEG pequenos do ficheiro local via
 * Mediabunny+WebCodecs. Devolve null (nunca lanca) quando nao da, para o
 * fallback assumir. O ficheiro nunca sai do aparelho.
 */
export async function extractFramesMediabunny(file: File): Promise<MediabunnyFramesResult | null> {
  if (!hasWebCodecs() || typeof document === 'undefined') return null;
  let input: { dispose?: () => void } | null = null;
  try {
    const mb = await withTimeout(import('mediabunny'), 15000);
    // So formatos de video (MP4/MOV/WebM/Matroska) p/ chunk lazy mais leve.
    const inp = new mb.Input({
      source: new mb.BlobSource(file),
      formats: [new mb.Mp4InputFormat(), mb.QTFF, mb.WEBM, mb.MATROSKA],
    });
    input = inp as { dispose?: () => void };
    const track = await withTimeout(inp.getPrimaryVideoTrack(), 10000);
    if (!track) return null;
    if (!(await withTimeout(track.canDecode(), 10000).catch(() => false))) return null;
    const durationSec = await withTimeout(inp.computeDuration(), 10000).catch(() => 0);
    const timestamps = frameTimestamps(durationSec);
    if (!timestamps.length) return null;

    const width = track.displayWidth || 640;
    const height = track.displayHeight || 360;
    const targetW = Math.min(360, width);
    const targetH = Math.max(180, Math.round((targetW / Math.max(1, width)) * height));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const sink = new mb.VideoSampleSink(track);
    const frames: VideoKeyframe[] = [];
    const collect = async () => {
      for await (const sample of sink.samplesAtTimestamps(timestamps)) {
        if (!sample) continue;
        try {
          sample.draw(ctx, 0, 0, targetW, targetH);
          frames.push({
            timeLabel: formatFrameTime(sample.timestamp),
            dataUrl: canvas.toDataURL('image/jpeg', 0.62),
          });
        } finally {
          sample.close();
        }
      }
    };
    await withTimeout(collect(), 20000);
    if (!frames.length) return null;
    return { frames: frames.slice(0, 4), durationSec, width, height };
  } catch {
    return null; // fallback <video>+seek assume
  } finally {
    try { input?.dispose?.(); } catch { /* noop */ }
  }
}

export function validateMediabunnyFrames(): boolean {
  const ts = frameTimestamps(100);
  return mediabunnyFramesVersion.includes('v248')
    && ts.length === 4
    && ts[0] >= 0.1 && ts[3] < 100
    && frameTimestamps(0).length === 0
    && formatFrameTime(65) === '1:05'
    && typeof hasWebCodecs() === 'boolean';
}
