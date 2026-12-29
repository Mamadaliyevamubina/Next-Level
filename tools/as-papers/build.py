#!/usr/bin/env python3
"""Builds the AS Economics (9708) and AS Business (9609) question banks from the school's combined Cambridge PDFs.

  python3 tools/as-papers/build.py <folder with the PDFs> <work folder>

Mac only: pdflines.swift finds every line and its place on the page, pdfcrop.swift cuts out charts, tables and case
studies. Writes (in the work folder; copy them to data/ after checking) economics-paper1.json, economics-paper2.json, business-paper1.json, business-paper2.json and
public/figures/{economics,business}/. Copy the JSON files to the server's seed/ folder afterwards.
"""
import collections, json, math, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from topics import BIZ, ECON, best, in_order, scores

SRC, WORK = sys.argv[1], sys.argv[2]
FILES = {'eq': 'Combined questions Eco AS.pdf', 'em': 'Combined Mark Scheme Eco AS.pdf',
         'bq': 'As only Combined Business s questions.pdf', 'bm': 'AS only Mark scheme combined Business s.pdf'}
SERIES = {'February/March': ('m', 'Feb/March'), 'May/June': ('s', 'May/June'), 'October/November': ('w', 'Oct/Nov')}
LETTER = {'M/J': 's', 'F/M': 'm', 'O/N': 'w'}
NAME = {v[0]: v[1] for v in SERIES.values()}
os.makedirs(WORK, exist_ok=True)

# ---------- reading the PDFs ----------
def tool(name):
    exe = f'{WORK}/{name}'
    if not os.path.exists(exe): subprocess.run(['xcrun', 'swiftc', '-O', f'{HERE}/{name}.swift', '-o', exe], check=True)
    return exe
tool('pdflines'); tool('pdfcrop')
SYMBOL = {0xb4: '×', 0xb8: '÷', 0xae: '→', 0xa3: '≤', 0xb3: '≥', 0xad: '↑', 0xaf: '↓', 0x2d: '−', 0x3d: '=', 0x2b: '+', 0x44: 'Δ', 0xb1: '±', 0xb0: '°', 0xfc: '✓', 0xfb: '✗', 0x28: '(', 0x29: ')', 0x25: '%', 0x2f: '/'}
plain_text = lambda t: re.sub('[\ue000-\uf8ff]', lambda m: m[0] if m[0] in '\uf0b7\uf0a7' else SYMBOL.get(ord(m[0]) & 0xff, ''), t)
def lines(key):
    out = f'{WORK}/{key}.json'
    if not os.path.exists(out):
        step = 250
        def part(k):
            subprocess.run([tool('pdflines'), f'{SRC}/{FILES[key]}', f'{WORK}/{key}.{k}.part', str(k*step), str((k+1)*step)] + (['left'] if key == 'em' else []), check=True, stderr=subprocess.DEVNULL)
            return json.load(open(f'{WORK}/{key}.{k}.part'))
        with ThreadPoolExecutor(4) as ex: pages = [p for r in ex.map(part, range(10)) for p in r]
        json.dump(pages, open(out, 'w'))
    pages = json.load(open(out))
    for p in pages:
        for l in p[3]: l[0] = plain_text(l[0])
    return pages

WORDS = {}
def learn(pages):
    for p in pages:
        for l in p[3]:
            for w in re.findall(r"[a-z']+", l[0].lower()):
                if len(w) < 15 and (len(w) > 1 or w == 'a'): WORDS[w] = WORDS.get(w, 0) + 1
def unglue(t):
    """Puts the spaces back: the split into the most common words of the other papers wins."""
    total = sum(WORDS.values())
    def split(m):
        w = m[0]; n = len(w); low = w.lower(); best_ = [0.0] + [1e9] * n; prev = [0] * (n + 1)
        if n < 5: return w
        for i in range(1, n + 1):
            for j in range(max(0, i - 15), i):
                c = WORDS.get(low[j:i], 0); cost = best_[j] + (math.log(total / c) if c > 2 else 9 + 4 * (i - j))
                if cost < best_[i]: best_[i], prev[i] = cost, j
        out = []; i = n
        while i: out.append(w[prev[i]:i]); i = prev[i]
        return ' '.join(reversed(out))
    t = re.sub(r"[A-Za-z’']+", split, t.replace(' ', ''))
    return re.sub(r'\s+', ' ', re.sub(r'([,;:?.])(?=[A-Za-z])', r'\1 ', re.sub(r'(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])|(?<=[a-z])(?=\()', ' ', t))).strip()
