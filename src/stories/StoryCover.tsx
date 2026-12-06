import type { Scene } from "@/content/schema/story";

/** Paleta de la maqueta: crema, sol, verdes bosque, terracota, tinta y casi negro. */
const C = {
  sand: "#E9DFCF",
  dusk: "#E4D3C3",
  sky: "#DCE3E6",
  night: "#2C3E57",
  sun: "#F3C98B",
  green: "#3E6B5E",
  forest: "#2F5D50",
  terra: "#B5552E",
  ink: "#2C4A73",
  dark: "#1D1B18",
  paper: "#FAF8F5",
  stone: "#C9BBA6",
};

const SCENES: Record<Scene, React.ReactNode> = {
  lighthouse: (
    <>
      <rect width="300" height="130" fill={C.sand} />
      <circle cx="228" cy="42" r="19" fill={C.sun} />
      <path d="M0 94 Q75 78 150 92 T300 88 V130 H0Z" fill={C.green} />
      <path d="M0 106 Q90 94 170 106 T300 103 V130 H0Z" fill={C.forest} />
      <rect x="82" y="48" width="13" height="46" fill={C.paper} />
      <rect x="82" y="60" width="13" height="6" fill={C.terra} />
      <rect x="82" y="76" width="13" height="6" fill={C.terra} />
      <path d="M78 48 L88.5 35 L99 48Z" fill={C.dark} />
      <rect x="84" y="40" width="9" height="7" fill={C.sun} />
    </>
  ),
  city: (
    <>
      <rect width="300" height="130" fill={C.dusk} />
      <circle cx="70" cy="40" r="16" fill={C.sun} />
      <rect x="20" y="70" width="34" height="60" fill={C.ink} />
      <rect x="58" y="52" width="26" height="78" fill={C.forest} />
      <rect x="88" y="80" width="40" height="50" fill={C.terra} />
      <rect x="132" y="38" width="22" height="92" fill={C.dark} />
      <rect x="158" y="64" width="44" height="66" fill={C.ink} />
      <rect x="206" y="48" width="28" height="82" fill={C.green} />
      <rect x="238" y="74" width="46" height="56" fill={C.forest} />
      {[44, 58, 72, 86, 100].map((y) => (
        <rect key={y} x="138" y={y} width="10" height="5" fill={C.sun} />
      ))}
      {[84, 98, 112].map((y) => (
        <rect key={y} x="166" y={y} width="28" height="4" fill={C.sun} opacity="0.8" />
      ))}
    </>
  ),
  forest: (
    <>
      <rect width="300" height="130" fill={C.sky} />
      <circle cx="240" cy="36" r="15" fill={C.sun} />
      {[
        [20, 1.1, C.forest],
        [60, 0.8, C.green],
        [95, 1.25, C.forest],
        [140, 0.9, C.green],
        [180, 1.15, C.forest],
        [225, 0.85, C.green],
        [265, 1.2, C.forest],
      ].map(([x, s, fill], i) => (
        <g key={i} transform={`translate(${x} ${130 - 90 * (s as number)}) scale(${s})`}>
          <path d="M0 80 L20 0 L40 80Z" fill={fill as string} />
          <rect x="17" y="80" width="6" height="12" fill={C.dark} />
        </g>
      ))}
      <rect y="122" width="300" height="8" fill={C.dark} />
    </>
  ),
  desk: (
    <>
      <rect width="300" height="130" fill={C.dusk} />
      <rect x="196" y="18" width="70" height="56" fill={C.night} />
      <rect x="229" y="18" width="4" height="56" fill={C.dusk} />
      <rect x="196" y="44" width="70" height="4" fill={C.dusk} />
      <circle cx="250" cy="32" r="6" fill={C.sun} />
      <rect y="96" width="300" height="34" fill={C.terra} />
      <rect x="40" y="82" width="92" height="14" fill={C.paper} />
      <rect x="48" y="76" width="80" height="6" fill={C.stone} />
      <path d="M150 96 L158 40 L176 48" stroke={C.dark} strokeWidth="4" fill="none" />
      <path d="M166 40 L194 52 L180 66Z" fill={C.forest} />
      <path d="M180 66 L230 96 L150 96Z" fill={C.sun} opacity="0.45" />
      <rect x="140" y="92" width="26" height="4" fill={C.dark} />
    </>
  ),
  train: (
    <>
      <rect width="300" height="130" fill={C.sand} />
      <path d="M0 80 L60 50 L120 78 L180 44 L250 76 L300 60 V130 H0Z" fill={C.stone} />
      <rect y="100" width="300" height="30" fill={C.green} />
      <rect y="98" width="300" height="3" fill={C.dark} />
      <rect x="40" y="70" width="70" height="26" rx="3" fill={C.terra} />
      <rect x="114" y="70" width="70" height="26" rx="3" fill={C.terra} />
      <rect x="188" y="64" width="62" height="32" rx="6" fill={C.forest} />
      {[48, 66, 84, 122, 140, 158].map((x) => (
        <rect key={x} x={x} y="76" width="12" height="9" fill={C.sun} />
      ))}
      <rect x="226" y="70" width="16" height="12" fill={C.sun} />
      <path d="M0 60 Q40 52 70 58" stroke={C.paper} strokeWidth="6" fill="none" opacity="0.7" />
    </>
  ),
  mountain: (
    <>
      <rect width="300" height="130" fill={C.sky} />
      <circle cx="80" cy="34" r="14" fill={C.sun} />
      <path d="M0 130 L90 40 L150 100 L210 30 L300 130Z" fill={C.ink} />
      <path d="M210 30 L232 54 L220 50 L210 60 L198 50 L188 54Z" fill={C.paper} />
      <path d="M90 40 L106 56 L96 54 L88 60 L80 52Z" fill={C.paper} />
      <path d="M0 130 Q100 96 180 112 T300 108 V130Z" fill={C.forest} />
    </>
  ),
  window: (
    <>
      <rect width="300" height="130" fill={C.dusk} />
      <rect x="96" y="14" width="108" height="100" fill={C.night} />
      <circle cx="170" cy="40" r="11" fill={C.sun} />
      {[
        [112, 70],
        [130, 60],
        [180, 80],
        [118, 30],
        [190, 24],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.6" fill={C.paper} />
      ))}
      <rect x="147" y="14" width="6" height="100" fill={C.dusk} />
      <rect x="96" y="60" width="108" height="6" fill={C.dusk} />
      <rect x="86" y="112" width="128" height="8" fill={C.terra} />
      <path d="M96 14 Q120 60 104 114 L96 114Z" fill={C.forest} />
      <path d="M204 14 Q180 60 196 114 L204 114Z" fill={C.forest} />
    </>
  ),
  boat: (
    <>
      <rect width="300" height="130" fill={C.sand} />
      <circle cx="60" cy="40" r="17" fill={C.sun} />
      <rect y="90" width="300" height="40" fill={C.ink} />
      <path d="M0 98 Q30 94 60 98 T120 98 T180 98 T240 98 T300 98" stroke={C.sky} strokeWidth="2" fill="none" opacity="0.6" />
      <path d="M130 88 L200 88 L190 100 L140 100Z" fill={C.dark} />
      <rect x="163" y="34" width="3" height="54" fill={C.dark} />
      <path d="M168 36 L168 84 L200 84Z" fill={C.paper} />
      <path d="M161 42 L161 84 L134 84Z" fill={C.terra} />
    </>
  ),
  bridge: (
    <>
      <rect width="300" height="130" fill={C.sky} />
      <circle cx="248" cy="30" r="13" fill={C.sun} />
      <rect y="96" width="300" height="34" fill={C.ink} />
      <rect y="70" width="300" height="6" fill={C.terra} />
      <rect x="70" y="24" width="10" height="72" fill={C.terra} />
      <rect x="220" y="24" width="10" height="72" fill={C.terra} />
      <path d="M0 40 Q75 72 75 26 Q150 74 225 26 Q225 72 300 40" stroke={C.dark} strokeWidth="2" fill="none" />
      {[100, 125, 150, 175, 200].map((x) => (
        <line key={x} x1={x} y1="70" x2={x} y2={x === 150 ? 50 : 40 + Math.abs(150 - x) / 4} stroke={C.dark} strokeWidth="1" />
      ))}
    </>
  ),
  garden: (
    <>
      <rect width="300" height="130" fill={C.sand} />
      <circle cx="232" cy="38" r="16" fill={C.sun} />
      <rect y="100" width="300" height="30" fill={C.green} />
      <circle cx="70" cy="70" r="30" fill={C.forest} />
      <rect x="66" y="88" width="8" height="14" fill={C.dark} />
      {[130, 160, 190, 220, 250].map((x, i) => (
        <g key={x}>
          <rect x={x} y={86 - (i % 2) * 6} width="2" height={16 + (i % 2) * 6} fill={C.forest} />
          <circle cx={x + 1} cy={84 - (i % 2) * 6} r="6" fill={i % 2 ? C.terra : C.sun} />
        </g>
      ))}
      <rect x="20" y="110" width="260" height="4" fill={C.stone} />
    </>
  ),
  scales: (
    <>
      <rect width="300" height="130" fill={C.sky} />
      <rect x="0" y="108" width="300" height="22" fill={C.ink} />
      <rect x="146" y="30" width="8" height="74" fill={C.dark} />
      <rect x="124" y="100" width="52" height="8" fill={C.dark} />
      <rect x="90" y="34" width="120" height="4" fill={C.dark} />
      <circle cx="150" cy="30" r="6" fill={C.terra} />
      <line x1="96" y1="38" x2="84" y2="70" stroke={C.dark} strokeWidth="1.5" />
      <line x1="96" y1="38" x2="108" y2="70" stroke={C.dark} strokeWidth="1.5" />
      <line x1="204" y1="38" x2="192" y2="70" stroke={C.dark} strokeWidth="1.5" />
      <line x1="204" y1="38" x2="216" y2="70" stroke={C.dark} strokeWidth="1.5" />
      <path d="M78 70 H114 Q96 86 78 70Z" fill={C.terra} />
      <path d="M186 70 H222 Q204 86 186 70Z" fill={C.forest} />
      <rect x="30" y="64" width="20" height="44" fill={C.stone} />
      <rect x="250" y="64" width="20" height="44" fill={C.stone} />
    </>
  ),
  road: (
    <>
      <rect width="300" height="130" fill={C.dusk} />
      <circle cx="150" cy="56" r="20" fill={C.sun} />
      <rect y="62" width="300" height="68" fill={C.green} />
      <path d="M140 62 L160 62 L230 130 L70 130Z" fill={C.stone} />
      {[70, 84, 102, 122].map((y, i) => (
        <rect key={y} x={149 - i} y={y} width={2 + i * 2} height={6 + i * 2} fill={C.paper} />
      ))}
      <path d="M0 62 Q60 50 120 62Z" fill={C.forest} />
      <path d="M180 62 Q250 46 300 62Z" fill={C.forest} />
    </>
  ),
};

/** Portada ilustrada de una historia (decorativa). */
export function StoryCover({ scene }: { scene: Scene }) {
  return (
    <svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice" style={{ display: "block", width: "100%", height: "100%" }} aria-hidden="true">
      {SCENES[scene]}
    </svg>
  );
}
