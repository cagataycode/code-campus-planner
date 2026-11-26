// CODE University campus — KALLE building, Donaustraße 44, 1st floor (1. OG)
//
// Coordinate system: metres. Origin = north-west outer corner of CODE's floor.
// x grows east, y grows south. The street grid is rotated ~15° from true north,
// so "up" on this plan is roughly NNE.
//
// Sources:
//  - Outer size (58.2 × 52.0 m): Berlin ALKIS cadastre, building DEBE08YYF0000224
//    (Geoportal Berlin, dl-de/zero-2-0). See data/alkis-buildings-epsg25833.geojson.
//  - Walls / room boundaries: fire escape plan (building-exit-plan.png), perspective
//    corrected and scaled to the cadastre outline (~10.8 px per metre in the photo).
//  - Room names, numbers, types: CODE floor plan (code-floor-plan.png).
//  - Capacity / bookable: Notion "Room db".
//
// Naming: room names/numbers are our own working labels (mostly from the CODE map).
// They don't have to match the Notion Room db.
//
// Expected accuracy: outer walls ~±0.2 m, interior walls ~±0.3–0.5 m.

export type RoomType =
  | "meeting"
  | "workspace"
  | "terrace"
  | "team"
  | "learning"
  | "studio"
  | "meditation"
  | "project"
  | "community"
  | "sublet"
  | "corridor"
  | "restroom"
  | "stairs"
  | "elevator"
  | "service"
  | "void";

export type Pt = [number, number];

export interface Room {
  id: string;
  name: string;
  number?: string;
  type: RoomType;
  /** outer boundary, metres */
  polygon: Pt[];
  /** optional holes (e.g. courtyard inside the balcony ring) */
  holes?: Pt[][];
  capacity?: number;
  bookable?: string;
  /** shown in the info panel */
  note?: string;
  /** hide the text label on the plan (small service spaces) */
  hideLabel?: boolean;
}

const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export const FLOOR = {
  name: "CODE Campus — KALLE 1st floor",
  width: 58.2,
  height: 52.0,
  /** outer face of the exterior walls (terrace notch at the north-west) */
  outline: [
    [19, 0],
    [58.2, 0],
    [58.2, 52.0],
    [0, 52.0],
    [0, 7],
    [19, 7],
  ] as Pt[],
  exteriorWallThickness: 0.4,
  /** rectified escape plan, placed in metre coordinates */
  underlay: {
    src: "/underlays/escape-plan-rectified.jpg",
    x: -2,
    y: -2,
    width: 62,
    height: 56,
  },
};

