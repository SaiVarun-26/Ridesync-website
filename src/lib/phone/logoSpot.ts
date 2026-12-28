import { FRONT_Z, SCREEN_H, SCREEN_W } from "@/lib/phone/model";

/**
 * Where the RideSync logo sits on the sign-in screenshot (google_signin.webp,
 * 738 x 1600). Expressed in the phone's own model units, relative to the centre of
 * the glass.
 *
 * The app draws its own version of the mark, which has a slightly different shape
 * from the official artwork, so the two can never line up. The screenshot therefore
 * carries the official artwork (public/ridesync_logo.webp), centred on this spot at
 * this size and trimmed by half a pixel, so its soft edge stays hidden behind the
 * crisp logo of the intro. A new sign-in screenshot needs the same, or the intro
 * shows a double logo while it zooms out.
 */
const IMG_W = 738;
const IMG_H = 1600;
const RING_CX = 107.5;
const RING_CY = 637.5;
const RING_D = 108;

export const LOGO_SPOT = {
  /** Centre of the ring, right of centre is positive. */
  dx: (RING_CX / IMG_W - 0.5) * SCREEN_W,
  /** Centre of the ring, up is positive. */
  dy: (0.5 - RING_CY / IMG_H) * SCREEN_H,
  /** Outer diameter of the ring. */
  diam: (RING_D / IMG_W) * SCREEN_W,
  /** Depth of the glass in front of the phone centre. */
  z: FRONT_Z,
};