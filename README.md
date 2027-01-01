# Aniruddh Ballal — Systems Atlas

An editorial portfolio about making complex systems explorable. The page opens with science case studies, then offers a browsable project archive, verified experience, writing, artwork, and endurance data.

## Run locally

```sh
npm install
npm run dev
```

The app uses Vite, React, TypeScript, Tailwind CSS, and Lucide icons. No runtime API key is needed.

## Content and structure

- `src/App.tsx` contains the page sections, project filter, experience summary, and inline project diagrams.
- `src/portfolio.css` contains the responsive visual system.
- `public/organisations/` contains official logos for the organisation-led work history; `docs/organisation-assets.md` records their sources.
- `src/data/projects.ts` contains the nine selected personal projects and four collaborations, with verified public source, live demo, and Android download links. Sunalyse and SatLies lead as featured studies; the remaining personal projects retain their selected order in the expandable list.
- `docs/project-sources.md` records the repository review, source revisions, and factual boundaries behind the project copy.
- `contribution.md` indexes the Indiassetz contribution audit, with eleven detailed reports in `docs/contributions/`. `scripts/audit-contributions.py` reproduces the read-only, author-name-based history inventory; its raw output stays in ignored `artifacts/`.
- `src/data/creative.ts` contains the six written pieces and six artworks. The artwork JPGs remain in `public/creative`; smaller WebP thumbnails are in `public/creative/thumbs`.
- `src/data/strava.json` is a dated snapshot. `scripts/fetch-strava.ts` refreshes it when Strava credentials are available locally. The visible page uses no visitor credentials.
- `docs/resume.tex` is the editable résumé source, with its existing portrait in `docs/picture2.jpg`. `public/resume.pdf` is the downloadable version; regenerate it when changing the source (for example, `tectonic --outdir public docs/resume.tex`). The Qwixpert summary distinguishes client analysis and reporting automation from separately built decision-support tools.

The endurance feature groups the annual 15 November 50km ritual (since 2025), lifetime running and cycling totals, a compact annual distance chart, and selected 5K, 10K, 15K, half-marathon and 30K bests. Supplied best-effort links open on Strava, and the footer links to the athlete profile. Whole-run ritual times are stored separately from best-effort splits. Manually maintained bests and ritual runs live in `run.pbs` and `run.milestones` in both the snapshot and the import state's baseline; update the state's output hash when changing the snapshot so subsequent text imports preserve these edits. The chart compares both sports on the same zero-based scale, starts with the first active year, and labels the snapshot year as YTD. The writing and artwork viewer uses a native modal dialog.

## Checks

### Import copied Strava activity listings

Run `npm run strava3` to read the activity `.txt` file in the project root and update `src/data/strava.json`. If there are multiple exports, select one with `npm run strava3 -- "filename.txt"`.

Keep a **complete cumulative listing starting Monday, 19 October 2026**, extending it with new activities for future imports. One-line public rows and split-line private rows are supported, including HTML tab entities, `m:ss`/`h:mm:ss` durations, and comma-separated numbers. Running and cycling update lifetime, weekly, monthly and annual totals. Other sports are validated but skipped; best efforts stay unchanged because the listing does not supply them. The snapshot date records import time, while the console reports the activity date range.

The importer replaces the existing overlapping weekly totals before adding the listing. `scripts/strava-import-state.json` preserves the original snapshot and hashes to prevent duplicate imports. Keep that file. Repeating an unchanged import does nothing; a corrected cumulative export rebuilds from the original baseline. If another script or a manual edit changes the snapshot, import stops so those changes can be reconciled first. Parsing errors also stop the import without updating data. Activity titles and private/public visibility are not published.

Check the importer with `node --test scripts/import-strava.test.mjs`.

```sh
npm run lint
npm run build
npm run test:visual
npm run test:artwork
npm run format
```

`test:visual` expects a running local Vite server at `http://localhost:5173/`; set `PORTFOLIO_TEST_URL` to use another URL. It uses Playwright with Microsoft Edge on Windows and Playwright Chromium elsewhere. The test captures desktop, tablet, mobile, and compact screenshots in ignored `artifacts/` and checks accessibility, filters, dialogs, keyboard interaction, mobile navigation, endurance highlights, and horizontal overflow. Update the expected running bests in the check when refreshing the snapshot. On non-Windows systems, install the browser with `npx playwright install chromium` if needed.

`test:artwork` uses the same server setting and checks every artwork in Chromium and Firefox at six screen sizes, including landscape. It also checks delayed loading, failed requests and retry, stable dialog sizing, accessibility, focus restoration, and writing layout. Install Firefox with `npx playwright install firefox` if needed. Screenshots are saved in ignored `artifacts/`.

### Pull-up log

The strength tracker sits below endurance in Elsewhere. Add dated entries to
`src/data/pullups.ts` in ascending date order. Each location stores an array of
reps per set; use an empty array when no sets were recorded at that location.
Totals, location splits, set counts, daily activity squares, and cumulative charts
are derived from these entries. Current-period cards use Asia/Kolkata dates;
weeks run Monday–Sunday with ISO week numbers (1 January 2027 is in 2026 W53).
Blank days indicate missing records rather than confirmed rest days.

Run `npx tsx scripts/pullups.test.ts` to verify totals and year-boundary calculations.
