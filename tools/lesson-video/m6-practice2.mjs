// Demo video: ITE 308 · Module 6 · Let's Practice 6.2 (filmed in the real lab UI via demo-page.cjs)
// Run: node demo-page.cjs ite308-m6-practice2 <page.html>; DEMO_PAGE=<page.html> node make.mjs m6-practice2.mjs <out dir>
import { pathToFileURL } from 'node:url'
const PAGE = process.env.DEMO_PAGE
const J = JSON.stringify
// select `find` in the open editor file (mode 'select'), or put the caret right after it (mode 'after')
const at = (c, find, mode = 'select') => c.ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); const f = ${J(find)}; const i = a.value.indexOf(f);
  if (${J(mode)} === 'after') a.setSelectionRange(i + f.length, i + f.length); else a.setSelectionRange(i, i + f.length); return i })()`)
// press a button inside the request tester (the preview frame is same-origin on the filming page only)
const btn = label => `[...document.querySelector('iframe.preview').contentDocument.querySelectorAll('#t-quick button, #clear-cookies')].find(x => x.textContent === ${J(label)})`
const tap = async (c, label, ms = 2200) => {
  const p = await c.ev(`(() => { const b = ${btn(label)}; if (!b) return null; const r = b.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2} })()`)
  if (!p) { console.log('  tester button not found:', label); return }
  await c.move('css:iframe.preview', p.x, p.y); await c.sleep(450)
  await c.ev(`${btn(label)}.click()`); await c.sleep(ms)
}
const reload = c => c.sleep(2600)   // the preview reloads the server after typing stops
export default {
  title: "ITE 308 · Module 6 · Let's Practice 6.2 · Staff portal with middleware and sessions",
  file: "M6 Let's Practice 6.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 6 · Demonstration', title: "Let's Practice 6.2 · Staff portal with middleware and sessions", sub: 'An Express back end: a logger, JSON bodies, sessions from .env, a login route and a protected dashboard. Every task is checked automatically.'},
      say: "Let's Practice six point two. In this demonstration, you will build the back end of a clinic staff portal: staff log in, see their dashboard, and log out, and strangers are kept out."},
    {step: ['Lesson', 'Read first, then start'],
      say: 'Start with the lesson. The diagram shows a request passing through the middleware chain. Each middleware either replies, or calls next to pass the request on. When you are ready, click Start.',
      act: async c => {
        await c.ev("document.querySelector('.reading figure.dg').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(9000)
        await c.ev("window.scrollTo({top: 0, behavior: 'smooth'})"); await c.sleep(800); await c.click('css:.toc-side .start-btn')
      }},
    {step: ['Overview', 'server.js and the request tester'],
      say: 'Your code is server dot js. It runs on a small Express server inside the preview. On the right is a request tester, like Postman. Press a request, and you see the status code and the reply.',
      act: async c => {
        await c.move('css:.side .tasks', 120, 20); await c.ring('css:.side'); await c.sleep(1800)
        await c.ring('css:iframe.preview'); await tap(c, 'GET /', 2600)
      }},
    {step: ['Step 1', 'A logger middleware'],
      say: 'Task one: a logger. app dot use adds a middleware for every request. It prints the method and the URL, then calls next. Forget next, and every request hangs.',
      act: async c => {
        await at(c, '// Task 1: a logger middleware for every request', 'after'); await c.sleep(500)
        await c.type("\napp.use((req, res, next) => {\n  console.log(req.method, req.url);\n  next();\n});", 24)
        await reload(c); await tap(c, 'GET /', 1600)
      }},
    {step: ['Steps 2–3', 'JSON bodies and sessions'],
      say: 'Add express dot json, so routes can read JSON. Then add sessions. The secret comes from the dot env file, never typed in the code. saveUninitialized false means visitors who never log in get no session.',
      act: async c => {
        await at(c, '// Task 2: let routes read JSON request bodies', 'after'); await c.sleep(400)
        await c.type('\napp.use(express.json());', 26)
        await at(c, '// Task 3: sessions, with the secret from .env', 'after'); await c.sleep(400)
        await c.type('\napp.use(session({\n  secret: process.env.SESSION_SECRET,\n  resave: false,\n  saveUninitialized: false,\n}));', 22)
        await c.sleep(600)
      }},
    {step: ['Step 4', 'POST /login'],
      say: 'The login route finds the user. A wrong password gets four oh one. A good login saves the name and role in the session. Send it, and see the welcome message, and the session cookie.',
      act: async c => {
        await at(c, '// Task 4: POST /login', 'after'); await c.sleep(400)
        await c.type("\napp.post('/login', (req, res) => {\n  const user = users.find(u => u.username === req.body.username && u.password === req.body.password);\n  if (!user) return res.status(401).json({error: 'Wrong username or password'});\n  req.session.user = {name: user.name, role: user.role};\n  res.json({message: 'Welcome, ' + user.name});\n});", 18)
        await reload(c); await tap(c, 'POST /login', 3000)
      }},
    {step: ['Steps 5–6', 'Protect the dashboard'],
      say: 'requireLogin is your own middleware. No user in the session? Reply four oh one, and return. Put it in front of the dashboard route. Logged in, you get two hundred. Clear the cookies, and you are locked out.',
      act: async c => {
        await at(c, '// Task 5: the requireLogin middleware', 'after'); await c.sleep(400)
        await c.type("\nfunction requireLogin(req, res, next) {\n  if (!req.session.user) {\n    return res.status(401).json({error: 'Please log in first'});\n  }\n  next();\n}", 20)
        await at(c, '// Task 6: GET /dashboard, only for logged-in staff', 'after'); await c.sleep(400)
        await c.type("\napp.get('/dashboard', requireLogin, (req, res) => {\n  res.json({user: req.session.user.name, role: req.session.user.role});\n});", 20)
        await reload(c); await tap(c, 'POST /login', 1500); await tap(c, 'GET /dashboard', 2600)
        await tap(c, 'Clear cookies', 900); await tap(c, 'GET /dashboard', 2600)
      }},
    {step: ['Step 7', 'Log out'],
      say: 'Last, logout destroys the session on the server. All seven tasks pass.',
      act: async c => {
        await at(c, '// Task 7: POST /logout', 'after'); await c.sleep(400)
        await c.type("\napp.post('/logout', (req, res) => {\n  req.session.destroy(() => res.json({message: 'Logged out'}));\n});", 22)
        await reload(c); await c.move('css:.side strong', 40, 10); await c.ring('css:.side .tasks'); await c.sleep(2000)
      }},
    {step: ['Step 8', 'Reflect, then submit'],
      say: 'Answer the reflection, then click Submit, and click again to confirm. Your grade appears right away.',
      act: async c => {
        await c.ev("document.querySelector('textarea:not(.code)').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(1200)
        await c.click('css:textarea:not(.code)'); await c.ev("document.querySelector('textarea:not(.code)').focus()"); await c.sleep(300)
        await c.type('After the dashboard route, the logger no longer prints GET /dashboard, because the route replies and ends the chain first. Middleware runs in the order it is written.', 26)
        await c.sleep(400); await c.click('Submit to instructor'); await c.sleep(1300); await c.click('Click again'); await c.sleep(2600)
      }},
    {card: {kicker: 'Up next', title: "Let's Practice 6.3 · Patient records API with SQLite", sub: 'Connect to a database from .env, build the CRUD routes, and block SQL injection with placeholders.'},
      say: "That's it. Next, in Let's Practice six point three, you will connect to a database and build the create, read, update and delete routes for patient records.", tail: 1.2},
  ],
}