def glued(page):
    w = ' '.join(l[0] for l in page[3] if len(l[0]) > 30).split()
    return len(w) > 4 and sum(map(len, w)) / len(w) > 11

def rows(page):
    """The lines of a page as printed: [y, bottom, x, text], joining pieces that sit side by side."""
    out = []
    for t, x, y, w, h in sorted((l for l in page[3] if l[0].strip()), key=lambda l: (l[2] + l[4] / 2, l[1])):
        mid = y + h / 2
        if out and abs(out[-1]['mid'] - mid) < 5: out[-1]['parts'].append((x, t.strip(), w)); out[-1]['y'] = min(out[-1]['y'], y); out[-1]['b'] = max(out[-1]['b'], y + h)
        else: out.append({'mid': mid, 'y': y, 'b': y + h, 'parts': [(x, t.strip(), w)]})
    for r in out:
        r['parts'].sort(); r['x'] = r['parts'][0][0]; r['t'] = re.sub(r'\s+', ' ', ' '.join(p[1] for p in r['parts'])).strip()
    return out

SERIES_RE = r'(February\s*/\s*March|March|May\s*/\s*June|October\s*/\s*November)\s*(20\d\d)'
series = lambda m: ({'F': 'm', 'M': 's' if m[1].startswith('May') else 'm', 'O': 'w'}[m[1][0]]) + m[2][2:]
def papers(pages, code):
    """{(session, variant): [page numbers]}: a front page starts a paper, the pages after it belong to it."""
    out, cur = collections.OrderedDict(), None
    for i, p in enumerate(pages):
        t = ' '.join(l[0] for l in p[3])
        v, m = re.search(code + r'/(\d\d)', t), re.search(SERIES_RE, t)
        if re.search(r'(ECONOMICS|BUSINESS)', t) and v and re.search(r'Paper\s*\d', t):
            cur = (series(m), v[1]) if m and v[1] > '10' else None
            if cur in out: cur = None
            elif cur: out[cur] = []
        elif cur:
            # Some front pages are pictures: the code at the foot of the page then shows that a new paper has begun.
            f = re.search(code + r'(?:/(\d\d)/(?:M/J|F/M|O/N)/\d\d|_(\d\d)_20\d\d)', t)
            v = f and (f[1] or f[2])
            if v and v != cur[1]:
                cur = (cur[0], v); out.setdefault(cur, [])
            out[cur].append(i)
    return out

# ---------- mark schemes ----------
LABEL = re.compile(r'^(\d{1,2})\s*((?:\([a-h]\))?(?:\((?:i{1,3}|iv|v)\))?)(?=\s|$)')
def schemes(pages, code):
    out, cur = {}, None
    for p in pages:
       
        t = ' '.join(r['t'] for r in rows(p)[:6]).split('Question Answer')[0]; m = re.search(code + r'/(\d\d)', t); s = re.search(SERIES_RE, t); front = 'MARK SCHEME' in t
        rs = rows(p)
        if m and s: cur = (series(s), m[1])
        elif m and front: cur = None
        if cur: out.setdefault(cur, []).append(rs)
    return out

SKIP = re.compile(r'^(©|PUBLISHED|\d{4}/\d\d Cambridge|Cambridge International AS|May/June 20|October/November 20|February/March 20|Page \d+ of|Question Answer|Accept (all|any)|Please use a text box|Follow the point|Use (Table|the )|marking guidance|B: AO3|AO1 and AO2 out of|Responses may include|Guidance in awarding|Indicative content$|OR$|EITHER$|\d{1,2}$|\[Total|Annotat|Show mark split)', re.I)
def scheme_parts(prs):
    """{label: [lines]} for one written paper."""
    out, label = collections.OrderedDict(), None
    for rs in prs:
        head = next((k for k, r in enumerate(rs) if re.match(r'Question Answer', r['t'])), None)
        if head is None: continue
        skipping = False
        for r in rs[head+1:]:
            t = r['t']
            m = LABEL.match(t)
            if m and r['x'] < 110 and (m[2] or re.match(r'\d\s+[A-Z‘“\']', t)) and int(m[1]) <= 9:
                label = m[1] + m[2]; t = t[m.end():].strip(); skipping = False; out.setdefault(label, [])
            if re.match(r'(Exemplar|Mark Rationale)', t): skipping = True
            if skipping or label is None or not t or SKIP.match(t): continue
            last = r['parts'][-1]; edge = last[0] + last[2]
            out[label].append((r['x'], edge if last[0] < 495 else 0, re.sub(r'\s+\d{1,2}$', '', t) if r['parts'][-1][0] > 495 and re.fullmatch(r'\d{1,2}', r['parts'][-1][1]) else t))
    return out

