export type PullupDay = { date: string; tree: number[]; parking: number[] };

// One entry per day; each number is the reps in one set.
export const pullups: PullupDay[] = [
  { date: "2026-12-27", tree: [], parking: [12, 12] },
  { date: "2026-12-28", tree: [8, 10], parking: [12] },
  { date: "2026-12-29", tree: [7, 7, 6, 8], parking: [] },
  { date: "2026-12-30", tree: [10, 8], parking: [12] },
  { date: "2026-12-31", tree: [10, 10], parking: [12] },
  { date: "2027-01-01", tree: [8, 8, 10, 10], parking: [12, 12, 12] },
];

export const asDate = (date: string) => new Date(`${date}T00:00:00Z`);
export const dateKey = (date: Date) => date.toISOString().slice(0, 10);
export function shift(date: string, days: number) {
  const value = asDate(date);
  value.setUTCDate(value.getUTCDate() + days);
  return dateKey(value);
}
export function monday(date: string) {
  return shift(date, -((asDate(date).getUTCDay() + 6) % 7));
}
export function weekLabel(date: string) {
  const thursday = asDate(shift(monday(date), 3));
  const year = thursday.getUTCFullYear();
  const week = Math.ceil(
    ((thursday.getTime() - asDate(`${year}-01-01`).getTime()) / 86400000 + 1) /
    7,
  );
  return `${year} W${String(week).padStart(2, "0")}`;
}
export function totals(days: PullupDay[]) {
  const tree = days.reduce(
    (n, day) => n + day.tree.reduce((a, b) => a + b, 0),
    0,
  );
  const parking = days.reduce(
    (n, day) => n + day.parking.reduce((a, b) => a + b, 0),
    0,
  );
  const treeSets = days.reduce((n, day) => n + day.tree.length, 0);
  const parkingSets = days.reduce((n, day) => n + day.parking.length, 0);
  return {
    tree,
    parking,
    treeSets,
    parkingSets,
    reps: tree + parking,
    sets: treeSets + parkingSets,
  };
}

// Continuous intensity, shared across years so daily totals remain comparable.
export function activityIntensity(reps: number, maxReps: number) {
  return maxReps > 0 ? Math.max(0, Math.min(1, reps / maxReps)) : 0;
}
