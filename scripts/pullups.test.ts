import assert from "node:assert/strict";
import {
  activityIntensity,
  monday,
  pullups,
  totals,
  weekLabel,
} from "../src/data/pullups";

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

assert.equal(activityIntensity(32, 40), 0.8);
assert.equal(activityIntensity(40, 40), 1);
assert.equal(activityIntensity(24, 40), 0.6);
assert.equal(activityIntensity(0, 40), 0);
assert.equal(activityIntensity(0, 0), 0);
assert.equal(activityIntensity(32, 80), 0.4);
console.log("Continuous daily rep intensity passed.");

const { aggregateGroups } = await import("../src/data/pullup-grids");
for (const view of [
  "weekly, monthly",
  "monthly, yearly",
  "yearly, lifely",
] as const) {
  const groups = aggregateGroups(view, pullups, "2026-12-27", "2027-01-01");
  assert.equal(totals(groups.flatMap((group) => group.days)).reps, 184);
  assert.equal(
    totals(groups.flatMap((group) => group.cells.flatMap((cell) => cell.days)))
      .reps,
    184,
  );
}
const months = aggregateGroups(
  "weekly, monthly",
  pullups,
  "2026-12-27",
  "2027-01-01",
);
assert.equal(totals(months[0].days).reps, 144);
assert.equal(totals(months[1].days).reps, 40);
assert.deepEqual(
  months[0].cells.map((cell) => totals(cell.days).reps),
  [0, 0, 0, 24, 120],
);
assert.equal(totals(months[1].cells[0].days).reps, 40);
console.log("Paired grids: totals and month-boundary splits passed.");
