import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseActivities, importActivities } from './import-strava.mjs'

test('one-line, split-line, HTML tabs, long durations and numeric titles', () => {
  const rows = parseActivities('Run\tMon, 10/19/2026\t5 × 4min 12:34\t20:01\t5.17 km\t10 m\nRide\tTue, 10/20/2026\tPrivate ride\\\n&#x9;1:02:03\t1,234.56 km\t1,200 m\\\n')
  assert.equal(rows.length, 2)
  assert.equal(rows[0].seconds, 1201)
  assert.equal(rows[1].seconds, 3723)
  assert.equal(rows[1].distanceKm, 1234.56)
})
test('malformed rows fail rather than silently dropping activities', () => {
  assert.throws(() => parseActivities('Run\tMon, 10/19/2026\tmissing metrics'))
  assert.throws(() => parseActivities('Run\tMon, 02/30/2026\tx\t12:00\t1 km\t0 m'))
})
test('import replaces overlap and retains PBs and baseline without external data files', () => {
  const zero = () => ({ distanceKm: 0, timeHours: 0, elevGainM: 0, activities: 0 })
  const previous = { distanceKm: 5, timeHours: 1, elevGainM: 20, activities: 1 }
  const overlap = { distanceKm: 3, timeHours: 0.5, elevGainM: 10, activities: 3 }
  const total = { distanceKm: 8, timeHours: 1.5, elevGainM: 30, activities: 4 }
  const baseline = {
    fetchedAt: '2026-10-20T00:00:00Z',
    run: { allTime: zero(), pbs: [{ label: '5K', time: '20:00' }] },
    ride: { allTime: { ...total }, pbs: [] },
    weekly: [
      { weekStart: '2026-10-12', run: zero(), ride: { ...previous } },
      { weekStart: '2026-10-19', run: zero(), ride: { ...overlap } },
    ],
    monthly: [{ month: '2026-10', label: 'Oct 2026', run: zero(), ride: { ...total } }],
    annual: [{ year: 2026, run: zero(), ride: { ...total } }],
  }
  const rows = parseActivities('Ride\tMon, 10/19/2026\tRide\t30:00\t4 km\t12 m\nRun\tTue, 10/20/2026\tRun\n\t20:00\t3 km\t8 m\nWalk\tTue, 10/20/2026\tWalk\t10:00\t1 km\t0 m\n')
  const before = JSON.stringify(baseline)
  const { data, totals } = importActivities(baseline, rows, '2026-12-27T00:00:00Z')
  assert.equal(JSON.stringify(baseline), before)
  assert.deepEqual(data.run.pbs, baseline.run.pbs)
  assert.equal(data.ride.allTime.activities, baseline.ride.allTime.activities - 3 + totals.ride.activities)
  assert.equal(data.run.allTime.activities, baseline.run.allTime.activities + totals.run.activities)
  assert.equal(data.ride.allTime.distanceKm, 9)
  assert.equal(data.monthly[0].ride.distanceKm, 9)
  assert.equal(data.annual[0].ride.distanceKm, 9)
  assert.deepEqual(data.weekly.filter(w => w.weekStart < '2026-10-19'), baseline.weekly.filter(w => w.weekStart < '2026-10-19'))
  assert.deepEqual(importActivities(baseline, rows, '2026-12-27T00:00:00Z').data, data)
  for (const sport of ['run', 'ride']) {
    assert.equal(data.weekly.reduce((sum, w) => sum + w[sport].activities, 0), data[sport].allTime.activities)
    assert.equal(data.annual.reduce((sum, w) => sum + w[sport].activities, 0), data[sport].allTime.activities)
  }
})