export const ROOMS: Room[] = [
  // ── Terraces ─────────────────────────────────────────────
  { id: "oxygen", name: "Oxygen", type: "terrace", polygon: rect(0, 0, 19, 7), note: "Roof terrace." },
  {
    id: "hydrogen",
    name: "Hydrogen",
    type: "terrace",
    polygon: rect(-8.4, 26.5, 0, 32.8),
    note: "Terrace outside the west wall.",
  },
  {
    id: "courtyard-ring",
    name: "Courtyard balcony",
    type: "terrace",
    polygon: rect(19.8, 18.4, 37, 32.3),
    holes: [rect(22.5, 19.6, 34.2, 31)],
    note: "White ring around the courtyard on the CODE map (Terrace + Balcony).",
    hideLabel: true,
  },
  { id: "courtyard", name: "Courtyard (open)", type: "void", polygon: rect(22.5, 19.6, 34.2, 31), note: "Open light well — no floor." },

  // ── Community ────────────────────────────────────────────
  {
    id: "cantina",
    name: "Cantina · Kitchen",
    number: "A.15 / A.16",
    type: "community",
    polygon: [
      [0, 7],
      [19, 7],
      [19, 11.2],
      [6.5, 11.2],
      [6.5, 12.6],
      [0, 12.6],
    ],
    bookable: "No",
  },
  {
    id: "cosmos-a13",
    name: "Cosmos",
    number: "A.13",
    type: "community",
    polygon: rect(0, 25.3, 12, 33),
    bookable: "No",
    note: "Open community space.",
  },
  {
    id: "cosmos-b13",
    name: "Cosmos",
    number: "B.13",
    type: "community",
    polygon: rect(12, 25.3, 19.8, 32.3),
    capacity: 50,
    bookable: "No",
    note: "Alexandria library shelves are along the south wall.",
  },

  // ── Learning units ───────────────────────────────────────
  { id: "dark-matter", name: "Dark Matter", number: "B.14", type: "learning", polygon: rect(12, 16.3, 19.8, 25.3), capacity: 30, bookable: "No" },
  {
    id: "ris",
    name: "Ris",
    number: "A.12",
    type: "learning",
    polygon: rect(0, 33, 9, 41),
    capacity: 36,
    bookable: "No",
    note: "Tet and Ris are one room split by a portable partition (dashed line).",
  },
  {
    id: "tet",
    name: "Tet",
    number: "A.11",
    type: "learning",
    polygon: rect(0, 41, 12, 51.5),
    capacity: 72,
    bookable: "No",
    note: "Tet and Ris are one room split by a portable partition (dashed line).",
  },
  { id: "jungle", name: "Jungle", number: "A.2", type: "learning", polygon: rect(49, 25.2, 58, 36), capacity: 32, bookable: "No" },
  { id: "pandora", name: "Pandora", number: "A.24", type: "learning", polygon: rect(45.8, 0, 58, 7.3), capacity: 36, bookable: "No" },
  { id: "box", name: "Box", number: "A.23", type: "learning", polygon: rect(34.3, 0, 45.8, 7.3) },

  // ── Team spaces ──────────────────────────────────────────
  { id: "houston", name: "Houston", number: "A.14", type: "team", polygon: rect(0, 12.6, 6.5, 25.3), capacity: 16, bookable: "Team only" },
  { id: "cape-canaveral", name: "Cape Canaveral", number: "B.15", type: "team", polygon: rect(12, 13, 16, 16.3), capacity: 4, bookable: "Team only" },
  { id: "otter-space", name: "Otter Space", number: "B.16", type: "team", polygon: rect(16, 13, 19.8, 16.3), capacity: 4, bookable: "Team only" },
  { id: "b17", name: "Silent Space (Team)", number: "B.17", type: "team", polygon: rect(19.8, 13, 28.9, 18.4) },
  {
    id: "pluto",
    name: "Pluto",
    number: "B.23",
    type: "team",
    polygon: rect(37.3, 16.3, 41.5, 19.8),
    capacity: 4,
    bookable: "Team only",
    note: "Family room.",
  },
  {
    id: "artemis",
    name: "Artemis",
    number: "B.22",
    type: "team",
    polygon: rect(41.5, 16.3, 45.8, 19.8),
    capacity: 2,
    bookable: "Team only",
    note: "Student Service Desk.",
  },

  // ── Sublets / tenants ────────────────────────────────────
  { id: "a22", name: "Student sublet office", number: "A.22", type: "sublet", polygon: rect(32, 7.3, 38.3, 11.2) },
  { id: "fiscova", name: "Fiscova", number: "A.25", type: "sublet", polygon: rect(49, 7.3, 58, 13.6) },
  { id: "mobility", name: "Mobility Data Space", number: "A.26", type: "sublet", polygon: rect(49, 13.6, 58, 19.8) },
  { id: "yfn", name: "YFN", number: "B.18", type: "sublet", polygon: rect(28.9, 13, 32.2, 18.4) },
  { id: "carbyte", name: "carbyte", number: "B.19", type: "sublet", polygon: rect(32.2, 13, 37.3, 18.4) },
  {
    id: "b20",
    name: "Storage",
    number: "B.20",
    type: "service",
    polygon: rect(37.3, 13, 41.5, 16.3),
  },
  { id: "b21", name: "Student sublet office", number: "B.21", type: "sublet", polygon: rect(41.5, 13, 45.8, 16.3) },

  // ── Meeting rooms ────────────────────────────────────────
  { id: "babylon", name: "Babylon", number: "A.1", type: "meeting", polygon: rect(49, 19.8, 58, 25.2), capacity: 12, bookable: "Yes" },
  { id: "peace", name: "Peace", number: "B.3", type: "meeting", polygon: rect(41.5, 33, 46, 36), capacity: 4, bookable: "Yes" },
  { id: "b4", name: "B.4", number: "B.4", type: "meeting", polygon: rect(37, 33, 41.5, 36), capacity: 3, bookable: "Yes" },
  { id: "b-present", name: "B Present", number: "B.5", type: "meeting", polygon: rect(33.5, 32.3, 37, 36), capacity: 4, bookable: "Yes" },
  { id: "b-after", name: "B After", number: "B.6", type: "meeting", polygon: rect(31.2, 32.3, 33.5, 36), capacity: 3, bookable: "Yes" },
  { id: "wroom", name: "w(room)", number: "B.7", type: "meeting", polygon: rect(28.9, 32.3, 31.2, 36), capacity: 4, bookable: "Yes" },
  { id: "hans-zimmer", name: "Han's Zimmer", number: "B.12", type: "meeting", polygon: rect(11.5, 33, 14.3, 35.9), capacity: 3, bookable: "Yes" },

  // ── Studio / Makers ──────────────────────────────────────
  {
    id: "mf-room",
    name: "MF Room",
    number: "B.10",
    type: "studio",
    polygon: rect(16.8, 33, 19.5, 35.9),
    capacity: 2,
    bookable: "via application",
  },

  // ── Meditation ───────────────────────────────────────────
  {
    id: "aang",
    name: "Aang",
    number: "B.2",
    type: "meditation",
    polygon: rect(37, 31, 41, 33),
    capacity: 1,
  },

  // ── Workspaces ───────────────────────────────────────────
  { id: "muted", name: "Muted", number: "A.6", type: "workspace", polygon: rect(31.3, 38.2, 38, 51.4), capacity: 40, bookable: "No", note: "Silent space." },
  { id: "the-middle", name: "The Middle", number: "B.9", type: "workspace", polygon: rect(19.8, 32.3, 25.3, 36), capacity: 6, bookable: "No" },

  // ── Project spaces ───────────────────────────────────────
  { id: "makers", name: "Makers Space", number: "A.5", type: "project", polygon: rect(38, 41.5, 43.2, 51.4), capacity: 6, bookable: "via application" },
  {
    id: "hive",
    name: "Hive",
    number: "A.3",
    type: "project",
    polygon: [
      [49, 36.1],
      [58, 36.1],
      [58, 51.4],
      [43.2, 51.4],
      [43.2, 41.5],
      [48, 41.5],
      [48, 38],
      [49, 38],
    ],
    capacity: 68,
    bookable: "via application",
  },

  // ── Circulation ──────────────────────────────────────────
  {
    id: "corridor-north",
    name: "Corridor",
    type: "corridor",
    polygon: [
      [6.5, 11.2],
      [38.3, 11.2],
      [38.3, 7.3],
      [49, 7.3],
      [49, 19.8],
      [45.8, 19.8],
      [45.8, 13],
      [12, 13],
      [12, 25.3],
      [6.5, 25.3],
    ],
    hideLabel: true,
    note: "Escape route — keep clear.",
  },
  {
    id: "garden",
    name: "Garden",
    number: "Main entrance",
    type: "corridor",
    polygon: [
      [37, 19.8],
      [49, 19.8],
      [49, 36],
      [46, 36],
      [46, 33],
      [41, 33],
      [41, 31],
      [37, 31],
    ],
    note: "Main entrance from the elevators. Escape route — keep clear.",
  },
  {
    id: "corridor-south",
    name: "Corridor",
    type: "corridor",
    polygon: [
      [9, 33],
      [11.5, 33],
      [11.5, 36],
      [49, 36],
      [49, 38],
      [48, 38],
      [48, 41.5],
      [38, 41.5],
      [38, 38],
      [12, 38],
      [12, 41],
      [9, 41],
    ],
    hideLabel: true,
    note: "Escape route — keep clear.",
  },
  { id: "lobby-south", name: "Lobby", type: "corridor", polygon: rect(17.3, 41.3, 22, 45.5), hideLabel: true },

  // ── Cores: stairs, elevators, restrooms ──────────────────
  { id: "stairs-north", name: "Stairs", type: "stairs", polygon: rect(23, 0, 31.8, 8), note: "Emergency exit." },
  { id: "stairs-south", name: "Stairs", type: "stairs", polygon: rect(22, 42.5, 29.2, 51.4), note: "Emergency exit." },
  { id: "elevators-north", name: "Elevators", type: "elevator", polygon: rect(19.2, 5, 22.6, 7.8) },
  { id: "elevators-centre", name: "Elevators", type: "elevator", polygon: rect(38.5, 21.5, 41.2, 28.2), note: "Main access (JustIN app)." },
  { id: "elevators-south", name: "Elevators", type: "elevator", polygon: rect(18.5, 45.5, 21.6, 49.6) },
  { id: "wc-north", name: "Restrooms", type: "restroom", polygon: rect(19.2, 8.2, 30, 11.2) },
  { id: "wc-south", name: "Restrooms", type: "restroom", polygon: rect(17.5, 38, 30.5, 41.3), note: "Includes an accessible toilet." },

  // ── Service / not used by CODE (hatched on the CODE map) ─
  { id: "svc-n-shaft", name: "Service", type: "service", polygon: rect(19.2, 0.5, 22.8, 4.8), hideLabel: true },
  { id: "svc-n1", name: "Service", type: "service", polygon: rect(32, 0, 34.3, 3.7), hideLabel: true },
  { id: "svc-n2", name: "Service", type: "service", polygon: rect(32, 3.7, 34.3, 7.3), hideLabel: true },
  { id: "svc-b11", name: "Service", type: "service", polygon: rect(14.3, 33, 16.8, 35.9), hideLabel: true },
  { id: "svc-mid", name: "Service", type: "service", polygon: rect(25.3, 32.3, 28.9, 36), hideLabel: true },
  { id: "svc-sw1", name: "Service", type: "service", polygon: rect(12, 38, 17.3, 44.4), hideLabel: true },
  { id: "svc-sw2", name: "Service", type: "service", polygon: rect(12, 44.4, 17.3, 51.5), hideLabel: true },
  { id: "svc-s-shaft", name: "Service", type: "service", polygon: rect(29.2, 41.5, 31.3, 51.4), hideLabel: true },
];

