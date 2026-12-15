/**
 * CITE Virtual Lab — Apps Script backend (multi-subject LMS: ITE 308, ITE 400, ...).
 * The class spreadsheet is the database. The domain-restricted deployment identifies
 * every caller; the Roster (student directory) and Teachers tabs decide access.
 */
const DOMAIN_ = 'phinmaed.com';
/** Course demo videos are published from the GitHub repo (videos/) by the Pages workflow. */
const VIDEO_BASE_ = 'https://cbautistaphinma.github.io/308_virtualLab/videos/';
const TABLES_ = {
  teachers: ['Teachers', ['Email', 'Name']],
  assignments: ['Assignments', ['Subject', 'Lab ID', 'Open', 'Due', 'Updated']],
  media: ['Lab Media', ['Lab ID', 'Video URL']],
  keys: ['Answer Keys', ['Lab ID', 'Item', 'Answer']],
  slides: ['Slides', ['Subject', 'Module', 'Students can view', 'Updated']],
  sessions: ['Sessions', ['Session ID', 'Subject', 'Code', 'Opened at', 'Closes at', 'Opened by']],
  attendance: ['Attendance', ['Key', 'Session ID', 'Subject', 'Email', 'Checked in at']],
  subs: ['Submissions', ['Key', 'Email', 'Lab ID', 'Subject', 'Status', 'HTML', 'CSS', 'Answers', 'Reflection',
    'Auto score', 'Saved at', 'Submitted at', 'Grade', 'Feedback', 'Graded at', 'Graded by']],
};
const ROSTER_ = 'Roster';
const ROSTER_HEADER_ = ['Full Name', 'PHINMA Email', 'Subject Enrollment'];
const S_ = {key: 0, email: 1, lab: 2, subject: 3, status: 4, html: 5, css: 6, answers: 7, reflection: 8, auto: 9,
  saved: 10, submitted: 11, grade: 12, feedback: 13, gradedAt: 14, gradedBy: 15};
const LIMITS_ = {html: 40000, css: 20000, answer: 4000, answers: 40000, reflection: 2000, feedback: 2000};

// ---------- Web app entry ----------

