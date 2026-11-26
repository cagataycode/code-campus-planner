import type { Pt } from "./data/floor";

export function polygonArea(p: Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

export function bbox(p: Pt[]) {
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const x1 = Math.max(...xs);
  const y1 = Math.max(...ys);
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

export function pointInPolygon([x, y]: Pt, p: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * A good spot for a label: the centre of the widest horizontal run through the
 * polygon, sampled over a few rows. Works for rectangles and L-shapes.
 */
export function labelAnchor(p: Pt[]): { at: Pt; width: number; height: number } {
  const b = bbox(p);
  let best = { at: [b.x0 + b.w / 2, b.y0 + b.h / 2] as Pt, width: 0, height: b.h };
  const rows = 15;
  for (let r = 1; r < rows; r++) {
    const y = b.y0 + (b.h * r) / rows;
    const xs: number[] = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i];
      const [xj, yj] = p[j];
      if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    xs.sort((a, c) => a - c);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const w = xs[k + 1] - xs[k];
      // prefer wide runs near the vertical middle
      const score = w - Math.abs(y - (b.y0 + b.h / 2)) * 0.15;
      const bestScore = best.width - Math.abs(best.at[1] - (b.y0 + b.h / 2)) * 0.15;
      if (score > bestScore) best = { at: [(xs[k] + xs[k + 1]) / 2, y], width: w, height: b.h };
    }
  }
  return best;
}

export const toPath = (p: Pt[]) => "M" + p.map(([x, y]) => `${x},${y}`).join("L") + "Z";

export const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
