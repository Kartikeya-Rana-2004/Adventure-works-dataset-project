# AdventureWorks sales pipeline

Azure, PySpark and dbt code for turning the AdventureWorks sample files into a star schema, plus a sales dashboard built from the same data.

**[Open the dashboard](https://kartikeya-rana-2004.github.io/Adventure-works-dataset-project/)**

## What the data shows

January 2015 to June 2017, calculated from the CSV files in `data/`:

| Measure | Value |
| :--- | ---: |
| Sales | $24,914,587 |
| Orders | 25,164 |
| Average order | $990.09 |
| Margin | 42.0% |
| Units returned | 2.17% |
| Customers who ordered | 17,416 |

| Year | Sales | Orders |
| :--- | ---: | ---: |
| 2015 | $6.40M | 2,630 |
| 2016 | $9.32M | 10,695 |
| 2017, January to June | $9.19M | 11,839 |

In July 2016 the shop added touring bikes and 14 types of accessories and clothing. Orders went from 241 a month to 1,736, and the average order fell from $2,158 to $747. Since then 88% of bike orders have included something else.

A third of customers ordered more than once, and they account for 72% of sales.

Bikes are 94.9% of sales, accessories 3.6% and clothing 1.5%. Sales are quantity times list price, because the files don't record discounts or the price paid.

## How the pipeline is designed

```mermaid
flowchart LR
  A[CSV files] -->|Data Factory| B[Bronze: raw copy]
  B -->|PySpark| C[Silver: typed, deduplicated]
  C -->|dbt| D[Gold: fct_sales, dim_customers, dim_products]
```

- **Bronze** keeps the raw rows and adds the load time, source file and batch id.
- **Silver** sets types, removes duplicates and joins products to their categories.
- **Gold** has one sales row per order line, partitioned by year and month.

## Status

- `local_run/warehouse.py` runs the same bronze, silver and gold steps in SQLite on one computer. All 17 dbt tests in `schema.yml` pass on the result, and loading every sales file a second time adds 0 lines. The saved run is in `evidence/local-run.json`.
- The dashboard runs on `data/` directly. It isn't connected to Azure.
- The repo has no saved run of the Azure, Databricks or dbt steps themselves.
- `schema.yml` defines 17 dbt tests. dbt also needs `silver` source definitions and a connection profile, which aren't in the repo.
- The local run closes a customer's old row when they change. The Spark job has the columns for this but doesn't do it yet.
- Writing the local run showed a bug in the Spark job. Incomes arrive as `"$90,000 "`, and a plain cast to a number can't read that. The job now removes the symbols first. I haven't rerun it in Spark.

## Why keep old customer rows

`evidence/local-run.json` also tries a made-up change: 918 skilled manual workers move to management on January 1, 2017. If the old rows are overwritten, the 2016 report changes by $430,125, even though nothing was sold differently. With history kept, 2016 stays the same to the cent.

## Files

| Path | Contents |
| :--- | :--- |
| `azure_data_factory/` | Data Factory pipeline definition |
| `databricks/pyspark_medallion_pipeline.py` | Bronze, silver and gold steps |
| `dbt_project/models/` | Gold models and tests |
| `data/` | AdventureWorks CSV files |
| `local_run/warehouse.py` | The same steps in SQLite, with the dbt tests and customer history |
| `scripts/export_site_data.py` | Calculates the dashboard's numbers |
| `web/` | Dashboard source |

## Run it on your computer

```bash
pip install pyyaml
python local_run/warehouse.py --database warehouse.sqlite
python -m unittest discover -s tests
```

## Run the Spark pipeline

```bash
pip install pyspark delta-spark
python databricks/pyspark_medallion_pipeline.py
```

## Rebuild the page

`index.html` is one self-contained file built from `web/`. Edit the source in `web/src`, not `index.html`.

```bash
python scripts/export_site_data.py   # recalculates the page's data, needs pandas
cd web
npm install
npm run build     # writes ../index.html
```

Third-party components and fonts are listed in [web/THIRD_PARTY.md](web/THIRD_PARTY.md).

## Author

Kartikeya Rana, Applied Data Science, Penn State (graduated December 2026)

[Portfolio](https://kartikeya-rana.kartikeya-rana-portfolio.workers.dev/) · [LinkedIn](https://linkedin.com/in/kartikeyarana2004) · [GitHub](https://github.com/Kartikeya-Rana-2004) · [kartikeyarana2004@gmail.com](mailto:kartikeyarana2004@gmail.com)
