"use client";

import { toast } from "sonner";
import { ClientInvoice } from "./client/service";
import { NutritionistInvoice } from "./api";
import { BILLING_SUPPORT_EMAIL, BRAND_NAME } from "./brand";
import { formatCurrency, formatSnakeLabel } from "./formatters";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function resolveItemName(itemType: string | undefined, isStatement: boolean): string {
  const normalized = (itemType || "").toLowerCase();
  if (normalized.includes("consultation")) {
    return isStatement ? "Nutritional Consultation Session" : "Nutritional Consultation";
  }
  if (normalized.includes("subscription")) {
    return isStatement ? "Client Subscription Revenue Share" : `${BRAND_NAME} Pro Subscription`;
  }
  return isStatement ? "Personalized Meal Plan Purchase" : "Personalized Dietary Plan";
}

function triggerPrintWindow(title: string, contentHtml: string): void {
  const printWindow = window.open("", "_blank", "width=800,height=900");
  if (!printWindow) {
    toast.error(
      "Popup blocked by your browser. Please allow popups for this site or use your browser's Print option."
    );
    return;
  }

  const safeTitle = escapeHtml(title);

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>${safeTitle}</title>
      <style>
        @page {
          size: A4;
          margin: 20mm;
        }
        * {
          box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        }
        body {
          color: #0f172a;
          line-height: 1.5;
          margin: 0;
          padding: 24px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #cbd5e1;
          padding-bottom: 20px;
          margin-bottom: 24px;
        }
        .brand {
          font-size: 24px;
          font-weight: 800;
          color: #047857;
          letter-spacing: -0.5px;
        }
        .brand-sub {
          font-size: 12px;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .doc-title {
          font-size: 20px;
          font-weight: 700;
          text-align: right;
          color: #0f172a;
        }
        .badge {
          display: inline-block;
          background: #ecfdf5;
          color: #065f46;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 9999px;
          text-transform: uppercase;
        }
        .meta-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
          margin-bottom: 32px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        .meta-item .label {
          display: block;
          font-size: 11px;
          text-transform: uppercase;
          color: #475569;
          font-weight: 600;
          margin-bottom: 4px;
        }
        .meta-item .val {
          font-size: 14px;
          font-weight: 600;
          color: #0f172a;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 32px;
        }
        th {
          background: #f1f5f9;
          text-align: left;
          padding: 12px;
          font-size: 12px;
          text-transform: uppercase;
          color: #334155;
          border-bottom: 1px solid #cbd5e1;
        }
        td {
          padding: 14px 12px;
          border-bottom: 1px solid #e2e8f0;
          font-size: 14px;
        }
        .totals {
          margin-left: auto;
          width: 300px;
          border-top: 2px solid #cbd5e1;
          padding-top: 12px;
        }
        .total-row {
          display: flex;
          justify-content: space-between;
          font-size: 14px;
          margin-bottom: 8px;
        }
        .total-row.grand {
          font-size: 18px;
          font-weight: 800;
          color: #047857;
          border-top: 1px solid #cbd5e1;
          padding-top: 8px;
          margin-top: 8px;
        }
        .footer {
          margin-top: 48px;
          padding-top: 16px;
          border-top: 1px solid #e2e8f0;
          font-size: 12px;
          color: #475569;
          text-align: center;
        }
        @media print {
          body {
            padding: 0;
          }
          .no-print {
            display: none;
          }
        }
      </style>
    </head>
    <body>
      ${contentHtml}
      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

export function printClientReceipt(invoice: ClientInvoice): void {
  toast.info("Opening printable receipt...");
  const created = new Date(invoice.created_at);
  const dateFormatted = Number.isNaN(created.getTime())
    ? "—"
    : created.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
  const timeFormatted = Number.isNaN(created.getTime())
    ? ""
    : created.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });

  const itemName = resolveItemName(invoice.item_type, false);
  const totalFormatted = formatCurrency(invoice.total_paid ?? 0);
  const txNumber = escapeHtml(invoice.transaction_number || `TRX-${invoice.id}`);
  const clientLabel = escapeHtml(
    invoice.client_username ? `@${invoice.client_username}` : "Valued Client"
  );
  const providerLabel = escapeHtml(
    invoice.nutritionist_username
      ? `@${invoice.nutritionist_username}`
      : `${BRAND_NAME} Certified Practitioner`
  );
  const typeLabel = escapeHtml(formatSnakeLabel(invoice.item_type, "Service"));

  const content = `
    <div class="header">
      <div>
        <div class="brand">${escapeHtml(BRAND_NAME)}</div>
        <div class="brand-sub">Personalized Dietary Care</div>
      </div>
      <div>
        <div class="doc-title">PAYMENT RECEIPT</div>
        <div style="text-align: right; margin-top: 6px;">
          <span class="badge">Paid Successfully</span>
        </div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-item">
        <span class="label">Receipt / Transaction #</span>
        <span class="val" style="font-family: monospace;">${txNumber}</span>
      </div>
      <div class="meta-item">
        <span class="label">Date &amp; Time</span>
        <span class="val">${escapeHtml(dateFormatted)}${timeFormatted ? ` at ${escapeHtml(timeFormatted)}` : ""}</span>
      </div>
      <div class="meta-item">
        <span class="label">Billed To (Client)</span>
        <span class="val">${clientLabel}</span>
      </div>
      <div class="meta-item">
        <span class="label">Service Provider</span>
        <span class="val">${providerLabel}</span>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th>Type</th>
          <th style="text-align: right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${escapeHtml(itemName)}</strong></td>
          <td>${typeLabel}</td>
          <td style="text-align: right; font-weight: 600;">${escapeHtml(totalFormatted)}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="total-row">
        <span>Subtotal</span>
        <span>${escapeHtml(totalFormatted)}</span>
      </div>
      <div class="total-row">
        <span>Tax &amp; Processing</span>
        <span>$0.00</span>
      </div>
      <div class="total-row grand">
        <span>Total Paid (USD)</span>
        <span>${escapeHtml(totalFormatted)}</span>
      </div>
    </div>

    <div class="footer">
      Thank you for choosing ${escapeHtml(BRAND_NAME)}. This receipt serves as proof of payment.<br/>
      For billing inquiries, contact support at ${escapeHtml(BILLING_SUPPORT_EMAIL)}
    </div>
  `;

  triggerPrintWindow(`${BRAND_NAME}_Receipt_${invoice.transaction_number || invoice.id}`, content);
}

