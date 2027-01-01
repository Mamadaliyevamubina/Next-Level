// Cambridge IGCSE Biology 0610: papers, topics and the keyword rules that sort questions into topics.
// Used by build-chem-bank.mjs (node build-chem-bank.mjs … 0610). Its mark schemes are laid out like those of 9700.
export const CODE = '0610';
export const LEVEL = 'Cambridge IGCSE';
export const ID_PREFIX = 'bi-';
export const FIG_DIR = 'figures/biology';
export const OUT = (paper) => `data/biology-paper${paper}.json`;
export const PAPERS = {
  2: 'Multiple Choice (Extended)',
  4: 'Theory (Extended)',
};
export const MCQ = new Set([2]);
export const PRACTICAL = new Set();
export const PRACTICAL_TOPIC = 0;
export const chaptersFor = () => Object.keys(TOPICS).map(Number);

const t = (name, subs = []) => [name, [...subs, [name.toLowerCase(), /./]]];

// Topics of the 0610 syllabus (2023–2025 and 2026–2028).
export const TOPICS = {
  1: t('Characteristics and classification of living organisms', [['classification and keys', /classif|dichotomous|\bkey\b|kingdom|genus|binomial|vertebrate|arthropod|insect|arachnid|species/i], ['characteristics of living organisms', /characteristic|living|growth|sensitivity|movement/i]]),
  2: t('Organisation of the organism', [['magnification', /magnification|actual (size|length|width|diameter)/i], ['cell structure', /cell wall|nucleus|mitochondri|ribosome|chloroplast|vacuole|cytoplasm|plasmid|bacteri/i], ['specialised cells, tissues and organs', /tissue|organ\b|ciliated|root hair|palisade|neurone|red blood/i]]),
  3: t('Movement into and out of cells', [['osmosis', /osmosis|water potential|turgid|flaccid|plasmolys|turgor/i], ['active transport', /active transport/i], ['diffusion', /diffus/i]]),
  4: t('Biological molecules', [['food tests', /Benedict|biuret|iodine|emulsion|DCPIP|food test/i], ['structure of DNA', /DNA|base/i], ['carbohydrates, fats and proteins', /carbohydrate|protein|fat|lipid|starch|glucose|amino acid|glycogen|cellulose/i]]),
  5: t('Enzymes', [['effect of temperature and pH', /temperature|pH\b|denatur/i], ['enzyme action', /active site|substrate|complementary|catalyst/i]]),
  6: t('Plant nutrition', [['leaf structure', /palisade|mesophyll|cuticle|epidermis|stomata|guard cell|leaf/i], ['limiting factors', /limiting|light intensity|carbon dioxide concentration/i], ['mineral requirements', /nitrate|magnesium/i], ['photosynthesis', /photosynth|chlorophyll/i]]),
  7: t('Human nutrition', [['absorption', /absor|villi|villus|lacteal|small intestine/i], ['digestion', /digest|enzyme|amylase|protease|lipase|bile|stomach|trypsin|pepsin/i], ['teeth', /teeth|tooth|incisor|molar|enamel|chew/i], ['diet and deficiency diseases', /diet|vitamin|scurvy|rickets|iron|calcium|fibre|obes/i]]),
  8: t('Transport in plants', [['translocation', /phloem|translocation|source|sink/i], ['transpiration', /transpir|potometer|wilt|stomata|humidity/i], ['xylem and water uptake', /xylem|root hair|water/i]]),
  9: t('Transport in animals', [['the heart', /heart|atri|ventric|valve|coronary|pulse|septum/i], ['blood vessels', /arter|vein|capillar|lymph|tissue fluid/i], ['blood', /blood|platelet|plasma|clot|fibrin|haemoglobin/i]]),
  10: t('Diseases and immunity', [['immunity and vaccination', /vaccin|antibod|antigen|immun|memory cell|lymphocyte/i], ['cholera', /cholera/i], ['disease and its prevention', /pathogen|transmi|disease|hygien/i]]),
  11: t('Gas exchange in humans', [['breathing', /intercostal|diaphragm|ribs?\b|breath|thorax|inspir|expir|ventilat/i], ['gas exchange surfaces', /alveol|surface|trachea|bronch|cilia|goblet|mucus|cartilage/i]]),
  12: t('Respiration', [['anaerobic respiration', /anaerobic|lactic|oxygen debt|ethanol|yeast/i], ['aerobic respiration', /aerobic|respir/i]]),
  13: t('Excretion in humans', [['the kidney', /kidney|nephron|glomerul|filtrat|reabsor|collecting duct|loop of Henle|ureter|dialysis/i], ['urea and the liver', /urea|liver|deaminat|amino acid/i]]),
  14: t('Coordination and response', [['skin and temperature', /sweat gland|hair erector|\bskin\b/i], ['the eye', /\beye|retina|iris|pupil|lens|cornea|\brods?\b|\bcones?\b|accommodat|ciliary muscle|optic/i], ['hormones', /hormone|adrenaline|insulin|glucagon|endocrine|testosterone|oestrogen/i], ['homeostasis', /homeosta|negative feedback|thermoregul|blood glucose|diabet|sweat|vasodilat|vasoconstrict|body temperature/i], ['tropic responses', /auxin|tropi|phototrop|gravitrop/i], ['the nervous system and synapses', /nerv|neurone|synap|reflex|impulse/i]]),
  15: t('Drugs', [['antibiotic resistance', /resistan|MRSA/i], ['antibiotics', /antibiotic|penicillin/i]]),
  16: t('Reproduction', [['menstrual cycle and hormones', /menstrua|oestrogen|progesterone|FSH|LH\b|ovulat/i], ['sexually transmitted infections', /HIV|AIDS|STI|sexually transmitted/i], ['sexual reproduction in plants', /pollen|pollinat|flower|stamen|anther|stigma|petal|ovule|germinat|seed/i], ['sexual reproduction in humans', /sperm|ovum|ovary|ovaries|uterus|oviduct|placenta|fetus|embryo|umbilical|amnio|testes|fertilis|birth/i], ['asexual reproduction', /asexual/i]]),
  17: t('Inheritance', [['meiosis', /meiosis/i], ['mitosis', /mitosis|stem cell/i], ['protein synthesis', /mRNA|ribosome|protein synthesis|base sequence|expressed/i], ['monohybrid inheritance', /allele|genotype|phenotype|recessive|dominant|heterozyg|homozyg|pedigree|punnett|codominan|sex-linked|blood group/i], ['chromosomes, genes and proteins', /chromosome|gene|DNA|haploid|diploid/i]]),
  18: t('Variation and selection', [['adaptive features', /adapt|xerophyt|hydrophyt/i], ['natural and artificial selection', /natural selection|selective breeding|artificial selection|evol|antibiotic/i], ['variation and mutation', /variation|mutation|continuous|discontinuous|radiation/i]]),
  19: t('Organisms and their environment', [['nutrient cycles', /carbon cycle|nitrogen|nitrif|denitrif|decompos|nitrate/i], ['populations', /population|lag phase|sigmoid|exponential|stationary phase|limiting/i], ['food chains and energy flow', /food (chain|web)|trophic|producer|consumer|energy|pyramid|biomass|carnivore|herbivore/i]]),
  20: t('Human influences on ecosystems', [['food supply', /monoculture|fertiliser|insecticide|herbicide|livestock|intensive|machinery/i], ['pollution', /pollut|eutrophic|sewage|methane|greenhouse|plastic|acid rain|climate/i], ['habitat destruction', /deforest|habitat/i], ['conservation', /conserv|endanger|extinct|sustainab|captive|seed bank|quota|restock|recycl/i]]),
  21: t('Biotechnology and genetic modification', [['genetic modification', /genetic(ally)? modif|plasmid|restriction enzyme|ligase|recombinant|sticky end|insulin/i], ['biotechnology', /ferment|yeast|biofuel|ethanol|pectinase|lactase|biological washing|bread|penicillin|insulin|mycoprotein/i]]),
};