BULLET = re.compile(r'^[\uf0b7\uf0a7•▪–\-●]\s*')
HEAD = re.compile(r'^(AO\d\b.{0,70}|Level \d\b.{0,40}|Limited (application|analysis|evaluation).{0,40}|Developed (application|analysis|evaluation).{0,40}|Clear understanding.{0,20}|Partial understanding.{0,20}|For (explanation|analysis|evaluation|valid evaluation).{0,40}|Analysis\b.{0,30}|Evaluation\b.{0,30}|Guidance:?|Other examples.{0,30})$')
# Pieces of the examiners' tables of levels, and notes on how to tick a script: no use to a student.
TABLE = re.compile(r'''^\d( ?[-–] ?\d)? marks?( \d.{0,30}marks?)*\.?$|^(\d |Level |Rationale|Marks )?.*\b(AO\d .{3,40}AO\d |\d marks? \d marks?|No creditable)|^There are \d+ marks|^\d [1-9][-–]\d marks|^(\d )?\d marks? \d|^ARA\.?$|^OFR\.?$|^(PUT|USE) .*TICK|\bticks?\b|^Developed (knowledge|application|analysis|evaluation)( and understanding)? of relevant|^Limited (knowledge|application|analysis|evaluation)( and understanding)? of relevant|^(context|question|understanding|scenario)\.?$|^Level \d?$|^Level (Knowledge|Description|AO)|^(One|Two|Both|All three)( or more)? of the following: To award|^Must be |annotat|SEEN|\bNAQ\b|^A developed judgement|^Developed evaluative comments|^An attempt is made to balance|^Marks Answer|^Mark Rationale|^question\. context|^Description Marks|knowledge of the term that demonstrates a|^\d$|^(CLEAR|PARTIAL) UNDERSTANDING|^No further marks can be gained|^Accept any other valid|^Any judgements?/conclusion|^These judgements|^((\d )?marks? for ?)|^\d marks? for \d|marks for (developed|limited) |^(Knowledge and understanding|Application|Analysis|Evaluation) \d marks?$|candidate shows|^(Limited|Developed) (analysis|evaluation) (that identifies|[–-] )|^One( , one and one)?$|^the question\.?$|Knowledge of (one|two) (relevant|•)|^Knowledge of two|^Indicative content|Correct formula • |^up to \d marks for AO|^Table [AB]:|^Guidance: |^Level \d responses|^Analysis will be explained|^APP\)|^Developed/|^[56] marks for eval|^Use of Table|^Formula or|^Correct answer (Working|with)|^AO\d( (Knowledge|Application|Analysis|Evaluation).{0,30})?$|Limited (analysis|explanation) .{0,60}\d[–-]\d |^\d[–-]\d |^1 mark for limited|^2 marks for developed|^Developed analysis|^Limited analysis|OFR applies\)?$|^Reserve \d|^Knowledge and Marks|^Rationale Marks|^A one-sided response|^1 mark for (identifying|application|limited)|^Any judgement|^NOTE:|^\d[ab] (\([A-Z+ ]+\)|S ?h ?ows)|\b(APP|DEV|AN|K) ?\+ ?(APP|DEV|AN|K)\b|\bDEV\b|^influencing influencing|do not matter|to award (one|two|three)|^OR OR|^One, one|^\d Formula|^Level under|^leadership style leadership|marks are entered|^Accept all valid|^Indicative content: |^OR$|^(Knowledge and [Uu]nderstanding|Application|Analysis|Evaluation)( \d marks?)?$|^PMT|^Level Knowledge|^(\(\d\) )?(Content|in context|Knowledge and|Knowledge and Analysis and|Answer Mark Rationale|Answer Guidance)$|^be balanced|^and relevant to the question|^K APP|^relevant points? is|^used to answer|^\((Up to )?\d marks?\)$|^Knowledge Marks|^\d marks maximum$|^A partial, vague|^These \d marks|^Developed evaluation|^Limited evaluation|^AND$|^context( context)?$|^based on argument in|^to answer the business|^If more than one answer is given|^Example of how responses|^descriptive and/or|^accurate and relevant|^and will be balanced|^\d+$''', re.I)
norm = lambda s: re.sub(r'[^a-z0-9]+', '', s.lower())
JUNK = re.compile(r'^(No creditable response|[02468 ]*marks?( \d marks?)*\.?$|\d[-–]\d marks|Level Description|Marks$|Developed (application|analysis|evaluation) (of|that)|Limited (application|analysis|evaluation) (of|that)|Knowledge of one relevant|Knowledge of (a )?relevant|context\.$|question\.$|business context\.$|A developed judgement|A judgement/conclusion|Developed evaluative|Limited evaluation in|Clear understanding of|Description Marks|AO1 Knowledge and understanding AO2)', re.I)
def points(lines_, prompt):
    """The scheme's own points, one per bullet; its headings kept as headings."""
    q, i, eaten = norm(prompt), 0, ''
    while i < len(lines_) and i < 9:                       # the question is printed again above its answer
        n = norm(lines_[i][2])
        if n and n in q: i += 1; continue
        break
    out = []; right = max((e for _, e, _ in lines_[i:]), default=0); before = 0
    for x, edge, t in lines_[i:]:
        # The first word of this line had room at the end of the last one, so a new point starts here.
        fresh = before and before + 6 * len(t.split(' ')[0]) + 42 < right; before = edge
        if JUNK.match(t): out.append(None); continue
        if BULLET.match(t):
            out.append({'point': BULLET.sub('', t), 'key_terms': [], 'own': True})
        elif HEAD.match(t) or (t.endswith(':') and len(t) < 90): out.append({'point': t.rstrip(':') + ':', 'key_terms': [], 'heading': True})
        elif fresh and out and out[-1]: out.append({'point': t, 'key_terms': [], 'own': True})
        elif out and out[-1] and not out[-1].get('heading') and not re.search(r'[.!?]$|\(\d\)\.?$', out[-1]['point']): out[-1]['point'] += ' ' + t
        elif out and out[-1] and not out[-1].get('heading') and re.match(r'[a-z(]', t): out[-1]['point'] += ' ' + t
        else: out.append({'point': t, 'key_terms': []})
    # A line that starts in small letters goes on from the one before it, even if it ends with a colon.
    whole = []
    for c in out:
        if c and whole and whole[-1] and not c.get('own') and re.match(r'[a-z]', c['point']) and (c.get('heading') or not re.search(r'[.!?:]$', whole[-1]['point'])):
            whole[-1]['point'] = whole[-1]['point'].rstrip(':') + ' ' + c['point']; whole[-1]['heading'] = bool(c.get('heading')); continue
        # The older Economics schemes put a whole answer in one paragraph: knowledge, application, evaluation.
        if c and not c.get('heading') and len(c['point']) > 220:
            whole += [{'point': p, 'key_terms': []} for p in re.split(r'(?<=[.)]) (?=For (?:knowledge|application|analysis|evaluation|a )|A one.sided|One mark|Up to )', c['point'])]; continue
        whole.append(c)
    # What stands before the first heading or bullet is usually the table of levels.
    if any(c and len(c['point']) > 25 and not TABLE.search(c['point']) for c in whole): whole = [c for c in whole if c and not TABLE.search(c['point'])]
    seen, clean = set(), []
    for c in whole:
        if not c: continue
        if not c.get('heading'): c.pop('heading', None)
        c.pop('own', None)
        c['point'] = re.sub(r'\s+', ' ', c['point']).replace('\uf0b7', '•').strip(' •')
        c['point'] = re.sub(r'^(\d marks? for )+(AO\d.{3,40}[–-] )?(\d marks? for )?((developed|limited) )?(knowledge( and understanding)?|application(/context)?|analysis)? ?(?=\S)', '', c['point']) or c['point']
        c['point'] = re.sub(r'\(max (\w+) s?\)', r'(max \1)', c['point']).replace(' ,', ',')
        if re.match(r'Common (incorrect|wrong) answers', c['point']): c['point'] = 'Common wrong answers (no marks):'; c['heading'] = True
        k = norm(c['point'])
        if len(k) < 2 or k == q or (k in seen and not c.get('heading')) or (c.get('heading') and clean and norm(clean[-1]['point']) == k): continue
        seen.add(k); clean.append(c)
    # A heading with nothing under it says nothing.
    return [c for k, c in enumerate(clean) if not (c.get('heading') and (k + 1 == len(clean) or clean[k+1].get('heading')))]

