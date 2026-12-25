import type { ReactNode } from "react";
export const PORTFOLIO = "https://kartikeya-rana.kartikeya-rana-portfolio.workers.dev/";
export const REPO = "https://github.com/Kartikeya-Rana-2004/Adventure-works-dataset-project";
export const file = (path: string) => `${REPO}/blob/main/${path}`;

export function Section({ title, lead, children, id }: { title: ReactNode; lead?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="wrap scroll-mt-16 pt-28 sm:pt-40">
      <h2 tabIndex={-1} className="m-0 max-w-[24ch] text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.04] tracking-[-0.045em] outline-none">{title}</h2>
      {lead && <p className="mt-5 mb-0 max-w-[60ch] text-[1.125rem] text-(--soft)">{lead}</p>}
      <div className="mt-12">{children}</div>
    </section>
  );
}
export function Head({ title, note }: { title: string; note?: ReactNode }) {
  return <div className="mb-5"><h3 className="m-0 text-[1.25rem] tracking-[-0.02em]">{title}</h3>{note && <p className="mt-1 mb-0 max-w-[56ch] text-(--soft)">{note}</p>}</div>;
}
export function Read({ children }: { children: ReactNode }) { return <p className="mt-5 mb-0 max-w-[60ch] text-(--soft) [&_b]:font-medium [&_b]:text-(--ink)">{children}</p>; }
export function Key({ items }: { items: [string, string][] }) {
  return <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0">{items.map(([n, c]) => <li key={n} className="flex items-center gap-2"><i aria-hidden className="size-3 rounded-[3px]" style={{ background: c }} />{n}</li>)}</ul>;
}
