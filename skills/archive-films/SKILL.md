---
name: archive-films
description: Find and read digitized archive films and register pages (FamilySearch films, DGS numbers, Lithuanian and Polish archives) when an index entry needs checking against the original.
---

# Finding and reading archive films

An index entry is somebody's transcription. The film is the page itself, and it routinely holds more than the index: parents' names, an informant, an occupation, a marginal note. Read the film whenever a fact matters.

## When it is worth it

Go to the film when an index entry carries a fact a line depends on, when two indexes disagree, when the index is marked "original not viewed" in a write-up, or when a page-by-page read is the only way (an unindexed register for one town and a few years).

## Finding the film

1. The index entry usually names the archive, fund, inventory, file and page already, in the form `LVIA/1226/1/1996` or `KRA/I-49/1/14650 p. 253 #76`. Keep that reference with everything you write.
2. For the film, use the FamilySearch catalog by place: `await FS.catalog('Vidzy')` lists the record types, `FS.catalog(place, { subjectId })` the titles under one type, and `FS.catalogItem(item)` the film notes and DGS numbers. The tools are in https://github.com/ADK920/ancestryConnectivity.
3. A film is read at `https://www.familysearch.org/ark:/61903/3:1:<id>?i=<image>`. Image number is usually page number minus one, but check by eye.
4. Many films are viewable only in a Family History Center or an affiliate library. Say so rather than guessing at the content.

## Reading the page

Read the image with the Read tool, zoomed to the entry. The registers are in Russian (Cyrillic) before about 1915, then Lithuanian or Polish, with a Hebrew column in many Jewish registers. Hebrew gives the patronymic that the civil column may omit.

- Find the entry number first, then read across the columns; the heading row is usually only on the first page of the year.
- Read the whole line, including the margin. The last column is often a correction or a later note.
- Give the original wording and your reading side by side when a letter is doubtful, as the project does with `Karpes?` and `Karpos`.
- The index can be wrong about which line a figure belongs to. On the 1893 Vidzy inspection the index took the mill's turnover from a lower line. Check that the numbers you quote sit on your man's line.

## Recording it

Save the page image to the Drive ancestry folder under the naming rule, with the archive reference and your transcription in the file's description. In the write-up, cite archive, fund, inventory, file, page, entry number, and the film and image if you read one. Say in one line whether you read the original or only the index: the write-ups mark index-only sources, and that distinction is the point.

If the film doesn't exist, isn't online, or isn't readable, say which and what else would hold the same fact (often a duplicate register in another archive, or ordering a copy).
