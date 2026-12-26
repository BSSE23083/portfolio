/**
 * Central place for everything you may want to tweak in the 3D room.
 * Units are meters. The room corner is at (0, 0, 0).
 *  - The window wall (left wall on screen) runs along -X.
 *  - The right wall runs along +Z.
 *  - Y is up.
 */

type Vec3 = [number, number, number];

export const ROOM = {
  wallLength: 4.6,
  height: 2.8,
  skirtingHeight: 0.08,
};

export const DESK = {
  /** Floor position of the desk's center. Back edge sits near the window wall, right end in the corner. */
  position: [-0.64, 0, 0.47] as Vec3,
  width: 1.2,
  depth: 0.6,
  height: 0.75,
  riserHeight: 0.12,
  riserDepth: 0.2,
};

/** Chair + character. Rotation is around Y; 0 means facing the window wall (the desk). */
export const SEAT = {
  position: [-0.6, 0, 1.04] as Vec3,
  rotationY: 0.06,
  /** Where the chair swivels to when the character waves at the camera. */
  waveRotationY: 2.3,
  waveSlideBack: 0.38,
};

/** Small rug under the chair. */
export const RUG = {
  position: [-0.66, 0, 1.2] as Vec3,
  size: [1.3, 0.95] as [number, number],
  rotationY: 0.05,
};

/** The little hop that shows an object is clickable. */
export const BOUNCE = {
  height: 0.02,
  every: 3.6, // seconds between hops
  duration: 0.6,
};

/** Side table with the two award shields (hover to see the competition; not clickable). */
export const TROPHIES = {
  position: [-0.22, 0, 2.05] as Vec3, // against the right wall, beside the rug
  facing: -1.05, // radians: turned toward the camera
  awards: [
    { title: "1st position", event: "GDG Code Rush ITU 2026", color: "#e2b23c" },
    { title: "2nd position", event: "SOFTEC UI/UX 2026", color: "#c3c8d2" },
  ],
};

/**
 * Lamp shadows (the original crisp style).
 * `spread` is how far the edge is sampled, in shadow-map pixels. This three.js version dithers the edge
 * with per-pixel noise, so a large spread looks grainy / sketchy: keep it near 1 for clean edges.
 */
export const SHADOWS = {
  spread: 1.5,
  /** Shadow texture size on desktop (phones use half). Bigger = sharper, smoother edges. */
  mapSize: 4096,
  /**
   * How much of the lamp's very wide light cone the shadow texture covers (0-1).
   * The cone's outer edge is almost dark anyway, so covering less of it packs the same
   * texture into the area that matters: sharper shadows at no extra cost.
   */
  focus: 0.86,
  /**
   * Pushes shadow lookups off each surface so walls don't shadow themselves.
   * Keep it small: at 0.02 small objects (the camera, pencil) got a lit gap around their shadows.
   */
  normalBias: 0.004,
  bias: -0.0002,
};

export const LAMP = {
  /** Position of the lamp shade (hangs from the ceiling above the desk). */
  position: [-0.86, 1.72, 0.5] as Vec3,
};

export const CURTAINS = {
  rodY: 2.3,
  rodFrom: -2.98,
  rodTo: -0.22,
  left: { from: -2.86, to: -1.42 },
  right: { from: -1.3, to: -0.36 },
  folds: { left: 7, right: 5 },
};

export const CAMERA = {
  fov: 36,
  /** Low 3/4 view into the corner, matched to the sketch. */
  overview: {
    position: [-4.5, 2.1, 3.2] as Vec3,
    target: [-0.82, 0.78, 0.42] as Vec3,
  },
  /**
   * Home view on tall (portrait) screens: same angle, a bit closer, with a normal lens
   * so the room fills the phone instead of shrinking. The look-at point sits low so the
   * desk lands in the upper-middle and the "Hello" text has room at the bottom.
   */
  overviewPortrait: {
    position: [-4.27, 1.87, 3.93] as Vec3,
    target: [-0.58, 0.55, 1.15] as Vec3,
    fov: 58,
  },
  /** How far the view turns with the mouse (subtle parallax, radians). */
  parallax: 0.035,
  /** Max drag rotation left/right, in radians (about 17 degrees). */
  dragLimit: 0.3,
  /** Seconds for the camera to fly to an object. */
  flyDuration: 1.5,
  /** Seconds for the flight back to the desk: slower and gentler than flying in (it felt too fast). */
  homeDuration: 2.2,
  /**
   * Phones (calm room): shorter flights that start moving at once and settle gently, so a swipe or tap answers
   * straight away. (The desktop curve starts slowly, which on a phone read as lag.)
   */
  phoneFlyDuration: 1.0,
  /** Phones: the flight back to the desk. */
  phoneHomeDuration: 1.6,
};

