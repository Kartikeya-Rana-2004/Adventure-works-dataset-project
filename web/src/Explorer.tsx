import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/affectui/segmented-control";
import { Select } from "@/components/affectui/select";
import { type DataColumn, SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { EvilAreaChart } from "@/components/evilcharts/charts/recharts-area-chart";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { CATEGORY, categories, countries, flat, int, monthName, months, pct, sales, short, usd } from "./data";
import { Head, Read, Section } from "./ui/kit";

const YEARS = [{ value: "all", label: "All" }, { value: "2015", label: "2015" }, { value: "2016", label: "2016" }, { value: "2017", label: "Half of 2017" }];
const config = Object.fromEntries(categories.map((c, i) => [c, { label: c, colors: flat(CATEGORY[i]) }]));
type Product = { name: string; category: string; units: number; revenue: number; profit: number; returnRate: number };

export function Explorer() {
  const [year, setYear] = useState("all"), [country, setCountry] = useState("all"), [on, setOn] = useState([true, true, true]);
  const { series, byCat, byCountry, total, grid } = useMemo(() => {
    const ok = months.map((m) => year === "all" || m.startsWith(year)), ci = countries.indexOf(country), mask = on.reduce((m, v, i) => m | (v ? 1 << i : 0), 0);
    const series = months.map((m) => ({ month: m, ...Object.fromEntries(categories.map((c) => [c, 0])) })) as Record<string, string | number>[];
    const byCat = categories.map(() => ({ revenue: 0, units: 0 })), byCountry = countries.map(() => 0), grid = countries.map(() => months.map(() => 0));
    const total = { revenue: 0, profit: 0, units: 0, returned: 0, orders: 0 };
    for (const [m, c, k, revenue, profit, units, returned] of sales.cube) {
      if (!on[k]) continue;
      grid[c][m] += revenue;
      if (!ok[m]) continue;
      byCountry[c] += revenue;
      if (ci >= 0 && c !== ci) continue;
      series[m][categories[k]] = Math.round((series[m][categories[k]] as number) + revenue);
      byCat[k].revenue += revenue; byCat[k].units += units;
      total.revenue += revenue; total.profit += profit; total.units += units; total.returned += returned;
    }
    // An order counts once, even when it holds products from two categories.
    for (const [m, c, bits, n] of sales.orders) if (ok[m] && (ci < 0 || c === ci) && bits & mask) total.orders += n;
    return { series: series.filter((_, i) => ok[i]), byCat, byCountry, total, grid };
  }, [year, country, on]);

  const products = useMemo(() => {
    const map = new Map<string, Product & { returned: number }>();
    for (const [name, k, y, units, revenue, profit, returned] of sales.products as [string, number, number, number, number, number, number][]) {
      if ((year !== "all" && String(y) !== year) || !on[k]) continue;
      const p = map.get(name) ?? { name, category: categories[k], units: 0, revenue: 0, profit: 0, returnRate: 0, returned: 0 };
      p.units += units; p.revenue += revenue; p.profit += profit; p.returned += returned; map.set(name, p);
    }
    return [...map.values()].sort((a, b) => b.profit - a.profit).slice(0, 12).map(({ returned, ...p }) => ({ ...p, returnRate: returned / p.units }));
  }, [year, on]);
  const columns: DataColumn<Product>[] = [
    { key: "name", label: "Product", sortable: true }, { key: "category", label: "Category", sortable: true },
    { key: "units", label: "Sold", sortable: true, numeric: true, render: (v) => int(v as number) }, { key: "revenue", label: "Sales", sortable: true, numeric: true, render: (v) => usd(v as number) },
    { key: "profit", label: "Profit", sortable: true, numeric: true, render: (v) => usd(v as number) }, { key: "returnRate", label: "Returned", sortable: true, numeric: true, render: (v) => pct(v as number, 1) },
  ];
  const toggle = (i: number) => setOn((cur) => { const next = cur.map((v, j) => (j === i ? !v : v)); return next.some(Boolean) ? next : cur; });
  const order = countries.map((c, i) => ({ c, i, v: byCountry[i] })).sort((a, b) => b.v - a.v), top = order[0].v || 1, hot = Math.max(...grid.flat());
  const stats: [string, number, (n: number) => string][] = [
    ["Sales", total.revenue, usd], ["Orders", total.orders, int], ["Average order", total.orders ? total.revenue / total.orders : 0, usd],
    ["Kept as profit", total.revenue ? total.profit / total.revenue : 0, (n) => pct(n, 1)], ["Items returned", total.units ? total.returned / total.units : 0, (n) => pct(n, 1)],
  ];

  return (
    <Section id="explorer" title="Look at any period, country or category" lead="The choices below change every figure and chart in this part of the page.">
      <div className="filters">
        <SegmentedControl aria-label="Period" options={YEARS} value={year} onChange={setYear} size="lg" variant="tray" />
        <div className="w-full sm:w-56"><Select size="lg" aria-label="Country" options={[{ value: "all", label: "All countries" }, ...countries.map((c) => ({ value: c, label: c }))]} value={country} onChange={setCountry} /></div>
        <div className="flex flex-wrap gap-x-5" role="group" aria-label="Categories">{categories.map((c, i) => <label key={c} className="flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" checked={on[i]} onChange={() => toggle(i)} className="size-4" style={{ accentColor: CATEGORY[i] }} />{c}</label>)}</div>
      </div>
      <dl className="num mt-10 mb-0 grid grid-cols-2 gap-x-8 gap-y-7 sm:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        {stats.map(([a, v, f]) => <div key={a}><dt className="text-(--soft)">{a}</dt><dd className="m-0 text-[clamp(1.6rem,2.6vw,2.25rem)] leading-tight tracking-[-0.04em]"><AnimatedNumber value={v} format={f} duration={0.5} startOnView={false} /></dd></div>)}
      </dl>
      <div className="mt-10"><Head title="Sales by month" />
        <EvilAreaChart key={`${year}${country}${on}`} data={series} config={config} stackType="stacked" curveType="monotone" className="h-80 w-full" chartProps={{ margin: { left: 0, right: 8, top: 8 } }}>
          <EvilAreaChart.Grid strokeDasharray="0" /><EvilAreaChart.XAxis dataKey="month" tickFormatter={(m) => monthName(m)} minTickGap={40} fontSize={15} /><EvilAreaChart.YAxis tickFormatter={short} width={62} fontSize={15} /><EvilAreaChart.Tooltip />
          {categories.map((c, i) => on[i] && <EvilAreaChart.Area key={c} dataKey={c} variant="solid" strokeVariant="solid" areaProps={{ fillOpacity: 0.9 }} />)}
        </EvilAreaChart></div>

      <div className="mt-16"><Head title="Sales by country" note="Choose a country to see only its orders. In the grid, each square is a month and darker means more sales." />
        <ul className="lands num">{order.map(({ c, i, v }) => (
          <li key={c}><button type="button" aria-pressed={country === c} onClick={() => setCountry(country === c ? "all" : c)}>
            <span>{c}</span><span className="bar"><i style={{ width: `${(v / top) * 100}%` }} /></span><span className="text-right">{short(v)}</span>
            <span className="cells" role="img" aria-label={`Monthly sales in ${c}, highest ${short(Math.max(...grid[i]))}`}>{grid[i].map((g, m) => <i key={m} title={`${monthName(months[m])}: ${short(g)}`} style={{ background: `color-mix(in oklab, var(--accent) ${Math.round(6 + (g / hot) * 94)}%, white)`, opacity: year === "all" || months[m].startsWith(year) ? 1 : 0.25 }} />)}</span>
          </button></li>))}</ul></div>

      <div className="table-box mt-16"><Head title="The 12 products that earned the most profit" note="Follows the period and category choices, for all countries together." />
        <SortableDataTable rows={products} columns={columns} rowKey="name" defaultSort={{ key: "profit", direction: "desc" }} caption="Most profitable products" /></div>
      <Read>{total.revenue > 0 && byCat[0].units > 0 && on.filter(Boolean).length > 1 ? <>In this selection bikes are <b>{pct(byCat[0].units / total.units)}</b> of items sold and <b>{pct(byCat[0].revenue / total.revenue)}</b> of sales.</> : <>Turn on more than one category to compare them.</>}</Read>
    </Section>
  );
}
