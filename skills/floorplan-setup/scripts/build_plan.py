#!/usr/bin/env python3
"""Turn a draft (picture pixels) into a clean Glass Floorplan file (centimetres).

Usage:  python3 build_plan.py draft.json out.floorplan.json

Draft (all coordinates in pixels of the picture):
{
  "image": [1080, 780],            # picture size
  "cm_per_px": 1.0,                # scale (from a printed dimension; otherwise estimated)
  "scale": "measured",             # "measured" | "estimated"
  "rooms": [ {"name": "Living", "points": [[x, y], ...],      # the room's corners in order around it (any shape)
              "furniture": [[x1, y1, x2, y2, "sofa"], ...]},
             {"name": "Bath", "rect": [x1, y1, x2, y2]}, ... ],   # rect: short for a plain rectangle
  "windows": [[x1, y1, x2, y2], ...],   # on outer walls
  "doors": [[x1, y1, x2, y2], ...],     # passages between two rooms
  "entrance": [x1, y1, x2, y2],         # optional, front door on an outer wall
  "devices": [{"name": "Floor lamp", "kind": "light", "icon": "floorlamp", "at": [x, y]}, ...]   # optional
}

What the script does: converts to cm with the top-left room corner as origin, rounds to 5 cm, lets neighbouring rooms
share exactly one wall line, makes every wall horizontal or vertical, puts windows / doors / the entrance exactly onto the
nearest wall, keeps furniture inside its room, keeps device spots inside their room and adds "image_rect" (where the
picture lies in plan coordinates, so it lines up as a template in the editor). Every room comes out as "points".
Warnings go to stderr. Standard library only.
"""
import json, re, sys

KINDS = {"sofa", "armchair", "bed", "bed_single", "table", "round_table", "chair", "desk", "wardrobe", "shelf", "sideboard", "tv",
         "counter", "fridge", "bath", "shower", "toilet", "sink", "washer", "plant", "rug", "stairs", "block"}
DEVICE_KINDS = {"light", "tv", "speaker", "thermostat", "radiator", "sensor", "blind", "vacuum"}
LAMP_ICONS = {"bulb", "ceiling", "chandelier", "pendant", "lamp", "floorlamp", "desklamp", "strip", "spot", "wall", "candle"}
warn = lambda *a: print("warning:", *a, file=sys.stderr)


def norm_rect(r):
    x1, y1, x2, y2 = (float(v) for v in r[:4])
    return [min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2)]


def snap5(v):
    return int(round(v / 5.0) * 5)


def room_points(r):
    """the corners of a draft room: its points, or the four corners of its rect"""
    if r.get("points"):
        return [[float(p[0]), float(p[1])] for p in r["points"] if len(p) >= 2]
    if r.get("rect"):
        x1, y1, x2, y2 = norm_rect(r["rect"])
        return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]
    return []


def area2(P):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))


def clean(P):
    """no repeated points, no points in the middle of a straight wall, clockwise (y points down)"""
    Q, changed = [list(p) for p in P], True
    while changed and len(Q) > 2:
        changed = False
        for i in range(len(Q)):
            a, p, b = Q[i - 1], Q[i], Q[(i + 1) % len(Q)]
            if p == b or (a[0] == p[0] == b[0]) or (a[1] == p[1] == b[1]):
                del Q[i]
                changed = True
                break
    if len(Q) >= 4 and area2(Q) < 0:
        Q.reverse()
    return Q


def straighten(P, name):
    """a wall that is still slanted after snapping becomes a step"""
    out = []
    for i, p in enumerate(P):
        q = P[(i + 1) % len(P)]
        out.append(p)
        if p[0] != q[0] and p[1] != q[1]:
            warn(f"slanted wall in {name!r} ({p} → {q}) – drawn as a step; add the corner point")
            out.append([q[0], p[1]])
    return out


def parts(P):
    """the room as rectangles: horizontal bands, cut where the outline turns"""
    ys = sorted({p[1] for p in P})
    V = [(a[0], min(a[1], b[1]), max(a[1], b[1])) for a, b in zip(P, P[1:] + P[:1]) if a[0] == b[0]]
    out = []
    for y1, y2 in zip(ys, ys[1:]):
        y = (y1 + y2) / 2
        xs = sorted(x for x, lo, hi in V if lo < y < hi)
        for x1, x2 in zip(xs[0::2], xs[1::2]):
            up = next((q for q in out if q[0] == x1 and q[2] == x2 and q[3] == y1), None)
            if up:
                up[3] = y2
            else:
                out.append([x1, y1, x2, y2])
    return out


