# Design

The look of the Next Level website. It follows the layout of the school platform, oneOrg, which teachers and students already
know: a start page of tiles, a thin bar on top, a grouped menu with coloured icons, and lists with a time or number on the left.

The colours and sizes are set at the top of `client/src/styles/theme.css`. Use those names, not new colour codes.

- **Colours:** violet (`--btn`, `--accent`, `--accent-soft`) means "chosen" or "press this", and nothing else. The page is a
  very light grey (`--bg`), panels are white (`--surface`). Each page of the menu has one icon and one colour (`--c-...`), the
  same in the menu and on its tile. Green, amber and red mean right, partly right and wrong.
- **Type:** the computer's own font, 16px. JetBrains Mono for code. "Extra readable" in the settings switches to Atkinson
  Hyperlegible. Numbers in lists have equal widths. No words in capital letters only.
- **Shapes:** 8px corners on panels and rows, 16px on the tiles of the start page, 1px borders.
- **Start page (`/`):** `components/Launch.jsx` and `styles/home.css`. Panels with today's work, then a tile for every line of
  the menu. It has no side menu, so every page of the menu must have a tile or a panel.
- **Other pages:** top bar 48px (`--top`), menu 210px, then a page bar with the title, its tabs and the main button in one line.
- **Lists:** `.lrows`: a number or time on the left, then the row on a grey background. Violet is the next thing to do, red needs
  attention. Rows have no coloured edge.
- **Phones:** a bar at the bottom with four pages and "More". Anything else at the bottom of the screen stands above it
  (`--below`). Tables scroll inside their panel. Buttons are at least 44px high.
- **Dark mode:** every page works in light and dark. Check both.

Not used: metro lines, purple cards, gradients, shadows on panels, coloured left edges, cards inside cards.

## Questions

- One panel: where the question is from, the text, the answer. The page bar has the numbers of the topic and the tools.
- Multiple choice uses `Choice.jsx`, never a text box. When the four answers are clear in the text (`lib/options.js`), each is a
  full row with its words; with a table or a picture the buttons show only the letters. After marking, green is the right answer
  and red the wrong one, always with a sentence as well as the colour.
- Tests and mock papers show one question at a time, with the time and number answered at the top.
- Note diagrams have a white background in both themes; labels must not touch a line (`tools/as-papers/diagrams.py`).

### Subject colours

Each subject has one colour (`--line-cs`, `--line-chem`, `--line-bio`, `--line-math`, `--line-phys`, `--line-biz`, `--line-econ`), found with `lineOf(name)`. The classes `subject-theme line-…` on a form or a list make that colour its theme: buttons, chosen things and the heading. Use it where a teacher works with one subject. The name of the subject is always written too, never the colour alone.
