// Set by hand after reading the mark scheme.
const n = (name, ...accept) => ({ name, unit: '', maths: true, kind: 'number', accept });
const e = (name, ...accept) => ({ name, unit: '', maths: true, kind: 'expression', accept: accept.map((x) => ({ e: x })) });
const r = (name, ...roots) => ({ name, unit: '', maths: true, kind: 'number', roots });
const v = (x) => ({ v: String(x) });
const to = (min, max) => ({ min, max });
const f = (box) => ({ ...box, form: true });
const full = (...boxes) => ({ full: true, part: true, boxes });

// Answer keys: { id: key, or null for no boxes }.
export const FIXES = {
  'ma-m23-22-20b': full(e('Answer', '24×(1/2)ⁿ⁻¹')),
  'ma-w23-22-19b': full(e('Answer', '5ⁿ⁻¹')),
  'ma-m24-22-8b': full(e('Answer', '3ⁿ⁻¹')),
  'ma-w24-23-13b': full(e('Answer', '5×2ⁿ⁻¹')),
  'ma-w23-41-4d': full(e('Answer', '(5/9)ⁿ⁻¹×4/9')),
  'ma-s24-42-5b': full(e('Answer', '6ⁿ⁻²')),
  'ma-s24-41-3d': full(e('Answer', '8x¹²/(y⁶)', '8x¹²y⁻⁶')),
  'ma-s24-22-24a': { ...full({ ...e('MN', '1/2 b – 2/3 a'), form: true }) },
  'ma-w25-42-18b': { ...full({ ...e('Answer', '–11/8 a + 1/2 b'), form: true }) },
  'ma-w23-43-6c': full(n('x', { v: '-5/6' })),
  'ma-s25-43-7c': full(n('Answer', { v: '1' }, { v: '5' }, { v: '7' }, { v: '11' })),
  'ma-s23-21-8a': full(e('Answer', '9, 6, 1')),
  'ma-m24-22-8a': full(e('Answer', '–2, 1, 6')),
  'ma-s23-22-21': full(r('x', [v(216.9), to(216.86, 216.87)], [v(323.1), to(323.13, 323.14)])),
  'ma-m24-22-6': full(n('Top number', v(-10)), n('Bottom number', v(3))),
  'ma-w23-21-3a': full(n('x', v(5))),
  'ma-w23-21-3b': full(n('10y', v(90))),
  'ma-w23-22-14': full(e('w', '√((x + y)/2)')),
  'ma-w25-21-17b': full(e('k', '√((I – Mc²)/M)', '√(I/M – c²)')),
  'ma-m23-42-12b': full(r('x', [v(30)], [v(210)])),
  'ma-s23-41-9cii': full(n('Answer', v(5))),
  'ma-s23-42-5bi': full(n('Minutes', v(13)), n('Seconds', v(20))),
  'ma-s23-42-6ai': full(e('Answer', '1/5, 2/7, 3/9')),
  'ma-s23-43-3aiii': full(n('n', v(4000))),
  'ma-s23-43-6bii': full(n('First', v(5)), n('Second', v(3.2)), n('Third', v(3))),
  'ma-s23-43-7bii': full(r('x', [v('1/2')], [v('-1/2')])),
  'ma-s23-43-7cii': full(r('x', [v(199.5), to(199.47, 199.48)], [v(340.5), to(340.52, 340.53)])),
  'ma-w23-43-1cii': full(n('Answer in £', v(1354.13))),
  'ma-m24-42-5b': full(e('Answer', '3x² – 14x + 8', '(x – 4)(3x – 2)')),
  'ma-m24-42-5c': full(f(e('Answer', '(x² – 3x – 12)/((x + 1)(x – 3))', '(x² – 3x – 12)/(x² – 2x – 3)'))),
  'ma-m24-42-10d': full(r('k', [v(-2.5)], [v(5.5)])),
  'ma-s24-41-3b': full(f(e('Answer', '(5x + 23)/((x – 1)(2x + 5))', '(5x + 23)/(2x² + 3x – 5)'))),
  'ma-s24-41-1aii': full(n('Valdivian', v(50)), n('Atlantic', v(263)), n('Congo', v(400))),
  'ma-s24-42-1a': full(n('Apple juice', v(10)), n('Mango juice', v(3))),
  'ma-s24-42-2a': full(n('a', v(142)), n('b', v(142))),
  'ma-s24-42-2c': full(n('f', v(56)), n('g', v(34))),
  'ma-s24-42-4aii': full(n('Answer', v(8840), v(8850), to(8836, 8850))),
  'ma-s24-43-3a': full(n('Mode', v(5)), n('Median', v(4)), n('Mean', v(3.55))),
  'ma-s24-43-11biii': full(n('y', v(108.6))),
  'ma-m25-42-5': full(e('C', '(7.5, 3)'), e('D', '(9.5, 6.5)')),
  'ma-m25-42-15a': full(n('Mean', v(1.60625), to(1.606, 1.61))),
  'ma-s25-41-13': full(e('x', '√((A – w²)/5)')),
  'ma-s25-42-3': full(n('A', v(3.2)), n('B', v(5.6))),
  'ma-s25-43-13c': full(e('y', '–1/2 x + 4')),
  'ma-s25-43-25b': full(r('x', [v(191.5), to(191.53, 191.54)], [v(348.5), to(348.46, 348.47)])),
  'ma-w25-42-14c': full(e('V', '32500 × 0.77ⁿ')),
  'ma-w25-42-17': full(e('Answer', '2x³ + 7x² – 10x – 24')),
  'ma-w25-43-25': full(n('Lower bound', v(52.7)), n('Upper bound', v(53.9))),
  'ma-s25-41-10c': null,
  'ma-s25-21-11a': null, // the tangent must be drawn too
};

