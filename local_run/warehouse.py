"""Run the bronze, silver and gold steps on this computer, then the project's own dbt tests.

    python local_run/warehouse.py [--database warehouse.sqlite]

It follows the same steps as databricks/pyspark_medallion_pipeline.py and the dbt models, in SQLite,
so the design can be run and checked without an Azure account. It is not a run of Spark or dbt.
"""
import argparse
import csv
from datetime import datetime
import json
from pathlib import Path
import sqlite3

import yaml

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FIRST, FOREVER = "2015-01-01", "9999-12-31"
WATCHED = ("AnnualIncome", "TotalChildren", "Occupation", "EmailAddress", "FullName")  # a change in any of these is a new version

GOLD = """
CREATE TABLE dim_products (ProductKey INTEGER PRIMARY KEY, ProductSKU TEXT, ProductName TEXT NOT NULL, ModelName TEXT, ProductColor TEXT,
  ProductCost REAL NOT NULL, ProductPrice REAL NOT NULL, UnitMargin REAL, SubcategoryName TEXT, CategoryName TEXT);
CREATE TABLE dim_customers (customer_sk INTEGER PRIMARY KEY, CustomerKey INTEGER NOT NULL, FullName TEXT, EmailAddress TEXT, AnnualIncome REAL,
  TotalChildren INTEGER, Occupation TEXT, effective_start_date TEXT NOT NULL, effective_end_date TEXT NOT NULL, is_current INTEGER NOT NULL);
CREATE UNIQUE INDEX one_current_version ON dim_customers (CustomerKey) WHERE is_current;
CREATE TABLE dim_territories (TerritoryKey INTEGER PRIMARY KEY, Region TEXT, Country TEXT, Continent TEXT);
CREATE TABLE fct_sales (OrderNumber TEXT NOT NULL, OrderLineItem INTEGER NOT NULL, OrderDate TEXT NOT NULL, CustomerKey INTEGER NOT NULL, ProductKey INTEGER NOT NULL,
  TerritoryKey INTEGER NOT NULL, OrderQuantity INTEGER NOT NULL, GrossRevenue REAL NOT NULL, TotalCost REAL NOT NULL, PRIMARY KEY (OrderNumber, OrderLineItem));
CREATE TABLE fct_returns (ReturnDate TEXT NOT NULL, TerritoryKey INTEGER NOT NULL, ProductKey INTEGER NOT NULL, ReturnQuantity INTEGER NOT NULL);
"""


def bronze(name):
    """The rows exactly as they arrived, all text, with the file they came from."""
    path = DATA / f"AdventureWorks_{name}.csv"
    with open(path, encoding="latin1", newline="") as f:
        return [{**row, "_source_file": path.name} for row in csv.DictReader(f)]


def day(text):
    return datetime.strptime(text, "%m/%d/%Y").date().isoformat()


def money(text):
    """'$90,000 ' is how the file writes an income. A plain cast to a number gives nothing."""
    return float(text.replace("$", "").replace(",", "").strip())


def silver_customers(rows):
    out = {}
    for r in rows:
        out.setdefault(int(r["CustomerKey"]), {
            "FullName": " ".join(x for x in (r["Prefix"], r["FirstName"], r["LastName"]) if x), "EmailAddress": r["EmailAddress"].strip().lower(),
            "AnnualIncome": money(r["AnnualIncome"]), "TotalChildren": int(r["TotalChildren"]), "Occupation": r["Occupation"]})
    return out


def apply_customers(db, customers, when):
    """Type 2 history. A changed customer's old row is closed the day the new one starts."""
    now = {r["CustomerKey"]: r for r in db.execute("SELECT * FROM dim_customers WHERE is_current")}
    if now and max(r["effective_start_date"] for r in now.values()) > when:
        raise ValueError("customers have already been loaded for a later day")
    added = changed = 0
    with db:
        for key, new in customers.items():
            old = now.get(key)
            if old and all(old[c] == new[c] for c in WATCHED):
                continue
            if old and old["effective_start_date"] == when:
                raise ValueError(f"customer {key} already has a different version from {when}")
            if old:
                db.execute("UPDATE dim_customers SET effective_end_date = ?, is_current = 0 WHERE customer_sk = ?", (when, old["customer_sk"]))
            db.execute(f"INSERT INTO dim_customers (CustomerKey, {', '.join(WATCHED)}, effective_start_date, effective_end_date, is_current) VALUES (?,?,?,?,?,?,?,?,1)",
                       (key, *(new[c] for c in WATCHED), when, FOREVER))
            added += old is None
            changed += old is not None
    return {"added": added, "changed": changed}


def load_sales(db, rows):
    """Loading the same lines again changes nothing, because an order line can only exist once."""
    price = {r["ProductKey"]: (r["ProductPrice"], r["ProductCost"]) for r in db.execute("SELECT * FROM dim_products")}
    before = db.total_changes
    with db:
        db.executemany("INSERT INTO fct_sales VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING", (
            (r["OrderNumber"], int(r["OrderLineItem"]), day(r["OrderDate"]), int(r["CustomerKey"]), int(r["ProductKey"]), int(r["TerritoryKey"]), int(r["OrderQuantity"]),
             int(r["OrderQuantity"]) * price[int(r["ProductKey"])][0], int(r["OrderQuantity"]) * price[int(r["ProductKey"])][1]) for r in rows))
    return db.total_changes - before


