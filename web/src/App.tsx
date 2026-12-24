import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/affectui/segmented-control";
import { Select } from "@/components/affectui/select";
import { type DataColumn, SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { EvilAreaChart } from "@/components/evilcharts/charts/recharts-area-chart";
import { compactUsd, Footer, Header, int, pct, repo, Section, Stat, Swap, usd } from "@/ui/kit";
import sales from "./data/sales.json";

const { Area, Grid, Tooltip, XAxis, YAxis } = EvilAreaChart;
const REPO = "Adventure-works-dataset-project";
const { months, countries, categories } = sales;
const COLORS = ["var(--bikes)", "var(--accessories)", "var(--clothing)"];
const YEARS = [
  { value: "all", label: "All" },
  { value: "2015", label: "2015" },
  { value: "2016", label: "2016" },
  { value: "2017", label: "Jan to Jun 2017" },
];
const config = Object.fromEntries(categories.map((c, i) => [c, { label: c, colors: { light: [COLORS[i]] } }]));
const monthName = (m: string) => new Date(`${m}-15T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" });

function useSlice(year: string, country: string, on: boolean[]) {
  return useMemo(() => {
    const monthOk = months.map((m) => year === "all" || m.startsWith(year));
    const countryIdx = countries.indexOf(country);
    const mask = on.reduce((m, v, i) => m | (v ? 1 << i : 0), 0);
    const series = months.map((m) => ({ month: m, ...Object.fromEntries(categories.map((c) => [c, 0])) })) as Record<string, string | number>[];
    const byCat = categories.map(() => ({ revenue: 0, units: 0 }));
    const byCountry = countries.map(() => 0);
    const total = { revenue: 0, profit: 0, units: 0, returned: 0, orders: 0 };
    for (const [m, c, k, revenue, profit, units, returned] of sales.cube) {
      if (!monthOk[m] || !on[k]) continue;
      byCountry[c] += revenue;
      if (countryIdx >= 0 && c !== countryIdx) continue;
      series[m][categories[k]] = (series[m][categories[k]] as number) + revenue;
      byCat[k].revenue += revenue;
      byCat[k].units += units;
      total.revenue += revenue; total.profit += profit; total.units += units; total.returned += returned;
    }
    // Each order is counted once, even when it spans categories.
    for (const [m, c, orderMask, n] of sales.orders)
      if (monthOk[m] && (countryIdx < 0 || c === countryIdx) && orderMask & mask) total.orders += n;
    return { series: series.filter((_, i) => monthOk[i]), byCat, byCountry, total };
  }, [year, country, on]);
}

type Product = { name: string; category: string; units: number; revenue: number; profit: number; returnRate: number };

export default function App() {
  const [year, setYear] = useState("all");
  const [country, setCountry] = useState("all");
  const [on, setOn] = useState([true, true, true]);
  const { series, byCat, byCountry, total } = useSlice(year, country, on);

  const lead = byCat.reduce((best, c, i) => (c.revenue > byCat[best].revenue ? i : best), 0);
  const place = country === "all" ? "" : ` in ${country === "United States" || country === "United Kingdom" ? "the " : ""}${country}`;
  const share = total.revenue ? byCat[lead].revenue / total.revenue : 0;
  const headline = on.filter(Boolean).length > 1
    ? `${categories[lead]} brought in ${pct(share)} of ${compactUsd(total.revenue)} ${place ? `sold${place}` : "in sales"}`
    : `${categories[lead]} brought in ${compactUsd(total.revenue)}${place}`;

  const products = useMemo(() => {
    const map = new Map<string, Product & { returned: number }>();
    for (const [name, k, y, units, revenue, profit, returned] of sales.products as [string, number, number, number, number, number, number][]) {
      if ((year !== "all" && String(y) !== year) || !on[k]) continue;
      const p = map.get(name) ?? { name, category: categories[k], units: 0, revenue: 0, profit: 0, returnRate: 0, returned: 0 };
      p.units += units; p.revenue += revenue; p.profit += profit; p.returned += returned;
      map.set(name, p);
    }
    return [...map.values()].sort((a, b) => b.profit - a.profit).slice(0, 12).map(({ returned, ...p }) => ({ ...p, returnRate: returned / p.units }));
  }, [year, on]);

  const columns: DataColumn<Product>[] = [
    { key: "name", label: "Product", sortable: true },
    { key: "category", label: "Category", sortable: true },
    { key: "units", label: "Units", sortable: true, numeric: true, render: (v) => int(v as number) },
    { key: "revenue", label: "Revenue", sortable: true, numeric: true, render: (v) => usd(v as number) },
    { key: "profit", label: "Profit", sortable: true, numeric: true, render: (v) => usd(v as number) },
    { key: "returnRate", label: "Returned", sortable: true, numeric: true, render: (v) => pct(v as number, 1) },
  ];

  const toggle = (i: number) => setOn((cur) => {
    const next = cur.map((v, j) => (j === i ? !v : v));
    return next.some(Boolean) ? next : cur;
  });
  const maxCountry = Math.max(...byCountry);

  const sold = byCat.map((c, i) => ({ ...c, name: categories[i] })).filter((c) => c.units > 0);
  const popular = sold.reduce((a, b) => (b.units > a.units ? b : a), sold[0]);
  const mixTitle = sold.length < 2 ? `Only ${sold[0]?.name.toLowerCase() ?? "one category"} sold in this selection`
    : popular.name === categories[lead] ? `${popular.name} lead on both revenue and items sold`
    : `${popular.name} ${popular.name === "Clothing" ? "sells" : "sell"} the most items and ${popular.name === "Clothing" ? "brings" : "bring"} in ${pct(popular.revenue / total.revenue)} of revenue`;

  return (
    <div id="top">
      <Header title="AdventureWorks sales" source={repo(REPO)} />
      <main>
        <div className="wrap pt-6">
          <h1 className="m-0 min-h-[2.1em] max-w-[21ch] text-[clamp(2.2rem,5.6vw,4rem)] leading-[1.02] font-extrabold tracking-[-0.02em]"><Swap>{headline}</Swap></h1>

          <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-4">
            <SegmentedControl aria-label="Period" options={YEARS} value={year} onChange={setYear} size="lg" variant="tray" />
            <div className="w-full sm:w-56">
              <Select size="lg" options={[{ value: "all", label: "All countries" }, ...countries.map((c) => ({ value: c, label: c }))]} value={country} onChange={setCountry} />
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
            <Stat label="Revenue" value={total.revenue} format={usd} />
            <Stat label="Orders" value={total.orders} format={int} />
            <Stat label="Average order" value={total.orders ? total.revenue / total.orders : 0} format={usd} />
            <Stat label="Profit margin" value={total.revenue ? total.profit / total.revenue : 0} format={(n) => pct(n, 1)} />
            <Stat label="Units returned" value={total.units ? total.returned / total.units : 0} format={(n) => pct(n, 1)} />
          </dl>
        </div>

        <section aria-label="Revenue by month" className="wrap mt-8">
          <div className="rounded-[10px] border bg-(--panel) p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-xl font-bold">Revenue by month</h2>
              <div className="flex flex-wrap gap-x-5" role="group" aria-label="Categories shown">
                {categories.map((c, i) => (
                  <label key={c} className="flex min-h-11 cursor-pointer items-center gap-2 text-base">
                    <input type="checkbox" checked={on[i]} onChange={() => toggle(i)} className="size-4" style={{ accentColor: COLORS[i] }} />{c}
                  </label>
                ))}
              </div>
            </div>
            <EvilAreaChart key={`${year}${country}${on}`} data={series} config={config} stackType="stacked" curveType="monotone" className="mt-4 h-80 w-full">
              <Grid />
              <XAxis dataKey="month" tickFormatter={monthName} minTickGap={36} fontSize={14} />
              <YAxis tickFormatter={compactUsd} width={58} fontSize={14} />
              <Tooltip />
              {categories.map((c, i) => on[i] && <Area key={c} dataKey={c} variant="solid" strokeVariant="solid" areaProps={{ fillOpacity: 0.85 }} />)}
            </EvilAreaChart>
          </div>
        </section>

        <Section title={mixTitle} lead="Compare each category’s share of revenue with its share of items sold. The filters above apply here too.">
          <div className="grid gap-6">
            {(["revenue", "units"] as const).map((k) => {
              const sum = byCat.reduce((s, c) => s + c[k], 0) || 1;
              return (
                <div key={k}>
                  <div className="mb-2 font-semibold">{k === "revenue" ? "Revenue" : "Items sold"}</div>
                  <div className="flex h-14 gap-[2px] overflow-hidden rounded-lg">
                    {byCat.map((c, i) => c[k] > 0 && <div key={i} title={`${categories[i]} ${pct(c[k] / sum, 1)}`} style={{ width: pct(c[k] / sum, 2), background: COLORS[i], transition: "width 400ms cubic-bezier(0.16,1,0.3,1)" }} />)}
                  </div>
                  <ul className="m-0 mt-2 flex list-none flex-wrap gap-x-6 p-0">
                    {byCat.map((c, i) => on[i] && <li key={i} className="num flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: COLORS[i] }} />{categories[i]} {pct(c[k] / sum, 1)}</li>)}
                  </ul>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Where the orders came from" lead="Choose a country to filter the whole page. Choose it again to clear the filter.">
          <ul className="m-0 list-none p-0">
            {countries.map((c, i) => ({ c, v: byCountry[i] })).sort((a, b) => b.v - a.v).map(({ c, v }) => (
              <li key={c}>
                <button type="button" aria-pressed={country === c} onClick={() => setCountry(country === c ? "all" : c)}
                  className="grid min-h-12 w-full cursor-pointer grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3 rounded-lg border-0 bg-transparent px-2 text-left text-inherit hover:bg-(--wash) aria-pressed:bg-(--wash) aria-pressed:font-bold sm:grid-cols-[11rem_1fr_6rem]">
                  <span>{c}</span>
                  <span className="h-5 rounded-r-sm bg-(--accent)" style={{ width: `${(v / maxCountry) * 100}%`, opacity: country === "all" || country === c ? 1 : 0.3, transition: "width 400ms cubic-bezier(0.16,1,0.3,1), opacity 160ms" }} />
                  <span className="num text-right">{compactUsd(v)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="The 12 most profitable products" lead="Follows the period and category filters. Figures cover all countries.">
          <SortableDataTable rows={products} columns={columns} rowKey="name" defaultSort={{ key: "profit", direction: "desc" }} caption="Most profitable products" />
        </Section>

        <Section title="How the numbers are made" lead={`${int(sales.lines)} order lines from ${int(sales.customers)} customers, 1 January 2015 to 30 June 2017. AdventureWorks is Microsoft’s sample company, so none of these are real sales.`}>
          <div className="grid gap-x-12 gap-y-8 md:grid-cols-3">
            <div><h3 className="m-0 text-lg font-bold">Load</h3><p className="mt-1">Data Factory copies the CSV files to storage. Each row keeps its source file, batch and load time.</p><a className="link" href={repo(REPO, "azure_data_factory/pipeline_adventureworks_etl.json")}>See the pipeline</a></div>
            <div><h3 className="m-0 text-lg font-bold">Clean</h3><p className="mt-1">PySpark removes duplicates, sets types and joins products to their categories.</p><a className="link" href={repo(REPO, "databricks/pyspark_medallion_pipeline.py")}>See the PySpark job</a></div>
            <div><h3 className="m-0 text-lg font-bold">Model</h3><p className="mt-1">dbt builds one sales table with customer and product tables around it, and defines 17 data tests.</p><a className="link" href={repo(REPO, "dbt_project/models/schema.yml")}>See the tests</a></div>
          </div>
          <p className="mt-8 max-w-[62ch] text-(--soft)">This page doesn’t connect to Azure. <a className="link" href={repo(REPO, "scripts/export_site_data.py")}>A script</a> totals the same CSV files. Revenue is quantity times list price, and profit subtracts the listed product cost.</p>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
