import { useMemo, useState } from "react";
import { ReferenceLine } from "recharts";
import { EvilAreaChart } from "@/components/evilcharts/charts/recharts-area-chart";
import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart";
import { EvilLineChart } from "@/components/evilcharts/charts/recharts-line-chart";
import { ChartTooltip, ChartTooltipContent } from "@/components/evilcharts/ui/recharts-tooltip";
import { RangeSlider } from "@/components/motion/range-slider";
import { Select } from "@/components/affectui/select";
import { Art } from "./art";
import { colorOf, flat, int, monthName, months, pct, sales, short, total, types, usd } from "./data";
import { Head, Key, Read, Section } from "./ui/kit";
import { usePhone } from "./ui/phone";

const { launch, halves, repeat } = sales;
const money = (label: (r: any) => string, f: (n: number) => string, names: Record<string, string>) => (
  <ChartTooltip cursor={{ stroke: "var(--line-strong)" }} content={<ChartTooltipContent labelFormatter={(_, p) => p?.[0] && label(p[0].payload)}
    formatter={(v, n) => <span className="num flex w-full justify-between gap-5"><span className="text-(--soft)">{names[String(n)] ?? names.y}</span><span>{f(Number(v))}</span></span>} />} />);
const Launch = () => <ReferenceLine x="2016-07" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="3 3" />;

export function JulySection() {
  const rows = months.map((month, i) => ({ month, orders: sales.orderMonths[i][0], value: Math.round(sales.orderMonths[i][1] / sales.orderMonths[i][0]) }));
  const before = launch.before[0] / 18, after = launch.after[0] / 12;
  const axis = <EvilBarChart.XAxis dataKey="month" tickFormatter={(m) => monthName(m)} minTickGap={40} fontSize={15} />;
  return (
    <Section id="launch" title="In July 2016 the shop started selling more than two kinds of bike" lead={`Until then it sold road and mountain bikes, one per order. That month it added touring bikes and ${types.filter((t) => t.category !== "Bikes").length} types of accessories and clothing.`}>
      <div className="grid gap-x-14 gap-y-14 lg:grid-cols-2">
        <div><Head title="Orders went up" note="Orders each month. The dashed line marks July 2016." />
          <EvilBarChart data={rows} config={{ orders: { label: "Orders", colors: flat("var(--bikes)") } }} barRadius={3} barCategoryGap={3} className="h-72 w-full" chartProps={{ margin: { left: 0, right: 8, top: 8 } }}>
            <EvilBarChart.Grid strokeDasharray="0" />{axis}<EvilBarChart.YAxis width={52} tickFormatter={int} fontSize={15} />{money((r) => monthName(r.month, true), int, { orders: "Orders" })}<EvilBarChart.Bar dataKey="orders" />{Launch()}
          </EvilBarChart></div>
        <div><Head title="The average order got smaller" note="Average value of an order each month." />
          <EvilLineChart data={rows} config={{ value: { label: "Average order", colors: flat("var(--bikes)") } }} className="h-72 w-full" chartProps={{ margin: { left: 0, right: 8, top: 8 } }}>
            <EvilLineChart.Grid strokeDasharray="0" /><EvilLineChart.XAxis dataKey="month" tickFormatter={(m) => monthName(m)} minTickGap={40} fontSize={15} /><EvilLineChart.YAxis width={62} domain={[0, 4000]} ticks={[0, 1000, 2000, 3000, 4000]} tickFormatter={(v) => usd(v)} fontSize={15} />{money((r) => monthName(r.month, true), usd, { value: "Average order" })}<EvilLineChart.Line dataKey="value" strokeWidth={2.5} />{Launch()}
          </EvilLineChart></div>
      </div>
      <Read>The shop went from <b>{int(before)}</b> orders a month to <b>{int(after)}</b>, and the average order from <b>{usd(launch.before[1])}</b> to <b>{usd(launch.after[1])}</b>. Orders grew faster than their value fell. January to June brought {short(halves[1][1])} in 2016 and <b>{short(halves[2][1])}</b> in 2017.</Read>
    </Section>
  );
}

