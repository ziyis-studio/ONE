# ONE

A calm personal workspace built for [Planner API](https://github.com/ziyis-studio/planner-api). React 19, TypeScript, Vite 8, Motion, Lucide, Supabase Auth, and self-hosted DM Sans. The interface uses the supplied ONE logo and takes its visual direction from the supplied prototype and login video.

## Run

Requires Node 24.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Choose **Explore ONE** for an explicit sample (its commands run in Planner API), or sign in to the existing Supabase workspace. The checked-in environment defaults contain only a Supabase URL and publishable key. Override them in ignored .env.local when using another backend. Never put a service-role or secret key in a VITE\_ variable.

```sh
npm run typecheck
npm test
npm run build
```

## Included

- A neutral dark interface with white/gray type, a time-and-weather card with spaced hour/minute groups and animated seconds, varied dashboard card widths, sidebar and mobile navigation, keyboard search (⌘/Ctrl K), and quick creation (N).
- An overview Pomodoro with a dim three-part logo, one moving head and a counterclockwise elapsed trail, 25-minute focus, 5-minute short breaks and 15-minute long breaks after every four focuses. Mode icons sit in the header; reset sits beside start/pause/resume. Completion offers the next phase without starting it automatically. The active timer persists in this browser across navigation, refresh and tabs. Completed focus/break records save to the signed-in user's Supabase account and automatically create ordinary Schedule time blocks with real start/end and pause information. Retrying never duplicates blocks; deleting a generated block preserves completion history. The sample mirrors this locally. Pomodoro never changes task status.
- Email/username password login, signup, password reset and recovery, session refresh, and local sign-out.
- Task board and list, five recent completions on the board with expandable history, drag between statuses, project filters, due dates, tags, completion conditions, and server revision checks.
- Projects with task progress and completion gates. Task cards retain their project badge alongside separate tags. The task Log has a Schedule action beside Add log, with return navigation and retained drafts. Task/project editors include separate private Log and linked Notes tabs; project logs also show entries from their current tasks, with a link back to each task. Logs include clickable linked time blocks, their dates, durations, and past/current/upcoming state. Returning from a block retains the task/project and log drafts. Unsent log drafts stay on this device, and complete backups include logs and log drafts.
- Task cards have a completion checkbox and direct due-date picker. Unfinished tasks without a current or upcoming planned block show an Unscheduled action in Tasks and the Schedule planner; deadlines and recorded focus history do not count as a plan.
- The Schedule task panel combines search with project (including Personal), open-status and scheduling filters. Previous blocks only shows history without an upcoming plan. Filters and their open/closed state persist for this workspace visit; an empty result can clear search and filters. Compact linked-block badges open the task Log directly.
- Notes have independent writing pages with focus mode, top tags, continued editing after save and recoverable local drafts. Notes, database records, Task Notes and Project Notes share `/` Markdown commands, private image/document attachments, paste/drop uploads and GFM preview. [Writing review and next priorities](docs/notes-writing-review.md).
- Recurring tasks: choose Daily, Weekly or Monthly in a task editor, with intervals, start/end dates, a numbered day or Last day of the month, and optional linked time blocks. Each occurrence has independent completion and conditions. Future dates are generated idempotently when opening the workspace or browsing Schedule; this does not require a background job. Moving an occurrence preserves its original repeat identity; deleting one records a skip. Tasks defaults to the next future occurrence per series, with an All upcoming repeats toggle and Repeat schedules management. Stopping a series prevents new generation and retains existing tasks and blocks. Numeric month days clamp in shorter months; nonexistent DST times remain all-day tasks.
- Month/week/day scheduling with month view initially. Due-date tasks appear on their actual date, including an untimed Due row in week/day views. Dragging an open task onto empty timeline space directly saves a linked 30-minute block, snapping to 15 minutes and shortening at the end of the day. Before a task is dropped, week/day timelines show a translucent task and time-range preview at the snapped position. Leaving the track or cancelling clears it without writing; hovering an existing block highlights that block for attachment. Existing week-view blocks also preview same-day/cross-day moves before release, retaining their grab offset and full duration. The preview labels overnight ends, stays pending during save, and clears on cancellation or rejected moves. Existing-block drops attach links. Blocks remain movable/resizable, and the Plan button opens an editor for manual entry.
- Habit activity heatmaps with This week, This month, Last 30 days, and Year presets, completion/undo by date, and separate planned dates and actual executions. Three habit summary cards show completions, completion rate, and scheduled-day streaks. Sleep starts with Last 30 days and also offers month/year history, range statistics, wake-date grouping and editable day details. Sleep summaries include node tooltips, usual bedtime/wake-up rhythm, and recent sleep/awake composition. Statistics and habit activity cells come from Planner API. Year mode reveals the current date on narrow screens.
- Meals with dated meal types, free-text food/portion notes, up to six private photos, optional kcal/protein/carbs/fat/fiber values, daily totals with coverage, seven-day energy charts and Trash/backup support. Nutrition can be updated externally through the structured database fields.
- A standalone Tags page offers Graph and List views and connects tags with tasks, projects and notes in an animated force graph. Drag nodes, pan, zoom or pinch, pause motion, focus neighbors and open linked items. Filters include item type, tags, completed and untagged records. Its List view pages through the full tag catalogue and connected records with type counts, independent of the graph limit. Editors use a shared searchable tag picker with selected chips and inline creation; existing text-based drafts remain readable. Create, rename/merge and remove tags through Planner API; inherited project tags use dashed links. Reduced motion is respected. Graph reads, relationships and limits are derived on the API; camera/physics are browser presentation state.
- Thought timeline with primary-color calendar marks for recorded dates, date filtering, optional labelled emotion icons in the editor, and conversion into tasks.
- Markdown notes, typed databases (text, number, date, status, checkbox, tags), and record editing.
- Profile username editing with inline validation, accessible ONE confirmations and JSON export.
- Views, searches, filters and calendar/history selection survive module navigation during a workspace visit. Signing out drops that temporary view state.
- Eight primary-color presets and custom HEX values, with readable white labels, browser-local persistence, tab synchronization and a matching white/primary three-part logo and favicon.
- Short closing animations for editors, confirmations, dropdowns and date pickers, with immediate keyboard/focus release, safe reopening and reduced-motion support.
- Shared chart entrances throughout the workspace: line drawing, growing bars, clockwise project progress and small heatmap reveals. Charts wait for data and visibility, replay on range changes, settle on interaction and follow live reduced-motion preferences. Dense yearly maps use one fade per map.
- Explicit sample data stored under one-demo-v1; cloud failures never switch to the sample or save business data locally.

## Data path

Browser → `/api/v1/…` → Planner API → Supabase, using the current user's bearer token.

ONE is a static frontend. Vercel declaratively rewrites `/api/:path*` to the independently deployed Planner API; Vite's development proxy does the same. There are no frontend API functions or business mutation engines. State transitions, ordering, completion gates, persistence, private file access, Pomodoro records, backup imports and username login all execute in `planner-api`. Email authentication/session refresh remains in Supabase Auth. Weather is fetched and cached by the API.

The explicit sample keeps its snapshot on this device and sends stateless sample commands to the API, which never reads or writes an account's database. It requires connectivity for mutations and is never a fallback for cloud failures. Browser-only code handles presentation, navigation, drafts, timer display, preferences and early input feedback. `src/domain/commands.ts` contains wire types only; historical command fixtures under `tests/support` are excluded from the application build.

Public configuration: `VITE_API_URL` (defaults to `/api`), `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Local Vite proxy target: `PLANNER_API_URL`. When using a separate browser API origin, configure its exact frontend origin in backend `API_ALLOWED_ORIGINS`.

Private task/project notes support Markdown previews, raster images and downloadable PDF/text/CSV/ZIP/Office attachments. Files use immutable owner-scoped references. Backups include both images and files; restoring an existing identity verifies matching contents on the API before accepting it. Image uploads are limited to 5 MiB and documents to 3 MiB.

Projects drag across statuses with completion gates, and task/project order persists across reloads. Task and project cards use pointer dragging with an immediate insertion preview and a rounded page overlay. Focus a card and press Space, use arrow keys, then Enter to drop or Escape to cancel. Moves save once on release; rejected moves restore the saved position. Tasks combine deadline and planned-time actions in one Dates and schedule control. Creating a task from a project returns to its project dialog. Schedule editors show both times together in themed 24-hour segmented controls with duration presets. Sleep logs include one-tap feeling presets; the expanded sleep chart uses smooth curves with labelled dates and durations.

## Hosting

Import this repository into Vercel with the Vite framework preset. vercel.json configures the static frontend build and external API rewrite. Use npm ci; the lockfile pins dependencies.

For signup and password reset on a new production domain, add that exact origin to Supabase Auth's redirect URL allowlist. Existing password login does not depend on a redirect URL. Ensure Planner API's `API_ALLOWED_ORIGINS` includes the exact frontend origin before enabling the rewrite in production. Deploy backend changes before the frontend.

## Verification and limits

Automated checks exercise login steps, all workspace modules, task creation and conditions, Markdown preview, typed records, sample isolation, schedule overlaps and drag interactions, sleep history aggregation, the neutral palette, and authenticated proxy behavior. They use synthetic data and mocked cloud responses, never production-user writes.

Local Chromium checks cover desktop and phone viewports, pointer drag/drop, keyboard/focus behavior and reduced motion. Detailed rehearsals and limits are in `src/components/REHEARSAL.md`. Credentialed production-user writes and physical mobile devices were not used for these checks.

Notes use Markdown rather than a collaborative block editor. Database formulas, relations, rollups, and collaborative editing are outside the existing API contract.

## Weather

The first dashboard card requests current conditions through Planner API, which calls Open-Meteo for a supported workspace time zone and caches results for five minutes. No account credentials or workspace records are sent to Open-Meteo. Failures show an unavailable state, and the card includes manual refresh.

Enhance ONE task mapping and verification: [docs/enhance-one.md](docs/enhance-one.md).

User journey review and verification: [docs/user-journey-review.md](docs/user-journey-review.md).

Use **Delete entire series** in a task, a linked Schedule block, or Tasks → Repeat schedules to clear every date of an active or stopped series. The confirmation shows task/plan counts; cancel preserves the series, and Undo/Trash restores it. Shared plans and recorded focus history remain. **Stop repeating** retains already generated items; **Delete occurrence** removes one dated task.

Activity logs have a per-entry Delete action with confirmation, including task entries shown in project logs. Deletion preserves other entries and unsent drafts and remains deleted after refresh. Focus duration is adjustable directly on the Pomodoro clock (1–180 whole minutes): wheel or Up/Down changes one minute, Shift changes five, and clicking/Enter opens inline typing. Plus/minus buttons support touch. Enter/blur saves a valid edit; Escape cancels. Numbers animate in the direction of adjustment and respect reduced motion. Preferences persist per workspace on this browser. Changing a running/paused session applies to the next focus; reset uses the configured length. Completed records, Schedule blocks, backups and today's minute totals use actual recorded durations; legacy timers and 25-minute history remain readable.

## Money ledger

`#/finance` provides manual expense, income and transfer entries, cash/bank/e-wallet accounts, per-currency monthly totals, custom category names, monthly budgets, filtered transaction search and CSV export. MYR is the initial view; USD, SGD, CNY, EUR and GBP are also supported. Account currencies are never added together. Transfers require matching currencies and do not count as income or expenses.

The independent `planner-api` owns ledger rules, validation, integer-cent amounts, account balances and SQL. Apply its additive `finance_ledger` migration and deploy the API before deploying this frontend. Signed-in data uses authenticated API calls with owner-scoped RLS. Demo data is kept only under `one-finance-v1:demo`; it is not a fallback for failed cloud reads. Financial records are manual records and do not move money or connect to a bank.

Complete workspace backups include an optional `finance` section, with server validation before import. Older backups remain supported. Copies remap ledger identities with a stable restore key; retries keep the same copied identities. Existing records are preserved. A financial import is atomic; workspace and ledger imports are separate operations and failures are reported. Ledger entries are permanently removed on confirmed deletion; complete backups preserve a copy.