# ---------- question papers ----------
TOP, FOOT = 50, 782
body = lambda page: [r for r in rows([*page[:3], [l for l in page[3] if 'DO NOT WRITE' not in l[0] and l[3] > 0]]) if r['y'] > TOP and r['b'] < FOOT + 14 and not re.search(r'© ?UCLES|© ?Cambridge|\[Turn over|/\d\d/(M/J|F/M|O/N)/|DO NOT WRITE|^\* ?\d{6,}|\d\d_97?6?0[89]_', r['t'])]
crops = {'eq': [], 'bq': []}
def crop(key, page, y0, y1, name, folder, x0=42, x1=556):
    f = f'figures/{folder}/{name}.jpg'
    y0 = max(TOP - 4, y0); crops[key].append([page, x0, round(y0, 1), x1 - x0, round(min(y1, FOOT) - y0, 1), f'{ROOT}/public/{f}'])
    return f

def mcq_paper(key, pages, nums, sess, var, folder, prefix):
    items, want = [], 1
    for n in nums:
        rs = body(pages[n]); end_ = next((k for k, r in enumerate(rs) if 'Permission to reproduce' in r['t']), len(rs)); rs = rs[:end_]; starts = []; stuck = glued(pages[n])
        for k, r in enumerate(rs):
            m = re.match(r'^(\d{1,2})(\s|$)', r['t'])
            if m and r['x'] < 57 and int(m[1]) == want: starts.append(k); want += 1
        for a, k in enumerate(starts):
            end = starts[a+1] if a + 1 < len(starts) else len(rs)
            block = rs[k:end]; num = int(re.match(r'\d+', block[0]['t'])[0])
            stem = [re.sub(r'^\d{1,2}\s*', '', block[0]['t'])] + [r['t'] for r in block[1:]]
            # Plain: stem lines, then A, B, C and D each starting its own line, everything at the normal left edge.
            opts = [j for j, r in enumerate(block) if re.match(r'^[ABCD] \S', r['t']) and 66 < r['x'] < 76 and j]
            letters = ''.join(block[j]['t'][0] for j in opts)
            single = re.match(r'^A (.+?) B (.+?) C (.+?) D (.+)$', block[-1]['t']) if len(block) > 1 else None
            plain = not stuck and all(r['x'] < 100 and (len(r['parts']) == 1 or len(r['parts']) == 2 and re.fullmatch(r'[A-D]|\d{1,2}', r['parts'][0][1])) and r['b'] - r['y'] < 14 for j, r in enumerate(block)) and all(b['y'] - a_['y'] < 30 for a_, b in zip(block, block[1:]))
            def para(ls):
                out = ''
                for t in ls:
                    out += ('' if not out else '\n\n' if re.search(r'[.?:]$', out) and t[:1].isupper() else ' ') + t
                return out
            fig = []
            if plain and letters == 'ABCD':
                text = para(stem[:opts[0]])
                ends = opts[1:] + [len(block)]
                text += '\n\n' + '\n\n'.join(' '.join(r['t'] for r in block[o:e]) for o, e in zip(opts, ends))
            elif plain and single and not opts[:-1]:
                text = para(stem[:-1]) + '\n\n' + '\n\n'.join(f'{l} {v.strip()}' for l, v in zip('ABCD', single.groups()))
            else:
                text = '\n'.join(re.sub(r'^([ABCD]) ?', r'\1 ', unglue(re.sub(r'^([ABCD]) ', r'\1. ', t))).replace('  ', ' ') if stuck else t for t in stem)
                y1 = (rs[end]['y'] - 6) if end < len(rs) else block[-1]['b'] + 12
                fig = [crop(key, n, block[0]['y'] - 2, min(y1, block[-1]['b'] + 60), f'{sess}-{var}-{num}', folder)]
            items.append({'num': num, 'text': text, 'figures': fig})
    return items

