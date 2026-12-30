// IGCSE Mathematics 0580 (Cambridge, Extended): papers, topics and the words that sort questions into topics.
// Used by build-maths-bank.mjs. In each topic the first subtopic whose words are in the question wins.
export const PAPERS = {
  2: 'Short-answer Questions (Extended)',
  4: 'Structured Questions (Extended)',
};

export const TOPICS = {
  1: ['Number', [
    ['compound and simple interest', /\b(interest|invests?|investment)\b/i],
    ['exponential growth and decay', /\b(exponential|depreciat|decreases? (exponentially|by [\d.]+% (each|per|every))|increases? (exponentially|by [\d.]+% (each|per|every))|population)/i],
    ['sets and Venn diagrams', /\b(Venn|sets?\b.*(ℰ|∩|∪|=)|subset|elements?|n\()|[∩∪∈∉⊂]/i],
    ['standard form', /standard form/i],
    ['limits of accuracy', /\b(bounds?|is correct to the nearest|, correct to (the nearest|1 decimal)|limits of accuracy)\b/i],
    ['estimation and rounding', /\b(estimate|decimal places?|significant figures?|round)\b/i],
    ['surds', /\b(surds?|rationalis)/i],
    ['recurring decimals', /recurring|\u0307/i],
    ['HCF, LCM and prime factors', /\b(HCF|LCM|prime|factors?|multiples?)\b/i],
    ['powers and roots', /\b(cube root|square root|cube number|square number|reciprocal|irrational|rational)\b/i],
    ['ratio and proportion', /\b(ratio|shares?|proportion|scale)\b/i],
    ['percentages', /%|\bper ?cent/i],
    ['speed, rates and time', /\b(speed|km\/h|m\/s|rate|time|minutes|hours|arrives?|leaves|exchange)\b/i],
    ['money', /[$€£]|\bcost|price/i],
    ['fractions, decimals and calculation', /./],
  ]],
  2: ['Algebra and graphs', [
    ['differentiation', /\b(differentiat|derivative|turning points?|stationary|dy\/dx|gradient of the curve|tangent to the (graph|curve))/i],
    ['functions', /\b(f|g|h|j)\s?(⁻¹)?\s?\(\s?[\w–-]+\s?\)|\bfunctions?\b/],
    ['graphs of functions', /\b(draw the graph|graph of|sketch|asymptote)/i],
    ['travel graphs', /\b(speed[–-]time|distance[–-]time)/i],
    ['sequences', /\b(sequences?|nth term|terms? of)\b/i],
    ['direct and inverse proportion', /\bproportional\b/i],
    ['inequalities and regions', /\b(inequalit|region R|integers? .*satisf)|[⩽⩾<>]/i],
    ['simultaneous equations', /\bsimultaneous/i],
    ['quadratic equations', /\b(quadratic|complet(e|ing) the square)|\b[xyw]²|= 0\b/i],
    ['rearranging formulas', /\b(subject of|rearrange|make \w)/i],
    ['algebraic fractions', /single fraction/i],
    ['factorising', /\bfactori[sz]e/i],
    ['expanding and simplifying', /\b(expand|simplify)/i],
    ['linear equations', /\b(solve|equation)/i],
    ['indices', /\bvalue of [a-z]\b.*[⁰-⁹ⁿ]|\bindex|power/i],
    ['algebra', /./],
  ]],
  3: ['Coordinate geometry', [
    ['parallel and perpendicular lines', /\b(perpendicular|parallel)/i],
    ['length and midpoint', /\b(mid-?point|length of|distance)/i],
    ['gradient', /\bgradient/i],
    ['equation of a line', /./],
  ]],
  4: ['Geometry', [
    ['circle theorems', /\b(circle|tangent|chord|cyclic|circumference|diameter)\b/i],
    ['similarity', /\b(similar|congruent)/i],
    ['constructions and scale drawings', /\b(construct|compasses|bisector|locus|scale drawing)/i],
    ['bearings', /\bbearing/i],
    ['symmetry', /\bsymmetr/i],
    ['polygons', /\b(polygon|hexagon|pentagon|octagon|exterior angle|interior angle|quadrilateral)/i],
    ['nets and solids', /\b(net|faces|edges|vertices)\b/i],
    ['angles', /./],
  ]],
  5: ['Mensuration', [
    ['arcs and sectors', /\b(sector|arc|segment)\b/i],
    ['similar shapes: area and volume', /\bsimilar/i],
    ['surface area', /\b(surface area)/i],
    ['volume', /\b(volume|cylinder|cone|sphere|hemisphere|prism|pyramid|cuboid|cube|capacity|litres?)\b/i],
    ['circles', /\b(circle|circumference|radius|diameter)\b/i],
    ['units', /\b(change|convert)\b/i],
    ['area and perimeter', /./],
  ]],
  6: ['Trigonometry', [
    ['trigonometry in three dimensions', /\b(cuboid|pyramid|prism|base|between the (line|plane)|makes with the)\b/i],
    ['trigonometric graphs and equations', /\b(0° ?⩽|360°|sketch|cos x|sin x|tan x)/i],
    ['area of a triangle', /\barea\b/i],
    ['bearings', /\bbearing/i],
    ['sine and cosine rules', /./],
  ]],
  7: ['Transformations and vectors', [
    ['transformations', /\b(transformation|translat|reflect|rotat|enlarge|image of|maps)/i],
    ['vectors', /./],
  ]],
  8: ['Probability', [
    ['tree diagrams and combined events', /\b(tree diagram|both|two of|replace|at least|without|again|three)\b/i],
    ['probability from tables and Venn diagrams', /\b(table|Venn)/i],
    ['relative frequency', /\b(expect|relative frequency|estimate)/i],
    ['single events', /./],
  ]],
  9: ['Statistics', [
    ['cumulative frequency', /\b(cumulative|interquartile|percentile|quartile)/i],
    ['histograms', /\b(histogram|frequency density)/i],
    ['mean from grouped data', /\bestimate of the mean|estimate of|interval/i],
    ['scatter diagrams', /\b(scatter|correlation|best fit)/i],
    ['charts and diagrams', /\b(pie chart|bar chart|stem-and-leaf|pictogram)/i],
    ['averages and range', /./],
  ]],
};

// Points for each topic. The question's own words count more than its introduction.
const WORDS = [
  [1, 3, /\b(interest|invests?|standard form|upper bound|lower bound|exchange rate|HCF|LCM|prime|recurring|surds?|rationalis\w*|Venn|exponential\w*|ratio|decimal places?|significant figures?|reciprocal|irrational)\b|[∩∪∈∉]/gi],
  [1, 1.5, /[$€£]|%|\b(percentage|profit|price|cost|shares?|fraction|decimal|km\/h|speed|tax|sale)\b/gi],
  [2, 3, /\b(factori[sz]e|expand|simplify|solve|nth term|sequence|proportional|differentiat\w*|derivative|turning points?|stationary|asymptotes?|inequalit\w*|simultaneous|subject of|formula|quadratic|function|region|draw the graph|sketch the graph|single fraction|tangent to the graph|speed[–-]time|distance[–-]time)\b/gi],
  [2, 2, /\b[fgh]\s?(⁻¹)?\s?\(\s?[\w–-]+\s?\)|dy\/dx|\b[a-z][²³⁴⁵⁶⁷⁸⁹ⁿˣ]/g],
  [3, 5, /\b(gradient of (the )?(line|AB|[A-Z]{2})|equation of (the )?(straight )?(line|perpendicular|[A-Z]{2})|perpendicular bisector|midpoint|mid-point|y = mx|line [lLA-Z]+ (passes|crosses|has)|coordinates of|perpendicular to|parallel to the line)\b/gi],
  [4, 3, /\b(cyclic|circumference|tangent(s)? (to|at)|centre O|chord|polygon|hexagon|pentagon|octagon|interior angle|exterior angle|symmetr\w*|parallel lines|isosceles|construct|compasses|bisector|bearing|congruent|similar|geometrical reasons?|quadrilateral|angle [A-Z]{3}|scale drawing|net)\b/gi],
  [4, 3, /\b(on a circle|geometrical|triangle)\b/gi],
  [4, 1, /°|\bangles?\b/gi],
  [5, 3, /\b(volume|surface area|sector|arc|cylinder|cone|sphere|hemisphere|prism|pyramid|cuboid|perimeter|trapezium|radius|litres|cm³|m³)\b/gi],
  [5, 2, /\b(area|cm²|m²|shaded)\b/gi],
  [6, 3, /\b(sin|cos|tan|sine rule|cosine rule|right-angled triangle|shortest distance|angle between the|angle of elevation|angle of depression|0° ?⩽ ?x)\b/gi],
  [7, 5, /\b(vectors?|position vector|transformation|translat\w*|reflect\w*|rotat\w*|enlarge\w*|magnitude|column vector)\b/gi],
  [8, 5, /\b(probability|at random|spinner|dice|die|tree diagram|bag contains|expected number|counters?)\b/gi],
  [9, 5, /\b(mean|median|mode|modal|range|interquartile|percentile|cumulative frequency|histogram|scatter|correlation|pie chart|stem-and-leaf|box-and-whisker|frequency table|bar chart|frequency density)\b/gi],
];
export function classify(prompt, context, scheme) {
  const score = {};
  for (const [ch, points, re] of WORDS) {
    const n = (s) => Math.min(3, (s.match(re) || []).length);
    score[ch] = (score[ch] || 0) + points * (n(prompt) * 2 + n(context) * 0.8 + n(scheme) * 0.7);
  }
  if (/\b(tan|sin|cos)\b/.test(scheme) && score[4] > 0) score[6] += 4; // an angle that needs trigonometry
  const [ch] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  const chapter = score[ch] > 0 ? Number(ch) : 1;
  const all = [prompt, `${context}\n${prompt}`, `${prompt}\n${scheme}`];
  const subs = TOPICS[chapter][1];
  const sub = all.map((t) => subs.find(([, re]) => re.source !== '.' && re.test(t))).find(Boolean) || subs.at(-1);
  return { chapter, subtopic: sub[0] };
}
