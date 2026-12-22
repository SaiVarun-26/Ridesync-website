/**
 * Read-only estimate of where the phone is on screen.
 *
 * This mirrors the projection in `components/phone/PhoneStage.tsx` with the same
 * constants, but it only READS the shared `phone` state. It never writes it and
 * never touches Three.js, so the scene and its GSAP timelines are untouched.
 *
 * The phone model is not imported on purpose: `lib/phone/model.ts` pulls in
 * Three.js, and the document pages must stay free of that download.
 */
import { phone } from "@/lib/experience";
import { SCREEN_FX } from "@/lib/phone/screenFx";

export interface PhoneFrame {
  /** Centre of the phone, in viewport CSS pixels. */
  cx: number;
  cy: number;
  /** Projected width and height, in CSS pixels. */
  w: number;
  h: number;
  /** Combined yaw, used to scale the width for rotation. */
  yaw: number;
  /** 0..1: how visible the phone is right now. */
  visible: number;
}

/** PHONE_WIDTH / PHONE_HEIGHT in `lib/phone/model.ts` (0.984 / 2.024). */
const ASPECT = 0.984 / 2.024;
const MAX_SCREEN = SCREEN_FX.length - 1;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type FxKey = "x" | "y" | "rotY" | "scale";

function mix(i: number, frac: number, key: FxKey): number {
  const a = SCREEN_FX[clamp(i, 0, MAX_SCREEN)][key];
  const b = SCREEN_FX[clamp(i + 1, 0, MAX_SCREEN)][key];
  return a * (1 - frac) + b * frac;
}

/** Returns null when the phone is not shown or has faded out. */
export function readPhoneFrame(vw: number, vh: number): PhoneFrame | null {
  const visible = clamp(phone.opacity * phone.intro, 0, 1);
  if (visible < 0.04) return null;

  const sc = clamp(phone.screen, 0, MAX_SCREEN);
  const i = Math.floor(sc);
  const frac = sc - i;
  const fxX = mix(i, frac, "x");
  const fxY = mix(i, frac, "y");
  const fxRotY = mix(i, frac, "rotY");
  const fxScale = mix(i, frac, "scale");

  // Same as PhoneStage: projected height = phone.h of the viewport, times the
  // per-screen scale and the small settle factors (dip, intro, lock).
  const settle = (1 - 0.07 * phone.dip) * (0.96 + 0.04 * Math.max(phone.intro, phone.lock));
  const h = Math.max(1, phone.h * vh * fxScale * settle);
  if (h < vh * 0.04) return null;

  const yaw = phone.rotY + fxRotY;
  const w = h * ASPECT * Math.max(0.2, Math.cos(yaw));

  return {
    cx: vw / 2 + (phone.x + fxX) * vw,
    cy: vh / 2 - (phone.y + fxY) * vh,
    w,
    h,
    yaw,
    visible,
  };
}