function doGet(e) {
  // the Pages wrapper opens sign-in in a pop-up with ?signin=1; after sign-in show a "done" page there, not a second lab
  if (e && e.parameter && e.parameter.signin) return signedIn_();
  const page = HtmlService.createTemplateFromFile('Index');
  let boot;
  try { boot = bootstrap_(currentUser_()); } catch (error) { boot = {error: error.message}; }
  page.boot = JSON.stringify(boot).replace(/</g, '\\u003c');
  return page.evaluate().setTitle('PHINMA Virtual Lab')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    // shown inside cbautistaphinma.github.io/308_virtualLab so that address stays in the browser
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function signedIn_() {
  const done = 'https://cbautistaphinma.github.io/308_virtualLab/signed-in.html';
  return HtmlService.createHtmlOutput(
    '<div style="font:16px system-ui,sans-serif;text-align:center;padding:48px 20px;color:#1d2433">' +
    '<div style="font-size:44px;color:#1a7f4b">&#10003;</div><h2 style="margin:8px 0">You are signed in</h2>' +
    '<p style="color:#5b6475">Your lab tab is opening now.</p>' +
    '<a href="' + done + '" target="_top" style="display:inline-block;margin-top:12px;padding:12px 22px;border-radius:10px;' +
    'background:#1d4ed8;color:#fff;text-decoration:none;font-weight:600">Close this window</a></div>')
    .setTitle('Signed in · PHINMA Virtual Lab').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include_(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

/** Run once from the Apps Script editor of the class spreadsheet. Safe to re-run. */
function setupLab() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('LAB_SHEET_ID') && Session.getActiveUser().getEmail()) {
    const email = norm_(Session.getActiveUser().getEmail());
    if (!rows_('teachers').some(r => norm_(r[0]) === email)) throw new Error('Only a teacher can re-run setup.');
  }
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error('Open Apps Script from the class spreadsheet (Extensions → Apps Script).');
  const roster = book.getSheetByName(ROSTER_) || book.insertSheet(ROSTER_);
  if (!roster.getLastRow()) roster.getRange(1, 1, 1, 3).setValues([ROSTER_HEADER_]).setFontWeight('bold');
  Object.keys(TABLES_).forEach(key => {
    const [name, header] = TABLES_[key];
    const sheet = book.getSheetByName(name) || book.insertSheet(name);
    if (!sheet.getLastRow()) {
      sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    checkHeader_(sheet, header);
  });
  props.setProperty('LAB_SHEET_ID', book.getId());
  // The person running setup becomes the first teacher automatically.
  const teachers = book.getSheetByName(TABLES_.teachers[0]);
  const me = norm_(Session.getEffectiveUser().getEmail());
  const listed = teachers.getLastRow() > 1 ? teachers.getRange(2, 1, teachers.getLastRow() - 1, 1).getValues() : [];
  if (me && !listed.some(r => norm_(r[0]) === me)) teachers.appendRow([me, 'Instructor']);
  let count = 0;
  try { count = parseRoster_(roster.getDataRange().getValues()).length; } catch (e) { /* empty roster */ }
  const msg = 'Ready. Teacher: ' + me + '. Students in Roster: ' + count + '.' +
    (count ? '' : ' Paste your student directory into the Roster tab.');
  console.log(msg);
  return msg;
}

// ---------- Sheet helpers ----------

// One spreadsheet handle and one header check per tab per request: each Sheets call is a round trip.
let BOOK_ = null;
const SHEETS_ = {};
function book_() {
  if (BOOK_) return BOOK_;
  const id = PropertiesService.getScriptProperties().getProperty('LAB_SHEET_ID');
  if (!id) throw new Error('The lab is not set up yet. Ask your instructor to run setupLab.');
  return (BOOK_ = SpreadsheetApp.openById(id));
}

function sheet_(key) {
  if (SHEETS_[key]) return SHEETS_[key];
  const [name, header] = TABLES_[key];
  const book = book_();
  let sheet = book.getSheetByName(name);
  if (!sheet) { // tabs added in later versions are created on first use
    sheet = book.insertSheet(name);
    sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  checkHeader_(sheet, header);
  return (SHEETS_[key] = sheet);
}

function checkHeader_(sheet, header) {
  const found = sheet.getRange(1, 1, 1, header.length).getValues()[0];
  header.forEach((name, i) => {
    if (norm_(found[i]) !== norm_(name)) {
      throw new Error('Tab "' + sheet.getName() + '" column ' + (i + 1) + ' must be "' + name + '".');
    }
  });
}

function rows_(key) {
  const sheet = sheet_(key);
  const last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, TABLES_[key][1].length).getValues()
    .filter(r => String(r[0]).trim() !== '');
}

function norm_(value) { return String(value == null ? '' : value).trim().toLowerCase(); }

/** Stops spreadsheet formula injection: text starting with = + - @ is stored literally. */
function guard_(value) {
  return typeof value === 'string' && /^[=+\-@]/.test(value) ? "'" + value : value;
}

function isDate_(value) { return Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value); }

function iso_(value) { return isDate_(value) ? value.toISOString() : (value || ''); }

function dateKey_(value) {
  if (isDate_(value)) return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const text = String(value || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : '';
}

function isLate_(submittedAt, due) {
  const dueKey = dateKey_(due);
  return Boolean(submittedAt && dueKey && dateKey_(submittedAt) > dueKey);
}

// ---------- Roster (student directory) ----------

/** "Both (ITE 400 & ITE 308)" → ['ITE 400', 'ITE 308']. Any CODE 123 pattern works. */
function parseSubjects_(text) {
  const out = [];
  String(text || '').replace(/\b([A-Za-z]{2,6})\s*-?\s*(\d{3}[A-Za-z]?)\b/g, (m, a, b) => {
    const code = a.toUpperCase() + ' ' + b.toUpperCase();
    if (out.indexOf(code) < 0) out.push(code);
    return m;
  });
  return out;
}

/** Reads the directory as pasted: optional title rows, then a header row with Name / Email / Subject columns. */
function parseRoster_(values) {
  const headerAt = values.slice(0, 6).findIndex(r => r.some(c => /e-?mail/i.test(String(c))));
  if (headerAt < 0) throw new Error('Roster tab needs a header row with "PHINMA Email" (also Full Name, Subject Enrollment).');
  const header = values[headerAt].map(c => String(c));
  const col = re => header.findIndex(c => re.test(c));
  const email = col(/e-?mail/i), name = col(/name/i), subject = col(/subject|enrol/i);
  if (name < 0 || subject < 0) throw new Error('Roster header must include Full Name and Subject Enrollment columns.');
  return values.slice(headerAt + 1).map(r => ({
    email: norm_(r[email]), name: String(r[name] || '').replace(/\s+/g, ' ').replace(/,(?=\S)/, ', ').trim(),
    subjects: parseSubjects_(r[subject]),
  })).filter(s => s.email);
}

function students_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('roster:v1');
  if (hit) return JSON.parse(hit);
  const sheet = book_().getSheetByName(ROSTER_);
  if (!sheet) throw new Error('Missing "Roster" tab. Paste the student directory into a tab named Roster.');
  const list = parseRoster_(sheet.getDataRange().getValues());
  const text = JSON.stringify(list);
  if (text.length < 90000) cache.put('roster:v1', text, 60);
  return list;
}

/** Teacher: re-read the Roster tab now instead of waiting for the 1-minute cache. */
function reloadRoster() {
  requireTeacher_();
  CacheService.getScriptCache().remove('roster:v1');
  return getBootstrap();
}

// ---------- Identity ----------

// Who is calling is looked up once per 2 minutes, not on every click (it reads the Teachers and Roster tabs).
let USER_ = null;
function currentUser_() {
  if (USER_) return USER_;
  const email = norm_(Session.getActiveUser().getEmail());
  const cache = CacheService.getScriptCache(), key = 'user:v1:' + email;
  const hit = email && cache.get(key);
  if (hit) return (USER_ = JSON.parse(hit));
  USER_ = resolveUser_(email, rows_('teachers'), students_());
  cache.put(key, JSON.stringify(USER_), 120);
  return USER_;
}

function resolveUser_(email, teachers, students) {
  if (!email) throw new Error('Sign in with your @' + DOMAIN_ + ' Google account, then reload this page.');
  if (!email.endsWith('@' + DOMAIN_)) {
    throw new Error('Use your @' + DOMAIN_ + ' account. You are signed in as ' + email + '.');
  }
  const teacher = teachers.find(r => norm_(r[0]) === email);
  if (teacher) return {email, role: 'teacher', name: String(teacher[1] || email).trim()};
  const s = students.find(x => x.email === email);
  if (!s) throw new Error('You are not on the class list (' + email + '). Ask your instructor to add you.');
  if (!s.subjects.length) throw new Error('Your subject enrollment is blank. Ask your instructor to update the class list.');
  return {email, role: 'student', name: s.name, subjects: s.subjects};
}

function requireTeacher_() {
  const user = currentUser_();
  if (user.role !== 'teacher') throw new Error('Teacher access only.');
  return user;
}

function requireStudent_() {
  const user = currentUser_();
  if (user.role !== 'student') throw new Error('Teachers can preview labs but not submit.');
  return user;
}

// ---------- Labs, assignments, media, keys ----------

function labById_(labId) {
  const lab = LABS_.find(l => l.id === labId);
  if (!lab) throw new Error('Unknown lab.');
  return lab;
}

function labSummary_(lab) {
  return {id: lab.id, subject: lab.subject, tag: lab.tag, type: lab.type, title: lab.title, subtitle: lab.subtitle,
    module: lab.module, component: lab.component, video: lab.video || '', session: lab.session || 0, optional: Boolean(lab.optional),
    hasKey: lab.type === 'form' && lab.items.some(it => it.kind === 'choice'),
    choices: lab.type === 'form' ? lab.items.filter(it => it.kind === 'choice').length : 0};
}

function courseOutline_(subject) {
  const course = COURSES_[subject];
  if (!course) return {subject, title: subject, modules: []};
  return {subject, title: course.title, modules: course.modules.map(m => ({n: m.n, title: m.title,
    objectives: m.objectives, sessions: m.sessions || [], activities: m.activities.map(a => a.id), slides: deck_(subject, m.n).length}))};
}

// ---------- Teaching slides (Slides.gs): off for students until the teacher turns them on ----------

function deck_(subject, moduleNo) { return (SLIDES_[subject] || {})[moduleNo] || []; }

/** {'ITE 308|1': true} for decks students may open. No row, or no Slides tab yet, means off. */
function slidesFrom_(rows) {
  const on = {};
  rows.forEach(r => { on[String(r[0]).trim() + '|' + Number(r[1])] = r[2] === true || norm_(r[2]) === 'true' || norm_(r[2]) === 'yes'; });
  return on;
}

function slidesOn_() { return book_().getSheetByName(TABLES_.slides[0]) ? slidesFrom_(rows_('slides')) : {}; }

/** The deck this user may see: teachers get everything; students only a deck that is on, without the script and notes. */
function deckFor_(user, subject, moduleNo, on) {
  const deck = deck_(subject, moduleNo);
  if (!deck.length) throw new Error('This module has no slides yet.');
  if (user.role === 'teacher') return deck;
  if (user.subjects.indexOf(subject) < 0) throw new Error('You are not enrolled in ' + subject + '.');
  if (!on[subject + '|' + moduleNo]) throw new Error('Your instructor has not opened these slides.');
  return deck.map(forStudents_);
}

function forStudents_(slide) { const copy = Object.assign({}, slide); delete copy.notes; delete copy.say; return copy; }

// ---------- Live presentation: students who join follow the teacher's slide ----------
// State lives in the script cache ('live:<subject>'), refreshed by the presenter's heartbeat. If the presenter's browser
// disappears, the presentation ends by itself after LIVE_TTL_ seconds. `max` = furthest slide shown: students never get more.
const LIVE_TTL_ = 180;

function liveGet_(subject) {
  const raw = CacheService.getScriptCache().get('live:' + subject);
  return raw ? JSON.parse(raw) : null;
}
function livePut_(subject, live) { CacheService.getScriptCache().put('live:' + subject, JSON.stringify(live), LIVE_TTL_); }

/** What the Join banner needs, for each of the student's subjects. */
function liveFor_(subjects) {
  return subjects.map(subject => {
    const live = liveGet_(subject);
    return live && {subject, id: live.id, module: live.module};
  }).filter(Boolean);
}

function startLive(subject, moduleNo) {
  requireTeacher_();
  subject = String(subject); moduleNo = Number(moduleNo);
  if (!deck_(subject, moduleNo).length) throw new Error('This module has no slides yet.');
  const live = {id: Utilities.getUuid(), module: moduleNo, slide: 0, max: 0};
  livePut_(subject, live);
  return {id: live.id, joined: 0};
}

/** Presenter: slide changes and heartbeat. Returns how many students are following. */
function moveLive(subject, moduleNo, id, slide) {
  requireTeacher_();
  subject = String(subject); moduleNo = Number(moduleNo); id = String(id);
  const size = deck_(subject, moduleNo).length;
  if (!size) throw new Error('This module has no slides yet.');
  const now = liveGet_(subject);
  if (now && now.id !== id) return {replaced: true};   // someone started another presentation
  slide = Math.max(0, Math.min(size - 1, Math.floor(Number(slide)) || 0));
  livePut_(subject, {id, module: moduleNo, slide, max: Math.max(slide, now ? now.max : 0)});
  const keys = students_().filter(s => s.subjects.indexOf(subject) >= 0).map(s => 'follow:' + subject + ':' + s.email);
  const passes = keys.length ? CacheService.getScriptCache().getAll(keys) : {};
  return {joined: Object.keys(passes).filter(k => passes[k] === id).length};
}

function endLive(subject, id) {
  requireTeacher_();
  const now = liveGet_(String(subject));
  if (now && now.id === String(id)) CacheService.getScriptCache().remove('live:' + subject);
  return null;
}

/**
 * Student: called every few seconds while following. `have` = slides already received; only new ones are sent, never past `max`.
 * Enrollment is checked on joining; after that a short-lived pass in the cache avoids reading the sheet on every call.
 */
function followLive(subject, id, have) {
  subject = String(subject); id = String(id);
  const cache = CacheService.getScriptCache();
  const key = 'follow:' + subject + ':' + norm_(Session.getActiveUser().getEmail());
  if (cache.get(key) !== id) {
    const user = currentUser_();
    if (user.role !== 'teacher' && user.subjects.indexOf(subject) < 0) throw new Error('You are not enrolled in ' + subject + '.');
  }
  const live = liveGet_(subject);
  if (!live || live.id !== id) { cache.remove(key); return {ended: true}; }
  cache.put(key, id, 45);
  const deck = deck_(subject, live.module);
  // the class question stays open: the teacher gives the answer
  const slides = deck.slice(Math.max(0, Math.floor(Number(have)) || 0), live.max + 1).map(forStudents_)
    .map(s => { if (s.k === 'ask') { delete s.why; delete s.answer; } return s; });
  return {module: live.module, slide: live.slide, total: deck.length, slides};
}

function getSlides(subject, moduleNo) {
  const user = currentUser_();
  subject = String(subject); moduleNo = Number(moduleNo);
  return deckFor_(user, subject, moduleNo, user.role === 'teacher' ? {} : slidesOn_());
}

/** Teacher: show or hide one module's slides in the student view. */
function setSlides(subject, moduleNo, on) {
  requireTeacher_();
  subject = String(subject); moduleNo = Number(moduleNo);
  if (!deck_(subject, moduleNo).length) throw new Error('This module has no slides yet.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = sheet_('slides');
    const last = sheet.getLastRow();
    const keys = last > 1 ? sheet.getRange(2, 1, last - 1, 2).getValues().map(r => String(r[0]).trim() + '|' + Number(r[1])) : [];
    const i = keys.indexOf(subject + '|' + moduleNo);
    sheet.getRange(i >= 0 ? i + 2 : last + 1, 1, 1, 4).setValues([[subject, moduleNo, on === true, new Date()]]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return slidesOn_();
}

function assignmentsFrom_(rows) {
  const list = rows.map(r => ({subject: String(r[0]).trim(), labId: String(r[1]).trim(),
    open: r[2] === true || norm_(r[2]) === 'true' || norm_(r[2]) === 'yes', due: dateKey_(r[3])}));
  return withLessons_(list);
}

/** A module's Lesson is open whenever any activity in that module is open, unless the teacher set it explicitly. */
function withLessons_(list) {
  LABS_.filter(l => l.component === 'lesson' && !list.some(a => a.labId === l.id)).forEach(l => {
    const open = LABS_.some(o => o.subject === l.subject && o.module === l.module && o.id !== l.id &&
      list.some(a => a.labId === o.id && a.open));
    if (open) list.push({subject: l.subject, labId: l.id, open: true, due: '', auto: true});
  });
  return list;
}

function assignment_(labId) {
  return assignmentsFrom_(rows_('assignments')).find(a => a.labId === labId) || null;
}

function videoFor_(labId) {
  const row = rows_('media').find(r => String(r[0]).trim() === labId);
  if (row && String(row[1]).trim()) return String(row[1]);
  const lab = LABS_.find(l => l.id === labId);
  return lab && lab.video ? VIDEO_BASE_ + lab.video : '';
}

function embedUrl_(url) {
  url = String(url || '').trim();
  if (!url) return '';
  let m = url.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{20,})/);
  if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
  m = url.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return 'https://www.youtube.com/embed/' + m[1];
  throw new Error('Paste a Google Drive or YouTube link.');
}

/** Answer Keys tab: Lab ID | Item (1-based) | Answer (a/b/c/d for choice items). */
function keysFor_(labId) {
  const keys = {};
  rows_('keys').filter(r => String(r[0]).trim() === labId).forEach(r => { keys[Number(r[1])] = norm_(r[2]); });
  return keys;
}

/** Scores choice items against the key. marks[i]: true/false, or null when not auto-gradable. */
function scoreForm_(lab, answers, keys) {
  let total = 0, right = 0;
  const marks = lab.items.map((item, i) => {
    const key = keys[i + 1];
    if (item.kind !== 'choice' || !key) return null;
    total++;
    const ok = answers[i] != null && String.fromCharCode(97 + Number(answers[i])) === key;
    if (ok) right++;
    return ok;
  });
  return {marks, right, total, auto: total ? Math.round(right / total * 100) : ''};
}

// ---------- Auto-grading on submit ----------
const MIN_WORDS_ = 30;
const words_ = text => (String(text || '').match(/\S+/g) || []).length;
const plain_ = text => String(text || '').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Words a written answer needs: item.min, else 30 for long answers and reflections, 1 for pastes and short answers. */
function minWords_(item, reflectionLab) {
  if (item.min != null) return item.min;
  if (/^paste\b/i.test(item.q)) return 1;
  return reflectionLab || (item.lines || 0) >= 4 ? MIN_WORDS_ : 1;
}

/** Complete = enough words once any copy of the question itself is removed. */
function complete_(answer, prompt, need) {
  let text = plain_(answer);
  const q = plain_(prompt);
  if (q) text = text.split(q).join(' ');
  return words_(text) >= Math.max(1, need);
}

/** Grade for a submission, or null when it cannot be graded yet (quiz key missing, no auto score). */
function autoGrade_(lab, work, keys) {
  if (lab.component === 'warmup') return null;   // Start of the Lesson: recall and predict, never graded
  let got = 0, max = 0, written = 0, done = 0;
  const notes = [];
  const reflectionLab = lab.component === 'reflection';
  if (lab.type === 'form') {
    const answers = parseAnswers_(work.answers);
    const choices = lab.items.filter(item => item.kind === 'choice').length;
    const score = scoreForm_(lab, answers, keys || {});
    if (score.total < choices) return null;
    got += score.right; max += score.total;
    if (choices) notes.push(score.right + ' of ' + choices + ' multiple-choice items correct');
    lab.items.forEach((item, i) => {
      if (item.kind === 'choice') return;
      written++; max++;
      if (complete_(answers[i], item.q, item.kind === 'url' ? 1 : minWords_(item, reflectionLab))) { got++; done++; }
    });
  } else {
    const auto = Number(work.auto);
    if (work.auto === '' || work.auto == null || !Number.isFinite(auto)) return null;
    const n = (lab.tasks || []).length || 1;
    got += n * auto / 100; max += n;
    notes.push(Math.round(n * auto / 100) + ' of ' + n + ' tasks passed');
  }
  if (lab.reflection) {
    written++; max++;
    if (complete_(work.reflection, lab.reflection, MIN_WORDS_)) { got++; done++; }
  }
  if (written) notes.push(done + ' of ' + written + ' written answers complete (longer answers need at least ' + MIN_WORDS_ + ' words)');
  if (!max) return null;
  return {grade: Math.round(got / max * 100), spot: written > 0,
    feedback: 'Auto-graded: ' + notes.join('; ') + '. Your instructor may review and adjust this grade.'};
}

function applyGrade_(row, graded, when) {
  row[S_.status] = 'graded';
  row[S_.grade] = graded.grade;
  row[S_.feedback] = graded.feedback;
  row[S_.gradedAt] = when;
  row[S_.gradedBy] = 'auto';
}

/** Grade submissions still waiting (key added later, or submitted before auto-grading). Only one lab when given. */
function gradeWaiting_(lab) {
  const sheet = sheet_('subs');
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const width = TABLES_.subs[1].length;
  const rows = sheet.getRange(2, 1, last - 1, width).getValues();
  const keyRows = rows_('keys');
  const keyCache = {};
  const keysOf = id => keyCache[id] || (keyCache[id] = (() => {
    const k = {};
    keyRows.filter(r => String(r[0]).trim() === id).forEach(r => { k[Number(r[1])] = norm_(r[2]); });
    return k;
  })());
  const now = new Date();
  let count = 0;
  rows.forEach((row, i) => {
    if (row[S_.status] !== 'submitted' || (lab && row[S_.lab] !== lab.id)) return;
    let one;
    try { one = lab || labById_(row[S_.lab]); } catch (e) { return; }
    const keys = keysOf(one.id);
    const work = {answers: row[S_.answers], reflection: row[S_.reflection], auto: row[S_.auto]};
    if (one.type === 'form') row[S_.auto] = scoreForm_(one, parseAnswers_(work.answers), keys).auto;
    const graded = autoGrade_(one, work, keys);
    if (!graded) return;
    applyGrade_(row, graded, now);
    writeRow_(sheet, i + 2, row);
    count++;
  });
  return count;
}

/** Teacher answer-key editor: {itemNumber: 'a'..} for the lab's choice items. */
/** How many answers are set per lab (counts only; the answers stay on the server). */
function keyCounts_() {
  const counts = {};
  rows_('keys').forEach(r => { const id = String(r[0]).trim(); if (id && String(r[2]).trim()) counts[id] = (counts[id] || 0) + 1; });
  return counts;
}

function getAnswerKey(labId) {
  requireTeacher_();
  labById_(labId);
  return keysFor_(labId);
}

function setAnswerKey(labId, keys) {
  requireTeacher_();
  const lab = labById_(labId);
  if (lab.type !== 'form') throw new Error('Only quizzes have answer keys.');
  keys = keys || {};
  const rows = [];
  lab.items.forEach((item, i) => {
    const value = norm_(keys[i + 1]);
    if (!value || item.kind !== 'choice') return;
    if (!/^[a-z]$/.test(value) || value.charCodeAt(0) - 97 >= item.choices.length) {
      throw new Error('Item ' + (i + 1) + ': pick one of the listed letters.');
    }
    rows.push([labId, i + 1, value]);
  });
  const sheet = sheet_('keys');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const last = sheet.getLastRow();
    const kept = last > 1 ? sheet.getRange(2, 1, last - 1, 3).getValues()
      .filter(r => String(r[0]).trim() && String(r[0]).trim() !== labId) : [];
    const all = kept.concat(rows);
    if (last > 1) sheet.getRange(2, 1, last - 1, 3).clearContent();
    if (all.length) sheet.getRange(2, 1, all.length, 3).setValues(all);
  } finally {
    lock.releaseLock();
  }
  const graded = gradeWaiting_(lab);
  return {keys: keysFor_(labId), graded};
}

