import { useMemo, useRef, useState } from 'react'
import { downloadInvoicePdf, downloadInvoiceWord } from './download.ts'
import { normalizeOrderForInvoice } from './normalize-order.ts'
import {
  INVOICE_BANK,
  INVOICE_PAYMENT_TERMS,
  INVOICE_SELLER,
  INVOICE_TERMS_PAGE2,
} from './constants.ts'
import {
  amountInIndianWords,
  computeInvoiceLines,
  fmtDateInvoice,
  fmtInr,
  formatMauryaInvoiceNumber,
  parseGstPercent,
  roundInvoiceTotal,
  type InvoiceLineInput,
} from './math.ts'

function addrLines(address: Record<string, unknown> | null | undefined, contact: Record<string, unknown> | null | undefined) {
  const a = address && typeof address === 'object' ? address : {}
  const parts = [
    a.line1 || a.line_1,
    a.line2 || a.line_2,
    a.city,
    a.state || a.region,
    a.postalCode || a.pincode || a.postal_code,
    a.country || 'India',
  ]
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter(Boolean)
  const name = String(contact?.name || a.name || 'Customer')
  const gstin = String(a.gstin || a.gstIN || contact?.gstin || '').trim()
  return { name, lines: parts, gstin, phone: String(contact?.phone || a.phone || ''), email: String(contact?.email || '') }
}

function toLineInputs(items: unknown[]): InvoiceLineInput[] {
  return items.map((raw) => {
    const it = raw as Record<string, unknown>
    const customization = it.customization as Record<string, unknown> | undefined
    return {
      name: String(it.name || 'Item'),
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.unitPrice) || 0,
      hsnCode: String(it.hsnCode || it.hsn_code || customization?.hsnCode || ''),
      gstPercent: parseGstPercent(String(it.gstSlab || it.gst_slab || '')),
      unit: String(it.unit || 'Nos'),
    }
  })
}

const cellPad = { padding: '6px 8px', borderBottom: '1px solid #e5e5e5', verticalAlign: 'top' as const }
const thStyle = { ...cellPad, fontSize: 10, fontWeight: 600, borderBottom: '1px solid #333', textAlign: 'left' as const }

