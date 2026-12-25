import { useEffect, useRef, useState } from "react";
import { MenuIcon } from "@/components/kobra/menu-icon";
import { PORTFOLIO, REPO } from "./ui/kit";
import { Swap } from "./ui/swap";

const MAIN = [["Products", "#top"], ["Sales explorer", "#explorer"], ["July 2016", "#launch"], ["Customers", "#customers"], ["Sold together", "#together"], ["Data pipeline", "#pipeline"]];
const MORE = [["All my projects", PORTFOLIO], ["Code on GitHub", REPO], ["LinkedIn", "https://linkedin.com/in/kartikeyarana2004"], ["Email", "mailto:kartikeyarana2004@gmail.com"]];

/** Letters roll up one after another on hover. */
function Roll({ children }: { children: string }) {
  return <span aria-hidden className="roll">{[...children].map((c, i) => <i key={i} data-c={c} style={{ transitionDelay: `${i * 14}ms` }}>{c === " " ? " " : c}</i>)}</span>;
}

/** A black pill that drops a tall sheet, and shows how far down the page you are. */
export function Header() {
  const [open, setOpen] = useState(false), [read, setRead] = useState(0);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = () => setRead(Math.round((scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * 100));
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key); addEventListener("pointerdown", out); addEventListener("focusin", out);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", out); removeEventListener("focusin", out); };
  }, [open]);
  const list = (items: string[][], from: number, cls: string) => (
    <ul className={cls}>{items.map(([name, href], i) => <li key={name} style={{ "--i": i + from } as React.CSSProperties}><a href={href} aria-label={name} onClick={() => setOpen(false)}><Roll>{name}</Roll></a></li>)}</ul>
  );
  return (
    <><a href="#top" className="mark"><svg viewBox="0 0 26 20" width="26" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="5.5" cy="13.5" r="4.2" /><circle cx="20.5" cy="13.5" r="4.2" /><path d="M5.5 13.5L10 6h7.5l3 7.5M10 6l3 7.5h-7.5M13 13.5L17.5 6" strokeLinejoin="round" /></svg><span>AdventureWorks sales</span></a><header className="top">
      <a className="skip" href="#explorer">Skip to the sales explorer</a>
      <div className="pill-box" ref={box} data-open={open || undefined}>
        <div className="sheet" id="menu" inert={!open}><nav aria-label="Menu">{list(MAIN, 0, "sheet-main")}{list(MORE, MAIN.length, "sheet-more")}</nav></div>
        <div className="pill">
          <button ref={button} type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><MenuIcon open={open} size={20} strokeWidth={1.8} /><Swap>{open ? "Close" : "Menu"}</Swap></button>
          <span className="num" aria-hidden>{read}%</span>
        </div>
      </div>
      <a href={REPO} className="pill src">Code</a>
    </header></>
  );
}