// ---------- Submissions ----------

/** Answers cell: an array for form labs, {js} for code labs with a script.js file. */
function parseAnswers_(text) {
  try { const a = JSON.parse(text || '[]'); return a && typeof a === 'object' ? a : []; } catch (e) { return []; }
}

function subFrom_(row) {
  return {email: row[S_.email], labId: row[S_.lab], subject: row[S_.subject], status: row[S_.status] || 'draft',
    html: row[S_.html], css: row[S_.css], answers: parseAnswers_(row[S_.answers]),
    js: (parseAnswers_(row[S_.answers]) || {}).js || '', reflection: row[S_.reflection],
    auto: row[S_.auto] === '' ? null : Number(row[S_.auto]), savedAt: iso_(row[S_.saved]),
    submittedAt: iso_(row[S_.submitted]), grade: row[S_.grade] === '' ? null : Number(row[S_.grade]),
    feedback: row[S_.feedback], gradedAt: iso_(row[S_.gradedAt]), autoGraded: row[S_.gradedBy] === 'auto'};
}

/** Summary rows without the large work cells. */
function subSummaries_() {
  const sheet = sheet_('subs');
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const head = sheet.getRange(2, 1, last - 1, 5).getValues();
  const tail = sheet.getRange(2, S_.auto + 1, last - 1, 7).getValues();
  return head.map((r, i) => {
    const sub = subFrom_(r.concat(['', '', '', '']).concat(tail[i]));
    delete sub.html; delete sub.css; delete sub.answers; delete sub.reflection;
    return sub;
  }).filter(s => s.email);
}