const BIKES = types.filter((t) => t.category === "Bikes"), LINES = ["var(--bikes)", "var(--clothing)", "var(--accessories)"];
export function BikePrices() {
  const rows = months.map((month, i) => ({ month, ...Object.fromEntries(BIKES.map((b, k) => [`b${k}`, b.sold[i] ? Math.round(b.sales[i] / b.sold[i]) : null])) })) as Record<string, string | number | null>[];
  const at = (k: number, i: number) => BIKES[k].sales[i] / BIKES[k].sold[i];
  return (
    <Section title="People moved to cheaper bikes" lead="The files list one price for each product, so they never show a bike marked down. The average fell because more of the cheaper models sold.">
      <div className="mb-5"><Key items={BIKES.map((b, i) => [b.name, LINES[i]])} /></div>
      <EvilLineChart data={rows} config={Object.fromEntries(BIKES.map((b, i) => [`b${i}`, { label: b.name, colors: flat(LINES[i]) }]))} className="h-80 w-full" chartProps={{ margin: { left: 0, right: 8, top: 8 } }}>
        <EvilLineChart.Grid strokeDasharray="0" /><EvilLineChart.XAxis dataKey="month" tickFormatter={(m) => monthName(m)} minTickGap={40} fontSize={15} /><EvilLineChart.YAxis width={62} domain={[0, 4000]} ticks={[0, 1000, 2000, 3000, 4000]} tickFormatter={(v) => usd(v)} fontSize={15} />
        {money((r) => monthName(r.month, true), usd, Object.fromEntries(BIKES.map((b, i) => [`b${i}`, b.name])))}
        {BIKES.map((_, i) => <EvilLineChart.Line key={i} dataKey={`b${i}`} strokeWidth={2.5} />)}
      </EvilLineChart>
      <Read>In January 2015 the average road bike cost <b>{usd(at(0, 0))}</b>. By June 2017 it was <b>{usd(at(0, 29))}</b>. Mountain bikes went from {usd(at(1, 0))} to {usd(at(1, 29))}.</Read>
    </Section>
  );
}

export function TypesSection() {
  const [by, setBy] = useState<"revenue" | "margin" | "returns">("revenue");
  const val = (t: (typeof types)[0]) => (by === "revenue" ? t.revenue : by === "margin" ? t.profit / t.revenue : t.returned / t.units);
  const rows = [...types].sort((a, b) => val(b) - val(a)), top = val(rows[0]);
  const say = { revenue: <>Three kinds of bike make up <b>{pct(BIKES.reduce((s, b) => s + b.revenue, 0) / total, 1)}</b> of sales. Tires, tubes and helmets come next, a long way behind.</>, margin: <>Most accessories keep about <b>63 cents</b> of every dollar after the cost of the product. Bikes keep 38 to 46 cents, and jerseys only 28.</>, returns: <>Shorts come back most often, but they sold under 1,000 pairs, so a few returns move that figure. Among products that sold more than 1,000, <b>touring bikes</b> come back most.</> }[by];
  return (
    <Section id="types" title="Bikes bring in the money and accessories keep more of it" lead="All 17 types of product, ranked three ways.">
      <div className="chips" role="group" aria-label="Rank by">{([["revenue", "Sales"], ["margin", "Share kept as profit"], ["returns", "Share returned"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)}>{n}</button>)}</div>
      <ul className="rank num">{rows.map((t) => <li key={t.name}><span className="tile"><Art name={t.name} /></span><span>{t.name}</span><span className="bar"><i style={{ width: `${(val(t) / top) * 100}%`, background: colorOf(t.category) }} /></span><span className="text-right">{by === "revenue" ? short(t.revenue) : pct(val(t), 1)}</span></li>)}</ul>
      <div className="mt-6"><Key items={[["Bikes", "var(--bikes)"], ["Accessories", "var(--accessories)"], ["Clothing", "var(--clothing)"]]} /></div>
      <Read>{say}</Read>
    </Section>
  );
}

