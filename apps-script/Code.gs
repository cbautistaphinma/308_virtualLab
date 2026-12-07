/**
 * PHINMA Virtual Lab — Apps Script backend (multi-subject: ITE 308, ITE 400, ...).
 * The class spreadsheet is the database. The domain-restricted deployment identifies
 * every caller; the Roster (student directory) and Teachers tabs decide access.
 */
const DOMAIN_ = 'phinmaed.com';
const TABLES_ = {
  teachers: ['Teachers', ['Email', 'Name']],
  assignments: ['Assignments', ['Subject', 'Lab ID', 'Open', 'Due', 'Updated']],
  media: ['Lab Media', ['Lab ID', 'Video URL']],
  keys: ['Answer Keys', ['Lab ID', 'Item', 'Answer']],
  subs: ['Submissions', ['Key', 'Email', 'Lab ID', 'Subject', 'Status', 'HTML', 'CSS', 'Answers', 'Reflection',
    'Auto score', 'Saved at', 'Submitted at', 'Grade', 'Feedback', 'Graded at', 'Graded by']],
};
const ROSTER_ = 'Roster';
const ROSTER_HEADER_ = ['Full Name', 'PHINMA Email', 'Subject Enrollment'];
const S_ = {key: 0, email: 1, lab: 2, subject: 3, status: 4, html: 5, css: 6, answers: 7, reflection: 8, auto: 9,
  saved: 10, submitted: 11, grade: 12, feedback: 13, gradedAt: 14, gradedBy: 15};
const LIMITS_ = {html: 40000, css: 20000, answer: 4000, answers: 40000, reflection: 2000, feedback: 2000};

// ---------- Web app entry ----------

