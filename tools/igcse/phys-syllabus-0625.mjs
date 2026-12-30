// IGCSE Physics 0625 (Cambridge): papers, topics and the keyword rules that sort questions into topics.
// Used by build-chem-bank.mjs. Its mark schemes give A, B, C and M marks: see physicsCriteria there.
export const CODE = '0625';
export const LEVEL = 'Cambridge IGCSE';
export const ID_PREFIX = 'ph-';
export const FIG_DIR = 'figures/physics';
export const OUT = (paper) => `data/physics-paper${paper}.json`;
export const PAPERS = {
  2: 'Multiple Choice (Extended)',
  4: 'Theory (Extended)',
};
export const MCQ = new Set([2]);
export const PRACTICAL = new Set();
export const PRACTICAL_TOPIC = 0;
export const chaptersFor = () => Object.keys(TOPICS).map(Number);

// Topics of the 0625 syllabus (2023–2025 and 2026–2028).
export const TOPICS = {
  1: ['Motion, forces and energy', [
    ['momentum', /\b(momentum|impulse)/i],
    ['pressure', /\bpressure/i],
    ['density', /\b(density|densities|floats?|sinks?)\b/i],
    ['turning effect of forces', /\b(moments?|pivot|equilibrium|centre of gravity|turning effect|topple|stable|stability)\b/i],
    ['energy resources', /\b(renewable|geothermal|hydroelectric|fossil fuel|wind turbine|solar (cell|panel|power)|power station|tidal|energy resources?|nuclear fusion)/i],
    ['energy, work and power', /\b(kinetic energy|potential energy|work done|efficien|power|energy)/i],
    ['forces and springs', /\b(spring|extension|resultant|friction|drag|air resistance|circular|limit of proportionality|scalar|vector|force)/i],
    ['mass and weight', /\b(weight|gravitational field strength|mass)\b/i],
    ['speed, velocity and acceleration', /\b(speed|velocity|accelerat|decelerat|distance[–-]time|terminal)/i],
    ['physical quantities and measurement', /./],
  ]],
  2: ['Thermal physics', [
    ['specific heat capacity', /specific heat capacit/i],
    ['gas laws and the kelvin scale', /\b(kelvin|absolute zero|pressure of the gas|volume of (the )?gas|pV)\b/i],
    ['melting, boiling and evaporation', /\b(evaporat|boil|melt|condens|freez|solidif)/i],
    ['thermal expansion', /\bexpan(d|sion)/i],
    ['conduction, convection and radiation', /\b(conduct|convect|radiat|insulat|infrared|emitter|absorber)/i],
    ['kinetic particle model', /./],
  ]],
  3: ['Waves', [
    ['electromagnetic spectrum', /\b(electromagnetic|microwave|infrared|ultraviolet|X-ray|gamma|radio wave|digital signal|analogue|bluetooth|satellite phone)/i],
    ['sound', /\b(sound|ultrasound|loud|pitch|echo|sonar)/i],
    ['lenses', /\b(lens|lenses|focal|principal focus|magnif|long-sighted|short-sighted)/i],
    ['dispersion of light', /\b(dispersion|prism|spectrum|monochromatic)/i],
    ['refraction and total internal reflection', /\b(refract|critical angle|total internal|optical fib)/i],
    ['reflection of light', /\b(mirror|reflect)/i],
    ['general properties of waves', /./],
  ]],
  4: ['Electricity and magnetism', [
    ['transformers', /\btransformer|turns on the (primary|secondary)/i],
    ['generators and electromagnetic induction', /\b(induc|a\.c\. generator|slip rings?|Lenz)/i],
    ['motors and magnetic force on a current', /\b(motor|commutator|force on (a|the) (wire|current|conductor)|left-hand)/i],
    ['magnetism and electromagnets', /\b(magnet|magnetic field|solenoid|relay|compass)/i],
    ['electrical safety', /\b(fuse|trip switch|circuit[- ]breaker|earth(ed|ing)? wire|earthed|double[- ]insulated|live wire|neutral wire|mains)/i],
    ['static electricity', /\b(electrostatic|static|electric field|positively charged|negatively charged|rubbed)/i],
    ['electrical energy and power', /\b(kW ?h|kilowatt|electrical power|electrical energy|cost)\b/i],
    ['circuits and components', /\b(series|parallel|thermistor|LDR|light-dependent|potential divider|variable resistor|diode|circuit)/i],
    ['current, voltage and resistance', /./],
  ]],
  5: ['Nuclear physics', [
    ['half-life', /half-?li(fe|ves)/i],
    ['uses and safety of radiation', /\b(safety|precaution|smoke (alarm|detector)|steril|tracer|thickness|diagnos|cancer|lead-lined|shield)/i],
    ['fission and fusion', /\b(fission|fusion)/i],
    ['alpha, beta and gamma emission', /\b(alpha|beta|gamma|[αβγ]|ioni[sz]ing|background radiation|count rate|decay)/i],
    ['the nuclear atom', /./],
  ]],
  6: ['Space physics', [
    ['the Universe', /\b(universe|redshift|big bang|hubble|galax|milky way|CMBR|cosmic microwave|light-years?)\b/i],
    ['stars', /\b(stars?|supernova|neutron star|black hole|red giant|white dwarf|protostar|nebula|main sequence)\b/i],
    ['Earth, Moon and the Solar System', /./],
  ]],
};

