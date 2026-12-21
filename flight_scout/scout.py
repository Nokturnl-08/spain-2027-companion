#!/usr/bin/env python3
"""
Spain 2027 Flight Scout (SYD <-> BCN, Sept 1 - Sept 30, 2027)
Zero-dependency Python 3 script supporting:
  - SerpApi Google Flights API (SERPAPI_API_KEY)
  - Amadeus Flight Offers API (AMADEUS_CLIENT_ID + AMADEUS_CLIENT_SECRET)
  - Demo mode (--demo / --demo-deal) for previewing & testing Discord alerts

Writes latest results to ../data/flights.json for the PWA and sends
deduplicated Discord webhook alerts whenever a new flight <= max budget appears.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_OUTPUT_PATH = ROOT_DIR / "data" / "flights.json"
SEEN_STORE_PATH = Path(__file__).resolve().parent / "seen_flights.json"

DEFAULT_ORIGIN = "SYD"
DEFAULT_DESTINATION = "BCN"
DEFAULT_OUTBOUND = "2027-09-01"
DEFAULT_RETURN = "2027-09-30"
DEFAULT_MAX_BUDGET_AUD = 2000
DEFAULT_MAX_STOPS = 1
PRICE_DROP_THRESHOLD_AUD = 25

AIRLINE_NAMES = {
    "QR": "Qatar Airways",
    "EY": "Etihad Airways",
    "EK": "Emirates",
    "SQ": "Singapore Airlines",
    "VA": "Virgin Australia",
    "TK": "Turkish Airlines",
    "CX": "Cathay Pacific",
    "QF": "Qantas",
    "LH": "Lufthansa",
    "BA": "British Airways",
    "MU": "China Eastern",
    "CZ": "China Southern",
    "CA": "Air China",
    "JL": "Japan Airlines",
    "NH": "ANA",
}


AIRLINE_DIRECT_URLS = {
    "qatar airways": "https://www.qatarairways.com/en-au/homepage.html",
    "etihad airways": "https://www.etihad.com/en-au/",
    "singapore airlines": "https://www.singaporeair.com/en_UK/au/home",
    "emirates": "https://www.emirates.com/au/english/",
    "turkish airlines": "https://www.turkishairlines.com/en-au/",
    "virgin australia": "https://www.virginaustralia.com/au/en/",
    "cathay pacific": "https://www.cathaypacific.com/cx/en_AU.html",
    "qantas": "https://www.qantas.com/au/en.html",
    "british airways": "https://www.britishairways.com/travel/home/public/en_au/",
    "korean air": "https://www.koreanair.com/au/en",
    "lufthansa": "https://www.lufthansa.com/au/en/homepage",
}


def clean_airline_name(airline: str) -> str:
    cleaned = airline.split("(")[0].strip()
    return cleaned.split("/")[0].strip() if "/" in cleaned else cleaned


def airline_direct_url(airline: str) -> str:
    primary = clean_airline_name(airline).lower()
    for key, url in AIRLINE_DIRECT_URLS.items():
        if key in primary:
            return url
    return ""


def google_flights_url(
    origin: str, destination: str, outbound: str, ret: str, airline: str | None = None
) -> str:
    base = f"Flights to {destination} from {origin} on {outbound} through {ret}"
    if airline:
        clean = clean_airline_name(airline)
        if clean and clean.lower() not in ("multiple airlines", "airline offer"):
            base += f" on {clean}"
    query = urllib.parse.quote(base)
    return f"https://www.google.com/travel/flights?q={query}&curr=AUD"


def resolve_serpapi_booking_url(
    api_key: str,
    booking_token: str,
    origin: str,
    destination: str,
    outbound: str,
    ret: str,
) -> str:
    """Resolve SerpApi's booking_token to an exact booking URL for a specific deal."""
    if not booking_token:
        return ""
    params = urllib.parse.urlencode(
        {
            "engine": "google_flights",
            "departure_id": origin,
            "arrival_id": destination,
            "outbound_date": outbound,
            "return_date": ret,
            "currency": "AUD",
            "hl": "en",
            "type": "1",
            "booking_token": booking_token,
            "api_key": api_key,
        }
    )
    try:
        payload = http_json(f"https://serpapi.com/search.json?{params}", timeout=20)
        for option in payload.get("booking_options") or []:
            together = option.get("together") or {}
            req = together.get("booking_request") or {}
            if req.get("url"):
                return req["url"]
        return payload.get("search_metadata", {}).get("google_flights_url", "")
    except Exception:
        return ""