const re = (s) => new RegExp(`\\b(${s})\\w*`, 'gi');
export const HINTS = {
  1: re('classif|dichotomous|use the key|kingdom|genus|binomial|vertebrate|invertebrate|arthropod|insects?\\b|arachnid|crustacean|myriapod|mammal|amphibian|reptile|fern|monocotyledon|dicotyledon|prokaryot|protoctist|virus|characteristics? of (all )?living|common ancestor|scientific name'),
  2: re('magnification|cell wall|cell membrane|nucleus|cytoplasm|mitochondri|ribosome|chloroplast|vacuole|plasmid|bacterial cell|plant cell|animal cell|tissue|organ\\b|organ system|ciliated cell|root hair cell|palisade|micrometres?|photomicrograph|electron micrograph'),
  3: re('diffus|osmosis|water potential|active transport|turgid|flaccid|plasmolys|turgor|partially permeable|concentration gradient|protein carrier|carrier protein|dialysis tubing|visking|kinetic energy|potato'),
  4: re('carbohydrate|protein|lipid|fats?\\b|starch|glycogen|cellulose|glucose|amino acid|fatty acid|glycerol|Benedict|biuret|iodine|emulsion|DCPIP|reducing sugar|double helix|elements?'),
  5: re('enzyme|active site|substrate|denatur|catalys|catalase|optimum|enzyme.substrate|collision|amylase'),
  6: re('photosynth|chlorophyll|chloroplast|limiting factor|light intensity|palisade|mesophyll|cuticle|epidermis|stomata|guard cell|nitrate ions|magnesium|hydrogencarbonate|variegated|glasshouse|greenhouse|pondweed|aquatic plant|destarch|leaf'),
  7: re('digest|ingest|egest|alimentary|stomach|small intestine|large intestine|duodenum|ileum|colon|villi|villus|microvilli|lacteal|amylase|protease|pepsin|trypsin|lipase|maltase|bile|gall bladder|pancreas|salivary|oesophagus|teeth|tooth|incisor|molar|canine|balanced diet|vitamin|scurvy|rickets|calcium|iron|fibre|malnutrition|hydrochloric acid|absor|obes'),
  8: re('xylem|phloem|transpir|translocat|root hair|potometer|wilt|sucrose|stem|vascular bundle|source|sink|cohesion|humidity|wind speed|celery|lignin|water uptake'),
  9: re('heart|cardiac|atri|ventric|valve|arter|vein|capillar|blood|aorta|vena cava|pulmonary|coronary|septum|plasma|platelet|haemoglobin|fibrin|clot|lymph|tissue fluid|circulat|pulse|ECG|stent|hepatic|renal'),
  10: re('pathogen|disease|transmissible|vaccin|antibod|antigen|immun|lymphocyte|phagocyt|memory cell|cholera|mosquito|hygien|sanitation|infect|toxin|herd|malaria'),
  11: re('gas exchange|alveol|trachea|bronch|lung|intercostal|diaphragm|ribs?\\b|breath|thorax|larynx|cilia|goblet|mucus|inspired|expired|limewater|ventilation|cartilage|tidal'),
  12: re('respir|aerobic|anaerobic|lactic acid|oxygen debt|yeast|mitochondri|respirometer|ethanol|soda lime|exercise'),
  13: re('excret|kidney|nephron|glomerul|filtrat|reabsor|collecting duct|loop of Henle|ureter|urethra|bladder|urea|urine|deaminat|dialysis|renal|liver|assimilat'),
  14: re('nerv|neurone|synap|reflex|impulse|receptor|effector|neurotransmitter|eye|retina|iris|pupil|lens|cornea|rods?\\b|cones?\\b|fovea|accommodat|ciliary muscle|suspensory|optic nerve|hormone|adrenaline|insulin|glucagon|homeosta|negative feedback|blood glucose|diabet|sweat|vasodilat|vasoconstrict|auxin|tropi|phototrop|gravitrop|endocrine|spinal cord|hypothalamus|shiver|skin|stimul'),
  15: re('drugs?\\b|antibiotic|penicillin|MRSA|resistan'),
  16: re('asexual|sexual reproduction|gamete|fertilis|zygote|pollen|pollinat|flower|stamen|anther|filament|stigma|style|sepal|petal|ovule|germinat|seed|sperm|ovum|egg cell|ovary|ovaries|oviduct|uterus|cervix|vagina|testes|scrotum|prostate|placenta|fetus|foetus|embryo|umbilical|amnio|menstrua|oestrogen|progesterone|FSH|LH\\b|ovulat|HIV|AIDS|STI|pregnan|puberty|acrosome'),
  17: re('chromosome|allele|genes?\\b|genotype|phenotype|dominant|recessive|heterozyg|homozyg|pure.breeding|pedigree|punnett|genetic diagram|codominan|sex.linked|blood group|mitosis|meiosis|haploid|diploid|mRNA|base sequence|protein synthesis|stem cell|inherit|test cross|X chromosome|Y chromosome|daughter cell'),
  18: re('variation|mutation|continuous|discontinuous|adaptive feature|adapt|xerophyt|hydrophyt|natural selection|selective breeding|artificial selection|evol|survive|sickle.cell|ionising radiation|struggle|competition'),
  19: re('food chain|food web|trophic|producer|consumer|herbivore|carnivore|decompos|pyramid|biomass|ecosystem|community|population|nitrogen cycle|carbon cycle|water cycle|nitrif|denitrif|nitrogen.fix|lag phase|exponential|sigmoid|stationary phase|death phase|energy transfer|combustion|fossil fuel|quadrat|predator|prey|birth rate|death rate'),
  20: re('deforest|habitat|pollut|eutrophic|sewage|fertiliser|insecticide|herbicide|monoculture|livestock|intensive|methane|greenhouse gas|greenhouse effect|plastic|climate|biodiversity|conserv|endanger|extinct|sustainab|captive breeding|seed bank|quota|restock|recycl|overharvest|invasive|agricultural machinery|artificial insemination|IVF|fish stocks'),
  21: re('genetic(ally)? modif|genetic engineering|plasmid|restriction enzyme|ligase|recombinant|sticky end|biotechnolog|fermenter|biofuel|pectinase|lactase|biological washing|bread|mycoprotein|fruit juice|lactose|golden rice|transgenic'),
};

