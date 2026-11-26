// Furniture catalog.
//
// Sizes are in metres: w = along the item's front edge, d = depth.
// Local orientation: the item's FRONT (where a person sits/stands) faces +y
// at rotation 0. Rotation is clockwise in degrees (90 → front faces west,
// 180 → north, 270 → east) — same convention as SVG rotate().
//
// `measured: false` = typical default size; replace with a tape measurement.
// `counted: false`  = quantity estimated from photos, not counted on site yet.

export type ItemCategory = "desk" | "seating" | "table" | "tech" | "storage" | "plant" | "other";
export type ItemShape = "rect" | "round";

export interface CatalogItem {
  id: string;
  name: string;
  category: ItemCategory;
  shape: ItemShape;
  w: number;
  d: number;
  fill: string;
  measured: boolean;
  counted: boolean;
  /** desks: draws a monitor at the back edge */
  monitor?: boolean;
  /** planters: number of plant pots in a row along w */
  pots?: number;
}

export const CATALOG: CatalogItem[] = [
  // Desks — counted by you (Hive). Monitor on every desk except high desks.
  { id: "desk-standard", name: "Standard desk", category: "desk", shape: "rect", w: 1.6, d: 0.8, fill: "#e9e4da", measured: false, counted: true, monitor: true },
  { id: "desk-standing-brown", name: "Standing desk (brown)", category: "desk", shape: "rect", w: 1.6, d: 0.8, fill: "#9a6a48", measured: false, counted: true, monitor: true },
  { id: "desk-standing-white", name: "Standing desk (white)", category: "desk", shape: "rect", w: 1.6, d: 0.8, fill: "#ffffff", measured: false, counted: true, monitor: true },
  { id: "desk-high", name: "High desk", category: "desk", shape: "rect", w: 1.6, d: 0.8, fill: "#c9b79c", measured: false, counted: true },

  // Seating — estimated from photos
  { id: "chair-office", name: "Office chair", category: "seating", shape: "round", w: 0.6, d: 0.6, fill: "#3c3c3f", measured: false, counted: false },
  { id: "stool-high", name: "High stool", category: "seating", shape: "round", w: 0.4, d: 0.4, fill: "#2a2a2a", measured: false, counted: false },
  { id: "sofa-modular", name: "Sofa (modular)", category: "seating", shape: "rect", w: 2.8, d: 0.95, fill: "#7d8577", measured: false, counted: false },
  { id: "beanbag", name: "Beanbag", category: "seating", shape: "round", w: 0.9, d: 0.9, fill: "#5bc4c0", measured: false, counted: false },
  { id: "ottoman", name: "Cube seat (orange)", category: "seating", shape: "rect", w: 0.6, d: 0.6, fill: "#d9792b", measured: false, counted: false },

  // Tables
  { id: "side-table", name: "Side table (round)", category: "table", shape: "round", w: 0.5, d: 0.5, fill: "#6b4a37", measured: false, counted: false },

  // Tech / boards
  { id: "tv-mobile", name: "TV on mobile stand", category: "tech", shape: "rect", w: 1.3, d: 0.6, fill: "#1a1a1a", measured: false, counted: false },
  { id: "flipchart", name: "Mobile whiteboard / flipchart", category: "tech", shape: "rect", w: 0.9, d: 0.6, fill: "#f7f7f7", measured: false, counted: false },

  // Other
  { id: "planter-1", name: "Planter (1 pot)", category: "plant", shape: "rect", w: 0.5, d: 0.5, fill: "#8b8f86", measured: false, counted: false, pots: 1 },
  { id: "planter-2", name: "Planter (2 pots)", category: "plant", shape: "rect", w: 1.0, d: 0.5, fill: "#8b8f86", measured: false, counted: false, pots: 2 },
  { id: "planter-3", name: "Planter (3 pots)", category: "plant", shape: "rect", w: 1.5, d: 0.5, fill: "#8b8f86", measured: false, counted: false, pots: 3 },
  { id: "bin-recycling", name: "Recycling bin", category: "other", shape: "rect", w: 0.9, d: 0.4, fill: "#b8bcc0", measured: false, counted: false },
];

export const CATALOG_BY_ID: Record<string, CatalogItem> = Object.fromEntries(CATALOG.map((c) => [c.id, c]));

export interface Placement {
  id: string;
  item: string; // CatalogItem.id
  x: number; // centre, metres
  y: number;
  rot: number; // degrees clockwise
}
