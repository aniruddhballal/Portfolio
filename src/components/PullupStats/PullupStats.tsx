import { useState } from "react";
import {
  asDate,
  dateKey,
  monday,
  pullups,
  shift,
  totals,
  weekLabel,
} from "../../data/pullups";

type Period = "Weekly" | "Monthly" | "Yearly" | "Overall";
const periods: Period[] = ["Weekly", "Monthly", "Yearly", "Overall"];
const pretty = (date: string) =>
  asDate(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const keyFor = (date: string, period: Period) =>
  period === "Weekly"
    ? monday(date)
    : period === "Monthly"
      ? date.slice(0, 7)
      : period === "Yearly"
        ? date.slice(0, 4)
        : "All time";
const labelFor = (key: string, period: Period) =>
  period === "Weekly"
    ? `${weekLabel(key)} · ${pretty(key)} – ${pretty(shift(key, 6))}`
    : period === "Monthly"
      ? asDate(`${key}-01`).toLocaleDateString("en-GB", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })
      : key;
function Split({ days }: { days: typeof pullups }) {
  const t = totals(days);
  return (
    <span className="pullup-split">
      <span>
        <i className="pullup-key-tree" />
        Tree <b>{t.tree}</b> · {t.treeSets} sets
      </span>
      <span>
        <i className="pullup-key-parking" />
        Parking lot <b>{t.parking}</b> · {t.parkingSets} sets
      </span>
    </span>
  );
}
export default function PullupStats() {
  const [period, setPeriod] = useState<Period>("Weekly");
  const [chosen, setChosen] = useState("");
  const [selectedDay, setSelectedDay] = useState(pullups.at(-1)!.date);
  const [year, setYear] = useState(pullups.at(-1)!.date.slice(0, 4));
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const entries = pullups.filter((day) => day.date <= today);
  const keys = [
    ...new Set(entries.map((day) => keyFor(day.date, period))),
  ].reverse();
  const active = keys.includes(chosen) ? chosen : keys[0];
  const days = entries.filter((day) => keyFor(day.date, period) === active);
  const t = totals(days);
  const selected = entries.filter((day) => day.date === selectedDay);
  const before = entries.filter((day) => day.date <= selectedDay);
  const years = [
    ...new Set([
      today.slice(0, 4),
      ...pullups.map((day) => day.date.slice(0, 4)),
    ]),
  ]
    .sort()
    .reverse();
  const gridStart = monday(`${year}-01-01`);
  const end = `${year}-12-31`;
  const cells: string[] = [];
  for (
    let date = gridStart;
    date <= shift(monday(end), 6);
    date = shift(date, 1)
  )
    cells.push(date);
  const start = days[0]?.date;
  const chartStart =
    period === "Weekly"
      ? active
      : period === "Monthly"
        ? `${active}-01`
        : period === "Yearly"
          ? `${active}-01-01`
          : start;
  const periodEnd =
    period === "Weekly"
      ? shift(active, 6)
      : period === "Monthly"
        ? dateKey(
            new Date(
              Date.UTC(
                Number(active.slice(0, 4)),
                Number(active.slice(5, 7)),
                0,
              ),
            ),
          )
        : period === "Yearly"
          ? `${active}-12-31`
          : today;
  const chartEnd = periodEnd < today ? periodEnd : today;
  const chartDays: string[] = [];
  if (start && chartStart) {
    for (let date = chartStart; date <= chartEnd; date = shift(date, 1))
      chartDays.push(date);
  }
  const points = chartDays.map((date, i) => ({
    date,
    x: 45 + (i / Math.max(1, chartDays.length - 1)) * 910,
    total: totals(days.filter((day) => day.date <= date)).reps,
  }));
  const line = points
    .map((p) => `${p.x},${205 - (p.total / Math.max(1, t.reps)) * 170}`)
    .join(" ");
  return (
    <section
      className="pullup-stats"
      id="strength"
      aria-labelledby="strength-title"
    >
      <header className="endurance-header">
        <p className="eyebrow">STRENGTH / ONE SET AT A TIME</p>
        <h3 id="strength-title">Building, rep by rep.</h3>
        <p>
          Pull-ups at the tree and in the parking lot. A daily record of showing
          up.
        </p>
      </header>
      <div className="pullup-current">
        {[
          ["All time", entries],
          [
            "This week",
            entries.filter((d) => monday(d.date) === monday(today)),
          ],
          [
            "This month",
            entries.filter((d) => d.date.slice(0, 7) === today.slice(0, 7)),
          ],
          [
            "This year",
            entries.filter((d) => d.date.slice(0, 4) === today.slice(0, 4)),
          ],
        ].map(([label, data]) => {
          const list = data as typeof pullups;
          const sum = totals(list);
          return (
            <div key={label as string}>
              <p className="endurance-caption">{label as string}</p>
              <strong>
                {sum.reps}
                <small> reps</small>
              </strong>
              <p>{sum.sets} sets</p>
              <Split days={list} />
            </div>
          );
        })}
      </div>
      <div className="pullup-panel">
        <div className="pullup-heading">
          <div>
            <p className="endurance-caption">DAILY / REPS</p>
            <h4>The consistency grid.</h4>
          </div>
          <label className="pullup-select">
            Year{" "}
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="pullup-grid-scroll">
          <div className="pullup-months" aria-hidden="true">
            {Array.from({ length: cells.length / 7 }, (_, week) => {
              const date = cells[week * 7];
              const month = asDate(date).getUTCMonth();
              const previousMonth = week
                ? asDate(cells[(week - 1) * 7]).getUTCMonth()
                : -1;
              return (
                <span key={date}>
                  {month !== previousMonth && date.startsWith(year)
                    ? asDate(date).toLocaleDateString("en-GB", {
                        month: "short",
                        timeZone: "UTC",
                      })
                    : ""}
                </span>
              );
            })}
          </div>
          <div className="pullup-calendar">
            <div className="pullup-day-labels">
              {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((label, i) => (
                <span key={i}>{label}</span>
              ))}
            </div>
            <div className="pullup-grid">
              {cells.map((date) => {
                const value = totals(
                  entries.filter((d) => d.date === date),
                ).reps;
                const outside = !date.startsWith(year);
                const future = date > today;
                return (
                  <button
                    type="button"
                    key={date}
                    disabled={outside || future}
                    data-level={
                      value === 0 ? 0 : value < 25 ? 1 : value < 35 ? 2 : 3
                    }
                    data-outside={outside || future}
                    aria-label={`${pretty(date)}: ${value ? `${value} reps` : "no entry recorded"}`}
                    aria-pressed={date === selectedDay}
                    title={`${pretty(date)} · ${value ? `${value} reps` : "No entry recorded"}`}
                    onClick={() => setSelectedDay(date)}
                  />
                );
              })}
            </div>
          </div>
        </div>
        <div className="pullup-grid-caption">
          <span>Monday → Sunday · select a day for its sets</span>
          <span>
            Less{" "}
            {[0, 1, 2, 3].map((n) => (
              <i key={n} data-level={n} />
            ))}{" "}
            More
          </span>
        </div>
        <div className="pullup-day-detail" aria-live="polite">
          <h4>
            {pretty(selectedDay)} <span>{weekLabel(selectedDay)}</span>
          </h4>
          <p>
            <b>{totals(selected).reps} reps</b> · {totals(selected).sets} sets
            {!selected.length && " · No entry recorded"}
          </p>
          <Split days={selected} />
          {selected.map((day) => (
            <p key={day.date} className="pullup-set-detail">
              Tree: {day.tree.join(" + ") || "—"} / Parking lot:{" "}
              {day.parking.join(" + ") || "—"}
            </p>
          ))}
          <p className="pullup-running">
            Cumulative through this day: <b>{totals(before).reps}</b> all time ·{" "}
            <b>
              {
                totals(
                  before.filter((d) => monday(d.date) === monday(selectedDay)),
                ).reps
              }
            </b>{" "}
            this week ·{" "}
            <b>
              {
                totals(
                  before.filter(
                    (d) => d.date.slice(0, 7) === selectedDay.slice(0, 7),
                  ),
                ).reps
              }
            </b>{" "}
            this month ·{" "}
            <b>
              {
                totals(
                  before.filter(
                    (d) => d.date.slice(0, 4) === selectedDay.slice(0, 4),
                  ),
                ).reps
              }
            </b>{" "}
            this year
          </p>
        </div>
      </div>
      <div className="pullup-panel">
        <div className="pullup-heading">
          <div>
            <p className="endurance-caption">PROGRESS / CUMULATIVE REPS</p>
            <h4>The work adds up.</h4>
          </div>
          <div className="pullup-tabs" aria-label="Total by">
            {periods.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={period === p}
                onClick={() => {
                  setPeriod(p);
                  setChosen("");
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <label className="pullup-select">
          Period{" "}
          <select
            value={active || ""}
            onChange={(e) => setChosen(e.target.value)}
          >
            {keys.map((key) => (
              <option key={key} value={key}>
                {labelFor(key, period)}
              </option>
            ))}
          </select>
        </label>
        <div className="pullup-chart-total">
          <strong>
            {t.reps}
            <small> reps</small>
          </strong>
          <span>{t.sets} sets</span>
          <Split days={days} />
        </div>
        <div className="pullup-chart-scroll">
          <svg
            className="pullup-chart"
            viewBox="0 0 980 245"
            role="img"
            aria-label={`${labelFor(active || "All time", period)}: cumulative progress to ${t.reps} reps`}
          >
            <title>Cumulative pull-ups in the selected period</title>
            {[0, 0.5, 1].map((n) => (
              <g key={n}>
                <line
                  x1="45"
                  x2="955"
                  y1={205 - n * 170}
                  y2={205 - n * 170}
                  stroke="#cbd4ca"
                />
                <text x="33" y={210 - n * 170} textAnchor="end">
                  {Math.round(n * t.reps)}
                </text>
              </g>
            ))}
            {points.length > 0 && (
              <>
                <polygon
                  points={`45,205 ${line} ${points.at(-1)!.x},205`}
                  fill="#b63e22"
                  opacity="0.09"
                />
                <polyline
                  points={line}
                  fill="none"
                  stroke="#b63e22"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {points
                  .filter((p) => days.some((d) => d.date === p.date))
                  .map((p) => (
                    <circle
                      key={p.date}
                      cx={p.x}
                      cy={205 - (p.total / Math.max(1, t.reps)) * 170}
                      r="4"
                      fill="#b63e22"
                    >
                      <title>
                        {pretty(p.date)}: {p.total} cumulative reps
                      </title>
                    </circle>
                  ))}
                <text x="45" y="235">
                  {pretty(points[0].date)}
                </text>
                <text x="955" y="235" textAnchor="end">
                  {pretty(points.at(-1)!.date)}
                </text>
              </>
            )}
          </svg>
        </div>
        <div className="pullup-table-scroll">
          <table className="pullup-table">
            <caption>{period} totals · select a row to view progress</caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                <th scope="col">Reps / sets</th>
                <th scope="col">Tree reps / sets</th>
                <th scope="col">Parking lot reps / sets</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((key) => {
                const sum = totals(
                  entries.filter((d) => keyFor(d.date, period) === key),
                );
                return (
                  <tr key={key} data-selected={key === active}>
                    <th scope="row">
                      <button
                        onClick={() => setChosen(key)}
                        aria-pressed={key === active}
                      >
                        {labelFor(key, period)}
                      </button>
                    </th>
                    <td>
                      {sum.reps} / {sum.sets}
                    </td>
                    <td>
                      {sum.tree} / {sum.treeSets}
                    </td>
                    <td>
                      {sum.parking} / {sum.parkingSets}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <details className="pullup-log">
        <summary>Daily log & cumulative totals</summary>
        <div className="pullup-table-scroll">
          <table className="pullup-table">
            <caption>Recorded days · cumulative reps through each date</caption>
            <thead>
              <tr>
                {[
                  "Day / ISO week",
                  "Reps / sets",
                  "Tree sets",
                  "Parking lot sets",
                  "All time",
                  "Week",
                  "Month",
                  "Year",
                ].map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...entries].reverse().map((day) => {
                const prior = entries.filter((d) => d.date <= day.date);
                const sum = totals([day]);
                return (
                  <tr key={day.date}>
                    <th scope="row">
                      {pretty(day.date)}
                      <small>{weekLabel(day.date)}</small>
                    </th>
                    <td>
                      {sum.reps} / {sum.sets}
                    </td>
                    <td>
                      {day.tree.join(" + ") || "—"}
                      <small>
                        {sum.tree} reps · {sum.treeSets} sets
                      </small>
                    </td>
                    <td>
                      {day.parking.join(" + ") || "—"}
                      <small>
                        {sum.parking} reps · {sum.parkingSets} sets
                      </small>
                    </td>
                    <td>{totals(prior).reps}</td>
                    <td>
                      {
                        totals(
                          prior.filter(
                            (d) => monday(d.date) === monday(day.date),
                          ),
                        ).reps
                      }
                    </td>
                    <td>
                      {
                        totals(
                          prior.filter(
                            (d) => d.date.slice(0, 7) === day.date.slice(0, 7),
                          ),
                        ).reps
                      }
                    </td>
                    <td>
                      {
                        totals(
                          prior.filter(
                            (d) => d.date.slice(0, 4) === day.date.slice(0, 4),
                          ),
                        ).reps
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
      <footer className="endurance-footer">
        <p>
          Manually logged · latest entry {pretty(pullups.at(-1)!.date)}
          <br />
          Current totals use India time. Blank days mean no entry recorded.
          Weeks use ISO numbering, Monday–Sunday.
        </p>
      </footer>
    </section>
  );
}
