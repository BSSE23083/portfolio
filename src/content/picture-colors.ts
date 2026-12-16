/**
 * The two background lights (upper left, lower right) for each picture in the Generative AI ring, as [r, g, b].
 * Picked by eye from each picture's accents and kept dark, so the pictures stay the brightest thing on the screen.
 */
export const PICTURE_COLORS: Record<string, number[][]> = {
  "genai-door-garden": [[38, 70, 40], [104, 40, 26]],
  "genai-trolley-model": [[82, 72, 34], [64, 46, 44]],
  "genai-cove-1": [[84, 34, 38], [74, 60, 44]],
  "genai-doors": [[34, 54, 88], [92, 54, 28]],
  "genai-library": [[110, 60, 22], [36, 62, 36]],
  "genai-trolley": [[26, 68, 68], [86, 50, 38]],
  "genai-maison-bed": [[72, 40, 74], [80, 62, 42]],
  "genai-living-room": [[56, 70, 36], [98, 70, 28]],
  "genai-desk": [[104, 50, 26], [32, 44, 78]],
  "genai-arch-dining": [[106, 48, 34], [42, 52, 72]],
  "genai-cove-2": [[98, 68, 26], [28, 58, 60]],
  "genai-axis-table": [[42, 58, 84], [76, 42, 56]],
  "genai-round-tables": [[92, 48, 28], [36, 64, 46]],
};
