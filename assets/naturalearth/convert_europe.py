# Natural Earth 1:110m admin-0 countries -> Europe wall-map outlines (LAEA 15E 52N), design px, simplified.
import json, sys, math
src, out = sys.argv[1], sys.argv[2]
L0, P0 = math.radians(15), math.radians(52)
def laea(lon, lat):
    l, p = math.radians(lon), math.radians(lat)
    k = math.sqrt(2 / (1 + math.sin(P0)*math.sin(p) + math.cos(P0)*math.cos(p)*math.cos(l-L0)))
    return k*math.cos(p)*math.sin(l-L0)*6371, k*(math.cos(P0)*math.sin(p) - math.sin(P0)*math.cos(p)*math.cos(l-L0))*6371
X0, X1, Y0, Y1 = -2350, 2050, -1950, 2250
S = 0.25                      # design px per km
W, H = (X1 - X0) * S, (Y1 - Y0) * S
def to_px(lon, lat):
    x, y = laea(lon, lat)
    return (x - X0) * S, (Y1 - y) * S
M = 60                        # clip margin (px) outside the visible map
def clip(poly, edge):
    # Sutherland-Hodgman against one axis-aligned edge: (axis, value, keep_greater)
    ax, v, g = edge
    inside = (lambda p: p[ax] >= v) if g else (lambda p: p[ax] <= v)
    outp = []
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        ia, ib = inside(a), inside(b)
        if ib:
            if not ia: outp.append(inter(a, b, ax, v))
            outp.append(b)
        elif ia: outp.append(inter(a, b, ax, v))
    return outp
def inter(a, b, ax, v):
    t = (v - a[ax]) / (b[ax] - a[ax])
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9
    imax, dmax = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / L
        if d > dmax: imax, dmax = i, d
    if dmax <= tol: return [a, b]
    return dp(pts[:imax + 1], tol)[:-1] + dp(pts[imax:], tol)
d = json.load(open(src, encoding="utf-8"))
countries = []
for f in d["features"]:
    pr = f["properties"]; g = f["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    rings = []
    for poly in polys:
        ring = [to_px(lon, lat) for lon, lat in poly[0]]       # outer ring only (no lakes at 1:110m in Europe)
        for e in [(0, -M, True), (0, W + M, False), (1, -M, True), (1, H + M, False)]:
            ring = clip(ring, e)
            if not ring: break
        if len(ring) < 3: continue
        if ring[0] != ring[-1]: ring.append(ring[0])
        far = max(range(len(ring)), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
        ring = dp(ring[:far + 1], 0.45)[:-1] + dp(ring[far:], 0.45)
        if len(ring) < 4: continue
        area = 0.5 * sum(ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1] for i in range(len(ring) - 1))
        if abs(area) < 6: continue
        rings.append([round(c, 1) for p in ring[:-1] for c in p])
    if not rings: continue
    lx, ly = to_px(pr["LABEL_X"], pr["LABEL_Y"])
    countries.append({"id": pr["ADM0_A3"], "name": pr["NAME"], "cont": pr["CONTINENT"], "label": [round(lx, 1), round(ly, 1)], "c7": pr["MAPCOLOR7"], "rings": rings})
countries.sort(key=lambda c: c["id"])
npts = sum(len(r) // 2 for c in countries for r in c["rings"])
with open(out, "w", encoding="utf-8", newline="\n") as o:
    o.write("// GENERATED from Natural Earth 1:110m Admin-0 Countries (public domain, naturalearthdata.com; source file\n")
    o.write("// Generations/assets/naturalearth/ne_110m_admin_0_countries.geojson) by the gen02 wall-map converter:\n")
    o.write(f"// Lambert azimuthal equal-area centred 15E 52N, {S} design px per km, map rect {W:.0f} x {H:.0f} px (y down),\n")
    o.write("// outer rings only, clipped 60 px outside the rect, Douglas-Peucker 0.45 px. Do not edit by hand.\n")
    o.write("export type MapCountry = { id: string; name: string; cont: string; label: [number, number]; c7: number; rings: number[][] };\n")
    o.write(f"export const EUROPE_W = {W:.0f}, EUROPE_H = {H:.0f};\n")
    o.write("/** project lon / lat (degrees) to map design px (same projection as the outlines) */\n")
    o.write("export function projectLonLat(lon: number, lat: number): [number, number] {\n")
    o.write("  const L0 = (15 * Math.PI) / 180, P0 = (52 * Math.PI) / 180, l = (lon * Math.PI) / 180, p = (lat * Math.PI) / 180;\n")
    o.write("  const k = Math.sqrt(2 / (1 + Math.sin(P0) * Math.sin(p) + Math.cos(P0) * Math.cos(p) * Math.cos(l - L0)));\n")
    o.write("  const x = k * Math.cos(p) * Math.sin(l - L0) * 6371, y = k * (Math.cos(P0) * Math.sin(p) - Math.sin(P0) * Math.cos(p) * Math.cos(l - L0)) * 6371;\n")
    o.write(f"  return [(x - ({X0})) * {S}, ({Y1} - y) * {S}];\n}}\n")
    o.write("export const EUROPE: MapCountry[] = [\n")
    for c in countries:
        o.write("  " + json.dumps(c, separators=(",", ":"), ensure_ascii=True) + ",\n")
    o.write("];\n")
print(len(countries), "countries", npts, "points", W, H)
