"""Run with: python3 -m unittest discover gedcom   (all people here are made up)"""
import unittest

from check_ged import compare, find_problems

GOOD = """0 HEAD
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Ada /Sample/
1 FAMS @F1@
0 @I2@ INDI
1 NAME Ben /Sample/
1 FAMC @F1@
0 @F1@ FAM
1 WIFE @I1@
1 CHIL @I2@
0 TRLR
"""


class CheckGed(unittest.TestCase):
    def one(self, text, expected):
        problems = find_problems(text)
        self.assertEqual(len(problems), 1, problems)
        self.assertIn(expected, problems[0])

    def test_good_file(self):
        self.assertEqual(find_problems(GOOD), [])

    def test_duplicate_id(self):
        self.one(GOOD.replace("0 TRLR", "0 @S1@ SOUR\n0 @S1@ SOUR\n0 TRLR"), "@S1@ is used by 2 records")

    def test_missing_record(self):
        self.one(GOOD.replace("1 CHIL @I2@", "1 CHIL @I2@\n1 CHIL @I3@"), "@I3@, which is not in the file")

    def test_family_link_missing_on_person(self):
        self.one(GOOD.replace("1 FAMC @F1@\n", ""), "@F1@ lists @I2@ as CHIL")

    def test_family_link_missing_on_family(self):
        self.one(GOOD.replace("1 CHIL @I2@\n", ""), "@F1@ does not list @I2@")

    def test_broken_line(self):
        self.one(GOOD.replace("1 CHAR UTF-8", "1 CHAR UTF-8\nloose text"), "line 3 is not a GEDCOM line")

    def test_cut_short(self):
        self.one(GOOD.replace("0 TRLR\n", ""), "may be cut short")

    def test_compare(self):
        new = GOOD.replace("Ben", "Benjamin").replace("0 TRLR", "0 @I3@ INDI\n1 NAME Cy /Sample/\n0 TRLR")
        self.assertEqual(compare(GOOD, new), {
            "Removed": [], "Changed": ["@I2@ INDI Benjamin Sample"], "Added": ["@I3@ INDI Cy Sample"]})
        self.assertEqual(compare(new, GOOD)["Removed"], ["@I3@ INDI Cy Sample"])


if __name__ == "__main__":
    unittest.main()
