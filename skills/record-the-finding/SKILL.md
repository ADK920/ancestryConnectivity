---
name: record-the-finding
description: Record a new genealogy finding in all three places at once — the Ancestry tree, the GEDCOM working copy and the Google Doc write-up — so they stay in step.
---

# Writing a finding into all three places

The three stores hold the same family and drift apart easily. A finding is not recorded until all three agree, or until the gap is written down.

| Store | What it is | How it changes |
|---|---|---|
| Ancestry tree | The live tree, the one that matters | `ancestry/an-tool.js` (`AN.addFact`), or by hand |
| GEDCOM | A dated working copy in the Drive ancestry folder | New copy each time; the original is never overwritten |
| Google Doc | The sourced write-up, with labels and sources | Edited in place |

## Before writing anything

Read the current write-up and check the fact isn't already there under another spelling. Settle its label first, because the label decides whether it goes in at all: **Confirmed**, **Strong**, **Probable** or **Guess**. Anything below Probable is written as an open question, not as a fact.

Show Andrew what you are about to write, with the label and the source. If the change can be undone, go ahead and say that you did and why; if it cannot, wait for an answer. Removals and merges always wait. These are his records, and a wrong fact in the Ancestry tree spreads to other people's trees.

## The order

1. **Ancestry.** `AN.addFact` previews by default and writes only with `{ save: true }`. Copy `surname` and `gender` exactly from the person's page, since the request carries both. Leave `location` out when a fact has no place. Put the source in `description`. Confirm each save with `AN.readPerson` before the next one, so nothing is added twice. A few facts at a time: Ancestry's terms bar automated access beyond ordinary human use, so never use it for bulk work.
   Add one fact by hand first, watch what the page sends, then reuse that request for the rest, and check every person's page afterwards. Then look at how the site *displays* what you entered: Ancestry's LifeStory text turned an honest "between 1903 and 1921" into "lived in Panevėžys in 1903", and the event had to be hidden from LifeStory. Where a system default asserts something you didn't, such as marking people Living only because no death record was found, say why the label is there.
2. **GEDCOM.** Download the newest working copy, change it, and upload it as a new dated file (`Karnis-Binderoff Family Tree - working copy YYYY-MM-DD.ged`, adding v2, v3 within a day). Never edit the original export. Run `gedcom/check_ged.py old.ged new.ged` before uploading, and read its list of removed people: a merge removes one on purpose, anything else is a mistake.
3. **Write-up.** Add the fact to its table with the label and a bracketed source number, add the source to the numbered list, and tick or remove the open question it answers. Keep the doc's own wording and structure.

## Bringing the three back into line

When the live tree has drifted from the file, audit it and report in four parts: already right, duplicates, dates to correct, and missing. Then take one confirmation covering the lot, make the changes, and check every page afterwards.

Merge duplicates in Ancestry rather than in the GEDCOM, because that is where the record links stay attached.

## Keeping them honest

Say which of the three now holds the fact and which don't. When a store can't be updated, write that down rather than leaving a silent gap.

A fact that only comes from a tree, Andrew's or anyone's, is labelled as such and not promoted by being copied between stores. If a new record contradicts something already written, fix every place it appears, and keep a line saying what changed and why. Living people's details stay out of anything that leaves the family: the GitHub repo is public.
