# NYC birth, marriage and death indexes

`nyc_vitals.py` searches the indexes to New York City's digitized historical vital records through the city's official Open Data API. It needs Python 3.9 or later and nothing else: no account, password or key.

```
python3 nyc_vitals.py Karnis
python3 nyc_vitals.py Friedland --first P --type marriage --from 1905 --to 1912
python3 nyc_vitals.py Karnis --soundex --county Manhattan
python3 nyc_vitals.py Karnis --json      # full rows, with the source dataset link
```

Datasets: [births](https://data.cityofnewyork.us/d/5gq7-rgmv), [marriages](https://data.cityofnewyork.us/d/j62e-7maa), [deaths](https://data.cityofnewyork.us/d/797j-9xvg).

## Notes

- Each result gives the name, date, county and certificate number. Death entries also give an age when the index has one. Use the number and county to find the certificate image at [Historical Vital Records](https://a860-historicalvitalrecords.nyc.gov/search).
- A surname must match exactly unless you add `--soundex`, which finds names that sound alike and returns many more.
- Brooklyn is Kings and Staten Island is Richmond.
- The city's marriage license dataset (`d8dr-nyhw`) has no names, so it can't be searched by person.
- No match doesn't prove there was no event. The certificate may not be digitized, or the name may be indexed differently.
