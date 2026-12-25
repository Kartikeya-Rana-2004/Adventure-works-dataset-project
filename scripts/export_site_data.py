"""Aggregate the CSVs in data/ into the JSON the dashboard reads.

Every figure on the page comes from this file's output. Run from the repo root:
    python scripts/export_site_data.py
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web" / "src" / "data" / "sales.json"


def read(name):
    return pd.read_csv(ROOT / "data" / f"AdventureWorks_{name}.csv", encoding="latin1")


def findings(s, r, months):
    """Figures for the sections below the dashboard."""
    s = s.assign(day=pd.to_datetime(s.OrderDate))
    launch = pd.Timestamp("2016-07-01")
    mi = {m: i for i, m in enumerate(months)}

    # One row per product type, with sales and units for every month.
    t = s.groupby(["SubcategoryName", "CategoryName"]).agg(
        revenue=("revenue", "sum"), profit=("profit", "sum"), units=("OrderQuantity", "sum"), first=("day", "min"),
        products=("ProductName", "nunique"), orders=("OrderNumber", "nunique")).reset_index()
    back = r.groupby("SubcategoryName").ReturnQuantity.sum()
    monthly = s.groupby(["SubcategoryName", "month"]).agg(revenue=("revenue", "sum"), units=("OrderQuantity", "sum"))
    types = []
    for row in t.sort_values("revenue", ascending=False).itertuples():
        m = monthly.loc[row.SubcategoryName]
        types.append({"name": row.SubcategoryName, "category": row.CategoryName, "revenue": round(row.revenue), "profit": round(row.profit),
                      "units": int(row.units), "returned": int(back.get(row.SubcategoryName, 0)), "products": int(row.products),
                      "orders": int(row.orders), "first": str(row.first.date()),
                      "sales": [round(m.revenue.get(x, 0)) for x in months], "sold": [int(m.units.get(x, 0)) for x in months]})
    assert abs(sum(x["revenue"] for x in types) - s.revenue.sum()) < 20

    # Each order: size, number of different products, and what it holds.
    o = s.groupby("OrderNumber").agg(revenue=("revenue", "sum"), kinds=("ProductKey", "nunique"), day=("day", "min"),
                                     customer=("CustomerKey", "first"), groups=("CategoryName", "nunique"))
    o["bike"] = o.index.isin(s[s.CategoryName == "Bikes"].OrderNumber)
    o["month"] = o.day.dt.strftime("%Y-%m")
    by_month = o.groupby("month").agg(orders=("revenue", "size"), revenue=("revenue", "sum"), kinds=("kinds", "mean"))
    after = o[o.day >= launch]
    before = o[o.day < launch]

    # Customers: how concentrated the sales are, and first orders against later ones.
    c = o.groupby("customer").agg(revenue=("revenue", "sum"), orders=("revenue", "size"), first=("day", "min"))
    ranked = c.revenue.sort_values(ascending=False).cumsum() / c.revenue.sum()
    curve = [0] + [round(float(ranked.iloc[max(1, round(len(c) * q / 100)) - 1]), 4) for q in range(1, 101)]
    o["first"] = o.day == o.customer.map(c["first"])
    o["quarter"] = o.day.dt.year.astype(str) + " Q" + o.day.dt.quarter.astype(str)
    quarters = [[q, int(g["first"].sum()), int((~g["first"]).sum())] for q, g in o.groupby("quarter")]
    people = read("Customers").set_index("CustomerKey").join(c, how="inner")
    income = people.AnnualIncome.str.replace(r"[^0-9]", "", regex=True).astype(int)
    assert len(people) == len(c) and income.notna().all()
    buyers = set(s[s.CategoryName == "Bikes"].CustomerKey)
    bands = []
    for name, low, high in [("Up to $30K", 0, 30000), ("$31K to $60K", 30000, 60000), ("$61K to $90K", 60000, 90000), ("Over $90K", 90000, 10**9)]:
        g = people[(income > low) & (income <= high)]
        bands.append([name, len(g), round(float(g.revenue.mean()), 2), round(sum(k in buyers for k in g.index) / len(g), 4)])

    # What lands in the same order, since the wider range went on sale.
    kinds = s[s.day >= launch].drop_duplicates(["OrderNumber", "SubcategoryName"])[["OrderNumber", "SubcategoryName"]]
    pairs = kinds.merge(kinds, on="OrderNumber").groupby(["SubcategoryName_x", "SubcategoryName_y"]).size()
    names = [x["name"] for x in types]
    together = [[int(pairs.get((a, b), 0)) for b in names] for a in names]

    run = json.loads((ROOT / "evidence" / "local-run.json").read_text(encoding="utf8"))
    return {
        "types": types, "together": together,
        "orderMonths": [[int(by_month.orders[m]), round(by_month.revenue[m]), round(float(by_month.kinds[m]), 2)] for m in months],
        "launch": {"month": mi["2016-07"], "before": [len(before), round(before.revenue.mean(), 2), round(before.kinds.mean(), 2)],
                   "after": [len(after), round(after.revenue.mean(), 2), round(after.kinds.mean(), 2)],
                   "bikeOrders": int(after.bike.sum()), "bikeOrdersWithExtras": int((after.bike & (after.groups > 1)).sum())},
        "curve": curve, "quarters": quarters, "income": bands,
        "repeat": {"customers": int((c.orders > 1).sum()), "revenue": round(float(c.revenue[c.orders > 1].sum() / c.revenue.sum()), 4)},
        "halves": [[y, round(float(o[(o.day.dt.year == y) & (o.day.dt.month <= 6)].revenue.sum())), int(((o.day.dt.year == y) & (o.day.dt.month <= 6)).sum())] for y in (2015, 2016, 2017)],
        "run": {"customers": run["loaded"]["customers"]["added"], "lines": run["lines"], "again": run["lines_added_by_loading_again"],
                "tests": run["tests_run"], "failed": run["tests_failed"], "moved": run["history"]["customers_changed"],
                "before": run["history"]["sales_2016_before"], "overwritten": run["history"]["sales_2016_if_overwritten"], "kept": run["history"]["sales_2016_with_history"]},
        "productRows": len(read("Products")),
    }


def main():
    products = (
        read("Products")
        .merge(read("Product_Subcategories"), on="ProductSubcategoryKey")
        .merge(read("Product_Categories"), on="ProductCategoryKey")
    )
    territories = read("Territories").rename(columns={"SalesTerritoryKey": "TerritoryKey"})
    raw = pd.concat([read(f"Sales_{y}") for y in (2015, 2016, 2017)], ignore_index=True)
    s = raw.merge(products, on="ProductKey", validate="m:1").merge(territories, on="TerritoryKey", validate="m:1")
    assert len(s) == len(raw), "a sales line has no matching product or territory"

    s["month"] = pd.to_datetime(s.OrderDate).dt.strftime("%Y-%m")
    s["revenue"] = s.OrderQuantity * s.ProductPrice
    s["profit"] = s.OrderQuantity * (s.ProductPrice - s.ProductCost)

    r = read("Returns").merge(products, on="ProductKey").merge(territories, on="TerritoryKey")
    r["month"] = pd.to_datetime(r.ReturnDate).dt.strftime("%Y-%m")

    months = sorted(s.month.unique())
    countries = s.groupby("Country").revenue.sum().sort_values(ascending=False).index.tolist()
    cats = s.groupby("CategoryName").revenue.sum().sort_values(ascending=False).index.tolist()
    mi, ci, ki = ({v: i for i, v in enumerate(x)} for x in (months, countries, cats))

    cube = s.groupby(["month", "Country", "CategoryName"]).agg(
        revenue=("revenue", "sum"), profit=("profit", "sum"), units=("OrderQuantity", "sum"))
    returned = r.groupby(["month", "Country", "CategoryName"]).ReturnQuantity.sum()
    cube = cube.join(returned.rename("returned"), how="outer").fillna(0)

    # One order can span categories, so keep a bitmask per order. That lets the
    # page count distinct orders correctly under any category filter.
    s["bit"] = s.CategoryName.map(lambda c: 1 << ki[c])
    orders = s.drop_duplicates(["OrderNumber", "CategoryName"]).groupby("OrderNumber").agg(
        month=("month", "first"), country=("Country", "first"), mask=("bit", "sum"))
    order_counts = orders.groupby(["month", "country", "mask"]).size()

    s["year"] = s.month.str[:4]
    r["year"] = r.month.str[:4]
    prod = s.groupby(["ProductName", "CategoryName", "year"]).agg(
        units=("OrderQuantity", "sum"), revenue=("revenue", "sum"), profit=("profit", "sum"))
    prod = prod.join(r.groupby(["ProductName", "CategoryName", "year"]).ReturnQuantity.sum().rename("returned")).fillna(0)

    extra = findings(s, r, months)
    data = {**extra,
        "months": months, "countries": countries, "categories": cats,
        "firstDay": str(pd.to_datetime(s.OrderDate).min().date()),
        "lastDay": str(pd.to_datetime(s.OrderDate).max().date()),
        "customers": int(s.CustomerKey.nunique()), "lines": len(s),
        "cube": [[mi[m], ci[c], ki[k], round(v.revenue, 2), round(v.profit, 2), int(v.units), int(v.returned)]
                 for (m, c, k), v in cube.iterrows()],
        "orders": [[mi[m], ci[c], int(k), int(n)] for (m, c, k), n in order_counts.items()],
        "products": [[p, ki[c], int(y), int(v.units), round(v.revenue, 2), round(v.profit, 2), int(v.returned)]
                     for (p, c, y), v in prod.iterrows()],
    }
    OUT.write_text(json.dumps(data, separators=(",", ":")), encoding="utf8")
    n = s.OrderNumber.nunique()
    print(f"revenue {s.revenue.sum():,.0f}  orders {n:,}  AOV {s.revenue.sum()/n:,.2f}  "
          f"margin {s.profit.sum()/s.revenue.sum():.1%}  customers {data['customers']:,}  "
          f"returns {r.ReturnQuantity.sum()/s.OrderQuantity.sum():.2%}  range {data['firstDay']}..{data['lastDay']}")
    print(s.groupby("year").agg(rev=("revenue", "sum"), orders=("OrderNumber", "nunique")).round(0).to_string())
    print((s.groupby("CategoryName").revenue.sum() / s.revenue.sum()).round(4).to_dict())
    print(s.groupby("ProductName").profit.sum().nlargest(4).round(0).to_dict())


if __name__ == "__main__":
    main()
