// Builds a self-contained copy of the real lab UI for filming: a demo student opens one activity fresh,
// with a stand-in for google.script.run (no Google account, no student data).
// Usage: node tools/lesson-video/demo-page.cjs <labId> <out.html>
const fs = require('fs'), vm = require('vm'), path = require('path');
const [labId, out] = process.argv.slice(2);
const dir = path.join(__dirname, '../../apps-script');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const ctx = vm.createContext({});
vm.runInContext(read('Code.gs') + read('Labs.gs') + read('Slides.gs') + ';this.L=LABS_;this.W=WEIGHTS_;this.N=COMPONENTS_;this.outline=courseOutline_;this.sum=labSummary_;', ctx);
const lab = ctx.L.find(l => l.id === labId);
if (!lab) throw new Error('No lab ' + labId);
const due = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
const labs = ctx.L.filter(l => l.subject === lab.subject && l.module === lab.module).map(l => Object.assign(ctx.sum(l), {assignment: {open: true, due}, sub: null, late: false}));
const boot = {user: {email: 'student.demo@phinmaed.com', role: 'student', name: 'Demo, Student', subjects: [lab.subject]},
  labs, courses: [ctx.outline(lab.subject)], grades: {[lab.subject]: {components: {}, status: 'none'}}, checkin: [],
  weights: ctx.W, componentNames: ctx.N, passing: 80};
const J = v => JSON.stringify(v).replace(/</g, '\\u003c');
const mock = `<script>
const LABS = ${J(Object.fromEntries(ctx.L.map(l => [l.id, l])))};
const SUBS = {};
const MOCK = {
  openLab: id => ({lab: LABS[id], video: '', assignment: {open: true, due: ${J(due)}}, sub: SUBS[id] || null, editable: !SUBS[id], preview: false}),
  saveDraft: () => ({savedAt: new Date().toISOString()}),
  submitLab: (id, d) => {
    const now = new Date().toISOString(), g = typeof d.auto === 'number' ? d.auto : null;
    SUBS[id] = Object.assign({}, d, {status: g == null ? 'submitted' : 'graded', grade: g, autoGraded: g != null, submittedAt: now, savedAt: now,
      feedback: g == null ? '' : 'Auto-graded: all tasks passed; 1 of 1 written answers complete. Your instructor may review and adjust this grade.'});
    return {status: SUBS[id].status, grade: g};
  },
  getBootstrap: () => BOOT, ping: () => ({checkin: []}),
};
const google = {script: {run: (function mk(ok, bad) { return new Proxy({}, {get: (t, k) =>
  k === 'withSuccessHandler' ? f => mk(f, bad) : k === 'withFailureHandler' ? f => mk(ok, f) :
  (...a) => setTimeout(() => { try { ok && ok(MOCK[k](...a)); } catch (e) { bad && bad(e); } }, 40)}); })()}};
<\/script>`;
const html = read('Index.html')
  .replace("<?!= include_('Styles') ?>", () => '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Lab demo</title>' + read('Styles.html'))
  .replace('<?!= boot ?>', () => J(boot))
  .replace("<?!= include_('DiagramAudio') ?>", () => read('DiagramAudio.html'))
  .replace("<?!= include_('App') ?>", () => mock + read('App.html').replace("sandbox: 'allow-scripts allow-modals'", "sandbox: 'allow-scripts allow-modals allow-same-origin'") /* filming only: lets the recorder click inside the preview */ + `<script>try{localStorage.clear()}catch(e){}setTimeout(()=>go(()=>studentLab(${J(labId)})),300)<\/script>`);
fs.writeFileSync(out, html);
console.log('wrote', out);
