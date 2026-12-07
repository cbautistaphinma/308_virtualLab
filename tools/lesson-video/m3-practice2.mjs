// Demo video: ITE 308 · Module 3 · Let's Practice 3.2 (filmed in the real lab UI via demo-page.cjs)
// Run: node demo-page.cjs ite308-m3-practice2 <page.html>; DEMO_PAGE=<page.html> node make.mjs m3-practice2.mjs <out dir>
import { pathToFileURL } from 'node:url'
const PAGE = process.env.DEMO_PAGE
const J = JSON.stringify
// select `find` in the editor (optionally the first one after `after`, or the last one before `before`), then type over it
async function rep(c, find, repl, {after, before} = {}) {
  await c.ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); const v = a.value;
    let i = ${after ? `v.indexOf(${J(find)}, v.indexOf(${J(after)}) + ${J(after)}.length)` : before ? `v.lastIndexOf(${J(find)}, v.indexOf(${J(before)}))` : `v.indexOf(${J(find)})`};
    a.setSelectionRange(i, i + ${J(find)}.length); const lh = 22; a.scrollTop = Math.max(0, v.slice(0, i).split('\\n').length * lh - 160); return i })()`)
  await c.sleep(500)
  await c.type(repl, 16)
  await c.sleep(350)
}
export default {
  title: "ITE 308 · Module 3 · Let's Practice 3.2 · Responsive clinic home page",
  file: "M3 Let's Practice 3.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 3 · Demonstration', title: "Let's Practice 3.2 · Responsive clinic home page", sub: 'Semantic HTML5, Flexbox, Grid and a media query. Every task is checked automatically.'},
      say: "Let's Practice three point two. In this demonstration, you will rebuild the clinic home page with semantic HTML5, lay it out with Flexbox and Grid, and make it responsive."},
    {step: ['Lesson', 'Read first, then start'],
      say: 'The activity opens on the lesson. Read it, and watch the diagram: Flexbox for the menu, Grid for the cards. When you are ready, click Start.',
      act: async c => {
        await c.ev("document.querySelector('.reading figure.dg').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(5200)
        await c.ev("window.scrollTo({top: 0, behavior: 'smooth'})"); await c.sleep(800); await c.click('css:.toc-side .start-btn')
      }},
    {step: ['Overview', 'Seven tasks, checked automatically'],
      say: 'The starter page is built from plain divs. On the left are seven tasks that tick by themselves. In the middle is the code, and on the right a live preview.',
      act: async c => { await c.move('css:.side .tasks', 120, 20); await c.ring('css:.side'); await c.sleep(3600); await c.move('css:textarea.code', 220, 260); await c.sleep(2200); await c.move('css:iframe.preview', 200, 120) }},
    {step: ['Step 1', 'Add the viewport meta tag'],
      say: 'First, add the viewport meta tag under the charset line. Without it, phones pretend to be a desktop and shrink the page.',
      act: async c => { await c.caret('<meta charset="utf-8">\n'); await c.move('css:textarea.code', 300, 90); await c.type('  <meta name="viewport" content="width=device-width, initial-scale=1">\n', 30) }},
    {step: ['Step 2', 'header and nav'],
      say: 'Now replace the divs with landmarks. The top div becomes header, and the menu div becomes nav. Change the matching closing tags too.',
      act: async c => {
        await rep(c, '<div class="top">', '<header>'); await rep(c, '<div class="menu">', '<nav>')
        await rep(c, '</div>', '</nav>', {after: 'Book</a>'}); await rep(c, '</div>', '</header>', {after: '</nav>'})
      }},
    {step: ['Step 3', 'main and footer'],
      say: 'The content div becomes main, and the bottom div becomes footer.',
      act: async c => {
        await rep(c, '<div class="content">', '<main>'); await rep(c, '</div>', '</main>', {before: '\n  <div class="bottom">'})
        await rep(c, '<div class="bottom">', '<footer>'); await rep(c, '</div>', '</footer>', {after: '5:00 PM</p>'})
      }},
    {step: ['Step 4', 'section and article'],
      say: 'The services become a section, and each card becomes an article, because each one makes sense on its own.',
      act: async c => {
        await rep(c, '<div class="services"', '<section class="services"')
        for (let k = 0; k < 3; k++) { await rep(c, '<div class="card">', '<article class="card">'); await rep(c, '</p></div>', '</p></article>') }
        await rep(c, '</div>', '</section>', {before: '\n  </main>'})
        await c.move('css:.side .tasks', 60, 120)
      }},
    {step: ['Step 5', 'Flexbox for the menu'],
      say: 'Switch to style dot css. Make the nav a flex container with a gap. The links line up in one row.',
      act: async c => { await c.click('style.css'); await c.sleep(400); await c.caret('\u0000'); await c.type('\nnav {\n  display: flex;\n  gap: 16px;\n}\n', 26); await c.move('css:iframe.preview', 160, 60) }},
    {step: ['Step 6', 'Grid for the cards'],
      say: 'Make the services a grid with a gap. On a phone, that is one column: mobile first.',
      act: async c => { await c.caret('\u0000'); await c.type('\n.services {\n  display: grid;\n  gap: 16px;\n}\n', 26); await c.move('css:iframe.preview', 200, 220) }},
    {step: ['Step 7', 'A media query for wider screens'],
      say: 'Finally, add a media query. From seven hundred sixty-eight pixels and wider, the services get three columns. The preview here is narrow, so it stays one column; open the page full screen or use the device toolbar to see three.',
      act: async c => { await c.caret('\u0000'); await c.type('\n@media (min-width: 768px) {\n  .services {\n    grid-template-columns: repeat(3, 1fr);\n  }\n}\n', 26); await c.sleep(800); await c.move('css:.side strong', 40, 10); await c.ring('css:.side .tasks') }},
    {step: ['Step 8', 'Reflect, then submit'],
      say: 'All seven tasks pass. Answer the reflection question, then click Submit to instructor, and click again to confirm. Your work also saves automatically.',
      act: async c => {
        await c.ev("document.querySelector('label textarea').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(900)
        await c.click('css:label textarea'); await c.sleep(200)
        await c.type('A screen reader can jump straight to the navigation or the main content instead of reading every div.', 34)
        await c.sleep(400); await c.click('Submit to instructor'); await c.sleep(1300); await c.click('Click again'); await c.sleep(2000)
      }},
    {card: {kicker: 'Up next', title: "Let's Practice 3.3 · Clinic services with Tailwind CSS", sub: 'Build the same responsive layout with utility classes.'},
      say: "That's it. Next, in Let's Practice three point three, you will build the same layout with Tailwind CSS.", tail: 1.2},
  ],
}
