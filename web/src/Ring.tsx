import { useState } from "react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Art } from "./art";
import { colorOf, int, monthName, pct, short, total, types } from "./data";

const RING = types.slice(0, 10);
const FILLS = ["var(--lilac)", "#e9e9ec", "var(--sky)", "#f3dfc6", "var(--lime)", "var(--teal)", "#e9e9ec", "var(--lilac)", "#f6cdbb", "var(--sky)"];

/** Product types on a slowly turning ring. The one you choose opens in the middle. */
export function Ring() {
  const [on, setOn] = useState(0), [paused, setPaused] = useState(false);
  const t = types[on], top = Math.max(...t.sales);
  return (
    <div className="hero" id="top">
      <div className="wheel" data-paused={paused || undefined}>
        <ul className="orbit">{RING.map((p, i) => (
          <li key={p.name} style={{ "--a": `${i * 36}deg` } as React.CSSProperties}>
            <button type="button" aria-pressed={on === i} aria-label={`${p.name}, ${short(p.revenue)}`} onClick={() => setOn(i)} style={{ background: FILLS[i] }}><span><Art name={p.name} /></span></button>
          </li>))}</ul>
        <div className="hub num" aria-live="polite">
          <p className="m-0 font-medium">{t.name}</p>
          <p className="m-0 text-[clamp(1.6rem,2.5vw,2.3rem)] leading-tight tracking-[-0.045em]"><AnimatedNumber value={t.revenue} startOnView={false} duration={0.5} format={short} /></p>
          <svg viewBox="0 0 120 26" className="my-1.5 h-7 w-28" aria-hidden>{t.sales.map((v, i) => <rect key={i} x={i * 4} y={26 - (v / top) * 25} width="2.8" height={Math.max(0.5, (v / top) * 25)} rx=".8" fill={colorOf(t.category)} />)}</svg>
          <p className="m-0 text-[0.938rem] leading-snug text-(--soft)">{int(t.units)} sold since<br />{monthName(t.first.slice(0, 7))}</p>
        </div>
      </div>
      <button type="button" className="hold" onClick={() => setPaused(!paused)}>{paused ? "Turn the ring" : "Stop the ring"}</button>
      <h1 className="m-0 text-[clamp(2.3rem,5.2vw,4.6rem)] leading-none tracking-[-0.055em]">{short(total)} in sales,<br /><span className="text-(--quiet)">{pct(types.filter((x) => x.category === "Bikes").reduce((s, x) => s + x.revenue, 0) / total)} of it from bikes.</span></h1>
      <div className="hero-side">
        <ul className="picker">{types.map((p, i) => <li key={p.name}><button type="button" aria-pressed={on === i} onClick={() => setOn(i)}>{p.name}</button></li>)}</ul>
        <p className="m-0 text-(--soft)">Thirty months of orders from AdventureWorks, Microsoft's made-up bike shop for practicing with data. I built the steps that turn its raw files into the charts below.</p>
      </div>
    </div>
  );
}

