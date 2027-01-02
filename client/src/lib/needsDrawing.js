// Which questions ask for a drawing. The banks say "diagram" for every question with a picture, so the wording decides.
// tools/check-drawing.mjs lists what this finds in every bank.
const DRAW = /\b(draw(?! (a |any |two |your |the |one |some |an? \w+ )?(valid )?(conclusions?|inferences?)\b)|(make|made) a large drawing|re-?draw|sketch|plot(?! of)|shade|by shading|annotate|construct (a|an|the) (graph|pie|bar|histogram|diagram))\b/i;
const FIG = '(fig(ure|\\.|\\b)|diagram|graph|grid|axes|map|structure|drawing)';
const MARK = new RegExp(`\\b(label|mark|circle|ring|tick|join|add|indicate|show|identify|complete)\\b[^.?!]{0,90}\\bon (the |your )?${FIG}`, 'i');
const ON = new RegExp(`\\bon (the )?${FIG}[^?!]{0,60}?\\b(label|mark|circle|ring|join|add|indicate|show|complete|write)\\b`, 'i');
const LABEL = /\blabel (fig|one bond|the (cathode|anode|diagram|structure)|[^.?!]{1,50} (in|on) fig|this \w+ [A-Z]\))/i;
const COMPLETE = /\bcomplete fig(ure|\.)? ?\d|\bruler and compasses|\bcomplete (the |this |your |fig(ure)?\.? ?[\d.]* |a )[^.?!]{0,50}\b(diagram|graph|circuit|flowchart|drawing|dot-and-cross|structure chart|mechanism|bar chart|pie chart|histogram|apparatus)\b/i;
const TYPES = new Set(['diagram', 'flowchart', 'other', 'table', 'drawing', 'text']);

export const needsDrawing = (q) => TYPES.has(q.answer_type) && !(q.answer_key || q.answer_boxes)
  && (q.answer_type === 'text' ? [DRAW, COMPLETE] : [DRAW, MARK, ON, LABEL, COMPLETE]).some((r) => r.test(q.prompt));
// The others that may need one: the board is offered behind a button.
export const mayDraw = (q) => ['diagram', 'flowchart', 'other', 'drawing'].includes(q.answer_type);

export const wantsGraph = (q) => /\b(plot|graph|grid|axes|histogram|bar chart)\b/i.test(q.prompt);
// Questions that are answered on a printed picture, not on an empty sheet.
export const onPicture = (q) => /\b(on|in|complete|label|from) (the |your |this )?(line in |graph in |grid in |boxes in )?(fig|diagram|graph|grid|axes|structure|circuit|map)|\bcomplete\b|\bcircle\b/i.test(q.prompt);
