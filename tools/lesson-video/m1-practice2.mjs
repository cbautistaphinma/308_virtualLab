// Demo video: ITE 308 · Module 1 · Let's Practice 1.2 (filmed in the real lab UI via demo-page.cjs)
import { pathToFileURL } from 'node:url'
const PAGE = process.env.DEMO_PAGE
const rows = [
  ['201', 'Created', 'A new appointment was booked'],
  ['400', 'Bad Request', 'The date or time is missing'],
  ['401', 'Unauthorized', 'The patient is not logged in'],
  ['403', 'Forbidden', 'A patient opens the doctors\' schedule'],
  ['404', 'Not Found', 'No appointment has that ID'],
  ['409', 'Conflict', 'The 9:30 slot was just taken'],
  ['429', 'Too Many Requests', 'Too many booking attempts in a minute'],
  ['500', 'Internal Server Error', 'A bug on our server'],
]
export default {
  title: "ITE 308 · Module 1 · Let's Practice 1.2 · Status-code docs for the clinic API",
  file: "M1 Let's Practice 1.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 1 · Demonstration', title: "Let's Practice 1.2 · Status-code docs for the clinic API", sub: 'Build the page step by step. Every task is checked automatically.'},
      say: "Let's Practice one point two. In this demonstration, you will build the status-code reference page for our clinic appointment-booking API. It is the same kind of page that real APIs, like GitHub's, publish for app developers.", tail: 0.8},
    {step: ['Overview', 'Seven tasks, checked automatically'],
      say: 'This is the activity page. On the left are seven tasks. Each one ticks by itself the moment your code meets it. In the middle is the code editor, and on the right is a live preview of your page.',
      act: async c => { await c.move('css:.side .tasks', 120, 20); await c.ring('css:.side'); await c.sleep(4200); await c.move('css:textarea.code', 200, 120); await c.sleep(2600); await c.move('css:iframe.preview', 200, 120) }},
    {step: ['Step 1', 'Add the page heading'],
      say: 'Click inside the body of index dot html, under the comment, and add an h1 heading: Clinic Booking API, Status Codes. Watch the first task tick.',
      act: async c => { await c.click('css:textarea.code'); await c.caret('API here -->\n'); await c.sleep(300); await c.type('  <h1>Clinic Booking API · Status Codes</h1>\n', 18); await c.sleep(900); await c.move('css:.tasks li', 30, 12) }},
    {step: ['Step 2', 'Start the table with a header row'],
      say: 'Next, start a table. Its first row holds the header cells: Code, Meaning, and When our API returns it.',
      act: async c => { await c.move('css:textarea.code', 260, 180); await c.type('  <table>\n    <tr><th>Code</th><th>Meaning</th><th>When our API returns it</th></tr>\n', 30) }},
    {step: ['Step 3', 'One row per status code, inside <code>'],
      say: 'Now add one row for each status code. Put the number inside a code tag, the way professional API docs do, and describe exactly when the clinic API sends it.',
      act: async c => {
        await c.type("    <tr><td><code>200</code></td><td>OK</td><td>A patient's appointment was loaded</td></tr>\n", 30)
        for (const [code, m, w] of rows) { await c.sleep(550); await c.paste(`    <tr><td><code>${code}</code></td><td>${m}</td><td>${w}</td></tr>\n`) }
        await c.sleep(400); await c.type('  </table>\n', 22); await c.sleep(600); await c.move('css:.side .tasks', 60, 140)
      }},
    {step: ['Real case', '409 Conflict: the slot was just taken'],
      say: 'Look at four oh nine, Conflict. That is what the second patient\'s app receives when two people book the same nine-thirty slot at the same moment. The app can then say: that slot was just taken, please pick another.',
      act: async c => { await c.move('css:iframe.preview', 220, 300); await c.ring('css:iframe.preview') }},
    {step: ['Step 4', 'Link a real reference over HTTPS'],
      say: "Add a link to a real reference that uses HTTPS. MDN's list of HTTP status codes is a good choice.",
      act: async c => { await c.move('css:textarea.code', 300, 420); await c.type('  <p>Reference: <a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Status">MDN HTTP status codes</a></p>\n', 34) }},
    {step: ['Step 5', 'Style the table in style.css'],
      say: 'Switch to style dot css. Merge the cell borders with border collapse, give every cell a border and some padding, and give the header cells a background color.',
      act: async c => { await c.click('style.css'); await c.sleep(400); await c.caret('\u0000'); await c.type('\ntable {\n  border-collapse: collapse;\n}\n\nth, td {\n  border: 1px solid #d4d4d8;\n  padding: 8px 12px;\n  text-align: left;\n}\n\nth {\n  background: #dcfce7;\n}\n', 26) }},
    {step: ['Done', 'All seven tasks pass'],
      say: 'All seven tasks are now complete, and the preview shows a clean reference table that any app developer could follow.',
      act: async c => { await c.move('css:.side strong', 40, 10); await c.ring('css:.side .tasks'); await c.sleep(3200); await c.move('css:iframe.preview', 260, 240) }},
    {step: ['Step 6', 'Reflect, then submit'],
      say: 'Finally, answer the reflection question. Then click Submit to instructor, and click once more to confirm. Your work also saves automatically while you type.',
      act: async c => {
        await c.ev("document.querySelector('label textarea').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(900)
        await c.click('css:label textarea'); await c.sleep(200)
        await c.type('409 Conflict. The app should say the 9:30 slot was just booked and show the next free times.', 32)
        await c.sleep(500); await c.click('Submit to instructor'); await c.sleep(1300); await c.click('Click again'); await c.sleep(2200)
      }},
    {card: {kicker: 'Up next', title: "Let's Practice 1.3 · Inspect HTTPS on a real site", sub: 'Use Chrome to check the protocol, TLS version, certificate and HSTS of a site you use.'},
      say: "That's it. Next, in Let's Practice one point three, you will inspect the HTTPS setup of a real website.", tail: 1.2},
  ],
}
