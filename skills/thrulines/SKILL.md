---
name: thrulines
description: Set up, diagnose and read Ancestry ThruLines to find how a DNA match descends from a shared ancestor. Use for ThruLines, Common Ancestors, or a match whose path to the tree is unknown.
---

# ThruLines

ThruLines guesses how a DNA match relates by joining the tree linked to the kit with other members' trees, and drawing the chain of people between you. It supplies a story for how shared DNA might have got there. The DNA is the evidence; the path is a lead.

It is read in a signed-in Ancestry tab in Claude in Chrome. There is no tool for it in the repo. The main page is `/discoveryui-geneticfamily/thrulines/<test id>`, and an ancestor's card is `/discoveryui-geneticfamily/thrulines/tree/<node>/for/<test id>`.

## It needs three things to work

1. **A tree linked to the kit.** Without one, ThruLines can do almost nothing.
2. **The test linked to the tester's own person record** in that tree. A test attached to a sibling's record leaves ThruLines blank.
3. **The tester's own details filled in** — full name, birth date and, in particular, birth place — and the same for the generations immediately above.

After any of these is fixed, Ancestry takes about a day to rebuild. Schedule the check rather than promising to remember.

## Diagnosing a blank or thin ThruLines

- **Common Ancestors still works but ThruLines is empty.** That pattern points at the test being linked to the wrong person in the tree, not at missing data.
- **An ancestor's card shows no matches** where it showed some yesterday, or the page carries an upgrade banner or a new layout. Ancestry is mid-rebuild; give the counts a day before reading anything into them.
- **A whole branch is empty.** That means nobody descending from it has a tree deep enough to join, not that the branch has no living descendants.
- **Cousins show as "half".** This usually means the two trees disagree about a spouse — one names a wife the other doesn't, or names her differently. It is on the other family's side and not yours to fix, and it does not mean the relationship is half.

## Reading a card

An ancestor's card shows that ancestor, the chain of descent below them, and the matches at the bottom with their shared cM. Note for each path whether a person in it came from **your** tree or was **suggested** from someone else's: Ancestry labels suggested people "potential", and those are the ones to treat as leads.

A path through a child you did not know about is the most valuable thing ThruLines produces, and also the least proven. That is how Ida was found: the tree stopped at Leib, a stranger's tree carried on through a daughter nobody here had recorded, and ThruLines spliced the two.

## Turning a path into a fact

1. Check the other tree's **attached records**, rather than inheriting its citations. One of them may belong to a different family entirely.
2. Look for corroboration **in your own files** — a witness on a certificate, a shared address, a name in a manifest.
3. Find a record that names the parent, and only then drop the probable label.

Record the path, the matches and their cM in the write-up, following `write-the-family-document`, and keep living matches' names out of anything that leaves the family. `dna-matches` covers the match list itself.
