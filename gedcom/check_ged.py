#!/usr/bin/env python3
"""Check a GEDCOM family tree file, and compare it with an earlier version.

    python3 check_ged.py tree.ged             # check one file
    python3 check_ged.py old.ged new.ged      # check new.ged, and list what changed

Reads files only: it never changes them, and uses no network. Needs Python 3.9+.
Exits with 1 when the file has a problem. Changes between versions are listed but
are not problems, because a merge removes a person on purpose.
"""
import argparse
import re
import sys
from collections import Counter

RECORD = re.compile(r"0 (@[^@]+@) (\w+)")
LINE = re.compile(r"\d+ (@[^@]+@ )?\w+( |$)")


def read(path):
    with open(path, encoding="utf-8-sig") as f:  # -sig: Ancestry exports start with a BOM
        return f.read()


def split_records(text):
    """[(id, type, record text)] for every record that has an id, in file order."""
    out = []
    for chunk in re.split(r"\n(?=0 )", text):
        m = RECORD.match(chunk)
        if m:
            out.append((m[1], m[2], chunk.rstrip()))
    return out


def find_problems(text):
    records = split_records(text)
    counts = Counter(i for i, _, _ in records)
    by_id = {i: (kind, body) for i, kind, body in records}
    problems = [f"{i} is used by {n} records" for i, n in counts.items() if n > 1]

    for number, line in enumerate(text.splitlines(), 1):
        if not LINE.match(line):
            problems.append(f"line {number} is not a GEDCOM line")
        pointer = re.fullmatch(r"[1-9]\d* (\w+) (@[^@\s]+@)\s*", line)
        if pointer and pointer[2] not in counts:
            problems.append(f"line {number}: {pointer[1]} points to {pointer[2]}, which is not in the file")

    # A family and its members must point at each other.
    for i, kind, body in records:
        if kind == "FAM":
            for tag, person in re.findall(r"^1 (HUSB|WIFE|CHIL) (@[^@]+@)", body, re.M):
                back = f"1 {'FAMC' if tag == 'CHIL' else 'FAMS'} {i}"
                if person in by_id and back not in by_id[person][1].splitlines():
                    problems.append(f"{i} lists {person} as {tag}, but {person} has no '{back[2:]}'")
        elif kind == "INDI":
            for tag, family in re.findall(r"^1 (FAMC|FAMS) (@[^@]+@)", body, re.M):
                roles = "CHIL" if tag == "FAMC" else "HUSB|WIFE"
                if family in by_id and not re.search(rf"^1 ({roles}) {re.escape(i)}\s*$", by_id[family][1], re.M):
                    problems.append(f"{i} has {tag} {family}, but {family} does not list {i}")

    if text.rstrip().rsplit("\n", 1)[-1].strip() != "0 TRLR":
        problems.append("the file does not end with '0 TRLR', so it may be cut short")
    return problems


def label(record_id, record):
    kind, body = record
    name = re.search(r"^1 (?:NAME|TITL) (.+)", body, re.M)
    return f"{record_id} {kind}" + (f" {name[1].replace('/', '').strip()}" if name else "")


def compare(old_text, new_text):
    old, new = ({i: (k, b) for i, k, b in split_records(t)} for t in (old_text, new_text))
    return {
        "Removed": [label(i, old[i]) for i in old if i not in new],
        "Changed": [label(i, new[i]) for i in new if i in old and old[i] != new[i]],
        "Added": [label(i, new[i]) for i in new if i not in old],
    }


def main():
    p = argparse.ArgumentParser(description="Check a GEDCOM file, and compare it with an earlier version.")
    p.add_argument("files", nargs="+", metavar="FILE", help="the file to check, or OLD then NEW")
    a = p.parse_args()
    if len(a.files) > 2:
        p.error("give one file, or an old and a new one")
    try:
        texts = [read(f) for f in a.files]
    except (OSError, UnicodeDecodeError) as e:
        p.error(str(e))

    kinds = Counter(kind for _, kind, _ in split_records(texts[-1]))
    print(f"{kinds['INDI']} people, {kinds['FAM']} families, {kinds['SOUR']} sources")
    if len(texts) == 2:
        for heading, rows in compare(*texts).items():
            print(f"\n{heading}: {len(rows)}")
            for row in rows:
                print(f"  {row}")
    problems = find_problems(texts[-1])
    print(f"\nProblems: {len(problems)}")
    for problem in problems:
        print(f"  {problem}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