function doGet() {
  const page = HtmlService.createTemplateFromFile('Index');
  let boot;
  try { boot = bootstrap_(currentUser_()); } catch (error) { boot = {error: error.message}; }
  page.boot = JSON.stringify(boot).replace(/</g, '\\u003c');
  return page.evaluate().setTitle('PHINMA Virtual Lab')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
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

function book_() {
  const id = PropertiesService.getScriptProperties().getProperty('LAB_SHEET_ID');
  if (!id) throw new Error('The lab is not set up yet. Ask your instructor to run setupLab.');
  return SpreadsheetApp.openById(id);
}

function sheet_(key) {
  const [name, header] = TABLES_[key];
  const sheet = book_().getSheetByName(name);
  if (!sheet) throw new Error('Missing "' + name + '" tab. Ask your instructor to run setupLab.');
  checkHeader_(sheet, header);
  return sheet;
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
  const sheet = book_().getSheetByName(ROSTER_);
  if (!sheet) throw new Error('Missing "Roster" tab. Paste the student directory into a tab named Roster.');
  return parseRoster_(sheet.getDataRange().getValues());
}

// ---------- Identity ----------

function currentUser_() {
  return resolveUser_(norm_(Session.getActiveUser().getEmail()), rows_('teachers'), students_());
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
  return {id: lab.id, subject: lab.subject, tag: lab.tag, type: lab.type, title: lab.title, subtitle: lab.subtitle};
}

function assignmentsFrom_(rows) {
  return rows.map(r => ({subject: String(r[0]).trim(), labId: String(r[1]).trim(),
    open: r[2] === true || norm_(r[2]) === 'true' || norm_(r[2]) === 'yes', due: dateKey_(r[3])}));
}

function assignment_(labId) {
  return assignmentsFrom_(rows_('assignments')).find(a => a.labId === labId) || null;
}

function videoFor_(labId) {
  const row = rows_('media').find(r => String(r[0]).trim() === labId);
  return row ? String(row[1]) : '';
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

/** Teacher answer-key editor: {itemNumber: 'a'..} for the lab's choice items. */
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
  return keysFor_(labId);
}

// ---------- Submissions ----------

function parseAnswers_(text) {
  try { const a = JSON.parse(text || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}

function subFrom_(row) {
  return {email: row[S_.email], labId: row[S_.lab], subject: row[S_.subject], status: row[S_.status] || 'draft',
    html: row[S_.html], css: row[S_.css], answers: parseAnswers_(row[S_.answers]), reflection: row[S_.reflection],
    auto: row[S_.auto] === '' ? null : Number(row[S_.auto]), savedAt: iso_(row[S_.saved]),
    submittedAt: iso_(row[S_.submitted]), grade: row[S_.grade] === '' ? null : Number(row[S_.grade]),
    feedback: row[S_.feedback], gradedAt: iso_(row[S_.gradedAt])};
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
  if (lab.type === 'form') {
    const answers = Array.isArray(data.answers) ? data.answers : [];
    const clean = lab.items.map((item, i) => {
      const a = answers[i];
      if (item.kind === 'choice') {
        return Number.isInteger(a) && a >= 0 && a < item.choices.length ? a : null;
      }
      return text(a, LIMITS_.answer, 'answer ' + (i + 1));
    });
    work.answers = JSON.stringify(clean);
    if (work.answers.length > LIMITS_.answers) throw new Error('Your answers are too long.');
    if (submit && clean.every(a => a == null || a === '')) throw new Error('Answer at least one item before submitting.');
  } else {
    work.html = text(data.html, LIMITS_.html, 'the HTML');
    work.css = text(data.css, LIMITS_.css, 'the CSS');
    const auto = Number(data.auto);
    work.auto = Number.isFinite(auto) ? Math.max(0, Math.min(100, Math.round(auto))) : '';
    if (submit && !work.html.trim()) throw new Error('Your HTML is empty.');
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
  if (submit && lab.type === 'form') work.auto = scoreForm_(lab, JSON.parse(work.answers), keysFor_(labId)).auto;
  const assignment = assignment_(labId);
  const apply = found => {
    const sub = found && found.sub;
    if (!canEdit_(assignment, sub)) {
      throw new Error(sub && sub.status === 'submitted' ? 'Already submitted. Wait for your instructor to grade or return it.'
        : sub && sub.status === 'graded' ? 'This lab is already graded.' : 'This lab is closed.');
    }
    const now = new Date();
    const row = found ? found.row.slice() : TABLES_.subs[1].map(() => '');
    row[S_.key] = user.email + '|' + labId; row[S_.email] = user.email; row[S_.lab] = labId; row[S_.subject] = lab.subject;
    if (!row[S_.status]) row[S_.status] = 'draft';
    ['html', 'css', 'answers', 'reflection', 'auto'].forEach(k => { row[S_[k]] = work[k]; });
    row[S_.saved] = now;
    if (submit) { row[S_.status] = 'submitted'; row[S_.submitted] = now; }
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
  return {status: sub.status, savedAt: sub.savedAt, submittedAt: sub.submittedAt,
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
  return {user, labs};
}

function getBootstrap() { return bootstrap_(currentUser_()); }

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
  const media = {};
  rows_('media').forEach(r => { media[String(r[0]).trim()] = String(r[1]); });
  return {user, labs: LABS_.map(labSummary_), subjects: subjectList_(students_()),
    assignments: assignmentsFrom_(rows_('assignments')), media, sheetUrl: book_().getUrl()};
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

function exportGrades(subject) {
  requireTeacher_();
  subject = String(subject || '').trim();
  const labs = LABS_.filter(l => l.subject === subject);
  const students = students_().filter(s => s.subjects.indexOf(subject) >= 0)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!students.length) throw new Error('No students enrolled in ' + subject + '.');
  const subs = subSummaries_();
  const header = ['Full Name', 'PHINMA Email'].concat(labs.map(l => l.tag + ' · ' + l.title)).concat(['Average']);
  const table = students.map(s => {
    const grades = labs.map(l => {
      const x = subs.find(y => norm_(y.email) === s.email && y.labId === l.id && y.status === 'graded');
      return x ? x.grade : '';
    });
    const done = grades.filter(g => g !== '');
    const avg = done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length * 100) / 100 : '';
    return [s.name, s.email].concat(grades).concat([avg]).map(guard_);
  });
  const book = book_();
  const name = ('Grades ' + subject).replace(/[\[\]*?:\/\\]/g, '-').slice(0, 90);
  const sheet = book.getSheetByName(name) || book.insertSheet(name);
  sheet.clear();
  sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  sheet.getRange(2, 1, table.length, header.length).setValues(table);
  sheet.setFrozenRows(1);
  return {name, url: book.getUrl() + '#gid=' + sheet.getSheetId(), header, rows: table};
}
