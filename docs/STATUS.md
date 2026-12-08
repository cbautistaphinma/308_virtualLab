# STATUS — CITE Virtual Lab LMS (ITE 308 + ITE 400)

## Start here
`main` = the LMS build (merged + pushed 2026-12-07). GitHub is the single source: code, content, demo videos (`videos/`, served by Pages).
Pages link (`web/index.html`) shows the lab in a sandboxed full-screen iframe so github.io stays in the address bar; app sends `cite-lab-ready` via postMessage; not signed in → pop-up sign-in, pop-up opens /exec?signin=1 → "You are signed in" + Close button → signed-in.html closes it and pings the lab tab (BroadcastChannel); frame also retries every 10 s. Safari/blocked 3P cookies → 'Open the lab in this tab'. Doc/Code.gs uses XFrameOptionsMode.ALLOWALL.
Added this session: View as student, Sign out, sidebar grade card, compact course header, breadcrumbs + Back/Forward (google.script.history), faster sheet access.
Auto-deploy: `.github/workflows/deploy-apps-script.yml` (clasp 2.4.2) pushes `apps-script/` and updates the existing /exec deployment.
Set up and verified 2026-12-07 (secret CLASPRC_JSON, var SCRIPT_ID, live = @3). Local fallback: `.clasp.json` (gitignored) + `npx @google/clasp@2.4.2 push/deploy`.
Videos: `tools/lesson-video/` (demo-page.cjs + make.mjs + one script per activity); output to `../Lesson Videos/`, copy mp4+srt to `videos/<subject>/`, set `video:` on the lab.

**Modules 2–6 built + deployed 2026-12-08** (template approved by user). Each: 3 Let's Practice + reflection + quiz, ≥1 diagram, demo video for the key practice (M2 2.2 via git-sim.html; M3 3.2 via demo-page.cjs). Keys in private file; user enters them in Modules → Key.
Auto-grade on submit (2026-12-08): code tasks %, quiz choices (once full key is set; saving a key grades waiting quizzes), written items/reflections = completeness (30 words for long answers, 1 for pastes, per-item `min:`). gradedBy='auto', 'Auto · spot-check' pill; teacher can override/return.
Checks: source/count/text/style/console/click/input (click/input take nested `then`); script.js with `defer` is moved to end of body in the preview. Checks run sequentially and async: actions wait one tick (80 ms for `react:true` labs, React re-renders after the event); inputs are set via the native value setter so React's onChange fires; React labs get a 20 s check timeout. Failing tasks explain themselves (2026-12-08): the checker returns `why` per task ("Expected 4 `.card`, found 3", "After clicking `#next`: …", code errors first); the checklist shows it under the first unfinished task, plus the task's written `hint:` after 3 failed checks. Every code task must have `hint:` (test enforces). Replaced check runs settle immediately (fixed stale-timeout overwrite). Editor: a coloured copy (`pre.code-hl`) sits behind the transparent-text textarea; starter `Task N` comments are amber and the current task's comment pulses (keep `Task N` wording in starter comments). Hide/Show tasks button (remembered per device) gives the editor full width. M5 5.2/5.3 are React labs (JSX via Babel standalone, no imports: `const {useState} = React`).
Server labs (`server: true`, M6 6.2/6.3): files ['js'] shown as server.js; the preview runs it on an in-browser Express-compatible runtime (`labServer` in App.html: express incl. json/params/query/error middleware, express-session memory store + cookie jar, better-sqlite3 API on sql.js 1.10.3 from unpkg, dotenv; `lab.env` = the .env, `lab.requests` = tester preset buttons). Check type `request` {method, path, body, status, match, fresh (clear cookies), cookie}; checks share server/DB state in order; hangs fail fast (1.5 s, then immediate). Error lines map to server.js. Don't put `**` next to a `code` span (rich() leaks bold; test enforces). Harness/demo-page must use function replacements in String.replace (App.html contains `$`).
Syllabus gaps agreed 2026-12-08 (weave into existing modules, keep official titles): testing (M7/M12), deployment + env vars (M6 done, M14), building AI features via an API (M7/M8), accessibility (M13), TypeScript as optional stretch only.
Activity pages: 1 Lesson (full width, outline, sticky head) → 2 activity (lesson drawer). Diagrams play only on screen. Buttons show spinners.
**Next:** Modules 7–14 same template (M4 4.2, M5 5.2, M6 6.2 videos published; demo page must live outside the scratchpad, e.g. `Lesson Videos/Module N/`, or Chrome can't open it; demo-page.cjs preview is same-origin for filming so scripts can click inside it). Keys: give user a paste .tsv per module → M1 videos 1.1, 1.3 → ITE 400 syllabus.

## What exists
- Catalog `apps-script/Labs.gs`: COURSES_ (subject → 14 modules → activities), WEIGHTS_ from syllabus (start 5, practice 35, reflection 15, quiz 15, project 30; pass 80% overall AND 80% Mastery).
- Activity types: `code` (html/css/js files, react flag, checks run in sandboxed iframe via postMessage), `form` (choice/text/url items; choice keys in private Answer Keys tab).
- Teacher: Live class (presence via CacheService pings every 40 s; check-in sessions with 4-digit code), Submissions, Gradebook (computeGrades_), Modules (open/close/due/video/keys), Class list.
- Student: course page with grade card + check-in banner + modules, module page, workspace, My grades.
- Tests: `node --test tests/server.test.cjs` (15 pass). Screens verified with mocked backend in headless Chrome (scratchpad harness3.cjs + cdp.mjs).

## Decisions
- Stay on Apps Script + Sheets (free, domain login, same URL). "Live" = 15 s polling.
- Student code never runs with same-origin access: `sandbox="allow-scripts"` only.
- New tabs (Sessions, Attendance) are created on first use; JS code stored in the Answers column, so existing sheets need no re-setup.
- Answer keys never in the public repo: `../Answer Keys - PRIVATE.md` + dashboard.