export function CustomersSection() {
  const [top, setTop] = useState(10), rows = sales.curve.map((y, x) => ({ x, y: Math.round(y * 1000) / 10 })), n = Math.round((sales.customers * top) / 100);
  const quarters = sales.quarters.map(([q, first, later]) => ({ q: String(q).replace(/(\d+) (Q\d)/, "$2 $1"), first: Number(first), later: Number(later) })), last = quarters[quarters.length - 1], most = Math.max(...sales.income.map((b) => b[2] as number));
  return (
    <Section id="customers" title={<>A third of customers came back, and they account for {pct(repeat.revenue)} of sales</>} lead={`Of ${int(sales.customers)} customers, ${int(repeat.customers)} ordered more than once.`}>
      <div className="grid gap-x-14 gap-y-16 lg:grid-cols-2">
        <div><Head title="How much the biggest customers spend" note="Drag to pick a share of customers, starting with those who spent the most." />
          <p className="num mt-0 mb-4 text-[1.5rem] leading-snug tracking-[-0.03em]">The top {top}% ({int(n)} people) brought in {pct(sales.curve[top], 1)} of sales</p>
          <RangeSlider value={top} onValueChange={setTop} min={1} max={100} step={1} showTicks={false} aria-label="Share of customers, biggest spenders first" formatValueText={(v: number) => `Top ${v}% of customers`} />
          <EvilAreaChart data={rows} config={{ y: { label: "Share of sales", colors: flat("var(--bikes)") } }} className="mt-5 h-60 w-full" chartProps={{ margin: { left: 0, right: 14, top: 8 } }}>
            <EvilAreaChart.Grid strokeDasharray="0" /><EvilAreaChart.XAxis dataKey="x" type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} fontSize={15} /><EvilAreaChart.YAxis width={54} domain={[0, 100]} tickFormatter={(v) => `${v}%`} fontSize={15} />
            {money((r) => `Top ${r.x}% of customers`, (v) => `${v}%`, { y: "Share of sales" })}<EvilAreaChart.Area dataKey="y" strokeVariant="solid" strokeWidth={2.5} areaProps={{ isAnimationActive: false } as never} /><ReferenceLine x={top} stroke="var(--ink)" strokeWidth={1.5} />
          </EvilAreaChart></div>
        <div><Head title="First orders and repeat orders" note="Orders in each quarter of the year." />
          <Key items={[["First order", "var(--bikes)"], ["Repeat order", "var(--clothing)"]]} />
          <EvilBarChart data={quarters} config={{ first: { label: "First order", colors: flat("var(--bikes)") }, later: { label: "Repeat order", colors: flat("var(--clothing)") } }} stackType="stacked" barRadius={3} barCategoryGap={8} className="mt-5 h-72 w-full" chartProps={{ margin: { left: 0, right: 8, top: 8 } }}>
            <EvilBarChart.Grid strokeDasharray="0" /><EvilBarChart.XAxis dataKey="q" minTickGap={18} fontSize={15} /><EvilBarChart.YAxis width={52} tickFormatter={int} fontSize={15} />{money((r) => r.q, int, { first: "First order", later: "Repeat order" })}<EvilBarChart.Bar dataKey="first" /><EvilBarChart.Bar dataKey="later" />
          </EvilBarChart>
          <Read>Nobody in the files ordered twice before July 2016. By spring 2017, repeat orders were <b>{pct(last.later / (last.first + last.later))}</b> of the total.</Read></div>
      </div>
      <div className="mt-16"><Head title="Average spending by yearly income" />
        <ul className="income num">{sales.income.map(([name, count, mean, bike]) => <li key={name as string}><span>{name}</span><span className="bar"><i style={{ width: `${((mean as number) / most) * 100}%` }} /></span><span><b className="font-medium">{usd(mean as number)}</b> <span className="text-(--soft)">from each of {int(count as number)} customers</span></span></li>)}</ul>
        <Read>Customers earning over $90,000 spent {(((sales.income[3][2] as number) / (sales.income[0][2] as number) - 1) * 100).toFixed(0)}% more than those earning up to $30,000. They weren't much likelier to have bought a bike: {pct(sales.income[3][3] as number)} had, against {pct(sales.income[0][3] as number)}.</Read></div>
    </Section>
  );
}

