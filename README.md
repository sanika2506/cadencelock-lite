# CadenceLock Lite

A keyboard rhythm trainer built with HTML, CSS and vanilla JavaScript. Open the [landing page](dist/index.html) or go straight to [the studio](dist/studio.html) in a desktop browser. The dist directory can also be served by any static web server.

![CadenceLock studio after a successful unlock, showing paired timing bars](docs/studio.png)

Type a practice phrase of 4–64 characters three consecutive times to enroll. A mismatch restarts the sequence. The studio averages each keydown-to-keydown gap independently and saves the phrase's SHA-256 hash, length, and timing profile in this browser's localStorage. If keyup data is available for every character, it also averages key hold times. Verification requires the same phrase and a similarity score at or above the selected threshold. The last five decisions stay in session memory and clear on refresh.

Use a practice phrase. This client-side timing demo is not a secure login. A hash of a guessable phrase can still be guessed offline. The app makes no server request for enrollment or verification. Delete my profile removes the saved profile from this browser.

On the landing page, click or keyboard-activate **Tap a beat** four times to measure three intervals and their average. A fifth tap starts another round. The sampler keeps its measurements in page memory and opens without enrollment.

In the studio, **Timing insights** compares the mean recorded and attempted gaps and identifies the key pair with the largest raw timing difference. The measurements stay in milliseconds in both scoring modes.

## Question 01 — corrections and modifiers

In [handleKeydown](dist/app.js), each accepted printable key adds one character and one performance.now() timestamp. Five letters give five timestamps. Backspace twice removes two characters and their corresponding timestamps with splice, leaving three of each. Shift has a multi-character key name and returns before capture. The uppercase letter adds the fourth timestamp, so intervals returns three gaps.

The handler ignores event.repeat before any mutation. Selected deletions remove the same range from the text, timestamps, and hold-time arrays. New typing must append or replace a suffix so that surviving timestamps remain chronological. Clear input resets the arrays. Clipboard paste and unmeasured edits cannot supply a timing sample.

## Question 02 — exact scoring and tolerance

In [similarity](dist/scoring.js), strict mode gives each gap a contribution of `max(0, 1 − |actual − expected| / max(1, expected))`. The percentage is 100 times the mean contribution. For an expected 200 ms and an actual 300 ms, the gap contributes **50%**. With only that gap and no hold-time data, the attempt scores exactly 50%.

Tolerance changes the acceptance threshold for the next submission. At 20% tolerance, the minimum is 80% and that attempt is denied. The slider is capped at 60% tolerance, so an attempt scoring 50% is still denied. The comparison uses the unrounded score. A text mismatch always gives 0% and is denied.

Normalized rhythm mode first multiplies all observed gaps by the ratio of the expected mean to the observed mean (when the observed mean is positive). A single 300 ms gap therefore rescales to 200 ms and scores 100%. Multiple gaps retain their relative proportions. The chart always shows measured milliseconds. When both enrollment and verification captured every key hold time, the final score uses 70% flight timing and 30% hold timing. The hold component uses strict milliseconds.

## Verification

Headless Edge exercised three-sample enrollment, reload persistence, matching and mismatching submissions, repeat suppression, paste cancellation, editing with Backspace and Shift, and both 200/300 ms scoring examples. No console errors or uncaught browser exceptions occurred in that run.

The app warns touch users to use a physical keyboard. It accepts printable keys from the active keyboard layout, including Caps Lock and Shift output. IME composition is not measured. A correction removes corresponding timestamps and hold times. The minimum phrase length is four characters. Tolerance ranges from 0% to 60% and never accepts a text mismatch. The four-character minimum still offers very little timing data, so this remains an educational demo.

Run the scoring tests with `node --test scoring.test.js`. A Lighthouse run on the deployed landing page reported performance 86, accessibility 100, best practices 100, and SEO 100. The studio reported performance 86, accessibility 96, best practices 88, and SEO 100 before its chart role was corrected. The remaining best-practices finding flags the intentional paste block required by the project. Keyboard hardware comparisons and testing under heavy browser load require physical devices.

[User stories checklist](USER_STORIES.chk) · [README questions](05_README_QUESTIONS.MD)

[Open the public Vercel demo](https://cadencelock-lite-kappa.vercel.app)
