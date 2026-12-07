# STATUS — CITE Virtual Lab (ITE 308 + ITE 400)

## Start here
Branch `revamp-lab-hub` (uncommitted). Revamped from a single SAS 5 page into a full lab hub: Apps Script web app + Google Sheet DB, @phinmaed.com sign-in checked against Roster, student dashboard/editor/auto-checks, teacher submissions/grading/schedule/export.

**Next:** user reviews SAS 5 (ITE 308) and Day 7 quiz (ITE 400) samples, then fill remaining labs one at a time: ITE 308 SAS 3,4,6–8 (PDFs in `../`), ITE 400 Days 1–6, 8 (`~/Downloads/Day 1-8/`). Roster = student directory format (Full Name | PHINMA Email | Subject Enrollment); one class per subject. Quiz keys live in the private Answer Keys tab, never in code (repo is on GitHub).

## Layout
- `apps-script/` — paste into Apps Script: `Code.gs` (API + sheet), `Labs.gs` (lab catalog + checks), `Index`/`Styles`/`App` HTML.
- `tests/server.test.cjs` — `node --test tests/server.test.cjs` (10 pass).
- `web/index.html` + `.github/workflows/pages.yml` — GitHub Pages redirect to the `/exec` URL.
- `SAS5-demo.mp4` — upload to Drive and link in Labs & schedule (no longer deployed via Pages).

## Decisions
- Login = deployment "Anyone within phinmaed.com" + `Session.getActiveUser()`; no passwords/OAuth client.
- Auto-checks run in the browser on the rendered preview (sandbox without scripts); teacher view re-runs them, so a tampered client score doesn't matter.
- Autosave every 30 s + on tab hide (keeps under Apps Script concurrency limits); localStorage backup.
- Submitted work is locked until graded or returned.
