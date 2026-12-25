import type { ReactNode } from "react";

/* Flat drawings for the product types, because the sample data has no photos. All use a 100 by 100 box. */
const K = "#17171a", G = "#8e8e96", W = "#ffffff";

function Bike({ c, drop, thick = 3.6, bags }: { c: string; drop?: boolean; thick?: number; bags?: boolean }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {[23, 77].map((x) => <g key={x}><circle cx={x} cy="63" r="17.5" stroke={K} strokeWidth={thick} /><path d={`M${x} 48V78M${x - 15} 63h30M${x - 10.6} 52.4l21.2 21.2M${x - 10.6} 73.6l21.2-21.2`} stroke={G} strokeWidth=".7" /></g>)}
      <path d="M23 63L38 40H66L47 64H23M38 40L47 64" stroke={c} strokeWidth="4.2" />
      <path d="M66 40L77 63" stroke={c} strokeWidth="3.6" /><path d="M66 40L63.5 32" stroke={K} strokeWidth="3.2" /><path d="M38 40L36 33" stroke={K} strokeWidth="3" /><path d="M30.5 32.5h11" stroke={K} strokeWidth="4.4" />
      {drop ? <path d="M63.5 31.5h7.5c5 0 5 8 0 8" stroke={K} strokeWidth="3" /> : <path d="M60 31.5l9-2.5" stroke={K} strokeWidth="3.6" />}
      <circle cx="47" cy="64" r="4.6" stroke={K} strokeWidth="2.4" fill={W} /><path d="M47 64l5 7M49.5 71h6" stroke={K} strokeWidth="2.2" />
      {bags && <g stroke="none"><path d="M12 44h17v3H12z" fill={K} /><rect x="11" y="47" width="16" height="17" rx="3" fill="#e06a1b" /><path d="M11 53h16" stroke={K} strokeWidth="1.6" /></g>}
    </g>
  );
}

const Tee = ({ c, stripe }: { c: string; stripe?: string }) => (
  <g><path d="M36 20c4 7 24 7 28 0l18 9-7 18-9-3v38H34V44l-9 3-7-18z" fill={c} />{stripe && <path d="M34 50h32v8H34zM34 62h32v4H34z" fill={stripe} />}<path d="M36 20c4 7 24 7 28 0" fill="none" stroke={K} strokeWidth="3" strokeLinecap="round" /><path d="M50 25v18" stroke={K} strokeWidth="2" /></g>
);

