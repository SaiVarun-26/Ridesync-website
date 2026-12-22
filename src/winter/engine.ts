/**
 * Winter snow engine.
 *
 * A self-contained 2D canvas overlay with its own requestAnimationFrame loop.
 * It reads the page (scroll position, element rectangles, the shared phone
 * state) but never writes to it: no DOM inside the app is changed, no GSAP
 * timeline is touched, no Three.js object is read or moved. Remove the canvas
 * and the site behaves exactly as it does without this module.
 */
import { readPhoneFrame, type PhoneFrame } from "./phone";
import { makeSprites } from "./sprites";
import { collectSurfaces, measureSurfaces, type Cap, type Surface } from "./surfaces";

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Frame-rate independent smoothing factor. */
const soften = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

/** One falling snowflake. */
interface Flake {
  x: number;
  y: number;
  /** Radius, CSS pixels. */
  r: number;
  /** Fall speed, CSS pixels per second. */
  vy: number;
  /** 0 = far (soft, dim, slow), 1 = near (crisp, bright, fast). */
  depth: number;
  /** Resting opacity at full intensity. */
  alpha: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  windMul: number;
  twinkle: number;
}

/** A piece of snow that fell off the phone. */
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  age: number;
  life: number;
}

/** Snow resting on a phone bezel. Edge: 0 top, 1 bottom, 2 left, 3 right. */
type Edge = 0 | 1 | 2 | 3;
interface Cling {
  edge: Edge;
  /** 0..1 along the edge. */
  u: number;
  /** How far in from the outer edge, CSS pixels. */
  inset: number;
  r: number;
  alpha: number;
  age: number;
  life: number;
}

function newFlake(): Flake {
  return {
    x: 0,
    y: 0,
    r: 1,
    vy: 30,
    depth: 0.5,
    alpha: 0.5,
    swayAmp: 8,
    swayFreq: 0.2,
    phase: 0,
    windMul: 1,
    twinkle: 1,
  };
}

/** Where a resting speck sits on the phone right now. */
function clingPos(c: Cling, fr: PhoneFrame): { x: number; y: number } {
  // Keep resting snow off the rounded corners.
  const hw = Math.max(1, fr.w / 2 - fr.w * 0.2);
  const hh = Math.max(1, fr.h / 2 - fr.w * 0.2);
  switch (c.edge) {
    case 0:
      return { x: fr.cx - hw + c.u * hw * 2, y: fr.cy - fr.h / 2 + c.inset };
    case 1:
      return { x: fr.cx - hw + c.u * hw * 2, y: fr.cy + fr.h / 2 - c.inset };
    case 2:
      return { x: fr.cx - fr.w / 2 + c.inset, y: fr.cy - hh + c.u * hh * 2 };
    default:
      return { x: fr.cx + fr.w / 2 - c.inset, y: fr.cy - hh + c.u * hh * 2 };
  }
}

