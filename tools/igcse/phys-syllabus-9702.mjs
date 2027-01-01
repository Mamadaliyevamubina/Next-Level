// AS & A Level Physics 9702 (Cambridge): papers, topics and the keyword rules that sort questions into topics.
// Used by build-chem-bank.mjs. Papers 1 and 2 test the AS topics 1–11, Paper 4 the A Level topics 12–25
// (syllabus 2022–2024 and 2025–2027).
// Its mark schemes give A, B, C and M marks: see physicsCriteria there. Final answers: phys-answers-9702.mjs.
export const CODE = '9702';
export const LEVEL = 'Cambridge International AS & A Level';
export const ID_PREFIX = 'ap-';
export const FIG_DIR = 'figures/physics-alevel';
export const OUT = (paper) => `data/physics-alevel-paper${paper}.json`;
export const PAPERS = {
  1: 'Multiple Choice (AS)',
  2: 'AS Level Structured Questions',
  4: 'A Level Structured Questions',
};
// In every sitting of 2023–2025 variant 43 is the same paper as 41, so its questions are not added twice.
export const SAME_PAPER = new Set(['43']);
export const MCQ = new Set([1]);
export const PRACTICAL = new Set();
export const PRACTICAL_TOPIC = 0;
export const chaptersFor = (paper) => Object.keys(TOPICS).map(Number).filter((n) => (paper === 4 ? n > 11 : n < 12));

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
  12: ['Motion in a circle', [
    ['centripetal force and acceleration', /\b(centripetal|resultant force|friction|tension|contact force)/i],
    ['angular displacement and angular speed', /./],
  ]],
  13: ['Gravitational fields', [
    ['gravitational potential and potential energy', /\bpotential\b/i],
    ['orbits and satellites', /\b(orbit|satellite|geostationary|period)/i],
    ["Newton's law of gravitation", /\b(law of gravitation|gravitational force|point mass)/i],
    ['gravitational field strength', /./],
  ]],
  14: ['Temperature', [
    ['specific heat capacity and latent heat', /\b(specific heat|latent heat|heat capacity|melt|boil|vapori[sz]|ice|heater)/i],
    ['thermometers and temperature scales', /\b(thermometer|thermocouple|kelvin|thermodynamic temperature|absolute zero|celsius)/i],
    ['thermal equilibrium', /./],
  ]],
  15: ['Ideal gases', [
    ['kinetic theory of gases', /\b(root[- ]mean[- ]square|r\.m\.s|mean[- ]square|molecules?|kinetic (theory|energy)|collisions?)/i],
    ['amount of substance', /\b(mol|moles|amount of (substance|gas)|avogadro)/i],
    ['equation of state', /./],
  ]],
  16: ['Thermodynamics', [
    ['first law of thermodynamics', /\b(first law|work done|expan|compress|heating|cycle|constant (volume|pressure))/i],
    ['internal energy', /./],
  ]],
  17: ['Oscillations', [
    ['damping and resonance', /\b(damp|resonan|forced oscillation|driv(er|ing) frequency|natural frequency)/i],
    ['energy in simple harmonic motion', /\benerg/i],
    ['simple harmonic motion', /./],
  ]],
  18: ['Electric fields', [
    ['electric potential and potential energy', /\bpotential\b/i],
    ['uniform electric fields', /\b(uniform|parallel plates?|between the plates)/i],
    ["Coulomb's law and point charges", /\b(Coulomb|point charge|isolated|sphere)/i],
    ['electric field strength', /./],
  ]],
  19: ['Capacitance', [
    ['discharging a capacitor', /\b(discharg|time constant|exponential|resistor)/i],
    ['energy stored in a capacitor', /\benergy/i],
    ['capacitors in series and parallel', /\b(series|parallel|combin|total capacitance)/i],
    ['capacitance', /./],
  ]],
  20: ['Magnetic fields', [
    ['electromagnetic induction', /\b(induc|flux linkage|Faraday|Lenz|e\.m\.f)/i],
    ['Hall effect', /\bHall\b/i],
    ['force on a moving charge', /\b(moving charge|electrons?|protons?|ions?|particles?|velocity selector|charge carriers?)/i],
    ['force on a current-carrying conductor', /\b(wire|conductor|current|balance)/i],
    ['magnetic fields and flux', /./],
  ]],
  21: ['Alternating currents', [
    ['rectification and smoothing', /\b(rectif|diode|smooth|bridge|ripple)/i],
    ['r.m.s. values and power', /\b(r\.m\.s|root[- ]mean|mean power|peak|power)/i],
    ['characteristics of alternating currents', /./],
  ]],
  22: ['Quantum physics', [
    ['photoelectric effect', /\b(photoelectric|photoelectrons?|work function|threshold|stopping|emission of electrons)/i],
    ['energy levels and line spectra', /\b(energy levels?|line spectr|spectral|emission spectr|absorption spectr|transition)/i],
    ['wave-particle duality', /\b(de Broglie|electron diffraction|wave[- ]particle|duality|diffract)/i],
    ['energy and momentum of a photon', /./],
  ]],
  23: ['Nuclear physics', [
    ['radioactive decay', /\b(half[- ]life|activity|decay constant|decays?|random|spontaneous|count rate)/i],
    ['mass defect and nuclear binding energy', /./],
  ]],
  24: ['Medical physics', [
    ['PET scanning', /\b(PET|positron|annihilat|tracer)/i],
    ['ultrasound', /\b(ultrasound|ultrasonic|piezo|acoustic impedance|transducer|intensity reflection)/i],
    ['X-rays', /./],
  ]],
  25: ['Astronomy and cosmology', [
    ["Hubble's law and the Big Bang", /\b(Hubble|redshift|red[- ]shift|Big Bang|receding|recession|expand)/i],
    ['stellar radii', /\b(Wien|Stefan|radius|surface temperature|black[- ]body)/i],
    ['standard candles', /./],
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
  12: /\b(circular|centripetal|angular (speed|velocity|displacement)|radians?|rotat\w*|turntable|circle|revolutions?)\b/gi,
  13: /\b(gravitation\w*|gravity|planets?|orbits?|orbital|satellites?|moons?|geostationary|point mass|Earth)\b/gi,
  14: /\b(temperature|thermometers?|thermocouple|thermistor|thermal (energy|equilibrium)|specific (heat|latent)\w*|latent|heat capacity|melting|boiling|vapori[sz]ation|fusion of ice|kelvin|absolute zero|ice)\b/gi,
  15: /\b(ideal gas|gas|gases|molecules?|mol|moles|pressure|volume|r\.m\.s\. speed|mean[- ]square|kinetic theory|Boltzmann)\b/gi,
  16: /\b(internal energy|first law of thermodynamics|work done on|thermodynamics|expansion|expands?|compress\w*|heating|isothermal)\b/gi,
  17: /\b(oscillat\w*|simple harmonic|s\.h\.m\.?|amplitude|angular frequency|damp\w*|resonan\w*|pendulum|equilibrium position|displacement|spring)\b/gi,
  18: /\b(electric (field|potential|force)\w*|point charges?|coulomb['’]?s?|charged (sphere|particle)s?|field lines|parallel plates|isolated|sphere)\b/gi,
  19: /\b(capacitors?|capacitance|farad|discharg\w*|time constant|plates)\b/gi,
  20: /\b(magnetic|flux( density| linkage)?|solenoid|coils?|tesla|Hall|induced|Faraday['’]?s?|Lenz['’]?s?|magnets?|electromagnet\w*)\b/gi,
  21: /\b(alternating|r\.m\.s\.|root-mean-square|rectif\w*|diodes?|smoothing|peak|sinusoidal|mean power|a\.c\.)\b/gi,
  22: /\b(photons?|photoelectric|photoelectrons?|work function|threshold|energy levels?|line spectrum|spectral|spectra|de Broglie|quantum|Planck|electronvolts?|wavelength|particulate)\b/gi,
  23: /\b(binding energy|mass defect|nucleon number|fission|fusion|nuclear|nucle(us|i|ide)|radioactive|decay constant|half-life|activity|isotopes?|decays?)\b/gi,
  24: /\b(ultrasound|X-rays?|PET|positrons?|tracer|scan\w*|acoustic impedance|attenuation|piezo\w*|tomography|CT|contrast|annihilat\w*|gamma)\b/gi,
  25: /\b(stars?|galax(y|ies)|luminosity|Hubble['’]?s?|redshift|Wien['’]?s?|Stefan|Big Bang|standard candles?|radiant flux|universe|observable)\b/gi,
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
  // Paper 4
  'ap-m23-42-2bii': 16,
  'ap-m24-42-2a': 16, 'ap-m24-42-2bi': 16, 'ap-m24-42-9aii': 24,
  'ap-m25-42-3bi': 16, 'ap-m25-42-10bii': 25,
  'ap-s23-41-1cii': 18, 'ap-s23-41-2a': 12, 'ap-s23-41-2bi': 12, 'ap-s23-41-2bii': 12, 'ap-s23-41-2biii': 12,
  'ap-s23-42-3bi': 16,
  'ap-s24-41-3c': 15, 'ap-s24-41-3biii': 16, 'ap-s24-41-5biii': 18,
  'ap-s24-42-1cii': 12, 'ap-s24-42-8ai': 22, 'ap-s24-42-8aii': 22,
  'ap-s25-41-2bi': 18, 'ap-s25-41-2bii': 18, 'ap-s25-41-2di': 18, 'ap-s25-41-2dii': 18, 'ap-s25-41-2ci': 12, 'ap-s25-41-2cii': 12, 'ap-s25-41-7cii': 20, 'ap-s25-41-8c': 22, 'ap-s25-41-8di': 24, 'ap-s25-41-8dii': 24, 'ap-s25-41-8diii': 24, 'ap-s25-41-8div': 24, 'ap-s25-41-8dv': 24,
  'ap-s25-42-3bi': 14, 'ap-s25-42-6a': 18, 'ap-s25-42-6bi': 18, 'ap-s25-42-6bii': 18, 'ap-s25-42-6ci': 24, 'ap-s25-42-6cii': 24, 'ap-s25-42-6ciii': 24,
  'ap-w23-41-2a': 14, 'ap-w23-41-2biv': 14, 'ap-w23-41-2bi': 16, 'ap-w23-41-2bii': 16, 'ap-w23-41-2biii': 16,
  'ap-w23-42-5ci': 18, 'ap-w23-42-5ciii': 18,
  'ap-w24-42-2ci': 13, 'ap-w24-42-2cii': 13,
  'ap-w25-41-1dii': 17, 'ap-w25-41-1diii': 17, 'ap-w25-41-1e': 17, 'ap-w25-41-2bii': 16,
  'ap-w25-42-4ci': 16, 'ap-w25-42-4cii': 16, 'ap-w25-42-4d': 16, 'ap-w25-42-6biii': 18, 'ap-w25-42-1bii': 12, 'ap-w25-42-1biii': 12,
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
  if (ch > 11) return strongA2(ch, text);
  if (ch === 11 && has(/quark|lepton|hadron|nuclide|nucleus|nuclei|radioactive|neutrino|α-?particle|alpha[- ]particle|baryon|meson/i)) s += 14;
  return s;
}

// The same for the A Level topics 12–25 (Paper 4).
function strongA2(ch, text) {
  const RULES = {
    12: [[/centripetal|circular (path|motion)|angular (speed|velocity)|radian/i, 7]],
    13: [[/gravitational (field|potential|force)|Newton['’]s law of gravitation|geostationary/i, 11], [/satellite|orbit/i, 5]],
    14: [[/specific (heat|latent)|thermometer|thermocouple|absolute zero|thermal equilibrium|thermodynamic temperature/i, 9]],
    15: [[/ideal gas|pV ?=|root-mean-square speed|r\.m\.s\. speed|kinetic theory/i, 9]],
    16: [[/internal energy|first law of thermodynamics/i, 11]],
    17: [[/simple harmonic|oscillat|damp|resonan/i, 12]],
    18: [[/electric (field|potential)|Coulomb['’]s law|point charge/i, 10]],
    19: [[/capacit|time constant/i, 14]],
    20: [[/magnetic (field|flux)|flux (density|linkage)|Hall (voltage|probe)|Faraday|Lenz/i, 13]],
    21: [[/alternating|rectif|root-mean-square (current|voltage|potential)|r\.m\.s\. (current|voltage|potential|value)|smoothing/i, 14]],
    22: [[/photoelectric|photon|work function|energy level|de Broglie|line spectrum/i, 13]],
    23: [[/binding energy|mass defect|half-life|decay constant|radioactive decay|fission|activity of/i, 12]],
    24: [[/ultrasound|X-ray|PET scan|positron emission|tracer|acoustic impedance|tomography/i, 18]],
    25: [[/luminosity|Hubble|redshift|Wien['’]s|Stefan|Big Bang|standard candle|galax/i, 16]],
  };
  return RULES[ch].reduce((s, [re, n]) => s + (re.test(text) ? n : 0), 0);
}
