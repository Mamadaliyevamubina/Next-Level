# IGCSE 0478 question bank tools

These scripts built `data/igcse-paper1.json`, `data/igcse-paper2.json` and the images in `public/figures/igcse/`
from the Cambridge IGCSE Computer Science (0478) question papers and mark schemes, 2023–2026.

```bash
cd tools/igcse && npm install
# 1. Put the PDFs (e.g. 0478_s24_qp_11.pdf and 0478_s24_ms_11.pdf) in a folder, e.g. ~/igcse-pdfs
mkdir -p /tmp/igcse-json /tmp/igcse-pages
node extract.mjs ~/igcse-pdfs /tmp/igcse-json                 # text + positions of every line
node render-pages.mjs . ~/igcse-pdfs /tmp/igcse-pages          # page images (needs Google Chrome)
node build-bank.mjs /tmp/igcse-json /tmp/igcse-pages ../..     # writes data/ and public/figures/igcse/ (uses macOS sips)
cd server && npm run db:setup                                  # loads the new questions into PostgreSQL
```

## Chemistry: IGCSE 0620 and A Level 9701

`extract-chem.mjs` and `build-chem-bank.mjs` build the Chemistry banks. The extractor joins subscripts and superscripts
back into the text (NO₂, H⁺) and keeps table cells, so the mark scheme's Answer / Marks / Guidance columns can be read.
Multiple-choice questions are shown as images of the whole question, marked against the answer key.
Each syllabus has its own file with its papers, topics and topic rules: `chem-syllabus-0620.mjs` (Papers 1–6, 12 topics)
and `chem-syllabus-9701.mjs` (Papers 1–5, 37 topics).

```bash
cd tools/igcse && npm install
# PDFs from the CAIE archive, e.g. 0620_s24_qp_42.pdf + 0620_s24_ms_42.pdf, or 9701_s24_qp_42.pdf + 9701_s24_ms_42.pdf
mkdir -p /tmp/chem-json /tmp/chem-pages
node extract-chem.mjs ~/chem-pdfs /tmp/chem-json
node render-pages.mjs . ~/chem-pdfs /tmp/chem-pages
node build-chem-bank.mjs /tmp/chem-json /tmp/chem-pages ../.. 0620   # data/chemistry-paper1…6.json, public/figures/chemistry/
node build-chem-bank.mjs /tmp/chem-json /tmp/chem-pages ../.. 9701   # data/chemistry-alevel-paper1…5.json, public/figures/chemistry-alevel/
cp data/chemistry-*.json ../next-level-backend/seed/                 # the backend loads them from seed/
cd ../next-level-backend && npm run db:setup
```

## Biology: IGCSE 0610

The same three commands build Biology with `0610` at the end (`bio-syllabus-0610.mjs`: Papers 2 and 4, 21 topics) and write `biology-paper2.json`
and `biology-paper4.json` with pictures in `public/figures/biology`. One paper has 77 marks instead of 80 (June 2026, 43): Cambridge removed
question 5(a) itself.

## Physics: IGCSE 0625

The same three commands build Physics with `0625` at the end (`phys-syllabus-0625.mjs`: Papers 2 and 4, 6 topics) and write
`data/physics-paper2.json`, `physics-paper4.json` and `public/figures/physics/`. `phys-answers.mjs` reads the final answer and
its unit from the mark scheme; answers it cannot read safely are written by hand in `FIXED`. Look through `audit.json` after
every build, cut the empty space under the pictures on a Mac (`swiftc -O trim-figures.swift -o /tmp/trim && /tmp/trim ../../public/figures/physics/*.jpg`),
copy the two files to the backend's `seed/` and run `node test/numbers.mjs` there.

Chemistry, Biology and IGCSE Computer Science were built without that step. Their pictures stay as they are; the website hides
the empty end with the list that `node picture-heights.mjs` writes. Run it again after adding pictures to those folders.

### A Level Physics 9702

With `9702` at the end the same commands build Papers 1, 2 and 4 (`phys-syllabus-9702.mjs`: 11 AS topics and 14 A Level topics; variant 43 is the same paper as 41, so it is left out) into
`data/physics-alevel-paper1.json`, `physics-alevel-paper2.json`, `physics-alevel-paper4.json` and `public/figures/physics-alevel/`.
`phys-answers-9702.mjs` reads the final answers. Here every C mark counts, so the marks of a part add up to C + A + B + M,
and more than that means that the scheme gives alternative methods.

Check the downloads are real PDFs: the archive answers missing sittings with an HTML page saved under the PDF's name.
Only files named `<syllabus>_<session>_qp_<variant>.pdf` are used, and each bank records its CAIE source.
`db:setup` rejects any paper that is not a Cambridge paper of the right syllabus.

## Notes

Questions are split into parts using the paper's indentation, matched to the mark scheme by label (e.g. `4(b)(ii)`),
and sorted into the 10 syllabus topics by keywords. Diagrams, tables, flowcharts and logic circuits are cropped from
the page images. Check a few new questions in the site after adding papers.
