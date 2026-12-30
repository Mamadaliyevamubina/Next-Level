#!/usr/bin/env python3
"""Adds pictures of the original questions to the A Level Computer Science (9618) banks in data/.

  python3 tools/cs-figures.py <work folder> <folder with 9618_*_qp_*.pdf> [more folders]

The wording in these banks was shortened when they were made. This cuts every question, with the introduction of the
whole question (-stem-) and of the lettered part (-ctx-), out of the papers (Mac only: uses the Swift tools in
as-papers/). Questions whose paper is not in the folders keep their text only and are listed at the end.
"""
import collections, glob, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
WORK, FOLDERS = sys.argv[1], sys.argv[2:]
OUT = 'figures/alevel'; TOP, FOOT, LEFT, WIDTH = 56, 780, 42, 514
os.makedirs(WORK, exist_ok=True); os.makedirs(f'{ROOT}/public/{OUT}', exist_ok=True)

def tool(name):
    exe, src = f'{WORK}/{name}', f'{HERE}/as-papers/{name}.swift'
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src): subprocess.run(['xcrun', 'swiftc', '-O', src, '-o', exe], check=True)
    return exe
tool('pdflines'); tool('pdfcrop')
PDF = {}
for folder in FOLDERS:
    for f in glob.glob(f'{folder}/**/9618_*_qp_*.pdf', recursive=True): PDF.setdefault(os.path.basename(f)[:-4], f)

LABEL = [(r'^(\d{1,2})(?=\s|$|\()\s*(.*)', 60), (r'^\(([a-z])\)\s*(.*)', 90), (r'^\((i{1,3}|iv|v|vi{0,3}|ix|x)\)\s*(.*)', 118)]
NOTICE = re.compile(r'Permission to reproduce|To avoid the issue|reasonable effort|publisher will be pleased|unwittingly been included|Copyright Acknowledgements')
NOISE = re.compile(r'BLANK PAGE|UCLES|Turn over|DO NOT WRITE|Cambridge University Press|^\*|^\d{4}/\d\d/|^\d{1,2}$')
DOTS = re.compile(r'^[\s.…_\[\]\d]*$')

def read(name):
    out = f'{WORK}/{name}.json'
    if not os.path.exists(out): subprocess.run([tool('pdflines'), PDF[name], out, '0', '60'], check=True, stderr=subprocess.DEVNULL)
    return json.load(open(out))

def layout(name):
    """[(label, page, y)] in order, and the text lines [(page, y, bottom, text)] of the questions."""
    marks, text, q, let = [], [], 0, None
    for page, _, _, lines in read(name)[1:]:
        for t, x, y, w, h in sorted(lines, key=lambda l: (round(l[2] / 3), l[1])):
            t = t.strip()
            if NOTICE.search(t): marks.append(('end', page, y - 12)); return marks, text
            if not t or x < 40 or y < TOP - 4 or y > FOOT or h > 60 or (NOISE.search(t) and not (x < 60 and t == str(q + 1))): continue
            y0 = y
            m = re.match(LABEL[0][0], t)
            if m and x < 60 and int(m[1]) == q + 1: q += 1; let = None; marks.append((str(q), page, y0)); t = m[2]; x = 72
            m = re.match(LABEL[1][0], t)
            if m and x < 90 and q and m[1] == (chr(ord(let) + 1) if let else 'a'): let = m[1]; marks.append((f'{q}({let})', page, y0)); t = m[2]; x = 95
            m = re.match(LABEL[2][0], t)
            if m and x < 118 and let: marks.append((f'{q}({let})({m[1]})', page, y0)); t = m[2]
            if t: text.append((page, y, y + h, t))
    return marks, text