def http_json(
    url: str,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    body: bytes | None = None,
    timeout: int = 30,
) -> dict[str, Any]:
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw.strip() else {}


def format_minutes(minutes: int | None) -> str:
    if not minutes or minutes <= 0:
        return ""
    hrs, mins = divmod(int(minutes), 60)
    return f"{hrs}h {mins:02d}m"


def parse_iso_duration(duration: str) -> str:
    # Converts Amadeus ISO-8601 duration like "PT24H35M" -> "24h 35m"
    if not duration or not duration.startswith("PT"):
        return duration or ""
    body = duration[2:]
    hours = "0"
    mins = "00"
    if "H" in body:
        hours, body = body.split("H", 1)
    if "M" in body:
        mins = body.split("M", 1)[0].zfill(2)
    return f"{hours}h {mins}m"


def serpapi_stops_param(max_stops: int) -> str:
    # SerpApi stops enum: 0=any, 1=nonstop, 2=1 stop or fewer, 3=2 stops or fewer
    if max_stops <= 0:
        return "1"
    if max_stops == 1:
        return "2"
    if max_stops == 2:
        return "3"
    return "0"


def filter_excluded_airlines(
    flights: list[dict[str, Any]], exclude_terms: list[str]
) -> list[dict[str, Any]]:
    terms = [t.strip().lower() for t in exclude_terms if t.strip()]
    if not terms:
        return flights
    return [
        f for f in flights if not any(t in str(f.get("airline", "")).lower() for t in terms)
    ]


def fetch_serpapi_flights(
    api_key: str,
    origin: str,
    destination: str,
    outbound: str,
    ret: str,
    max_stops: int,
    max_budget_aud: int = DEFAULT_MAX_BUDGET_AUD,
    exclude_airlines: list[str] | None = None,
) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode(
        {
            "engine": "google_flights",
            "departure_id": origin,
            "arrival_id": destination,
            "outbound_date": outbound,
            "return_date": ret,
            "currency": "AUD",
            "hl": "en",
            "type": "1",  # Round trip
            "stops": serpapi_stops_param(max_stops),
            "api_key": api_key,
        }
    )
    payload = http_json(f"https://serpapi.com/search.json?{params}")

    combined = (payload.get("best_flights") or []) + (payload.get("other_flights") or [])
    results: list[dict[str, Any]] = []
    resolved_tokens = 0
    excl = [t.strip().lower() for t in (exclude_airlines or []) if t.strip()]

    for item in combined:
        price = item.get("price")
        if price is None:
            continue
        price_aud = round(float(price))
        legs = item.get("flights") or []
        airlines = []
        for leg in legs:
            name = leg.get("airline")
            if name and name not in airlines:
                airlines.append(name)
        airline_str = " / ".join(airlines) if airlines else "Multiple Airlines"
        if excl and any(t in airline_str.lower() for t in excl):
            continue

        layovers_list = item.get("layovers") or []
        stops = max(0, len(legs) - 1) if legs else len(layovers_list)
        if stops > max_stops:
            continue
        layover_codes = ", ".join(
            lv.get("id") or lv.get("name", "") for lv in layovers_list if lv
        )

        dep_time = legs[0].get("departure_airport", {}).get("time", "") if legs else ""
        arr_time = legs[-1].get("arrival_airport", {}).get("time", "") if legs else ""

        outbound_summary = (
            f"Outbound {origin} → {destination}: {dep_time} → {arr_time}"
            if dep_time and arr_time
            else f"{origin} → {destination} ({outbound})"
        )

        filtered_gf_url = google_flights_url(origin, destination, outbound, ret, airline=airline_str)
        exact_url = ""
        booking_token = item.get("booking_token")
        if booking_token and price_aud <= max_budget_aud and resolved_tokens < 3:
            exact_url = resolve_serpapi_booking_url(
                api_key, booking_token, origin, destination, outbound, ret
            )
            resolved_tokens += 1

        results.append(
            {
                "airline": airline_str,
                "priceAud": price_aud,
                "stops": stops,
                "layovers": layover_codes,
                "durationText": format_minutes(item.get("total_duration")),
                "outboundSummary": outbound_summary,
                "returnSummary": f"Return {destination} → {origin}: {ret}",
                "baggageNote": "Check carry-on / checked bag inclusions on booking page",
                "bookingUrl": exact_url or filtered_gf_url,
                "airlineDirectUrl": airline_direct_url(airline_str),
            }
        )

    return results


