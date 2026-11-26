"""Generates the starting Hive layout -> src/data/layout.json (run once; edits then happen in the app)."""
import json, os
P = []
def add(item, x, y, rot=0):
    n = sum(1 for p in P if p["item"] == item) + 1
    P.append({"id": f"hive-{item}-{n}", "item": item, "x": round(x, 2), "y": round(y, 2), "rot": rot})

# ── Co-working: 3 benches running north-south (toward the south windows) ──
ys = [45.2, 46.8, 48.4, 50.0]
benches = [(46.0, ["desk-standard"] * 8), (50.0, ["desk-standard"] * 8),
           (54.0, ["desk-standard"] * 4 + ["desk-standing-brown"] * 4)]
for cx, kinds in benches:
    for i, y in enumerate(ys):
        add(kinds[i], cx - 0.4, y, 90);  add("chair-office", cx - 1.15, y)   # west side, faces west
        add(kinds[i + 4], cx + 0.4, y, 270); add("chair-office", cx + 1.15, y)  # east side, faces east

# White standing desks: 3 against the pocket's north wall, 3 along the east windows
for x in (44.2, 45.8, 47.4): add("desk-standing-white", x, 42.0, 0)
for y in (45.2, 46.8, 50.2): add("desk-standing-white", 57.5, y, 90)

# ── Divider: high desks + planters between chill zone and co-working ──
for x in (51.2, 52.8): add("desk-high", x, 43.0, 180)
for x in (50.6, 51.6, 52.4, 53.4): add("stool-high", x, 42.25)
for x in (50.45, 52.0, 53.55): add("planter-3", x, 43.95)  # pot row behind the high desks

# ── Chill zone by the east windows ──
add("tv-mobile", 57.2, 38.6, 90)
add("flipchart", 57.1, 40.8, 90)
add("sofa-modular", 53.0, 38.8, 270)
for x, y in [(54.8, 37.2), (55.4, 39.2), (54.6, 40.9), (56.3, 41.9), (51.0, 40.3), (50.3, 41.5), (50.2, 39.0), (56.7, 36.8)]:
    add("beanbag", x, y)
for x, y in [(54.1, 38.9), (51.6, 37.6), (55.7, 40.5)]: add("side-table", x, y)
for x in (50.2, 50.9): add("ottoman", x, 37.4)
add("bin-recycling", 48.4, 40.0, 90)

out = os.path.join(os.path.dirname(__file__), "..", "src", "data", "layout.json")
json.dump({"version": 1, "placements": P}, open(out, "w"), indent=1)
from collections import Counter
print(len(P), Counter(p["item"] for p in P))
