// AS & A Level Physics 9702 (Cambridge): papers, topics and the keyword rules that sort questions into topics.
// Used by build-chem-bank.mjs. Papers 1 and 2 test the AS topics 1–11 (syllabus 2022–2024 and 2025–2027).
// Its mark schemes give A, B, C and M marks: see physicsCriteria there. Final answers: phys-answers-9702.mjs.
export const CODE = '9702';
export const LEVEL = 'Cambridge International AS & A Level';
export const ID_PREFIX = 'ap-';
export const FIG_DIR = 'figures/physics-alevel';
export const OUT = (paper) => `data/physics-alevel-paper${paper}.json`;
export const PAPERS = {
  1: 'Multiple Choice (AS)',
  2: 'AS Level Structured Questions',
};
export const MCQ = new Set([1]);
export const PRACTICAL = new Set();
export const PRACTICAL_TOPIC = 0;
export const chaptersFor = () => Object.keys(TOPICS).map(Number);

export const TOPICS = {
  1: ['Physical quantities and units', [
    ['errors and uncertainties', /\b(uncertaint|precis|accura|systematic|random error|zero error|calliper|caliper|micrometer)/i],
    ['scalars and vectors', /\b(scalar|vector|resultant|component)/i],
    ['SI units', /\b(base units?|SI unit|units? of|homogeneous|derived unit|same units?)/i],
    ['physical quantities', /./],
  ]],
  2: ['Kinematics', [
    ['projectile motion', /\b(projectile|thrown|horizontal(ly)? (velocity|component)|vertical (velocity|component)|kicked|trajectory)/i],
    ['motion graphs', /\b(velocity[–-]time|displacement[–-]time|distance[–-]time|variation with time|gradient|area under)/i],
    ['free fall', /\b(free fall|falls?|dropped|released from rest)/i],
    ['equations of motion', /./],
  ]],
  3: ['Dynamics', [
    ['momentum and collisions', /\b(momentum|collision|collide|elastic(ally)?|impulse|explo)/i],
    ['terminal velocity and drag', /\b(terminal|drag|air resistance|viscous|resistive force)/i],
    ['mass and weight', /\bweight/i],
    ["Newton's laws of motion", /./],
  ]],
  4: ['Forces, density and pressure', [
    ['upthrust and pressure in fluids', /\b(upthrust|hydrostatic|pressure|floats?|floating|submerged|Archimedes)/i],
    ['moments and couples', /\b(moments?|torque|couple|pivot|hinge|uniform (beam|rod|plank))/i],
    ['density', /\bdensit/i],
    ['equilibrium of forces', /./],
  ]],
  5: ['Work, energy and power', [
    ['efficiency', /\befficien/i],
    ['power', /\bpower\b/i],
    ['kinetic and potential energy', /\b(kinetic energy|potential energy)/i],
    ['work done and energy conservation', /./],
  ]],
  6: ['Deformation of solids', [
    ['Young modulus', /\b(Young modulus|stress|strain)\b/i],
    ['elastic and plastic behaviour', /\b(plastic|elastic(ally)? (limit|deform)|elastic potential energy|strain energy|limit of proportionality)/i],
    ["springs and Hooke's law", /./],
  ]],
  7: ['Waves', [
    ['Doppler effect', /\b(Doppler|observed frequency|source of sound|siren|moving (towards|away))/i],
    ['polarisation', /\b(polari[sz]|Malus)/i],
    ['electromagnetic waves', /\b(electromagnetic|microwave|infrared|ultraviolet|X-rays?|radio wave|visible light|gamma)/i],
    ['intensity', /\bintensit/i],
    ['cathode-ray oscilloscope', /\b(oscilloscope|c\.r\.o|time-base)/i],
    ['longitudinal and transverse waves', /\b(longitudinal|transverse|compression|rarefaction)/i],
    ['wave speed, frequency and phase', /./],
  ]],
  8: ['Superposition', [
    ['stationary waves', /\b(stationary|standing wave|nodes?|antinodes?|fundamental)/i],
    ['diffraction grating', /\b(grating|order (maxim|diffraction)|lines per)/i],
    ['double-slit interference', /\b(double[- ]slit|fringes?|coheren|interference|two slits)/i],
    ['diffraction', /\bdiffract/i],
    ['superposition and path difference', /./],
  ]],
  9: ['Electricity', [
    ['I–V characteristics', /\b(I[–-]V|characteristic|diode|filament|thermistor|LDR|light-dependent|Ohm['’]s law)/i],
    ['resistivity', /\bresistivit/i],
    ['charge and drift velocity', /\b(drift|charge carriers?|number density|elementary charge|coulomb|quantis)/i],
    ['electrical power', /\b(power|energy)\b/i],
    ['current, potential difference and resistance', /./],
  ]],
  10: ['D.C. circuits', [
    ['e.m.f. and internal resistance', /\b(e\.m\.f|electromotive|internal resistance|terminal (p\.d|potential))/i],
    ['potential dividers and potentiometers', /\b(potential divider|potentiometer|galvanometer|null)/i],
    ["Kirchhoff's laws", /\bKirchhoff/i],
    ['resistors in series and parallel', /./],
  ]],
  11: ['Particle physics', [
    ['quarks, hadrons and leptons', /\b(quark|hadron|lepton|baryon|meson|strange|charm|fundamental particle)/i],
    ['alpha, beta and gamma radiation', /\b(alpha|beta|[αβγ]|neutrino|decay|radioactiv|emits?|emission)/i],
    ['the nuclear atom', /./],
  ]],
};

export const HINTS = {
  1: /\b(base units?|SI|units?|uncertaint(y|ies)|precis(e|ion)|accura(te|cy)|systematic|scalars?|vectors?|homogeneous|micrometer|calliper|percentage|estimate)\b/gi,
  2: /\b(velocity|displacement|accelerat(es?|ion|ing)|decelerat\w*|speed|projectile|thrown|falls?|free fall|time|distance|trajectory|horizontal|vertical)\b/gi,
  3: /\b(momentum|collision|collides?|force|newton['’]?s?|resultant|drag|air resistance|terminal|weight|elastic(ally)?|inelastic|mass)\b/gi,
  4: /\b(moments?|torque|couple|pivot|hinge|equilibrium|centre of gravity|upthrust|density|pressure|hydrostatic|liquid|beam|submerged|float\w*|tension)\b/gi,
  5: /\b(work done|energy|power|efficien\w*|kinetic|potential energy|gravitational|motor|engine|useful)\b/gi,
  6: /\b(spring|extension|stress|strain|young modulus|elastic|plastic|hooke|limit of proportionality|wire|compress\w*|load|spring constant)\b/gi,
  7: /\b(waves?|wavelength|frequency|amplitude|period|doppler|polari[sz]\w*|intensity|longitudinal|transverse|electromagnetic|sound|oscilloscope|phase|light)\b/gi,
  8: /\b(stationary|standing|nodes?|antinodes?|interference|diffract\w*|grating|slits?|fringes?|coheren\w*|superpos\w*|maxim(a|um)|minim(a|um)|path difference)\b/gi,
  9: /\b(current|charge|resistivity|resistance|potential difference|p\.d\.?|drift|charge carriers?|wire|filament|lamp|diode|thermistor|LDR|cross-section\w*|ohm)\b/gi,
  10: /\b(e\.m\.f\.?|internal resistance|battery|cell|circuit|potentiometer|potential divider|parallel|series|kirchhoff|voltmeter|ammeter|galvanometer|resistors?)\b/gi,
  11: /\b(nucle(us|i|ar|on|ons|ide|ides)|quarks?|hadrons?|leptons?|baryons?|mesons?|protons?|neutrons?|neutrino|antineutrino|alpha|beta|decay|isotopes?|α|β⁺|β⁻|positrons?|antiquarks?|radioactive)/gi,
};

// Multiple-choice papers follow the syllabus order; question number → likely topic.
export const MCQ_ORDER = [[3, 1], [7, 2], [10, 3], [14, 4], [17, 5], [20, 6], [25, 7], [29, 8], [33, 9], [37, 10], [40, 11]];

// Questions the keyword rules put in the wrong topic: read and set by hand.
export const TOPIC_FIXED = {
  'ap-m25-12-12': 1, 'ap-m25-12-34': 10, 'ap-m24-12-14': 4, 'ap-s23-11-18': 6, 'ap-s23-11-38': 11, 'ap-s23-12-8': 4, 'ap-s23-12-31': 10,
  'ap-s23-13-30': 9, 'ap-s23-13-31': 10, 'ap-s24-12-3': 3, 'ap-s24-12-21': 7, 'ap-s24-12-29': 9, 'ap-s24-12-30': 10, 'ap-s24-13-9': 3,
  'ap-s24-13-16': 5, 'ap-s24-13-30': 9, 'ap-s25-11-17': 5, 'ap-s25-11-19': 5, 'ap-s25-12-3': 1, 'ap-s25-12-13': 3, 'ap-s25-12-24': 8,
  'ap-s25-13-11': 3, 'ap-s25-13-16': 5, 'ap-w23-11-17': 5, 'ap-w23-13-2': 1, 'ap-w23-13-30': 9, 'ap-w24-11-14': 3, 'ap-w24-13-5': 4,
  'ap-w24-13-19': 5, 'ap-w25-11-4': 4, 'ap-w25-13-4': 4, 'ap-s23-11-4': 4, 'ap-m24-12-3': 1, 'ap-s24-13-3': 1,
  'ap-m23-12-17': 5, 'ap-m25-12-11': 4, 'ap-m25-12-15': 5, 'ap-s23-11-34': 10, 'ap-s23-12-17': 5, 'ap-s23-13-15': 5, 'ap-s23-13-21': 7,
  'ap-s24-11-16': 6, 'ap-s24-11-28': 7, 'ap-s24-12-7': 3, 'ap-s24-13-18': 5, 'ap-s25-11-15': 4, 'ap-s25-12-12': 3, 'ap-w23-12-5': 2,
  'ap-w24-11-16': 4, 'ap-w24-12-22': 6, 'ap-w25-11-12': 3, 'ap-w25-13-12': 3, 'ap-w25-11-15': 4, 'ap-w25-13-15': 4, 'ap-w25-12-11': 3,
  'ap-w25-12-15': 4,
};

// Extra points when a question clearly belongs to a topic.
export function strong(ch, text) {
  let s = 0;
  const has = (re) => re.test(text);
  if (ch === 1 && has(/SI base units?|uncertainty|which quantit(y|ies)|unit of|same units|homogeneous|systematic error|scalar quantit|vector quantit|order of magnitude|reasonable estimate/i)) s += 9;
  const wave = has(/\b(progressive|transverse|longitudinal|sound|water|plane) waves?|wavelength|oscilloscope|microphone|ripple tank/i);
  const energy = has(/work done|kinetic energy|potential energy|energy transfer|useful energy/i);
  if (ch === 2 && wave) s -= 9;
  if (ch === 2 && energy) s -= 4;
  if (ch === 7 && wave) s += 6;
  if (ch === 2 && has(/projectile|velocity[–-]time graph|displacement[–-]time graph|(uniform|constant) acceleration|air resistance (is|can be) (negligible|ignored)/i)) s += 5;
  if (ch === 3 && has(/momentum|collision|Newton['’]s|terminal velocity/i)) s += 8;
  if (ch === 4 && has(/moment of|torque|couple|upthrust|hydrostatic|centre of gravity|principle of moments|pressure/i)) s += 8;
  if (ch === 5 && has(/efficiency|work done|(output|input|useful) power|kinetic energy|gravitational potential energy/i)) s += 7;
  if (ch === 6 && has(/Young modulus|tensile|Hooke|spring constant|extension|elastic limit|strain|limit of proportionality/i)) s += 9;
  if (ch === 7 && has(/Doppler|polari[sz]|electromagnetic (wave|spectrum)|oscilloscope|progressive wave|longitudinal|observed frequency/i)) s += 9;
  if (ch === 8 && has(/stationary wave|diffraction|grating|double[- ]slit|fringe|coheren|antinode|interference/i)) s += 17;
  if (ch === 9 && has(/resistivity|drift (speed|velocity)|charge carriers|I[–-]V|filament|number density/i)) s += 9;
  if (ch === 10 && has(/e\.m\.f|internal resistance|potentiometer|potential divider|Kirchhoff|galvanometer/i)) s += 9;
  if (ch === 11 && has(/quark|lepton|hadron|nuclide|nucleus|nuclei|radioactive|neutrino|α-?particle|alpha[- ]particle|baryon|meson/i)) s += 14;
  return s;
}