const HEAT = types.map((t, i) => ({ t, i, n: sales.together[i][i] })).sort((a, b) => b.n - a.n).slice(0, 9);
export function TogetherSection() {
  const share = launch.bikeOrdersWithExtras / launch.bikeOrders;
  const [cell, setCell] = useState<[number, number]>(() => [HEAT.findIndex((h) => h.t.name === "Helmets"), HEAT.findIndex((h) => h.t.name === "Tires and Tubes")]);
  const cells = useMemo(() => HEAT.map((a) => HEAT.map((b) => (a === b ? null : sales.together[a.i][b.i] / a.n))), []);
  const narrow = usePhone(820), [r, c] = cell, a = HEAT[r], b = HEAT[c];
  return (
    <Section id="together" title={`${pct(share)} of bike orders include something else`} lead={`Since July 2016, ${int(launch.bikeOrdersWithExtras)} of ${int(launch.bikeOrders)} bike orders also had an accessory or a piece of clothing in them.`}>
      <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {narrow ? <div><Select size="lg" aria-label="Product in the order" options={HEAT.map((h, i) => ({ value: String(i), label: h.t.name }))} value={String(r)} onChange={(v) => setCell([Number(v), Number(v) === c ? (c + 1) % HEAT.length : c])} />
          <ul className="pairs num" aria-label={`Bought with ${a.t.name}`}>{HEAT.map((h, x) => ({ h, x, v: cells[r][x] })).filter((o) => o.v != null).sort((p, q) => q.v! - p.v!).map(({ h, x, v }) => <li key={x}><span>{h.t.name}</span><span>{pct(v!)}</span><span className="bar"><i style={{ width: pct(Math.min(1, v!), 1) }} /></span></li>)}</ul></div>
        : <div><table className="heat num">
          <thead><tr><td />{HEAT.map((h) => <th key={h.t.name} scope="col"><span>{h.t.name}</span></th>)}</tr></thead>
          <tbody>{HEAT.map((h, y) => <tr key={h.t.name}><th scope="row">{h.t.name}</th>{cells[y].map((v, x) => <td key={x}>{v == null ? <span className="same" /> : <button type="button" aria-pressed={r === y && c === x} aria-label={`${pct(v)} of orders with ${h.t.name} also had ${HEAT[x].t.name}`} onPointerEnter={() => setCell([y, x])} onFocus={() => setCell([y, x])} onClick={() => setCell([y, x])}
            style={{ background: `color-mix(in oklab, var(--accent) ${Math.round(5 + Math.min(1, v / 0.6) * 95)}%, white)`, color: v > 0.5 ? "var(--white)" : "var(--ink)" }}>{Math.round(v * 100)}</button>}</td>)}</tr>)}</tbody>
        </table></div>}
        {!narrow && <div className="lg:pt-24" aria-live="polite"><div className="flex items-center gap-3"><span className="tile big"><Art name={a.t.name} /></span><span className="text-3xl text-(--soft)">+</span><span className="tile big"><Art name={b.t.name} /></span></div>
          <p className="mt-5 mb-0 text-[1.375rem] leading-snug tracking-[-0.02em]">{pct(sales.together[a.i][b.i] / a.n)} of orders with {a.t.name.toLowerCase()} also had {b.t.name.toLowerCase()}.</p><p className="num mt-2 mb-0 text-(--soft)">{int(sales.together[a.i][b.i])} of {int(a.n)} orders</p></div>}
      </div>
      <Read>{narrow ? `Each bar is the share of orders with ${a.t.name.toLowerCase()} that also had that product. Choose another product to compare.` : `Read each row from the left. The number is the share, in percent, of orders with that product that also had the one above. Point at or tap a square to spell it out.`}</Read>
    </Section>
  );
}
