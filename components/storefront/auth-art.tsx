/** "Gadget garden": a phone with headphones among plants, in the store's colours. */
const INK = "#16181c";
const LIME = "#bace27";
const OLIVE = "#5c6907";
const LEAF = "#7d8f16";
const CREAM = "#fdfcf3";
const CORAL = "#ea7a57";
const WINE = "#8f3146";
const BLUSH = "#f6b795";

function Leaf({ x, y, turn, size = 1, fill = LEAF }: { x: number; y: number; turn: number; size?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d="M0 0C10-14 34-15 48 0C34 15 10 14 0 0Z" fill={fill} />
      <path d="M4 0H38" stroke={CREAM} strokeOpacity=".45" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function Tulip({ x, y, turn = 0, size = 1, fill = CORAL, inner = WINE }: { x: number; y: number; turn?: number; size?: number; fill?: string; inner?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d="M-13-20L0-44L13-20V0H-13Z" fill={inner} />
      <path d="M0 4C-24 4-28-16-24-38C-12-34-4-24 0-12C4-24 12-34 24-38C28-16 24 4 0 4Z" fill={fill} />
    </g>
  );
}

function Bud({ x, y, r = 9, fill = CREAM }: { x: number; y: number; r?: number; fill?: string }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={fill} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.28} fill="#fff" fillOpacity=".7" />
    </>
  );
}

export function AuthArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 440 400" className={className} aria-hidden="true">
      <ellipse cx="220" cy="378" rx="172" ry="9" fill={OLIVE} fillOpacity=".28" />

      {/* Plants behind */}
      <g fill="none" stroke={OLIVE} strokeWidth="4" strokeLinecap="round">
        <path d="M132 376C96 300 118 210 84 118" />
        <path d="M104 250C82 232 66 214 58 186" />
        <path d="M306 376C346 300 318 214 356 130" />
        <path d="M331 262C352 246 372 232 382 204" />
        <path d="M220 110C222 84 214 66 224 40" />
      </g>
      <Leaf x={108} y={205} turn={-28} size={0.95} />
      <Leaf x={112} y={272} turn={-162} size={1.1} fill={OLIVE} />
      <Leaf x={119} y={322} turn={-150} size={0.9} />
      <Leaf x={97} y={160} turn={-160} size={0.75} fill={OLIVE} />
      <Leaf x={333} y={196} turn={-150} size={0.85} fill={OLIVE} />
      <Leaf x={330} y={232} turn={-20} size={0.8} />
      <Leaf x={330} y={300} turn={-14} size={1.1} fill={OLIVE} />
      <Leaf x={320} y={338} turn={-34} size={0.9} />
      <Leaf x={220} y={74} turn={-35} size={0.6} />
      <Leaf x={220} y={82} turn={-150} size={0.6} fill={OLIVE} />
      <Tulip x={84} y={118} turn={-12} size={1.15} />
      <Tulip x={58} y={188} turn={-24} size={0.72} fill={BLUSH} inner={CORAL} />
      <Tulip x={356} y={130} turn={12} size={1.05} fill={WINE} inner={CORAL} />
      <Bud x={383} y={196} r={11} />
      <Bud x={224} y={36} r={10} fill={CORAL} />

      {/* Phone */}
      <rect x="147" y="112" width="146" height="262" rx="30" fill={INK} />
      <rect x="157" y="122" width="126" height="242" rx="22" fill={CREAM} />
      <rect x="200" y="131" width="40" height="9" rx="4.5" fill={INK} />
      <circle cx="195" cy="202" r="10" fill={INK} />
      <circle cx="245" cy="202" r="10" fill={INK} />
      <circle cx="198.500" cy="198.500" r="3.200" fill="#fff" />
      <circle cx="248.500" cy="198.500" r="3.200" fill="#fff" />
      <circle cx="180" cy="221" r="8" fill={BLUSH} />
      <circle cx="260" cy="221" r="8" fill={BLUSH} />
      <path d="M209 219C213 228 227 228 231 219" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <g fill={LIME}>
        <rect x="177" y="272" width="8" height="20" rx="4" />
        <rect x="191" y="260" width="8" height="32" rx="4" fill={LEAF} />
        <rect x="205" y="250" width="8" height="42" rx="4" />
        <rect x="219" y="264" width="8" height="28" rx="4" fill={LEAF} />
        <rect x="233" y="254" width="8" height="38" rx="4" />
        <rect x="247" y="268" width="8" height="24" rx="4" fill={LEAF} />
      </g>
      <rect x="177" y="305" width="86" height="5" rx="2.500" fill="#e3e6cf" />
      <rect x="177" y="305" width="48" height="5" rx="2.500" fill={CORAL} />
      <circle cx="220" cy="334" r="15" fill={INK} />
      <path d="M216 327.500V340.500L227 334Z" fill={LIME} />

      {/* Headphones */}
      <path d="M134 214C134 58 306 58 306 214" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" />
      <path d="M160 128C186 90 254 90 280 128" fill="none" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
      <rect x="112" y="182" width="38" height="72" rx="19" fill={CORAL} />
      <rect x="138" y="188" width="15" height="60" rx="7.500" fill={WINE} />
      <rect x="290" y="182" width="38" height="72" rx="19" fill={CORAL} />
      <rect x="287" y="188" width="15" height="60" rx="7.500" fill={WINE} />

      {/* Watch */}
      <g transform="rotate(-9 74 338)">
        <path d="M56 288H92L96 316H52ZM52 352H96L92 376H56Z" fill={WINE} />
        <rect x="42" y="306" width="64" height="56" rx="16" fill={INK} />
        <rect x="48" y="312" width="52" height="44" rx="11" fill={LIME} />
        <path d="M74 322V335L83 340" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Earbuds and their case */}
      <rect x="336" y="322" width="74" height="54" rx="22" fill={CREAM} />
      <path d="M336 343H410" stroke="#d9dcc6" strokeWidth="2.500" />
      <circle cx="373" cy="355" r="3.500" fill={LIME} />
      <g fill={CREAM}>
        <path d="M388 268C400 268 404 278 402 287L399 307C398 313 389 312 389 306L390 293C380 293 376 286 377 279C378 272 382 268 388 268Z" />
        <circle cx="381" cy="281" r="5" fill={INK} />
      </g>

      {/* Music */}
      <g fill={CREAM}>
        <path d="M292 60V28L314 22V54" fill="none" stroke={CREAM} strokeWidth="4.500" strokeLinejoin="round" />
        <ellipse cx="286" cy="61" rx="8" ry="6.500" />
        <ellipse cx="308" cy="55" rx="8" ry="6.500" />
        <path d="M144 74V48" stroke={CREAM} strokeWidth="4.500" strokeLinecap="round" />
        <path d="M144 48C146 56 156 56 155 66" fill="none" stroke={CREAM} strokeWidth="4.500" strokeLinecap="round" />
        <ellipse cx="138" cy="75" rx="7.500" ry="6" />
      </g>
    </svg>
  );
}
