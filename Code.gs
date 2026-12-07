const columns_ = ['Receipt', 'Submitted at', 'Lesson', 'Learner ID', 'Section', 'HTML', 'HTTP reflection'];
const tab_ = 'SAS 5 submissions';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('ITE 308 · Web lab')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Run once in the Apps Script editor of the instructor's spreadsheet.
function setupLab_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error('Open Apps Script from the class spreadsheet.');
  const sheet = book.getSheetByName(tab_) || book.insertSheet(tab_);
  if (!sheet.getLastRow()) {
    sheet.appendRow(columns_);
    sheet.setFrozenRows(1);
  }
  checkHeader_(sheet);
  PropertiesService.getScriptProperties().setProperty('LAB_SHEET_ID', book.getId());
}

function checkHeader_(sheet) {
  if (!sheet || sheet.getRange(1, 1, 1, columns_.length).getValues()[0]
    .some((value, i) => value !== columns_[i])) throw new Error('Ask your instructor to check the lab sheet headers.');
}

function submissionRow_(data) {
  if (!data || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(data.id)) throw new Error('Invalid receipt.');
  function field(key, limit) {
    const value = data[key];
    if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new Error('Check the ' + key + ' field.');
    return /^[\s]*[=+@'-]/.test(value) ? "'" + value : value;
  }
  return [data.id, new Date(), 'SAS 5', field('learner', 80), field('section', 80),
    field('html', 40000), field('reflection', 2000)];
}

function submitLab(data) {
  const row = submissionRow_(data);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const id = PropertiesService.getScriptProperties().getProperty('LAB_SHEET_ID');
    if (!id) throw new Error('Ask your instructor to run setupLab_.');
    const sheet = SpreadsheetApp.openById(id).getSheetByName(tab_);
    checkHeader_(sheet);
    const last = sheet.getLastRow();
    const exists = last > 1 && sheet.getRange(2, 1, last - 1, 1).createTextFinder(row[0]).matchEntireCell(true).findNext();
    if (!exists) {
      sheet.appendRow(row);
      SpreadsheetApp.flush();
    }
    return row[0];
  } finally {
    lock.releaseLock();
  }
}

function getDemoVideo() {
  return HtmlService.createHtmlOutputFromFile('Demo').getContent().trim();
}

// A top-level form POST lets the school Google account handle access and show the receipt.
function doPost(event) {
  try {
    const receipt = submitLab(event.parameter);
    return HtmlService.createHtmlOutput('<main><h1>SAS 5 submitted</h1><p>Keep this receipt for your instructor.</p><code>' +
      receipt + '</code><p>You can return to the virtual lab tab.</p></main>');
  } catch (error) {
    console.error(error.message);
    return HtmlService.createHtmlOutput('<main><h1>Submission could not be confirmed</h1><p>Return to the lab, check all fields and retry. If the problem continues, contact your instructor.</p></main>');
  }
}
