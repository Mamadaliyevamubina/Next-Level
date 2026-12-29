#!/usr/bin/env python3
"""Turns notes/*.md into the notes, flashcards, definitions and practical guides in data/.
Every term and every "check yourself" question also becomes a flashcard.
Run: python3 tools/as-papers/notes.py"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '../../data')
import topics

def bank(name): return json.load(open(f'{DATA}/{name}.json'))
def term(chapter, a, b): return {'chapter': chapter, 'front': a[0].upper() + a[1:], 'back': b if re.match('pH|pV', b) else b[0].upper() + b[1:] + '.', 'term': True}

def save(name, code, kind, rows, **more):
    json.dump({'subject_code': code, **more, kind: rows}, open(f'{DATA}/{name}.json', 'w'), ensure_ascii=False, indent=1)
    print(name, len(rows))

def build(subject, code, titles):
    text = open(f'{HERE}/notes/{subject}.md').read()
    papers = [bank(f'{subject}-paper1'), bank(f'{subject}-paper2')]
    notes, cards = [], []
    for block in re.split(r'^# ', text, flags=re.M)[1:]:
        head, body = block.split('\n', 1); head = head.strip()
        chapter = 0 if head == 'skills' else titles[head][0]
        title = 'Exam skills and command words' if head == 'skills' else titles[head][1]
        parts = {k: v.strip() for k, v in re.findall(r'^@(\w+)\n(.*?)(?=^@\w+\n|\Z)', body, flags=re.M | re.S)}
        summary = re.match(r'> (.*)', body).group(1).strip()
        out = [re.sub(r'\]\(d:([\w-]+)\)', lambda m: f'](/figures/notes/{m.group(1)}.svg)', parts['text'])]
        # Lines of a quote or paragraph that must stay on their own line in markdown.
        out[0] = re.sub(r'(?m)^((?:> |\*\*)[^\n]*)\n(?=(?:> |\*\*)[^\n])', r'\1  \n', out[0])
        if 'terms' in parts:
            rows = [l.split(': ', 1) for l in parts['terms'].splitlines()]
            out.append('## Key terms\n\n| Term | Meaning |\n|---|---|\n' + '\n'.join(f'| **{a}** | {b} |' for a, b in rows))
            cards += [term(chapter, a, b) for a, b in rows]
        out.append('## Mistakes that lose marks\n\n' + parts['mistakes'])
        checks = [l.split(' :: ') for l in parts['check'].splitlines()]
        out.append('## Check yourself\n\n' + '\n'.join(f'{i}. **{q}** {a}' for i, (q, a) in enumerate(checks, 1)))
        cards += [{'chapter': chapter, 'front': q, 'back': a} for q, a in checks]
        if chapter:
            n = [sum(q['chapter'] == chapter for q in p['items']) for p in papers]
            if sum(n):
                line = ' and '.join(f'{c} question{"" if c == 1 else "s"} from Paper {i}' for i, c in enumerate(n, 1) if c)
                out.append(f'## Practise this topic\n\nThe site has {line} on this topic, from 2021 to 2026, with mark schemes.')
        notes.append({'chapter': chapter, 'code': head, 'title': title, 'summary': summary, 'body': '\n\n'.join(out)})
    want = {0} | {c for c, _ in titles.values()}
    assert {n['chapter'] for n in notes} == want, want - {n['chapter'] for n in notes}
    fronts = [(c['chapter'], c['front']) for c in cards]; assert len(set(fronts)) == len(fronts), [f for f in fronts if fronts.count(f) > 1]
    notes.sort(key=lambda n: n['chapter'])
    save(f'{subject}-notes', code, 'notes', notes)
    save(f'{subject}-cards', code, 'cards', cards)

# Chemistry has definitions and flashcards ("# topic number", terms, then questions after @check).
def cards_only(name, code, *papers):
    chapters = {n for p in papers for n in bank(p)['chapters']}; cards = []
    for block in re.split(r'^# ', open(f'{HERE}/notes/{name}.md').read(), flags=re.M)[1:]:
        head, body = block.split('\n', 1); chapter = int(head)
        terms, checks = body.split('@check\n')
        cards += [term(chapter, *l.split(': ', 1)) for l in terms.strip().splitlines()]
        cards += [dict(zip(('chapter', 'front', 'back'), (chapter, *l.split(' :: ')))) for l in checks.strip().splitlines()]
        assert head in chapters, head
    save(f'{name}-cards', code, 'cards', cards)

# Practical guides: "# id syllabus", title, summary, @text, body.
def guides():
    out = []
    for block in re.split(r'^# (?=[a-z-]+ \d{4}\n)', open(f'{HERE}/notes/chemistry-guides.md').read(), flags=re.M)[1:]:
        head, title, summary, body = re.match(r'(.*)\n(.*)\n> (.*)\n@text\n(.*)', block, flags=re.S).groups()
        body = re.sub(r'(?m)^(> [^\n]*)\n(?=> )', r'\1  \n', body.strip())
        out.append({'id': head.split()[0], 'code': head.split()[1], 'title': title, 'summary': summary, 'body': body})
    save('chemistry-guides', '0620', 'guides', out)

if __name__ == '__main__':
    for subject, code, table in (('economics', '9708', topics.ECON), ('business', '9609', topics.BIZ)):
        build(subject, code, {t[0]: (i, t[1]) for i, t in enumerate(table, 1)})
    cards_only('chemistry-igcse', '0620', 'chemistry-paper4')
    cards_only('chemistry-alevel', '9701', 'chemistry-alevel-paper1', 'chemistry-alevel-paper4')
    guides()
