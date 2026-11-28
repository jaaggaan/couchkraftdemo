/** Zoho Invoice–style tokens (ME26 reference). */
export const INVOICE_THEME = {
  font: "'Inter', 'Helvetica Neue', Helvetica, Arial, sans-serif",
  ink: '#1a1a1a',
  muted: '#5c5c5c',
  label: '#6b7280',
  border: '#d1d5db',
  borderLight: '#e5e7eb',
  tableHeadBg: '#343a40',
  tableHeadFg: '#ffffff',
  balanceDueBg: '#f2f2f2',
  pageBg: '#ffffff',
}

export const INVOICE_DOC_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
.invoice-doc {
  font-family: ${INVOICE_THEME.font};
  color: ${INVOICE_THEME.ink};
  font-size: 11px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
.invoice-doc .seller-name { font-size: 14px; font-weight: 700; color: ${INVOICE_THEME.ink}; margin-bottom: 4px; }
.invoice-doc .seller-line { color: ${INVOICE_THEME.muted}; font-size: 10.5px; }
.invoice-doc .title-tax { font-size: 26px; font-weight: 600; letter-spacing: 0.06em; color: ${INVOICE_THEME.ink}; margin: 0; }
.invoice-doc .inv-number { font-size: 12px; font-weight: 600; margin-top: 6px; }
.invoice-doc .balance-label { font-size: 10px; color: ${INVOICE_THEME.label}; margin-top: 14px; }
.invoice-doc .balance-amount { font-size: 20px; font-weight: 700; color: ${INVOICE_THEME.ink}; }
.invoice-doc .section-label { font-size: 10px; font-weight: 600; color: ${INVOICE_THEME.label}; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px; }
.invoice-doc .party-name { font-weight: 600; font-size: 11px; margin-bottom: 2px; }
.invoice-doc .party-line { font-size: 10.5px; color: ${INVOICE_THEME.muted}; }
.invoice-doc .meta-row { display: flex; justify-content: space-between; gap: 12px; font-size: 10.5px; padding: 3px 0; max-width: 220px; }
.invoice-doc .meta-row span:first-child { color: ${INVOICE_THEME.muted}; }
.invoice-doc .meta-row span:last-child { font-weight: 500; text-align: right; }
.invoice-doc .supply-line { font-size: 10.5px; margin: 12px 0 14px; padding-top: 10px; border-top: 1px solid ${INVOICE_THEME.borderLight}; }
.invoice-doc table.items { width: 100%; border-collapse: collapse; margin: 0 0 16px; }
.invoice-doc table.items thead th {
  background: ${INVOICE_THEME.tableHeadBg};
  color: ${INVOICE_THEME.tableHeadFg};
  font-size: 9.5px;
  font-weight: 600;
  text-align: left;
  padding: 9px 8px;
  border: none;
}
.invoice-doc table.items thead th:last-child { text-align: right; }
.invoice-doc table.items tbody td {
  padding: 8px 8px;
  font-size: 10.5px;
  border-bottom: 1px solid ${INVOICE_THEME.borderLight};
  vertical-align: top;
}
.invoice-doc table.items tbody td.desc { font-weight: 600; color: ${INVOICE_THEME.ink}; }
.invoice-doc table.items tbody td.amt { text-align: right; font-weight: 500; }
.invoice-doc .tax-pct { font-size: 9px; color: ${INVOICE_THEME.label}; margin-top: 2px; }
.invoice-doc table.totals { width: 280px; border-collapse: collapse; font-size: 10.5px; margin-left: auto; }
.invoice-doc table.totals td { padding: 5px 10px; }
.invoice-doc table.totals td:last-child { text-align: right; font-variant-numeric: tabular-nums; }
.invoice-doc table.totals tr.total-line td { font-weight: 700; padding-top: 8px; border-top: 1px solid ${INVOICE_THEME.ink}; }
.invoice-doc table.totals tr.balance-due td {
  background: ${INVOICE_THEME.balanceDueBg};
  font-weight: 700;
  padding: 8px 10px;
}
.invoice-doc .words-block { margin-top: 18px; font-size: 10.5px; border-top: 1px solid ${INVOICE_THEME.borderLight}; padding-top: 12px; }
.invoice-doc .words-block em { font-style: italic; font-weight: 400; display: block; margin-top: 4px; }
.invoice-doc .bank-block { margin-top: 16px; font-size: 10.5px; line-height: 1.65; }
.invoice-doc .bank-block div { display: flex; gap: 4px; }
.invoice-doc .bank-block strong { min-width: 118px; font-weight: 600; }
.invoice-doc .page-2 { margin-top: 24px; padding-top: 16px; border-top: 2px solid ${INVOICE_THEME.border}; font-size: 10.5px; color: ${INVOICE_THEME.muted}; min-height: 80px; }
.invoice-doc .header-grid { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid ${INVOICE_THEME.borderLight}; }
.invoice-doc .party-grid { display: flex; gap: 28px; margin-bottom: 14px; }
.invoice-doc .party-col { flex: 1; min-width: 0; }
.invoice-doc .meta-col { flex: 0 0 auto; align-self: flex-start; }
`