MARK = re.compile(r'^\((?:([a-h])|(i{1,3}|iv|v))\)\s*')
def written_paper(key, pages, nums, sess, var, folder):
    """Parts of a written paper: [{label, text, marks, q, ctx: [...], ctxtext}]."""
    parts, q, letter, roman, cur, ctx, ctxtext, first = [], 0, '', '', None, [], '', None
    def close(page, y):                                    # end of a case study or extract on this page
        nonlocal first
        if first is not None and first[0] == page and y - first[1] > 30:
            ctx.append(crop(key, page, first[1] - 6, y, f'{sess}-{var}-q{q}-ctx-{len(ctx)}', folder))
        first = None
    for n in nums:
        rs = body(pages[n])
        if any('BLANK PAGE' in r['t'] for r in rs): continue
        rs = [r for r in rs if 'Permission to reproduce' not in r['t']]
        cut = next((k for k, r in enumerate(rs) if re.search(r'reasonable effort has been|To avoid the issue|publisher will be pleased|all copyright ack', r['t'], re.I)), None)
        if cut is not None: rs = rs[:cut]
        if any(re.search(r'You must answer on|INSTRUCTIONS|This document (has|consists)', r['t']) for r in rs): continue
        if cur is None and q: first = (n, TOP) if ctxmode else first
        for r in rs:
            t = r['t']
            if re.match(r'^(Section [ABC]|SECTION [ABC]|Answer (all|one|two|any|both|this)|EITHER|OR)\b', t) and len(t) < 70: cur = None if re.match(r'^(Sec|SEC)', t) else cur; ctxmode = False; continue
            m = re.match(r'^(\d)(?=\s|\()\s*', t)
            if m and r['x'] < 57 and int(m[1]) == q + 1 and (not q or any(p['q'] == q and p['marks'] for p in parts)):
                q += 1; letter = roman = ''; cur = None; ctx, ctxtext, ctxmode = [], '', True; t = t[m.end():]
                if not MARK.match(t): first = (n, r['y'])
                # A question with no parts ("4 Analyse one reason …") has its marks before any (a).
                if not MARK.match(t) and re.match(r'(Analyse|Explain|Evaluate|Discuss|Assess|Define|Advise|‘|“|With)', t) and not (key == 'bq' and var[0] == '2') and not (key == 'eq' and q == 1):
                    first = None; ctxmode = False; cur = {'q': q, 'label': str(q), 'text': '', 'marks': 0, 'ctx': ctx, 'case': None}; parts.append(cur)
            tail = re.search(r'\s*\[(\d{1,2})\]\s*$', t); marks = int(tail[1]) if tail else 0
            if tail: t = t[:tail.start()]
            mm, new = MARK.match(t), False
            while mm:
                if mm[1] and not (mm[1] == 'i' and letter == 'h'): letter, roman = mm[1], ''
                else: roman = mm[2] or 'i'
                t = t[mm.end():]; new = True; mm = MARK.match(t)
            if new:
                if first: close(n, r['y'] - 4)
                ctxmode = False
                cur = {'q': q, 'label': f'{q}({letter})' + (f'({roman})' if roman else ''), 'text': '', 'marks': 0, 'ctx': ctx, 'case': ctxtext}; parts.append(cur)
            if cur is None:
                if q: ctxtext += (' ' if ctxtext else '') + re.sub(r' \d{1,2}$', '', t) if r['parts'][-1][0] > 545 else '\n' + t
                continue
            if t: cur['text'] += ('\n' if re.match(r'[•]', t) else ' ' if cur['text'] else '') + t
            if marks: cur['marks'] = marks
        if ctxmode and first: close(n, max((r['b'] for r in rs), default=TOP) + 8)
        if ctxmode and q: first = None
    for p in parts:
        p['text'] = re.sub(r'\s+', ' ', p['text'].replace('•', '\n•')).strip()
        if p['case'] is None: p['case'] = ''
    return parts