def spans(marks, text, start, stop):
    """The pieces of page between two places, without the empty answer lines at the end."""
    inside = [l for l in text if (l[0], l[1] + 1) >= start and (stop is None or (l[0], l[1] + 1) < stop)]
    while inside and DOTS.match(inside[-1][3]) and '.' in inside[-1][3]: cut = inside.pop()
    if not any(re.search(r'\w', l[3]) for l in inside): return []
    dotted = [l for l in text if DOTS.match(l[3]) and '.' in l[3]]
    result = []
    for page in range(start[0], inside[-1][0] + 1):
        y0 = start[1] - 5 if page == start[0] else TOP
        y1 = stop[1] - 3 if stop and page == stop[0] else FOOT
        if page == inside[-1][0]:
            after = [l[1] for l in dotted if l[0] == page and l[1] > inside[-1][1] + 1 and (stop is None or (page, l[1]) < stop)]
            if after: y1 = min(y1, after[0] - 1)
        if y1 - y0 > 9 and any(l[0] == page for l in inside): result.append((page, y0, y1))
    return result

def cut_paper(name, items):
    marks, text = layout(name); where = {}
    for m in marks: where.setdefault(m[0], m)
    jobs, done, missing = [], {}, []
    def figs(label, stop_at_child, tag):
        key = (label, stop_at_child)
        if key not in done:
            i = marks.index(where[label]); nxt = next((m for m in marks[i + 1:] if stop_at_child or not m[0].startswith(label + '(')), None)
            done[key] = []
            for page, y0, y1 in spans(marks, text, (where[label][1], where[label][2]), nxt and (nxt[1], nxt[2])):
                f = f"{OUT}/{name[5:8]}-{name[-2:]}-{re.sub('[()]', '', label)}{tag}-{len(done[key])}.jpg"
                jobs.append([page, LEFT, round(y0, 1), WIDTH, round(y1 - y0, 1), f'{ROOT}/public/{f}', True]); done[key].append(f)
        return done[key]
    for q in items:
        label = q['q'].replace(' ', '')
        if label not in where: missing.append(q['id']); continue
        parts = re.findall(r'^\d+|\([a-z]+\)', label); f = []
        same = lambda a, b: where[a][1:] == where[b][1:]
        if len(parts) > 1 and not same(parts[0], ''.join(parts[:2])): f += figs(parts[0], True, '-stem')
        if len(parts) > 2 and not same(''.join(parts[:2]), label): f += figs(''.join(parts[:2]), True, '-ctx')
        own = figs(label, False, '')
        if own: q['figures'] = f + own
        else: missing.append(q['id'])
    json.dump(jobs, open(f'{WORK}/{name}.jobs.json', 'w'))
    subprocess.run([tool('pdfcrop'), PDF[name], f'{WORK}/{name}.jobs.json'], check=True, stderr=subprocess.DEVNULL)
    for q in items:
        if q.get('figures'): q['figures'] = [f for f in q['figures'] if os.path.exists(f'{ROOT}/public/{f}')]
    return missing

if __name__ == '__main__':
    todo, banks = collections.defaultdict(list), []
    for path in sorted(glob.glob(f'{ROOT}/data/alevel-paper[0-9].json')):
        raw = open(path, encoding='utf-8').read(); bank = json.loads(raw)
        style = {'indent': 1} if raw.startswith('{\n') else {'separators': (',', ':')}; end = '\n' if raw.endswith('\n') else ''
        assert json.dumps(bank, ensure_ascii=False, **style) + end == raw, f'{path}: would be reformatted'
        banks.append((path, bank, style, end))
        for q in bank['items']: q.pop('figures', None); todo[f"9618_{q['session']}_qp_{q['variant']}"].append(q)
    absent = [n for n in todo if n not in PDF]
    with ThreadPoolExecutor(4) as ex: missing = [i for m in ex.map(lambda n: cut_paper(n, todo[n]), [n for n in todo if n in PDF]) for i in m]
    for path, bank, style, end in banks: open(path, 'w', encoding='utf-8').write(json.dumps(bank, ensure_ascii=False, **style) + end)
    have = sum(bool(q.get('figures')) for _, b, _, _ in banks for q in b['items'])
    print(f'{have} questions have their original picture. Not found in the paper: {missing or 0}. No PDF for: {absent or 0} ({sum(len(todo[n]) for n in absent)} questions)')
