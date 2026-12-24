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

    data = {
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
