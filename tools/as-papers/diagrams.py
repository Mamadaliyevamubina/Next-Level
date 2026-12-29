#!/usr/bin/env python3
"""Draws the diagrams of the Business and Economics notes as SVG files in public/figures/notes/.
Run: python3 tools/as-papers/diagrams.py"""
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/figures/notes')
INK, SOFT, BLUE, RED, GREEN, AMBER = '#1e293b', '#64748b', '#1d4ed8', '#be123c', '#15803d', '#b45309'

class D:
    """A diagram in units of 0–10 across and up, like graph paper."""
    def __init__(s, x='Quantity', y='Price', w=440, h=330, axes=True, left=62):
        s.w, s.h, s.L, s.R, s.T, s.B = w, h, left, 24, 24, 46
        s.o = []
        if axes:
            s.path([(0, 10.3), (0, 0), (10.3, 0)], INK, 1.8)
            s.raw(f'<text x="{s.px(0)-10}" y="{s.py(0)+16}">0</text>')
            s.raw(f'<text x="{s.px(10.2)}" y="{s.h-10}" text-anchor="end" fill="{SOFT}">{x}</text>')
            for i, t in enumerate(y.split('|')): s.raw(f'<text x="8" y="{16+i*15}" fill="{SOFT}">{t}</text>')
    def px(s, v): return round(s.L + v / 10.4 * (s.w - s.L - s.R), 1)
    def py(s, v): return round(s.h - s.B - v / 10.4 * (s.h - s.T - s.B), 1)
    def raw(s, t): s.o.append(t); return s
    def path(s, pts, col=INK, sw=2.4, dash='', arrow=False, fill='none', smooth=False):
        P = [(s.px(a), s.py(b)) for a, b in pts]
        if smooth and len(P) > 2:
            d = f'M{P[0][0]} {P[0][1]}'
            for i in range(len(P) - 1):
                p0, p1, p2, p3 = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, len(P)-1)]
                d += f' C{p1[0]+(p2[0]-p0[0])/6:.1f} {p1[1]+(p2[1]-p0[1])/6:.1f} {p2[0]-(p3[0]-p1[0])/6:.1f} {p2[1]-(p3[1]-p1[1])/6:.1f} {p2[0]} {p2[1]}'
        else: d = 'M' + ' L'.join(f'{a} {b}' for a, b in P)
        return s.raw(f'<path d="{d}" fill="{fill}" stroke="{col}" stroke-width="{sw}"' + (f' stroke-dasharray="{dash}"' if dash else '') + (f' marker-end="url(#a{col[1:]})"' if arrow else '') + '/>')
    def area(s, pts, col, op=.18): return s.raw('<polygon points="' + ' '.join(f'{s.px(a)},{s.py(b)}' for a, b in pts) + f'" fill="{col}" fill-opacity="{op}"/>')
    def text(s, x, y, t, col=INK, anchor='start', bold=False, size=13): return s.raw(f'<text x="{s.px(x)}" y="{s.py(y)+4}" fill="{col}" text-anchor="{anchor}" font-size="{size}"' + (' font-weight="700"' if bold else '') + f'>{t}</text>')
    def dot(s, x, y, t='', dx=.25, dy=.45): s.raw(f'<circle cx="{s.px(x)}" cy="{s.py(y)}" r="4" fill="{INK}"/>'); return s.text(x + dx, y + dy, t, bold=True) if t else s
    def guide(s, x, y, xl='', yl=''):
        s.path([(0, y), (x, y), (x, 0)], SOFT, 1.2, '4 4')
        if yl: s.raw(f'<text x="{s.L-7}" y="{s.py(y)+4}" text-anchor="end">{yl}</text>')
        if xl: s.raw(f'<text x="{s.px(x)}" y="{s.py(0)+16}" text-anchor="middle">{xl}</text>')
        return s
    def line(s, a, b, name='', col=INK, dash='', dx=.15, dy=0): s.path([a, b], col, 2.4, dash); return s.text(b[0] + dx, b[1] + dy, name, col, bold=True) if name else s
    def arrow(s, a, b, col=SOFT): return s.path([a, b], col, 1.8, arrow=True)
    def box(s, x, y, w, h, lines, col=BLUE, fill=.08):
        s.raw(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{col}" fill-opacity="{fill}" stroke="{col}" stroke-width="1.5"/>')
        n = len(lines)
        for i, t in enumerate(lines): s.raw(f'<text x="{x+w/2}" y="{y+h/2+5+(i-(n-1)/2)*17}" text-anchor="middle"' + (' font-weight="700"' if i == 0 else f' font-size="12" fill="{SOFT}"') + f'>{t}</text>')
        return s
    def link(s, x1, y1, x2, y2, t='', col=SOFT, tx=0, ty=-6, anchor='middle'):
        s.raw(f'<path d="M{x1} {y1} L{x2} {y2}" fill="none" stroke="{col}" stroke-width="1.8" marker-end="url(#a{col[1:]})"/>')
        return s.raw(f'<text x="{(x1+x2)/2+tx}" y="{(y1+y2)/2+ty}" text-anchor="{anchor}" font-size="12" fill="{col}">{t}</text>') if t else s
    def save(s, name):
        used = [c for c in (INK, SOFT, BLUE, RED, GREEN, AMBER) if f'#a{c[1:]}' in ''.join(s.o)]
        defs = ''.join(f'<marker id="a{c[1:]}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{c}"/></marker>' for c in used)
        open(f'{OUT}/{name}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}" font-family="Inter,system-ui,Segoe UI,Helvetica,Arial,sans-serif" font-size="13" fill="{INK}"><defs>{defs}</defs><rect width="{s.w}" height="{s.h}" fill="#fff"/>' + ''.join(s.o) + '</svg>\n')

sub = lambda a, b: f'{a}<tspan font-size="9" dy="4">{b}</tspan>'
dem = lambda d, k=0, n='D', col=BLUE, dash='': d.line((1 + k, 9), (8.6 + k, 1.4), n, col, dash)
sup = lambda d, k=0, n='S', col=RED, dash='': d.line((1 + k, 1), (8.6 + k, 8.6), n, col, dash)

def draw():
    os.makedirs(OUT, exist_ok=True)
    curve = lambda a, b: [(0, b), (a*.35, b*.95), (a*.65, b*.79), (a*.87, b*.5), (a, 0)]
    d = D('Consumer goods', 'Capital goods'); d.path(curve(8, 8), BLUE, smooth=True).dot(2.8, 7.6, 'A').dot(6.96, 4, 'B').dot(3.4, 3.6, 'U').dot(8.6, 7.6, 'X').text(8.1, .5, 'PPC', BLUE, bold=True); d.save('ppc')
    d = D('Consumer goods', 'Capital goods'); d.path(curve(6.4, 6.4), BLUE, smooth=True).path(curve(8.8, 8.8), GREEN, smooth=True).text(4.6, .5, sub('PPC', 1), BLUE, bold=True).text(8.9, .5, sub('PPC', 2), GREEN, bold=True).arrow((4.6, 5.3), (6, 6.7)); d.save('ppc-growth')
    d = D(); dem(d, -.6, sub('D', 1)); dem(d, 1.2, sub('D', 2), GREEN); d.arrow((4.6, 4.9), (6, 4.9)).dot(2.2, 7.2, 'A').dot(5, 4.4, 'B', -.55, -.55); d.save('demand-shift')
    d = D(); sup(d, -.6, sub('S', 1)); sup(d, 1.2, sub('S', 2), GREEN); d.arrow((4.6, 5), (5.9, 5)).dot(2.2, 2.8, 'A', -.6).dot(5.6, 6.2, 'B', -.6); d.save('supply-shift')
    d = D(); d.area([(3, 7), (7, 7), (5, 5)], RED).area([(3, 3), (7, 3), (5, 5)], BLUE); dem(d); sup(d); d.guide(5, 5, 'Q', 'P').guide(7, 7, '', sub('P', 1)).guide(7, 3, '', sub('P', 2)).dot(5, 5, 'E', .3, 0).text(5, 7.6, 'excess supply', RED, 'middle', size=12).text(5, 2.3, 'excess demand', BLUE, 'middle', size=12); d.save('equilibrium')
    d = D(); dem(d, -1, sub('D', 1)); dem(d, 1, sub('D', 2), GREEN); sup(d); d.guide(4.5, 4.5, sub('Q', 1), sub('P', 1)).guide(5.5, 5.5, sub('Q', 2), sub('P', 2)).arrow((2.9, 6.4), (4.2, 6.4)); d.save('demand-rise')
    d = D(); d.line((0, 9), (9, 0), 'D', BLUE, dx=-.1, dy=.6).dot(4.5, 4.5, 'PED = −1').text(1.9, 8.1, 'price elastic (PED beyond −1)', SOFT, size=12).text(6.1, 3.9, 'price inelastic', SOFT, size=12).text(6.1, 3.3, '(between 0 and −1)', SOFT, size=12); d.save('ped-line')
    d = D(); d.line((1, 5.9), (9.2, 4.4), 'elastic', BLUE, dx=-1.6, dy=.65).line((4.1, 9), (5.7, 1), 'inelastic', RED, dx=.15).dot(4.85, 5.2); d.save('ped-compare')
    d = D(); d.line((0, 3.6), (8.6, 6.4), 'PES &gt; 1', GREEN, dx=.1, dy=-.1).line((4, 1), (5.4, 9.2), 'PES &lt; 1', RED, dx=.15).line((0, 0), (8.4, 8.4), 'PES = 1', AMBER, dx=.1); d.save('pes')
    d = D(); d.area([(0, 10), (0, 5), (5, 5)], BLUE).area([(0, 0), (0, 5), (5, 5)], RED).line((0, 10), (9, 1), 'D', BLUE).line((0, 0), (9, 9), 'S', RED).guide(5, 5, 'Q', 'P').text(1.4, 6.5, 'consumer', BLUE, 'middle', True, 12).text(1.4, 5.9, 'surplus', BLUE, 'middle', True, 12).text(1.4, 4.1, 'producer', RED, 'middle', True, 12).text(1.4, 3.5, 'surplus', RED, 'middle', True, 12); d.save('surplus')
    # tax of 2: S from y=x to y=x+2; D y=10-x → Q 5→4, P 5→6
    d = D(); d.area([(0, 6), (4, 6), (4, 5), (0, 5)], BLUE, .22).area([(0, 5), (4, 5), (4, 4), (0, 4)], RED, .22).line((1, 9), (8.6, 1.4), 'D', BLUE).line((1, 1), (8.4, 8.4), 'S', RED).line((.6, 2.6), (7, 9), 'S + tax', GREEN).guide(5, 5, sub('Q', 1), sub('P', 1)).guide(4, 6, sub('Q', 2), sub('P', 2)).path([(0, 4), (4, 4)], SOFT, 1.2, '4 4').text(1.6, 5.5, 'paid by consumers', BLUE, 'middle', size=11).text(1.6, 4.5, 'paid by producers', RED, 'middle', size=11); d.save('indirect-tax')
    d = D(); d.line((1, 9), (8.6, 1.4), 'D', BLUE).line((1, 1), (8.4, 8.4), sub('S', 1), RED).line((2.6, .6), (9, 7), '', GREEN).text(10, 4.6, 'S + subsidy', GREEN, 'end', True, 12).guide(5, 5, sub('Q', 1), sub('P', 1)).guide(6, 4, sub('Q', 2), sub('P', 2)).path([(6, 4), (6, 6), (0, 6)], SOFT, 1.2, '4 4').raw(f'<text x="{d.L-7}" y="{d.py(6)+4}" text-anchor="end">{sub("P",3)}</text>'); d.save('subsidy')
    d = D(); dem(d); sup(d); d.path([(0, 3), (9.4, 3)], AMBER, 2.4).text(6.9, 3.4, 'maximum price', AMBER, 'start', bold=True, size=12).guide(5, 5, '', 'P').guide(3, 3, sub('Q', 'S')).guide(7, 3, sub('Q', 'D'), 'Max').text(5, 3.5, 'shortage', RED, 'middle', size=12); d.save('maximum-price')
    d = D(); dem(d); sup(d); d.path([(0, 7), (9.4, 7)], AMBER, 2.4).text(7.25, 6.3, 'minimum price', AMBER, 'start', True, 12).guide(5, 5, '', 'P').guide(3, 7, sub('Q', 'D')).guide(7, 7, sub('Q', 'S'), 'Min').text(5, 7.6, 'surplus', RED, 'middle', size=12); d.save('minimum-price')
    d = D('Quantity', 'Price'); d.area([(0, 6.4), (10, 6.4), (10, 3.8), (0, 3.8)], AMBER, .12); d.line((1, 8.6), (8.6, 1.6), 'D', BLUE); 
    for x, n in ((2.4, 1), (5, 2), (7, 3)): d.line((x, .4), (x, 9.2), '', RED).text(x, 9.7, sub('S', n), RED, 'middle', True)
    d.path([(0, 6.4), (10, 6.4)], AMBER, 1.6, '5 4').path([(0, 3.8), (10, 3.8)], AMBER, 1.6, '5 4').text(10, 6.8, 'ceiling: sell', AMBER, 'end', size=11).text(10, 3.4, 'floor: buy', AMBER, 'end', size=11); d.save('buffer-stock')
    d = D(axes=False, w=520, h=330, left=0)
    d.box(30, 135, 120, 60, ['Households'], BLUE).box(370, 135, 120, 60, ['Firms'], RED)
    d.link(150, 150, 370, 150, 'consumer spending (C)', INK).link(370, 180, 150, 180, 'incomes: wages, rent, interest, profit', INK, 0, 18)
    d.box(170, 15, 180, 50, ['Leakages', 'saving + taxes + imports'], AMBER).box(170, 265, 180, 50, ['Injections', 'investment + G + exports'], GREEN)
    d.link(90, 135, 168, 45, '', AMBER).link(352, 290, 430, 197, '', GREEN); d.save('circular-flow')
    macro = lambda: D('Real output (real GDP)', 'Price level', left=58)
    sras = [(1, 1.6), (4, 2.7), (6.4, 4.8), (7.8, 8.8)]
    d = macro(); d.line((1.2, 8.8), (8.8, 1.4), 'AD', BLUE).line((1.2, 1.4), (8.4, 8.6), 'SRAS', RED, dx=-.4, dy=.5).guide(4.97, 5.1, 'Y', 'P').dot(4.97, 5.1, 'E', .3, 0); d.save('ad-as')
    d = macro(); d.line((.8, 7.6), (6.6, 1.4), sub('AD', 1), BLUE).line((3, 8.8), (9, 2.4), sub('AD', 2), GREEN).line((1.2, 1.4), (8.4, 8.6), 'SRAS', RED, dx=-.4, dy=.5).guide(4.13, 4.3, sub('Y', 1), sub('P', 1)).guide(5.8, 6, sub('Y', 2), sub('P', 2)).arrow((5.2, 3.4), (7.4, 3.8)); d.save('demand-pull')
    d = macro(); d.line((1.2, 8.8), (8.8, 1.4), 'AD', BLUE).line((2.4, 1.2), (9, 7.8), sub('SRAS', 1), RED, dx=-.7, dy=.55).line((.6, 2.8), (6.6, 8.8), sub('SRAS', 2), GREEN, dx=-.2, dy=.55).guide(5.65, 4.45, sub('Y', 1), sub('P', 1)).guide(3.95, 6.15, sub('Y', 2), sub('P', 2)).arrow((7, 5.6), (5.4, 7.2)); d.save('cost-push')
    d = macro(); d.line((4.4, 0), (4.4, 9.2), '', RED).text(4.4, 9.7, sub('LRAS', 1), RED, 'middle', True).line((6.8, 0), (6.8, 9.2), '', GREEN).text(6.8, 9.7, sub('LRAS', 2), GREEN, 'middle', True).line((1, 8.4), (9, 1.6), 'AD', BLUE).guide(4.4, 5.5, sub('Y', 1), sub('P', 1)).guide(6.8, 3.47, sub('Y', 2), sub('P', 2)).arrow((4.8, 8), (6.4, 8)); d.save('lras-growth')
    # tariff: world 3, world+tariff 4.5
    d = D(); d.area([(4.5, 3), (4.5, 4.5), (5.5, 4.5), (5.5, 3)], AMBER, .3).line((.6, 9.4), (8.8, 1.2), sub('D', 'dom'), BLUE, dx=-.1, dy=-.55).line((.6, .6), (8.6, 8.6), sub('S', 'dom'), RED).path([(0, 3), (9.6, 3)], SOFT, 2.2).path([(0, 4.5), (9.6, 4.5)], GREEN, 2.2).text(9.7, 3.35, 'world supply', SOFT, 'end', size=11).text(9.7, 4.9, 'world supply + tariff', GREEN, 'end', size=11)
    d.guide(3, 3, sub('Q', 1), sub('P', 'W')).guide(4.5, 4.5, sub('Q', 2), sub('P', 'T')).guide(5.5, 4.5, sub('Q', 3)).guide(7, 3, sub('Q', 4)); d.save('tariff')
    d = D('Rice (tonnes)', 'Cloth (units)'); d.line((0, 5), (8, 0), '', BLUE).line((0, 4), (3.2, 0), '', RED).path([(0, 7.2), (8, 0)], GREEN, 2, '6 4').text(2.8, 1.2, 'PPC of A', BLUE, 'start', True, 12).text(.25, 1.0, 'PPC of B', RED, 'start', True, 12).text(4.2, 4.1, 'trading possibility curve of A', GREEN, bold=True, size=12); d.save('trade-gains')
    d = D('Quantity of the currency', 'Exchange rate', left=58); dem(d, 0, 'D'); sup(d, 0, sub('S', 1)); sup(d, 1.6, sub('S', 2), GREEN); d.guide(5, 5, sub('Q', 1), sub('E', 1)).guide(5.8, 4.2, sub('Q', 2), sub('E', 2)).arrow((6.6, 6.4), (7.9, 6.4)); d.save('exchange-rate')
    # Business
    d = D('Time', 'Sales'); d.path([(0, 0), (1.4, .5), (2.6, 1.6), (4, 5), (5.4, 7.6), (7, 8), (8.2, 7), (9.8, 3.6)], BLUE, smooth=True).path([(6.9, 8), (8.4, 8.5), (10, 8.8)], GREEN, 2.2, '6 4', smooth=True).text(9.9, 9.5, 'extension strategy', GREEN, 'end', size=12)
    for x in (2, 4.8, 7.6): d.path([(x, 0), (x, 9.2)], SOFT, 1, '3 4')
    for x, t in ((1, 'Introduction'), (3.4, 'Growth'), (6.2, 'Maturity'), (8.9, 'Decline')): d.text(x, .5, t, SOFT, 'middle', size=11)
    d.save('product-life-cycle')
    d = D(axes=False, w=460, h=330, left=0)
    for x, y, t, c in ((90, 40, ['Star', 'high share, fast growth', 'invest to keep it'], AMBER), (270, 40, ['Question mark', 'low share, fast growth', 'invest or drop'], BLUE), (90, 170, ['Cash cow', 'high share, slow growth', 'use the cash'], GREEN), (270, 170, ['Dog', 'low share, slow growth', 'divest'], RED)): d.box(x, y, 170, 120, t, c)
    d.raw(f'<text x="265" y="22" text-anchor="middle" fill="{SOFT}">Market share: high → low</text><text transform="translate(66 165) rotate(-90)" text-anchor="middle" fill="{SOFT}">Market growth: low → high</text>'); d.save('boston-matrix')
    d = D('Output (units)', 'Costs and|revenue ($)', left=70); d.area([(0, 0), (0, 3), (5, 5)], RED, .12).area([(5, 5), (9, 9), (9, 6.6)], GREEN, .15).line((0, 3), (9, 3), 'FC', SOFT, dx=.1).line((0, 3), (9, 6.6), 'TC', RED).line((0, 0), (9, 9), 'TR', BLUE).guide(5, 5, 'break-even').guide(8, 8, 'actual').dot(5, 5).text(1.6, 2.3, 'loss', RED, 'middle', True, 12).text(8.1, 7, 'profit', GREEN, 'middle', True, 12).path([(5.1, .45), (7.9, .45)], AMBER, 2, arrow=True).text(6.5, .95, 'margin of safety', AMBER, 'middle', size=11); d.save('break-even')
    d = D('Time', 'Inventory|(units)', left=74); pts = [(0, 9), (3.4, 2), (3.4, 9), (6.8, 2), (6.8, 9), (9.6, 3.2)]
    d.path(pts, BLUE).path([(0, 9), (10, 9)], SOFT, 1.2, '4 4').path([(0, 5), (10, 5)], AMBER, 1.6, '5 4').path([(0, 2), (10, 2)], RED, 1.6, '5 4')
    for y, t in ((9, 'maximum'), (5, 'reorder'), (2, 'buffer')): d.raw(f'<text x="{d.L-6}" y="{d.py(y)+4}" text-anchor="end" font-size="12">{t}</text>')
    d.path([(1.94, 0), (1.94, 5)], SOFT, 1, '3 4').path([(3.4, 0), (3.4, 2)], SOFT, 1, '3 4').path([(1.95, .6), (3.35, .6)], INK, 1.8, arrow=True).text(3.6, .6, 'lead time', size=12); d.save('inventory-chart')
    d = D(axes=False, w=460, h=320, left=0); lv = [('Self-actualisation', 'challenge, promotion', AMBER), ('Esteem', 'praise, status, job title', RED), ('Social', 'teamwork, friendly culture', GREEN), ('Safety', 'job security, contract', BLUE), ('Physiological', 'enough pay, breaks', SOFT)]
    for i, (a, b, c) in enumerate(lv):
        y, half, half2 = 12 + i * 60, 44 + i * 36, 44 + i * 36 + 32
        d.raw(f'<polygon points="{230-half},{y} {230+half},{y} {230+half2},{y+54} {230-half2},{y+54}" fill="{c}" fill-opacity=".12" stroke="{c}" stroke-width="1.5"/><text x="230" y="{y+24}" text-anchor="middle" font-weight="700" font-size="{12 if i == 0 else 13}">{a}</text><text x="230" y="{y+41}" text-anchor="middle" font-size="11" fill="{SOFT}">{b}</text>')
    d.save('maslow')
    d = D(axes=False, w=520, h=190, left=0); d.box(10, 45, 140, 100, ['Inputs', 'land, labour,', 'capital, enterprise'], BLUE).box(190, 45, 140, 100, ['Transformation', 'production', 'adds value'], AMBER).box(370, 45, 140, 100, ['Outputs', 'finished goods', 'and services'], GREEN).link(150, 95, 188, 95).link(330, 95, 368, 95); d.save('transformation')
    d = D(axes=False, w=520, h=230, left=0)
    for y, mid in ((20, []), (90, ['Retailer']), (160, ['Wholesaler', 'Retailer'])):
        xs = [10] + ([210] if len(mid) == 1 else [140, 275] if mid else []) + [410]; names = ['Producer'] + mid + ['Consumer']
        for k, (x, n) in enumerate(zip(xs, names)):
            d.box(x, y, 100, 46, [n], BLUE if k in (0, len(xs)-1) else AMBER)
            if k: d.link(xs[k-1] + 100, y + 23, x - 2, y + 23)
    d.save('distribution-channels')
    d = D(axes=False, w=520, h=290, left=0); d.box(200, 15, 120, 50, ['Wheat farm', 'supplier'], AMBER).box(200, 120, 120, 50, ['Bakery A', 'our business'], BLUE, .16).box(200, 225, 120, 50, ['Cake shop', 'customer'], GREEN).box(10, 120, 120, 50, ['Bakery B', 'same stage'], BLUE).box(390, 120, 120, 50, ['Taxi company', 'unrelated'], RED)
    d.link(260, 120, 260, 67, 'backward vertical', INK, 8, 4, 'start').link(260, 170, 260, 223, 'forward vertical', INK, 8, 4, 'start').link(200, 145, 132, 145, 'horizontal', INK, 0, -32).link(320, 145, 388, 145, 'conglomerate', INK, 0, -32); d.save('integration')
if __name__ == '__main__': draw(); print(len(os.listdir(OUT)), 'diagrams')