export function printNutritionistStatement(invoice: NutritionistInvoice): void {
  toast.info("Opening printable earnings statement...");
  const created = new Date(invoice.created_at);
  const dateFormatted = Number.isNaN(created.getTime())
    ? "—"
    : created.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

  const itemName = resolveItemName(invoice.item_type, true);
  const totalPaid = Number(invoice.total_paid ?? 0);
  const commissionRate = Number(invoice.commission_rate ?? 20);
  const commissionFee = totalPaid * (commissionRate / 100);
  const netEarnings = Number(invoice.net_earnings ?? totalPaid - commissionFee);

  const txNumber = escapeHtml(invoice.transaction_number || `TRX-${invoice.id}`);
  const clientLabel = escapeHtml(
    invoice.client_username ? `@${invoice.client_username}` : "Client"
  );

  const content = `
    <div class="header">
      <div>
        <div class="brand">${escapeHtml(BRAND_NAME)}</div>
        <div class="brand-sub">Practitioner Earnings Statement</div>
      </div>
      <div>
        <div class="doc-title">EARNINGS STATEMENT</div>
        <div style="text-align: right; margin-top: 6px;">
          <span class="badge">Credited</span>
        </div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-item">
        <span class="label">Transaction Reference</span>
        <span class="val" style="font-family: monospace;">${txNumber}</span>
      </div>
      <div class="meta-item">
        <span class="label">Statement Date</span>
        <span class="val">${escapeHtml(dateFormatted)}</span>
      </div>
      <div class="meta-item">
        <span class="label">Client Reference</span>
        <span class="val">${clientLabel}</span>
      </div>
      <div class="meta-item">
        <span class="label">Platform Commission Rate</span>
        <span class="val">${escapeHtml(commissionRate)}%</span>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Service Item</th>
          <th>Gross Paid</th>
          <th>Platform Fee (${escapeHtml(commissionRate)}%)</th>
          <th style="text-align: right;">Net Earnings</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${escapeHtml(itemName)}</strong></td>
          <td>${escapeHtml(formatCurrency(totalPaid))}</td>
          <td style="color: #dc2626;">-${escapeHtml(formatCurrency(commissionFee))}</td>
          <td style="text-align: right; font-weight: 700; color: #047857;">${escapeHtml(formatCurrency(netEarnings))}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="total-row">
        <span>Gross Billed</span>
        <span>${escapeHtml(formatCurrency(totalPaid))}</span>
      </div>
      <div class="total-row">
        <span>Platform Commission (${escapeHtml(commissionRate)}%)</span>
        <span style="color: #dc2626;">-${escapeHtml(formatCurrency(commissionFee))}</span>
      </div>
      <div class="total-row grand">
        <span>Net Practitioner Earnings</span>
        <span>${escapeHtml(formatCurrency(netEarnings))}</span>
      </div>
    </div>

    <div class="footer">
      ${escapeHtml(BRAND_NAME)} Practitioner Finance &amp; Tax Reporting.<br/>
      Net funds are deposited according to your configured practitioner payout schedule.
    </div>
  `;

  triggerPrintWindow(`${BRAND_NAME}_Statement_${invoice.transaction_number || invoice.id}`, content);
}
