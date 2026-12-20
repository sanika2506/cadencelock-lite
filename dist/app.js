"use strict";
const $ = id => document.getElementById(id);
const field = $("phrase");
const storageKey = "cadencelock.lite.v1";
let profile = null;
let storageMessage = "";
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved.phrase === "string" && saved.phrase.length >= 2 &&
      saved.phrase.length <= 64 && Array.isArray(saved.gaps) &&
      saved.gaps.length === saved.phrase.length - 1 &&
      saved.gaps.every(n => Number.isFinite(n) && n >= 0)) profile = saved;
} catch {
  storageMessage = "Profile unavailable. You can record a new one.";
}
let verifying = Boolean(profile);
let stamps = [];
let samples = [];
let target = "";
const history = [];

function intervals(times) {
  return times.slice(1).map((time, i) => time - times[i]);
}
function mean(values) {
  return values.reduce((sum, n) => sum + n, 0) / values.length;
}
function similarity(expected, actual, relative) {
  if (!expected.length || expected.length !== actual.length) return 0;
  const scale = relative && mean(actual) > 0 ? mean(expected) / mean(actual) : 1;
  return 100 * mean(expected.map((gap, i) =>
    Math.max(0, 1 - Math.abs(actual[i] * scale - gap) / Math.max(1, gap))));
}
function timingInsight(expected, actual) {
  const differences = actual.map((gap, i) => gap - expected[i]);
  const largest = differences.reduce((best, delta, i) =>
    Math.abs(delta) > Math.abs(differences[best]) ? i : best, 0);
  const drift = differences[largest];
  const pace = "Average gap " + Math.round(mean(actual)) + " ms (profile " +
    Math.round(mean(expected)) + " ms). ";
  if (Math.abs(drift) < 0.5) return pace + "All gaps matched within half a millisecond.";
  return pace + "Largest timing difference was between keys " + (largest + 1) +
    " and " + (largest + 2) + ", " + Math.round(Math.abs(drift)) + " ms " +
    (drift > 0 ? "slower." : "faster.");
}
function feedback(message, state = "") {
  $("feedback").textContent = message;
  $("feedback").dataset.state = state;
}
function draw() {
  const actual = intervals(stamps);
  const expected = verifying ? profile.gaps : samples.length ? averages() : [];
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
  $("caption").textContent = actual.length ? actual.length + " intervals captured · last gap " +
    Math.round(actual.at(-1)) + " ms" : "Waiting for two keystrokes…";
}
function clearInput() {
  field.value = "";
  stamps = [];
  draw();
}
function averages() {
  return samples[0].map((_, i) => mean(samples.map(sample => sample[i])));
}
function refresh() {
  $("verify").disabled = !profile;
  $("verify").setAttribute("aria-pressed", verifying);
  $("enroll").setAttribute("aria-pressed", !verifying);
  $("title").textContent = verifying ? "Verify rhythm" : "Enroll profile";
  $("step").textContent = verifying ? "Profile saved" : "Sample " + (samples.length + 1) + " / 3";
  $("submit").textContent = verifying ? "Check rhythm" : "Record sample";
  $("hint").textContent = verifying ? "Type your enrolled phrase at your usual pace." :
    target ? "Repeat your phrase with the same rhythm." : "Choose 2–64 characters and type the same phrase three times.";
}
function switchMode(next) {
  $("insight").textContent = "Verify your phrase to compare your pace with your profile.";
  verifying = next;
  samples = [];
  target = "";
  clearInput();
  refresh();
  feedback(next ? "Ready to verify." : "Ready to record.");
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
  } else {
    if (end !== field.value.length) {
      feedback("Append at the end, or erase the suffix before retyping.");
      return;
    }
    if (start >= field.maxLength) return;
    const now = performance.now();
    field.setRangeText(key, start, end, "end");
    stamps.splice(start, end - start, now);
  }
  feedback("Capturing rhythm…");
  draw();
}
field.addEventListener("keydown", handleKeydown);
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
$("tolerance").oninput = () => { $("percent").value = $("tolerance").value + "%"; };
document.querySelector("form").onsubmit = event => {
  event.preventDefault();
  const phrase = field.value;
  const gaps = intervals(stamps);
  if (!verifying) {
    if (phrase.length < 2 || (target && phrase !== target)) {
      samples = [];
      target = "";
      clearInput();
      refresh();
      feedback("Sequence restarted. Enter the first sample again.", "fail");
    } else {
      target = phrase;
      samples.push(gaps);
      if (samples.length === 3) {
        const next = { phrase, gaps: averages() };
        try { localStorage.setItem(storageKey, JSON.stringify(next)); }
        catch {
          samples.pop();
          clearInput();
          feedback("Could not save locally. Enable browser storage and repeat sample three.", "fail");
          return;
        }
        profile = next;
        switchMode(true);
        feedback("Profile enrolled. Type again to verify.", "pass");
      } else {
        clearInput();
        refresh();
        feedback("Sample recorded.", "pass");
      }
    }
  } else {
    const exact = phrase === profile.phrase;
    $("insight").textContent = exact ? timingInsight(profile.gaps, gaps)
      : "Type the enrolled phrase to compare the same key pairs.";
    const score = exact ? similarity(profile.gaps, gaps, $("method").value === "relative") : 0;
    const pass = exact && score >= 100 - Number($("tolerance").value);
    const result = (pass ? "Unlocked" : "Denied") + " · " + score.toFixed(2) + "% similarity";
    feedback(result, pass ? "pass" : "fail");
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
};
refresh();
draw();
if (storageMessage || verifying) feedback(storageMessage || "Ready to verify.");