export function MauryaTaxInvoice({ order: rawOrder, onClose }: { order: Record<string, unknown>; onClose?: () => void }) {
  const printRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState<'pdf' | 'word' | null>(null)
  const [downloadError, setDownloadError] = useState('')
  const order = useMemo(() => normalizeOrderForInvoice(rawOrder), [rawOrder])
  const contact = (order.contact || {}) as Record<string, unknown>
  const address = (order.address || order.shippingAddress || {}) as Record<string, unknown>
  const billTo = addrLines(address, contact)
  const createdAt = String(order.createdAt || new Date().toISOString())
  const invoiceNo = formatMauryaInvoiceNumber(String(order.number || 'CK'), createdAt)
  const invoiceDate = fmtDateInvoice(createdAt)
  const items = Array.isArray(order.items) ? order.items : [] as unknown[]
  const discount = Number(order.discount) || 0
  const orderTotal = Number(order.total) || 0

  const { lines, subtotal, cgstTotal, sgstTotal } = useMemo(
    () => computeInvoiceLines(toLineInputs(items), discount),
    [items, discount],
  )
  const { rounding, total, balanceDue } = useMemo(
    () => roundInvoiceTotal(subtotal, cgstTotal, sgstTotal, orderTotal),
    [subtotal, cgstTotal, sgstTotal, orderTotal],
  )
  const paid = String(order.paymentStatus || '').toLowerCase() === 'paid'
  const dueAmount = paid ? 0 : balanceDue

  const safeFile = `Tax_Invoice_${invoiceNo.replace(/\//g, '-')}`

  const runDownload = async (kind: 'pdf' | 'word') => {
    const el = printRef.current
    if (!el) return
    setDownloadError('')
    setBusy(kind)
    try {
      if (kind === 'pdf') await downloadInvoicePdf(el, `${safeFile}.pdf`)
      else downloadInvoiceWord(el, `${safeFile}.doc`)
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed. Try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="maurya-invoice-shell" style={{ background: '#fff', borderRadius: 12, padding: 16 }}>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginBottom: 12, flexWrap: 'wrap' }}>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => void runDownload('pdf')}
          style={{
            padding: '10px 18px',
            borderRadius: 8,
            border: 'none',
            background: '#0f62fe',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            cursor: busy ? 'wait' : 'pointer',
            opacity: busy === 'pdf' ? 0.7 : 1,
          }}
        >
          {busy === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}
        </button>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => void runDownload('word')}
          style={{
            padding: '10px 18px',
            borderRadius: 8,
            border: '1px solid #0f62fe',
            background: '#fff',
            color: '#0f62fe',
            fontWeight: 600,
            fontSize: 13,
            cursor: busy ? 'wait' : 'pointer',
            opacity: busy === 'word' ? 0.7 : 1,
          }}
        >
          {busy === 'word' ? 'Preparing Word…' : 'Download Word (.doc)'}
        </button>
        {onClose && (
          <button type="button" onClick={onClose} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #ccc', background: '#fff', cursor: 'pointer' }}>
            Close
          </button>
        )}
      </div>
      {downloadError ? <p style={{ color: '#b91c1c', fontSize: 12, marginBottom: 8 }}>{downloadError}</p> : null}

      <div ref={printRef} style={{ maxWidth: 820, margin: '0 auto', fontFamily: 'Helvetica, Arial, sans-serif', color: '#111', fontSize: 11, background: '#fff' }}>
        {/* Page 1 */}
        <section className="invoice-page" style={{ background: '#fff', padding: 28, boxShadow: '0 4px 24px rgba(0,0,0,0.08)', borderRadius: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{INVOICE_SELLER.name}</div>
              {INVOICE_SELLER.lines.map((l) => (
                <div key={l} style={{ lineHeight: 1.45 }}>
                  {l}
                </div>
              ))}
              <div style={{ marginTop: 6 }}>GSTIN {INVOICE_SELLER.gstin}</div>
              <div>{INVOICE_SELLER.phone}</div>
              <div>{INVOICE_SELLER.email}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 22, fontWeight: 300, letterSpacing: '0.02em', marginBottom: 8 }}>TAX INVOICE</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}># {invoiceNo}</div>
              <div style={{ marginTop: 16, fontSize: 11, color: '#555' }}>Balance Due</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>₹{fmtInr(dueAmount, 2)}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 10, color: '#666' }}>Bill To</div>
              <div style={{ fontWeight: 600 }}>{billTo.name}</div>
              {billTo.lines.map((l) => (
                <div key={l}>{l}</div>
              ))}
              {billTo.gstin ? <div style={{ marginTop: 4 }}>GSTIN {billTo.gstin}</div> : null}
              {billTo.phone ? <div>{billTo.phone}</div> : null}
            </div>
            <div>
              <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 10, color: '#666' }}>Ship To</div>
              <div style={{ fontWeight: 600 }}>{billTo.name}</div>
              {billTo.lines.map((l) => (
                <div key={l}>{l}</div>
              ))}
              {billTo.gstin ? <div style={{ marginTop: 4 }}>GSTIN {billTo.gstin}</div> : null}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 32, marginBottom: 12, fontSize: 10 }}>
            <div>
              <strong>Invoice Date :</strong> {invoiceDate}
            </div>
            <div>
              <strong>Terms :</strong> {INVOICE_PAYMENT_TERMS}
            </div>
            <div>
              <strong>Due Date :</strong> {invoiceDate}
            </div>
          </div>
          <div style={{ marginBottom: 12, fontSize: 10 }}>
            <strong>Place Of Supply:</strong> {INVOICE_SELLER.placeOfSupply}
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
            <thead>
              <tr>
                <th style={thStyle}>#</th>
                <th style={thStyle}>Description</th>
                <th style={thStyle}>HSN/SAC</th>
                <th style={thStyle}>Qty</th>
                <th style={thStyle}>Rate</th>
                <th style={thStyle}>CGST</th>
                <th style={thStyle}>SGST</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={i}>
                  <td style={cellPad}>{i + 1}</td>
                  <td style={{ ...cellPad, fontWeight: 600 }}>{line.name}</td>
                  <td style={cellPad}>{line.hsnCode}</td>
                  <td style={cellPad}>
                    {line.quantity} {line.unit || 'Nos'}
                  </td>
                  <td style={cellPad}>{fmtInr(line.unitPrice, 2)}</td>
                  <td style={cellPad}>
                    <div>{fmtInr(line.cgstAmount, 2)}</div>
                    <div style={{ fontSize: 9, color: '#666' }}>{line.cgstRate}%</div>
                  </td>
                  <td style={cellPad}>
                    <div>{fmtInr(line.sgstAmount, 2)}</div>
                    <div style={{ fontSize: 9, color: '#666' }}>{line.sgstRate}%</div>
                  </td>
                  <td style={{ ...cellPad, textAlign: 'right' }}>{fmtInr(line.lineTotal, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <table style={{ width: 260, fontSize: 11, borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '4px 8px' }}>Sub Total</td>
                  <td style={{ padding: '4px 8px', textAlign: 'right' }}>{fmtInr(subtotal, 2)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 8px' }}>CGST ({lines[0]?.cgstRate ?? 9}%)</td>
                  <td style={{ padding: '4px 8px', textAlign: 'right' }}>{fmtInr(cgstTotal, 2)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 8px' }}>SGST ({lines[0]?.sgstRate ?? 9}%)</td>
                  <td style={{ padding: '4px 8px', textAlign: 'right' }}>{fmtInr(sgstTotal, 2)}</td>
                </tr>
                {Math.abs(rounding) >= 0.01 && (
                  <tr>
                    <td style={{ padding: '4px 8px' }}>Rounding</td>
                    <td style={{ padding: '4px 8px', textAlign: 'right' }}>{fmtInr(rounding, 2)}</td>
                  </tr>
                )}
                <tr>
                  <td style={{ padding: '6px 8px', fontWeight: 700, borderTop: '1px solid #333' }}>Total</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, borderTop: '1px solid #333' }}>
                    ₹{fmtInr(total, 2)}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 8px', fontWeight: 700 }}>Balance Due</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>₹{fmtInr(dueAmount, 2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 20, fontSize: 11 }}>
            <strong>Total In Words:</strong>
            <div style={{ marginTop: 4, fontStyle: 'italic' }}>{amountInIndianWords(total)}</div>
          </div>

          <p style={{ marginTop: 20, fontSize: 11 }}>Thanks for your business.</p>

          <div style={{ marginTop: 12, fontSize: 10, lineHeight: 1.55 }}>
            <div>
              <strong>Bank Name :</strong> {INVOICE_BANK.bankName}
            </div>
            <div>
              <strong>Acc Holder Name :</strong> {INVOICE_BANK.accountHolder}
            </div>
            <div>
              <strong>Account No. :</strong> {INVOICE_BANK.accountNo}
            </div>
            <div>
              <strong>IFSC Code :</strong> {INVOICE_BANK.ifsc}
            </div>
            <div>
              <strong>Branch :</strong> {INVOICE_BANK.branch}
            </div>
          </div>
        </section>

        {/* Page 2 */}
        <section className="invoice-page" style={{ background: '#fff', padding: 28, marginTop: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.08)', borderRadius: 4, minHeight: 120 }}>
          <p style={{ fontSize: 11, lineHeight: 1.6 }}>{INVOICE_TERMS_PAGE2}</p>
        </section>
      </div>
    </div>
  )
}