def fetch_amadeus_flights(
    client_id: str,
    client_secret: str,
    origin: str,
    destination: str,
    outbound: str,
    ret: str,
    max_stops: int,
    env: str = "test",
) -> list[dict[str, Any]]:
    host = "https://api.amadeus.com" if env == "production" else "https://test.api.amadeus.com"

    token_body = urllib.parse.urlencode(
        {
            "grant_type": "client_credentials",
            "client_id": client_id,
            "client_secret": client_secret,
        }
    ).encode("utf-8")
    token_data = http_json(
        f"{host}/v1/security/oauth2/token",
        method="POST",
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        body=token_body,
    )
    access_token = token_data["access_token"]

    params = urllib.parse.urlencode(
        {
            "originLocationCode": origin,
            "destinationLocationCode": destination,
            "departureDate": outbound,
            "returnDate": ret,
            "adults": "1",
            "currencyCode": "AUD",
            "max": "20",
        }
    )
    payload = http_json(
        f"{host}/v2/shopping/flight-offers?{params}",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    carriers_dict = payload.get("dictionaries", {}).get("carriers", {})
    url = google_flights_url(origin, destination, outbound, ret)

    results: list[dict[str, Any]] = []
    for offer in payload.get("data") or []:
        price_str = offer.get("price", {}).get("grandTotal")
        if not price_str:
            continue
        itineraries = offer.get("itineraries") or []
        if not itineraries:
            continue
        out_segs = itineraries[0].get("segments") or []
        stops = max(0, len(out_segs) - 1)
        if stops > max_stops:
            continue

        codes = offer.get("validatingAirlineCodes") or [
            s.get("carrierCode") for s in out_segs if s.get("carrierCode")
        ]
        names = []
        for c in codes:
            full = AIRLINE_NAMES.get(c) or carriers_dict.get(c, c).title()
            if full not in names:
                names.append(full)

        layovers = ", ".join(
            seg.get("arrival", {}).get("iataCode", "") for seg in out_segs[:-1]
        )

        airline_label = " / ".join(names) or "Airline Offer"
        results.append(
            {
                "airline": airline_label,
                "priceAud": round(float(price_str)),
                "stops": stops,
                "layovers": layovers,
                "durationText": parse_iso_duration(itineraries[0].get("duration", "")),
                "outboundSummary": f"{origin} → {destination} ({outbound})",
                "returnSummary": f"{destination} → {origin} ({ret})",
                "baggageNote": "Verify checked bag allowance on airline site",
                "bookingUrl": google_flights_url(origin, destination, outbound, ret, airline=airline_label),
                "airlineDirectUrl": airline_direct_url(airline_label),
            }
        )

    return results


def get_demo_flights(
    origin: str, destination: str, outbound: str, ret: str, include_deal: bool = False
) -> list[dict[str, Any]]:
    flights = [
        {
            "airline": "Qatar Airways (Sample)",
            "priceAud": 2240,
            "stops": 1,
            "layovers": "DOH",
            "durationText": "23h 45m",
            "outboundSummary": f"{origin} → {destination} ({outbound})",
            "returnSummary": f"{destination} → {origin} ({ret})",
            "baggageNote": "Economy Classic typically includes 25kg checked bag",
            "bookingUrl": google_flights_url(origin, destination, outbound, ret, airline="Qatar Airways"),
            "airlineDirectUrl": airline_direct_url("Qatar Airways"),
        },
        {
            "airline": "Etihad Airways (Sample)",
            "priceAud": 2295,
            "stops": 1,
            "layovers": "AUH",
            "durationText": "24h 15m",
            "outboundSummary": f"{origin} → {destination} ({outbound})",
            "returnSummary": f"{destination} → {origin} ({ret})",
            "baggageNote": "Check Economy Basic vs Value for checked baggage",
            "bookingUrl": google_flights_url(origin, destination, outbound, ret, airline="Etihad Airways"),
            "airlineDirectUrl": airline_direct_url("Etihad Airways"),
        },
        {
            "airline": "Singapore Airlines (Sample)",
            "priceAud": 2580,
            "stops": 1,
            "layovers": "SIN",
            "durationText": "23h 20m",
            "outboundSummary": f"{origin} → {destination} ({outbound})",
            "returnSummary": f"{destination} → {origin} ({ret})",
            "baggageNote": "25kg checked bag included",
            "bookingUrl": google_flights_url(origin, destination, outbound, ret, airline="Singapore Airlines"),
            "airlineDirectUrl": airline_direct_url("Singapore Airlines"),
        },
    ]
    if include_deal:
        flights.insert(
            0,
            {
                "airline": "Qatar Airways (Simulated Deal)",
                "priceAud": 1785,
                "stops": 1,
                "layovers": "DOH",
                "durationText": "23h 30m",
                "outboundSummary": f"{origin} → {destination} ({outbound})",
                "returnSummary": f"{destination} → {origin} ({ret})",
                "baggageNote": "Economy Classic · 25kg checked bag",
                "bookingUrl": google_flights_url(origin, destination, outbound, ret, airline="Qatar Airways"),
                "airlineDirectUrl": airline_direct_url("Qatar Airways"),
            },
        )
    return flights


def flight_fingerprint(flight: dict[str, Any], outbound: str, ret: str) -> str:
    raw = "|".join(
        [
            str(flight.get("airline", "")).strip().lower(),
            str(flight.get("stops", "")),
            str(flight.get("layovers", "")).strip().upper(),
            outbound,
            ret,
        ]
    )
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:12]