function findSub_(email, labId) {
  const sheet = sheet_('subs');
  const last = sheet.getLastRow();
  if (last < 2) return null;
  const cell = sheet.getRange(2, 1, last - 1, 1).createTextFinder(email + '|' + labId)
    .matchEntireCell(true).findNext();
  if (!cell) return null;
  const index = cell.getRow();
  const row = sheet.getRange(index, 1, 1, TABLES_.subs[1].length).getValues()[0];
  return {sheet, index, row, sub: subFrom_(row)};
}

function canEdit_(assignment, sub) {
  return Boolean(assignment && assignment.open && (!sub || sub.status === 'draft' || sub.status === 'returned'));
}

function cleanWork_(lab, data, submit) {
  data = data || {};
  const text = (value, limit, label) => {
    value = value == null ? '' : value;
    if (typeof value !== 'string' || value.length > limit) throw new Error('Check ' + label + ' (max ' + limit + ' characters).');
    return value;
  };
  const work = {html: '', css: '', answers: '', reflection: text(data.reflection, LIMITS_.reflection, 'the reflection'), auto: ''};
  if (lab.type === 'reading') return work;   // a Lesson: ungraded, submitting only marks it as read
  if (lab.type === 'form') {
    const answers = Array.isArray(data.answers) ? data.answers : [];
    const clean = lab.items.map((item, i) => {
      const a = answers[i];
      if (item.kind === 'choice') {
        return Number.isInteger(a) && a >= 0 && a < item.choices.length ? a : null;
      }
      const value = text(a, LIMITS_.answer, 'answer ' + (i + 1)).trim();
      if (item.kind === 'url' && value && !/^https:\/\/[^\s<>"]+$/.test(value)) {
        throw new Error('Item ' + (i + 1) + ': paste a full link starting with https://');
      }
      return value;
    });
    work.answers = JSON.stringify(clean);
    if (work.answers.length > LIMITS_.answers) throw new Error('Your answers are too long.');
    if (submit && clean.every(a => a == null || a === '')) throw new Error('Answer at least one item before submitting.');
  } else {
    work.html = text(data.html, LIMITS_.html, 'the HTML');
    work.css = text(data.css, LIMITS_.css, 'the CSS');
    if ((lab.files || []).indexOf('js') >= 0) work.answers = JSON.stringify({js: text(data.js, LIMITS_.html, 'the JavaScript')});
    const auto = Number(data.auto);
    work.auto = Number.isFinite(auto) ? Math.max(0, Math.min(100, Math.round(auto))) : '';
    if (submit && lab.server ? !String(data.js || '').trim() : submit && !work.html.trim()) throw new Error(lab.server ? 'Your server.js is empty.' : 'Your HTML is empty.');
  }
  if (submit && lab.reflection && !work.reflection.trim()) throw new Error('Answer the reflection question before submitting.');
  return work;
}

function writeRow_(sheet, index, row) {
  sheet.getRange(index, 1, 1, row.length).setValues([row.map(guard_)]);
}

function saveWork_(labId, data, submit) {
  const user = requireStudent_();
  const lab = labById_(labId);
  if (user.subjects.indexOf(lab.subject) < 0) throw new Error('You are not enrolled in ' + lab.subject + '.');
  const work = cleanWork_(lab, data, submit);
  const keys = submit && lab.type === 'form' ? keysFor_(labId) : {};
  if (submit && lab.type === 'form') work.auto = scoreForm_(lab, JSON.parse(work.answers), keys).auto;
  const graded = submit ? autoGrade_(lab, work, keys) : null;
  const assignment = assignment_(labId);
  const apply = found => {
    const sub = found && found.sub;
    if (!canEdit_(assignment, sub)) {
      throw new Error(sub && sub.status === 'done' ? 'Already done. You will see these answers again in the Reflection.' : sub && sub.status === 'submitted' ? 'Already submitted. Wait for your instructor to grade or return it.'
        : sub && sub.status === 'graded' ? 'This lab is already graded.' : 'This lab is closed.');
    }
    const now = new Date();
    const row = found ? found.row.slice() : TABLES_.subs[1].map(() => '');
    row[S_.key] = user.email + '|' + labId; row[S_.email] = user.email; row[S_.lab] = labId; row[S_.subject] = lab.subject;
    if (!row[S_.status]) row[S_.status] = 'draft';
    ['html', 'css', 'answers', 'reflection', 'auto'].forEach(k => { row[S_[k]] = work[k]; });
    row[S_.saved] = now;
    if (submit) { row[S_.status] = lab.type === 'reading' ? 'read' : lab.component === 'warmup' ? 'done' : 'submitted'; row[S_.submitted] = now; }
    if (graded) applyGrade_(row, graded, now);
    return row;
  };
  let found = findSub_(user.email, labId);
  let row;
  if (found) {
    row = apply(found);
    writeRow_(found.sheet, found.index, row);
  } else {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      found = findSub_(user.email, labId);
      row = apply(found);
      const sheet = found ? found.sheet : sheet_('subs');
      writeRow_(sheet, found ? found.index : sheet.getLastRow() + 1, row);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
  }
  const sub = subFrom_(row);
  return {status: sub.status, grade: sub.grade, savedAt: sub.savedAt, submittedAt: sub.submittedAt,
    late: isLate_(row[S_.submitted], assignment && assignment.due)};
}

// ---------- Student + shared API (google.script.run) ----------

function bootstrap_(user) {
  if (user.role === 'teacher') return teacherBoot_(user);
  const assignments = assignmentsFrom_(rows_('assignments'));
  const mine = subSummaries_().filter(s => norm_(s.email) === user.email);
  const labs = LABS_.filter(lab => user.subjects.indexOf(lab.subject) >= 0).map(lab => {
    const assignment = assignments.find(a => a.labId === lab.id) || null;
    const sub = mine.find(s => s.labId === lab.id) || null;
    if (!(assignment && assignment.open) && !sub) return null;
    if (sub && sub.status !== 'graded') sub.grade = null;
    return Object.assign(labSummary_(lab), {assignment, sub,
      late: Boolean(sub && isLate_(sub.submittedAt && new Date(sub.submittedAt), assignment && assignment.due))});
  }).filter(Boolean);
  const sessions = sessionsFrom_(rows_('sessions'));
  const attendance = rows_('attendance').filter(r => norm_(r[3]) === user.email);
  const today = dateKey_(new Date());
  const grades = {};
  const slidesOn = slidesOn_();
  const courses = user.subjects.map(subject => {
    const held = sessions.filter(x => x.subject === subject).length;
    const attended = attendance.filter(r => String(r[2]) === subject).length;
    grades[subject] = computeGrades_(LABS_.filter(l => l.subject === subject), assignments, mine, held, attended, today);
    const outline = courseOutline_(subject);
    outline.modules.forEach(m => { if (!slidesOn[subject + '|' + m.n]) m.slides = 0; });   // students see only decks that are on
    return outline;
  });
  return {user, labs, courses, grades, checkin: pendingCheckins_(user, sessions, attendance), live: liveFor_(user.subjects), weights: WEIGHTS_,
    componentNames: COMPONENTS_, passing: PASSING_};
}

function getBootstrap() { return bootstrap_(currentUser_()); }

/** Teacher only: the student screens for one subject, as a student with no work yet. The client saves nothing. */
function getStudentView(subject) {
  const user = currentUser_();
  if (user.role !== 'teacher') throw new Error('Only instructors can open the student view.');
  const view = bootstrap_({email: 'student-view@preview', role: 'student', name: 'Student view', subjects: [String(subject)], preview: true});
  view.checkin = [];
  return view;
}

function openLab(labId) {
  const user = currentUser_();
  const lab = labById_(labId);
  const video = videoFor_(labId);
  if (user.role === 'teacher') return {lab, video, sub: null, editable: true, preview: true};
  if (user.subjects.indexOf(lab.subject) < 0) throw new Error('You are not enrolled in ' + lab.subject + '.');
  const assignment = assignment_(labId);
  const found = findSub_(user.email, labId);
  const sub = found ? found.sub : null;
  if (!(assignment && assignment.open) && !sub) throw new Error('This lab is not open yet.');
  let marks = null;
  if (sub && sub.status === 'graded' && lab.type === 'form') marks = scoreForm_(lab, sub.answers, keysFor_(labId)).marks;
  if (sub && sub.status !== 'graded') sub.grade = null;
  return {lab, video, assignment, sub, marks, editable: canEdit_(assignment, sub), preview: false};
}

function saveDraft(labId, data) { return saveWork_(labId, data, false); }

function submitLab(labId, data) { return saveWork_(labId, data, true); }

// ---------- Teacher API ----------

function subjectList_(students) {
  const counts = {};
  LABS_.forEach(l => { counts[l.subject] = 0; });
  students.forEach(s => s.subjects.forEach(code => { counts[code] = (counts[code] || 0) + 1; }));
  return Object.keys(counts).sort().map(name => ({name, count: counts[name]}));
}

function teacherBoot_(user) {
  const cache = CacheService.getScriptCache();
  if (!cache.get('graded-waiting')) {
    try { gradeWaiting_(null); cache.put('graded-waiting', '1', 300); } catch (e) { /* never block the teacher page */ }
  }
  const media = {};
  rows_('media').forEach(r => { media[String(r[0]).trim()] = String(r[1]); });
  return {user, labs: LABS_.map(labSummary_), subjects: subjectList_(students_()),
    courses: Object.keys(COURSES_).map(courseOutline_), weights: WEIGHTS_, componentNames: COMPONENTS_, passing: PASSING_,
    assignments: assignmentsFrom_(rows_('assignments')), media, keyCounts: keyCounts_(),
    slidesOn: slidesOn_(), sheetUrl: book_().getUrl()};
}

function teacherOverview(labId) {
  requireTeacher_();
  const lab = labById_(labId);
  const assignment = assignment_(labId);
  const subs = subSummaries_().filter(s => s.labId === labId);
  const students = students_().filter(s => s.subjects.indexOf(lab.subject) >= 0).map(s => {
    const sub = subs.find(x => norm_(x.email) === s.email) || null;
    return {email: s.email, name: s.name, status: sub ? sub.status : 'none', auto: sub ? sub.auto : null,
      savedAt: sub ? sub.savedAt : '', submittedAt: sub ? sub.submittedAt : '', grade: sub ? sub.grade : null,
      autoGraded: Boolean(sub && sub.autoGraded),
      late: Boolean(sub && isLate_(sub.submittedAt && new Date(sub.submittedAt), assignment && assignment.due))};
  }).sort((a, b) => a.name.localeCompare(b.name));
  return {assignment, students};
}

function getSubmission(email, labId) {
  requireTeacher_();
  const lab = labById_(labId);
  const found = findSub_(norm_(email), labId);
  if (!found) throw new Error('No work saved yet for this student.');
  const keys = lab.type === 'form' ? keysFor_(labId) : {};
  const score = lab.type === 'form' ? scoreForm_(lab, found.sub.answers, keys) : null;
  return {lab, sub: found.sub, keys, score};
}

function gradeSubmission(email, labId, form) {
  const teacher = requireTeacher_();
  labById_(labId);
  form = form || {};
  const found = findSub_(norm_(email), labId);
  if (!found) throw new Error('No work saved yet for this student.');
  const feedback = String(form.feedback || '');
  if (feedback.length > LIMITS_.feedback) throw new Error('Feedback is too long.');
  const row = found.row.slice();
  if (form.action === 'return') {
    if (!feedback.trim()) throw new Error('Write feedback so the student knows what to revise.');
    row[S_.status] = 'returned';
    row[S_.grade] = '';
  } else {
    const grade = Number(form.grade);
    if (String(form.grade).trim() === '' || !Number.isFinite(grade) || grade < 0 || grade > 100) {
      throw new Error('Grade must be a number from 0 to 100.');
    }
    row[S_.status] = 'graded';
    row[S_.grade] = grade;
  }
  row[S_.feedback] = feedback;
  row[S_.gradedAt] = new Date();
  row[S_.gradedBy] = teacher.email;
  writeRow_(found.sheet, found.index, row);
  return subFrom_(row);
}

function setAssignment(labId, open, due) {
  requireTeacher_();
  const lab = labById_(labId);
  due = String(due || '').trim();
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new Error('Due date must be YYYY-MM-DD.');
  const sheet = sheet_('assignments');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 2, last - 1, 1).getValues().map(r => String(r[0]).trim()) : [];
    const i = ids.indexOf(labId);
    const index = i >= 0 ? i + 2 : last + 1;
    sheet.getRange(index, 1, 1, 5).setValues([[lab.subject, labId, Boolean(open), due, new Date()]]);
    sheet.getRange(index, 4).setNumberFormat('yyyy-mm-dd');
  } finally {
    lock.releaseLock();
  }
  return assignmentsFrom_(rows_('assignments'));
}

