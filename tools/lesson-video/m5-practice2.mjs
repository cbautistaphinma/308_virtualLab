// Demo video: ITE 308 · Module 5 · Let's Practice 5.2 (filmed in the real lab UI via demo-page.cjs)
// Run: node demo-page.cjs ite308-m5-practice2 <page.html>; DEMO_PAGE=<page.html> node make.mjs m5-practice2.mjs <out dir>
import { pathToFileURL } from 'node:url'
const PAGE = process.env.DEMO_PAGE
// select `find` in the open editor file (mode 'select'), or put the caret right after it (mode 'after')
const at = (c, find, mode = 'select') => c.ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); const f = ${JSON.stringify(find)}; const i = a.value.indexOf(f);
  if (${JSON.stringify(mode)} === 'after') a.setSelectionRange(i + f.length, i + f.length); else a.setSelectionRange(i, i + f.length); return i })()`)
const look = async (c, ms = 2500) => { await c.move('css:iframe.preview', 220, 160); await c.sleep(ms) }
export default {
  title: "ITE 308 · Module 5 · Let's Practice 5.2 · Doctor directory with components and props",
  file: "M5 Let's Practice 5.2 - demo",
  url: pathToFileURL(PAGE).href,
  scenes: [
    {card: {kicker: 'ITE 308 · Module 5 · Demonstration', title: "Let's Practice 5.2 · Doctor directory with React", sub: 'One component, many cards: JSX, props, lists with keys, and conditional rendering. Every task is checked automatically.'},
      say: "Let's Practice five point two. In this demonstration, you will build your first React component, and use it to draw a card for every doctor in the clinic."},
    {step: ['Lesson', 'Read first, then start'],
      say: 'Start with the lesson. The diagram shows the idea: the app is split into components. The parent holds the data, and passes it down to each card as props. When you are ready, click Start.',
      act: async c => {
        await c.ev("document.querySelector('.reading figure.dg').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(8000)
        await c.ev("window.scrollTo({top: 0, behavior: 'smooth'})"); await c.sleep(800); await c.click('css:.toc-side .start-btn')
      }},
    {step: ['Overview', 'React is already loaded'],
      say: 'This lab has two files. React and Babel are already loaded, so script dot js can use JSX. The doctors array is the data. The seven tasks on the left tick by themselves as your code works.',
      act: async c => {
        await c.move('css:.side .tasks', 120, 20); await c.ring('css:.side'); await c.sleep(2500)
        await c.click('script.js'); await c.sleep(2500); await look(c, 1000)
      }},
    {step: ['Step 1', 'Write the DoctorCard component'],
      say: 'Write a function called DoctorCard, with a capital D. It receives props: the name, the specialty, and whether the doctor is available. It returns an article with the class name card.',
      act: async c => {
        await at(c, '// Task 1: write a DoctorCard component here.'); await c.sleep(600)
        await c.type("function DoctorCard({name, specialty, available}) {\n  return (\n    <article className=\"card\">\n      <h2>{name}</h2>\n      <p>{specialty}</p>\n    </article>\n  );\n}", 22)
        await c.sleep(600)
      }},
    {step: ['Step 2', 'One card per doctor'],
      say: 'In App, use map to turn each doctor into a DoctorCard. Pass the data as props, and give each card a key. Four cards appear, from one component.',
      act: async c => {
        await at(c, '{/* Task 2: one <DoctorCard /> per doctor, with doctors.map */}'); await c.sleep(600)
        await c.type("{doctors.map(d =>\n          <DoctorCard key={d.id} name={d.name} specialty={d.specialty} available={d.available} />)}", 20)
        await look(c, 2500)
      }},
    {step: ['Step 3', 'Conditional rendering'],
      say: 'Now the badge. Use the question mark operator: if the doctor is available, show Available today. If not, show Fully booked, and add the class full, so it turns grey.',
      act: async c => {
        await at(c, '      <p>{specialty}</p>', 'after'); await c.sleep(500)
        await c.type("\n      <span className={available ? 'badge' : 'badge full'}>\n        {available ? 'Available today' : 'Fully booked'}\n      </span>", 22)
        await look(c, 2500)
      }},
    {step: ['Step 4', 'Count from the data'],
      say: 'Under the heading, show how many doctors are available. Do not type three by hand. Count it from the data with filter, so it is always right.',
      act: async c => {
        await at(c, '<h1>Our doctors</h1>', 'after'); await c.sleep(500)
        await c.type("\n      <p id=\"summary\">\n        {doctors.filter(d => d.available).length} of {doctors.length} doctors available today\n      </p>", 20)
        await look(c, 1500); await c.move('css:.side strong', 40, 10); await c.ring('css:.side .tasks'); await c.sleep(1500)
      }},
    {step: ['Step 5', 'Reflect, then submit'],
      say: 'All seven tasks pass. Answer the reflection, then click Submit, and click again to confirm. Your grade appears right away.',
      act: async c => {
        await c.ev("document.querySelector('textarea:not(.code)').scrollIntoView({block: 'center', behavior: 'smooth'})"); await c.sleep(1200)
        await c.click('css:textarea:not(.code)'); await c.ev("document.querySelector('textarea:not(.code)').focus()"); await c.sleep(300)
        await c.type('I would add the photo once, inside DoctorCard, and pass a photo prop from the data. With four copies of the HTML I would have to change four places and could miss one.', 26)
        await c.sleep(400); await c.click('Submit to instructor'); await c.sleep(1300); await c.click('Click again'); await c.sleep(2600)
      }},
    {card: {kicker: 'Up next', title: "Let's Practice 5.3 · Book a visit with state and events", sub: 'useState, click and change events, and showing a different screen after booking.'},
      say: "That's it. Next, in Let's Practice five point three, you will use state and events to build a booking widget that changes as the patient clicks and types.", tail: 1.2},
  ],
}
