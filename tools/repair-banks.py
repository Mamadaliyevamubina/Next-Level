#!/usr/bin/env python3
"""Cleans the question banks in data/ after they were built. Safe to run again.

  python3 tools/repair-banks.py

- cuts the exam board's copyright page off the last question of a paper
- repairs characters that the PDFs garble (°°C, rows of �, a stray | at the end)
- fills in mark schemes that could only be read from their picture (FILL)
Then run tools/context-text.py and copy the banks to the server's seed/ folder.
"""
import glob, json, os, re
DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
NOTICE = re.compile(r'\s*(The boundaries and names shown, the designations|Permission to reproduce items|(Every )?reasonable effort has been made by the publisher|'
                    r'To avoid the issue of disclosure|Acknowledgements Booklet\. This is produced).*', re.S)
one = lambda *points: [{'point': p, 'key_terms': []} for p in points]
FILL = {
    'ig-s26-11-1c': (one('C'), 'C', 'If more than one box is ticked, no mark can be given'),
    'ig-s26-11-3e': (one('2D8'), '2D8', 'Mark the first answer given'),
    'ig-s26-12-3fii': (one('Solid-state // solid-state drive // SSD'), 'Solid-state // solid-state drive // SSD', 'Mark the first answer given'),
    'ig-s26-12-4ciii': (one('Cipher text // cypher text'), 'Cipher text', 'Mark the first answer given. Give the benefit of the doubt for "cipher" alone or "cipher data"'),
    'ig-s26-13-8dii': (one('0000 1110'), '0000 1110', 'Leading zeros must be present'),
    'ig-s26-22-5b': (one('Linear search'), 'Linear search', 'Accept sequential search'),
    'ig-s26-22-6a': (one(*(f'Correct {c} column' for c in ('Word', 'WordLength', 'Count', 'NumLetter', 'Choice', 'OUTPUT'))),
                     'Answer matches the mark scheme answer shown in the model answer image.',
                     'One mark for each correct column. If no other marks are awarded, allow 1 mark for setting Count to 0 and NumLetter to 1 at the start. Follow through for the OUTPUT column from the student\'s own final values of Count'),
    'ig-s26-23-8a': (one('Primary key: SubjectCode', 'Reason: it is unique for that subject and level'), 'SubjectCode, because it is unique for that subject and level', 'One mark per mark point'),
}

def clean(text):
    text = NOTICE.sub('', text)
    text = re.sub('\ufffd+', '', text).replace('°°', '°')
    return re.sub(r'\s*\|\s*$', '', text) if not re.search(r'\|.*\n\|', text) else text

def read(path):
    raw = open(path, encoding='utf-8').read(); bank = json.loads(raw)
    style = {'separators': (',', ':')} if not raw.startswith('{\n') else {'indent': 1}
    end = '\n' if raw.endswith('\n') else ''
    assert json.dumps(bank, ensure_ascii=False, **style) + end == raw, f'{path}: this script would reformat the file'
    return bank, lambda: open(path, 'w', encoding='utf-8').write(json.dumps(bank, ensure_ascii=False, **style) + end)

if __name__ == '__main__':
    for path in sorted(glob.glob(f'{DATA}/*paper[0-9].json')):
        bank, save = read(path); n = 0
        for q in bank['items']:
            before = json.dumps(q)
            for key in ('prompt', 'context_note'): q[key] = clean(q.get(key) or '')
            if q['id'] in FILL and not q['criteria']: q['criteria'], q['final_answer'], q['max_note'] = FILL[q['id']]
            assert q['prompt'] and q['criteria'], q['id']
            n += json.dumps(q) != before
        if n: save(); print(f'{os.path.basename(path)}: {n} repaired')
