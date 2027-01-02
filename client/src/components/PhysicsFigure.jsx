// The drawings in the notes of the AS Physics group. A note asks for one by name: ![What it shows](figure-slope).
// Drawn with the colours of the page, so they are right in light and dark mode.
const INK = 'var(--ink)';
const SOFT = 'var(--ink2)';
const MAIN = 'var(--accent)';
const RED = 'var(--bad)';
const GREEN = 'var(--ok)';
const AXIS = 'var(--line-strong)';

// size 14 text; `a` is the anchor
const T = ({ x, y, c = INK, a = 'start', b = false, children }) => <text x={x} y={y} fill={c} textAnchor={a} fontWeight={b ? 600 : 400}>{children}</text>;
const L = ({ d, c = INK, w = 2, dash, fill = 'none' }) => <path d={d} stroke={c} strokeWidth={w} strokeDasharray={dash} fill={fill} strokeLinecap="round" strokeLinejoin="round" />;
function Arrow({ x1, y1, x2, y2, c = INK, w = 2, both = false }) {
  const t = Math.atan2(y2 - y1, x2 - x1);
  const head = (x, y, k) => `M${x - k * 9 * Math.cos(t - 0.45)},${y - k * 9 * Math.sin(t - 0.45)} L${x},${y} L${x - k * 9 * Math.cos(t + 0.45)},${y - k * 9 * Math.sin(t + 0.45)}`;
  return <><L d={`M${x1},${y1} L${x2},${y2} ${head(x2, y2, 1)}${both ? ` ${head(x1, y1, -1)}` : ''}`} c={c} w={w} /></>;
}
// Two axes that meet at x, y.
const Axes = ({ x, y, w, h, across, up }) => (
  <><Arrow x1={x} y1={y} x2={x + w} y2={y} c={AXIS} w={1.6} /><Arrow x1={x} y1={y} x2={x} y2={y - h} c={AXIS} w={1.6} />
    <T x={x + w} y={y + 18} c={SOFT} a="end">{across}</T><T x={x + 8} y={y - h + 8} c={SOFT}>{up}</T></>
);
const sine = (x, y, w, a, waves, shift = 0) => Array.from({ length: 81 }, (_, i) => `${i ? 'L' : 'M'}${(x + (w * i) / 80).toFixed(1)},${(y - a * Math.sin(2 * Math.PI * (waves * i / 80 + shift))).toFixed(1)}`).join(' ');
const Dots = ({ at, c = INK, r = 4 }) => at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={c} />);