/**
 * Camera flight timing: phones (calm room) fly faster and start at once; wide screens ease in and out.
 * `home`: the flight back to the desk, slower and with a softer start and end on every screen.
 */
export function flight(calm: boolean, home = false) {
  if (home) return { duration: calm ? CAMERA.phoneHomeDuration : CAMERA.homeDuration, ease: "power2.inOut" };
  return calm ? { duration: CAMERA.phoneFlyDuration, ease: "power3.out" } : { duration: CAMERA.flyDuration, ease: "power3.inOut" };
}

export const COLORS = {
  wall: "#e9e2d3",
  skirting: "#f3eee3",
  ceiling: "#ded7c8",
  floor: "#cdbfa6",
  rug: "#8f4a3a",
  rugBorder: "#ead9b6",
  curtain: "#a8977e",
  rod: "#4a4038",
  windowFrame: "#f1ece1",
  deskTop: "#c9a77c",
  deskFrame: "#26262b",
  riser: "#b9966c",
  cardboard: "#b88f5f",
  monitor: "#1d1d22",
  laptop: "#8d9097",
  cameraBody: "#1b1b1e",
  phone: "#16161a",
  paper: "#f2ead9",
  vr: "#e6e6ea",
  vrVisor: "#15151a",
  speaker: "#2c2c33",
  holder: "#d8c9b0",
  chair: "#2a2a30",
  chairSeat: "#34343c",
  jacket: "#5d6b4e",
  shirt: "#17171a",
  pants: "#77705f",
  skin: "#b98862",
  hair: "#101012",
  shoe: "#ececec",
  shoeSole: "#2a2a2a",
  glasses: "#151515",
  glassesRim: "#c9a45a",
  lampShade: "#23272b",
  books: ["#b5533c", "#3f6f73", "#d9a441", "#4a4f7a", "#7a8f5a", "#c97b5a"],
};

/** Lighting per theme. Dark (night, lamp on) is the default. */
export const LIGHTS = {
  dark: {
    background: "#0c0e17",
    // ground: desktop only, the color surfaces facing down pick up (light bounced off the floor)
    ambient: { color: "#5f6ea8", ground: "#4a3c3a", intensity: 0.5 },
    moon: { color: "#7f9cff", intensity: 0.75, position: [-2.2, 2.2, -1.5] as Vec3 },
    fill: { color: "#39446e", intensity: 0.5, position: [-3, 2.5, 4] as Vec3 },
    lamp: { color: "#ffb86b", intensity: 15, glow: 1.3 },
    window: "#31457f",
    bloom: 0.35,
    vignette: 0.62,
    // Desktop only (FX in detail.ts):
    /** Soft light from in front, above and right of the camera, so faces and fronts are modelled. No shadow. */
    key: { color: "#c8d2ff", intensity: 0.12, position: [-0.7, 3.7, 2.9] as Vec3 },
    /** Light given off by the monitor and laptop screens (practical lights). */
    screens: { monitor: "#9fb3ff", laptop: "#cfd8ff", intensity: 0.5 },
    /** Final color grade: cool shadows, warm highlights, a little more contrast. */
    grade: { lift: [0.0, 0.004, 0.016], gain: [1.05, 1.0, 0.93], contrast: 1.1, saturation: 1.06 } as Grade,
  },
  light: {
    background: "#cfd9e6",
    ambient: { color: "#fff4e0", ground: "#c4ad8c", intensity: 1.15 },
    moon: { color: "#fff1d6", intensity: 2.0, position: [-2.2, 2.6, -1.5] as Vec3 },
    fill: { color: "#dfe9ff", intensity: 1.1, position: [-3, 2.5, 4] as Vec3 },
    lamp: { color: "#ffcf99", intensity: 4, glow: 0.5 },
    window: "#dcecff",
    bloom: 0.15,
    vignette: 0.3,
    key: { color: "#fff0dc", intensity: 0.7, position: [-0.7, 3.7, 2.9] as Vec3 },
    screens: { monitor: "#b8c6ff", laptop: "#dfe5ff", intensity: 0.12 },
    grade: { lift: [0.008, 0.005, 0.0], gain: [1.03, 1.01, 0.97], contrast: 1.07, saturation: 1.06 } as Grade,
  },
};

export type ThemeName = keyof typeof LIGHTS;

/** Color grade, applied to the finished picture (0-1 screen values): `lift` raises the darks toward a color, `gain`
 * tints the lights, then contrast around mid grey and saturation (1 = unchanged). */
export type Grade = { lift: [number, number, number]; gain: [number, number, number]; contrast: number; saturation: number };
