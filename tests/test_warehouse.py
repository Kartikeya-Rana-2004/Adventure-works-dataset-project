import json
import sqlite3
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "local_run"))
from warehouse import BY_JOB, ON_THE_DAY, apply_customers, bronze, build, dbt_tests, load_sales, money, overlapping, silver_customers

SAVED = json.loads((ROOT / "evidence/local-run.json").read_text())


class WarehouseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.built, _ = build()

    def setUp(self):  # a fresh copy for each test
        self.db = sqlite3.connect(":memory:")
        self.db.row_factory = sqlite3.Row
        self.built.backup(self.db)

    def one(self, sql):
        return self.db.execute(sql).fetchone()[0]

    def test_totals_match_the_dashboard(self):
        self.assertEqual((round(self.one("SELECT sum(GrossRevenue) FROM fct_sales")), self.one("SELECT count(DISTINCT OrderNumber) FROM fct_sales")), (24914587, 25164))
        self.assertEqual((SAVED["sales"], SAVED["orders"]), (24914587, 25164))

    def test_all_17_dbt_tests_pass(self):
        tests = dbt_tests(self.db)
        self.assertEqual((len(tests), [t for t in tests if t["rows_breaking_it"]]), (17, []))

    def test_dbt_tests_can_fail(self):
        self.db.execute("INSERT INTO fct_sales VALUES ('X', 1, '2017-01-01', 1, 999999, 1, 1, 1, 1)")
        failed = {(t["column"], t["test"]) for t in dbt_tests(self.db) if t["rows_breaking_it"]}
        self.assertEqual(failed, {("ProductKey", "relationships"), ("CustomerKey", "relationships")})

    def test_loading_twice_adds_nothing(self):
        self.assertEqual(load_sales(self.db, bronze("Sales_2017")), 0)

    def test_income_is_a_number(self):
        self.assertEqual(money("$90,000 "), 90000)
        self.assertEqual(self.one("SELECT count(*) FROM dim_customers WHERE AnnualIncome IS NULL OR AnnualIncome < 10000"), 0)

    def test_history_keeps_last_year_the_same(self):
        by_job = lambda join: [tuple(r) for r in self.db.execute(BY_JOB.format(join=join))]
        before, people = by_job("c.is_current"), silver_customers(bronze("Customers"))
        key = self.one("SELECT CustomerKey FROM fct_sales WHERE OrderDate LIKE '2016%' ORDER BY GrossRevenue DESC, CustomerKey LIMIT 1")
        people[key] = {**people[key], "Occupation": "Astronaut"}
        self.assertEqual(apply_customers(self.db, people, "2017-01-01"), {"added": 0, "changed": 1})
        self.assertEqual(by_job(ON_THE_DAY), before)
        self.assertNotEqual(by_job("c.is_current"), before)
        self.assertEqual(overlapping(self.db), 0)
        self.assertEqual(apply_customers(self.db, people, "2017-01-01"), {"added": 0, "changed": 0})
        with self.assertRaises(ValueError):
            apply_customers(self.db, people, "2016-01-01")


if __name__ == "__main__":
    unittest.main()
