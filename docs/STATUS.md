# STATUS — CITE Virtual Lab LMS (ITE 308 + ITE 400)

## Start here
Branch `lms-rebuild` (committed locally, not pushed). Live deployment is still the previous version until the 5 apps-script files are pasted and a **new version** is deployed (same /exec URL). Pages short link https://cbautistaphinma.github.io/308_virtualLab/ was returning 404 at last check even though deploy succeeded.

**Next:** user reviews Module 1 (ITE 308) as the content template → then fill Modules 2–14 one at a time from the syllabus photos (`../*.jpeg`). ITE 400 needs its module list/syllabus (only Day 7 quiz exists).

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
