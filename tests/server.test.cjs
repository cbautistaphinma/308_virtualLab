const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');

const root = __dirname + '/../apps-script/';
const app = vm.createContext({Session: {getScriptTimeZone: () => 'Asia/Manila'},
  Utilities: {formatDate: d => d.toISOString().slice(0, 10)}});
vm.runInContext(readFileSync(root + 'Code.gs', 'utf8') + '\n' + readFileSync(root + 'Labs.gs', 'utf8') +
  '\n' + readFileSync(root + 'Slides.gs', 'utf8') + '\nthis.SLIDES_ = SLIDES_; this.LABS_ = LABS_; this.COURSES_ = COURSES_; this.S_ = S_; this.TABLES_ = TABLES_;', app);

const teachers = [['Teacher@phinmaed.com', 'Ma\'am Cruz']];
const directory = [
  ['PHINMA STUDENT DIRECTORY — ITE 400 & ITE 308', null, null],
  ['Full Name', 'PHINMA Email', 'Subject Enrollment'],
  ['Dela Cruz,Juan B.', ' Alex.DG@phinmaed.com ', 'Both (ITE 400 & ITE 308)'],
  ['Lopez, Ana A.', 'maria@phinmaed.com', 'ITE 400 Only'],
  ['Valdez, Cris', null, null],
  ['Lim, Ken', 'ken@phinmaed.com', ''],
];
const students = app.parseRoster_(directory);

test('roster reads the directory format as pasted', () => {
  assert.equal(students.length, 3);
  assert.deepEqual({...students[0], subjects: [...students[0].subjects]},
    {email: 'alex.dg@phinmaed.com', name: 'Dela Cruz, Juan B.', subjects: ['ITE 400', 'ITE 308']});
  assert.deepEqual([...app.parseSubjects_('ITE 400 Only')], ['ITE 400']);
  assert.deepEqual([...app.parseSubjects_('ite-308, ITE 410')], ['ITE 308', 'ITE 410']);
  assert.throws(() => app.parseRoster_([['Name', 'Course']]), /PHINMA Email/);
});

test('identity: domain, teacher, roster, blank enrollment', () => {
  assert.throws(() => app.resolveUser_('', teachers, students), /Sign in/);
  assert.throws(() => app.resolveUser_('ana@gmail.com', teachers, students), /@phinmaed\.com/);
  assert.throws(() => app.resolveUser_('ghost@phinmaed.com', teachers, students), /class list/);
  assert.throws(() => app.resolveUser_('ken@phinmaed.com', teachers, students), /enrollment is blank/);
  assert.equal(app.resolveUser_('teacher@phinmaed.com', teachers, students).role, 'teacher');
  assert.deepEqual([...app.resolveUser_('maria@phinmaed.com', teachers, students).subjects], ['ITE 400']);
});

const code = () => app.LABS_.find(l => l.type === 'code');
const quiz = () => app.LABS_.find(l => l.id === 'ite400-day7');

test('code work validation: limits, submit requirements, score clamp', () => {
  assert.equal(app.cleanWork_(code(), {html: '<p>x</p>', auto: 140}, false).auto, 100);
  assert.throws(() => app.cleanWork_(code(), {html: 'a'.repeat(40001)}, false), /HTML/);
  assert.throws(() => app.cleanWork_(code(), {html: '', reflection: 'ok'}, true), /empty/);
  assert.throws(() => app.cleanWork_(code(), {html: '<p>x</p>', reflection: '  '}, true), /reflection/i);
  assert.throws(() => app.cleanWork_(code(), {html: 5}, false), /HTML/);
});

