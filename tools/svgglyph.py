"""Read the filled outlines and the hidden sub-digit slot from a FatFonts SVG (Adobe Illustrator export).
Only what is drawn counts: elements with a fill, not hidden by display:none on themselves or an ancestor, and not opacity 0.
Paths are flattened to polygons; curves become short straight segments."""
import math, re
import xml.etree.ElementTree as ET

NS = '{http://www.w3.org/2000/svg}'
TOK = re.compile(r'[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')


def _cubic(p0, p1, p2, p3, n=16):
    return [((1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] + 3 * (1 - t) * t * t * p2[0] + t ** 3 * p3[0],
             (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] + 3 * (1 - t) * t * t * p2[1] + t ** 3 * p3[1]) for t in (i / n for i in range(1, n + 1))]


def _quad(p0, p1, p2, n=12):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(1, n + 1))]


def _arc(p0, rx, ry, phi, large, sweep, p1, n=24):
    if rx == 0 or ry == 0: return [p1]
    phi = math.radians(phi); c, s = math.cos(phi), math.sin(phi)
    dx, dy = (p0[0] - p1[0]) / 2, (p0[1] - p1[1]) / 2; x1, y1 = c * dx + s * dy, -s * dx + c * dy
    rx, ry = abs(rx), abs(ry); lam = x1 ** 2 / rx ** 2 + y1 ** 2 / ry ** 2
    if lam > 1: rx *= math.sqrt(lam); ry *= math.sqrt(lam)
    num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1; den = rx * rx * y1 * y1 + ry * ry * x1 * x1
    k = math.sqrt(max(0, num / den)) * (-1 if large == sweep else 1); cx1, cy1 = k * rx * y1 / ry, -k * ry * x1 / rx
    cx, cy = c * cx1 - s * cy1 + (p0[0] + p1[0]) / 2, s * cx1 + c * cy1 + (p0[1] + p1[1]) / 2
    ang = lambda ux, uy, vx, vy: math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    t1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry); dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
    if not sweep and dt > 0: dt -= 2 * math.pi
    if sweep and dt < 0: dt += 2 * math.pi
    return [(cx + rx * math.cos(t1 + dt * i / n) * c - ry * math.sin(t1 + dt * i / n) * s, cy + rx * math.cos(t1 + dt * i / n) * s + ry * math.sin(t1 + dt * i / n) * c) for i in range(1, n + 1)]


def path_polys(d):
    """The closed rings of an SVG path."""
    t = TOK.findall(d); i = 0; rings = []; cur = []; x = y = 0.0; sx = sy = 0.0; cmd = None; last_c = None; last_q = None
    num = lambda: float(t[i])
    while i < len(t):
        if re.match(r'[A-Za-z]', t[i]): cmd = t[i]; i += 1
        if cmd in 'Zz':
            if cur: rings.append(cur)
            cur = []; x, y = sx, sy; last_c = last_q = None; continue
        rel = cmd.islower(); C = cmd.upper(); ox, oy = (x, y) if rel else (0.0, 0.0)
        if C == 'M':
            if cur: rings.append(cur)
            x, y = ox + float(t[i]), oy + float(t[i + 1]); i += 2; sx, sy = x, y; cur = [(x, y)]; cmd = 'l' if rel else 'L'; last_c = last_q = None
        elif C == 'L': x, y = ox + float(t[i]), oy + float(t[i + 1]); i += 2; cur.append((x, y)); last_c = last_q = None
        elif C == 'H': x = ox + float(t[i]); i += 1; cur.append((x, y)); last_c = last_q = None
        elif C == 'V': y = oy + float(t[i]); i += 1; cur.append((x, y)); last_c = last_q = None
        elif C == 'C':
            p1 = (ox + float(t[i]), oy + float(t[i + 1])); p2 = (ox + float(t[i + 2]), oy + float(t[i + 3])); p3 = (ox + float(t[i + 4]), oy + float(t[i + 5])); i += 6
            cur += _cubic((x, y), p1, p2, p3); x, y = p3; last_c = p2; last_q = None
        elif C == 'S':
            p1 = (2 * x - last_c[0], 2 * y - last_c[1]) if last_c else (x, y); p2 = (ox + float(t[i]), oy + float(t[i + 1])); p3 = (ox + float(t[i + 2]), oy + float(t[i + 3])); i += 4
            cur += _cubic((x, y), p1, p2, p3); x, y = p3; last_c = p2; last_q = None
        elif C == 'Q':
            p1 = (ox + float(t[i]), oy + float(t[i + 1])); p2 = (ox + float(t[i + 2]), oy + float(t[i + 3])); i += 4
            cur += _quad((x, y), p1, p2); x, y = p2; last_q = p1; last_c = None
        elif C == 'T':
            p1 = (2 * x - last_q[0], 2 * y - last_q[1]) if last_q else (x, y); p2 = (ox + float(t[i]), oy + float(t[i + 1])); i += 2
            cur += _quad((x, y), p1, p2); x, y = p2; last_q = p1; last_c = None
        elif C == 'A':
            rx, ry, ph, la, sw = (float(v) for v in t[i:i + 5]); p1 = (ox + float(t[i + 5]), oy + float(t[i + 6])); i += 7
            cur += _arc((x, y), rx, ry, ph, int(la), int(sw), p1); x, y = p1; last_c = last_q = None
        else: raise ValueError('path command ' + cmd)
    if cur: rings.append(cur)
    return [r for r in rings if len(r) >= 3]


def _circle(cx, cy, r, n=96): return [(cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n)) for k in range(n)]


def read(path):
    """{'viewbox': (x, y, w, h), 'rings': [...], 'slot': ('rect', x, y, w, h) or ('circle', cx, cy, r) or None}.
    Rings come in drawing order; with the nonzero rule, holes run the other way round."""
    root = ET.parse(path).getroot(); vb = tuple(float(v) for v in root.get('viewBox').split()); rings = []; slots = []
    def walk(el, hidden):
        tag = el.tag.replace(NS, ''); hid = hidden or el.get('display') == 'none' or el.get('style', '').find('display:none') >= 0
        if tag in ('pattern', 'defs', 'clipPath', 'mask', 'symbol'): return
        invisible = el.get('opacity') == '0'
        if tag in ('rect', 'circle') and invisible and el.get('fill') == 'none':
            if tag == 'rect': slots.append(('rect', float(el.get('x', 0)), float(el.get('y', 0)), float(el.get('width')), float(el.get('height')), el.get('id') or ''))
            else: slots.append(('circle', float(el.get('cx')), float(el.get('cy')), float(el.get('r')), el.get('id') or ''))
        if not hid and not invisible and el.get('fill') != 'none':
            if tag == 'path': rings.extend(path_polys(el.get('d')))
            elif tag == 'polygon':
                v = [float(a) for a in re.findall(r'-?\d*\.?\d+(?:[eE][-+]?\d+)?', el.get('points'))]; rings.append(list(zip(v[0::2], v[1::2])))
            elif tag == 'rect': x, y, w, h = (float(el.get(k, 0)) for k in ('x', 'y', 'width', 'height')); rings.append([(x, y), (x + w, y), (x + w, y + h), (x, y + h)])
            elif tag == 'circle': rings.append(_circle(float(el.get('cx')), float(el.get('cy')), float(el.get('r'))))
        for ch in el: walk(ch, hid)
    walk(root, False)
    return {'viewbox': vb, 'rings': rings, 'slots': slots}


def signed_area(r): return sum(r[k][0] * r[(k + 1) % len(r)][1] - r[(k + 1) % len(r)][0] * r[k][1] for k in range(len(r))) / 2