function setLabVideo(labId, url) {
  requireTeacher_();
  labById_(labId);
  const embed = embedUrl_(url);
  const sheet = sheet_('media');
  const last = sheet.getLastRow();
  const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]).trim()) : [];
  const i = ids.indexOf(labId);
  sheet.getRange(i >= 0 ? i + 2 : last + 1, 1, 1, 2).setValues([[labId, embed]]);
  return embed;
}

// ---------- Grading (syllabus weights) ----------

function round1_(x) { return x == null ? null : Math.round(x * 10) / 10; }

function weighted_(scores, keys) {
  let sum = 0, weight = 0;
  keys.forEach(k => { if (scores[k] != null) { sum += WEIGHTS_[k] * scores[k]; weight += WEIGHTS_[k]; } });
  return weight ? round1_(sum / weight) : null;
}

/**
 * Cumulative grade for one student in one subject.
 * An activity counts once it has been assigned: graded work counts its grade; work that is missing after the
 * due date (or after the activity was closed) counts 0; submitted/returned work waiting for grading is left out.
 */
function computeGrades_(labs, assignments, subs, held, attended, todayKey) {
  const comps = {};
  ['practice', 'reflection', 'quiz', 'project'].forEach(c => {
    const scores = [];
    labs.filter(l => l.component === c && !l.optional).forEach(l => {
      const a = assignments.find(x => x.labId === l.id);
      if (!a) return;
      const s = subs.find(x => x.labId === l.id);
      if (s && s.status === 'graded' && s.grade != null) scores.push(Number(s.grade));
      else if (s && (s.status === 'submitted' || s.status === 'returned')) return;
      else if (!a.open || (a.due && a.due < todayKey)) scores.push(0);
    });
    comps[c] = scores.length ? round1_(scores.reduce((x, y) => x + y, 0) / scores.length) : null;
  });
  comps.start = held ? round1_(Math.min(100, attended / held * 100)) : null;
  const effortful = weighted_(comps, ['start', 'practice', 'reflection']);
  const mastery = weighted_(comps, ['quiz', 'project']);
  const final = weighted_(comps, ['start', 'practice', 'reflection', 'quiz', 'project']);
  const status = final == null ? 'none'
    : final >= PASSING_ && (mastery == null || mastery >= PASSING_) ? 'on-track' : 'at-risk';
  return {components: comps, effortful, mastery, final, status, attended, held};
}

