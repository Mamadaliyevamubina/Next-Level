# Next Level (website)

Cambridge past-paper practice for Dombit International School, live at [next-level.uz](https://next-level.uz).
This repository is the website. Accounts, answers and AI marking come from the server, in its own repository:
[next-level-backend](https://github.com/Mamadaliyevamubina/next-level-backend).

- **Visitors** practise every paper without an account. Their progress stays in their browser.
- **Students** log in with their full name, DIS number and a 6-digit PIN. They see their class, subjects, assignments and progress.
- **Teachers** see their classes and students, set assignments and mock exams, and reset forgotten PINs.
- **Admins** manage every account.

## Run it on your computer

Start the server first (see its README), then:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. Requests to `/api` go to `http://localhost:4000`. To use another address, copy
`client/.env.example` to `client/.env` and change it there.

## Where things are

| Folder | What is in it |
|---|---|
| `client/src/pages/` | One file per page: `visitor`, `study` (questions, notes, past papers), `student`, `teacher`, `admin`, `account` |
| `client/src/components/` | Parts used on several pages: menu, icons, marks, forms |
| `client/src/lib/session.js` | The login kept in the browser: shared computers, logging out when nobody is there, all tabs together |
| `client/src/lib/` | Code without a page: calls to the server, login, themes, question banks |
| `client/src/styles/` | `base` (buttons, tables, forms), `visitor`, `learn`, `study`, `chat`, and `theme` (colours and final look, loaded last) |
| `client/src/App.jsx` | Which address opens which page, and who may see it |
| `data/` | The question banks as JSON. The server has the same files in its `seed/` folder |
| `public/figures/` | Images cut from the exam papers |
| `tools/` | Scripts that built the question banks and examiner reports. Not part of the website |
| `deploy/`, `Dockerfile` | For running the website on Coolify or any Docker host instead of GitHub Pages |

`DESIGN.md` describes the look, and `PRODUCT.md` who the site is for.

## Publish

Merging into `main` publishes the site: `.github/workflows/pages.yml` builds it and puts it on GitHub Pages in about
two minutes. The address of the server is set in that file (`VITE_API_URL`).

## Question banks

| Subject | Files in `data/` | Question parts |
|---|---|---|
| IGCSE Computer Science 0478 | `igcse-paper1`, `igcse-paper2` | 1,311 |
| IGCSE Chemistry 0620 | `chemistry-paper1` … `6` | 5,563 |
| IGCSE Physics 0625 | `physics-paper2`, `physics-paper4` | 1,696 |
| IGCSE Mathematics 0580 | `maths-paper2`, `maths-paper4` | 1,742 |
| A Level Computer Science 9618 | `alevel-paper1` … `4` | 1,487 |
| A Level Chemistry 9701 | `chemistry-alevel-paper1` … `5` | 4,523 |
| A Level Biology 9700 | `biology-alevel-paper1` … `5` | 3,424 |
| AS Level Business 9609 | `business-paper1`, `business-paper2`, `business-practice` | 960 |
| AS Level Economics 9708 | `economics-paper1`, `economics-paper2` | 1,717 |

Questions, mark schemes and examiner reports come from Cambridge papers. `business-practice` was written by the school.
`examiner-reports.json` has the examiners' comments and `past-paper-lists.json` the links on the Past papers page.

Revision files, also in `data/`: `*-notes` (Business and Economics), `*-cards` (flashcards; `term` marks a definition)
and `chemistry-guides` (practical guides). They are built from the text files in `tools/as-papers/notes/`.

**Calculations** (Physics Paper 4, Mathematics) have an `answer_key`: the final answers, their units and the other forms that are
accepted. Students get a box for the working, the number and the unit (`components/NumericAnswer.jsx`).
`client/src/lib/numbers.js` checks them; it is the same file as `src/numbers.js` in the backend, so change both.
Maths answers (fractions, powers, algebra, coordinates) are compared by `maths.js` beside it, also the same in both. Questions
with `answer_type` `drawing` are done on paper and marked by the student (`components/PaperAnswer.jsx`).

**Practice tools** (`client/src/pages/tools/`) use these files directly, so they work without an account. Tests and
mock papers are kept in the student's browser (`client/src/lib/tests.js`).

To add papers, see [tools/as-papers/build.py](tools/as-papers/build.py) and [examiner.py](tools/as-papers/examiner.py) (Business and Economics), [tools/igcse/README.md](tools/igcse/README.md) and [tools/examiner/README.md](tools/examiner/README.md).
After changing a bank, copy it to the server's `seed/` folder too.

Never put student names, DIS numbers or passwords in this repository: it is public.

## Security

The published page carries a content policy (`client/vite.config.js`) that lists which scripts may run and which addresses the page may talk to. A new outside service (fonts, images, a script) has to be added there, or the browser blocks it on the live site; `npm run dev` does not show this, so check with a build. The server side is described in the README of next-level-backend.
