---
name: when-i-cant-reach-it
description: What to do when a site is blocked, paywalled, rate-limited or needs a sign-in — which browser to try, and how to ask the user for exactly what's needed. Use when a page won't load or refuses access.
---

# When a site can't be reached

## Try in this order

1. **Claude in Chrome**, the user's own browser, with their sign-ins. This is where almost everything works.
2. **The cloud browser**, for public pages Chrome isn't available for.
3. **Ask the user**, when neither can get there.

Work out which one before announcing a problem. A site that refuses the workspace will usually load in Chrome.

## What is known not to work

Find a Grave, NYPL Digital Collections images, loc.gov search, and 1940s.nyc all refuse automated readers. The NYC Municipal Archives catalogue sits behind a bot check, and Yad Vashem's API answers only requests made from its own pages. All of those work from a tab in the user's browser, which is why the repo's tools are built to run there.

## How the browser actually works

Claude can only act in tabs it opened itself. A tab the user already has open, in another window or another Chrome profile, is out of reach even when it is the same computer. When the user says "it's in this browser", the options are to drag that tab into the window Claude is working in, or to let Claude do the step in its own tab.

During a long run that pages through results, ask the user to leave that tab alone. Navigating it mid-run loses the work.

## Sign-ins

Never ask for or accept a password, and never type one. Ask which site needs signing in and in which browser, then wait.

Never complete a two-step verification or a security upgrade step. That is the user's to do, in their own tab, and it is theirs even when it is blocking the task.

A kit, an account or a tree that belongs to someone else needs that person's say-so, not just access to a signed-in window.

## Paywalls and limits

A paywalled page is not a puzzle to solve. Name the page, say it needs a paid account, and put it in the open questions. Two 1953 newspaper mentions of Wolf Karnis sit there still, correctly.

A rate limit means slow down. Wait, retry once more slowly, and if it holds, say so and stop. Never switch account, browser or network to get around a block of any kind.

## Asking well

One good request beats three rounds. Say which specific things you need and why, for example the headstone photograph with its Hebrew lines, the dates under the name, and the family links on the page. Ask for the full-size download rather than a screenshot, since a screenshot is usually too small to read fine print. Say what you will do with it: read it, transcribe it, save it to Drive.

When the user finds something you could not, ask what they typed and which spelling the site showed. That answer is often the breakthrough.

When a platform says a change takes about a day to appear, schedule the check rather than promising to remember.
