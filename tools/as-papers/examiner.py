"""Business and Economics examiner reports (combined PDFs) -> as-examiner-reports.json in the work folder.

    python3 examiner.py <folder with the PDFs> <work folder>

Splits each combined PDF into one report per exam session, then uses tools/examiner/build-examiner.mjs, like the
other subjects. Check the result and copy it to next-level-backend/seed/. Exam papers and question labels that are
not in data/ are left out.
"""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); DATA = f'{HERE}/../../data'
SRC, WORK = sys.argv[1], sys.argv[2]
FILES = {'9708': 'Combined Examiner report.pdf', '9609': 'Examiner Report Business AS.pdf'}
BANKS = {'9708': ('ec-', ['economics-paper1', 'economics-paper2']), '9609': ('bu-', ['business-paper1', 'business-paper2'])}
MONTH = {'March': 'm', 'June': 's', 'November': 'w'}
TMP = f'{WORK}/examiner'; os.makedirs(TMP, exist_ok=True)
TOOL = f'{WORK}/pdflines'
if not os.path.exists(TOOL): subprocess.run(['xcrun', 'swiftc', '-O', f'{HERE}/pdflines.swift', '-o', TOOL], check=True)

def read(syllabus):
    jobs = []
    for k in range(12):
        part = f'{TMP}/{syllabus}.{k}.part'
        jobs.append((part, subprocess.Popen([TOOL, f'{SRC}/{FILES[syllabus]}', part, str(k * 50), str((k + 1) * 50)], stderr=subprocess.DEVNULL)))
    pages = []
    for part, job in jobs:
        job.wait()
        if os.path.exists(part): pages += json.load(open(part))
    return sorted(pages, key=lambda p: p[0])

def lines(page):
    """The page's text line by line: pieces on the same height belong together."""
    out = []
    for text, x, y, w, h in sorted((l for l in page[3] if l[0].strip()), key=lambda l: (round(l[2] + l[4]), l[1])):
        base = y + h
        if out and abs(out[-1]['base'] - base) < 3: out[-1]['parts'].append((x, text))
        else: out.append({'base': base, 'y': y, 'parts': [(x, text)]})
    rows = []
    for l in out:
        parts = sorted(l['parts'])
        rows.append({'y': l['y'], 'x': parts[0][0], 'text': re.sub(r'\s+', ' ', ' '.join(t for _, t in parts)).strip()})
    return rows

def session_of(rows, syllabus):
    head = ' '.join(r['text'] for r in rows[:4])
    m = re.search(syllabus + r' (?:Economics|Business) (March|June|November) 20(\d\d)', head)
    return MONTH[m[1]] + m[2] if m else None

for syllabus in FILES:
    sessions, now = {}, None
    for page in read(syllabus):
        rows = lines(page); now = session_of(rows, syllabus) or now
        if now: sessions.setdefault(now, []).append({'lines': [r for r in rows if not re.fullmatch(r'ECONOMICS|BUSINESS', r['text'])]})
    for s, pages in sessions.items(): json.dump({'pages': pages}, open(f'{TMP}/{syllabus}_{s}_er.json', 'w'))
    print(syllabus, {s: len(p) for s, p in sessions.items()})

subprocess.run(['node', f'{HERE}/../examiner/build-examiner.mjs', TMP, f'{TMP}/all.json'], check=True)
reports, out = json.load(open(f'{TMP}/all.json')), {}
for syllabus, (prefix, banks) in BANKS.items():
    labels = {}
    for b in banks:
        for q in json.load(open(f'{DATA}/{b}.json'))['items']: labels.setdefault(f"{prefix}{q['session']}-{q['variant']}", set()).add(q['q'])
    hit = total = 0
    for code, have in sorted(labels.items()):
        r = reports.get(code)
        if not r: print('no report:', code); continue
        # A comment on a whole question also belongs to its parts.
        r['questions'] = {l: t for l, t in r['questions'].items() if any(q == l or q.startswith(l + '(') for q in have)}
        r['url'] = ''
        out[code] = r; total += len(have); hit += sum(any(q == l or q.startswith(l + '(') for l in r['questions']) for q in have)
    print(syllabus, len(labels), 'papers,', hit, 'of', total, 'question parts have a comment')
json.dump(out, open(f'{WORK}/as-examiner-reports.json', 'w'), ensure_ascii=False)