/** Movable walls (portable partitions), drawn dashed. */
export const PARTITIONS: { id: string; from: Pt; to: Pt; between: [string, string] }[] = [
  { id: "tet-ris", from: [0, 41], to: [9, 41], between: ["tet", "ris"] },
];

/** Structural columns traced from the escape plan (approximate centres). */
export const COLUMNS: { at: Pt; size: number; shape: "round" | "square" }[] = [
  { at: [9.6, 7.7], size: 0.9, shape: "round" },
  { at: [35.5, 8], size: 0.8, shape: "square" },
  { at: [47.8, 8], size: 0.8, shape: "square" },
  { at: [56.4, 8], size: 0.8, shape: "square" },
  { at: [19.2, 16.7], size: 0.8, shape: "square" },
  { at: [28.9, 16.7], size: 0.8, shape: "square" },
  { at: [37.9, 16.8], size: 0.8, shape: "square" },
  { at: [9.5, 25.3], size: 0.9, shape: "round" },
  { at: [18.8, 25.3], size: 0.8, shape: "round" },
  { at: [47.8, 25.3], size: 0.9, shape: "round" },
  { at: [56.4, 25.3], size: 0.8, shape: "round" },
  { at: [9.5, 33], size: 0.5, shape: "round" },
  { at: [18.8, 33], size: 0.8, shape: "round" },
  { at: [28.3, 33.2], size: 0.6, shape: "round" },
  { at: [56.4, 33.2], size: 0.5, shape: "round" },
  { at: [37.9, 43.3], size: 0.9, shape: "round" },
  { at: [47.8, 43.3], size: 0.9, shape: "round" },
  { at: [56.4, 43.3], size: 0.8, shape: "round" },
  { at: [37.9, 48.4], size: 0.6, shape: "round" },
  { at: [56.4, 48.4], size: 0.8, shape: "round" },
];

