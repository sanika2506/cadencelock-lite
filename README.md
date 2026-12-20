# CadenceLock Lite

A keyboard rhythm trainer built with HTML, CSS and vanilla JavaScript. Open the [landing page](dist/index.html) or go straight to [the studio](dist/studio.html) in a desktop browser. The dist directory can also be served by any static web server.

![CadenceLock studio after a successful unlock, showing paired timing bars](docs/studio.png)

Type a custom phrase three consecutive times to enroll. A mismatch restarts the sequence. The studio averages each gap independently and saves the phrase and its timing profile in this browser's localStorage. Verification requires the same text and a similarity score at or above the selected threshold. The last five decisions stay in session memory.

Use a practice phrase. The profile includes readable text, and the client-side decision only controls this demo's feedback.

On the landing page, click or keyboard-activate **Tap a beat** four times to measure three intervals and their average. A fifth tap starts another round. The sampler keeps its measurements in page memory and opens without enrollment.

In the studio, **Timing insights** compares the mean recorded and attempted gaps and identifies the key pair with the largest raw timing difference. The measurements stay in milliseconds in both scoring modes.

## Question 01 — corrections and modifiers

In [handleKeydown](dist/app.js), each accepted printable key adds one character and one performance.now() timestamp. Five letters give five timestamps. Backspace twice removes two characters and their corresponding timestamps with splice, leaving three of each. Shift has a multi-character key name and returns before capture. The uppercase letter adds the fourth timestamp, so intervals returns three gaps.

The handler ignores event.repeat before any mutation. Selected deletions remove the same range from both representations. New typing must append or replace a suffix so that the surviving timestamps remain chronological. Clear input resets both arrays of observations (the field text and its timestamps). Clipboard paste and unmeasured edits cannot supply a timing sample.

## Question 02 — exact scoring and tolerance

In [similarity](dist/app.js), strict mode gives each gap a contribution of `max(0, 1 − |actual − expected| / max(1, expected))`. The percentage is 100 times the mean contribution. For an expected 200 ms and an actual 300 ms, the gap contributes **50%**. With only that gap, the attempt scores exactly 50%.

Tolerance changes the acceptance threshold for the next submission. At 20% tolerance, the minimum is 80% and that attempt is denied. At 50% tolerance, the minimum is 50% and it unlocks. The comparison uses the unrounded score. A text mismatch always gives 0% and is denied.

Normalized rhythm mode first multiplies all observed gaps by the ratio of the expected mean to the observed mean (when the observed mean is positive). A single 300 ms gap therefore rescales to 200 ms and scores 100%. Multiple gaps retain their relative proportions. The chart always shows measured milliseconds.

## Verification

Headless Edge exercised three-sample enrollment, reload persistence, matching and mismatching submissions, repeat suppression, paste cancellation, editing with Backspace and Shift, and both 200/300 ms scoring examples. No console errors or uncaught browser exceptions occurred in that run.

[User stories checklist](USER_STORIES.chk) · [README questions](05_README_QUESTIONS.MD)

[Open the public Vercel demo](https://cadencelock-lite-kappa.vercel.app)
