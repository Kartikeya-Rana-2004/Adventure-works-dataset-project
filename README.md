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

- The dashboard runs on `data/` directly. It isn't connected to Azure.
- The repo has no saved run of the Azure, Databricks or dbt steps.
- `schema.yml` defines 17 dbt tests. dbt also needs `silver` source definitions and a connection profile, which aren't in the repo.
- `dim_customers` has the columns for type 2 history, but the job doesn't yet close old rows when a customer changes.

## Files

| Path | Contents |
| :--- | :--- |
| `azure_data_factory/` | Data Factory pipeline definition |
| `databricks/pyspark_medallion_pipeline.py` | Bronze, silver and gold steps |
| `dbt_project/models/` | Gold models and tests |
| `data/` | AdventureWorks CSV files |
| `scripts/export_site_data.py` | Calculates the dashboard's numbers |
| `web/` | Dashboard source |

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

Kartikeya Rana, Applied Data Science at Penn State (graduating December 2026)

[Portfolio](https://kartikeya-rana-2004.github.io/engineering-portfolio/) · [LinkedIn](https://linkedin.com/in/kartikeyarana2004) · [GitHub](https://github.com/Kartikeya-Rana-2004) · [kartikeyarana2004@gmail.com](mailto:kartikeyarana2004@gmail.com)