ctxmode = False

LINK = 'https://pastpapers.papacambridge.com/directories/CAIE/CAIE-pastpapers/upload'
def sitting(code, s, v):
    return {'code': f'{code}/{v} {NAME[s[0]]} 20{s[1:]}', 'qp': f'{LINK}/{code}_{s}_qp_{v}.pdf', 'ms': f'{LINK}/{code}_{s}_ms_{v}.pdf'}

def cut_out(key, jobs, folder):
    out = f'{ROOT}/public/figures/{folder}'; os.makedirs(out, exist_ok=True)
    keep = {j[5] for j in jobs}
    for f in os.listdir(out):
        if f'{out}/{f}' not in keep and re.match(r'[msw]\d\d-\d\d-', f): os.remove(f'{out}/{f}')
    def part(k):
        json.dump(jobs[k::4], open(f'{WORK}/{key}.crops{k}.json', 'w'))
        subprocess.run([tool('pdfcrop'), f'{SRC}/{FILES[key]}', f'{WORK}/{key}.crops{k}.json'], check=True, stderr=subprocess.DEVNULL)
    with ThreadPoolExecutor(4) as ex: list(ex.map(part, range(4)))
    lost = [f for f in keep if not os.path.exists(f)]; assert not lost, lost[:3]

def run():
    report = {}
    for key, mskey, code, topics, folder, short in (('eq', 'em', '9708', ECON, 'economics', 'ec'), ('bq', 'bm', '9609', BIZ, 'business', 'bz')):
        pages = lines(key); learn(pages); qp = papers(pages, code); ms = schemes(lines(mskey), code)
        chapters = {str(i + 1): t[1] for i, t in enumerate(topics)}
        old = {}
        if code == '9609':
            for f in ('business-paper1',):
                for it in json.load(open(f'{ROOT}/data/{f}.json'))['items']: old[(it['session'], it['variant'], it['q'].replace(' ', ''))] = it
        banks = {1: ([], {}), 2: ([], {})}; notes = []
        for (s, v), nums in sorted(qp.items(), key=lambda kv: (kv[0][0][1:], kv[0][0][0], kv[0][1])):
            kind = int(v[0]); items, sit = banks[kind]; older = 'From before the 2023 syllabus' if int(s[1:]) < 23 else ''
            if (s, v) not in ms:
                kept = [i for (a, b, _), i in old.items() if (a, b) == (s, v)] if kind == 1 else []
                notes.append(f'{s}-{v}: no mark scheme in the files' + (f', kept {len(kept)} questions from before' if kept else ''))
                for i in kept: items.append({**i, 's': s, 'v': v})
                if kept: sit[f'{s}-{v}'] = sitting(code, s, v)
                continue
            if code == '9708' and kind == 1:
                key_ = {}
                for rs in ms[(s, v)]:
                    for r in rs:
                        m = re.match(r'^(\d{1,2}) ([ABCD]) 1$', r['t'])
                        if m: key_[int(m[1])] = m[2]
                qs = mcq_paper(key, pages, nums, s, v, folder, short)
                tp, _ = in_order(topics, [q['text'] for q in qs])
                if len(qs) != 30 or len(key_) != 30: notes.append(f'{s}-{v}: {len(qs)} questions, {len(key_)} answers')
                for q, ch in zip(qs, tp):
                    if q['num'] not in key_: continue
                    items.append({'id': f'{short}-{s}-{v}-{q["num"]}', 'q': str(q['num']), 'marks': 1, 'chapter': ch, 'prompt': q['text'] + '\n\nWrite A, B, C or D.', 'context_note': older if not q['figures'] else '',
                                  'answer_type': 'multiple-choice', 'criteria': [{'point': key_[q['num']], 'key_terms': []}], 'max_note': '', 'final_answer': key_[q['num']], 'confidence': 'high', 'figures': q['figures'], 's': s, 'v': v})
            else:
                parts = written_paper(key, pages, nums, s, v, folder); sc = scheme_parts(ms[(s, v)])
                for p in parts:                           # the two papers sometimes number a part differently
                    for more in ('(a)', '(i)'):
                        if p['label'] not in sc and p['label'] + more in sc and not any(o['label'] == p['label'] + more for o in parts): sc[p['label']] = sc[p['label'] + more]
                gone = any('Content removed' in r['t'] for n in nums for r in rows(pages[n]))
                if gone: parts = [p for p in parts if p['q'] != 1]; notes.append(f'{s}-{v}: question 1 left out, Cambridge removed its extract')
                total = sum(p['marks'] for p in parts); joined = []
                for p in parts:
                    up = re.sub(r'\((i+|iv|v)\)$', '', p['label'])
                    if joined and joined[-1]['label'] == up != p['label'] and p['label'] not in sc and up in sc:
                        joined[-1]['text'] += f' {p["label"][len(up):]} {p["text"]}'; joined[-1]['marks'] += p['marks']
                    elif joined and joined[-1]['label'] == up != p['label'] and not joined[-1]['marks']:
                        p['text'] = f'{joined.pop()["text"]} {p["text"]}'.strip(); p['intro'] = True; joined.append(p)
                    elif p['label'] not in sc and up != p['label'] and up in sc: joined.append({**p, 'label': up, 'text': f'{p["label"][len(up):]} {p["text"]}'})
                    else: joined.append(p)
                parts = joined
                missing = [p['label'] for p in parts if p['label'] not in sc]
                if missing or any(not p['marks'] or not p['text'] for p in parts): notes.append(f'{s}-{v}: {len(parts)} parts, {total} marks, no scheme {missing}, no marks {[p["label"] for p in parts if not p["marks"]]}')
                for p in parts:
                    if p['label'] not in sc or not p['marks'] or not p['text']: continue
                    crit = points(sc[p['label']], p['text'])
                    real = [c for c in crit if not c.get('heading')]
                    if not real: notes.append(f'{s}-{v} {p["label"]}: empty scheme'); continue
                    prev = old.get((s, v, p['label']))
                    ch = prev['chapter'] if prev else best(topics, p['text'], ' '.join(c['point'] for c in real) if p['case'] else '') or best(topics, ' '.join(c['point'] for c in real)) or 1
                    levels = p['marks'] >= (5 if code == '9609' else 8)
                    calc = bool(re.match(r'(Refer to .{0,40}\. )?Calculate', p['text']))
                    items.append({'id': prev['id'] if prev else f'{short}-{s}-{v}-{p["label"]}'.replace('(', '').replace(')', ''), 'q': p['label'], 'marks': p['marks'], 'chapter': ch, 'prompt': p['text'],
                                  'context_note': p['case'].strip() if p['ctx'] else older, 'answer_type': 'calculation' if calc else 'text', 'criteria': crit,
                                  'max_note': 'Marked by levels: the examiner judges the whole answer, so use the points as a guide and set the mark yourself' if levels else '', 'final_answer': '', 'confidence': 'medium',
                                  'figures': list(p['ctx']), 's': s, 'v': v})
            sit[f'{s}-{v}'] = sitting(code, s, v)
        for kind, (items, sit) in banks.items():
            out = []
            for it in items:
                s, v = it.pop('s'), it.pop('v'); t = topics[it['chapter'] - 1]
                out.append({'id': it['id'], 'session': s, 'variant': v, 'paper_code': sit[f'{s}-{v}']['code'], 'q': it['q'], 'marks': it['marks'], 'chapter': it['chapter'], 'subtopic': f'{t[0]} {t[1]}', 'prompt': it['prompt'],
                            'context_note': it['context_note'], 'answer_type': it['answer_type'], 'criteria': it['criteria'], 'max_note': it['max_note'], 'rejects': [], 'final_answer': it['final_answer'], 'confidence': it['confidence'], 'figures': it['figures'], 'answer_figures': []})
            twice = [k for k, n in collections.Counter(i['id'] for i in out).items() if n > 1]
            if twice: notes.append(f'the same id twice: {twice}')
            lost = [k for k in old if kind == 1 and k not in {(i['session'], i['variant'], i['q']) for i in out}]
            json.dump({'title': f'{"Economics" if code == "9708" else "Business"} Paper {kind}', 'chapters': chapters, 'papers': sit, 'items': out, 'skipped': []}, open(f'{WORK}/{folder}-paper{kind}.json', 'w'), ensure_ascii=False, indent=1)
            report[f'{folder}-paper{kind}'] = {'questions': len(out), 'papers': len(sit), 'pictures': sum(bool(i['figures']) for i in out), 'lost old': lost[:12], 'topics': dict(sorted(collections.Counter(i['chapter'] for i in out).items()))}
        report[folder + ' notes'] = notes
        used = {f for items, _ in banks.values() for i in items for f in i['figures']}
        cut_out(key, [c for c in crops[key] if c[5].split('/public/')[1] in used], folder)
    print(json.dumps(report, indent=1, ensure_ascii=False))
run()
