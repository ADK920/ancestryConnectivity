# Ancestry

- [`an-tool.js`](#add-facts-to-a-tree) adds facts to a family tree.
- [`navy-tool.js`](#navy-service-timeline) finds a sailor's World War II muster roll entries. It is read-only.

## Add facts to a tree

`an-tool.js` adds a fact to a person in an Ancestry tree, and reads a person's page to check it. **It writes to the live tree.**

It runs in an `ancestry.com` tab where the user is signed in, and sends the same save request as the site's "Add fact" form. This is not an official API and may stop working when the site changes. The tree id and user id are read from the page, so neither is stored here.

### How Claude uses it

1. The user signs in to ancestry.com in Chrome with the Claude extension connected.
2. Open a person's facts page in the tree and run the file's contents with the Chrome JavaScript tool. It defines `window.AN`.
3. Preview, save, then check:

```js
const fact = { pid: '<person id>', surname: 'Cohen', gender: 'Male', eventType: 'residence', date: '1889',
               location: 'Vidzy, Vitebsk, Belarus',
               description: 'Taxpayer list. Source: ...' };
await AN.addFact(fact);                   // preview, sends nothing
await AN.addFact(fact, { save: true });   // saves, returns the new fact's id
await AN.readPerson('<person id>');       // page text, to confirm the fact is there
```

### Notes

- Copy `surname` and `gender` exactly from the person's page, because the request carries both.
- `location` is the place's name as plain text. Leave it out when a fact has no place. Ancestry refuses the save (400) if it gets an object, so the tool always sends text.
- `occupation`, `residence`, `census`, `military`, `arrival`, `burial` and `description` facts have been saved this way.
- Editing, deleting, and attaching sources or media are not supported. Put the source in `description`.
- Ancestry's [terms](https://www.ancestry.com/c/legal/termsandconditions) bar automated access that "exceeds the intended standard human use of the Services". Add a few facts at a time, and don't use this for bulk work. To sync a whole tree, use [RootsMagic TreeShare](https://rootsmagic.com/Ancestry), which connects with Ancestry's support.

### Tested

The save request was used on a live tree on 22 and 23 Dec 2026, and each fact was confirmed on the person's page. This tidied file was tested against a simulated page only (preview, save, failed save, read).

On 29 and 30 Dec 2026, nine facts with plain-text places were saved to a live tree with the same request and read back. The tidied file's own code for this is covered by `node --test ancestry/ancestry.test.js`, which uses a stand-in for the site.

## Navy service timeline

`navy-tool.js` searches "U.S., World War II Navy Muster Rolls, 1938-1949" (Ancestry collection 1143) for one sailor and puts the entries in date order.

It searches by service number as well as name. That finds entries whose name was indexed wrongly.

```js
await NAVY.numbers('John Q Sample');                                  // service numbers found under a name
const who = { name: 'John Q Sample', serviceNumber: '123 45 67' };
let t = await NAVY.timeline(who);                                     // returns after about 25 seconds
t = await NAVY.timeline(who);                                         // call again until t.done is true
NAVY.text(t);                                                         // plain text
```

### Reading the result

- Every entry has a link to its record and its image. The index is often wrong, so read the image before adding a fact to the tree.
- `?` marks an entry that may be someone else: the index gives no service number, cuts it short, or puts the right number under a wholly different name.
- An entry with one wrong digit in the service number, or extra digits in front of it, is kept, with a note.
- The enlistment date shown is the most common one in the index.
- Entries with a different number are left out and counted.
- Some dates are estimates, and each one says how it was found. If the enlistment date shown is wrong, pass the right one: `{ name, serviceNumber, enlisted: '5 Mar 1943' }`.
- The rolls cover enlisted sailors, not officers.

### Pace

Ancestry answers 429 when requests come too fast. The tool sends one request every 2.5 seconds, stops at the first 429, and waits two minutes before it will send another. What it has already read is kept until the page is reloaded. Look up one person at a time.

### Tested

On 30 Dec 2026 the first version ran once on live records. It took four calls, read 28 entries for one sailor, left out 12 for other people, and met no 429. Several of the 28 were indexed under a misread surname, and a search by name alone had missed them.

That run also showed three mistakes, since corrected: the enlistment date came from a repeated misreading, a right number under another man's name was accepted as a match, and longer or shortened numbers were dropped. The corrections are covered by `node --test ancestry/ancestry.test.js`, which uses made-up people and a stand-in for the site. They have not been run on the live site.
