export function getPrintStyles(): string {
  return `
    @page {
      size: A4;
      margin: 15mm;
    }

    html, body {
      background: #ffffff !important;
      color: #111827 !important;
      font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      font-size: 12px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .report-container {
      max-width: 180mm;
      margin: 0 auto;
      padding: 0;
    }

    .report-section {
      break-before: page;
    }

    .report-section:first-of-type {
      break-before: auto;
    }

    .report-header {
      break-before: auto;
    }

    .no-print {
      display: none !important;
    }

    .report-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }

    .report-table th {
      text-align: left;
      font-weight: 600;
      padding: 6px 8px;
      border-bottom: 2px solid #d1d5db;
      color: #374151;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .report-table td {
      padding: 4px 8px;
      border-bottom: 1px solid #e5e7eb;
      color: #111827;
    }

    .report-table tr:last-child td {
      border-bottom: none;
    }

    .report-table .mono {
      font-family: ui-monospace, monospace;
    }

    .report-table .label {
      color: #6b7280;
    }

    .section-title {
      font-size: 16px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 12px;
      padding-bottom: 6px;
      border-bottom: 2px solid #2563eb;
    }

    .subsection-title {
      font-size: 13px;
      font-weight: 600;
      color: #374151;
      margin-top: 16px;
      margin-bottom: 8px;
    }

    .result-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0;
    }

    .result-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding: 3px 8px;
      border-bottom: 1px solid #f3f4f6;
    }

    .result-row:nth-child(even) {
      background: #f9fafb;
    }

    .result-label {
      color: #6b7280;
      font-size: 11px;
    }

    .result-value {
      font-family: ui-monospace, monospace;
      font-size: 12px;
      color: #111827;
      font-weight: 500;
    }

    .result-unit {
      font-size: 10px;
      color: #9ca3af;
      margin-left: 3px;
    }

    .chart-container {
      break-inside: avoid;
      margin: 12px 0;
    }

    .svg-container {
      break-inside: avoid;
      margin: 12px auto;
      text-align: center;
    }

    .warning-badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 600;
      text-transform: uppercase;
    }

    .warning-error {
      background: #fef2f2;
      color: #dc2626;
      border: 1px solid #fecaca;
    }

    .warning-warning {
      background: #fffbeb;
      color: #d97706;
      border: 1px solid #fde68a;
    }

    .warning-info {
      background: #eff6ff;
      color: #2563eb;
      border: 1px solid #bfdbfe;
    }

    .bom-category {
      font-weight: 600;
      color: #374151;
      background: #f3f4f6;
      padding: 4px 8px;
    }

    @media print {
      .no-print { display: none !important; }
      .report-section { break-before: page; }
      .report-section:first-of-type { break-before: auto; }
      .chart-container { break-inside: avoid; }
      .svg-container { break-inside: avoid; }
    }
  `;
}
