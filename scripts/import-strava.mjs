import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const header = /^([^\t\r\n]+)\s*\t\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*\t/gm
const empty = () => ({ distanceKm: 0, timeHours: 0, elevGainM: 0, activities: 0 })
const round = n => Math.round((n + Number.EPSILON) * 100) / 100
const hash = text => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex')
const week = date => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7)
  return d.toISOString().slice(0, 10)
}

export function parseActivities(text) {
  header.lastIndex = 0
  text = text.replace(/^\uFEFF/, '').replace(/&#x9;|&#9;|&Tab;/gi, '\t')
  const matches = [...text.matchAll(header)]
  if (!matches.length) throw new Error('No activity rows found.')
  if (text.slice(0, matches[0].index).trim()) throw new Error('Unexpected content before first activity.')
  return matches.map((match, i) => {
    const [, type, month, day, year] = match
    const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    const parsedDate = new Date(`${date}T00:00:00Z`)
    if (!Number.isFinite(+parsedDate) || parsedDate.toISOString().slice(0, 10) !== date) {
      throw new Error(`Invalid activity date: ${date}`)
    }
    const body = text.slice(match.index + match[0].length, matches[i + 1]?.index ?? text.length)
    // Read metrics from the end, so dates/numbers/times in titles are harmless.
    const metrics = body.match(/^([\s\S]*?)\s+(\d+:\d{2}(?::\d{2})?)\s+([\d,]+(?:\.\d+)?)\s*km\s+([\d,]+(?:\.\d+)?)\s*m\s*[\\\s]*$/)
    if (!metrics) throw new Error(`Malformed activity: ${type.trim()} ${date}: ${body.trim()}`)
    const parts = metrics[2].split(':').map(Number)
    if (parts.slice(1).some(n => n >= 60)) throw new Error(`Invalid duration on ${date}: ${metrics[2]}`)
    const seconds = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1]
    return { type: type.trim(), date, seconds,
      distanceKm: Number(metrics[3].replaceAll(',', '')),
      elevGainM: Number(metrics[4].replaceAll(',', '')) }
  })
}

export function importActivities(baseline, activities, now) {
  const data = structuredClone(baseline)
  const start = activities.map(a => a.date).sort()[0]
  const end = activities.map(a => a.date).sort().at(-1)
  if (week(start) !== start) throw new Error('Export must start on a Monday to replace complete overlapping weekly totals.')
  const overlap = data.weekly.filter(w => w.weekStart >= start)
  if (overlap.some(w => w.weekStart > end)) throw new Error('Export does not cover the existing data through its latest week.')
  // Existing aggregate data has no daily records: remove the complete overlap first.
  for (const w of overlap) {
    if (w.weekStart.slice(0, 7) !== new Date(new Date(`${w.weekStart}T00:00:00Z`).getTime() + 6 * 86400000).toISOString().slice(0, 7)) {
      throw new Error('Cannot safely replace a baseline week crossing a month boundary without daily records.')
    }
    for (const sport of ['run', 'ride']) {
      const periods = [data[sport].allTime, data.monthly.find(m => m.month === w.weekStart.slice(0, 7))?.[sport], data.annual.find(y => y.year === Number(w.weekStart.slice(0, 4)))?.[sport]]
      for (const period of periods) {
        if (!period) throw new Error('Missing baseline aggregate.')
        for (const key of Object.keys(empty())) period[key] = round(period[key] - w[sport][key])
      }
    }
  }
  data.weekly = data.weekly.filter(w => w.weekStart < start)
  const totals = { run: empty(), ride: empty() }
  const add = (period, a) => {
    period.distanceKm += a.distanceKm
    period.timeHours += a.seconds / 3600
    period.elevGainM += a.elevGainM
    period.activities++
  }
  for (const a of activities) {
    const sport = a.type === 'Run' ? 'run' : a.type === 'Ride' ? 'ride' : null
    if (!sport) continue
    add(totals[sport], a)
    add(data[sport].allTime, a)
    for (const [collection, key, value] of [[data.weekly, 'weekStart', week(a.date)], [data.monthly, 'month', a.date.slice(0, 7)], [data.annual, 'year', Number(a.date.slice(0, 4))]]) {
      let entry = collection.find(e => e[key] === value)
      if (!entry) {
        entry = { [key]: value, run: empty(), ride: empty() }
        if (key === 'month') entry.label = new Date(`${value}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
        collection.push(entry)
      }
      add(entry[sport], a)
    }
  }
  for (const period of [data.run.allTime, data.ride.allTime, ...[...data.weekly, ...data.monthly, ...data.annual].flatMap(e => [e.run, e.ride])]) {
    for (const key of Object.keys(empty())) period[key] = round(period[key])
  }
  data.weekly.sort((a, b) => a.weekStart.localeCompare(b.weekStart))
  data.monthly.sort((a, b) => a.month.localeCompare(b.month))
  data.annual.sort((a, b) => a.year - b.year)
  data.fetchedAt = now
  for (const sport of ['run', 'ride']) data[sport].allTime.fetchedAt = now
  return { data, start, end, totals }
}

function main() {
  const dataPath = path.join(root, 'src/data/strava.json')
  const statePath = path.join(root, 'scripts/strava-import-state.json')
  const candidates = process.argv[2] ? [path.resolve(process.argv[2])] : fs.readdirSync(root)
    .filter(name => name.endsWith('.txt'))
    .map(name => path.join(root, name))
    .filter(file => { header.lastIndex = 0; return header.test(fs.readFileSync(file, 'utf8')) })
  if (candidates.length !== 1) throw new Error('Expected one activity export .txt in the project root. Specify one with npm run strava3 -- "filename.txt".')
  const source = fs.readFileSync(candidates[0], 'utf8')
  const activities = parseActivities(source)
  const current = fs.readFileSync(dataPath, 'utf8')
  const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : null
  if (state && hash(current) !== state.outputHash) throw new Error('strava.json changed outside this importer. Reconcile those changes before importing; the saved baseline has been preserved.')
  const start = activities.map(a => a.date).sort()[0]
  if (state && start !== state.start) throw new Error(`Keep a cumulative export starting ${state.start}; a later start would lose previously imported activities.`)
  if (state?.sourceHash === hash(source)) { console.log('Already imported; no changes.'); return }
  const baseline = state?.baseline ?? JSON.parse(current)
  const result = importActivities(baseline, activities, new Date().toISOString())
  const output = JSON.stringify(result.data, null, 2) + '\n'
  const nextState = { baseline, start, sourceHash: hash(source), outputHash: hash(output) }
  // Save recovery state before replacing the website snapshot.
  fs.writeFileSync(statePath, JSON.stringify(nextState, null, 2) + '\n')
  fs.writeFileSync(dataPath, output)
  console.log(`Imported ${result.start} through ${result.end} from ${path.basename(candidates[0])}`)
  for (const [sport, total] of Object.entries(result.totals)) console.log(`${sport}: ${total.activities} activities, ${round(total.distanceKm)} km, ${round(total.timeHours)} hours, ${total.elevGainM} m elevation`)
  console.log(`Skipped ${activities.filter(a => !['Run', 'Ride'].includes(a.type)).length} non-running/cycling activities. Personal bests unchanged.`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main() } catch (error) { console.error(error.message); process.exitCode = 1 }
}