def build(path=":memory:"):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.executescript(GOLD)
    subs = {r["ProductSubcategoryKey"]: r for r in bronze("Product_Subcategories")}
    cats = {r["ProductCategoryKey"]: r["CategoryName"] for r in bronze("Product_Categories")}
    steps = {}
    with db:
        for r in bronze("Products"):
            sub, cost, price = subs[r["ProductSubcategoryKey"]], float(r["ProductCost"]), float(r["ProductPrice"])
            db.execute("INSERT INTO dim_products VALUES (?,?,?,?,?,?,?,?,?,?)", (int(r["ProductKey"]), r["ProductSKU"], r["ProductName"], r["ModelName"], r["ProductColor"], cost, price, price - cost, sub["SubcategoryName"], cats[sub["ProductCategoryKey"]]))
        db.executemany("INSERT INTO dim_territories VALUES (?,?,?,?)", [(int(r["SalesTerritoryKey"]), r["Region"], r["Country"], r["Continent"]) for r in bronze("Territories")])
        db.executemany("INSERT INTO fct_returns VALUES (?,?,?,?)", [(day(r["ReturnDate"]), int(r["TerritoryKey"]), int(r["ProductKey"]), int(r["ReturnQuantity"])) for r in bronze("Returns")])
    steps["customers"] = apply_customers(db, silver_customers(bronze("Customers")), FIRST)
    steps["sales"] = {year: load_sales(db, bronze(f"Sales_{year}")) for year in ("2015", "2016", "2017")}
    return db, steps


def dbt_tests(db):
    """Every test in dbt_project/models/schema.yml, as the query dbt would run: it counts the rows that break the rule."""
    out = []
    for model in yaml.safe_load((ROOT / "dbt_project/models/schema.yml").read_text(encoding="utf8"))["models"]:
        table = model["name"]
        for column in model["columns"]:
            name = column["name"]
            for test in column.get("tests", []):
                kind, options = (test, {}) if isinstance(test, str) else next(iter(test.items()))
                if kind == "not_null":
                    sql = f"SELECT count(*) FROM {table} WHERE {name} IS NULL"
                elif kind == "unique":
                    sql = f"SELECT count(*) FROM (SELECT {name} FROM {table} WHERE {name} IS NOT NULL GROUP BY {name} HAVING count(*) > 1)"
                elif kind == "relationships":
                    parent = options["to"].removeprefix("ref('").removesuffix("')")
                    sql = f"SELECT count(*) FROM {table} WHERE {name} IS NOT NULL AND {name} NOT IN (SELECT {options['field']} FROM {parent})"
                elif kind == "accepted_values":
                    allowed = ", ".join(str(int(v)) if isinstance(v, bool) else repr(v) for v in options["values"])
                    sql = f"SELECT count(*) FROM {table} WHERE {name} NOT IN ({allowed})"
                else:
                    raise ValueError(f"unknown test {kind}")
                out.append({"model": table, "column": name, "test": kind, "rows_breaking_it": db.execute(sql).fetchone()[0]})
    return out


def overlapping(db):
    """Days on which a customer would have two versions. There should be none."""
    return db.execute("""SELECT count(*) FROM dim_customers a JOIN dim_customers b ON a.CustomerKey = b.CustomerKey AND a.customer_sk < b.customer_sk
        WHERE a.effective_start_date < b.effective_end_date AND b.effective_start_date < a.effective_end_date""").fetchone()[0]


BY_JOB = """SELECT c.Occupation, round(sum(s.GrossRevenue), 2) FROM fct_sales s JOIN dim_customers c ON c.CustomerKey = s.CustomerKey
    AND {join} WHERE s.OrderDate LIKE '2016%' GROUP BY 1 ORDER BY 1"""
ON_THE_DAY = "s.OrderDate >= c.effective_start_date AND s.OrderDate < c.effective_end_date"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--database", type=Path)
    args = parser.parse_args()
    if args.database:
        args.database.unlink(missing_ok=True)
    db, steps = build(args.database or ":memory:")
    one = lambda sql: db.execute(sql).fetchone()[0]
    tests = dbt_tests(db)
    report = {"execution": "bronze, silver and gold steps in SQLite on one computer; not a run of Azure, Spark or dbt", "loaded": steps,
              "sales": round(one("SELECT sum(GrossRevenue) FROM fct_sales")), "orders": one("SELECT count(DISTINCT OrderNumber) FROM fct_sales"), "lines": one("SELECT count(*) FROM fct_sales"),
              "lines_added_by_loading_again": sum(load_sales(db, bronze(f"Sales_{y}")) for y in ("2015", "2016", "2017")),
              "tests_run": len(tests), "tests_failed": sum(t["rows_breaking_it"] > 0 for t in tests), "tests": tests}
    if args.database:
        db.execute("PRAGMA optimize")
        db.commit()
    # A made-up change, in memory only: every fifth skilled manual worker moves to management on January 1, 2017.
    trial, _ = build()
    before = dict(map(tuple, trial.execute(BY_JOB.format(join="c.is_current"))))
    people = silver_customers(bronze("Customers"))
    movers = [k for k, v in people.items() if v["Occupation"] == "Skilled Manual" and k % 5 == 0]
    for k in movers:
        people[k] = {**people[k], "Occupation": "Management"}
    apply_customers(trial, people, "2017-01-01")
    after = {how: dict(map(tuple, trial.execute(BY_JOB.format(join=join)))) for how, join in (("overwritten", "c.is_current"), ("kept", ON_THE_DAY))}
    report["history"] = {"made_up_change": "every fifth skilled manual worker moves to management on 2017-01-01", "customers_changed": len(movers),
                         "sales_2016_before": before, "sales_2016_if_overwritten": after["overwritten"], "sales_2016_with_history": after["kept"], "overlapping_versions": overlapping(trial)}
    (ROOT / "evidence").mkdir(exist_ok=True)
    (ROOT / "evidence/local-run.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
    print(json.dumps({k: v for k, v in report.items() if k != "tests"}, indent=1))


if __name__ == "__main__":
    main()
