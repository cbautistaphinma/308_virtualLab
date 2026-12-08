// Demo video: ITE 308 · Module 8 · Let's Practice 8.2 (filmed in the real lab UI via demo-page.cjs)
// Run: node demo-page.cjs ite308-m8-practice2 <page.html>; DEMO_PAGE=<page.html> node make.mjs m8-practice2.mjs <out dir>
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
const PAGE = process.env.DEMO_PAGE
const J = JSON.stringify
// the finished code for the last step (the custom-hook refactor is shown as a paste, not typed letter by letter).
// It is a full solution, so it lives next to the demo page, outside the public repo.
const FINAL = readFileSync(join(dirname(PAGE), 'm8-practice2.final.js'), 'utf8')
const at = (c, find, mode = 'select') => c.ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); const f = ${J(find)}; const i = a.value.indexOf(f); if (i < 0) throw new Error('anchor not found: ' + f.slice(0, 40));
  if (${J(mode)} === 'after') a.setSelectionRange(i + f.length, i + f.length); else a.setSelectionRange(i, i + f.length); return i })()`)
// select everything between two starter comments that are never edited (the code typed earlier sits between them)
const between = (c, a, b) => c.ev(`(() => { const t = document.querySelector('textarea.code'); t.focus(); const i = t.value.indexOf(${J(a)}) + ${J(a)}.length; const j = t.value.indexOf(${J(b)}, i);
  if (i < ${J(a)}.length || j < 0) throw new Error('anchor not found'); t.setSelectionRange(i, j); return [i, j] })()`)
const paste = (c, code) => c.ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); a.value = ${J(code)}; a.dispatchEvent(new Event('input', {bubbles: true})) })()`)
const doc = "document.querySelector('iframe.preview').contentDocument"
const win = "document.querySelector('iframe.preview').contentWindow"
const point = (c, sel) => c.ev(`(() => { const e = ${doc}.querySelector(${J(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2} })()`)
const press = async (c, sel, ms = 1800) => {
  await ready(c, sel)
  const p = await point(c, sel)
  if (!p) { console.log('  preview element not found:', sel); return }
  await c.move('css:iframe.preview', p.x, p.y); await c.sleep(450)
  await c.ev(`${doc}.querySelector(${J(sel)}).click()`); await c.sleep(ms)
}
// types into the search box inside the preview, letter by letter
const ready = async (c, sel, ms = 9000) => {   // the preview reloads after edits: wait until the element is there
  for (let t = 0; t < ms; t += 250) { if (await c.ev(`(() => { try { return Boolean(${doc}.querySelector(${J(sel)})) } catch (e) { return false } })()`)) return true; await c.sleep(250) }
  console.log('  preview element not found:', sel, await c.ev(`(() => { try { const d = ${doc}; return 'BODY: ' + (d.body ? d.body.innerText.slice(0, 200) : 'none') + ' | LOGS: ' + [...document.querySelectorAll('details li, .console li')].map(e => e.textContent).join(' / ').slice(-400) + ' | CODE: ' + document.querySelector('textarea.code').value.slice(250, 900) } catch (e) { return 'ERR ' + e.message } })()`)); return false
}
const search = async (c, text, perKey = 110, after = 1800) => {
  if (!await ready(c, '#search')) return
  const p = await point(c, '#search'); if (p) { await c.move('css:iframe.preview', p.x, p.y); await c.sleep(400) }
  await c.ev(`(() => { const f = ${doc}.querySelector('#search'), w = ${win};
    const set = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set; let i = 0; const s = ${J(text)};
    set.call(f, ''); f.dispatchEvent(new w.Event('input', {bubbles: true}));
    const t = setInterval(() => { set.call(f, s.slice(0, ++i)); f.dispatchEvent(new w.Event('input', {bubbles: true})); if (i >= s.length) clearInterval(t) }, ${perKey}) })()`)
  await c.sleep(text.length * perKey + after)
}
const showConsole = async c => { await c.ev("(() => { const d = [...document.querySelectorAll('details')].find(x => /Console/.test(x.textContent)); if (d) d.open = true })()"); await c.sleep(300) }
const clearConsole = c => c.ev("(() => { const b = [...document.querySelectorAll('button')].find(x => /^Clear$/.test(x.textContent.trim()) && x.closest('details')); if (b) b.click() })()")
// after an edit: press the preview's Run button, then wait for the app (React + Babel) to be on the page
const reload = async c => {
  await c.sleep(600)
  await c.ev("(() => { const b = [...document.querySelectorAll('button')].find(x => /^\\W*Run$/.test(x.textContent.trim())); if (b) b.click(); return Boolean(b) })()")
  await c.sleep(1500); await ready(c, '#search', 15000)
}
export default {
  title: "ITE 308 · Module 8 · Let's Practice 8.2 · Patient search as you type",
  file: "M8 Let's Practice 8.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 8 · Demonstration', title: "Let's Practice 8.2 · Patient search as you type", sub: 'Debounce, cancel outdated requests, show every state, and manage focus: the patterns behind every professional search box.'},
      say: "Let's Practice eight point two. In this demonstration you build the health center's patient search: fast on slow data, and never showing the wrong patients."},
    {step: ['Lesson', 'Read first, then start'],
      say: 'Start with the lesson. The diagram shows why an old, slow request can overwrite new results, and how the effect cleanup cancels it. When you are ready, click Start.',
      act: async c => {
        await c.ev("document.querySelector('.reading figure.dg').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(9000)
        await c.ev("window.scrollTo({top: 0, behavior: 'smooth'})"); await c.sleep(800); await c.click('css:.toc-side .start-btn')
      }},
    {step: ['Overview', 'script.js and the patient API'],
      say: 'Open script dot js. The search box and the results list are ready, but nothing searches yet. The patient API is built into the preview, and every call appears in the Console.',
      act: async c => {
        await c.click('script.js'); await c.sleep(1500)
        await showConsole(c); await c.ring('css:iframe.preview'); await c.sleep(1600)
      }},
    {step: ['Tasks 1–2', 'Search when the query changes'],
      say: 'Tasks one and two. An effect that depends on query fetches the matching patients. Encode the text, so names with spaces work. Fewer than two letters? No request, just a hint. Type a n a, and watch the Console: two requests, one per letter.',
      act: async c => {
        await at(c, '  // Task 2: no request for fewer than 2 letters; show the hint instead', 'after'); await c.sleep(300)
        await c.type("\n  useEffect(() => {\n    const q = query.trim();\n    if (q.length < 2) { setResults([]); return; }\n    fetch('/api/patients?q=' + encodeURIComponent(q))\n      .then(res => res.json())\n      .then(setResults);\n  }, [query]);", 18)
        await at(c, '        <button id="clear" type="button">Clear</button>\n      </div>', 'after')
        await c.type('\n      {query.trim().length < 2 && <p id="hint">Type at least 2 letters</p>}', 18)
        await reload(c)
        await search(c, 'ana', 260, 2200); await c.ring('css:iframe.preview'); await c.sleep(1200)
      }},
    {step: ['Tasks 3–5', 'Debounce, cancel, and every state'],
      say: 'Now the professional version. A timer waits three hundred milliseconds after the last key, and its cleanup cancels the old timer. The search gets an abort controller, and its cleanup aborts a request that is no longer needed. Loading, empty and error states say what is happening in plain words.',
      act: async c => {
        await between(c, '  // Task 2: no request for fewer than 2 letters; show the hint instead', '\n  // Task 3:')
        await c.type("\n  const [debounced, setDebounced] = useState('');\n  const [loading, setLoading] = useState(false);\n  const [error, setError] = useState('');\n\n  useEffect(() => {\n    const t = setTimeout(() => setDebounced(query.trim()), 300);\n    return () => clearTimeout(t);\n  }, [query]);\n\n  useEffect(() => {\n    if (debounced.length < 2) { setResults([]); setError(''); return; }\n    const ctrl = new AbortController();\n    setLoading(true); setError('');\n    (async () => {\n      try {\n        const res = await fetch('/api/patients?q=' + encodeURIComponent(debounced), {signal: ctrl.signal});\n        if (!res.ok) throw new Error('HTTP ' + res.status);\n        setResults(await res.json()); setLoading(false);\n      } catch (e) {\n        if (e.name === 'AbortError') return;\n        setError('Could not search. Try again.'); setLoading(false);\n      }\n    })();\n    return () => ctrl.abort();\n  }, [debounced]);", 70)
        await at(c, 'Type at least 2 letters</p>}', 'after')
        await c.type('\n      {loading && <p className="loading">Searching…</p>}\n      {error && <p className="error" role="alert">{error}</p>}\n      {debounced.length >= 2 && !loading && !error && results.length === 0 && <p className="empty">No patients found</p>}', 50)
        await reload(c)
        await c.ev(`${win}.__labApi({delay: 900})`)
        await search(c, 'ana', 110, 2600); await c.ring('css:iframe.preview'); await c.sleep(800)
        await search(c, 'zz', 110, 2200)
      }},
    {step: ['Task 6', 'Keep the focus where the nurse needs it'],
      say: 'Task six. A ref gives you the real input element. Focus it when the page opens, and again after Clear, so the nurse can type the next name right away, with or without a mouse.',
      act: async c => {
        await at(c, '  // Task 6: a ref, so the search box has focus on open and after Clear', 'after'); await c.sleep(300)
        await c.type("\n  const searchRef = useRef(null);\n  useEffect(() => { searchRef.current.focus(); }, []);", 16)
        await at(c, '<input id="search" type="search"'); await c.type('<input id="search" ref={searchRef} type="search"', 16)
        await at(c, '<button id="clear" type="button">'); await c.type("<button id=\"clear\" type=\"button\" onClick={() => { setQuery(''); searchRef.current.focus(); }}>", 14)
        await reload(c); await c.ev(`${win}.__labApi({delay: 300})`)
        await search(c, 'ana', 110, 1800); await press(c, '#clear', 1500)
      }},
    {step: ['Task 7', 'A custom hook'],
      say: 'Task seven. Move the search state and both effects into a custom hook called use patient search. The app now reads like a description of the screen, and the hook is ready to reuse in the mini project. All seven tasks pass.',
      act: async c => {
        await paste(c, FINAL); await c.sleep(800)
        await at(c, 'function usePatientSearch(query) {'); await c.sleep(1800)
        await reload(c)
        await c.move('css:.side strong', 40, 10); await c.ring('css:.side .tasks'); await c.sleep(2600)
      }},
    {step: ['Reflect', 'Answer, then submit'],
      say: 'Answer the reflection in your own words. Then click Submit, and click again to confirm. Your grade appears right away.',
      act: async c => {
        await c.ev("document.querySelector('textarea:not(.code)').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(1200)
        await c.click('css:textarea:not(.code)'); await c.ev("document.querySelector('textarea:not(.code)').focus()"); await c.sleep(300)
        await c.type('My first version sent one request per letter: two for ana. With debounce it sends one, and old requests are cancelled, so a nurse on slow data gets the right patients sooner and the server does less work.', 24)
        await c.sleep(400); await c.click('Submit to instructor'); await c.sleep(1300); await c.click('Click again'); await c.sleep(2600)
      }},
    {card: {kicker: 'Up next', title: "Let's Practice 8.3 · Booking that feels instant", sub: 'Optimistic updates that roll back safely when another patient was faster, with messages every user can hear.'},
      say: "That's it. Next, in Let's Practice eight point three, you will make booking feel instant, and keep it truthful.", tail: 1.2},
  ],
}