function gradebook_(subject) {
  const labs = LABS_.filter(l => l.subject === subject);
  const assignments = assignmentsFrom_(rows_('assignments'));
  const subs = subSummaries_();
  const held = sessionsFrom_(rows_('sessions')).filter(x => x.subject === subject).length;
  const attendance = rows_('attendance').filter(r => String(r[2]) === subject);
  const today = dateKey_(new Date());
  return students_().filter(s => s.subjects.indexOf(subject) >= 0)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(s => Object.assign({name: s.name, email: s.email}, computeGrades_(labs,
      assignments, subs.filter(x => norm_(x.email) === s.email), held,
      attendance.filter(r => norm_(r[3]) === s.email).length, today)));
}

function getGradebook(subject) {
  requireTeacher_();
  return {rows: gradebook_(String(subject || '').trim()), weights: WEIGHTS_, passing: PASSING_};
}

function exportGrades(subject) {
  requireTeacher_();
  subject = String(subject || '').trim();
  const rows = gradebook_(subject);
  if (!rows.length) throw new Error('No students enrolled in ' + subject + '.');
  const keys = ['start', 'practice', 'reflection', 'quiz', 'project'];
  const header = ['Full Name', 'PHINMA Email'].concat(keys.map(k => COMPONENTS_[k] + ' (' + WEIGHTS_[k] + '%)'))
    .concat(['Effortful Learning (55%)', 'Mastery (45%)', 'Final grade', 'Status']);
  const table = rows.map(r => [r.name, r.email].concat(keys.map(k => r.components[k] == null ? '' : r.components[k]))
    .concat([r.effortful, r.mastery, r.final].map(v => v == null ? '' : v))
    .concat([r.status === 'on-track' ? 'On track' : r.status === 'at-risk' ? 'At risk' : 'No grades yet']).map(guard_));
  const book = book_();
  const name = ('Grades ' + subject).replace(/[\[\]*?:\/\\]/g, '-').slice(0, 90);
  const sheet = book.getSheetByName(name) || book.insertSheet(name);
  sheet.clear();
  sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  sheet.getRange(2, 1, table.length, header.length).setValues(table);
  sheet.setFrozenRows(1);
  return {name, url: book.getUrl() + '#gid=' + sheet.getSheetId()};
}