export const HINTS = {
  1: /\b(speed|velocity|accelerat|decelerat|force|weight|mass|gravitational|momentum|impulse|pressure|density|moment|pivot|centre of gravity|spring|extension|friction|kinetic energy|potential energy|work done|power|efficien|renewable|newton|resultant|vector|scalar)\w*/gi,
  2: /\b(temperature|thermal|heat|specific heat|kelvin|evaporat|boil|melt|condens|freez|expan|conduct(or|ion)|convect|radiat(e|or)|emitter|absorber|particles?|molecules?|gas|insulat|thermometer|Brownian)\w*/gi,
  3: /\b(waves?|wavelength|wavefront|frequency|amplitude|refract|reflect|diffract|lens|focal|mirror|prism|sound|ultrasound|light|ray|critical angle|optical|electromagnetic|infrared|ultraviolet|microwave|longitudinal|transverse|image)\w*/gi,
  4: /\b(current|voltage|resist|circuit|potential difference|p\.d\.|e\.m\.f|charge|electrons?|ammeter|voltmeter|battery|cell|lamp|fuse|magnet|solenoid|coil|transformer|motor|generator|thermistor|LDR|diode|relay|induc|electric field|ohm|coulomb)\w*/gi,
  5: /\b(nucle(us|i|ar|on|ons|ide|ides)|isotope|half-?li|alpha|beta|gamma|decay|radioactiv|background radiation|count rate|proton|neutron|fission|fusion|ioni[sz]|detector)\w*/gi,
  6: /\b(planets?|orbit|sun|moon|earth's axis|stars?|galax|universe|redshift|hubble|big bang|supernova|solar system|comet|asteroid|light-years?|milky way|CMBR|telescope|dwarf|neutron star|black hole|protostar)\w*/gi,
};

// Multiple-choice papers follow the syllabus order; question number → likely topic.
export const MCQ_ORDER = [[13, 1], [18, 2], [26, 3], [34, 4], [37, 5], [40, 6]];

// Extra points when a question clearly belongs to a topic.
export function strong(ch, text) {
  let score = 0;
  if (ch === 1 && /momentum|impulse|centre of gravity|renewable|density|(speed|distance)[–-]time graph/i.test(text)) score += 6;
  if (ch === 2 && /specific heat capacity|absolute zero|evaporat|convection|Brownian|thermal (expansion|conduct)/i.test(text)) score += 8;
  if (ch === 3 && /critical angle|refractive|converging lens|wavelength|sound wave|ultrasound|electromagnetic spectrum/i.test(text)) score += 8;
  if (ch === 4 && /transformer|electromagnet|solenoid|resistor|circuit|electric (motor|field)|a\.c\. generator/i.test(text)) score += 8;
  if (ch === 5 && /half-?li(fe|ves)|radioactive|nuclide|background radiation|α|β|isotope/i.test(text)) score += 10;
  if (ch === 6 && /galax|redshift|Hubble|supernova|Solar System|Milky Way|orbit(s|al|ing)? .*(Sun|planet|Earth|star)|(Sun|planet|Earth|star).* orbit/i.test(text)) score += 10;
  return score;
}
