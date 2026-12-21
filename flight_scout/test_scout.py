import json
import tempfile
import unittest
from pathlib import Path

import scout


class TestFlightScout(unittest.TestCase):
    def test_filters_only_deals_under_budget_and_deduplicates(self):
        flights = scout.get_demo_flights("SYD", "BCN", "2027-09-01", "2027-09-30", include_deal=True)
        store = {"seen": {}}

        first = scout.filter_new_deals(
            flights, max_budget_aud=2000, outbound="2027-09-01", ret="2027-09-30",
            seen_store=store, now_iso="2027-02-01T00:00:00+00:00"
        )
        self.assertEqual(len(first), 1)
        self.assertEqual(first[0]["priceAud"], 1785)
        self.assertEqual(first[0]["alertReason"], "New fare under budget")

        # Same fare next day should NOT re-alert
        second = scout.filter_new_deals(
            flights, max_budget_aud=2000, outbound="2027-09-01", ret="2027-09-30",
            seen_store=store, now_iso="2027-02-02T00:00:00+00:00"
        )
        self.assertEqual(len(second), 0)

        # Price drop >= A$25 SHOULD re-alert
        cheaper = [dict(flights[0], priceAud=1690)]
        third = scout.filter_new_deals(
            cheaper, max_budget_aud=2000, outbound="2027-09-01", ret="2027-09-30",
            seen_store=store, now_iso="2027-02-03T00:00:00+00:00"
        )
        self.assertEqual(len(third), 1)
        self.assertIn("dropped", third[0]["alertReason"].lower())

    def test_discord_payload_structure(self):
        deals = scout.get_demo_flights("SYD", "BCN", "2027-09-01", "2027-09-30", include_deal=True)[:1]
        payload = scout.build_discord_payload(deals, "SYD", "BCN", "2027-09-01", "2027-09-30", 2000)
        self.assertIn("embeds", payload)
        self.assertEqual(len(payload["embeds"]), 1)
        self.assertIn("A$1,785", payload["embeds"][0]["title"])
        self.assertIn("2027-09-01", payload["content"])
        self.assertTrue(payload["content"].startswith("@everyone "))
        self.assertEqual(payload["allowed_mentions"], {"parse": ["everyone"]})

    def test_snapshot_write_sorted(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "flights.json"
            flights = scout.get_demo_flights("SYD", "BCN", "2027-09-01", "2027-09-30", include_deal=True)
            scout.write_flights_snapshot(
                flights, "demo", "demo", "SYD", "BCN", "2027-09-01", "2027-09-30", 2000,
                "2026-12-21T09:00:00+00:00", output_path=out
            )
            saved = json.loads(out.read_text(encoding="utf-8"))
            prices = [f["priceAud"] for f in saved["flights"]]
            self.assertEqual(prices, sorted(prices))
            self.assertEqual(saved["route"]["outboundDate"], "2027-09-01")
            self.assertEqual(saved["route"]["returnDate"], "2027-09-30")
            self.assertIn("Qatar%20Airways", saved["flights"][0]["bookingUrl"])
            self.assertIn("qatarairways.com", saved["flights"][0]["airlineDirectUrl"])

    def test_excludes_unwanted_airlines_and_maps_serpapi_stops(self):
        self.assertEqual(scout.serpapi_stops_param(1), "2")
        self.assertEqual(scout.serpapi_stops_param(2), "3")
        sample = [
            {"airline": "Turkish Airlines", "priceAud": 1531},
            {"airline": "Qatar Airways", "priceAud": 1890},
        ]
        filtered = scout.filter_excluded_airlines(sample, ["Turkish Airlines"])
        self.assertEqual(len(filtered), 1)
        self.assertEqual(filtered[0]["airline"], "Qatar Airways")


if __name__ == "__main__":
    unittest.main()