/** Teacher: open/close every activity in a module at once. */
function setModuleOpen(subject, moduleNo, open, due) {
  requireTeacher_();
  const labs = LABS_.filter(l => l.subject === subject && l.module === Number(moduleNo));
  if (!labs.length) throw new Error('This module has no activities yet.');
  let result = [];
  labs.forEach(l => { result = setAssignment(l.id, open, due); });
  return result;
}

// ---------- Class sessions & Start of Class check-in ----------

function sessionsFrom_(rows) {
  return rows.map(r => ({id: String(r[0]), subject: String(r[1]), code: String(r[2]),
    openedAt: iso_(r[3]), closesAt: iso_(r[4])}));
}

function activeSession_(sessions, subject, now) {
  return sessions.filter(x => x.subject === subject && new Date(x.closesAt).getTime() > now)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))[0] || null;
}

function pendingCheckins_(user, sessions, attendance) {
  const now = Date.now();
  return user.subjects.map(subject => activeSession_(sessions, subject, now)).filter(Boolean)
    .filter(x => !attendance.some(r => String(r[1]) === x.id))
    .map(x => ({subject: x.subject, closesAt: x.closesAt}));
}

function startSession(subject, minutes) {
  const teacher = requireTeacher_();
  subject = String(subject || '').trim();
  if (!COURSES_[subject]) throw new Error('Unknown subject.');
  minutes = Math.max(5, Math.min(180, Number(minutes) || 15));
  const now = new Date();
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const id = subject.replace(/\s+/g, '') + '-' + Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyyMMdd-HHmm');
  sheet_('sessions').appendRow([id, subject, "'" + code, now, new Date(now.getTime() + minutes * 60000), teacher.email]);
  return {id, subject, code, openedAt: now.toISOString(), closesAt: new Date(now.getTime() + minutes * 60000).toISOString()};
}

