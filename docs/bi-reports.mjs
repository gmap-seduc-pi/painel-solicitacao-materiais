export function escapeReportText(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function openPrintReport({ title, subtitle = '', tags = [], body = '' } = {}) {
  const reportWindow = globalThis.window?.open('', '_blank');
  if (!reportWindow) return false;
  const tagsMarkup = tags.length
    ? `<div class="report-tags" aria-label="Filtros aplicados">${tags.map((tag) => `<span class="report-tag">${escapeReportText(tag)}</span>`).join('')}</div>`
    : '';
  reportWindow.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeReportText(title)}</title><style>
    :root { color-scheme: light; font-family: Arial, sans-serif; color: #252124; }
    body { -webkit-print-color-adjust: exact; color-adjust: exact; margin: 0; padding: 32px; print-color-adjust: exact; }
    header { border-bottom: 2px solid #8c1d40; margin-bottom: 24px; padding-bottom: 14px; }
    h1 { color: #8c1d40; font-size: 24px; margin: 0 0 6px; }
    h2 { color: #8c1d40; font-size: 16px; margin: 24px 0 10px; }
    p, td, th, li { font-size: 11px; line-height: 1.45; }
    .muted { color: #6e666a; }
    .report-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .report-tag { background: #f4edf0; border: 1px solid #ddd4d8; border-radius: 999px; color: #8c1d40; display: inline-block; font-size: 10px; font-weight: 700; padding: 4px 8px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .kpi { border: 1px solid #ddd4d8; border-radius: 6px; padding: 10px; }
    .kpi strong { color: #8c1d40; display: block; font-size: 18px; margin-top: 5px; }
    .report-grid { display: grid; gap: 14px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .report-panel { border: 1px solid #ddd4d8; border-radius: 6px; break-inside: avoid; padding: 12px; }
    .report-panel h2 { margin: 0 0 10px; }
    .report-bars { display: grid; gap: 8px; }
    .report-bar-row { align-items: center; display: grid; gap: 7px; grid-template-columns: minmax(0, 1.3fr) minmax(80px, 2fr) auto; }
    .report-bar-label, .report-bar-value, .report-legend-row { font-size: 10px; }
    .report-bar-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .report-bar-track { background: #f4edf0; border-radius: 999px; height: 9px; overflow: hidden; }
    .report-bar-fill { background: #8c1d40; border-radius: inherit; display: block; height: 100%; }
    .report-status { align-items: center; display: grid; gap: 16px; grid-template-columns: 135px 1fr; min-height: 135px; }
    .report-donut { background: #f4edf0; border-radius: 50%; height: 135px; position: relative; width: 135px; }
    .report-donut::after { background: #fff; border-radius: 50%; content: ''; inset: 28%; position: absolute; }
    .report-legend { display: grid; gap: 6px; }
    .report-legend-row { align-items: center; display: flex; gap: 8px; justify-content: space-between; }
    .report-legend-label { align-items: center; display: inline-flex; gap: 5px; min-width: 0; }
    .report-legend-mark { border-radius: 3px; display: inline-block; flex: 0 0 9px; height: 9px; width: 9px; }
    table { border-collapse: collapse; margin: 8px 0 18px; width: 100%; }
    th, td { border: 1px solid #ddd4d8; padding: 6px 8px; text-align: left; }
    th { background: #f4edf0; color: #8c1d40; }
    img { max-height: 260px; max-width: 100%; object-fit: contain; }
    .proof { display: inline-block; margin: 8px; text-align: center; vertical-align: top; width: 30%; }
    .proof small { display: block; }
    @media print { body { padding: 0; } .no-print { display: none; } .report-panel { break-inside: avoid; } }
    @media (max-width: 760px) { .report-grid { grid-template-columns: 1fr; } .report-status { grid-template-columns: 110px 1fr; } .report-donut { height: 110px; width: 110px; } }
  </style></head><body><header><h1>${escapeReportText(title)}</h1><p class="muted">${escapeReportText(subtitle)}</p>${tagsMarkup}</header>${body}</body></html>`);
  reportWindow.document.close();
  reportWindow.focus();
  reportWindow.setTimeout(() => reportWindow.print(), 250);
  return true;
}
