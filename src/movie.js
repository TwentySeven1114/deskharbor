import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { paint, WIDTH, HEIGHT } from './world.js';
import { clock } from './day.js';

export async function movie(track, seed, progress, source) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d', { willReadFrequently: true, alpha: false });
  const gif = GIFEncoder(),
    frames = 96;
  for (let i = 0; i < frames; i++) {
    const q = Math.min(1, i / (frames - 8));
    const s = track.at(q);
    paint(ctx, { ...s, seed, t: (i / 8) * 2 });
    ctx.fillStyle = '#152941df';
    ctx.fillRect(8, 8, source === 'demo' ? 104 : 60, 19);
    ctx.fillStyle = '#fff5cd';
    ctx.font = 'bold 12px monospace';
    ctx.fillText((source === 'demo' ? 'DEMO · ' : '') + clock(s.minute), 15, 22);
    ctx.fillStyle = '#152941df';
    ctx.fillRect(371, 213, 101, 19);
    ctx.fillStyle = '#ffe49a';
    ctx.fillText('DeskHarbor', 385, 227);
    const rgba = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
    const palette = quantize(rgba, 256, { format: 'rgb565' });
    const pixels = applyPalette(rgba, palette, 'rgb565');
    gif.writeFrame(pixels, WIDTH, HEIGHT, { palette, delay: i % 2 ? 120 : 130, repeat: 0 });
    if (i % 3 === 0) {
      progress(i + 1, frames);
      await new Promise((resolve) => setTimeout(resolve, 4));
    }
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}
