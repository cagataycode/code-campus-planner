import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COLUMNS, FLOOR, PARTITIONS, ROOMS, TYPE_STYLE, UNPLACED, type Pt, type Room, type RoomType } from "./data/floor";
import { bbox, dist, labelAnchor, polygonArea, toPath } from "./geometry";
import { exportLayout, FurnitureItem, ItemPanel, problemsOf, RoomInventory, useLayout } from "./furniture";

type View = { x: number; y: number; k: number }; // screen = (world - x/y) * k

const PAD_M = 3;

export default function App() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ x: -PAD_M, y: -PAD_M, k: 12 });
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [showUnderlay, setShowUnderlay] = useState(false);
  const [underlayOpacity, setUnderlayOpacity] = useState(0.6);
  const [showGrid, setShowGrid] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [showColumns, setShowColumns] = useState(true);
  const [measuring, setMeasuring] = useState(false);
  const [measure, setMeasure] = useState<Pt[]>([]);
  const drag = useRef<{ sx: number; sy: number; vx: number; vy: number; moved: boolean } | null>(null);
  const itemDrag = useRef<{ id: string; ox: number; oy: number; moved: boolean; sx: number; sy: number } | null>(null);
  const layout = useLayout();
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [showFurniture, setShowFurniture] = useState(true);
  const [viewMenu, setViewMenu] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  // ── sizing & fit ─────────────────────────────────────────
  const fit = useCallback(
    (w = size.w, h = size.h) => {
      const x0 = -9; // include Hydrogen terrace
      const m = 0.6;
      const W = FLOOR.width - x0 + 2 * m;
      const H = FLOOR.height + 2 * m;
      const k = Math.min(w / W, h / H);
      setView({ x: x0 - m - (w / k - W) / 2, y: -m - (h / k - H) / 2, k });
    },
    [size],
  );

  useEffect(() => {
    const el = svgRef.current!;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // keep the plan fitted to the window until the user pans or zooms
  const userMoved = useRef(false);
  useEffect(() => {
    if (!userMoved.current && size.w > 100) fit(size.w, size.h);
  }, [size, fit]);

  const toWorld = useCallback(
    (clientX: number, clientY: number): Pt => {
      const r = svgRef.current!.getBoundingClientRect();
      return [(clientX - r.left) / view.k + view.x, (clientY - r.top) / view.k + view.y];
    },
    [view],
  );

  // ── zoom (wheel / trackpad) ──────────────────────────────
  useEffect(() => {
    const el = svgRef.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      userMoved.current = true;
      const r = el.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      setView((v) => {
        if (e.ctrlKey || !e.deltaX) {
          const k = Math.min(200, Math.max(3, v.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
          const wx = mx / v.k + v.x;
          const wy = my / v.k + v.y;
          return { k, x: wx - mx / k, y: wy - my / k };
        }
        return { ...v, x: v.x + e.deltaX / v.k, y: v.y + e.deltaY / v.k };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // ── keyboard ─────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "Escape") {
        setMeasure([]);
        setMeasuring(false);
        setSelected(null);
        setSelectedItem(null);
      }
      if (selectedItem) {
        const it = layout.items.find((p) => p.id === selectedItem);
        if (it) {
          const step = e.shiftKey ? 0.5 : 0.05;
          const nudge: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
          if (nudge[e.key]) {
            e.preventDefault();
            layout.update(it.id, { x: +(it.x + nudge[e.key][0]).toFixed(2), y: +(it.y + nudge[e.key][1]).toFixed(2) });
            return;
          }
          if (e.key === "r" || e.key === "R") {
            layout.update(it.id, { rot: (it.rot + (e.shiftKey ? 15 : 90)) % 360 });
            return;
          }
          if (e.key === "d" || e.key === "D") {
            setSelectedItem(layout.add(it.item, it.x + 0.3, it.y + 0.3, it.rot));
            return;
          }
          if (e.key === "Delete" || e.key === "Backspace") {
            layout.remove(it.id);
            setSelectedItem(null);
            return;
          }
        }
      }
      if (e.key === "m" || e.key === "M") setMeasuring((m) => !m);
      if (e.key === "f" || e.key === "F") fit();
      if (e.key === "u" || e.key === "U") setShowUnderlay((s) => !s);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fit, selectedItem, layout]);

  // ── pointer: pan / measure / select ──────────────────────
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const itemId = !measuring && (e.target as Element).closest("[data-item]")?.getAttribute("data-item");
    const it = itemId ? layout.items.find((p) => p.id === itemId) : undefined;
    if (it) {
      const [wx, wy] = toWorld(e.clientX, e.clientY);
      itemDrag.current = { id: it.id, ox: wx - it.x, oy: wy - it.y, moved: false, sx: e.clientX, sy: e.clientY };
      return;
    }
    drag.current = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const w = toWorld(e.clientX, e.clientY);
    setCursor(w);
    const id = itemDrag.current;
    if (id) {
      if (Math.abs(e.clientX - id.sx) + Math.abs(e.clientY - id.sy) > 3) id.moved = true;
      if (id.moved) {
        const snap = (v: number) => Math.round(v * 20) / 20; // 5 cm
        layout.update(id.id, { x: snap(w[0] - id.ox), y: snap(w[1] - id.oy) });
      }
      return;
    }
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    if (d.moved) userMoved.current = true;
    if (d.moved) setView((v) => ({ ...v, x: d.vx - dx / v.k, y: d.vy - dy / v.k }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const id = itemDrag.current;
    if (id) {
      itemDrag.current = null;
      setSelectedItem(id.id);
      setSelected(null);
      return;
    }
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved) return;
    const p = toWorld(e.clientX, e.clientY);
    if (measuring) {
      setMeasure((m) => (m.length >= 2 ? [p] : [...m, p]));
      return;
    }
    const roomId = (e.target as Element).closest("[data-room]")?.getAttribute("data-room") ?? null;
    setSelected(roomId);
    setSelectedItem(null);
  };

  const selectedRoom = ROOMS.find((r) => r.id === selected) ?? null;
  const selItem = layout.items.find((p) => p.id === selectedItem) ?? null;
  const panelOpen = showInfo || !!selItem || !!selectedRoom;
  const problemIds = useMemo(() => new Set(layout.items.filter((p) => problemsOf(p).length > 0).map((p) => p.id)), [layout.items]);

  const addToRoom = (room: Room, item: string) => {
    const a = labelAnchor(room.polygon).at;
    const id = layout.add(item, +a[0].toFixed(2), +(a[1] + 1.5).toFixed(2));
    setSelectedItem(id);
  };

  // ── draw order: big/background first ─────────────────────
  const ordered = useMemo(() => {
    const rank: Partial<Record<RoomType, number>> = { void: 0, terrace: 1, corridor: 2 };
    return [...ROOMS].sort((a, b) => (rank[a.type] ?? 5) - (rank[b.type] ?? 5));
  }, []);

  const gridLines = useMemo(() => {
    const lines: { d: string; major: boolean }[] = [];
    for (let x = -10; x <= 60; x++) lines.push({ d: `M${x},-2V54`, major: x % 5 === 0 });
    for (let y = -2; y <= 54; y++) lines.push({ d: `M-10,${y}H60`, major: y % 5 === 0 });
    return lines;
  }, []);

  const px = 1 / view.k; // one screen pixel in metres

  const legendTypes = (Object.keys(TYPE_STYLE) as RoomType[]).filter((t) => ROOMS.some((r) => r.type === t));

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <strong>CODE</strong> <span>// Floor plan</span>
        </div>
        <div className="tools">
          <button className={measuring ? "on" : ""} onClick={() => setMeasuring((m) => !m)} title="Measure distances (M)">
            📏 Measure
          </button>
          <button onClick={() => fit()} title="Fit floor to window (F)">
            ⤢ Fit
          </button>
          <div className="menu">
            <button className={viewMenu ? "on" : ""} onClick={() => setViewMenu((v) => !v)}>
              View ▾
            </button>
            {viewMenu && (
              <div className="dropdown" onMouseLeave={() => setViewMenu(false)}>
                <label>
                  <input type="checkbox" checked={showFurniture} onChange={(e) => setShowFurniture(e.target.checked)} /> Furniture
                </label>
                <label>
                  <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> Room labels
                </label>
                <label>
                  <input type="checkbox" checked={showColumns} onChange={(e) => setShowColumns(e.target.checked)} /> Columns
                </label>
                <label>
                  <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> 1 m grid
                </label>
                <label title="Escape plan underlay (U)">
                  <input type="checkbox" checked={showUnderlay} onChange={(e) => setShowUnderlay(e.target.checked)} /> Escape plan
                </label>
                {showUnderlay && (
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={underlayOpacity}
                    onChange={(e) => setUnderlayOpacity(+e.target.value)}
                    aria-label="Underlay opacity"
                  />
                )}
                <hr />
                <button onClick={() => exportLayout(layout.items)}>⬇ Export layout (JSON)</button>
                {layout.isModified && (
                  <button
                    onClick={() => {
                      if (confirm("Discard your furniture changes and go back to the starting layout?")) {
                        layout.reset();
                        setSelectedItem(null);
                      }
                    }}
                  >
                    ↺ Reset furniture
                  </button>
                )}
              </div>
            )}
          </div>
          <button className={panelOpen ? "on" : ""} onClick={() => setShowInfo((v) => !v)} title="Info & legend">
            ⓘ Info
          </button>
        </div>
      </header>

      <main className="stage">
        <svg
          ref={svgRef}
          className={"plan" + (measuring ? " measuring" : "")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => setCursor(null)}
        >
          <g transform={`scale(${view.k}) translate(${-view.x} ${-view.y})`}>
            {showGrid && (
              <g className="grid">
                {gridLines.map((l, i) => (
                  <path key={i} d={l.d} strokeWidth={l.major ? px * 1 : px * 0.5} className={l.major ? "major" : ""} />
                ))}
              </g>
            )}

            {showUnderlay && (
              <image
                href={FLOOR.underlay.src}
                x={FLOOR.underlay.x}
                y={FLOOR.underlay.y}
                width={FLOOR.underlay.width}
                height={FLOOR.underlay.height}
                opacity={underlayOpacity}
                preserveAspectRatio="none"
                style={{ pointerEvents: "none" }}
              />
            )}

            {ordered.map((r) => (
              <RoomShape key={r.id} room={r} hovered={hover === r.id} selected={selected === r.id} px={px} onHover={setHover} faded={showUnderlay} />
            ))}

            {/* portable partitions */}
            {PARTITIONS.map((w) => (
              <line key={w.id} x1={w.from[0]} y1={w.from[1]} x2={w.to[0]} y2={w.to[1]} className="partition" strokeWidth={0.25} strokeDasharray="0.6 0.4" />
            ))}

            {/* exterior wall */}
            <path d={toPath(FLOOR.outline)} className="exterior" strokeWidth={FLOOR.exteriorWallThickness} />

            {showColumns &&
              COLUMNS.map((c, i) =>
                c.shape === "round" ? (
                  <circle key={i} cx={c.at[0]} cy={c.at[1]} r={c.size / 2} className="column" />
                ) : (
                  <rect key={i} x={c.at[0] - c.size / 2} y={c.at[1] - c.size / 2} width={c.size} height={c.size} className="column" />
                ),
              )}

            {showFurniture &&
              layout.items.map((p) => <FurnitureItem key={p.id} p={p} selected={p.id === selectedItem} problem={problemIds.has(p.id)} />)}

            {showLabels &&
              ordered
                .filter((r) => !r.hideLabel && r.type !== "void")
                .map((r) => <RoomLabel key={r.id} room={r} k={view.k} />)}

            {measure.length > 0 && <MeasureLayer pts={measure} cursor={measuring ? cursor : null} px={px} />}
          </g>
        </svg>

        <div className="hud">
          <ScaleBar k={view.k} />
          <div className="coords">{cursor ? `x ${cursor[0].toFixed(1)} m · y ${cursor[1].toFixed(1)} m` : " "}</div>
          {measuring && <div className="hint">Click two points to measure · Esc to stop</div>}
        </div>
      </main>

      {panelOpen && (
        <aside className="side">
          {selItem ? (
            <ItemPanel
              p={selItem}
              onUpdate={(patch) => layout.update(selItem.id, patch)}
              onRemove={() => {
                layout.remove(selItem.id);
                setSelectedItem(null);
              }}
              onDuplicate={() => setSelectedItem(layout.add(selItem.item, selItem.x + 0.3, selItem.y + 0.3, selItem.rot))}
              onClose={() => { setSelectedItem(null); setShowInfo(false); }}
            />
          ) : selectedRoom ? (
            <>
              <RoomInfo room={selectedRoom} onClose={() => { setSelected(null); setShowInfo(false); }} />
              <RoomInventory room={selectedRoom} items={layout.items} onAdd={(it) => addToRoom(selectedRoom, it)} />
            </>
          ) : (
            <Overview />
          )}
          <section>
            <h3>Legend</h3>
            <ul className="legend">
              {legendTypes.map((t) => (
                <li key={t}>
                  <span className="swatch" style={{ background: TYPE_STYLE[t].fill, borderColor: TYPE_STYLE[t].stroke }} />
                  {TYPE_STYLE[t].label}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      )}
    </div>
  );
}

function RoomShape({
  room,
  hovered,
  selected,
  px,
  onHover,
  faded,
}: {
  room: Room;
  faded: boolean;
  hovered: boolean;
  selected: boolean;
  px: number;
  onHover: (id: string | null) => void;
}) {
  const s = TYPE_STYLE[room.type];
  const d = toPath(room.polygon) + (room.holes ?? []).map(toPath).join("");
  const outlined = s.stroke !== s.fill;
  return (
    <path
      d={d}
      data-room={room.id}
      fillRule="evenodd"
      fill={s.fill}
      fillOpacity={faded ? 0.3 : 1}
      stroke={selected ? "#ffd400" : outlined ? s.stroke : "#0b0b0c"}
      strokeWidth={selected ? px * 3 : outlined ? 0.18 : 0.12}
      className={"room" + (hovered ? " hover" : "") + (room.type === "void" ? " void" : "")}
      onPointerEnter={() => onHover(room.id)}
      onPointerLeave={() => onHover(null)}
    />
  );
}

function RoomLabel({ room, k }: { room: Room; k: number }) {
  const s = TYPE_STYLE[room.type];
  const { at, width, height } = useMemo(() => labelAnchor(room.polygon), [room]);
  const longest = Math.max(room.name.length, (room.number ?? "").length, 3);
  const fs = Math.min(1.1, (width * 0.8) / (longest * 0.58), height / 3.6);
  if (fs * k < 6) return null; // too small to read at this zoom
  const two = !!room.number && room.number !== room.name;
  return (
    <text className="label" x={at[0]} y={at[1]} fill={s.text} stroke={s.fill} strokeWidth={fs * 0.22} fontSize={fs} textAnchor="middle">
      <tspan x={at[0]} dy={two ? -fs * 0.15 : fs * 0.35}>
        {room.name}
      </tspan>
      {two && (
        <tspan x={at[0]} dy={fs * 1.05} className="num" fontSize={fs * 0.78}>
          {room.number}
        </tspan>
      )}
    </text>
  );
}

function MeasureLayer({ pts, cursor, px }: { pts: Pt[]; cursor: Pt | null; px: number }) {
  const a = pts[0];
  const b = pts[1] ?? cursor;
  return (
    <g className="measure" pointerEvents="none">
      <circle cx={a[0]} cy={a[1]} r={px * 4} />
      {b && (
        <>
          <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={px * 2} />
          <circle cx={b[0]} cy={b[1]} r={px * 4} />
          <text x={(a[0] + b[0]) / 2} y={(a[1] + b[1]) / 2 - px * 8} fontSize={px * 14} textAnchor="middle">
            {dist(a, b).toFixed(2)} m
          </text>
        </>
      )}
    </g>
  );
}

function ScaleBar({ k }: { k: number }) {
  const steps = [1, 2, 5, 10, 20];
  const m = steps.find((s) => s * k >= 80) ?? 20;
  return (
    <div className="scalebar">
      <div style={{ width: m * k }} />
      <span>{m} m</span>
    </div>
  );
}

function RoomInfo({ room, onClose }: { room: Room; onClose: () => void }) {
  const area = polygonArea(room.polygon) - (room.holes ?? []).reduce((s, h) => s + polygonArea(h), 0);
  const b = bbox(room.polygon);
  const isRect = room.polygon.length === 4;
  const s = TYPE_STYLE[room.type];
  return (
    <section className="info">
      <button className="close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <div className="type" style={{ color: s.stroke === "#111111" ? "#888" : s.stroke }}>
        {s.label}
      </div>
      <h2>
        {room.name} {room.number && room.number !== room.name && <small>{room.number}</small>}
      </h2>
      <dl>
        <dt>Area</dt>
        <dd>{area.toFixed(1)} m²</dd>
        <dt>{isRect ? "Size" : "Bounding box"}</dt>
        <dd>
          {b.w.toFixed(1)} × {b.h.toFixed(1)} m
        </dd>
        {room.capacity != null && (
          <>
            <dt>Capacity</dt>
            <dd>
              {room.capacity} people <span className="muted">({(area / room.capacity).toFixed(1)} m² each)</span>
            </dd>
          </>
        )}
        {room.bookable && (
          <>
            <dt>Bookable</dt>
            <dd>{room.bookable}</dd>
          </>
        )}
      </dl>
      {room.note && <p className="note">{room.note}</p>}
    </section>
  );
}

function Overview() {
  const usable = ROOMS.filter((r) => !["void", "service", "terrace", "sublet"].includes(r.type));
  const area = usable.reduce((s, r) => s + polygonArea(r.polygon), 0);
  const seats = ROOMS.reduce((s, r) => s + (r.capacity ?? 0), 0);
  return (
    <section className="info">
      <h2>CODE Campus</h2>
      <p className="muted">Click a room for details. Drag to pan, scroll to zoom.</p>
      <dl>
        <dt>Rooms</dt>
        <dd>{ROOMS.filter((r) => !["corridor", "service", "void", "stairs", "elevator", "restroom"].includes(r.type)).length}</dd>
        <dt>CODE floor area</dt>
        <dd>≈ {Math.round(area)} m²</dd>
        <dt>Listed capacity</dt>
        <dd>{seats} people</dd>
      </dl>
      <h3>To check</h3>
      <ul className="checks">
        <li>
          <b>Not on the map yet:</b> {UNPLACED.map((u) => `${u.name} (${u.capacity})`).join(", ")}
        </li>
      </ul>
    </section>
  );
}