test('quiz answers are sanitised and scored only from the private key', () => {
  const lab = quiz();
  const raw = lab.items.map(it => it.kind === 'choice' ? 2 : 'a\nb');
  raw[0] = 99; raw[1] = '1';
  const work = app.cleanWork_(lab, {answers: raw, auto: 100}, true);
  const answers = JSON.parse(work.answers);
  assert.equal(answers[0], null);
  assert.equal(answers[1], null);
  assert.equal(answers[2], 2);
  assert.equal(work.auto, '', 'client score ignored');
  assert.throws(() => app.cleanWork_(lab, {answers: []}, true), /at least one/);
  const result = app.scoreForm_(lab, answers, {1: 'c', 3: 'c', 4: 'b'});
  assert.equal(result.total, 3);
  assert.equal(result.right, 1);
  assert.equal(result.auto, 33);
  assert.deepEqual([...result.marks.slice(0, 4)], [false, null, true, false]);
  assert.equal(app.scoreForm_(lab, answers, {}).auto, '');
});

test('formula injection is neutralised, code is kept', () => {
  assert.equal(app.guard_('=IMPORTXML("x")'), '\'=IMPORTXML("x")');
  assert.equal(app.guard_('-1'), "'-1");
  assert.equal(app.guard_('<h1>About Me</h1>'), '<h1>About Me</h1>');
  assert.equal(app.guard_(95), 95);
});

test('editing rules: only open labs in draft or returned state', () => {
  const open = {open: true};
  assert.equal(app.canEdit_(open, null), true);
  assert.equal(app.canEdit_(open, {status: 'returned'}), true);
  assert.equal(app.canEdit_(open, {status: 'submitted'}), false);
  assert.equal(app.canEdit_(open, {status: 'graded'}), false);
  assert.equal(app.canEdit_({open: false}, {status: 'draft'}), false);
  assert.equal(app.canEdit_(null, null), false);
});

test('late flag compares submission day with due day', () => {
  assert.equal(app.isLate_(new Date('2026-12-10T05:00:00Z'), '2026-12-10'), false);
  assert.equal(app.isLate_(new Date('2026-12-11T05:00:00Z'), '2026-12-10'), true);
  assert.equal(app.isLate_(new Date('2026-12-11T05:00:00Z'), ''), false);
  assert.equal(app.isLate_('', '2026-12-10'), false);
});

test('video links become safe embeds', () => {
  assert.equal(app.embedUrl_('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/view?usp=sharing'),
    'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/preview');
  assert.equal(app.embedUrl_('https://youtu.be/dQw4w9WgXcQ'), 'https://www.youtube.com/embed/dQw4w9WgXcQ');
  assert.equal(app.embedUrl_(''), '');
  assert.throws(() => app.embedUrl_('javascript:alert(1)'), /Drive or YouTube/);
});

test('submission summary skips code cells and keeps columns aligned', () => {
  const header = app.TABLES_.subs[1];
  assert.equal(header.length, 16);
  assert.equal(header[app.S_.answers], 'Answers');
  assert.equal(header[app.S_.auto], 'Auto score');
  assert.equal(header[app.S_.gradedBy], 'Graded by');
});

