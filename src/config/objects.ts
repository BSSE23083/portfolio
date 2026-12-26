/**
 * The clickable objects in the room: their labels, the screen each one opens,
 * and where the camera flies to when one is selected.
 */

type Vec3 = [number, number, number];

export type ObjectId = "monitor" | "laptop" | "vr" | "sketchbook" | "camera" | "books" | "phone" | "character" | "lamp";

/** The pop-up screens. "about" and "contact" have their own layouts. */
export type ScreenId = "work" | "games" | "art" | "genai" | "brand" | "about" | "contact";

export type DeviceName = "monitor" | "laptop" | "phone";

/**
 * Each device's screen in meters: width, height and the radius of its round corners. The 3D screen is built from these
 * and the section is shown at exactly this shape, with the same round corners.
 */
export const DEVICE_SCREENS: Record<DeviceName, { width: number; height: number; radius: number }> = {
  monitor: { width: 0.555, height: 0.312, radius: 0.007 },
  laptop: { width: 0.302, height: 0.19, radius: 0.009 },
  phone: { width: 0.0646, height: 0.1398, radius: 0.0084 }, // iPhone 14: 6.1 inch screen, upright
};

/**
 * Share of the view the screen fills when the camera is in front of it. Wide views leave room to see the monitor's or
 * laptop's frame around the page; upright (phone) views fill nearly the whole width, so the page stays readable.
 */
export function deviceFill(device: DeviceName, aspect: number) {
  if (device === "phone") return 0.86;
  return aspect < 1 ? 0.94 : 0.8;
}

/** CSS corner radius that matches the 3D screen's round corners (as shares of its width / height). */
export function deviceCorners(device: DeviceName) {
  const { width, height, radius } = DEVICE_SCREENS[device];
  return `${((radius / width) * 100).toFixed(2)}% / ${((radius / height) * 100).toFixed(2)}%`;
}

export type RoomObject = {
  /** Name shown on hover. */
  label: string;
  /** Portfolio section it opens. */
  section: string;
  /** Screen that pops up after the camera arrives (none for the lamp cord). */
  screen?: ScreenId;
  /** Title in the pop-up window's title bar. */
  file?: string;
  /**
   * A device with a screen (monitor, laptop, phone): the camera stops straight in front of that screen, and the
   * section shows inside it, as if it were on the device. The value names the screen mesh (`screen-<name>`).
   */
  device?: DeviceName;
  /** Camera position and look-at point when zoomed in (world space, meters). */
  camera?: {
    position: Vec3;
    target: Vec3;
    /** Moves the subject off center to leave room for windows: [left, up] as a share of the screen. */
    aside?: { wide: [number, number]; tall: [number, number] };
  };
};

export const OBJECTS: Record<ObjectId, RoomObject> = {
  monitor: {
    label: "Monitor",
    section: "User Interface",
    screen: "work",
    file: "work.exe",
    device: "monitor",
    camera: { position: [-1.05, 1.36, 1.02], target: [-0.73, 1.15, 0.27] },
  },
  laptop: {
    label: "Laptop",
    section: "User Interface",
    screen: "work",
    file: "work.exe",
    device: "laptop",
    camera: { position: [-0.6, 1.2, 0.95], target: [-0.66, 0.88, 0.35] },
  },
  vr: {
    label: "VR headset",
    section: "Game Design",
    screen: "games",
    file: "games.exe",
    camera: { position: [-0.34, 1.3, 1.04], target: [-0.24, 0.8, 0.6] },
  },
  sketchbook: {
    label: "Sketchbook",
    section: "Mixed Media",
    screen: "art",
    file: "mixed-media.exe",
    camera: { position: [-1.14, 1.2, 1.02], target: [-0.97, 0.76, 0.66] },
  },
  camera: {
    label: "Camera",
    section: "Generative AI",
    screen: "genai",
    file: "generative-ai.exe",
    camera: { position: [-1.4, 0.98, 0.88], target: [-0.95, 0.8, 0.44] },
  },
  books: {
    label: "Books",
    section: "Logos, Packaging & Social",
    screen: "brand",
    file: "brand.exe",
    camera: { position: [-0.36, 1.36, 0.88], target: [-0.14, 0.98, 0.27] },
  },
  phone: {
    label: "Phone",
    section: "Contact",
    screen: "contact",
    file: "contact.exe",
    device: "phone",
    camera: { position: [-1.34, 1.14, 0.9], target: [-1.18, 0.76, 0.45] },
  },
  character: {
    label: "Abdul",
    section: "About me",
    screen: "about",
    file: "about.exe",
    // Straight in front of where he turns to. He sits on the left (upper half on phones), his windows beside him.
    camera: { position: [-2.45, 1.22, 3.08], target: [-0.6, 0.98, 1.42], aside: { wide: [0.24, 0], tall: [0, 0.22] } },
  },
  lamp: {
    label: "Pull cord",
    section: "Light / dark",
  },
};

/** Order of the scroll tour. After the last stop, scrolling on returns to the desk. */
export const TOUR: ObjectId[] = ["character", "monitor", "books", "sketchbook", "camera", "vr", "phone"];
