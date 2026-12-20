/**
 * Google Apps Script Web App for Enpence Centralized Data-Entry System
 *
 * Setup:
 * 1. Create a Google Spreadsheet named "DataEntrySystem" (or "Enpence").
 * 2. Create a worksheet named "Entries" with header row:
 *    Entry ID | Submitted At | Submitted By | User Name | Type | Title | Amount Minor | Currency | Category | Expense Date | Payment Method | Notes | Updated At
 * 3. Open Extensions -> Apps Script, paste this code.
 * 4. In Project Settings -> Script Properties, add:
 *    - API_SECRET: <your-long-random-secret>
 *    - SPREADSHEET_ID: <your-spreadsheet-id>
 * 5. Deploy -> New deployment -> Web app:
 *    - Execute as: Me (your fixed Gmail account)
 *    - Who has access: Anyone (requests are authenticated via API_SECRET)
 */

const SHEET_NAME = "Entries";

function getSpreadsheet() {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!spreadsheetId) {
    throw new Error("SPREADSHEET_ID script property is not configured");
  }
  return SpreadsheetApp.openById(spreadsheetId);
}

function getEntriesSheet() {
  const sheet = getSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error("Sheet '" + SHEET_NAME + "' not found");
  }
  return sheet;
}

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    const payload = JSON.parse(e.postData.contents);

    const expectedSecret = PropertiesService
      .getScriptProperties()
      .getProperty("API_SECRET");

    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse({ success: false, message: "Unauthorized" });
    }

    const action = payload.action || "create";

    if (action === "list") {
      return handleList(payload);
    }

    lock.waitLock(10000);

    if (action === "create") {
      return handleCreate(payload);
    }
    if (action === "update") {
      return handleUpdate(payload);
    }
    if (action === "delete") {
      return handleDelete(payload);
    }

    return jsonResponse({ success: false, message: "Unknown action" });
  } catch (error) {
    return jsonResponse({
      success: false,
      message: error && error.message ? error.message : "Submission failed",
    });
  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}

function handleList(payload) {
  const sheet = getEntriesSheet();
  const values = sheet.getDataRange().getValues();

  if (values.length <= 1) {
    return jsonResponse({ success: true, entries: [] });
  }

  const requesterEmail = String(payload.requesterEmail || "").toLowerCase();
  const isAdmin = Boolean(payload.isAdmin);
  const entries = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const entryId = String(row[0] || "");
    if (!entryId) continue;

    const submittedBy = String(row[2] || "");
    if (!isAdmin && requesterEmail && submittedBy.toLowerCase() !== requesterEmail) {
      continue;
    }

    entries.push({
      id: entryId,
      submittedAt: row[1] ? new Date(row[1]).toISOString() : "",
      submittedBy: submittedBy,
      userName: String(row[3] || ""),
      type: String(row[4] || "expense"),
      title: String(row[5] || ""),
      amountMinor: Number(row[6] || 0),
      currency: String(row[7] || "INR"),
      category: String(row[8] || "other"),
      expenseDate: String(row[9] || ""),
      paymentMethod: String(row[10] || ""),
      notes: String(row[11] || ""),
      updatedAt: row[12] ? new Date(row[12]).toISOString() : "",
    });
  }

  return jsonResponse({ success: true, entries: entries });
}

function generateNextEntryId(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return "EN001";
  }
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  let maxNum = 0;
  for (let i = 0; i < ids.length; i++) {
    const match = /^EN(\d+)$/i.exec(String(ids[i][0] || "").trim());
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  const next = maxNum + 1;
  return "EN" + String(next).padStart(3, "0");
}

function handleCreate(payload) {
  const entry = payload.entry;
  if (!entry || !entry.title || !entry.submittedBy) {
    return jsonResponse({ success: false, message: "Invalid data" });
  }

  const sheet = getEntriesSheet();
  const entryId = generateNextEntryId(sheet);
  const now = new Date();

  sheet.appendRow([
    entryId,
    now,
    safeCell(entry.submittedBy),
    safeCell(entry.userName || entry.submittedBy),
    safeCell(entry.type || "expense"),
    safeCell(entry.title),
    Number(entry.amountMinor || 0),
    safeCell(entry.currency || "INR"),
    safeCell(entry.category || "other"),
    safeCell(entry.expenseDate || now.toISOString().slice(0, 10)),
    safeCell(entry.paymentMethod || ""),
    safeCell(entry.notes || ""),
    now,
  ]);

  return jsonResponse({
    success: true,
    entryId: entryId,
    submittedAt: now.toISOString(),
  });
}

function handleUpdate(payload) {
  const entryId = String(payload.entryId || "");
  const entry = payload.entry || {};
  const requesterEmail = String(payload.requesterEmail || "").toLowerCase();
  const isAdmin = Boolean(payload.isAdmin);

  if (!entryId) {
    return jsonResponse({ success: false, message: "Missing entryId" });
  }

  const sheet = getEntriesSheet();
  const values = sheet.getDataRange().getValues();

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === entryId) {
      const owner = String(values[i][2] || "").toLowerCase();
      if (!isAdmin && owner !== requesterEmail) {
        return jsonResponse({ success: false, message: "Forbidden" });
      }

      const rowNum = i + 1;
      const now = new Date();

      if (entry.type !== undefined) sheet.getRange(rowNum, 5).setValue(safeCell(entry.type));
      if (entry.title !== undefined) sheet.getRange(rowNum, 6).setValue(safeCell(entry.title));
      if (entry.amountMinor !== undefined) sheet.getRange(rowNum, 7).setValue(Number(entry.amountMinor));
      if (entry.category !== undefined) sheet.getRange(rowNum, 9).setValue(safeCell(entry.category));
      if (entry.expenseDate !== undefined) sheet.getRange(rowNum, 10).setValue(safeCell(entry.expenseDate));
      if (entry.paymentMethod !== undefined) sheet.getRange(rowNum, 11).setValue(safeCell(entry.paymentMethod));
      if (entry.notes !== undefined) sheet.getRange(rowNum, 12).setValue(safeCell(entry.notes));
      sheet.getRange(rowNum, 13).setValue(now);

      return jsonResponse({ success: true, entryId: entryId, updatedAt: now.toISOString() });
    }
  }

  return jsonResponse({ success: false, message: "Entry not found" });
}

function handleDelete(payload) {
  const entryId = String(payload.entryId || "");
  const requesterEmail = String(payload.requesterEmail || "").toLowerCase();
  const isAdmin = Boolean(payload.isAdmin);

  if (!entryId) {
    return jsonResponse({ success: false, message: "Missing entryId" });
  }

  const sheet = getEntriesSheet();
  const values = sheet.getDataRange().getValues();

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === entryId) {
      const owner = String(values[i][2] || "").toLowerCase();
      if (!isAdmin && owner !== requesterEmail) {
        return jsonResponse({ success: false, message: "Forbidden" });
      }

      sheet.deleteRow(i + 1);
      return jsonResponse({ success: true, entryId: entryId });
    }
  }

  return jsonResponse({ success: false, message: "Entry not found" });
}

function safeCell(value) {
  const text = String(value ?? "");
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