test('lab catalog is well formed', () => {
  const ids = new Set();
  for (const lab of app.LABS_) {
    assert.ok(!ids.has(lab.id), 'duplicate id ' + lab.id); ids.add(lab.id);
    for (const key of ['subject', 'tag', 'title', 'subtitle']) assert.ok(lab[key], lab.id + ' missing ' + key);
    assert.deepEqual([...app.parseSubjects_(lab.subject)], [lab.subject], 'subject must look like ITE 308');
    if (lab.type === 'form') {
      assert.ok(lab.items.length > 0);
      for (const it of lab.items) {
        assert.ok(it.q && ['choice', 'text', 'url'].includes(it.kind), lab.id + ': bad item');
        if (it.kind === 'choice') assert.ok(it.choices.length >= 2);
      }
      continue;
    }
    if (lab.type === 'reading') {
      assert.equal(lab.component, 'lesson', lab.id + ': readings are module Lessons');
      assert.ok(lab.lesson.length >= 5, lab.id + ': a Lesson needs real content');
      for (const sc of lab.selfcheck || []) assert.ok(sc.why && sc.choices[sc.answer] != null, lab.id + ': self-check needs an answer and a why');
      for (const sct of lab.lesson) if (sct.visual) assert.ok(sct.caption, lab.id + ': every Lesson diagram needs a caption');
      continue;
    }
    if (lab.type === 'git') {
      assert.ok(lab.reflection && lab.tasks.length > 0 && lab.starter && lab.starter.files, lab.id + ': git labs need tasks, a reflection and starter files');
      const tests = ['identity', 'init', 'commits', 'ignore', 'branchCommit', 'pushed', 'prMerged', 'synced', 'ran', 'defaultBranch', 'extensions', 'formatOnSave', 'formatted', 'live'];
      for (const task of lab.tasks) assert.ok(task.hint && task.checks.length === 1 && task.checks[0].type === 'git' && tests.includes(task.checks[0].test), lab.id + ': bad git task ' + task.text);
      continue;
    }
    assert.equal(lab.type, 'code');
    assert.ok(lab.reflection);
    assert.ok(lab.files.every(f => ['html', 'css', 'js'].includes(f)));
    assert.ok(lab.tasks.length > 0);
    for (const task of lab.tasks) {
      assert.ok(task.checks.length > 0, lab.id + ': task without checks');
      const walk = c => {
        assert.ok(['source', 'count', 'text', 'style', 'console', 'click', 'input', 'request', 'api', 'focus'].includes(c.type), 'unknown check ' + c.type);
        if (c.match != null) new RegExp(c.match, 'i');
        if (c.type === 'request') { assert.ok(lab.server && /^\//.test(c.path), lab.id + ': request checks need a server lab and a /path'); return; }
        if (c.type === 'api') { assert.ok(lab.api && lab.react, lab.id + ': api checks need a React lab with lab.api'); if (c.then) walk(c.then); return; }
        if (c.type !== 'source' && c.type !== 'console') assert.ok(c.sel, 'selector required');
        if (c.type === 'click' || (c.type === 'input' && c.then)) walk(c.then.type ? c.then : Object.assign({type: 'text'}, c.then));
      };
      task.checks.forEach(walk);
    }
  }
});

test('answer key editor keeps other labs, validates letters, skips written items', () => {
  let stored = [['other-lab', 1, 'a'], ['ite400-day7', 1, 'b']];
  const sheet = {
    getLastRow: () => stored.length + 1,
    getRange: (r, c, n) => ({
      getValues: () => stored.slice(0, n),
      clearContent: () => { stored = []; },
      setValues: v => { stored = v; },
    }),
  };
  app.requireTeacher_ = () => ({});
  app.sheet_ = () => sheet;
  app.rows_ = () => stored;
  app.LockService = {getScriptLock: () => ({waitLock() {}, releaseLock() {}})};
  const saved = app.setAnswerKey('ite400-day7', {1: 'C', 16: 'e', 21: 'a'});
  assert.deepEqual({...saved.keys}, {1: 'c', 16: 'e'});
  assert.equal(saved.graded, 0);
  assert.deepEqual(stored.map(r => [...r]), [['other-lab', 1, 'a'], ['ite400-day7', 1, 'c'], ['ite400-day7', 16, 'e']]);
  assert.throws(() => app.setAnswerKey('ite400-day7', {1: 'e'}), /Item 1/);
  assert.throws(() => app.setAnswerKey('ite308-sas5', {}), /Only quizzes/);
});

test('grades follow the syllabus weights and the 80% rule', () => {
  const labs = [
    {id: 'p1', component: 'practice'}, {id: 'p2', component: 'practice'}, {id: 'r1', component: 'reflection'},
    {id: 'q1', component: 'quiz'}, {id: 'x1', component: 'project'}, {id: 'p3', component: 'practice'}];
  const assignments = [
    {labId: 'p1', open: true, due: '2026-12-01'}, {labId: 'p2', open: true, due: '2026-12-01'},
    {labId: 'r1', open: true, due: ''}, {labId: 'q1', open: false, due: ''}, {labId: 'p3', open: true, due: '2026-12-30'}];
  const subs = [{labId: 'p1', status: 'graded', grade: 90}, {labId: 'r1', status: 'graded', grade: 100},
    {labId: 'q1', status: 'graded', grade: 70}, {labId: 'p3', status: 'submitted', grade: null}];
  const g = app.computeGrades_(labs, assignments, subs, 4, 3, '2026-12-07');
  assert.equal(g.components.practice, 45, 'p1=90, p2 missing past due=0, p3 pending is left out');
  assert.equal(g.components.reflection, 100);
  assert.equal(g.components.quiz, 70);
  assert.equal(g.components.project, null, 'nothing assigned yet');
  assert.equal(g.components.start, 75);
  assert.equal(g.effortful, Math.round((5 * 75 + 35 * 45 + 15 * 100) / 55 * 10) / 10);
  assert.equal(g.mastery, 70);
  assert.equal(g.final, Math.round((5 * 75 + 35 * 45 + 15 * 100 + 15 * 70) / 70 * 10) / 10);
  assert.equal(g.status, 'at-risk');
  const top = app.computeGrades_(labs, assignments.slice(0, 1), [{labId: 'p1', status: 'graded', grade: 95}], 0, 0, '2026-12-07');
  assert.equal(top.final, 95);
  assert.equal(top.status, 'on-track');
  assert.equal(app.computeGrades_(labs, [], [], 0, 0, '2026-12-07').status, 'none');
});

test('presence: working, idle, offline', () => {
  const now = 1e12;
  assert.equal(app.presenceState_(null, now), 'offline');
  assert.equal(app.presenceState_({at: now - 130000, editedAt: now - 1000}, now), 'offline');
  assert.equal(app.presenceState_({at: now - 5000, editedAt: now - 30000}, now), 'working');
  assert.equal(app.presenceState_({at: now - 5000, editedAt: now - 300000}, now), 'idle');
  assert.equal(app.presenceState_({at: now - 5000, editedAt: 0}, now), 'idle');
});

test('check-in: only open sessions for my subjects that I have not checked into', () => {
  const now = Date.now();
  const iso = d => new Date(now + d).toISOString();
  const sessions = [
    {id: 'A', subject: 'ITE 308', code: '1111', openedAt: iso(-60000), closesAt: iso(600000)},
    {id: 'B', subject: 'ITE 400', code: '2222', openedAt: iso(-90000), closesAt: iso(-1000)},
    {id: 'C', subject: 'ITE 410', code: '3333', openedAt: iso(-60000), closesAt: iso(600000)}];
  const user = {subjects: ['ITE 308', 'ITE 400']};
  assert.deepEqual(app.pendingCheckins_(user, sessions, []).map(x => x.subject), ['ITE 308']);
  assert.deepEqual(app.pendingCheckins_(user, sessions, [['k', 'A']]).length, 0);
});

test('link answers must be https and code labs keep script.js', () => {
  const lab = {type: 'form', items: [{kind: 'url', q: 'Repo'}]};
  assert.equal(JSON.parse(app.cleanWork_(lab, {answers: ['https://github.com/me/repo']}, true).answers)[0], 'https://github.com/me/repo');
  assert.throws(() => app.cleanWork_(lab, {answers: ['javascript:alert(1)']}, false), /https/);
  const js = {type: 'code', files: ['html', 'js']};
  assert.equal(JSON.parse(app.cleanWork_(js, {html: '<p>', js: 'console.log(1)'}, false).answers).js, 'console.log(1)');
  assert.equal(app.subFrom_(['k', 'e', 'l', 's', 'draft', '<p>', '', '{"js":"x()"}', '', '', '', '', '', '', '', '']).js, 'x()');
});

test('auto-grade: tasks, quiz key, written completeness', () => {
  const lab = id => app.LABS_.find(l => l.id === id);
  const code = lab('ite308-m3-practice2');
  const long = Array(30).fill('word').join(' ');
  const g = app.autoGrade_(code, {auto: 100, reflection: long}, {});
  assert.equal(g.grade, 100);
  assert.equal(app.autoGrade_(code, {auto: 100, reflection: 'too short'}, {}).grade, Math.round(7 / 8 * 100));
  assert.equal(app.autoGrade_(code, {auto: '', reflection: long}, {}), null, 'no auto score → teacher grades');
  const quiz = lab('ite308-m3-quiz');
  const answers = JSON.stringify(quiz.items.map(() => 0));
  assert.equal(app.autoGrade_(quiz, {answers}, {1: 'a'}), null, 'incomplete key waits');
  const keys = {}; quiz.items.forEach((_, i) => { keys[i + 1] = i < 5 ? 'a' : 'b'; });
  assert.equal(app.autoGrade_(quiz, {answers}, keys).grade, 50);
  const refl = lab('ite308-m3-reflection');
  const copied = JSON.stringify(refl.items.map(it => it.q));
  assert.equal(app.autoGrade_(refl, {answers: copied}, {}).grade, 0, 'question pasted back earns nothing');
  const good = JSON.stringify(refl.items.map(() => long));
  const r = app.autoGrade_(refl, {answers: good}, {});
  assert.equal(r.grade, 100);
  assert.ok(r.spot);
  const m2 = lab('ite308-m2-practice1');
  const paste = m2.items.findIndex(it => /^Paste/.test(it.q));
  assert.equal(app.minWords_(m2.items[paste], false), 1, 'pastes need only an answer');
});

test('waiting quizzes are graded once the key is in the sheet', () => {
  const quiz = app.LABS_.find(l => l.id === 'ite308-m3-quiz');
  const width = app.TABLES_.subs[1].length;
  const row = Array(width).fill('');
  row[app.S_.email] = 's@x'; row[app.S_.lab] = quiz.id; row[app.S_.status] = 'submitted';
  row[app.S_.answers] = JSON.stringify(quiz.items.map(() => 0));
  const other = row.slice(); other[app.S_.lab] = 'ite308-m3-quiz'; other[app.S_.status] = 'draft';
  const rows = [row, other];
  const written = [];
  app.sheet_ = () => ({getLastRow: () => rows.length + 1, getRange: () => ({getValues: () => rows,
    setValues: v => written.push(v[0])})});
  app.rows_ = () => quiz.items.map((_, i) => [quiz.id, i + 1, 'a']);
  assert.equal(app.gradeWaiting_(null), 1);
  assert.equal(written[0][app.S_.status], 'graded');
  assert.equal(written[0][app.S_.grade], 100);
  assert.equal(written[0][app.S_.gradedBy], 'auto');
});

test('every code task has a written hint for students who are stuck', () => {
  const missing = app.LABS_.filter(l => l.type === 'code').flatMap(l => l.tasks.filter(t => !t.hint).map(t => l.id + ': ' + t.text));
  assert.equal(missing.length, 0, missing.join('\n'));
});

test('lesson text never puts ** right next to a `code` span (rich() would leak bold into the rest of the line)', () => {
  const bad = app.LABS_.filter(l => /\*\*`|`\*\*/.test(JSON.stringify(l))).map(l => l.id);
  assert.equal(bad.length, 0, bad.join(', '));
});

test('the generated checker and runtimes are valid JavaScript', () => {
  const s = require('fs').readFileSync(require('path').join(__dirname, '../apps-script/App.html'), 'utf8');
  const i = s.indexOf('function checkerScript'), j = s.indexOf('/** Source checks');
  const ctx = {safeJson: v => JSON.stringify(v)};
  const cs = new Function('safeJson', s.slice(i, j) + ';return checkerScript')(ctx.safeJson);
  for (const lab of [{react: true}, {server: true}, {}]) {
    const js = cs(Object.assign({tasks: [{checks: []}]}, lab), 'n').replace(/^<script>/, '').replace(/<\/script>$/, '');
    new Function(js);
  }
  for (const name of ['labServer', 'labApi']) {
    const a = s.indexOf('function ' + name + '(');
    assert.ok(a > 0, name + ' missing');
    new Function('return ' + s.slice(a, s.indexOf('\n}\n', a) + 2));
  }
});

test('a Lesson is ungraded: marking it read never enters the grade', () => {
  const lesson = app.LABS_.find(l => l.component === 'lesson');
  assert.ok(lesson, 'no Lesson yet');
  const g = app.computeGrades_([lesson], [{labId: lesson.id, open: true, due: '2026-01-01'}], [], 0, 0, '2026-12-08');
  assert.equal(g.final, null);
  assert.deepEqual(app.cleanWork_(lesson, {}, true).answers, '');
});

test('lesson text has balanced backticks (rich() cannot show nested or double backticks)', () => {
  const bad = [];
  const chk = (id, t) => { if (typeof t === 'string' && (t.match(/`/g) || []).length % 2) bad.push(id + ': ' + t.slice(0, 60)); };
  for (const l of app.LABS_.filter(x => x.type === 'reading')) {
    for (const s of l.lesson) {
      ['h', 'p', 'caption', 'codeCaption', 'after'].forEach(k => chk(l.id, s[k]));
      (s.points || []).forEach(t => chk(l.id, t));
      if (s.note) chk(l.id, s.note.t);
      if (s.table) s.table.rows.flat().concat(s.table.head, [s.table.caption]).forEach(t => chk(l.id, t));
    }
    (l.terms || []).flat().concat(l.summary || []).forEach(t => chk(l.id, t));
    (l.selfcheck || []).forEach(q => [q.q, q.why, ...q.choices].forEach(t => chk(l.id, t)));
  }
  assert.equal(bad.length, 0, bad.join('\n'));
});

test('a module Lesson opens by itself when any activity in its module is open', () => {
  const rows = [['ITE 308', 'ite308-m3-practice2', true, '']];
  const list = app.assignmentsFrom_(rows);
  assert.ok(list.some(a => a.labId === 'ite308-m3-lesson' && a.open));
  assert.ok(!list.some(a => a.labId === 'ite308-m4-lesson'));
  const closed = app.assignmentsFrom_([['ITE 308', 'ite308-m3-practice2', true, ''], ['ITE 308', 'ite308-m3-lesson', false, '']]);
  assert.ok(!closed.find(a => a.labId === 'ite308-m3-lesson').open, 'an explicit teacher setting wins');
});

test('every diagram step has narration whose word timings match the words on screen', async () => {
  const fs = require('fs'), path = require('path');
  const {loadDiagrams, tokens} = await import(path.join(__dirname, '../tools/lesson-video/diagram-audio.mjs'));
  const html = fs.readFileSync(path.join(__dirname, '../apps-script/DiagramAudio.html'), 'utf8');
  const A = JSON.parse(html.match(/const DG_AUDIO = (\{.*\});/)[1]);
  const D = loadDiagrams(fs.readFileSync(path.join(__dirname, '../apps-script/App.html'), 'utf8'));
  const bad = [];
  for (const [name, d] of Object.entries(D)) d.steps.forEach((st, i) => {
    const v = A.d[name] && A.d[name][i];
    if (!v || v.t.length !== tokens(st.text).length) bad.push(name + ' step ' + (i + 1));
    else if (!fs.existsSync(path.join(__dirname, '../videos/diagrams', name + '-' + i + '.mp3'))) bad.push(name + '-' + i + '.mp3 missing');
  });
  assert.equal(bad.length, 0, 'Run node tools/lesson-video/diagram-audio.mjs. Out of date: ' + bad.join(', '));
});

test('references are https links with a title', () => {
  for (const l of app.LABS_.filter(x => x.refs)) for (const r of l.refs) {
    assert.ok(Array.isArray(r) && r[0] && /^https:\/\/[^\s'"]+$/.test(r[1]), l.id + ': bad reference ' + JSON.stringify(r));
  }
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) assert.ok((app.LABS_.find(l => l.id === 'ite308-m' + n + '-lesson').refs || []).length >= 5, 'Module ' + n + ' Lesson needs references');
});

test('slides: hidden until the teacher turns them on, and the script and notes never reach students', () => {
  const teacher = {role: 'teacher'}, student = {role: 'student', subjects: ['ITE 308']};
  const on = app.slidesFrom_([['ITE 308', 1, true, '']]), off = app.slidesFrom_([['ITE 308', 1, false, '']]);
  assert.ok(app.deckFor_(teacher, 'ITE 308', 1, {}).every(s => s.notes && s.say), 'every slide has a script and tips');
  assert.throws(() => app.deckFor_(student, 'ITE 308', 1, {}), /not opened/);
  assert.throws(() => app.deckFor_(student, 'ITE 308', 1, off), /not opened/);
  assert.throws(() => app.deckFor_({role: 'student', subjects: ['ITE 400']}, 'ITE 308', 1, on), /not enrolled/);
  const deck = app.deckFor_(student, 'ITE 308', 1, on);
  assert.ok(deck.length && deck.every(s => !('notes' in s) && !('say' in s)));
  assert.ok(app.SLIDES_['ITE 308'][1][0].notes, 'the catalog itself keeps its notes');
  assert.throws(() => app.deckFor_(teacher, 'ITE 308', 14, on), /no slides/);
});

test('slides are well formed: known diagrams, valid answers, balanced marks, no graded quiz question', () => {
  const html = readFileSync(root + 'App.html', 'utf8');
  const quiz = new Set(app.LABS_.filter(l => l.component === 'quiz').flatMap(l => l.items.map(it => it.q)));
  for (const [subject, decks] of Object.entries(app.SLIDES_)) for (const [n, deck] of Object.entries(decks)) deck.forEach((s, i) => {
    const at = subject + ' M' + n + ' slide ' + (i + 1);
    assert.ok(s.h, at + ' heading');
    if (s.visual) assert.ok(html.includes("  '" + s.visual + "': {"), at + ' diagram ' + s.visual);
    if (s.k === 'ask') assert.ok(s.why && (!s.choices || s.choices[s.answer]), at + ' answer');
    assert.ok(!quiz.has(s.h), at + ' repeats a graded quiz question');
    const texts = [s.h, s.p, s.tip, s.why, ...(s.points || []), ...(s.choices || []), ...(s.table ? s.table.rows.flat() : [])].filter(Boolean);
    texts.forEach(t => {
      assert.equal((t.match(/`/g) || []).length % 2, 0, at + ': ' + t);
      assert.equal((t.match(/\*\*/g) || []).length % 2, 0, at + ': ' + t);
      assert.ok(!/\*\*`|`\*\*/.test(t), at + ': ' + t);
    });
  });
});

