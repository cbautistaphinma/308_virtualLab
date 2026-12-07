const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const app = vm.createContext({});
vm.runInContext(readFileSync(__dirname + '/../Code.gs', 'utf8'), app);
const attempt = {id:'55de046f-34ef-43c3-8faa-75e7d1bb9876', learner:'=1+1', section:'A', html:'<h1>About Me</h1>', reflection:'The server returned HTML.'};
test('preserves code and stores formula-like learner IDs as literal text', () => {
  assert.equal(typeof app.submissionRow_, 'function');
  const row = app.submissionRow_(attempt);
  assert.equal(row[3], "'=1+1");
  assert.equal(row[5], attempt.html);
});
test('rejects blank reflections and oversized code before persistence', () => {
  assert.equal(typeof app.submissionRow_, 'function');
  assert.throws(() => app.submissionRow_({...attempt, reflection:' '}), /reflection/i);
  assert.throws(() => app.submissionRow_({...attempt, html:'a'.repeat(50000)}), /html/i);
});
test('retrying the same receipt appends one row and releases the lock each time', () => {
  let released = 0;
  const rows = [['Receipt','Submitted at','Lesson','Learner ID','Section','HTML','HTTP reflection']];
  const sheet = {
    getLastRow: () => rows.length,
    getRange: () => ({
      getValues: () => [rows[0]],
      createTextFinder: id => ({matchEntireCell: () => ({findNext: () => rows.some(row => row[0] === id)})})
    }),
    appendRow: row => rows.push(row)
  };
  app.LockService = {getScriptLock: () => ({waitLock() {}, releaseLock() { released++; }})};
  app.PropertiesService = {getScriptProperties: () => ({getProperty: () => 'test-sheet'})};
  app.SpreadsheetApp = {openById: () => ({getSheetByName: () => sheet}), flush() {}};
  assert.equal(app.submitLab(attempt), attempt.id);
  assert.equal(app.submitLab(attempt), attempt.id);
  assert.equal(rows.length, 2);
  assert.equal(released, 2);
});
test('local editor updates the preview, saves a draft and disables remote submission', () => {
  const nodes = new Map();
  const document = {querySelector: () => ({content:''}), getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, {value:''});
    return nodes.get(id);
  }};
  const storage = new Map();
  const client = {document,window:{},crypto:require('node:crypto'),localStorage:{
    getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)
  }};
  const script = readFileSync(__dirname+'/../Index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script,client);
  const editor = nodes.get('html');
  editor.value = '<h1>New profile</h1>';
  editor.oninput();
  assert.match(nodes.get('preview').srcdoc, /<h1>New profile<\/h1>/);
  assert.equal(JSON.parse([...storage.values()][0]).html,editor.value);
  assert.equal(nodes.get('submit').disabled,true);
});
test('Pages POST returns a receipt only after the sheet save succeeds', () => {
  assert.equal(typeof app.doPost, 'function');
  app.HtmlService = {createHtmlOutput:text => text};
  assert.match(app.doPost({parameter:attempt}), new RegExp(attempt.id));
  assert.doesNotMatch(app.doPost({parameter:{...attempt, html:''}}), new RegExp(attempt.id));
});
