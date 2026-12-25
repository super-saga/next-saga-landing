/**
 * @OnlyCurrentDoc
 *
 * Google Apps Script for the leads spreadsheet. It receives leads from the
 * landing page and adds each one as a row in the "Leads" tab.
 *
 * Paste it into the spreadsheet (Extensions > Apps Script). Setup steps are in
 * DEPLOY.md, "Leads to Google Sheet". The token lives in Script Properties, so
 * this file holds no secret.
 */

const SHEET_NAME = 'Leads';

/** Run once by hand: creates the token and prints it in the execution log. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TOKEN')) {
    props.setProperty('TOKEN', Utilities.getUuid() + Utilities.getUuid());
  }
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME)) {
    throw new Error('Tab "' + SHEET_NAME + '" tidak ditemukan');
  }
  console.log('LEADS_SHEET_WEBHOOK_TOKEN = ' + props.getProperty('TOKEN'));
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const token = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!token || body.token !== token) return reply({ ok: false, error: 'unauthorized' });

    const lock = LockService.getScriptLock();
    lock.waitLock(6000);
    try {
      addLead(body.lead);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'failed to write the row' });
  }
}

function addLead(lead) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = sheet.getLastRow() + 1;
  if (row > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());

  // Columns are found by header, so they can be reordered in the sheet.
  const cell = function (header) {
    const index = headers.indexOf(header);
    return index === -1 ? null : sheet.getRange(row, index + 1);
  };
  // Plain text format first: keeps the leading 0 of phone numbers and stops
  // visitor input that starts with "=" from running as a formula.
  const setText = function (header, value) {
    const target = cell(header);
    if (target && value) target.setNumberFormat('@').setValue(String(value));
  };

  setText('Nama', lead.nama);
  setText('WhatsApp', lead.whatsapp);
  setText('Peran', lead.peran);
  setText('Email', lead.email);
  setText('Nama komunitas', lead.komunitas);
  setText('Sumber', lead.sumber);

  const date = cell('Tanggal masuk (WIB)');
  if (date) {
    date
      .setNumberFormat('dd mmm yyyy hh:mm')
      .setValue(Utilities.formatDate(new Date(lead.waktu), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss'));
  }

  const chat = cell('Chat WA');
  if (chat) {
    const digits = String(lead.whatsapp).replace(/\D/g, '').replace(/^0/, '62');
    chat.setNumberFormat('General').setFormula('=HYPERLINK("https://wa.me/' + digits + '"; "Buka chat")');
  }
}

function reply(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