test('live slides: students follow the presenter, never get ahead, never get the script', () => {
  const store = {}, saved = {cu: app.currentUser_, rt: app.requireTeacher_, st: app.students_};
  app.CacheService = {getScriptCache: () => ({get: k => store[k] ?? null, put: (k, v) => { store[k] = v; }, remove: k => { delete store[k]; },
    getAll: ks => Object.fromEntries(ks.filter(k => k in store).map(k => [k, store[k]]))})};
  let uid = 0, email = 'ana@phinmaed.com', user = {role: 'student', subjects: ['ITE 308']};
  app.Utilities.getUuid = () => 'live-' + (++uid);
  app.Session.getActiveUser = () => ({getEmail: () => email});
  app.currentUser_ = () => user;
  app.requireTeacher_ = () => ({role: 'teacher'});
  app.students_ = () => [{email: 'ana@phinmaed.com', subjects: ['ITE 308']}, {email: 'ben@phinmaed.com', subjects: ['ITE 308']}];
  try {
    assert.equal(app.liveFor_(['ITE 308']).length, 0);
    const {id} = app.startLive('ITE 308', 1);
    assert.deepEqual(JSON.parse(JSON.stringify(app.liveFor_(['ITE 308', 'ITE 400']))), [{subject: 'ITE 308', id, module: 1}]);
    let r = app.followLive('ITE 308', id, 0);   // the module switch is off: following still works
    assert.equal(r.slides.length, 1, 'only the slide on screen');
    assert.equal(app.moveLive('ITE 308', 1, id, 2).joined, 1);
    r = app.followLive('ITE 308', id, 1);
    assert.equal(r.slide, 2);
    assert.equal(r.slides.length, 2, 'only the new slides');
    assert.ok(r.slides.every(s => !('say' in s) && !('notes' in s)));
    assert.ok(!r.slides.some(s => s.k === 'ask' && ('why' in s || 'answer' in s)), 'no answers to class questions');
    app.moveLive('ITE 308', 1, id, 0);
    assert.equal(app.followLive('ITE 308', id, 0).slides.length, 3, 'slides already shown stay available');
    assert.equal(app.moveLive('ITE 308', 1, 'other', 5).replaced, true);
    email = 'eve@phinmaed.com'; user = {role: 'student', subjects: ['ITE 400']};
    assert.throws(() => app.followLive('ITE 308', id, 0), /not enrolled/);
    app.endLive('ITE 308', 'other');
    assert.equal(app.liveFor_(['ITE 308']).length, 1, 'only its own presenter can end it');
    app.endLive('ITE 308', id);
    email = 'ana@phinmaed.com'; user = {role: 'student', subjects: ['ITE 308']};
    assert.equal(app.followLive('ITE 308', id, 0).ended, true);
  } finally { app.currentUser_ = saved.cu; app.requireTeacher_ = saved.rt; app.students_ = saved.st; }
});

