#!/usr/bin/env python3
"""Turn the FatFonts glyphs (Nacenta, Hinrichs & Carpendale 2012; http://fatfonts.org/, CC BY-SA 3.0) into the polygon
tables that r/ggtopicemphasis draws geom_fatfont() from.

    python3 tools/fatfont_glyphs.py SVG_DIR ROTUNDA_FONT [--out r/ggtopicemphasis/inst/glyphs]

SVG_DIR holds the downloaded SVGs (cubica_1.svg ... miguta_9.svg, rotunda_1.svg ..., in any folders below it).
ROTUNDA_FONT is Rotunda.otf from fatfonts.org: Rotunda's SVGs are cropped to each digit, and the font gives each digit's
place in the cell. Gracilia is left out: in the downloaded SVGs its digits do not carry ink in proportion to their value.

For each typeface and digit the script writes the filled outlines in a unit cell (x and y from 0 to 1, y up) and the
centre of the slot where the next digit down is drawn, at a tenth of the area. It checks that the ink of each digit is
within 6% of d times the ink the digits share on average, and stops if one is not.
"""
import argparse, csv, glob, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import svgglyph  # noqa: E402

FAMS = {'cubica': 'Cubica', 'rotunda': 'Rotunda', 'miguta': 'Miguta'}
TOL = 0.0008  # simplification tolerance, as a share of the cell side


def rdp(pts, eps):
    if len(pts) < 4: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]; dx, dy = x2 - x1, y2 - y1; n = math.hypot(dx, dy) or 1e-12
    dmax, k = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / n
        if d > dmax: dmax, k = d, i
    if dmax <= eps: return [pts[0], pts[-1]]
    return rdp(pts[:k + 1], eps)[:-1] + rdp(pts[k:], eps)


def simplify_ring(r, eps):
    # split the ring at its farthest point so both halves are open lines
    far = max(range(len(r)), key=lambda i: (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2)
    a = rdp(r[:far + 1], eps); b = rdp(r[far:] + [r[0]], eps)
    out = a[:-1] + b[:-1]
    return out if len(out) >= 3 else r


def area(r): return svgglyph.signed_area(r)


def in_ring(p, r):
    x, y = p; c = False
    for i in range(len(r)):
        (x1, y1), (x2, y2) = r[i], r[(i + 1) % len(r)]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c


def ink_at(p, rings): return sum(in_ring(p, r) for r in rings) % 2 == 1


def slot_ink(rings, cx, cy, half):
    """Share of a grid of points in the child's square that land on ink."""
    pts = [(cx - half + 2 * half * i / 14, cy - half + 2 * half * j / 14) for i in range(15) for j in range(15)]
    return sum(ink_at(p, rings) for p in pts) / len(pts)


def rotunda_offsets(font):
    from fontTools.ttLib import TTFont
    from fontTools.pens.boundsPen import BoundsPen
    t = TTFont(font); gs = t.getGlyphSet(); cmap = t.getBestCmap(); off = {}
    for d in range(1, 10):
        bp = BoundsPen(gs); gs[cmap[ord(str(d))]].draw(bp); off[d] = bp.bounds[0] * 283.465 / 1000
    return off


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('svg_dir'); ap.add_argument('rotunda_font')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'r', 'ggtopicemphasis', 'inst', 'glyphs'))
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    roff = rotunda_offsets(a.rotunda_font); poly_rows, slot_rows, report = [], [], []
    for fam in FAMS:
        inks = {}
        for d in range(1, 10):
            f = [p for p in glob.glob(os.path.join(a.svg_dir, '**', f'{fam}_{d}.svg'), recursive=True)]
            if len(f) != 1: sys.exit(f'expected one {fam}_{d}.svg under {a.svg_dir}, found {len(f)}')
            g = svgglyph.read(f[0])
            if fam == 'cubica': x0, y0, side = 0.0, 0.0, 283.465
            elif fam == 'rotunda':
                xs = min(p[0] for r in g['rings'] for p in r); x0, y0, side = xs - roff[d], 0.0, 283.465
            else:  # miguta: the cell is the square round the large template circle
                big = [s for s in g['slots'] if s[0] == 'circle' and 'big' in s[-1]][0]; x0, y0, side = big[1] - big[3], big[2] - big[3], 2 * big[3]
            unit = lambda p: ((p[0] - x0) / side, 1 - (p[1] - y0) / side)
            rings = [simplify_ring([unit(p) for p in r], TOL) for r in g['rings']]
            rings = [r for r in rings if abs(area(r)) > 1e-7]
            cands = [s for s in g['slots'] if not (fam == 'miguta' and 'big' in s[-1])]
            cs = []
            for s in cands:
                c = ((s[1] + s[3] / 2, s[2] + s[4] / 2) if s[0] == 'rect' else (s[1], s[2])); cx, cy = unit(c)
                cs.append((slot_ink(rings, cx, cy, 0.5 / math.sqrt(10)), (cx - .5) ** 2 + (cy - .5) ** 2, cx, cy))
            if not cs: sys.exit(f'{fam}_{d}: no slot for the next digit')
            ink_share, _, cx, cy = min(cs)
            inks[d] = abs(sum(area(r) for r in rings))
            for k, r in enumerate(rings):
                for x, y in r: poly_rows.append((fam, d, k + 1, round(x, 5), round(y, 5)))
            slot_rows.append((fam, d, round(cx, 5), round(cy, 5)))
            report.append(f'{FAMS[fam]} {d}: {len(rings)} rings, {sum(len(r) for r in rings)} points, ink {inks[d]:.4f} of the cell, slot ({cx:.3f}, {cy:.3f}), child on ink {ink_share:.0%}')
        unit_ink = sum(inks.values()) / 45  # least squares through the origin: sum(d * ink) / sum(d^2) is close; the mean per unit is plainer
        unit_ink = sum(d * inks[d] for d in inks) / sum(d * d for d in inks)
        for d in inks:
            dev = inks[d] / (d * unit_ink) - 1; report.append(f'  {FAMS[fam]} {d}: {dev:+.1%} from d units')
            if abs(dev) > 0.06: sys.exit(f'{FAMS[fam]} {d} is {dev:+.1%} from d units of ink; the glyphs are not proportional')
        slot_rows.append((fam, 0, 0.5, 0.5))
    with open(os.path.join(a.out, 'fatfont_polygons.csv'), 'w', newline='') as fh:
        w = csv.writer(fh, lineterminator='\n'); w.writerow(['family', 'digit', 'ring', 'x', 'y']); w.writerows(poly_rows)
    with open(os.path.join(a.out, 'fatfont_slots.csv'), 'w', newline='') as fh:
        w = csv.writer(fh, lineterminator='\n'); w.writerow(['family', 'digit', 'x', 'y']); w.writerows(sorted(slot_rows))
    print('\n'.join(report)); print('wrote', len(poly_rows), 'points and', len(slot_rows), 'slots to', a.out)


if __name__ == '__main__':
    main()
