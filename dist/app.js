"use strict";
const $ = id => document.getElementById(id);
const field = $("phrase");
const storageKey = "cadencelock.lite.v1";
let profile = null;
let verifying = false;
let stamps = [];
let holds = [];
let pressed = new Map();
let samples = [];
let target = "";
let busy = false;
const history = [];

async function phraseHash(phrase) {
  const bytes = new TextEncoder().encode(phrase);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
function intervals(times) {
  return times.slice(1).map((time, i) => time - times[i]);
}
function timingInsight(expected, actual) {
  const differences = actual.map((gap, i) => gap - expected[i]);
  const largest = differences.reduce((best, delta, i) =>
    Math.abs(delta) > Math.abs(differences[best]) ? i : best, 0);
  const drift = differences[largest];
  const pace = "Average gap " + Math.round(mean(actual)) + " ms (profile " +
    Math.round(mean(expected)) + " ms). ";
  if (Math.abs(drift) < .5) return pace + "All gaps matched within half a millisecond.";
  return pace + "Gap " + (largest + 1) + " (keys " + (largest + 1) +
    " and " + (largest + 2) + ") was " + Math.round(Math.abs(drift)) + " ms " +
    (drift > 0 ? "slower." : "faster.");
}
function feedback(message, state = "") {
  $("feedback").textContent = message;
  $("feedback").dataset.state = state;
}
function averageGaps() {
  return samples[0].gaps.map((_, i) => mean(samples.map(sample => sample.gaps[i])));
}
function averageHolds() {
  return samples[0].holds.map((_, i) => mean(samples.map(sample => sample.holds[i])));
}
function draw() {
  const actual = intervals(stamps);
  const expected = verifying ? profile.gaps : samples.length ? averageGaps() : [];
  const max = Math.max(1, ...actual, ...expected);
  const chart = $("chart");
  chart.replaceChildren();
  for (let i = 0; i < Math.max(expected.length, actual.length); i++) {
    const beat = document.createElement("div");
    beat.className = "beat";
    const describe = n => n === undefined ? "pending" : Math.round(n) + " ms";
    beat.title = "Gap " + (i + 1) + " · expected " + describe(expected[i]) + " · actual " + describe(actual[i]);
    beat.setAttribute("role", "img");
    beat.setAttribute("aria-label", beat.title);
    for (const gap of [expected[i], actual[i]]) {
      const bar = document.createElement("i");
      bar.style.height = gap === undefined ? "0" : Math.max(2, gap / max * 94) + "%";
      beat.append(bar);
    }
    chart.append(beat);
  }
  $("counter").value = field.value.length + " keys captured";
  $("caption").textContent = actual.length ? actual.length + " intervals captured · last gap " +
    Math.round(actual.at(-1)) + " ms" : "Waiting for two keystrokes…";
  $("chart-summary").textContent = actual.length
    ? "Captured gaps: " + actual.map((gap, i) => "gap " + (i + 1) + " " + Math.round(gap) + " ms").join(", ")
    : "Waiting for a typing sample.";
}
function clearInput() {
  field.value = "";
  stamps = [];
  holds = [];
  pressed.clear();
  draw();
}
function refresh() {
  $("verify").disabled = !profile;
  $("delete").disabled = !profile;
  $("verify").setAttribute("aria-pressed", verifying);
  $("enroll").setAttribute("aria-pressed", !verifying);
  $("title").textContent = verifying ? "Verify rhythm" : "Enroll profile";
  $("step").textContent = verifying ? "Profile saved" : "Sample " + (samples.length + 1) + " / 3";
  $("submit").textContent = verifying ? "Check rhythm" : "Record sample";
  $("hint").textContent = verifying ? "Type your enrolled phrase at your usual pace." :
    target ? "Repeat the same phrase. This is sample " + (samples.length + 1) + " of 3." :
      "Choose 4–64 characters and type the same phrase three times.";
}
function switchMode(next) {
  verifying = next;
  samples = [];
  target = "";
  clearInput();
  refresh();
  $("insight").textContent = "Verify your phrase to compare your pace with your profile.";
  feedback(next ? "Start typing to check your rhythm." : "Start typing to record a sample.");
  field.focus();
}
function handleKeydown(event) {
  const key = event.key;
  if (event.repeat) { event.preventDefault(); return; }
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
  if (key !== "Backspace" && key.length !== 1) return;
  event.preventDefault();
  const start = field.selectionStart;
  const end = field.selectionEnd;
  if (key === "Backspace") {
    const from = start === end ? Math.max(0, start - 1) : start;
    field.setRangeText("", from, end, "end");
    stamps.splice(from, end - from);
    holds.splice(from, end - from);
    pressed.clear();
  } else {
    if (end !== field.value.length) {
      feedback("Append at the end, or erase the suffix before retyping.");
      return;
    }
    if (start >= field.maxLength) return;
    const now = performance.now();
    field.setRangeText(key, start, end, "end");
    stamps.splice(start, end - start, now);
    holds.splice(start, end - start, null);
    pressed.set(event.code || key, { index: start, time: now });
  }
  feedback(field.value.length + " keys captured. " + (verifying ? "Press Check rhythm when finished." : "Press Record sample when finished."));
  draw();
}
field.addEventListener("keydown", handleKeydown);
field.addEventListener("keyup", event => {
  const press = pressed.get(event.code || event.key);
  if (!press) return;
  if (stamps[press.index] === press.time) holds[press.index] = performance.now() - press.time;
  pressed.delete(event.code || event.key);
});
for (const type of ["paste", "drop", "beforeinput"]) {
  field.addEventListener(type, event => {
    event.preventDefault();
    feedback("Use individual keyboard presses to record timing.");
  });
}
field.addEventListener("input", () => {
  clearInput();
  feedback("Unmeasured edit cleared. Type the phrase again.");
});
$("clear").onclick = () => { clearInput(); feedback("Input cleared."); field.focus(); };
$("enroll").onclick = () => switchMode(false);
$("verify").onclick = () => switchMode(true);
$("delete").onclick = () => {
  localStorage.removeItem(storageKey);
  profile = null;
  switchMode(false);
  feedback("Profile deleted from this browser.");
};
$("tolerance").oninput = () => { $("percent").value = $("tolerance").value + "%"; };
document.querySelector("form").onsubmit = async event => {
  event.preventDefault();
  if (busy) return;
  busy = true;
  try {
    const phrase = field.value;
    const gaps = intervals(stamps);
    if (!verifying) {
      if (phrase.length < 4 || (target && phrase !== target)) {
        samples = [];
        target = "";
        clearInput();
        refresh();
        feedback("Sequence restarted. Enter a phrase of at least four characters.", "fail");
        return;
      }
      target = phrase;
      samples.push({ gaps, holds: [...holds] });
      if (samples.length === 3) {
        const next = { hash: await phraseHash(phrase), length: phrase.length, gaps: averageGaps() };
        if (samples.every(sample => sample.holds.every(Number.isFinite))) next.holds = averageHolds();
        try { localStorage.setItem(storageKey, JSON.stringify(next)); }
        catch {
          samples.pop();
          clearInput();
          feedback("Could not save locally. Enable browser storage and repeat sample three.", "fail");
          return;
        }
        profile = next;
        switchMode(true);
        feedback("Profile saved. Type the phrase again to check it.", "pass");
      } else {
        clearInput();
        refresh();
        feedback("Sample " + samples.length + " of 3 recorded.", "pass");
      }
    } else {
      const exact = phrase.length === profile.length && await phraseHash(phrase) === profile.hash;
      const flightScore = exact ? similarity(profile.gaps, gaps, $("method").value === "relative") : 0;
      const hasHold = profile.holds && holds.every(Number.isFinite);
      const score = exact && hasHold
        ? flightScore * .7 + similarity(profile.holds, holds, false) * .3 : flightScore;
      const pass = exact && score >= 100 - Number($("tolerance").value);
      const result = (pass ? "Unlocked" : "Denied") + " · " + score.toFixed(2) + "% similarity";
      feedback(result, pass ? "pass" : "fail");
      $("insight").textContent = exact ? timingInsight(profile.gaps, gaps)
        : "Type the enrolled phrase to compare the same key pairs.";
      history.unshift(result);
      history.splice(5);
      $("history").replaceChildren(...history.map(entry => {
        const item = document.createElement("li");
        item.textContent = entry;
        return item;
      }));
      field.select();
    }
    field.focus();
  } finally { busy = false; }
};
async function initialize() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.gaps) && saved.gaps.length >= 3 &&
        saved.gaps.every(n => Number.isFinite(n) && n >= 0)) {
      if (typeof saved.phrase === "string") {
        profile = { hash: await phraseHash(saved.phrase), length: saved.phrase.length, gaps: saved.gaps };
        localStorage.setItem(storageKey, JSON.stringify(profile));
      } else if (typeof saved.hash === "string" && saved.length === saved.gaps.length + 1) profile = saved;
    }
    if (saved && !profile) localStorage.removeItem(storageKey);
  } catch {
    feedback("Browser storage is unavailable. Allow local storage to save a profile.", "fail");
  }
  verifying = Boolean(profile);
  refresh();
  draw();
  if (verifying) feedback("Saved profile found. Type your phrase to check it.");
  if ("ontouchstart" in window && matchMedia("(pointer: coarse)").matches) $("mobile-note").hidden = false;
}
initialize();