export class WinterEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly near: HTMLCanvasElement;
  private readonly far: HTMLCanvasElement;
  /** True only on the home page, where the phone scene exists. */
  private readonly hasPhone: boolean;

  private w = 1;
  private h = 1;
  private dpr = 1;
  /** Lowered to 1 if the device cannot hold the frame rate. */
  private dprCap = 2;

  private flakes: Flake[] = [];
  private bits: Bit[] = [];
  private clings: Cling[] = [];
  private surfaces: Surface[] = [];

  private baseCount = 80;
  private targetCount = 80;
  private minCount = 24;
  private reduced = false;

  /** 0 = no snow on screen, 1 = full snow field. Animated, never snapped. */
  private intensity = 0;
  private target = 0;

  private running = false;
  private raf = 0;
  private last = 0;
  /** Animation time, seconds. Drives wind and sway. */
  private t = 0;
  private wind = 0;
  private scroll = 0;

  private warmup = 0;
  private fpsFrames = 0;
  private fpsTime = 0;
  private slow = 0;
  private fast = 0;
  /** Time banked between drawn frames (limits work on 90/120 Hz screens). */
  private accum = 0;

  private nextScan = 0;
  private nextMeasure = 0;

  private frame: PhoneFrame | null = null;
  private prevPhone: { cx: number; cy: number; yaw: number } | null = null;
  private phoneVel = { x: 0, y: 0, a: 0 };
  private motion = 0;

  private resizeTimer = 0;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, opts: { reduced: boolean }) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Winter: 2D canvas is not available.");
    this.canvas = canvas;
    this.ctx = ctx;
    const sprites = makeSprites();
    this.near = sprites.near;
    this.far = sprites.far;
    this.reduced = opts.reduced;
    this.hasPhone = !!document.querySelector('[data-pose="hero"]');

    this.applySize();
    this.baseCount = this.pickBase();
    this.targetCount = this.baseCount;
    this.minCount = Math.max(16, Math.round(this.baseCount * 0.3));
    this.ensurePool(this.baseCount);
    this.spawnAll();
    this.scanSurfaces();

    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("resize", this.onResize);
    window.addEventListener("orientationchange", this.onResize);
  }

  /* ------------------------------------------------------------------ public */

  /** Fade the snow in. */
  start(): void {
    if (this.destroyed) return;
    this.target = 1;
    this.warmup = 0.9;
    this.nextScan = 0;
    this.resume();
  }

  /** Fade the snow out. The loop stops itself once the overlay is empty. */
  stop(): void {
    this.target = 0;
  }

  setReduced(reduced: boolean): void {
    if (this.reduced === reduced) return;
    this.reduced = reduced;
    const ratio = this.baseCount > 0 ? this.targetCount / this.baseCount : 1;
    this.baseCount = this.pickBase();
    this.minCount = Math.max(12, Math.round(this.baseCount * 0.3));
    this.ensurePool(this.baseCount);
    this.setTargetCount(clamp(Math.round(this.baseCount * ratio), this.minCount, this.baseCount));
  }

  destroy(): void {
    this.destroyed = true;
    this.pause();
    window.clearTimeout(this.resizeTimer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("orientationchange", this.onResize);
  }

  /* --------------------------------------------------------------- lifecycle */

  private resume(): void {
    if (this.running || this.destroyed || document.hidden) return;
    this.running = true;
    this.last = 0;
    this.fpsFrames = 0;
    this.fpsTime = 0;
    this.raf = requestAnimationFrame(this.loop);
  }

  private pause(): void {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
    this.fpsFrames = 0;
    this.fpsTime = 0;
  }

  private onVisibility = (): void => {
    if (document.hidden) {
      this.pause();
    } else if (this.target > 0.5 || this.intensity > 0.004) {
      this.resume();
    }
  };

  private onResize = (): void => {
    window.clearTimeout(this.resizeTimer);
    // Wait for the orientation change to settle, then rescale in one go.
    this.resizeTimer = window.setTimeout(() => this.resize(), 140);
  };

  private loop = (now: number): void => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    if (!this.last) {
      this.last = now;
      return;
    }
    const raw = (now - this.last) / 1000;
    this.last = now;
    // Snow is slow and soft: 60 drawn frames a second is plenty. On a 90 or
    // 120 Hz screen the extra ticks are skipped, so the work (and the battery)
    // stays the same as on a 60 Hz screen.
    this.accum += raw;
    if (this.accum < 0.016) return;
    const dt = Math.min(Math.max(this.accum, 0), 0.05);
    this.accum = 0;
    this.t += dt;
    this.adapt(raw);
    this.step(dt);
    this.render();
    if (this.target < 0.5 && this.intensity < 0.01) this.finishOff();
  };

  private finishOff(): void {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.intensity = 0;
    this.target = 0;
    this.clings = [];
    this.bits = [];
    this.prevPhone = null;
    this.phoneVel.x = this.phoneVel.y = this.phoneVel.a = 0;
    this.motion = 0;
    for (const s of this.surfaces) s.caps = [];
    this.clearCanvas();
  }

  /* ------------------------------------------------------------------- setup */

  private applySize(): void {
    const w = (this.w = Math.max(1, window.innerWidth));
    const h = (this.h = Math.max(1, window.innerHeight));
    // Snow is soft, so the canvas never needs the full retina resolution. This
    // keeps the fill cost low on high-density screens.
    const cap = w < 768 ? 1.25 : 1.5;
    this.dpr = Math.min(window.devicePixelRatio || 1, Math.min(cap, this.dprCap));
    this.canvas.width = Math.max(1, Math.round(w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(h * this.dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  private clearCanvas(): void {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
  }

  private resize(): void {
    if (this.destroyed) return;
    const oldW = this.w;
    const oldH = this.h;
    this.applySize();
    const sx = this.w / oldW;
    const sy = this.h / oldH;
    for (const f of this.flakes) {
      f.x *= sx;
      f.y *= sy;
    }
    this.bits = [];
    this.nextScan = 0;
    this.nextMeasure = 0;

    // New width may mean a new particle budget (phone to tablet, and so on).
    const base = this.pickBase();
    this.baseCount = base;
    this.minCount = Math.max(12, Math.round(base * 0.3));
    this.ensurePool(base);
    this.targetCount = base;
    this.slow = 0;
    this.fast = 0;
  }

  /** Particles for this screen size and this device. */
  private pickBase(): number {
    const w = window.innerWidth;
    let base = w >= 1280 ? 250 : w >= 768 ? 150 : 80;
    const nav = navigator as Navigator & { hardwareConcurrency?: number; deviceMemory?: number };
    const cores = nav.hardwareConcurrency ?? 8;
    const memory = nav.deviceMemory ?? 8;
    const lowEnd = cores <= 4 || memory <= 4;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (lowEnd) base = Math.round(base * 0.65);
    else if (coarse && w < 768) base = Math.round(base * 0.9);
    if (this.reduced) base = Math.round(base * 0.25);
    return Math.max(20, base);
  }

  private ensurePool(n: number): void {
    while (this.flakes.length < n) {
      const f = newFlake();
      // New flakes start spread over the whole height, never in a line at the top.
      this.spawnFlake(f, false);
      this.flakes.push(f);
    }
  }

  private setTargetCount(n: number): void {
    const next = clamp(Math.round(n), 1, this.flakes.length);
    const prev = this.targetCount;
    this.targetCount = next;
    if (next > prev) {
      // Fresh flakes start spread over the whole height so the new ones never
      // appear in a line at the top.
      for (let i = prev; i < next; i++) this.spawnFlake(this.flakes[i], false);
    }
  }

  private spawnFlake(f: Flake, top: boolean): void {
    const w = this.w;
    const h = this.h;
    const depth = Math.random();
    const scale = clamp(h / 900, 0.6, 1.35);
    f.depth = depth;
    f.r = (0.7 + Math.pow(Math.random(), 2.2) * 1.7) * (0.82 + depth * 0.45);
    f.vy = (16 + depth * 52) * scale * rand(0.8, 1.25);
    f.alpha = clamp(0.38 + depth * 0.44 + rand(-0.06, 0.12), 0.22, 0.9);
    f.swayAmp = rand(4, 20) * (0.5 + depth * 0.7);
    f.swayFreq = rand(0.08, 0.32);
    f.phase = rand(0, TAU);
    f.windMul = rand(0.6, 1.4);
    f.twinkle = rand(0.5, 1.9);
    f.x = rand(-0.08 * w, 1.08 * w);
    f.y = top ? -rand(16, 90) : rand(-0.05 * h, h);
  }

  private spawnAll(): void {
    for (const f of this.flakes) this.spawnFlake(f, false);
  }

  /* ----------------------------------------------------------------- physics */

  private adapt(raw: number): void {
    if (this.target < 0.5) {
      this.fpsFrames = 0;
      this.fpsTime = 0;
      return;
    }
    if (this.warmup > 0) {
      this.warmup -= raw;
      return;
    }
    this.fpsFrames++;
    this.fpsTime += raw;
    if (this.fpsTime < 1) return;
    const fps = this.fpsFrames / this.fpsTime;
    this.fpsFrames = 0;
    this.fpsTime = 0;

    if (fps < 48) {
      this.fast = 0;
      this.slow++;
      if (this.slow >= 2) {
        this.slow = 0;
        const next = Math.round(this.targetCount * 0.82);
        if (next >= this.minCount && next < this.targetCount) {
          this.setTargetCount(next);
        } else if (fps < 40 && this.dprCap > 1) {
          // Still slow at the minimum count: lower the render resolution.
          this.dprCap = 1;
          this.applySize();
        }
      }
    } else if (fps > 57) {
      this.slow = 0;
      this.fast++;
      if (this.fast >= 4 && this.targetCount < this.baseCount) {
        this.fast = 0;
        this.setTargetCount(Math.min(this.baseCount, Math.round(this.targetCount * 1.12) + 1));
      }
    }
  }

  private step(dt: number): void {
    const w = this.w;
    const h = this.h;

    this.intensity += (this.target - this.intensity) * soften(dt, 2.4);
    if (this.target < 0.5 && this.intensity < 0.01) this.intensity = 0;
    if (this.intensity < 0.004) return;

    this.scroll = window.scrollY || 0;

    // A gentle, slowly shifting wind. Two slow sines plus a faint gust.
    this.wind =
      (Math.sin(this.t * 0.061) * 0.55 + Math.sin(this.t * 0.017 + 1.7) * 0.45) * 15 +
      Math.sin(this.t * 0.131 + 0.4) * 3.5;
    const slow = this.reduced ? 0.4 : 1;

    const fr = this.hasPhone ? readPhoneFrame(w, h) : null;
    this.frame = fr;
    this.trackPhone(fr, dt);
    this.updateSurfaces(dt);

    const phone = fr && fr.visible > 0.2 ? fr : null;
    const pTop = phone ? phone.cy - phone.h / 2 : 0;
    const pBottom = phone ? phone.cy + phone.h / 2 : 0;

    for (let i = 0; i < this.targetCount; i++) {
      const f = this.flakes[i];
      const prevX = f.x;
      const prevY = f.y;
      const wind = this.wind * (0.35 + 0.65 * f.depth) * f.windMul * slow;
      const sway = Math.cos(this.t * f.swayFreq * TAU + f.phase) * f.swayAmp * slow;
      f.x += (wind + sway) * dt;
      f.y += f.vy * slow * dt;

      // Leave and re-enter with fresh properties, so nothing visibly repeats.
      if (f.y - f.r > h + 6) {
        this.spawnFlake(f, true);
        continue;
      }
      if (f.x < -60 || f.x > w + 60) {
        this.spawnFlake(f, true);
        continue;
      }

      // Landing on the phone: only flakes that are near enough and pass the
      // edges. The display itself is left almost clear.
      if (phone && f.depth > 0.3) {
        if (this.tryLandPhone(f, prevX, prevY, phone, pTop, pBottom)) {
          this.spawnFlake(f, true);
          continue;
        }
      }

      // Landing on a button, pill or divider.
      if (f.depth > 0.25 && this.tryLandSurface(f, prevY, h)) {
        this.spawnFlake(f, true);
        continue;
      }
    }

    // Loose snow that fell off the phone.
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i];
      b.age += dt;
      if (b.age >= b.life || b.y > h + 20) {
        this.bits.splice(i, 1);
        continue;
      }
      b.vx += this.wind * 0.25 * dt;
      b.vy += 150 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
  }

  private tryLandPhone(
    f: Flake,
    prevX: number,
    prevY: number,
    fr: PhoneFrame,
    top: number,
    bottom: number,
  ): boolean {
    const left = fr.cx - fr.w / 2;
    const right = fr.cx + fr.w / 2;
    // Flat part of each edge, clear of the rounded corners.
    const hw = Math.max(1, fr.w / 2 - fr.w * 0.2);
    const hh = Math.max(1, fr.h / 2 - fr.w * 0.2);
    const x0 = fr.cx - hw;
    const x1 = fr.cx + hw;
    const y0 = fr.cy - hh;
    const y1 = fr.cy + hh;

    // Top bezel: flakes collect on the top edge.
    if (f.x > x0 && f.x < x1 && prevY < top && f.y >= top) {
      if (Math.random() < 0.5) this.addCling(0, (f.x - x0) / (x1 - x0), f);
      return true;
    }
    // Bottom bezel: gathers near the bottom edge.
    if (f.x > x0 && f.x < x1 && prevY < bottom && f.y >= bottom) {
      if (Math.random() < 0.45) this.addCling(1, (f.x - x0) / (x1 - x0), f);
      return true;
    }
    // Sides.
    if (f.y > y0 && f.y < y1) {
      if (prevX < left && f.x >= left && Math.random() < 0.35) {
        this.addCling(2, (f.y - y0) / (y1 - y0), f);
        return true;
      }
      if (prevX > right && f.x <= right && Math.random() < 0.35) {
        this.addCling(3, (f.y - y0) / (y1 - y0), f);
        return true;
      }
    }
    return false;
  }

  private addCling(edge: Edge, u: number, f: Flake): void {
    if (this.clings.length >= 120) this.clings.shift();
    this.clings.push({
      edge,
      u: clamp(u, 0, 1),
      inset: rand(0.4, 1.8),
      r: clamp(f.r * 0.8, 0.45, 1.7),
      alpha: clamp(f.alpha * 0.85, 0.25, 0.75),
      age: 0,
      life: rand(6, 15),
    });
  }

  private tryLandSurface(f: Flake, prevY: number, h: number): boolean {
    const { scroll, surfaces } = this;
    for (let i = 0; i < surfaces.length; i++) {
      const s = surfaces[i];
      const top = s.top - (scroll - s.measuredScroll);
      if (top < -4 || top > h + 4 || s.width < 40) continue;
      if (prevY < top + 1 && f.y >= top && f.x > s.left + 8 && f.x < s.left + s.width - 8) {
        if (Math.random() < 0.16) this.addCap(s, (f.x - s.left) / s.width, f);
        return true;
      }
    }
    return false;
  }

  private addCap(s: Surface, u: number, f: Flake): void {
    const max = clamp(Math.floor(s.width / 24), 2, 14);
    if (s.caps.length >= max) {
      // At the cap: the oldest snow starts to melt before new snow stays.
      const oldest = s.caps.find((c) => !c.dying);
      if (oldest) oldest.dying = true;
      if (s.caps.length >= max + 4) return;
    }
    const cap: Cap = {
      u: clamp(u, 0.04, 0.96),
      r: clamp(f.r * 0.55, 0.4, 1),
      alpha: clamp(f.alpha * 0.75, 0.2, 0.6),
      age: 0,
      life: rand(9, 20),
      dying: false,
    };
    s.caps.push(cap);
  }

  private trackPhone(fr: PhoneFrame | null, dt: number): void {
    if (!fr || fr.visible <= 0.04) {
      this.prevPhone = null;
      this.motion = 0;
      this.decayClings(dt, 1.6);
      return;
    }

    if (this.prevPhone) {
      const vx = (fr.cx - this.prevPhone.cx) / dt;
      const vy = (fr.cy - this.prevPhone.cy) / dt;
      const va = (fr.yaw - this.prevPhone.yaw) / dt;
      const k = soften(dt, 10);
      this.phoneVel.x += (vx - this.phoneVel.x) * k;
      this.phoneVel.y += (vy - this.phoneVel.y) * k;
      this.phoneVel.a += (va - this.phoneVel.a) * k;
    }
    this.prevPhone = { cx: fr.cx, cy: fr.cy, yaw: fr.yaw };

    const speed = Math.hypot(this.phoneVel.x, this.phoneVel.y);
    this.motion = clamp(
      clamp((speed - 25) / 220, 0, 1) + clamp((Math.abs(this.phoneVel.a) - 0.12) / 0.9, 0, 1),
      0,
      1.6,
    );

    if (this.motion < 0.02) return;

    for (let i = this.clings.length - 1; i >= 0; i--) {
      const c = this.clings[i];
      // Some snow falls off as small particles.
      if (Math.random() < this.motion * dt * 3.2) {
        if (this.bits.length < 90) {
          const p = clingPos(c, fr);
          this.bits.push({
            x: p.x,
            y: p.y,
            vx: this.phoneVel.x * 0.3 + rand(-16, 16),
            vy: Math.max(0, this.phoneVel.y * 0.25) + rand(8, 34),
            r: c.r,
            alpha: c.alpha,
            age: 0,
            life: rand(0.5, 1.3),
          });
        }
        this.clings.splice(i, 1);
        continue;
      }
      // The rest slides away and dissolves.
      c.alpha -= this.motion * dt * 0.85;
      c.inset += this.motion * dt * 1.6;
      if (c.alpha <= 0.05) this.clings.splice(i, 1);
    }
  }

  private decayClings(dt: number, rate: number): void {
    for (let i = this.clings.length - 1; i >= 0; i--) {
      const c = this.clings[i];
      c.alpha -= rate * dt;
      if (c.alpha <= 0.05) this.clings.splice(i, 1);
    }
  }

  private scanSurfaces(): void {
    const fresh = collectSurfaces();
    const byEl = new Map<Element, Surface>();
    for (const s of this.surfaces) byEl.set(s.el, s);

    this.surfaces = fresh.map((s) => {
      const prev = byEl.get(s.el);
      return prev ?? s;
    });
    if (this.surfaces.length) measureSurfaces(this.surfaces, window.scrollY || 0);
  }

  private updateSurfaces(dt: number): void {
    const now = performance.now();
    if (now > this.nextScan) {
      this.scanSurfaces();
      this.nextScan = now + 1600;
      this.nextMeasure = 0;
    }
    if (now > this.nextMeasure) {
      measureSurfaces(this.surfaces, this.scroll);
      this.nextMeasure = now + 160;
    }
    for (const s of this.surfaces) {
      for (let i = s.caps.length - 1; i >= 0; i--) {
        const c = s.caps[i];
        c.age += dt;
        if (c.dying) {
          c.alpha -= dt * 1.3;
          if (c.alpha <= 0.02) s.caps.splice(i, 1);
        } else if (c.age > c.life) {
          c.dying = true;
        }
      }
    }
  }

  /* ------------------------------------------------------------------ render */

  private render(): void {
    const { ctx, w, h } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const I = this.intensity;
    if (I <= 0.002) return;

    const { near, far } = this;
    ctx.globalCompositeOperation = "source-over";

    // Thin snow resting on buttons, pills and dividers.
    for (const s of this.surfaces) {
      if (!s.caps.length) continue;
      const top = s.top - (this.scroll - s.measuredScroll);
      if (top < -6 || top > h + 6) continue;
      for (const c of s.caps) {
        if (c.alpha <= 0.01) continue;
        const x = s.left + c.u * s.width;
        const y = top - 0.6;
        const d = c.r * 4.2;
        ctx.globalAlpha = Math.min(1, c.alpha * I);
        ctx.drawImage(far, x - d / 2, y - d / 2, d, d);
      }
    }

    // Snow resting on the phone bezel.
    const fr = this.frame;
    if (fr && fr.visible > 0.04) {
      for (const c of this.clings) {
        const p = clingPos(c, fr);
        const left = c.life - c.age;
        const fade = left < 1.2 ? clamp(left / 1.2, 0, 1) : 1;
        const a = c.alpha * fade * I;
        if (a <= 0.01) continue;
        const d = c.r * 3.6;
        ctx.globalAlpha = Math.min(1, a);
        ctx.drawImage(far, p.x - d / 2, p.y - d / 2, d, d);
      }
    }

    // Falling snow.
    for (let i = 0; i < this.targetCount; i++) {
      const f = this.flakes[i];
      const twinkle = 0.84 + 0.16 * Math.sin(this.t * f.twinkle + f.phase);
      ctx.globalAlpha = Math.min(1, f.alpha * twinkle * I);
      if (f.depth < 0.42) {
        const r = f.r * 1.75;
        ctx.drawImage(far, f.x - r, f.y - r, r * 2, r * 2);
      } else {
        const r = f.r;
        ctx.drawImage(near, f.x - r, f.y - r, r * 2, r * 2);
      }
    }

    // Snow that fell off the phone.
    for (const b of this.bits) {
      const k = clamp(1 - b.age / b.life, 0, 1);
      const a = b.alpha * k * I;
      if (a <= 0.01) continue;
      ctx.globalAlpha = Math.min(1, a);
      const r = b.r * (0.6 + 0.4 * k);
      ctx.drawImage(near, b.x - r, b.y - r, r * 2, r * 2);
    }

    ctx.globalAlpha = 1;
  }
}
