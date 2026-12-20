'use client';

import * as React from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const HEADER_ROW =
  'Entry ID\tSubmitted At\tSubmitted By\tUser Name\tType\tTitle\tAmount Minor\tCurrency\tCategory\tExpense Date\tPayment Method\tNotes\tUpdated At';

const APPS_SCRIPT_SNIPPET = `const SHEET_NAME = "Entries";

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
    const match = /^EN(\\d+)$/i.exec(String(ids[i][0] || "").trim());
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
  return /^[=+\\-@]/.test(text) ? "'" + text : text;
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}`;

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
      {copied ? (
        <>
          <Check className="mr-1.5 h-3.5 w-3.5" />
          Copied
        </>
      ) : (
        <>
          <Copy className="mr-1.5 h-3.5 w-3.5" />
          {label}
        </>
      )}
    </Button>
  );
}

export default function GoogleSheetsSetupPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Google Sheets Setup Guide
        </h1>
        <p className="text-sm text-muted-foreground">
          Connect your own Google Sheet to store and display expenses and income.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step 1: Create your Google Spreadsheet</CardTitle>
          <CardDescription>
            Create a new Google Sheet, rename the bottom tab to{' '}
            <code className="rounded bg-muted px-1 py-0.5">Entries</code>, and
            paste this header row into Row 1.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-x-auto rounded-md border bg-muted/40 p-3 font-mono text-xs">
            Entry ID | Submitted At | Submitted By | User Name | Type | Title |
            Amount Minor | Currency | Category | Expense Date | Payment Method |
            Notes | Updated At
          </div>
          <CopyButton text={HEADER_ROW} label="Copy header row" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Step 2: Paste Apps Script &amp; Set Sheet Name</CardTitle>
          <CardDescription>
            In your Google Sheet, open{' '}
            <strong>Extensions → Apps Script</strong>, replace the editor
            contents with <code className="rounded bg-muted px-1 py-0.5">docs/google-apps-script/Code.gs</code>,
            and make sure <code className="rounded bg-muted px-1 py-0.5">SHEET_NAME</code> matches your tab name (default{' '}
            <code className="rounded bg-muted px-1 py-0.5">&quot;Entries&quot;</code>).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <pre className="max-h-96 overflow-auto rounded-md border bg-muted/40 p-3 text-xs">
            {APPS_SCRIPT_SNIPPET}
          </pre>
          <CopyButton text={APPS_SCRIPT_SNIPPET} label="Copy full Code.gs" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Step 3: Configure Script Properties</CardTitle>
          <CardDescription>
            In Apps Script, go to{' '}
            <strong>Project Settings → Script Properties</strong> and add:
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <code className="rounded bg-muted px-1 py-0.5">API_SECRET</code>:
              a long random secret string (you will paste this into Enpence).
            </li>
            <li>
              <code className="rounded bg-muted px-1 py-0.5">SPREADSHEET_ID</code>:
              the ID from your Google Sheet URL (between{' '}
              <code className="rounded bg-muted px-1 py-0.5">/d/</code> and{' '}
              <code className="rounded bg-muted px-1 py-0.5">/edit</code>).
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Step 4: Deploy Web App &amp; Connect Home</CardTitle>
          <CardDescription>
            Click <strong>Deploy → New deployment → Web app</strong>, set{' '}
            <strong>Execute as: Me</strong> and{' '}
            <strong>Who has access: Anyone</strong>, then click{' '}
            <strong>Deploy</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            Copy the generated <strong>Web app URL</strong> and your{' '}
            <code className="rounded bg-muted px-1 py-0.5">API_SECRET</code>,
            then paste both into the <strong>Create family</strong> dialog.
          </p>
          <a
            href="https://script.google.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-primary underline underline-offset-4"
          >
            Open Google Apps Script <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