def load_seen_store(path: Path = SEEN_STORE_PATH) -> dict[str, Any]:
    if not path.exists():
        return {"seen": {}}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("seen"), dict):
            return data
    except (json.JSONDecodeError, OSError):
        pass
    return {"seen": {}}


def save_seen_store(store: dict[str, Any], path: Path = SEEN_STORE_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(store, indent=2) + "\n", encoding="utf-8")


def filter_new_deals(
    flights: list[dict[str, Any]],
    max_budget_aud: int,
    outbound: str,
    ret: str,
    seen_store: dict[str, Any],
    now_iso: str,
) -> list[dict[str, Any]]:
    seen = seen_store.setdefault("seen", {})
    alerts: list[dict[str, Any]] = []

    for flight in sorted(flights, key=lambda f: f["priceAud"]):
        price = int(flight["priceAud"])
        if price > max_budget_aud:
            continue

        fp = flight_fingerprint(flight, outbound, ret)
        prev = seen.get(fp)
        is_new = prev is None
        is_price_drop = (
            prev is not None and price <= int(prev["lowestPriceAud"]) - PRICE_DROP_THRESHOLD_AUD
        )

        if is_new or is_price_drop:
            alert_copy = dict(flight)
            alert_copy["alertReason"] = (
                "New fare under budget"
                if is_new
                else f"Price dropped from A${prev['lowestPriceAud']}!"
            )
            alerts.append(alert_copy)
            seen[fp] = {
                "airline": flight["airline"],
                "lowestPriceAud": price,
                "lastAlertedAt": now_iso,
            }

    return alerts


