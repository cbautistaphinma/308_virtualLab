const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');

const root = __dirname + '/../apps-script/';
const app = vm.createContext({Session: {getScriptTimeZone: () => 'Asia/Manila'},
  Utilities: {formatDate: d => d.toISOString().slice(0, 10)}});
vm.runInContext(readFileSync(root + 'Code.gs', 'utf8') + '\n' + readFileSync(root + 'Labs.gs', 'utf8') +
  '\nthis.LABS_ = LABS_; this.S_ = S_; this.TABLES_ = TABLES_;', app);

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
        assert.ok(it.q && ['choice', 'text'].includes(it.kind), lab.id + ': bad item');
        if (it.kind === 'choice') assert.ok(it.choices.length >= 2);
      }
      continue;
    }
    assert.equal(lab.type, 'code');
    assert.ok(lab.reflection);
    assert.ok(lab.files.every(f => f === 'html' || f === 'css'));
    assert.ok(lab.tasks.length > 0);
    for (const task of lab.tasks) {
      assert.ok(task.checks.length > 0, lab.id + ': task without checks');
      for (const c of task.checks) {
        assert.ok(['source', 'count', 'text', 'style'].includes(c.type), 'unknown check ' + c.type);
        if (c.match != null) new RegExp(c.match, 'i');
        if (c.type !== 'source') assert.ok(c.sel, 'selector required');
      }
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
  const keys = app.setAnswerKey('ite400-day7', {1: 'C', 16: 'e', 21: 'a'});
  assert.deepEqual({...keys}, {1: 'c', 16: 'e'});
  assert.deepEqual(stored.map(r => [...r]), [['other-lab', 1, 'a'], ['ite400-day7', 1, 'c'], ['ite400-day7', 16, 'e']]);
  assert.throws(() => app.setAnswerKey('ite400-day7', {1: 'e'}), /Item 1/);
  assert.throws(() => app.setAnswerKey('ite308-sas5', {}), /Only quizzes/);
});