def inside(P, x, y):
    """point in the room (on a wall counts)"""
    for a, b in zip(P, P[1:] + P[:1]):
        if min(a[0], b[0]) <= x <= max(a[0], b[0]) and min(a[1], b[1]) <= y <= max(a[1], b[1]):
            return True
    c = False
    for a, b in zip(P, P[-1:] + P[:-1]):
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
    return c


def main(src, dst):
    d = json.load(open(src, encoding="utf-8"))
    s = float(d.get("cm_per_px") or 1.0)
    rooms = [r for r in d.get("rooms", []) if len(room_points(r)) >= 3]
    if not rooms:
        sys.exit("no rooms in the draft")
    names = [str(r.get("name") or f"Room {i + 1}").strip() for i, r in enumerate(rooms)]
    raw = [room_points(r) for r in rooms]
    ox, oy = min(p[0] for P in raw for p in P), min(p[1] for P in raw for p in P)
    cm = lambda x, y: ((x - ox) * s, (y - oy) * s)
    rect_cm = lambda q: [*cm(q[0], q[1]), *cm(q[2], q[3])]
    raw = [[list(cm(*p)) for p in P] for P in raw]

    # one line per wall: cluster nearly equal x / y values (tolerance ~ a wall thickness) – neighbours share one wall
    # line, and a wall drawn a little crooked comes out straight
    tol = 25.0
    def cluster(vals):
        vals = sorted(vals)
        groups, cur = [], [vals[0]]
        for v in vals[1:]:
            if v - cur[-1] <= tol:
                cur.append(v)
            else:
                groups.append(cur)
                cur = [v]
        groups.append(cur)
        return {v: snap5(sum(g) / len(g)) for g in groups for v in g}
    cx = cluster([p[0] for P in raw for p in P])
    cy = cluster([p[1] for P in raw for p in P])
    R = []
    for i, P in enumerate(raw):
        Q = clean(straighten(clean([[cx[p[0]], cy[p[1]]] for p in P]), names[i]))
        R.append(Q if len(Q) >= 4 and area2(Q) > 0 else None)
        if not R[-1]:
            warn(f"room {names[i]!r} has no area left after snapping – skipped")
    keep = [i for i, P in enumerate(R) if P]
    rooms, names, R = [rooms[i] for i in keep], [names[i] for i in keep], [R[i] for i in keep]
    PARTS = [parts(P) for P in R]
    for i, P in enumerate(R):
        b = [min(p[0] for p in P), min(p[1] for p in P), max(p[0] for p in P), max(p[1] for p in P)]
        if b[2] - b[0] < 40 or b[3] - b[1] < 40:
            warn(f"room {names[i]!r} is very small: {P}")
    for i in range(len(R)):
        for j in range(i + 1, len(R)):
            for a in PARTS[i]:
                for b in PARTS[j]:
                    ix, iy = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
                    if ix > 10 and iy > 10:
                        warn(f"rooms {names[i]!r} and {names[j]!r} overlap ({ix:.0f} × {iy:.0f} cm)")

    edges = []  # (axis, line, lo, hi, room index)
    for i, P in enumerate(R):
        for a, b in zip(P, P[1:] + P[:1]):
            if a[1] == b[1]:
                edges.append(("h", a[1], min(a[0], b[0]), max(a[0], b[0]), i))
            else:
                edges.append(("v", a[0], min(a[1], b[1]), max(a[1], b[1]), i))

    def on_wall(seg, want_shared):
        """put a segment onto the nearest wall; shared = between two rooms (doors), else an outer wall"""
        x1, y1, x2, y2 = rect_cm(norm_rect(seg))
        horiz = (x2 - x1) >= (y2 - y1)
        mid = ((x1 + x2) / 2, (y1 + y2) / 2)
        best = None
        for ax, line, lo, hi, i in edges:
            if (ax == "h") != horiz:
                continue
            along = mid[0] if horiz else mid[1]
            across = mid[1] if horiz else mid[0]
            dist = abs(across - line) + max(0, lo - along, along - hi)
            shared = sum(1 for e in edges if e[0] == ax and e[1] == line and e[2] < along < e[3]) > 1
            if want_shared is not None and shared != want_shared:
                dist += 400
            if not best or dist < best[0]:
                best = (dist, ax, line, lo, hi)
        if not best or best[0] > 150:
            warn(f"segment {seg} is far from every wall – skipped")
            return None
        _, ax, line, lo, hi = best
        a, b = (x1, x2) if horiz else (y1, y2)
        a, b = max(lo, snap5(a)), min(hi, snap5(b))
        if b - a < 20:
            return None
        return [a, line, b, line] if horiz else [line, a, line, b]

    def part_at(i, x, y):
        """the rectangle of room i that holds the point (else the nearest one)"""
        dist = lambda q: max(q[0] - x, 0, x - q[2]) + max(q[1] - y, 0, y - q[3])
        return min(PARTS[i], key=dist)

    out_rooms = []
    for i, r in enumerate(rooms):
        room = {"name": names[i], "points": R[i]}
        if r.get("label") == "bottom":
            room["label"] = "bottom"
        furn = []
        for f in r.get("furniture", []) or []:
            kind = f[4] if len(f) > 4 else "block"
            if kind not in KINDS:
                warn(f"unknown furniture kind {kind!r} → block")
                kind = "block"
            a = rect_cm(norm_rect(f))
            # inside the part of the room it stands in
            q = part_at(i, (a[0] + a[2]) / 2, (a[1] + a[3]) / 2)
            a = [max(q[0] + 5, snap5(a[0])), max(q[1] + 5, snap5(a[1])), min(q[2] - 5, snap5(a[2])), min(q[3] - 5, snap5(a[3]))]
            if a[2] - a[0] >= 10 and a[3] - a[1] >= 10:
                furn.append([*a, kind])
        if furn:
            room["furniture"] = furn
        out_rooms.append(room)

    out = {"format": "glass-floorplan", "version": 2, "scale": "measured" if d.get("scale") == "measured" else "estimated", "rooms": out_rooms}
    out["windows"] = [w for w in (on_wall(x, False) for x in d.get("windows", []) or []) if w]
    out["doors"] = [w for w in (on_wall(x, True) for x in d.get("doors", []) or []) if w]
    if d.get("entrance"):
        e = on_wall(d["entrance"], False)
        if e:
            out["entrance"] = e
    devices = []
    for x in d.get("devices", []) or []:
        kind = str(x.get("kind", "")).lower()
        if kind not in DEVICE_KINDS or not x.get("at"):
            warn(f"device {x!r} needs a kind ({', '.join(sorted(DEVICE_KINDS))}) and at – skipped")
            continue
        px, py = cm(*[float(v) for v in x["at"][:2]])
        i = next((i for i, P in enumerate(R) if inside(P, px, py)), None)
        if i is None:
            warn(f"device {x.get('name')!r} is outside every room – skipped")
            continue
        q = part_at(i, px, py)
        dev = {"name": str(x.get("name") or kind).strip(), "kind": kind}
        if kind == "light" and x.get("icon") in LAMP_ICONS:
            dev["icon"] = x["icon"]
        dev["at"] = [snap5(min(max(px, q[0] + 20), q[2] - 20)), snap5(min(max(py, q[1] + 20), q[3] - 20))]
        devices.append(dev)
    if devices:
        out["devices"] = devices
    if d.get("image"):
        w, h = d["image"][:2]
        out["image_rect"] = [round(-ox * s), round(-oy * s), round((w - ox) * s), round((h - oy) * s)]
    txt = json.dumps(out, indent=1, ensure_ascii=False)
    txt = re.sub(r"\[\s+([^\[\]{}]*?)\s+\]", lambda m: "[" + re.sub(r"\s+", " ", m.group(1)) + "]", txt)  # number lists on one line
    txt = re.sub(r"\[\s+((?:\[[^\[\]]*\],?\s*)+?)\s*\]", lambda m: "[" + re.sub(r",\s+", ", ", m.group(1).strip()) + "]"
                 if all(len(p.split(",")) == 2 for p in re.findall(r"\[([^\[\]]*)\]", m.group(1))) else m.group(0), txt)  # points on one line
    open(dst, "w", encoding="utf-8").write(txt + "\n")
    total = sum(area2(P) for P in R) / 2 / 1e4
    shaped = sum(1 for P in R if len(P) > 4)
    print(f"{dst}: {len(out_rooms)} rooms ({total:.1f} m², {shaped} not rectangular), {len(out['doors'])} doors, {len(out['windows'])} windows, "
          f"{sum(len(r.get('furniture', [])) for r in out_rooms)} furniture, {len(devices)} device spots, scale {out['scale']}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
