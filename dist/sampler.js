"use strict";

const tap = document.getElementById("tap");
const statusLine = document.getElementById("sample-status");
const bars = document.querySelector(".bars");
const axis = document.querySelector(".axis");
const taps = [];

tap.addEventListener("keydown", event => {
  if (event.repeat) event.preventDefault();
});
tap.addEventListener("click", () => {
  if (taps.length === 4) taps.length = 0;
  taps.push(performance.now());
  const gaps = taps.slice(1).map((time, i) => time - taps[i]);
  const limit = Math.max(300, Math.ceil(Math.max(0, ...gaps) / 300) * 300);
  bars.replaceChildren();
  bars.style.gridTemplateColumns = "repeat(3, minmax(0, 1fr))";
  axis.replaceChildren(...[limit, limit * 2 / 3, limit / 3, 0].map(value => {
    const tick = document.createElement("span");
    tick.textContent = value === limit ? value + " ms" : value;
    return tick;
  }));
  for (const gap of gaps) {
    const column = document.createElement("span");
    const bar = document.createElement("i");
    bar.className = "measured";
    bar.style.height = Math.max(1, gap / limit * 100) + "%";
    column.append(bar);
    bars.append(column);
  }
  const legend = document.querySelector(".monitor .legend");
  legend.lastElementChild.textContent = "Measured gaps";
  if (legend.children.length > 1) legend.firstElementChild.remove();
  document.getElementById("sample-label").textContent = "Beat " + taps.length + " of 4";
  const description = gaps.length ? gaps.map(gap => Math.round(gap) + " ms").join(", ") : "Waiting for a second beat";
  document.querySelector(".plot").setAttribute("aria-label", description);
  statusLine.textContent = taps.length === 4
    ? "Average gap " + Math.round((taps[3] - taps[0]) / 3) + " ms. Tap to start again."
    : "Beat " + taps.length + " captured. Tap again.";
});