// The multiple-choice papers follow the syllabus order; question number → likely topic.
export const MCQ_ORDER = [[2, 1], [4, 2], [6, 3], [7, 4], [9, 5], [11, 6], [14, 7], [16, 8], [18, 9], [20, 10], [21, 11], [22, 12], [23, 13], [26, 14], [27, 15], [30, 16], [33, 17], [35, 18], [37, 19], [39, 20], [40, 21]];
// So the topic of a multiple-choice question is chosen together with its neighbours.
export const MCQ_IN_ORDER = true;

// Extra points when a question clearly belongs to a topic.
const STRONG = {
  1: /binomial|dichotomous|use the key|classification system|characteristics? of (all )?living|kingdoms?\b/i,
  2: /magnification|levels? of organisation/i,
  3: /osmosis|water potential|plasmolys|active transport|diffusion/i,
  4: /Benedict|biuret|emulsion test|DCPIP|food tests?/i,
  5: /active site|enzyme activity|optimum (pH|temperature)|enzyme-catalysed|action of enzymes/i,
  6: /photosynthesis|limiting factor|palisade|mesophyll/i,
  7: /digesti|villi\b|villus|scurvy|rickets|alimentary canal|balanced diet|bile\b/i,
  8: /transpiration|translocation|xylem|phloem|potometer/i,
  9: /atrium|ventricle|coronary|septum|platelet|blood vessels|circulatory|red blood cells/i,
  10: /pathogen|vaccin|antibod|cholera|phagocyt|active immunity|passive immunity|transmissible/i,
  11: /alveol|intercostal|diaphragm|gas exchange|trachea/i,
  12: /anaerobic respiration|aerobic respiration|oxygen debt|lactic acid/i,
  13: /kidney|nephron|glomerul|\burea\b|excretion|deamination/i,
  14: /synap|neurone|reflex|retina|\biris\b|accommodation|adrenaline|glucagon|diabetes|homeostasis|auxin|tropism|blood glucose concentration/i,
  15: /antibiotic|\bdrugs?\b/i,
  16: /pollen|pollination|stamen|menstrual|placenta|oviduct|\bsperm|asexual reproduction|sexually transmitted|progesterone|germination/i,
  17: /genotype|phenotype|heterozyg|homozyg|mitosis|meiosis|genetic diagram|pedigree|alleles?\b|sex-linked/i,
  18: /natural selection|selective breeding|continuous variation|xerophyt|hydrophyt|adaptive feature|artificial selection|mutation/i,
  19: /food (chain|web)|trophic|nitrogen cycle|carbon cycle|nitrifying|nitrogen fixation|denitrif|sigmoid|pyramid of/i,
  20: /deforestation|eutrophication|monoculture|conservation|endangered|sustainable|captive breeding|biodiversity|sewage/i,
  21: /genetic modification|genetically modified|restriction enzyme|recombinant|fermenter|biofuel|pectinase|lactase|biotechnology/i,
};
export const strong = (ch, text) => (STRONG[ch].test(text) ? 8 : 0);
