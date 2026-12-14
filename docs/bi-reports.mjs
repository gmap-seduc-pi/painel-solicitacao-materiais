export function escapeReportText(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function openPrintReport({ title, subtitle = '', body = '' } = {}) {
  const reportWindow = globalThis.window?.open('', '_blank');
  if (!reportWindow) return false;
  reportWindow.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeReportText(title)}</title><style>
    :root { color-scheme: light; font-family: Arial, sans-serif; color: #252124; }
    body { margin: 0; padding: 32px; }
    header { border-bottom: 2px solid #8c1d40; margin-bottom: 24px; padding-bottom: 14px; }
    h1 { color: #8c1d40; font-size: 24px; margin: 0 0 6px; }
    h2 { color: #8c1d40; font-size: 16px; margin: 24px 0 10px; }
    p, td, th, li { font-size: 11px; line-height: 1.45; }
    .muted { color: #6e666a; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .kpi { border: 1px solid #ddd4d8; border-radius: 6px; padding: 10px; }
    .kpi strong { color: #8c1d40; display: block; font-size: 18px; margin-top: 5px; }
    table { border-collapse: collapse; margin: 8px 0 18px; width: 100%; }
    th, td { border: 1px solid #ddd4d8; padding: 6px 8px; text-align: left; }
    th { background: #f4edf0; color: #8c1d40; }
    img { max-height: 260px; max-width: 100%; object-fit: contain; }
    .proof { display: inline-block; margin: 8px; text-align: center; vertical-align: top; width: 30%; }
    .proof small { display: block; }
    @media print { body { padding: 0; } .no-print { display: none; } }
  </style></head><body><header><h1>${escapeReportText(title)}</h1><p class="muted">${escapeReportText(subtitle)}</p></header>${body}</body></html>`);
  reportWindow.document.close();
  reportWindow.focus();
  reportWindow.setTimeout(() => reportWindow.print(), 250);
  return true;
}
