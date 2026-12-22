/**
 * Pre-rendered soft snow sprites. Drawing one small canvas image per flake is
 * far cheaper than building gradients every frame, and it gives a natural soft
 * edge without any glow.
 */
export interface SnowSprites {
  /** Smaller, crisper flake for the front of the snow field. */
  near: HTMLCanvasElement;
  /** Larger, softer, dimmer flake for the far field: a cheap depth blur. */
  far: HTMLCanvasElement;
}

const SIZE = 64;

function softDisc(peak: number, spread: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  const c = SIZE / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, `rgba(255,255,255,${peak})`);
  g.addColorStop(spread * 0.42, `rgba(255,255,255,${peak * 0.6})`);
  g.addColorStop(spread * 0.78, `rgba(255,255,255,${peak * 0.16})`);
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
  return canvas;
}

export function makeSprites(): SnowSprites {
  return { near: softDisc(0.95, 0.82), far: softDisc(0.46, 1) };
}
