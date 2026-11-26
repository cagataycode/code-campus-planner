import { useCallback, useEffect, useState } from "react";
import { COLUMNS, ROOMS, type Pt, type Room } from "./data/floor";
import { CATALOG, CATALOG_BY_ID, type Placement } from "./data/furniture";
import defaultLayout from "./data/layout.json";
import { pointInPolygon } from "./geometry";

// ── layout state (saved in the browser) ─────────────────────
const STORAGE_KEY = "code-floor:layout:v1";
const DEFAULT: Placement[] = (defaultLayout as { placements: Placement[] }).placements;

export function useLayout() {
  const [items, setItems] = useState<Placement[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return (JSON.parse(saved) as Placement[]).map((p) => (p.item === "planter" ? { ...p, item: "planter-1" } : p));
    } catch {
      /* ignore broken storage */
    }
    return DEFAULT;
  });
  useEffect(() => {
    // only keep a saved copy when it differs from the starting layout,
    // so updates to the starting layout show up for people who haven't edited
    if (JSON.stringify(items) === JSON.stringify(DEFAULT)) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const update = useCallback((id: string, patch: Partial<Placement>) => {
    setItems((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);
  const remove = useCallback((id: string) => setItems((all) => all.filter((p) => p.id !== id)), []);
  const add = useCallback((item: string, x: number, y: number, rot = 0) => {
    const id = `${item}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    setItems((all) => [...all, { id, item, x, y, rot }]);
    return id;
  }, []);
  const reset = useCallback(() => setItems(DEFAULT), []);
  const isModified = JSON.stringify(items) !== JSON.stringify(DEFAULT);
  return { items, update, remove, add, reset, isModified };
}

export function exportLayout(items: Placement[]) {
  const blob = new Blob([JSON.stringify({ version: 1, placements: items }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `code-floor-layout-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ── geometry helpers ────────────────────────────────────────
const rad = (deg: number) => (deg * Math.PI) / 180;

/** world position of a local (item-space) point */
function toWorld(p: Placement, lx: number, ly: number): Pt {
  const c = Math.cos(rad(p.rot));
  const s = Math.sin(rad(p.rot));
  return [p.x + lx * c - ly * s, p.y + lx * s + ly * c];
}

function outlinePoints(p: Placement): Pt[] {
  const c = CATALOG_BY_ID[p.item];
  if (!c) return [[p.x, p.y]];
  const hw = c.w / 2;
  const hd = c.d / 2;
  if (c.shape === "round") return [[p.x - hw, p.y], [p.x + hw, p.y], [p.x, p.y - hd], [p.x, p.y + hd]];
  return [toWorld(p, -hw, -hd), toWorld(p, hw, -hd), toWorld(p, hw, hd), toWorld(p, -hw, hd)];
}

const PLACEABLE = ROOMS.filter((r) => r.type !== "void");

export function roomAt(pt: Pt): Room | undefined {
  // prefer real rooms over corridors/terraces when they overlap
  const hits = PLACEABLE.filter((r) => pointInPolygon(pt, r.polygon) && !(r.holes ?? []).some((h) => pointInPolygon(pt, h)));
  return hits.find((r) => r.type !== "corridor" && r.type !== "terrace") ?? hits[0];
}

export function problemsOf(p: Placement): string[] {
  const c = CATALOG_BY_ID[p.item];
  if (!c) return ["Unknown item"];
  const out: string[] = [];
  const room = roomAt([p.x, p.y]);
  if (!room) return ["Outside the floor"];
  if (room.type === "corridor") out.push("On an escape route");
  if (outlinePoints(p).some((q) => !pointInPolygon(q, room.polygon))) out.push(`Sticks out of ${room.name}`);
  for (const col of COLUMNS) {
    const dx = col.at[0] - p.x;
    const dy = col.at[1] - p.y;
    // column centre in item space
    const cs = Math.cos(-rad(p.rot));
    const sn = Math.sin(-rad(p.rot));
    const lx = dx * cs - dy * sn;
    const ly = dx * sn + dy * cs;
    const r = col.size / 2;
    if (Math.abs(lx) < c.w / 2 + r && Math.abs(ly) < c.d / 2 + r) {
      out.push("Hits a column");
      break;
    }
  }
  return out;
}

// ── drawing ─────────────────────────────────────────────────
export function FurnitureItem({ p, selected, problem }: { p: Placement; selected: boolean; problem: boolean }) {
  const c = CATALOG_BY_ID[p.item];
  if (!c) return null;
  const stroke = problem ? "#ff3b30" : selected ? "#ffd400" : "#111";
  const sw = problem || selected ? 0.09 : 0.03;
  return (
    <g data-item={p.id} className="item" transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}>
      {c.shape === "round" ? (
        <ellipse rx={c.w / 2} ry={c.d / 2} fill={c.fill} stroke={stroke} strokeWidth={sw} />
      ) : (
        <rect x={-c.w / 2} y={-c.d / 2} width={c.w} height={c.d} rx={c.category === "seating" ? 0.15 : 0.03} fill={c.fill} stroke={stroke} strokeWidth={sw} />
      )}
      {c.pots &&
        Array.from({ length: c.pots }, (_, i) => {
          const cell = c.w / c.pots!;
          const cx = -c.w / 2 + cell * (i + 0.5);
          return (
            <g key={i}>
              {i > 0 && <line x1={-c.w / 2 + cell * i} y1={-c.d / 2} x2={-c.w / 2 + cell * i} y2={c.d / 2} stroke="#5d615a" strokeWidth={0.02} />}
              <circle cx={cx} cy={0} r={Math.min(cell, c.d) * 0.36} fill="#4f8a4a" />
              <circle cx={cx - 0.05} cy={-0.04} r={Math.min(cell, c.d) * 0.18} fill="#6aa864" />
            </g>
          );
        })}
      {c.monitor && <rect x={-0.28} y={-c.d / 2 + 0.07} width={0.56} height={0.07} rx={0.02} fill="#111" />}
      {c.id === "sofa-modular" && <rect x={-c.w / 2 + 0.05} y={-c.d / 2 + 0.05} width={c.w - 0.1} height={0.25} fill="rgba(0,0,0,.18)" />}
      {c.id === "tv-mobile" && <rect x={-c.w / 2} y={-c.d / 2} width={c.w} height={0.1} fill="#555" />}
    </g>
  );
}

// ── side panels ─────────────────────────────────────────────
export function ItemPanel({
  p,
  onUpdate,
  onRemove,
  onDuplicate,
  onClose,
}: {
  p: Placement;
  onUpdate: (patch: Partial<Placement>) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onClose: () => void;
}) {
  const c = CATALOG_BY_ID[p.item];
  const room = roomAt([p.x, p.y]);
  const problems = problemsOf(p);
  return (
    <section className="info">
      <button className="close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <div className="type" style={{ color: "#888" }}>
        Furniture · {c?.category}
      </div>
      <h2>{c?.name ?? p.item}</h2>
      <dl>
        <dt>Size</dt>
        <dd>
          {c ? `${(c.w * 100).toFixed(0)} × ${(c.d * 100).toFixed(0)} cm` : "?"}{" "}
          {c && !c.measured && <span className="muted">(typical, not measured)</span>}
        </dd>
        <dt>Room</dt>
        <dd>{room ? `${room.name}${room.number ? " " + room.number : ""}` : "—"}</dd>
        <dt>Position</dt>
        <dd>
          x {p.x.toFixed(2)} · y {p.y.toFixed(2)} m
        </dd>
        <dt>Rotation</dt>
        <dd>{Math.round(((p.rot % 360) + 360) % 360)}°</dd>
        {c?.monitor && (
          <>
            <dt>Monitor</dt>
            <dd>Yes</dd>
          </>
        )}
      </dl>
      {problems.length > 0 && <p className="note warn">⚠ {problems.join(" · ")}</p>}
      <div className="btnrow">
        <button onClick={() => onUpdate({ rot: (p.rot + 90) % 360 })}>⟳ Rotate</button>
        <button onClick={onDuplicate}>⧉ Duplicate</button>
        <button className="danger" onClick={onRemove}>
          Delete
        </button>
      </div>
      <p className="muted keys">Drag to move · R rotate 90° · Shift+R 15° · arrows nudge · D duplicate · Del delete</p>
    </section>
  );
}

export function RoomInventory({ room, items, onAdd }: { room: Room; items: Placement[]; onAdd: (item: string) => void }) {
  const inRoom = items.filter((p) => roomAt([p.x, p.y])?.id === room.id);
  const counts = new Map<string, number>();
  for (const p of inRoom) counts.set(p.item, (counts.get(p.item) ?? 0) + 1);
  const desks = inRoom.filter((p) => CATALOG_BY_ID[p.item]?.category === "desk").length;
  const monitors = inRoom.filter((p) => CATALOG_BY_ID[p.item]?.monitor).length;
  const seats = inRoom.filter((p) => CATALOG_BY_ID[p.item]?.category === "seating").length;
  const problems = inRoom.filter((p) => problemsOf(p).length > 0).length;
  const [pick, setPick] = useState(CATALOG[0].id);
  return (
    <section>
      <h3>Furniture in this room</h3>
      {inRoom.length === 0 ? (
        <p className="muted">Nothing placed yet.</p>
      ) : (
        <>
          <dl>
            <dt>Desks</dt>
            <dd>{desks}</dd>
            <dt>Monitors</dt>
            <dd>{monitors}</dd>
            <dt>Seats</dt>
            <dd>
              {seats}
              {room.capacity != null && <span className="muted"> · capacity {room.capacity}</span>}
            </dd>
            {problems > 0 && (
              <>
                <dt>Problems</dt>
                <dd className="warntext">{problems} item(s) — red outline</dd>
              </>
            )}
          </dl>
          <table className="inv">
            <tbody>
              {[...counts.entries()]
                .sort((a, b) => b[1] - a[1])
                .map(([id, n]) => {
                  const c = CATALOG_BY_ID[id];
                  return (
                    <tr key={id}>
                      <td>
                        <span className="dot" style={{ background: c?.fill }} />
                        {c?.name ?? id}
                        {c && !c.counted && <span className="est" title="Estimated from photos — not counted yet">est.</span>}
                      </td>
                      <td>{n}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </>
      )}
      <div className="btnrow">
        <select value={pick} onChange={(e) => setPick(e.target.value)}>
          {CATALOG.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button onClick={() => onAdd(pick)}>+ Add</button>
      </div>
    </section>
  );
}