const FIGURES = {
  target: () => [['Accurate and precise', 80, [[-5, 3], [4, -4], [2, 6], [-3, -5]]], ['Precise, not accurate', 240, [[27, -24], [33, -20], [29, -30], [35, -27]]], ['Accurate, not precise', 400, [[-30, 8], [22, 26], [6, -33], [5, 4]]]].map(([name, x, dots]) => (
    <g key={name}>{[46, 30, 14].map((r) => <circle key={r} cx={x} cy={70} r={r} fill="none" stroke={AXIS} strokeWidth="1.6" />)}<Dots at={dots.map(([a, b]) => [x + a, 70 + b])} c={MAIN} r={5} /><T x={x} y={145} a="middle">{name}</T></g>)),
  components: () => <>
    <L d="M90,170 L330,170 L330,50" c={AXIS} dash="5 5" /><Arrow x1={90} y1={170} x2={330} y2={50} c={MAIN} w={3} /><Arrow x1={90} y1={170} x2={330} y2={170} w={2.5} /><Arrow x1={330} y1={170} x2={330} y2={50} w={2.5} />
    <L d="M140,170 A50,50 0 0 0 135,147" /><T x={148} y={162}>θ</T><T x={196} y={96} c={MAIN} a="end" b>F</T><T x={210} y={192} a="middle">F cos θ</T><T x={342} y={116}>F sin θ</T></>,
  'velocity-time': () => <>
    <path d="M70,170 L170,60 L330,60 L330,170 Z" fill={MAIN} opacity=".14" /><Axes x={70} y={170} w={330} h={145} across="time" up="velocity" />
    <L d="M70,170 L170,60 L330,60" c={MAIN} w={3} /><T x={182} y={130}>area = displacement</T>
    <L d="M95,142 L145,142 L145,88" c={RED} dash="4 4" /><T x={178} y={48} c={RED}>gradient = acceleration</T></>,
  'free-fall': () => <>
    <Axes x={60} y={100} w={360} h={85} across="time" up="velocity" /><L d="M60,35 L190,165" c={MAIN} w={3} /><L d="M190,165 L190,45 L310,165" c={MAIN} w={3} />
    <Dots at={[[125, 100]]} c={RED} r={5} /><T x={290} y={42} c={RED}>red: the top, v = 0,</T><T x={290} y={60} c={RED}>but a is still −9.81</T><T x={322} y={150}>parallel lines:</T><T x={322} y={168}>gradient −9.81</T><L d="M60,100 L60,172" c={AXIS} w={1.6} /><T x={200} y={180} c={SOFT}>bounce</T></>,
  projectile: () => <>
    <L d="M50,170 L430,170" c={AXIS} w={1.6} /><L d={Array.from({ length: 41 }, (_, i) => { const u = i / 40; return `${i ? 'L' : 'M'}${60 + 340 * u},${(170 - 480 * u * (1 - u)).toFixed(1)}`; }).join(' ')} c={MAIN} w={2.5} dash="6 5" />
    {[[60, 170, 46], [145, 80, 23], [230, 50, 0], [315, 80, -23]].map(([x, y, v]) => <g key={x}><Arrow x1={x} y1={y} x2={x + 50} y2={y} c={GREEN} />{v !== 0 && <Arrow x1={x} y1={y} x2={x} y2={y - v} c={RED} />}<Dots at={[[x, y]]} /></g>)}
    <T x={230} y={36} a="middle">top: only u cos θ is left</T><T x={120} y={162} c={GREEN}>horizontal part: always the same</T><T x={336} y={60} c={RED}>vertical part: changes</T></>,
  terminal: () => <>
    <Axes x={60} y={170} w={360} h={145} across="time" up="velocity" /><L d={Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${60 + i * 5.4},${(170 - 110 * (1 - Math.exp(-i / 11))).toFixed(1)}`).join(' ')} c={MAIN} w={3} />
    <L d="M60,60 L400,60" c={AXIS} dash="5 5" w={1.6} /><T x={398} y={50} a="end">terminal velocity: drag = weight, a = 0</T><L d="M60,170 L114,70" c={RED} dash="4 4" /><T x={120} y={148} c={RED}>start: no drag, gradient 9.81</T></>,
  'collision-2d': () => <>
    <L d="M30,100 L430,100" c={AXIS} dash="5 5" w={1.4} /><circle cx={60} cy={100} r={13} fill={MAIN} /><Arrow x1={80} y1={100} x2={170} y2={100} w={3} /><T x={125} y={88} a="middle">p before</T>
    <circle cx={210} cy={100} r={13} fill="none" stroke={INK} strokeWidth="2" /><Arrow x1={230} y1={92} x2={330} y2={40} c={GREEN} w={3} /><Arrow x1={230} y1={108} x2={300} y2={160} c={RED} w={3} />
    <L d="M330,40 L330,98" c={GREEN} dash="4 4" /><L d="M300,160 L300,102" c={RED} dash="4 4" /><T x={336} y={74} c={GREEN}>these two are equal</T><T x={308} y={140} c={RED}>and opposite</T><T x={60} y={135} a="middle" c={SOFT}>moving</T><T x={210} y={135} a="middle" c={SOFT}>at rest</T></>,
  moment: () => <>
    <L d="M60,120 L240,120" w={7} c={AXIS} /><L d="M60,120 L50,140 L70,140 Z" fill={INK} /><Arrow x1={240} y1={120} x2={190} y2={34} c={MAIN} w={3} /><L d="M240,120 L272,175" c={MAIN} dash="5 5" w={1.5} />
    <L d="M60,120 L106,93" c="transparent" /><L d="M60,120 L195,42.5" c={RED} dash="5 4" /><T x={92} y={72} c={RED} a="middle">d = L sin θ</T><T x={205} y={34} c={MAIN} b>F</T><T x={150} y={140} a="middle">L</T><T x={205} y={112}>θ</T><T x={150} y={192} a="middle" c={SOFT}>Moment = F × d</T>
    <circle cx={370} cy={100} r={44} fill="none" stroke={AXIS} strokeWidth="5" /><Arrow x1={326} y1={100} x2={326} y2={42} c={MAIN} w={3} /><Arrow x1={414} y1={100} x2={414} y2={158} c={MAIN} w={3} /><T x={318} y={52} a="end" c={MAIN} b>F</T><T x={422} y={156} c={MAIN} b>F</T>
    <Arrow x1={328} y1={100} x2={412} y2={100} both c={RED} w={1.6} /><T x={370} y={92} a="middle" c={RED}>d</T><T x={370} y={192} a="middle" c={SOFT}>Couple: torque = one F × d</T></>,
  triangle: () => <>
    <L d="M60,30 L130,90 L200,30" /><L d="M100,90 h60 v40 h-60 Z" /><Arrow x1={130} y1={90} x2={86} y2={52} c={GREEN} w={3} /><Arrow x1={130} y1={90} x2={174} y2={52} c={MAIN} w={3} /><Arrow x1={130} y1={130} x2={130} y2={175} c={RED} w={3} /><T x={140} y={172} c={RED}>W</T><T x={72} y={70} c={GREEN}>T</T><T x={182} y={70} c={MAIN}>T</T>
    <Arrow x1={330} y1={40} x2={330} y2={160} c={RED} w={3} /><Arrow x1={330} y1={160} x2={400} y2={100} c={MAIN} w={3} /><Arrow x1={400} y1={100} x2={330} y2={40} c={GREEN} w={3} /><T x={320} y={105} a="end" c={RED}>W</T><T x={374} y={142} c={MAIN}>T</T><T x={374} y={64} c={GREEN}>T</T><T x={345} y={188} a="middle" c={SOFT}>arrows one way round</T></>,
  upthrust: () => <>
    <path d="M40,50 H470 V190 H40 Z" fill={MAIN} opacity=".12" /><L d="M40,50 H470" c={MAIN} /><path d="M180,85 h90 v65 h-90 Z" fill="var(--surface)" stroke={INK} strokeWidth="2" />
    {[195, 225, 255].map((x) => <g key={x}><Arrow x1={x} y1={62} x2={x} y2={83} c={SOFT} /><Arrow x1={x} y1={186} x2={x} y2={152} c={RED} w={3} /></g>)}
    <T x={282} y={80}>small pressure on the top</T><T x={282} y={172} c={RED}>larger pressure below</T><Arrow x1={110} y1={50} x2={110} y2={150} both c={SOFT} w={1.5} /><T x={102} y={104} a="end">Δh</T><T x={225} y={122} a="middle" b>V</T></>,
  springs: () => {
    const coil = (x, y, h) => `M${x},${y} v8 ${Array.from({ length: 6 }, (_, i) => `L${x + (i % 2 ? -9 : 9)},${(y + 8 + ((i + 0.5) * (h - 16)) / 6).toFixed(1)}`).join(' ')} L${x},${y + h - 8} v8`;
    return <><L d="M60,20 h80 M270,20 h110" w={4} c={AXIS} /><L d={coil(100, 20, 62)} c={MAIN} /><L d={coil(100, 82, 62)} c={MAIN} /><Arrow x1={100} y1={144} x2={100} y2={172} c={RED} w={3} /><T x={112} y={170} c={RED}>F</T><T x={122} y={88}>each carries F</T>
      <L d={coil(295, 20, 62)} c={MAIN} /><L d={coil(355, 20, 62)} c={MAIN} /><L d="M285,82 h80" w={4} /><Arrow x1={325} y1={82} x2={325} y2={112} c={RED} w={3} /><T x={337} y={110} c={RED}>F</T><T x={376} y={58}>each ½F</T><T x={100} y={194} a="middle" c={SOFT}>series: k/2</T><T x={325} y={194} a="middle" c={SOFT}>parallel: 2k</T></>;
  },
  wire: () => <>
    <L d="M40,120 H350" c={AXIS} w={5} /><path d="M50,92 h28 v26 h-28 Z" fill={AXIS} /><L d="M78,104 H352" c={MAIN} w={2} /><circle cx={360} cy={114} r={11} fill="none" stroke={INK} strokeWidth="2" /><L d="M371,114 V156" c={MAIN} /><path d="M358,156 h26 v22 h-26 Z" fill={RED} /><T x={392} y={172} c={RED}>load</T>
    <L d="M280,92 V116" c={RED} w={3} /><T x={280} y={84} a="middle" c={RED}>marker on a scale</T><Arrow x1={79} y1={140} x2={279} y2={140} both c={SOFT} w={1.5} /><T x={180} y={158} a="middle">original length L</T><T x={64} y={84} a="middle">clamp</T><T x={170} y={97} a="middle" c={SOFT}>long, thin wire</T></>,
  stretching: () => <>
    <path d="M70,170 L170,62 Q200,36 410,28 L279,170 Z" fill={RED} opacity=".14" /><Axes x={70} y={170} w={350} h={150} across="extension" up="force" />
    <L d="M70,170 L170,62 Q200,36 410,28" c={MAIN} w={3} /><L d="M410,28 L279,170" c={RED} dash="6 5" /><Dots at={[[170, 62], [189, 52]]} /><T x={180} y={94}>limit of proportionality</T><T x={200} y={70}>elastic limit</T><T x={334} y={134} c={RED}>taking the load off</T><T x={279} y={190} a="middle" c={SOFT}>stays longer</T><T x={190} y={146} a="middle" c={RED}>heat</T></>,
  'two-graphs': () => <>
    <L d="M30,90 H220 M260,90 H450" c={AXIS} w={1.6} /><L d={sine(30, 90, 190, 42, 1.5)} c={MAIN} w={3} /><L d={sine(260, 90, 190, 42, 1.5)} c={GREEN} w={3} />
    <Arrow x1={62} y1={34} x2={188} y2={34} both w={1.6} /><T x={125} y={26} a="middle">wavelength λ</T><Arrow x1={292} y1={34} x2={418} y2={34} both w={1.6} /><T x={355} y={26} a="middle">period T</T><Arrow x1={61} y1={90} x2={61} y2={50} c={RED} w={1.6} both /><T x={68} y={84} c={RED}>A</T><T x={125} y={160} a="middle" c={SOFT}>across: distance (the whole wave)</T><T x={355} y={160} a="middle" c={SOFT}>across: time (one point)</T></>,
  longitudinal: () => <>
    {Array.from({ length: 48 }, (_, i) => { const u = i / 47; const x = 40 + 380 * u + 17 * Math.sin(2 * Math.PI * 3 * u); return <L key={i} d={`M${x.toFixed(1)},50 V110`} c={MAIN} />; })}
    {[103, 230, 357].map((x) => <T key={x} x={x} y={40} a="middle">compression</T>)}{[166, 293].map((x) => <T key={x} x={x} y={130} a="middle" c={SOFT}>rarefaction</T>)}<Arrow x1={103} y1={150} x2={230} y2={150} both w={1.6} /><T x={166} y={170} a="middle">one wavelength</T><Arrow x1={330} y1={160} x2={420} y2={160} c={RED} /><T x={375} y={182} a="middle" c={RED}>energy</T></>,
  doppler: () => <>
    {[0, 1, 2, 3].map((i) => <circle key={i} cx={250 - i * 16} cy={95} r={12 + i * 24} fill="none" stroke={MAIN} strokeWidth="2" />)}<Dots at={[[250, 95]]} c={RED} r={6} /><Arrow x1={258} y1={95} x2={298} y2={95} c={RED} w={3} />
    <T x={345} y={80}>close together:</T><T x={345} y={100} b>higher f</T><T x={105} y={80} a="end">far apart:</T><T x={105} y={100} a="end" b>lower f</T></>,
  malus: () => <>
    {[[120, 0, '0°'], [250, 30, '30°'], [380, 90, '90°']].map(([x, deg, name]) => { const s = Math.sin((deg * Math.PI) / 180) * 34; const c = Math.cos((deg * Math.PI) / 180) * 34; return <g key={x}><ellipse cx={x} cy={80} rx={44} ry={44} fill="none" stroke={AXIS} strokeWidth="2" /><Arrow x1={x - s} y1={80 + c} x2={x + s} y2={80 - c} both c={MAIN} w={3} /><T x={x} y={145} a="middle">filter at {name}</T></g>; })}
    <Arrow x1={20} y1={80} x2={70} y2={80} /><Arrow x1={168} y1={80} x2={202} y2={80} /><Arrow x1={298} y1={80} x2={332} y2={80} /><T x={45} y={70} a="middle">I₀</T><T x={185} y={66} a="middle">I₀</T><T x={315} y={66} a="middle">¾ I₀</T><T x={470} y={176} a="end" c={RED}>after the last one: 0.75 I₀ × cos² 60° = 0.19 I₀</T></>,
  stationary: () => <>
    {[[1, 30, '2L'], [2, 90, 'L'], [3, 150, '⅔L']].map(([n, y, name]) => <g key={n}><L d={sine(30, y, 180, 20, n / 2)} c={MAIN} w={2.5} /><L d={sine(30, y, 180, 20, n / 2, 0.5)} c={MAIN} dash="5 5" w={1.5} /><Dots at={Array.from({ length: n + 1 }, (_, i) => [30 + (180 * i) / n, y])} c={RED} /><T x={222} y={y + 5}>λ = {name}</T></g>)}
    {[[0.25, 40, '4L'], [0.75, 120, '4L/3']].map(([w, y, name]) => <g key={name}><L d={`M420,${y - 24} H300 V${y + 24} H420`} /><L d={sine(300, y, 118, 19, w)} c={MAIN} w={2.5} /><L d={sine(300, y, 118, 19, w, 0.5)} c={MAIN} dash="5 5" w={1.5} /><Dots at={w > 0.5 ? [[300, y], [378.7, y]] : [[300, y]]} c={RED} /><T x={428} y={y + 5}>{name}</T></g>)}
    <T x={120} y={194} a="middle" c={SOFT}>string, length L (red: nodes)</T><T x={360} y={170} a="middle" c={SOFT}>pipe closed at one end</T></>,
  'double-slit': () => <>
    <Arrow x1={20} y1={100} x2={75} y2={100} c={MAIN} w={3} /><T x={46} y={88} a="middle">laser</T><L d="M95,30 V80 M95,88 V112 M95,120 V170" w={4} /><L d="M370,20 V180" c={AXIS} w={4} /><L d="M95,84 L370,64 M95,116 L370,64" c={MAIN} w={1.6} />
    {[28, 64, 100, 136, 172].map((y) => <L key={y} d={`M376,${y} h16`} c={MAIN} w={8} />)}<Arrow x1={408} y1={64} x2={408} y2={100} both c={RED} w={1.6} /><T x={416} y={87} c={RED}>x</T><Arrow x1={84} y1={84} x2={84} y2={116} both c={RED} w={1.5} /><T x={74} y={120} a="end" c={RED}>a</T><Arrow x1={99} y1={160} x2={366} y2={160} both w={1.5} c={SOFT} /><T x={232} y={178} a="middle">D</T><T x={232} y={132} a="middle">λ = ax/D</T></>,
  grating: () => <>
    <Arrow x1={20} y1={100} x2={90} y2={100} c={MAIN} w={3} /><L d="M104,40 V160" dash="3 5" w={5} />{[[0, 'n = 0'], [17, 'n = 1'], [37, 'n = 2'], [-17, 'n = 1'], [-37, 'n = 2']].map(([d, name], i) => { const r = (d * Math.PI) / 180; const k = d === 0 ? 240 : 225; const x = 108 + k * Math.cos(r); const y = 100 - k * Math.sin(r) * 0.62; return <g key={i}><L d={`M108,100 L${x},${y}`} c={MAIN} /><T x={x + 8} y={y + 5}>{name}</T></g>; })}
    <L d="M178,100 A70,70 0 0 0 175,88" c={RED} /><T x={184} y={97} c={RED}>θ</T><T x={104} y={182} a="middle" c={SOFT}>grating</T></>,
  characteristics: () => [['Metal at one temperature', 92, 'M44,140 L140,30'], ['Filament lamp', 245, 'M195,127 C220,124 234,112 245,85 C256,58 270,46 295,43'], ['Diode', 380, 'M332,86 L398,85 C408,84 412,60 416,26']].map(([name, x, d]) => (
    <g key={name}><L d={`M${x - 52},85 H${x + 52} M${x},25 V145`} c={AXIS} w={1.5} /><L d={d} c={MAIN} w={3} /><T x={x - 8} y={34} a="end" c={SOFT}>I</T><T x={x + 52} y={102} a="end" c={SOFT}>V</T><T x={x} y={170} a="middle">{name}</T></g>)).concat(<T key="d" x={398} y={118} c={RED}>0.6 V</T>),
  battery: () => <>
    <path d="M76,24 h106 v56 h-106 Z" fill={MAIN} opacity=".1" /><L d="M95,52 H30 V150 H95 M145,150 H210 V52 H170" /><L d="M95,36 V68" /><L d="M104,44 V60" w={5} /><L d="M107,52 H128" /><path d="M128,43 h42 v18 h-42 Z" fill="var(--surface)" stroke={INK} strokeWidth="2" /><path d="M95,139 h50 v22 h-50 Z" fill="var(--surface)" stroke={INK} strokeWidth="2" /><T x={99} y={90} a="middle">E</T><T x={149} y={90} a="middle">r</T><T x={120} y={180} a="middle">R</T><T x={120} y={18} a="middle" c={SOFT}>the battery</T>
    <Axes x={270} y={150} w={165} h={130} across="I" up="V" /><L d="M270,50 L400,120" c={MAIN} w={3} /><T x={306} y={50}>starts at E</T><T x={346} y={82} c={RED}>gradient −r</T></>,
  divider: () => <>
    <L d="M130,40 H60 V84 M60,104 V170 H130" /><L d="M44,84 H76" /><L d="M52,104 H68" w={5} /><T x={38} y={100} a="end">V</T><L d="M130,40 V52 M130,92 V120 M130,160 V170" />{[[52, 'R₁'], [120, 'R₂']].map(([y, n]) => <g key={y}><path d={`M120,${y} h20 v40 h-20 Z`} fill="var(--surface)" stroke={INK} strokeWidth="2" /><T x={110} y={y + 25} a="end">{n}</T></g>)}
    <L d="M130,106 H220 M130,170 H220" /><Dots at={[[130, 106], [130, 170]]} /><Arrow x1={210} y1={110} x2={210} y2={166} both c={RED} w={1.6} /><T x={222} y={143} c={RED} b>output V₂</T><T x={260} y={60}>V₂ = V × R₂/(R₁ + R₂)</T><T x={260} y={84} c={SOFT}>Larger R, larger share.</T></>,
  scattering: () => <>
    <circle cx={240} cy={95} r={78} fill={MAIN} opacity=".08" /><Dots at={[[240, 95]]} c={RED} r={7} /><T x={240} y={190} a="middle" c={SOFT}>nucleus (far smaller than drawn here)</T>
    <Arrow x1={40} y1={30} x2={430} y2={30} c={MAIN} /><Arrow x1={40} y1={160} x2={430} y2={160} c={MAIN} /><L d="M40,70 H190 Q240,68 300,44" c={GREEN} /><Arrow x1={300} y1={44} x2={345} y2={25} c={GREEN} /><L d="M40,92 H205 Q226,92 205,84" c={RED} /><Arrow x1={205} y1={84} x2={110} y2={52} c={RED} />
    <T x={330} y={154}>most: straight</T><T x={352} y={54} c={GREEN}>a few: small angle</T><T x={44} y={118} c={RED}>very few: come back</T></>,
  quarks: () => [['Proton', 90, [['u', -18, 12], ['u', 18, 12], ['d', 0, -18]], '⅔ + ⅔ − ⅓ = +1'], ['Neutron', 240, [['u', 0, -18], ['d', -18, 12], ['d', 18, 12]], '⅔ − ⅓ − ⅓ = 0'], ['Meson (π⁺)', 390, [['u', -19, 0], ['d̄', 19, 0]], '⅔ + ⅓ = +1']].map(([name, x, qs, sum]) => (
    <g key={name}><circle cx={x} cy={75} r={52} fill={MAIN} opacity=".1" />{qs.map(([q, a, b], i) => <g key={i}><circle cx={x + a} cy={75 + b} r={16} fill={q === 'u' ? MAIN : 'var(--surface)'} stroke={MAIN} strokeWidth="2" /><text x={x + a} y={80 + b} textAnchor="middle" fontWeight="600" fill={q === 'u' ? 'var(--surface)' : INK}>{q}</text></g>)}<T x={x} y={150} a="middle" b>{name}</T><T x={x} y={170} a="middle" c={SOFT}>{sum}</T></g>)),
};

export const FIGURE_NAMES = Object.keys(FIGURES);

export default function PhysicsFigure({ name, caption }) {
  const Draw = FIGURES[name];
  if (!Draw) return <em>{caption}</em>;
  return (
    <span className="note-figure">
      <svg viewBox="0 0 480 200" role="img" aria-label={caption}>{Draw()}</svg>
      <span className="caption">{caption}</span>
    </span>
  );
}
