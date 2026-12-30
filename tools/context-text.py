#!/usr/bin/env python3
"""Adds context_text to the question banks: the introduction of a question that its pictures do not show.

  python3 tools/context-text.py [--check]

A question can have an introduction for the whole question ("stem") and one for its lettered part. When only one of
them is a picture, the site used to show the picture alone and the other text was lost. context_text holds that text.
The site prints it before a -ctx- picture (it is the stem) or after a -stem- picture (it is the lettered part's).
Run it after building a bank, then copy the bank to the server's seed/ folder. --check only counts.
"""
import collections, glob, json, os, re, sys
DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
ROMAN = re.compile(r'\([ivx]+\)$')
# In these banks the stem picture is a page of the case study itself, so it already shows all of the text.
WHOLE_PAGE = re.compile(r'(business|economics)-')

def tidy(text):
    """Drops stray words that belong to a drawing or a heading ("hydroxide", "Calculations")."""
    paras = [p.strip() for p in text.strip().split('\n\n')]
    return '\n\n'.join(p for p in paras if len(p.split()) > 3 or re.search(r'[.:?=→]$', p) and len(p) > 3)

def common(notes):
    """The text all notes start with, cut back to the end of a sentence or paragraph."""
    start = os.path.commonprefix(notes)
    if all(len(n) == len(start) for n in notes): return start
    ends = [m.end() for m in re.finditer(r'[.:?](?=\s)|\n\n', start + ' ')]
    return start[:ends[-1]] if ends else ''

def missing(bank):
    questions = collections.defaultdict(list)
    for q in bank['items']: questions[q['session'], q['variant'], re.match(r'\d*', q['q'])[0]].append(q)
    for parts in questions.values():
        whole = [q.get('context_note') or '' for q in parts if not ROMAN.search(q['q'])]
        letters = {ROMAN.sub('', q['q']) for q in parts}
        stem = min(whole, key=len) if whole else common([q.get('context_note') or '' for q in parts]) if len(letters) > 1 else None
        for q in parts:
            note, figs = q.get('context_note') or '', q.get('figures') or []
            has_stem, has_part = any('-stem-' in f for f in figs), any('-ctx-' in f for f in figs)
            text = ''
            if note and has_stem != has_part:
                if stem is None or not note.startswith(stem): text = note  # cannot tell them apart: show it all
                else: text = stem if has_part else note[len(stem):]
            yield q, tidy(text)

if __name__ == '__main__':
    total = 0
    for path in sorted([f for f in glob.glob(f'{DATA}/*paper[0-9].json') if 'alevel-paper' not in os.path.basename(f)[:12]]):
        name = os.path.basename(path)
        if WHOLE_PAGE.match(name): continue
        raw = open(path, encoding='utf-8').read(); bank = json.loads(raw)
        style = {'separators': (',', ':')} if not raw.startswith('{\n') else {'indent': 1}
        assert json.dumps(bank, ensure_ascii=False, **style) == raw.rstrip('\n'), f'{name}: this script would reformat the file'
        n = 0
        for q, text in missing(bank):
            q.pop('context_text', None)
            if text: q['context_text'] = text; n += 1
        total += n
        print(f'{name}: {n}')
        if '--check' not in sys.argv: open(path, 'w', encoding='utf-8').write(json.dumps(bank, ensure_ascii=False, **style) + ('\n' if raw.endswith('\n') else ''))
    print('questions with text their pictures do not show:', total)