test('Start of the Lesson (warmup) is saved as done and never graded; sessions reach the outline', () => {
  const w = app.LABS_.find(l => l.component === 'warmup');
  assert.ok(w, 'no warm-up yet');
  assert.equal(w.type, 'form');
  assert.ok(w.items.every(it => it.kind !== 'choice'), 'warm-ups are open recall, not a quiz');
  const work = app.cleanWork_(w, {answers: w.items.map(() => 'I think it saves a copy of my files somewhere safe for later')}, true);
  assert.equal(app.autoGrade_(w, work, {}), null);
  const g = app.computeGrades_([w], [{labId: w.id, open: true, due: '2026-01-01'}], [{labId: w.id, status: 'done'}], 0, 0, '2026-12-15');
  assert.equal(g.final, null);
  const out = app.courseOutline_(w.subject).modules.find(m => m.n === w.module);
  assert.ok(out.sessions.length >= 1);
  const mod = app.COURSES_[w.subject].modules.find(m => m.n === w.module);
  for (const a of mod.activities) assert.ok(out.sessions.some(se => se.n === a.session), a.id + ': every activity in a session module needs a session');
  assert.ok(mod.activities.some(a => a.component === 'reflection'), 'the Reflection revisits the warm-up answers');
});

test('an optional activity never counts in the course grade', () => {
  const opt = app.LABS_.find(l => l.optional);
  assert.ok(opt, 'no optional activity');
  const g = app.computeGrades_([opt], [{labId: opt.id, open: true, due: '2026-01-01'}], [], 0, 0, '2026-12-15');
  assert.equal(g.final, null, 'missing optional work must not count as 0');
});
