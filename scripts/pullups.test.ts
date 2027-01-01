import assert from "node:assert/strict";
import { monday, pullups, totals, weekLabel } from "../src/data/pullups";

assert.deepEqual(totals(pullups), {
  tree: 100,
  parking: 84,
  treeSets: 12,
  parkingSets: 7,
  reps: 184,
  sets: 19,
});
assert.equal(weekLabel("2027-01-01"), "2026 W53");
assert.equal(weekLabel("2026-12-27"), "2026 W52");
assert.equal(monday("2027-01-03"), "2026-12-28");
assert.equal(weekLabel("2027-01-04"), "2027 W01");
assert.equal(
  totals(pullups.filter((day) => monday(day.date) === "2026-12-28")).reps,
  160,
);
assert.equal(
  totals(pullups.filter((day) => day.date.startsWith("2026-12"))).reps,
  144,
);
assert.equal(
  totals(pullups.filter((day) => day.date.startsWith("2027"))).reps,
  40,
);
assert.deepEqual(
  pullups.map((day, index) => totals(pullups.slice(0, index + 1)).reps),
  [24, 54, 82, 112, 144, 184],
);
console.log("Pull-up totals, cumulative sums, and ISO week boundaries passed.");
