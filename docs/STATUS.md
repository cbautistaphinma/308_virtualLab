# STATUS — CITE Virtual Lab LMS (ITE 308 + ITE 400)

## Start here
`main` = the LMS build (merged + pushed 2026-12-07). GitHub is the single source: code, content, demo videos (`videos/`, served by Pages).
Pages link works: https://cbautistaphinma.github.io/308_virtualLab/ (404 was a race with the old Jekyll build).
Auto-deploy: `.github/workflows/deploy-apps-script.yml` (clasp 2.4.2) pushes `apps-script/` and updates the existing /exec deployment.
It skips until set up: user runs `clasp login` once → set secret CLASPRC_JSON + variable SCRIPT_ID, and commit `apps-script/appsscript.json` (pulled from the live project; check no extra live files would be deleted by push).
Videos: `tools/lesson-video/` (demo-page.cjs + make.mjs + one script per activity); output to `../Lesson Videos/`, copy mp4+srt to `videos/<subject>/`, set `video:` on the lab.

**Next:** finish auto-deploy setup → build ITE 308 Modules 2–14 (user approved: build all, review at end) with diagrams + demo videos → ITE 400 needs its syllabus.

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
