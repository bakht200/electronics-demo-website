import { useId } from "react";

const TONE: Record<string, [string, string, string]> = {
  white: ["#ffffff", "#dfe7e8", "#a9b9bc"],
  steel: ["#e3e8ea", "#a9b5b9", "#74838a"],
  black: ["#465257", "#1b2326", "#6d7c82"],
  red: ["#cf4a3e", "#8c241c", "#5f1510"],
  gold: ["#ecdcbe", "#c3a97e", "#917849"],
  blue: ["#4d7fa8", "#23486a", "#15304a"],
};

/**
 * Hand-drawn appliances. Moving parts (drum, blades, cool air, picture) run when an ancestor
 * has the `run` class or when a `.card-live` ancestor is hovered. See globals.css.
 */
export function ProductArt({ art, tone = "white", image, alt, className = "" }: { art: string; tone?: string; image?: string | null; alt: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  // Uploaded photos have arbitrary sizes and live outside /public, so a plain img is the right tool.
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={`/uploads/${image}`} alt={alt} className={`object-contain ${className}`} />;
  const [hi, lo, line] = TONE[tone] ?? TONE.white;
  const body = `url(#b${id})`;
  const glass = `url(#g${id})`;
  const dark = tone === "black" || tone === "red" || tone === "blue";
  const handle = dark ? "#dfe6e8" : line;
  const wallMounted = art === "ac";
  return (
    <svg viewBox="0 0 200 220" role="img" aria-label={alt} className={`art ${className}`}>
      <defs>
        <linearGradient id={`b${id}`} x1="0" x2="1" y1="0" y2="0.25"><stop offset="0" stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`g${id}`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#5d7c86" /><stop offset="1" stopColor="#13242a" /></linearGradient>
        <linearGradient id={`s${id}`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#ff8a4c" /><stop offset=".5" stopColor="#d9407a" /><stop offset="1" stopColor="#3a48b8" /></linearGradient>
      </defs>
      {!wallMounted && <ellipse cx="100" cy="207" rx={art === "tv" || art === "freezer" ? 88 : 62} ry="6" fill="#0d2422" opacity=".16" />}
      {SHAPES[art]?.({ body, glass, screen: `url(#s${id})`, line, handle, hi, lo, dark }) ?? null}
    </svg>
  );
}

type S = { body: string; glass: string; screen: string; line: string; handle: string; hi: string; lo: string; dark: boolean };
const Led = ({ x, y }: { x: number; y: number }) => <circle className="led" cx={x} cy={y} r="2" fill="#38d39f" />;

const SHAPES: Record<string, (s: S) => React.ReactNode> = {
  fridge: ({ body, handle, line }) => (
    <>
      <rect x="54" y="202" width="12" height="5" rx="2" fill="#25312f" /><rect x="134" y="202" width="12" height="5" rx="2" fill="#25312f" />
      <rect x="50" y="8" width="100" height="195" rx="8" fill={body} />
      <path d="M50 74h100" stroke={line} strokeWidth="2.5" />
      <path d="M58 16v50M58 84v110" stroke="#fff" strokeWidth="5" opacity=".28" strokeLinecap="round" />
      <rect x="138" y="36" width="4.5" height="30" rx="2" fill={handle} /><rect x="138" y="84" width="4.5" height="48" rx="2" fill={handle} />
      <rect x="86" y="20" width="28" height="9" rx="2" fill="#10201f" opacity=".75" /><Led x={92} y={24.5} />
    </>
  ),
  sidebyside: ({ body, handle, line, glass }) => (
    <>
      <rect x="32" y="202" width="14" height="5" rx="2" fill="#25312f" /><rect x="154" y="202" width="14" height="5" rx="2" fill="#25312f" />
      <rect x="28" y="8" width="144" height="195" rx="8" fill={body} />
      <path d="M94 8v195" stroke={line} strokeWidth="2.5" />
      <path d="M36 18v176M102 18v176" stroke="#fff" strokeWidth="5" opacity=".2" strokeLinecap="round" />
      <rect x="85" y="66" width="4.5" height="76" rx="2" fill={handle} /><rect x="99" y="66" width="4.5" height="76" rx="2" fill={handle} />
      <rect x="46" y="66" width="30" height="46" rx="4" fill={glass} /><Led x={61} y={75} /><path d="M53 104h16" stroke="#9fb7bd" strokeWidth="2" />
    </>
  ),
  freezer: ({ body, line, handle, dark }) => (
    <>
      <rect x="24" y="200" width="14" height="7" rx="2" fill="#25312f" /><rect x="162" y="200" width="14" height="7" rx="2" fill="#25312f" />
      <rect x="16" y="104" width="168" height="98" rx="7" fill={body} />
      <rect x="12" y="88" width="176" height="20" rx="7" fill={body} stroke={line} strokeWidth="1.5" />
      <rect x="84" y="102" width="32" height="7" rx="3" fill={handle} />
      <path d="M26 120v70" stroke="#fff" strokeWidth="5" opacity=".3" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M140 ${166 + i * 6}h30`} stroke={dark ? "#ffffff55" : line} strokeWidth="2" strokeLinecap="round" />)}
      <Led x={34} y={182} />
    </>
  ),
  ac: ({ body, line }) => (
    <>
      <rect x="10" y="44" width="180" height="58" rx="14" fill={body} stroke={line} strokeOpacity=".4" />
      <path d="M22 54h120" stroke="#fff" strokeWidth="5" opacity=".6" strokeLinecap="round" />
      <path d="M22 88h156" stroke={line} strokeWidth="2" /><path d="M26 95h148" stroke="#14252a" strokeWidth="5" strokeLinecap="round" opacity=".75" />
      <text x="158" y="76" fontSize="12" fontWeight="700" fill="#1f8d83" fontFamily="inherit">22°</text>
      <g className="breeze" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round">
        {[42, 80, 118, 156].map((x, i) => <path key={x} style={{ animationDelay: `${i * 0.25}s` }} d={`M${x} 112c-10 16 10 24 0 40s8 20 2 34`} />)}
      </g>
    </>
  ),
  washer: ({ body, glass, line, hi }) => (
    <>
      <rect x="44" y="200" width="14" height="6" rx="2" fill="#25312f" /><rect x="142" y="200" width="14" height="6" rx="2" fill="#25312f" />
      <rect x="38" y="62" width="124" height="140" rx="8" fill={body} />
      <path d="M38 90h124" stroke={line} strokeWidth="1.5" />
      <rect x="46" y="69" width="34" height="14" rx="3" fill={line} opacity=".45" /><circle cx="101" cy="76" r="8" fill={hi} stroke={line} strokeWidth="2" /><path d="M101 70v5" stroke={line} strokeWidth="2" />
      <rect x="122" y="70" width="32" height="12" rx="2" fill="#10201f" /><Led x={129} y={76} />
      <circle cx="100" cy="146" r="46" fill={line} /><circle cx="100" cy="146" r="41" fill={hi} /><circle cx="100" cy="146" r="35" fill={glass} />
      <g className="spin" style={{ transformOrigin: "100px 146px" }}>
        <path d="M76 154c6-14 18-8 24-14s18-6 23 5c3 12-9 24-23 24s-24-6-24-15Z" fill="#ff6b2c" /><path d="M86 160c8-8 18 2 28-6 3 10-6 15-14 15s-12-4-14-9Z" fill="#f7d774" />
        <circle cx="86" cy="128" r="3" fill="#fff" opacity=".6" /><circle cx="110" cy="123" r="4" fill="#fff" opacity=".45" />
      </g>
      <path d="M76 132a28 28 0 0 1 20-14" stroke="#fff" strokeWidth="5" opacity=".5" fill="none" strokeLinecap="round" />
    </>
  ),
  topload: ({ body, glass, line, hi }) => (
    <>
      <rect x="48" y="200" width="14" height="6" rx="2" fill="#25312f" /><rect x="138" y="200" width="14" height="6" rx="2" fill="#25312f" />
      <rect x="42" y="72" width="116" height="130" rx="8" fill={body} />
      <path d="M50 44h100l10 34H40Z" fill={hi} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M58 56h84l6 18H52Z" fill={glass} /><path d="M66 60h30" stroke="#fff" strokeWidth="3" opacity=".5" strokeLinecap="round" />
      <rect x="52" y="34" width="96" height="16" rx="5" fill="#152426" /><Led x={64} y={42} /><path d="M80 42h36" stroke="#6f8a90" strokeWidth="3" strokeLinecap="round" strokeDasharray="5 6" /><circle cx="136" cy="42" r="4" fill="#ff6b2c" />
      <path d="M52 92v96" stroke="#fff" strokeWidth="5" opacity=".25" strokeLinecap="round" />
      <g className="shake"><path d="M70 146c10-10 20 10 30 0s20 10 30 0" stroke={line} strokeWidth="4" fill="none" strokeLinecap="round" /></g>
    </>
  ),
  tv: ({ screen }) => (
    <>
      <path d="M52 178l-12 28M148 178l12 28" stroke="#1b2326" strokeWidth="6" strokeLinecap="round" />
      <rect x="4" y="68" width="192" height="114" rx="5" fill="#141b1d" /><rect x="9" y="73" width="182" height="102" rx="2" fill={screen} />
      <g className="picture">
        <circle cx="142" cy="104" r="16" fill="#ffd66b" /><path d="M9 175v-32l38-28 34 26 30-20 44 32 36-18v40Z" fill="#1c2c66" opacity=".75" /><path d="M9 175v-16c40-14 80 8 112-4s50-8 70-2v22Z" fill="#0f1a40" opacity=".8" />
      </g>
      <path d="M9 73h70L30 175H9Z" fill="#fff" opacity=".09" />
    </>
  ),
  microwave: ({ body, glass, line, dark }) => (
    <>
      <rect x="26" y="200" width="12" height="6" rx="2" fill="#25312f" /><rect x="162" y="200" width="12" height="6" rx="2" fill="#25312f" />
      <rect x="14" y="108" width="172" height="94" rx="8" fill={body} />
      <rect x="26" y="120" width="104" height="70" rx="5" fill={glass} /><ellipse className="glow" cx="78" cy="160" rx="42" ry="22" fill="#ffc34d" opacity=".25" />
      <path d="M50 168h56" stroke="#dfe9eb" strokeWidth="4" strokeLinecap="round" /><path d="M58 166c2-16 38-16 40 0Z" fill="#ff6b2c" />
      <rect x="135" y="122" width="4.5" height="66" rx="2" fill={dark ? "#dfe6e8" : line} />
      <rect x="148" y="120" width="28" height="14" rx="2" fill="#0f1d1f" /><text x="151" y="131" fontSize="9.5" fontWeight="700" fill="#38d39f">2:30</text>
      {[0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={152 + c * 10} cy={145 + r * 11} r="3" fill={dark ? "#ffffff66" : line} />))}
    </>
  ),
  dispenser: ({ body, line, glass, dark }) => (
    <>
      <path d="M72 14h56c5 0 7 4 7 8v34c0 8-10 8-14 14H79c-4-6-14-6-14-14V22c0-4 2-8 7-8Z" fill="#79bfe0" opacity=".85" /><path d="M66 34h68M66 48h68" stroke="#fff" strokeWidth="2" opacity=".6" /><path d="M76 22v26" stroke="#fff" strokeWidth="5" opacity=".6" strokeLinecap="round" />
      <rect x="58" y="68" width="84" height="135" rx="8" fill={body} />
      <rect x="66" y="82" width="68" height="44" rx="4" fill={glass} />
      <rect x="76" y="82" width="8" height="12" rx="2" fill="#e2483c" /><rect x="96" y="82" width="8" height="12" rx="2" fill="#dfe6e8" /><rect x="116" y="82" width="8" height="12" rx="2" fill="#4c9bd6" />
      <path className="drip" d="M120 97c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8Z" fill="#8fd3f5" />
      <rect x="66" y="136" width="68" height="58" rx="4" fill="none" stroke={dark ? "#ffffff55" : line} strokeWidth="1.8" /><rect x="125" y="154" width="4" height="22" rx="2" fill={dark ? "#dfe6e8" : line} />
    </>
  ),
  fan: ({ line, lo, hi, dark }) => {
    const c = dark ? "#2a3438" : line;
    return (
      <>
        <path d="M100 118v80" stroke={c} strokeWidth="7" /><ellipse cx="100" cy="200" rx="40" ry="7" fill={dark ? "#1b2326" : lo} stroke={c} strokeWidth="1.5" />
        <circle cx="100" cy="70" r="60" fill="#fff" opacity=".28" />
        <g className="spin fast" style={{ transformOrigin: "100px 70px" }}>
          {[0, 120, 240].map((a) => <path key={a} transform={`rotate(${a} 100 70)`} d="M100 70c-6-20-26-34-14-50 16-10 34 6 30 26-2 12-10 18-16 24Z" fill={dark ? "#3a474c" : "#1f8d83"} opacity=".9" />)}
        </g>
        <g fill="none" stroke={c}><circle cx="100" cy="70" r="60" strokeWidth="4" /><circle cx="100" cy="70" r="42" strokeWidth="1.3" /><circle cx="100" cy="70" r="26" strokeWidth="1.3" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30} 100 70)`} d="M100 58V10" strokeWidth="1.3" />)}</g>
        <circle cx="100" cy="70" r="12" fill={hi} stroke={c} strokeWidth="2" /><circle cx="100" cy="70" r="4" fill="#ff6b2c" />
      </>
    );
  },
  geyser: ({ body, line }) => (
    <>
      <path d="M82 18V4M118 18V4" stroke="#b9703a" strokeWidth="6" strokeLinecap="round" /><path d="M70 196v10M130 196v10" stroke="#25312f" strokeWidth="7" strokeLinecap="round" />
      <rect x="56" y="14" width="88" height="186" rx="26" fill={body} stroke={line} strokeOpacity=".5" />
      <path d="M56 46h88M56 158h88" stroke={line} strokeWidth="1.5" /><path d="M68 56v92" stroke="#fff" strokeWidth="6" opacity=".55" strokeLinecap="round" />
      <circle cx="100" cy="84" r="15" fill="#fff" stroke={line} strokeWidth="2.5" /><path d="M100 84l7-8" stroke="#e2483c" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="82" y="166" width="36" height="24" rx="5" fill="#152426" />
      <path className="flame" d="M100 170c6 6 8 9 8 13a8 8 0 0 1-16 0c0-3 2-5 4-7 1 2 2 2 3 2 1-3 0-5 1-8Z" fill="#ff8a3c" />
    </>
  ),
  airfryer: ({ body, line, glass, dark }) => (
    <>
      <path d="M52 112c0-32 20-46 48-46s48 14 48 46v72c0 12-6 19-18 19H70c-12 0-18-7-18-19Z" fill={body} />
      <path d="M62 114c0-22 10-34 24-38" stroke="#fff" strokeWidth="5" opacity=".35" fill="none" strokeLinecap="round" />
      <rect x="74" y="88" width="52" height="24" rx="6" fill="#0f1d1f" /><text x="84" y="105" fontSize="13" fontWeight="700" fill="#ff9a5c">200°</text>
      <path d="M56 126h88" stroke={dark ? "#ffffff44" : line} strokeWidth="2" /><rect x="70" y="134" width="60" height="42" rx="6" fill={glass} /><ellipse className="glow" cx="100" cy="158" rx="24" ry="12" fill="#ffb347" opacity=".35" />
      <rect x="86" y="164" width="28" height="30" rx="7" fill={dark ? "#dfe6e8" : "#3a474c"} />
    </>
  ),
};
