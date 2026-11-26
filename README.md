# CODE Campus — floor plan & interior planner

A 2D top-down plan of the CODE University campus (KALLE building, Donaustraße 44, 1st floor)
at true scale. You can see every room and move furniture around. The goal: plan interior
changes on the plan first, then carry them out on the real campus.

## Run it

```bash
npm install     # first time only
npm run dev     # opens on http://localhost:5199
```

## Using it

| Action | How |
|---|---|
| Pan / zoom | drag the map / scroll or pinch |
| Fit whole floor | **⤢ Fit** or `F` |
| Room details + its furniture | click a room |
| Add furniture | click a room → pick an item → **+ Add** |
| Move furniture | drag it (snaps to 5 cm) |
| Rotate | select it → `R` (90°) or `Shift+R` (15°) |
| Nudge | arrow keys (5 cm), `Shift`+arrows (50 cm) |
| Duplicate / delete | `D` / `Delete` |
| Measure a distance | **📏 Measure** or `M`, then click two points |
| Toggle furniture, labels, columns, grid, escape-plan underlay | **View ▾** |
| Overview + legend | **ⓘ Info** |

A **red outline** on an item means it's on an escape route, hits a column, or sticks
through a wall.

## How saving works

There are two layers:

1. **Starting layout** (`src/data/layout.json`). This is shared and lives in the project.
   Everyone sees it.
2. **Your edits.** Saved automatically in *your browser* (localStorage). They survive a
   reload, but **other people don't see them**, and clearing browser data loses them.

To keep or share your edits: **View ▾ → Export layout (JSON)**. This downloads a file.
To make it the new shared starting layout, replace `src/data/layout.json` with it and
commit. **View ▾ → Reset furniture** throws away your browser edits.

(Later: proposals + approval would replace this with a shared database.)

## How the plan was made

- **Outer size, 58.2 × 52.0 m.** From Berlin's official building cadastre (ALKIS,
  building `DEBE08YYF0000224`, open data under dl-de/zero-2-0). Raw data is in
  `data/alkis-buildings-epsg25833.geojson`.
- **Walls and rooms.** Traced from the fire escape plan (`building-exit-plan.png`). The
  photo was straightened and scaled to the cadastre outline. The straightened version is
  the "Escape plan" underlay.
- **Names and types.** From the CODE floor plan (`code-floor-plan.png`). These are our own
  working labels and don't have to match Notion.
- **Capacities.** From the Notion "Room db".
- **Accuracy.** Outer walls about ±0.2 m, inner walls about ±0.3–0.5 m. Checked against
  standard sizes: doors, toilet cubicles, elevators, stairs.

Coordinates are metres. The origin is the north-west outer corner, x points east, y points
south. The building grid is turned about 15° from true north.

## Files

| Path | What |
|---|---|
| `src/data/floor.ts` | Rooms (polygons in metres), columns, the movable Tet/Ris partition, colours |
| `src/data/furniture.ts` | Furniture catalog: sizes, colours, measured/counted flags |
| `src/data/layout.json` | Starting furniture positions |
| `tools/hive_layout.py` | Script that generated Hive's starting layout |
| `src/furniture.tsx` | Furniture drawing, editing, problem checks, browser saving |
| `src/App.tsx` | The plan viewer (pan/zoom, rooms, panels, toolbar) |
| `public/underlays/` | Straightened escape plan |
| `photos/` | Reference photos per room (local only, not in git: they may show people) |

## Status

- **Done.** Floor shell for all 37 rooms. Hive furnished: 32 desks and 30 monitors
  counted, the rest estimated from photos.
- **Next.** Count furniture in the other rooms. Measure the standard desk, standing desk
  and planter. Check the items marked *est.*
- **Not on the map yet.** A.4, Mingle/Easy Work, B.8.
