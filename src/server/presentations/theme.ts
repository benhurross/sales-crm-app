/** Slide colors as PptxGenJS expects them: hex without '#'. */
export interface Theme {
  primary: string;
  dark: string;
  accent: string;
  tint: string;
}

const rgb = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.replace("#", "").slice(i, i + 2), 16));
const toHex = (c: number[]) => c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();

/** Mixes a color toward another; amount 0 keeps the first, 1 gives the second. */
export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return toHex(x.map((v, i) => v + (y[i] - v) * amount));
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Darkens a color until white text reads on it (contrast 4.5:1). */
function darkEnough(hex: string): string {
  let c = hex.replace("#", "").toUpperCase();
  while (luminance(c) > 0.18) c = mix(c, "000000", 0.12);
  return c;
}

/**
 * A deck theme from a brand's two colors: primary for headings, figures and charts,
 * dark for panels and photo overlays, accent for labels, tint for light panels.
 */
export function themeFrom(primary: string, accent: string): Theme {
  const p = darkEnough(primary);
  return {
    primary: p,
    dark: mix(p, "000000", 0.45),
    accent: darkEnough(accent),
    tint: mix(p, "FFFFFF", 0.93),
  };
}

/** The AP Plus colors from its logo. */
export const AP_THEME: Theme = { primary: "0047BA", dark: "0A2A66", accent: "0F55A0", tint: "EEF3FB" };

export const INK = "1F2933";
export const MUTED = "5F6B76";
export const RULE = "D5DAE0";
