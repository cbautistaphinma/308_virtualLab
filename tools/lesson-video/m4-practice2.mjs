// Demo video: ITE 308 · Module 4 · Let's Practice 4.2 (filmed in the real lab UI via demo-page.cjs)
// Run: node demo-page.cjs ite308-m4-practice2 <page.html>; DEMO_PAGE=<page.html> node make.mjs m4-practice2.mjs <out dir>
import { pathToFileURL } from 'node:url'
const PAGE = process.env.DEMO_PAGE
// in the preview frame: type a name and click a button, so viewers see the page react
const inPreview = (c, js) => c.ev(`(() => { const d = document.querySelector('iframe.preview').contentDocument; ${js} })()`)
// point the cursor at an element inside the preview, then (optionally) click it there
async function tapPreview(c, sel, click = true) {
  await c.ev(`(() => { const f = document.querySelector('iframe.preview'), r = f.getBoundingClientRect(), e = f.contentDocument.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), k = document.getElementById('__cur');
    k.style.left = (r.left + e.left + Math.min(e.width / 2, 40)) + 'px'; k.style.top = (r.top + e.top + e.height / 2) + 'px' })()`)
  await c.sleep(750)
  if (click) await inPreview(c, `d.querySelector(${JSON.stringify(sel)}).click()`)
}
export default {
  title: "ITE 308 · Module 4 · Let's Practice 4.2 · Clinic queue board with the DOM",
  file: "M4 Let's Practice 4.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 4 · Demonstration', title: "Let's Practice 4.2 · Clinic queue board with the DOM", sub: 'Find elements, change them, create new ones, and respond to clicks. Every task is checked automatically.'},
      say: "Let's Practice four point two. In this demonstration, you will build a clinic queue board. Your JavaScript will change the page, with no reload."},
    {step: ['Lesson', 'Read first, then start'],
      say: 'Start with the lesson. The diagram shows the DOM: the tree the browser builds from your HTML. JavaScript finds a node, changes it, and the page updates. When you are ready, click Start.',
      act: async c => {
        await c.ev("document.querySelector('.reading figure.dg').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(7000)
        await c.ev("window.scrollTo({top: 0, behavior: 'smooth'})"); await c.sleep(800); await c.click('css:.toc-side .start-btn')
      }},
    {step: ['Overview', 'Three files, seven tasks'],
      say: 'This lab has three files: index dot html, style dot css, and script dot js. The seven tasks on the left tick by themselves as your code works.',
      act: async c => { await c.move('css:.side .tasks', 120, 20); await c.ring('css:.side'); await c.sleep(3000); await c.move('css:iframe.preview', 200, 120) }},
    {step: ['Step 1', 'Load the script with defer'],
      say: 'In index dot html, replace the comment with a script tag for script dot js, and add defer. The script then runs after the DOM is built.',
      act: async c => {
        await c.ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); const f = '<!-- Task 1: load script.js here, with defer -->'; const i = a.value.indexOf(f); a.setSelectionRange(i, i + f.length); return i })()`)
        await c.sleep(700); await c.type('<script src="script.js" defer></script>', 34); await c.sleep(600); await c.move('css:.side .tasks', 60, 30)
      }},
    {step: ['Step 2', 'Find the elements'],
      say: 'Open script dot js. Use document dot query selector to find each element you need, by its id.',
      act: async c => {
        await c.click('script.js'); await c.sleep(500); await c.caret('\u0000')
        await c.type("const serving = document.querySelector('#serving');\nconst today = document.querySelector('#today');\nconst next = document.querySelector('#next');\nconst nameBox = document.querySelector('#name');\nconst add = document.querySelector('#add');\nconst queue = document.querySelector('#queue');\nconst count = document.querySelector('#count');\n", 14)
      }},
    {step: ['Step 3', "Show today's date"],
      say: "Set the text content of today to the date. Use text content, not inner HTML. Text content is always shown as plain text.",
      act: async c => { await c.caret('\u0000'); await c.type("\ntoday.textContent = new Date().toLocaleDateString('en-PH', {dateStyle: 'full'});\n", 24); await c.sleep(900); await c.move('css:iframe.preview', 180, 150) }},
    {step: ['Step 4', 'Call next'],
      say: 'Add a click listener to the Call next button. Add one to the number, then show it with three digits, like A dash zero zero one.',
      act: async c => {
        await c.caret('\u0000')
        await c.type("\nnext.addEventListener('click', () => {\n  number++;\n  serving.textContent = 'A-' + String(number).padStart(3, '0');\n});\n", 22)
        await c.sleep(1500)
        for (let k = 0; k < 2; k++) { await tapPreview(c, '#next'); await c.sleep(700) }
      }},
    {step: ['Step 5', 'Add a patient'],
      say: 'Now the Add to queue button. Trim the name, and stop if it is blank. Otherwise create a list item, set its text, append it to the queue, clear the box, and update the count.',
      act: async c => {
        await c.caret('\u0000')
        await c.type("\nadd.addEventListener('click', () => {\n  const name = nameBox.value.trim();\n  if (!name) return;\n  const li = document.createElement('li');\n  li.textContent = name;\n  queue.append(li);\n  nameBox.value = '';\n  count.textContent = queue.children.length + ' waiting';\n});\n", 20)
        await c.sleep(900)
      }},
    {step: ['Step 6', 'Try it'],
      say: 'Try it in the preview. Type a name and click Add. The new patient appears and the count goes up. All seven tasks pass.',
      act: async c => {
        await c.sleep(1200)
        for (const n of ['Ana Reyes', 'Ben Cruz']) {
          await tapPreview(c, '#name', false)
          for (let k = 1; k <= n.length; k++) { await inPreview(c, `d.querySelector('#name').value = ${JSON.stringify(n.slice(0, k))}`); await c.sleep(70) }
          await c.sleep(300); await tapPreview(c, '#add'); await c.sleep(900)
        }
        await c.move('css:.side strong', 40, 10); await c.ring('css:.side .tasks')
      }},
    {step: ['Step 7', 'Reflect, then submit'],
      say: 'Answer the reflection, then click Submit, and click again to confirm. Your grade appears right away, because every task is checked automatically.',
      act: async c => {
        await c.ev("document.querySelector('textarea:not(.code)').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(1200)
        await c.click('css:textarea:not(.code)'); await c.ev("document.querySelector('textarea:not(.code)').focus()"); await c.sleep(300)
        await c.type('The page shows the tags as plain text, because textContent never runs HTML. With innerHTML, the browser would turn it into bold text, and a harmful name could run a script.', 26)
        await c.sleep(400); await c.click('Submit to instructor'); await c.sleep(1300); await c.click('Click again'); await c.sleep(2600)
      }},
    {card: {kicker: 'Up next', title: "Let's Practice 4.3 · Live slot finder", sub: 'Draw a list from data, search as you type, and book a slot.'},
      say: "That's it. Next, in Let's Practice four point three, you will draw a list of appointment slots from data, and let patients search and book.", tail: 1.2},
  ],
}
