/**
 * Mahalo Wubz — "Pass me a note" backend.
 *
 * What this does:
 *   Receives a note {name, message} posted from the site's note form,
 *   appends it as a row to a Google Sheet (so there's a durable record),
 *   and emails it to Mahalo so she sees it right away.
 *
 * Source of truth: the Google Sheet this script is bound to.
 *
 * ---------------------------------------------------------------
 * DEPLOY STEPS (one-time setup, needs a Google account — Mahalo's or
 * COCO Systems', whichever will own/maintain this):
 * ---------------------------------------------------------------
 *   1. Create a new Google Sheet (any name, e.g. "Mahalo Wubz Notes").
 *   2. In the Sheet: Extensions > Apps Script.
 *   3. Delete the default Code.gs contents, paste this whole file in.
 *   4. Set the MAHALO_EMAIL constant below to the real inbox address.
 *   5. Save, then Deploy > New deployment:
 *        - Type: Web app
 *        - Execute as: Me
 *        - Who has access: Anyone
 *      Click Deploy, authorize the requested permissions (Sheets + Gmail).
 *   6. Copy the "Web app URL" it gives you (ends in /exec).
 *   7. Paste that URL into NOTE_ENDPOINT in script.js on the site.
 *   8. Submit a test note from the live site and confirm:
 *        - a new row appears in the Sheet
 *        - an email arrives at MAHALO_EMAIL
 *
 * Re-deploying after an edit: Deploy > Manage deployments > edit (pencil)
 * > New version > Deploy. The /exec URL stays the same across versions.
 * ---------------------------------------------------------------
 */

var MAHALO_EMAIL = "REPLACE_WITH_MAHALO_EMAIL@example.com"; // <-- set this
var SHEET_NAME = "Notes"; // created automatically on first note if missing
var MAX_MESSAGE_LENGTH = 600; // matches the textarea's maxlength on the front end

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var name = (payload.name || "").toString().trim().slice(0, 60) || "anonymous";
    var message = (payload.message || "").toString().trim().slice(0, MAX_MESSAGE_LENGTH);

    if (!message) {
      return jsonResponse({ ok: false, error: "empty message" });
    }

    logToSheet(name, message);
    emailMahalo(name, message);

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function logToSheet(name, message) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["Timestamp", "From", "Message"]);
  }
  sheet.appendRow([new Date(), name, message]);
}

function emailMahalo(name, message) {
  MailApp.sendEmail({
    to: MAHALO_EMAIL,
    subject: "A note from " + name + " — Mahalo Wubz site",
    body: "From: " + name + "\n\n" + message
  });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
