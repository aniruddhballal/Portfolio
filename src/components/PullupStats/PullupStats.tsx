import { Fragment, useState, type CSSProperties } from "react";
import {
  activityIntensity,
  asDate,
  monday,
  pullups,
  shift,
  totals,
} from "../../data/pullups";

import {
  aggregateGroups,
  gridViews,
  type GridView,
} from "../../data/pullup-grids";

const pretty = (date: string) =>
  asDate(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const weekSpan = (date: string) =>
  `${pretty(monday(date))} – ${pretty(shift(monday(date), 6))}`;
const count = (days: typeof pullups) => {
  const total = totals(days);
  return `${total.reps} (${total.sets})`;
};
export default function PullupStats() {
  const [view, setView] = useState<GridView>("daily, weekly");
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const entries = pullups.filter((day) => day.date <= today);
  const dailyMax = Math.max(0, ...entries.map((day) => totals([day]).reps));
  const firstRecord = pullups.map((day) => day.date).sort()[0] ?? today;
  const gridStart = monday(firstRecord);
  const end = `${today.slice(0, 4)}-12-31`;
  const cells: string[] = [];
  for (
    let date = gridStart;
    date <= shift(monday(end), 6);
    date = shift(date, 1)
  )
    cells.push(date);
  const gridMonths = [
    ...new Set(
      cells
        .filter((date) => date >= firstRecord && date <= end)
        .map((date) => date.slice(0, 7)),
    ),
  ].slice(1);
  const weeklyDays = new Map(
    [...new Set(cells.map((date) => monday(date)))].map((week) => [
      week,
      entries.filter((day) => monday(day.date) === week),
    ]),
  );
  const weeklyMax = Math.max(
    0,
    ...[...weeklyDays.values()].map((days) => totals(days).reps),
  );
  const gridMax = dailyMax;
  const groups = aggregateGroups(view, entries, firstRecord, today);
  const childMax = Math.max(
    0,
    ...groups.flatMap((group) =>
      group.cells.map((cell) => totals(cell.days).reps),
    ),
  );
  const parentMax = Math.max(
    0,
    ...groups.map((group) => totals(group.days).reps),
  );
  const selectedMax = view === "daily, weekly" ? dailyMax : childMax;
  const selectedUnit = {
    "daily, weekly": "day",
    "weekly, monthly": "week",
    "monthly, yearly": "month",
    "yearly, lifely": "year",
  }[view];
  return (
    <section
      className="pullup-stats"
      id="strength"
      aria-labelledby="strength-title"
    >
      <header className="endurance-header">
        <p className="eyebrow">PULLUPS / ONE SET AT A TIME</p>
        <h3 id="strength-title">i hang from trees and stuff..</h3>
      </header>
      <div
        className="pullup-panel"
        style={{ "--pullup-columns": cells.length / 7 } as CSSProperties}
      >
        <div className="pullup-heading pullup-controls">
          <div
            className="pullup-tabs pullup-pair-tabs"
            role="group"
            aria-label="Pullup grid scale"
          >
            {gridViews.map((option) => (
              <button
                key={option.split(",")[0]}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
              >
                {option.split(",")[0]}
              </button>
            ))}
          </div>
          <span className="pullup-grid-range">
            {pretty(firstRecord)} –{" "}
            {pretty(
              pullups
                .map((day) => day.date)
                .sort()
                .at(-1) ?? firstRecord,
            )}
            <span className="pullup-grid-max" aria-live="polite">
              Max: {selectedMax}/{selectedUnit}
            </span>
          </span>
        </div>
        {view === "daily, weekly" ? (
          <div className="pullup-grid-scroll">
            <div
              className="pullup-months"
              aria-hidden="true"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, gridMonths.length)}, minmax(0, 1fr))`,
              }}
            >
              {gridMonths.map((month) => (
                <span key={month}>
                  {asDate(`${month}-01`).toLocaleDateString("en-GB", {
                    month: "short",
                    timeZone: "UTC",
                  })}
                </span>
              ))}
            </div>
            <div className="pullup-calendar">
              <div
                className="pullup-grid"
                style={{
                  gridTemplateColumns: `repeat(${cells.length / 7}, var(--pullup-cell-size))`,
                }}
              >
                {cells.map((date) => {
                  const value = totals(
                    entries.filter((d) => d.date === date),
                  ).reps;
                  const outside = date < firstRecord;
                  const future = date > today;
                  return (
                    <Fragment key={date}>
                      <button
                        type="button"
                        disabled={outside || future}
                        style={{
                          backgroundColor: outside
                            ? "#eeece6"
                            : future
                              ? "#d4d4d4"
                              : `color-mix(in srgb, #193337 ${activityIntensity(value, gridMax) * 100}%, #ffffff)`,
                        }}
                        data-outside={outside}
                        data-before-record={outside}
                        data-future={future}
                        aria-label={`${pretty(date)}: ${value ? count(entries.filter((day) => day.date === date)) : outside ? "Before tracking began" : future ? "future date" : "no entry recorded"}`}
                        title={`${pretty(date)} · ${value ? count(entries.filter((day) => day.date === date)) : outside ? "Before tracking began" : future ? "Future date" : "No entry recorded"}`}
                      />
                      {asDate(date).getUTCDay() === 0 && (
                        <button
                          type="button"
                          className="pullup-week-total"
                          disabled={monday(date) > today}
                          data-future={monday(date) > today}
                          style={{
                            backgroundColor:
                              monday(date) > today
                                ? "#d4d4d4"
                                : `color-mix(in srgb, #b63e22 ${activityIntensity(totals(weeklyDays.get(monday(date)) ?? []).reps, weeklyMax) * 100}%, #ffffff)`,
                          }}
                          aria-label={`${weekSpan(date)}: ${monday(date) > today ? "Future week" : count(weeklyDays.get(monday(date)) ?? [])}`}
                          title={`${weekSpan(date)}: ${monday(date) > today ? "Future week" : count(weeklyDays.get(monday(date)) ?? [])}`}
                        />
                      )}
                    </Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div
            className="pullup-aggregate-groups"
            data-view={view}
            style={{ "--month-count": groups.length } as CSSProperties}
          >
            {groups.map((group) => (
              <div className="pullup-aggregate-group" key={group.start}>
                <p>{group.label}</p>
                <div className="pullup-aggregate-children">
                  {group.cells.map((cell) => {
                    const beforeRecord = cell.end < firstRecord;
                    const future = cell.start > today;
                    const label = `${cell.label}: ${beforeRecord ? "Before tracking began" : future ? "Future period" : count(cell.days)}`;
                    return (
                      <button
                        key={cell.start}
                        type="button"
                        disabled={beforeRecord || future}
                        data-before-record={beforeRecord}
                        data-future={future}
                        aria-label={label}
                        title={label}
                        style={{
                          backgroundColor: beforeRecord
                            ? "#eeece6"
                            : future
                              ? "#d4d4d4"
                              : `color-mix(in srgb, #193337 ${activityIntensity(totals(cell.days).reps, childMax) * 100}%, #fff)`,
                        }}
                      />
                    );
                  })}
                  {view === "weekly, monthly" &&
                    Array.from(
                      { length: 6 - group.cells.length },
                      (_, index) => (
                        <span key={`padding-${index}`} aria-hidden="true" />
                      ),
                    )}
                </div>
                <div className="pullup-aggregate-parent">
                  <button
                    type="button"
                    disabled={group.start > today}
                    data-future={group.start > today}
                    aria-label={`${group.label} total: ${group.start > today ? "Future period" : count(group.days)}`}
                    title={`${group.label} total: ${group.start > today ? "Future period" : count(group.days)}`}
                    style={{
                      backgroundColor:
                        group.start > today
                          ? "#d4d4d4"
                          : `color-mix(in srgb, #b63e22 ${activityIntensity(totals(group.days).reps, parentMax) * 100}%, #fff)`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