def build_discord_payload(
    deals: list[dict[str, Any]],
    origin: str,
    destination: str,
    outbound: str,
    ret: str,
    max_budget_aud: int,
    is_test: bool = False,
) -> dict[str, Any]:
    embeds = []
    for deal in deals[:5]:
        embeds.append(
            {
                "title": f"✈️ {deal['airline']} — A${deal['priceAud']:,}",
                "url": deal.get("bookingUrl") or google_flights_url(origin, destination, outbound, ret),
                "color": 0x1D7A70,
                "description": f"**{deal.get('alertReason', 'Under budget')}** · Strict dates `{outbound}` → `{ret}`",
                "fields": [
                    {
                        "name": "Route",
                        "value": f"{origin} ⇄ {destination}",
                        "inline": True,
                    },
                    {
                        "name": "Stops",
                        "value": (
                            "Direct"
                            if deal.get("stops") == 0
                            else f"{deal.get('stops')} stop ({deal.get('layovers') or 'TBD'})"
                        ),
                        "inline": True,
                    },
                    {
                        "name": "Duration",
                        "value": deal.get("durationText") or "See link",
                        "inline": True,
                    },
                ],
                "footer": {"text": f"Spain 2027 Flight Scout · Cap A${max_budget_aud:,} AUD"},
            }
        )

    prefix = "🧪 **[TEST ALERT]** " if is_test else "🇪🇸 "
    return {
        "username": "Spain 2027 Flight Scout",
        "avatar_url": "https://nokturnl-08.github.io/spain-2027-companion/icons/icon-192.png",
        "allowed_mentions": {"parse": ["everyone"]},
        "content": (
            f"@everyone {prefix}Found **{len(deals)}** new flight option(s) for "
            f"**{origin} ⇄ {destination} ({outbound} to {ret})** under **A${max_budget_aud:,}**!"
        ),
        "embeds": embeds,
    }


def send_discord_webhook(webhook_url: str, payload: dict[str, Any]) -> None:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        webhook_url,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "User-Agent": "Spain2027FlightScout/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        if resp.status not in (200, 204):
            raise RuntimeError(f"Discord webhook returned HTTP {resp.status}")


