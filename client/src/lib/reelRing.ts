/* ─────────────────────────────────────────────────────────────
   Ring geometry for the Work carousel.

   Every card has a resting angle on a cylinder (0° = far centre, facing
   the camera; ±180° = nearest the camera). One pure function turns an
   angle into a pose, and two numbers drive the whole entrance:

     formation 0 → 1   cards are dealt from a single stack around the ring
     expansion 0 → 1   a small tilted ring seen from outside opens into a
                       large level ring with the camera standing inside it

   CSS perspective places the camera at z = +perspective. `dolly` pushes
   the ring's centre towards the camera, so at the end the camera sits
   near the middle of the ring and looks along its inner wall.
───────────────────────────────────────────────────────────── */

export type RingScene = { radius: number; perspective: number; dolly: number; tilt: number; roll: number; scale: number }

/** Share of the formation each card spends moving; the rest is stagger */
export const DEAL = 0.3

/* Card scale is relative to a 640 × 400 card; px values are for a ~1440px-wide stage */
export const START: RingScene = { radius: 360, perspective: 2400, dolly: 0, tilt: -24, roll: -14, scale: 0.2175 }
export const END: RingScene = { radius: 1200, perspective: 460, dolly: 430, tilt: 0, roll: 0, scale: 0.7125 }

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Wrap any angle into [-180, 180) */
export function wrapAngle(a: number) {
  return ((((a + 180) % 360) + 360) % 360) - 180
}

/**
 * Interpolate the scene between the loader (0) and the panorama (1).
 * `k0` / `k1` scale px for the viewport at each end (the loader ring and the panorama fit differently).
 */
export function ringScene(expansion: number, k0 = 1, k1 = k0): RingScene {
  const e = clamp01(expansion)
  const k = mix(k0, k1, e)
  return {
    radius: mix(START.radius, END.radius, e) * k,
    perspective: mix(START.perspective, END.perspective, e) * k,
    dolly: mix(START.dolly, END.dolly, e) * k,
    tilt: mix(START.tilt, END.tilt, e),
    roll: mix(START.roll, END.roll, e),
    scale: mix(START.scale, END.scale, e) * k,
  }
}

export type ReelPose = { x: number; z: number; yaw: number; scale: number; appear: number; near: number }

/** Pose of the card resting at `angle`, for a given deal progress and scene. `z` is in camera space. */
export function reelPose(angle: number, formation: number, scene: RingScene): ReelPose {
  const around = (((angle + 180) % 360) + 360) % 360 // 0 at the front, growing around the ring
  const order = around / 360
  const t = clamp01((formation - order * (1 - DEAL)) / DEAL)
  const dealt = 1 - (1 - t) ** 3 // ease-out cubic
  const placed = -180 + around * dealt // swing from the front stack to its own angle
  const r = (placed * Math.PI) / 180
  const radius = scene.radius - (1 - dealt) * order * 24 // the waiting stack reads as one card
  const z = -Math.cos(r) * radius + scene.dolly
  const p = scene.perspective
  return {
    x: -Math.sin(r) * radius,
    z,
    yaw: placed,
    scale: scene.scale,
    appear: Math.min(1, t * 2.5), // never show the waiting stack
    // fade cards that rush at the lens, drop the ones level with or behind it
    near: clamp01((p * 0.72 - z) / (p * 0.3)),
  }
}