const ART: Record<string, ReactNode> = {
  "Road Bikes": <Bike c="#d8342a" drop thick={2.8} />,
  "Mountain Bikes": <Bike c="#36353d" thick={5.6} />,
  "Touring Bikes": <Bike c="#2b62d9" drop bags />,
  "Tires and Tubes": <g fill="none"><circle cx="50" cy="50" r="33" stroke={K} strokeWidth="11" /><circle cx="50" cy="50" r="38" stroke={G} strokeWidth="2" strokeDasharray="4 5" /><circle cx="50" cy="50" r="22" stroke="#e58f8f" strokeWidth="6" /><path d="M50 27v9" stroke={K} strokeWidth="3" /></g>,
  Helmets: <g><path d="M14 58c0-24 16-38 38-38s36 15 36 36c0 5-4 7-9 7H22c-5 0-8-1-8-5z" fill="#d8342a" /><path d="M32 30c-6 6-9 14-9 22h9c0-9 3-17 8-24zM50 25c-4 8-6 17-6 27h10c0-10 0-19 3-27zM68 28c-3 7-4 15-4 24h10c0-8 0-14 2-19z" fill={K} /><path d="M26 63l14 18 20-18" fill="none" stroke={K} strokeWidth="3" strokeLinejoin="round" /><rect x="36" y="77" width="9" height="7" rx="2" fill={K} /></g>,
  Jerseys: <Tee c="#f2c230" stripe="#2b62d9" />,
  "Bottles and Cages": <g><path d="M41 12h18v10H41z" fill={K} /><path d="M36 22h28l4 14v44c0 5-3 8-8 8H40c-5 0-8-3-8-8V36z" fill="#2b62d9" /><path d="M32 48h36v18H32z" fill={W} /><path d="M27 52v28c0 8 5 12 12 12h22c7 0 12-4 12-12V52M27 62h46" fill="none" stroke={K} strokeWidth="3.4" strokeLinecap="round" /></g>,
  Fenders: <g fill="none" strokeLinecap="round"><circle cx="50" cy="60" r="25" stroke={G} strokeWidth="4" /><path d="M50 60L50 26M50 60l-31 12M50 60l31 12" stroke={G} strokeWidth="2" /><path d="M14 68A37 37 0 0 1 84 46" stroke={K} strokeWidth="8" /></g>,
  Shorts: <g><path d="M26 18h48l8 58H56l-6-30-6 30H18z" fill={K} /><path d="M26 18h48l1.2 9H24.8z" fill={G} /><path d="M18.6 71h25.5M56 71h25.5" stroke="#d8342a" strokeWidth="4" /></g>,
  Gloves: <g><path d="M30 46V24a5 5 0 0 1 10 0v-5a5 5 0 0 1 10 0v2a5 5 0 0 1 10 0v5a5 5 0 0 1 10 0v26l8-7c4-3 9 2 6 6L70 70v14H34V72c-3-6-4-14-4-26z" fill="#d8342a" /><path d="M30 34h40" stroke={K} strokeWidth="3" /><path d="M34 76h36v9H34z" fill={K} /></g>,
  "Hydration Packs": <g><rect x="28" y="20" width="44" height="64" rx="15" fill="#2b62d9" /><rect x="35" y="46" width="30" height="28" rx="6" fill={K} /><path d="M35 56h30" stroke={G} strokeWidth="2" /><path d="M42 20c0-9 16-9 16 0" fill="none" stroke={K} strokeWidth="4" /><path d="M72 32c14 4 14 26 6 40" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" /></g>,
  "Bike Stands": <g fill="none" strokeLinecap="round"><path d="M50 24v48M50 56L26 86M50 56l24 30M32 78h36" stroke={K} strokeWidth="5" /><path d="M50 24h20" stroke={G} strokeWidth="5" /><rect x="68" y="16" width="12" height="16" rx="3" fill="#d8342a" /></g>,
  "Bike Racks": <g fill="none" strokeLinecap="round"><path d="M12 82h76" stroke={K} strokeWidth="6" /><path d="M20 82V38a9 9 0 0 1 18 0v44M41 82V38a9 9 0 0 1 18 0v44M62 82V38a9 9 0 0 1 18 0v44" stroke={G} strokeWidth="5" /></g>,
  Caps: <g><path d="M22 58c0-20 12-32 28-32s28 12 28 32z" fill="#2b62d9" /><path d="M50 26v32M36 31c-5 8-6 17-6 27M64 31c5 8 6 17 6 27" stroke={W} strokeWidth="1.6" fill="none" /><path d="M20 58h62c10 3 13 9 10 13-16-6-50-6-70-3z" fill={K} /></g>,
  Vests: <g><path d="M34 16c4 8 28 8 32 0l10 6c-3 10-3 18 2 26v38H22V48c5-8 5-16 2-26z" fill="#f2c230" /><path d="M50 24v62" stroke={K} strokeWidth="2.6" /><path d="M22 60h56v7H22z" fill={G} /></g>,
  Cleaners: <g><path d="M40 14h22v8H40z" fill={K} /><path d="M43 22h14v10H43z" fill={G} /><path d="M34 42c0-6 4-10 9-10h14c5 0 9 4 9 10v38c0 5-3 8-8 8H42c-5 0-8-3-8-8z" fill="#22a06b" /><path d="M34 50h32v20H34z" fill={W} /></g>,
  Socks: <g><path d="M22 14h20v36l14 14c6 7-3 17-11 12L25 62c-2-2-3-4-3-7z" fill={W} stroke={K} strokeWidth="3" strokeLinejoin="round" /><path d="M22 22h20" stroke="#d8342a" strokeWidth="5" /><path d="M52 22h20v34l14 14c6 7-3 17-11 12L55 68c-2-2-3-4-3-7z" fill={W} stroke={K} strokeWidth="3" strokeLinejoin="round" /><path d="M52 30h20" stroke="#d8342a" strokeWidth="5" /></g>,
};
export const Art = ({ name, className }: { name: string; className?: string }) => <svg viewBox="0 0 100 100" className={className} aria-hidden>{ART[name]}</svg>;