def write_flights_snapshot(
    flights: list[dict[str, Any]],
    provider: str,
    mode: str,
    origin: str,
    destination: str,
    outbound: str,
    ret: str,
    max_budget_aud: int,
    now_iso: str,
    output_path: Path = DATA_OUTPUT_PATH,
) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    snapshot = {
        "checkedAt": now_iso,
        "provider": provider,
        "mode": mode,
        "route": {
            "origin": origin,
            "destination": destination,
            "outboundDate": outbound,
            "returnDate": ret,
        },
        "maxBudgetAud": max_budget_aud,
        "flights": sorted(flights, key=lambda f: f["priceAud"])[:12],
    }
    output_path.write_text(json.dumps(snapshot, indent=2) + "\n", encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Spain 2027 Flight Price Scout")
    parser.add_argument("--demo", action="store_true", help="Run with realistic sample data (no API key needed)")
    parser.add_argument("--demo-deal", action="store_true", help="Include a simulated A$1,785 deal to test filtering/alerts")
    parser.add_argument("--test-discord", action="store_true", help="Send a test alert to DISCORD_WEBHOOK_URL")
    parser.add_argument("--dry-run", action="store_true", help="Do not send Discord webhooks or update seen_flights.json")
    args = parser.parse_args(argv)

    origin = os.environ.get("FLIGHT_ORIGIN", DEFAULT_ORIGIN)
    destination = os.environ.get("FLIGHT_DESTINATION", DEFAULT_DESTINATION)
    outbound = os.environ.get("FLIGHT_OUTBOUND_DATE", DEFAULT_OUTBOUND)
    ret = os.environ.get("FLIGHT_RETURN_DATE", DEFAULT_RETURN)
    max_budget_aud = int(os.environ.get("FLIGHT_MAX_BUDGET_AUD", str(DEFAULT_MAX_BUDGET_AUD)))
    max_stops = int(os.environ.get("FLIGHT_MAX_STOPS", str(DEFAULT_MAX_STOPS)))
    exclude_airlines = [
        x.strip() for x in os.environ.get("FLIGHT_EXCLUDE_AIRLINES", "").split(",") if x.strip()
    ]

    serpapi_key = os.environ.get("SERPAPI_API_KEY", "").strip()
    amadeus_id = os.environ.get("AMADEUS_CLIENT_ID", "").strip()
    amadeus_secret = os.environ.get("AMADEUS_CLIENT_SECRET", "").strip()
    amadeus_env = os.environ.get("AMADEUS_ENV", "test").strip().lower()
    discord_webhook = os.environ.get("DISCORD_WEBHOOK_URL", "").strip()

    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

    if args.test_discord:
        if not discord_webhook:
            print("ERROR: Set DISCORD_WEBHOOK_URL environment variable first.", file=sys.stderr)
            return 1
        sample = get_demo_flights(origin, destination, outbound, ret, include_deal=True)[:1]
        sample[0]["alertReason"] = "Test ping from Spain 2027 Companion"
        payload = build_discord_payload(sample, origin, destination, outbound, ret, max_budget_aud, is_test=True)
        send_discord_webhook(discord_webhook, payload)
        print("Sent test Discord notification successfully!")
        return 0

    provider = "demo"
    mode = "demo"
    flights: list[dict[str, Any]] = []

    try:
        if not args.demo and not args.demo_deal and serpapi_key:
            provider = "serpapi"
            mode = "live"
            flights = fetch_serpapi_flights(
                serpapi_key,
                origin,
                destination,
                outbound,
                ret,
                max_stops,
                max_budget_aud=max_budget_aud,
                exclude_airlines=exclude_airlines,
            )
        elif not args.demo and not args.demo_deal and amadeus_id and amadeus_secret:
            provider = "amadeus"
            mode = "live"
            flights = filter_excluded_airlines(
                fetch_amadeus_flights(
                    amadeus_id, amadeus_secret, origin, destination, outbound, ret, max_stops, env=amadeus_env
                ),
                exclude_airlines,
            )
        else:
            provider = "demo"
            mode = "demo"
            flights = get_demo_flights(origin, destination, outbound, ret, include_deal=args.demo_deal)
    except urllib.error.HTTPError as err:
        print(f"API HTTP error ({provider}): {err.code} {err.reason}", file=sys.stderr)
        return 1
    except Exception as err:
        print(f"Flight fetch failed ({provider}): {err}", file=sys.stderr)
        return 1

    write_flights_snapshot(
        flights, provider, mode, origin, destination, outbound, ret, max_budget_aud, now_iso
    )
    print(f"[{provider}/{mode}] Scanned {len(flights)} flights for {origin}->{destination} ({outbound} to {ret}).")

    seen_store = load_seen_store()
    new_deals = filter_new_deals(flights, max_budget_aud, outbound, ret, seen_store, now_iso)
    print(f"Found {len(new_deals)} new deal(s) <= A${max_budget_aud:,}.")

    if new_deals and not args.dry_run:
        if discord_webhook:
            payload = build_discord_payload(
                new_deals, origin, destination, outbound, ret, max_budget_aud, is_test=(mode != "live")
            )
            send_discord_webhook(discord_webhook, payload)
            print("Sent Discord alert successfully!")
        else:
            print("No DISCORD_WEBHOOK_URL set; skipping Discord notification.")
        save_seen_store(seen_store)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