// Answers that the reader could not write in one line, in words.
export const WORDING = {
  'ma-m23-42-9c': 'Correct sketch, as in the mark scheme picture',
  'ma-m23-42-12a': 'Correct sketch, as in the mark scheme picture',
  'ma-s24-42-3bii': 'Correct box plot: lowest 5, lower quartile 8, median 22, upper quartile 27, highest 30',
  'ma-w23-22-14': '[±] √((x + y) ÷ 2) or equivalent',
  'ma-s25-41-13': '[±] √((A – w²) ÷ 5) or equivalent',
  'ma-w25-21-17b': '[±] √((I – Mc²) ÷ M) or equivalent',
  'ma-m23-42-12b': '30 and 210',
  'ma-s24-42-5b': '6ⁿ⁻² or equivalent',
  'ma-s24-41-3d': '8x¹² ÷ y⁶, or 8x¹²y⁻⁶',
  'ma-m23-22-20b': '24 × (1/2)ⁿ⁻¹ or equivalent',
  'ma-w23-22-19b': '5ⁿ⁻¹ or equivalent',
  'ma-m24-22-8b': '3ⁿ⁻¹ or equivalent',
  'ma-w24-23-13b': '5 × 2ⁿ⁻¹ or equivalent',
  'ma-w23-41-4d': '(5/9)ⁿ⁻¹ × 4/9 or equivalent',
};

// Questions whose words are mixed with the answer line or are only in the picture.
// Always show the picture of these: the text cannot hold them.
export const PICTURES = ['w24-21-3', 's24-23-21', 's24-42-5a', 'w23-21-3a', 'w23-21-3b'];
export const PROMPTS = {
  'ma-s23-21-17': 'Simplify (81x¹²)^(3/4).',
  'ma-s24-23-12b': '(625k⁸)^(3/4)',
  'ma-s25-42-21b': '(64u³⁶)^(5/6)',
  'ma-w24-21-3': 'Use one of the symbols <, > or = to make each statement true: 2/7 … 0.2861, 99/900 … 11%, 1³ … 4⁰.',
  'ma-s24-23-21': 'Write the recurring decimal 0.41\u0307 (the dot is over the 1) as a fraction in its simplest form.\n\nYou must show all your working.',
  'ma-s24-42-5a': 'Simplify (25x⁶)^(3/2).',
  'ma-w23-41-11c': 'The curve y = x³ – 4x² – 3x has two stationary points. Determine whether each stationary point is a maximum or a minimum.\n\nShow all your working.',
  'ma-m24-42-8cii': 'Look at the turning points of the graph of y = 10 + 9x² – 2x³. Determine whether each turning point is a maximum or a minimum.\n\nShow how you decide.',
  'ma-w23-21-3a': 'Complete the statement: when x = … , x + 3 = 8.',
  'ma-w23-21-3b': 'Complete the statement: when 7y = 63, 10y = …',
  'ma-w24-23-13b': '2.5, 5, 10, 20, 40, …',
  'ma-w24-23-17b': '(125y⁷⁵)^(2/3)',
  'ma-w24-23-17a': '18x¹⁸ ÷ 3x³',
  'ma-w24-23-18': 'Two mathematically similar solids have volumes 81 cm³ and 24 cm³. The height of the smaller solid is 4.8 cm.\n\nCalculate the height of the larger solid.',
  'ma-w24-23-26': 'In the diagram, vector OA = a and vector OB = b. AK : KB = 2 : 1. OK = KC.\n\nFind the vector AC in terms of a and b. Give your answer in its simplest form.',
  'ma-m23-22-25': 'f(x) = x³ + 1\n\nFind f⁻¹(x).',
  'ma-w24-22-10': 'Calculate ³√(1 + 10.9 × 0.4²).',
  'ma-w23-42-12ai': 'Write the vector OB as a column vector.',
};
