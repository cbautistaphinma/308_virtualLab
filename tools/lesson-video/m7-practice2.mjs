// Demo video: ITE 308 · Module 7 · Let's Practice 7.2 (filmed in the real lab UI via demo-page.cjs)
// Run: node demo-page.cjs ite308-m7-practice2 <page.html>; DEMO_PAGE=<page.html> node make.mjs m7-practice2.mjs <out dir>
import { pathToFileURL } from 'node:url'
const PAGE = process.env.DEMO_PAGE
const J = JSON.stringify
// select `find` in the open editor file (mode 'select'), or put the caret right after it (mode 'after')
const at = (c, find, mode = 'select') => c.ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); const f = ${J(find)}; const i = a.value.indexOf(f);
  if (${J(mode)} === 'after') a.setSelectionRange(i + f.length, i + f.length); else a.setSelectionRange(i, i + f.length); return i })()`)
// the preview frame is same-origin on the filming page only, so the demo can click inside the app
const doc = "document.querySelector('iframe.preview').contentDocument"
const win = "document.querySelector('iframe.preview').contentWindow"
const point = (c, sel) => c.ev(`(() => { const e = ${doc}.querySelector(${J(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2} })()`)
const press = async (c, sel, ms = 1800) => {
  const p = await point(c, sel)
  if (!p) { console.log('  preview element not found:', sel); return }
  await c.move('css:iframe.preview', p.x, p.y); await c.sleep(450)
  await c.ev(`${doc}.querySelector(${J(sel)}).click()`); await c.sleep(ms)
}
const typeName = async (c, name) => {
  const p = await point(c, '#patient'); if (p) { await c.move('css:iframe.preview', p.x, p.y); await c.sleep(400) }
  await c.ev(`(() => { const f = ${doc}.querySelector('#patient'), w = ${win};
    const set = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set; let i = 0; const s = ${J(name)};
    const t = setInterval(() => { set.call(f, s.slice(0, ++i)); f.dispatchEvent(new w.Event('input', {bubbles: true})); if (i >= s.length) clearInterval(t) }, 70) })()`)
  await c.sleep(name.length * 70 + 500)
}
const showConsole = async c => { await c.ev("(() => { const d = [...document.querySelectorAll('details')].find(x => /Console/.test(x.textContent)); if (d) d.open = true })()"); await c.sleep(300) }
const reload = c => c.sleep(3400)   // the preview reloads (React + Babel) after typing stops
export default {
  title: "ITE 308 · Module 7 · Let's Practice 7.2 · Appointment board from an API",
  file: "M7 Let's Practice 7.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 7 · Demonstration', title: "Let's Practice 7.2 · Appointment board from an API", sub: 'A React app that loads data with fetch, shows loading and error states, and books a slot with POST. Every task is checked automatically.'},
      say: "Let's Practice seven point two. In this demonstration, your React app stops using data typed in the code, and talks to the clinic's API instead."},
    {step: ['Lesson', 'Read first, then start'],
      say: 'Start with the lesson. The diagram follows one fetch: the page renders, use effect calls fetch, the API replies with JSON, and set state draws the list. When you are ready, click Start.',
      act: async c => {
        await c.ev("document.querySelector('.reading figure.dg').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(9500)
        await c.ev("window.scrollTo({top: 0, behavior: 'smooth'})"); await c.sleep(800); await c.click('css:.toc-side .start-btn')
      }},
    {step: ['Overview', 'script.js and the clinic API'],
      say: 'Open script dot js. The list is already drawn from the slots state, but the state is empty. The clinic API is built into the preview, and every call appears in the Console, like the Network tab.',
      act: async c => {
        await c.click('script.js'); await c.sleep(1500)
        await c.ring('css:iframe.preview'); await c.sleep(1800)
      }},
    {step: ['Step 1', 'Load the slots with fetch'],
      say: 'Task one. An async load function fetches slash api slash slots, reads the JSON, and saves it in state. Use effect with an empty array runs it once, when the page opens. The four slots appear, and the Console shows two hundred OK.',
      act: async c => {
        await at(c, '  // Task 4: put the loading code in a function, so a Retry button can call it again', 'after'); await c.sleep(400)
        await c.type("\n  async function load() {\n    const res = await fetch('/api/slots');\n    setSlots(await res.json());\n  }\n\n  useEffect(() => { load(); }, []);", 22)
        await reload(c); await showConsole(c); await c.ring('css:iframe.preview'); await c.sleep(2200)
      }},
    {step: ['Steps 2–4', 'Loading, errors and Retry'],
      say: 'Real networks are slow, and servers fail. Add loading and error states. Fetch does not throw for a five hundred, so check res dot ok yourself. Finally turns loading off either way. Now the API fails, the app says so, and Retry loads the list again.',
      act: async c => {
        await at(c, '  // Task 3: an error state', 'after'); await c.sleep(300)
        await c.type("\n  const [loading, setLoading] = useState(true);\n  const [error, setError] = useState('');", 24)
        await at(c, "    const res = await fetch('/api/slots');\n    setSlots(await res.json());")
        await c.type("    setLoading(true);\n    setError('');\n    try {\n      const res = await fetch('/api/slots');\n      if (!res.ok) throw new Error('HTTP ' + res.status);\n      setSlots(await res.json());\n    } catch (e) {\n      setError('Could not load the slots.');\n    } finally {\n      setLoading(false);\n    }", 20)
        await at(c, '      <ul id="slots">')
        await c.type('      {loading && <p className="loading">Loading slots…</p>}\n      {error && <div><p className="error">{error}</p><button id="retry" onClick={load}>Retry</button></div>}\n      <ul id="slots">', 20)
        await reload(c)
        await c.ev(`${win}.__labApi({fail: 1, delay: 900}); ${win}.__labRemount()`); await c.sleep(2400)
        await press(c, '#retry', 2400)
      }},
    {step: ['Steps 5–7', 'Book with POST'],
      say: 'To book, send a POST with a JSON content type and the body as a JSON string. A busy state disables every Book button while the request travels, so a double click cannot book twice. Then show the notice, and load the list again.',
      act: async c => {
        await at(c, '  // Task 7: after booking, show a notice and load the slots again', 'after'); await c.sleep(300)
        await c.type("\n  const [busy, setBusy] = useState(false);\n  const [notice, setNotice] = useState('');\n\n  async function book(slot) {\n    setBusy(true);\n    try {\n      const res = await fetch('/api/bookings', {\n        method: 'POST',\n        headers: {'Content-Type': 'application/json'},\n        body: JSON.stringify({slotId: slot.id, patient}),\n      });\n      const b = await res.json();\n      setNotice('Booked ' + b.time + ' for ' + b.patient);\n      load();\n    } finally {\n      setBusy(false);\n    }\n  }", 16)
        await at(c, '<button className="book">Book</button>')
        await c.type('<button className="book" disabled={busy} onClick={() => book(s)}>Book</button>', 22)
        await at(c, '      {loading && ', 'select'); await c.type('      {notice && <p id="notice">{notice}</p>}\n      {loading && ', 24)
        await reload(c)
        await c.ev(`${win}.__labApi({delay: 1300})`)
        await typeName(c, 'Ana Reyes'); await press(c, '#slots .book', 3200)
        await c.move('css:.side strong', 40, 10); await c.ring('css:.side .tasks'); await c.sleep(2200)
      }},
    {step: ['Step 8', 'Reflect, then submit'],
      say: 'All seven tasks pass. Answer the reflection, then click Submit, and click again to confirm. Your grade appears right away.',
      act: async c => {
        await c.ev("document.querySelector('textarea:not(.code)').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(1200)
        await c.click('css:textarea:not(.code)'); await c.ev("document.querySelector('textarea:not(.code)').focus()"); await c.sleep(300)
        await c.type('Before, a patient on slow data saw an empty list and could tap Book twice. Now they see Loading slots, a clear error with Retry, and the buttons wait until the booking is saved.', 26)
        await c.sleep(400); await c.click('Submit to instructor'); await c.sleep(1300); await c.click('Click again'); await c.sleep(2600)
      }},
    {card: {kicker: 'Up next', title: "Let's Practice 7.3 · Add an AI summary feature, safely", sub: 'Call an AI API from your server with a key from .env, validate input, handle failures, and test your code.'},
      say: "That's it. Next, in Let's Practice seven point three, you will add an AI feature to the back end, the safe way.", tail: 1.2},
  ],
}
