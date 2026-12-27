# Design

The look of the Next Level website, in the style of the school platform (oneOrg): white pages, slate text, thin borders
and plain cards. The colours are set at the top of `client/src/styles/theme.css`; use those names, not new colour codes.

- **Colours:** buttons are slate (`--btn`). Links and small highlights are Dombit purple (`--accent`), as in the logo. Each
  subject has its own colour (`--line-cs`, `--line-chem`, `--line-bio`, `--line-biz`), used only for that subject. Green,
  amber and red mean right, partly right and wrong.
- **Type:** Inter for everything, JetBrains Mono for code. "Extra readable" in the settings switches to Atkinson Hyperlegible.
- **Shapes:** 10px corners on cards, 7px on buttons, 1px borders.
- **Signed-in pages:** a bar on top, a grouped menu with coloured icons on the left, and a page header with the title and main buttons.
- **Lists:** a number on the left, then a row with a bar on its left edge.
- **Phones:** the menu opens from a button, tables scroll inside their card, and every button is at least 44px high.
- **Dark mode:** every page works in light and dark. Check both.

Not used: the old metro map look (lines, station dots), purple cards, gradients and shadows on cards.
