#!/usr/bin/env python3
"""Search New York City's historical birth, marriage and death certificate indexes.

Uses the city's official Open Data API (data.cityofnewyork.us). No account,
password or key is needed, and it needs nothing beyond Python 3.9+.

    python3 nyc_vitals.py Karnis
    python3 nyc_vitals.py Friedland --first Pauline --type marriage
    python3 nyc_vitals.py Karnis --soundex --from 1900 --to 1920 --county Manhattan
    python3 nyc_vitals.py Karnis --json
"""
import argparse
import json
import sys
import urllib.error
import urllib.parse
import urllib.request

HOST = "https://data.cityofnewyork.us"
DATASETS = {
    "birth": ("5gq7-rgmv", "Index to Digitized Birth Certificates"),
    "marriage": ("j62e-7maa", "Index to Digitized Marriage Certificates"),
    "death": ("797j-9xvg", "Index to Digitized Death Certificates"),
}
PAGE = 1000


def soundex(name):
    """American Soundex, the code the city's indexes carry (Karnis -> K652)."""
    codes = {c: d for d, letters in enumerate(
        ("BFPV", "CGJKQSXZ", "DT", "L", "MN", "R"), 1) for c in letters}
    letters = [c for c in name.upper() if "A" <= c <= "Z"]
    if not letters:
        raise ValueError(f"No letters to code in {name!r}")
    out, last = letters[0], codes.get(letters[0])
    for c in letters[1:]:
        code = codes.get(c)
        if code and code != last:
            out += str(code)
        if c not in "HW":  # H and W do not separate letters with the same code
            last = code
    return (out + "000")[:4]


def quote(value):
    return "'" + value.replace("'", "''") + "'"


def build_where(last, first=None, year_from=None, year_to=None, county=None, sound=False):
    parts = [f"soundex = {quote(soundex(last))}" if sound
             else f"upper(last_name) = {quote(last.upper())}"]
    if first:
        parts.append(f"starts_with(upper(first_name), {quote(first.upper())})")
    if county:
        parts.append(f"upper(county) = {quote(county.upper())}")
    if year_from:
        parts.append(f"year >= {quote(str(year_from))}")
    if year_to:
        parts.append(f"year <= {quote(str(year_to))}")
    return " AND ".join(parts)


def fetch(kind, where):
    dataset = DATASETS[kind][0]
    rows = []
    while True:
        query = urllib.parse.urlencode(
            {"$where": where, "$order": ":id", "$limit": PAGE, "$offset": len(rows)})
        request = urllib.request.Request(
            f"{HOST}/resource/{dataset}.json?{query}", headers={"Accept": "application/json"})
        with urllib.request.urlopen(request, timeout=60) as response:
            page = json.load(response)
        rows += page
        if len(page) < PAGE:
            return rows


def search(last, kinds=tuple(DATASETS), **filters):
    """Return matching index entries, each with its record type and source link."""
    where = build_where(last, **filters)
    return [{"type": kind, **row, "source": f"{HOST}/d/{DATASETS[kind][0]}"}
            for kind in kinds for row in fetch(kind, where)]


def line(row):
    date = " ".join(row.get(k, "") for k in ("day", "month", "year")).strip()
    age = f" | age {row['age']}" if row.get("age") else ""
    return (f"{row['type']:<8} {row.get('last_name', '')}, {row.get('first_name', '')} | {date} | "
            f"{row.get('county', '')} | no. {row.get('number', '')}{age}")


def main():
    p = argparse.ArgumentParser(description="Search NYC historical vital records indexes.")
    p.add_argument("last", help="surname")
    p.add_argument("--first", help="start of the given name")
    p.add_argument("--type", choices=DATASETS, action="append", help="repeat for several (default: all)")
    p.add_argument("--from", dest="year_from", type=int, metavar="YEAR")
    p.add_argument("--to", dest="year_to", type=int, metavar="YEAR")
    p.add_argument("--county", help="Manhattan, Bronx, Kings, Queens or Richmond")
    p.add_argument("--soundex", action="store_true", help="match surnames that sound alike")
    p.add_argument("--json", action="store_true", help="print full rows as JSON")
    a = p.parse_args()
    try:
        rows = search(a.last, a.type or tuple(DATASETS), first=a.first, year_from=a.year_from,
                      year_to=a.year_to, county=a.county, sound=a.soundex)
    except urllib.error.HTTPError as e:
        sys.exit(f"NYC Open Data returned {e.code}: {e.read().decode(errors='replace')[:300]}")
    except urllib.error.URLError as e:
        sys.exit(f"Could not reach NYC Open Data: {e.reason}")
    print(json.dumps(rows, indent=2) if a.json else "\n".join(map(line, rows)) or "No matches.")


if __name__ == "__main__":
    main()