/** Rooms in the Notion Room db that are not on the CODE floor plan yet. */
export const UNPLACED = [
  { name: "A.4", type: "workspace", capacity: 8 },
  { name: "Mingle/Easy Work", type: "workspace", capacity: 12 },
  { name: "B.8 (Student Initiatives)", type: "workspace", capacity: 4 },
];

export const TYPE_STYLE: Record<RoomType, { label: string; fill: string; stroke: string; text: string }> = {
  meeting: { label: "Meetings", fill: "#1d1d1f", stroke: "#ee6fb8", text: "#ffffff" },
  workspace: { label: "Workspaces", fill: "#2b2b2e", stroke: "#2b2b2e", text: "#ffffff" },
  terrace: { label: "Terrace + Balcony", fill: "#ffffff", stroke: "#c9c9c9", text: "#1d1d1f" },
  team: { label: "Team spaces", fill: "#e06a35", stroke: "#e06a35", text: "#ffffff" },
  learning: { label: "Learning units", fill: "#6f6be3", stroke: "#6f6be3", text: "#ffffff" },
  studio: { label: "Studio / Makers", fill: "#ee6fb8", stroke: "#ee6fb8", text: "#ffffff" },
  meditation: { label: "Meditation", fill: "#5fd17a", stroke: "#5fd17a", text: "#0d3b18" },
  project: { label: "Project", fill: "#111111", stroke: "#5fd17a", text: "#ffffff" },
  community: { label: "Community", fill: "#111111", stroke: "#111111", text: "#ffffff" },
  sublet: { label: "Sublet / tenants", fill: "#d9d9d9", stroke: "#8a8a8a", text: "#1d1d1f" },
  corridor: { label: "Corridors / escape routes", fill: "#3a3a3c", stroke: "#3a3a3c", text: "#e5e5e5" },
  restroom: { label: "Restrooms", fill: "#4a4a4d", stroke: "#4a4a4d", text: "#e5e5e5" },
  stairs: { label: "Stairs", fill: "#4a4a4d", stroke: "#4a4a4d", text: "#e5e5e5" },
  elevator: { label: "Elevators", fill: "#4a4a4d", stroke: "#e5e5e5", text: "#e5e5e5" },
  service: { label: "Service / not CODE", fill: "#9a9a9a", stroke: "#9a9a9a", text: "#1d1d1f" },
  void: { label: "Open courtyard", fill: "#cfcfcf", stroke: "#cfcfcf", text: "#555555" },
};
