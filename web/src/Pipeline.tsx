import { useEffect, useRef, useState } from "react";
import { SlopeChart } from "@/components/arc/slope-chart/slope-chart";
import { int, sales, short } from "./data";
import { file, Read } from "./ui/kit";

const { run } = sales;
/** Black at first, then white, while four big cards stack on top of each other. */
export function Pipeline() {
  const box = useRef<HTMLElement>(null), cards = useRef<HTMLDivElement>(null), [light, setLight] = useState(false);
  useEffect(() => {
    const f = () => setLight(cards.current!.getBoundingClientRect().top < innerHeight * 0.55);
    f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, []);
  const jobs = Object.keys(run.kept) as (keyof typeof run.kept)[];
  return (
    <section ref={box} id="pipeline" className="line" data-light={light || undefined}>
      <div className="wrap pt-28 pb-24 sm:pt-40">
        <p className="m-0 max-w-[34ch] text-[clamp(1.3rem,2.2vw,1.9rem)] leading-snug tracking-[-0.02em]">Ten files arrive with prices stored as text, no totals and customers who may change. Four steps turn them into one table people can trust.</p>
        <h2 tabIndex={-1} className="big mt-10 mb-0 outline-none">How the numbers are made</h2>
      </div>
      <div ref={cards} className="stack">
        <article style={{ background: "var(--lilac)" }}>
          <h3 className="big">Load</h3><p>Azure Data Factory copies every file as it arrives. Nothing is changed, so any later step can be redone from the original.</p>
          <pre className="pic" tabIndex={0} aria-label="First lines of a raw sales file">{`AdventureWorks_Sales_2016.csv\n\nOrderDate,OrderNumber,ProductKey,...\n1/1/2016,SO48797,385,...\n\n+ source file\n+ batch number\n+ time loaded`}</pre>
          <ul><li>{int(run.lines)} order lines</li><li>{int(run.customers)} customers</li><li>{sales.productRows} products</li><li><a href={file("azure_data_factory/pipeline_adventureworks_etl.json")}>Data Factory pipeline</a></li></ul>
        </article>
        <article style={{ background: "var(--lime)" }}>
          <h3 className="big">Clean</h3><p>A PySpark job turns text into proper dates and numbers, removes duplicates and matches each product to its category.</p>
          <div className="pic fix">{[['"$90,000 "', "90000"], ['"1/1/2016"', "2016-01-01"], ["Subcategory 31", "Helmets, Accessories"]].map(([a, b]) => <p key={a}><span>{a}</span><span>{b}</span></p>)}</div>
          <ul><li>Text to numbers and dates</li><li>Duplicates removed</li><li>Categories matched</li><li><a href={file("databricks/pyspark_medallion_pipeline.py")}>PySpark job</a></li></ul>
        </article>
        <article style={{ background: "var(--sky)" }}>
          <h3 className="big">Model</h3><p>dbt, a tool for building tables, makes one sales table with customers and products beside it. Every chart question becomes a short query.</p>
          <svg className="pic" viewBox="0 0 420 300" role="img" aria-label="The sales table links to a customers table and a products table"><path d="M110 88C110 170 150 150 190 160M310 88C310 170 270 150 230 160" stroke="#aec4f6" strokeWidth="2.5" fill="none" />
            {[[22, 40, "customers", int(run.customers)], [222, 40, "products", int(sales.productRows)], [122, 160, "sales", int(run.lines)]].map(([x, y, n, c]) => <g key={n as string}><rect x={x} y={y} width="176" height="92" rx="10" fill={n === "sales" ? "#dcff5c" : "#26262a"} /><text x={(x as number) + 18} y={(y as number) + 38} fontSize="22" fill={n === "sales" ? "#0c0c0d" : "#fff"}>{n}</text><text x={(x as number) + 18} y={(y as number) + 68} fontSize="17" fill={n === "sales" ? "#33363a" : "#b9b9c0"}>{c} rows</text></g>)}</svg>
          <ul><li>One row for each order line</li><li>Old customer details kept</li><li><a href={file("dbt_project/models/marts/fct_sales.sql")}>dbt sales table</a></li></ul>
        </article>
        <article style={{ background: "var(--teal)" }}>
          <h3 className="big">Check</h3><p>Tests look for missing values, repeated keys and sales with no matching product or customer. The files are then loaded a second time to be sure nothing doubles.</p>
          <div className="pic checks" role="img" aria-label={`${run.tests} tests passed`}>{Array.from({ length: run.tests }, (_, i) => <svg key={i} viewBox="0 0 24 24" fill="none" stroke="#dcff5c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>)}</div>
          <ul><li>{run.tests} of {run.tests} tests pass</li><li>{run.again} lines added by loading again</li><li><a href={file("local_run/warehouse.py")}>Local run</a></li><li><a href={file("evidence/local-run.json")}>Saved results</a></li></ul>
        </article>
      </div>

      <div className="wrap pt-28 sm:pt-40">
        <h2 className="m-0 max-w-[24ch] text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.04] tracking-[-0.045em]">Why old customer details are kept</h2>
        <div className="mt-10 grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div className="text-[1.125rem] text-(--soft)"><p className="mt-0">People change jobs. If the new job simply replaces the old one, last year's report changes too, because old sales move to the new job title.</p>
            <p className="mt-4 mb-0">I tested this with a made-up change, moving {int(run.moved)} skilled manual workers into management on January 1, 2017. Replacing the old job shifts <span className="text-(--ink)">{short(run.overwritten.Management - run.before.Management)}</span> of 2016 sales from one group to the other. Keeping both versions leaves 2016 as it was.</p></div>
          <SlopeChart label="2016 sales by job, before and after the made-up change" startLabel="2016 as sold" endLabel="If replaced" ranks={false} highlightKey="Management" height={380} formatValue={short} data={jobs.map((k) => ({ key: k, label: k, start: Math.round(run.before[k]), end: Math.round(run.overwritten[k]) }))} />
        </div>
        <Read>Point at or tap a line to name it. Clerical, manual and professional don't move because nobody in those jobs was changed.</Read>
      </div>
    </section>
  );
}
