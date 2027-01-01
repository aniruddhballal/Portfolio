import { asDate, dateKey, monday, shift, type PullupDay } from "./pullups";

export type GridView =
  "daily, weekly" | "weekly, monthly" | "monthly, yearly" | "yearly, lifely";
export const gridViews: GridView[] = [
  "daily, weekly",
  "weekly, monthly",
  "monthly, yearly",
  "yearly, lifely",
];
export type AggregateCell = {
  start: string;
  end: string;
  label: string;
  days: PullupDay[];
};
export type AggregateGroup = AggregateCell & { cells: AggregateCell[] };
const pretty = (date: string) =>
  asDate(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const monthEnd = (year: number, month: number) =>
  dateKey(new Date(Date.UTC(year, month, 0)));

export function aggregateGroups(
  view: GridView,
  entries: PullupDay[],
  first: string,
  today: string,
): AggregateGroup[] {
  const firstYear = Number(first.slice(0, 4));
  const currentYear = Number(today.slice(0, 4));
  const cell = (start: string, end: string, label: string): AggregateCell => ({
    start,
    end,
    label,
    days: entries.filter(
      (day) => day.date >= start && day.date <= end && day.date <= today,
    ),
  });
  const groups: AggregateGroup[] = [];
  if (view === "weekly, monthly") {
    for (let year = firstYear; year <= currentYear; year++)
      for (let month = 1; month <= 12; month++) {
        const start = `${year}-${String(month).padStart(2, "0")}-01`;
        const end = monthEnd(year, month);
        if (end < first) continue;
        const label = asDate(start).toLocaleDateString("en-GB", {
          month: "short",
          timeZone: "UTC",
        });
        const cells: AggregateCell[] = [];
        for (let week = monday(start); week <= end; week = shift(week, 7)) {
          const from = week < start ? start : week;
          const to = shift(week, 6) > end ? end : shift(week, 6);
          cells.push(cell(from, to, `${pretty(from)} – ${pretty(to)}`));
        }
        groups.push({ ...cell(start, end, label), cells });
      }
  } else if (view === "monthly, yearly") {
    for (let year = firstYear; year <= currentYear; year++) {
      const cells = Array.from({ length: 12 }, (_, index) => {
        const start = `${year}-${String(index + 1).padStart(2, "0")}-01`;
        return cell(
          start,
          monthEnd(year, index + 1),
          asDate(start).toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }),
        );
      });
      groups.push({
        ...cell(`${year}-01-01`, `${year}-12-31`, String(year)),
        cells,
      });
    }
  } else if (view === "yearly, lifely") {
    const cells = Array.from(
      { length: currentYear - firstYear + 1 },
      (_, index) => {
        const year = firstYear + index;
        return cell(`${year}-01-01`, `${year}-12-31`, String(year));
      },
    );
    groups.push({ ...cell(first, `${currentYear}-12-31`, "All time"), cells });
  }
  return groups;
}