function closeSession(subject) {
  requireTeacher_();
  const sheet = sheet_('sessions');
  const last = sheet.getLastRow();
  if (last < 2) return null;
  const values = sheet.getRange(2, 1, last - 1, 5).getValues();
  const now = new Date();
  values.forEach((r, i) => {
    if (String(r[1]) === subject && isDate_(r[4]) && r[4] > now) sheet.getRange(i + 2, 5).setValue(now);
  });
  return null;
}

function checkIn(code) {
  const user = requireStudent_();
  code = String(code || '').trim();
  const cache = CacheService.getScriptCache();
  const tries = Number(cache.get('tries:' + user.email) || 0);
  if (tries >= 6) throw new Error('Too many wrong codes. Ask your instructor.');
  const sessions = sessionsFrom_(rows_('sessions'));
  const now = Date.now();
  const match = user.subjects.map(s => activeSession_(sessions, s, now)).filter(Boolean).find(x => x.code === code);
  if (!match) {
    cache.put('tries:' + user.email, String(tries + 1), 600);
    throw new Error('That code is not right, or check-in has closed.');
  }
  const key = user.email + '|' + match.id;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = sheet_('attendance');
    const last = sheet.getLastRow();
    const exists = last > 1 && sheet.getRange(2, 1, last - 1, 1).createTextFinder(key).matchEntireCell(true).findNext();
    if (!exists) sheet.appendRow([key, match.id, match.subject, user.email, new Date()]);
  } finally {
    lock.releaseLock();
  }
  return {subject: match.subject};
}

// ---------- Live presence ----------

/** Students call this every ~40 s while the lab is open. Stored in the script cache, not the sheet. */
function ping(state) {
  const user = currentUser_();
  if (user.role !== 'student') return {checkin: []};
  state = state || {};
  const labId = LABS_.some(l => l.id === state.labId) ? state.labId : '';
  const record = {at: Date.now(), labId,
    editedAt: Number(state.editedAgo) >= 0 ? Date.now() - Number(state.editedAgo) : 0,
    score: Number.isFinite(Number(state.score)) ? Number(state.score) : null,
    since: Number(state.openedAgo) >= 0 ? Date.now() - Number(state.openedAgo) : Date.now()};
  CacheService.getScriptCache().put('p:' + user.email, JSON.stringify(record), 1800);
  const sessions = sessionsFrom_(rows_('sessions'));
  const attendance = rows_('attendance').filter(r => norm_(r[3]) === user.email);
  return {checkin: pendingCheckins_(user, sessions, attendance), live: liveFor_(user.subjects)};
}

function presenceState_(record, now) {
  if (!record || now - record.at > 120000) return 'offline';
  return record.editedAt && now - record.editedAt < 120000 ? 'working' : 'idle';
}

function getLive(subject) {
  requireTeacher_();
  subject = String(subject || '').trim();
  const students = students_().filter(s => s.subjects.indexOf(subject) >= 0);
  const cached = CacheService.getScriptCache().getAll(students.map(s => 'p:' + s.email));
  const now = Date.now();
  const sessions = sessionsFrom_(rows_('sessions'));
  const session = activeSession_(sessions, subject, now);
  const attendance = session ? rows_('attendance').filter(r => String(r[1]) === session.id) : [];
  const subjectLabs = LABS_.filter(l => l.subject === subject).map(l => l.id);
  const subs = subSummaries_().filter(x => subjectLabs.indexOf(x.labId) >= 0);
  const people = students.map(s => {
    const rec = cached['p:' + s.email] ? JSON.parse(cached['p:' + s.email]) : null;
    const lab = rec && rec.labId ? LABS_.find(l => l.id === rec.labId) : null;
    return {email: s.email, name: s.name, state: presenceState_(rec, now),
      lastSeen: rec ? new Date(rec.at).toISOString() : '', labId: lab ? lab.id : '',
      activity: lab ? lab.tag + ' · ' + lab.subtitle : '', score: rec ? rec.score : null,
      minutes: rec && lab ? Math.round((now - rec.since) / 60000) : null,
      checkedIn: attendance.some(r => norm_(r[3]) === s.email)};
  });
  const queue = subs.filter(x => x.status === 'submitted')
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 25)
    .map(x => {
      const st = students.find(s => s.email === norm_(x.email));
      const lab = labById_(x.labId);
      return {email: norm_(x.email), name: st ? st.name : x.email, labId: x.labId,
        activity: lab.tag + ' · ' + lab.subtitle, submittedAt: x.submittedAt, auto: x.auto};
    });
  return {now: new Date(now).toISOString(), people, queue,
    session: session ? Object.assign(session, {checkedIn: attendance.length}) : null};
}
