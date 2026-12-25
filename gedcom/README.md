# GEDCOM tree file checker

`check_ged.py` checks a family tree file (`.ged`) and compares it with an earlier version. It only reads the files, uses no network, and needs Python 3.9 or later.

```
python3 check_ged.py tree.ged            # check one file
python3 check_ged.py old.ged new.ged     # check new.ged, and list what was removed, changed and added
```

It reports:
- ids used by more than one record
- links to a person, family or source that isn't in the file
- family links that only go one way (the family lists the person, but not the reverse)
- lines that aren't valid GEDCOM, and files that are cut short

It exits with 1 when it finds a problem. Removed people are listed but don't count as a problem, because merging duplicates removes one on purpose. Read that list before replacing a file.

It doesn't check whether dates or relationships make sense.

Tests, with made-up people: `python3 -m unittest discover gedcom`

The output shows names, and tree files hold details of living people. Never commit either: this repo is public.
