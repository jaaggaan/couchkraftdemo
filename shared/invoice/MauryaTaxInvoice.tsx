import { useMemo, useRef, useState, type ReactNode } from 'react'
import { downloadInvoicePdf, downloadInvoiceWord } from './download.ts'
import { INVOICE_DOC_CSS } from './invoice-theme.ts'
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

function cgstLabel(rate: number) {
  const r = rate % 1 === 0 ? String(rate) : String(rate)
  return `CGST${r} (${rate}%)`
}

function sgstLabel(rate: number) {
  const r = rate % 1 === 0 ? String(rate) : String(rate)
  return `SGST${r} (${rate}%)`
}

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
  const items = Array.isArray(order.items) ? order.items : ([] as unknown[])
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
  const halfRate = lines[0]?.cgstRate ?? 9

  const safeFile = `Tax_Invoice_${invoiceNo.replace(/\//g, '-')}`

  const runDownload = async (kind: 'pdf' | 'word') => {
    const el = printRef.current
    if (!el) return
    setDownloadError('')
    setBusy(kind)
    try {
      if (kind === 'pdf') await downloadInvoicePdf(el, `${safeFile}.pdf`)
      else downloadInvoiceWord(el, `${safeFile}.doc`, INVOICE_DOC_CSS)
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed. Try again.')
    } finally {
      setBusy(null)
    }
  }

  const PartyBlock = ({ title }: { title: string }) => (
    <div className="party-col">
      <div className="section-label">{title}</div>
      <div className="party-name">{billTo.name}</div>
      {billTo.lines.map((l) => (
        <div key={`${title}-${l}`} className="party-line">
          {l}
        </div>
      ))}
      {billTo.gstin ? <div className="party-line">GSTIN {billTo.gstin}</div> : null}
      {title === 'Bill To' && billTo.phone ? <div className="party-line">{billTo.phone}</div> : null}
    </div>
  )

  return (
    <div className="maurya-invoice-shell" style={{ background: '#f5f5f5', borderRadius: 12, padding: 16 }}>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginBottom: 12, flexWrap: 'wrap' }}>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => void runDownload('pdf')}
          style={{
            padding: '10px 18px',
            borderRadius: 8,
            border: 'none',
            background: '#343a40',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            cursor: busy ? 'wait' : 'pointer',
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
            border: '1px solid #343a40',
            background: '#fff',
            color: '#343a40',
            fontWeight: 600,
            fontSize: 13,
            cursor: busy ? 'wait' : 'pointer',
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

      <div ref={printRef}>
        <style>{INVOICE_DOC_CSS}</style>
        <Div className="invoice-doc invoice-page" style={{ background: '#fff', padding: '32px 36px', maxWidth: 820, margin: '0 auto' }}>
          <Div className="header-grid">
            <Div>
              <div className="seller-name">{INVOICE_SELLER.name}</div>
              {INVOICE_SELLER.lines.map((l) => (
                <Div key={l} className="seller-line">
                  {l}
                </Div>
              ))}
              <Div className="seller-line">GSTIN {INVOICE_SELLER.gstin}</Div>
              <Div className="seller-line">{INVOICE_SELLER.phone}</Div>
              <Div className="seller-line">{INVOICE_SELLER.email}</Div>
            </Div>
            <Div style={{ textAlign: 'right' }}>
              <h1 className="title-tax">TAX INVOICE</h1>
              <Div className="inv-number"># {invoiceNo}</Div>
              <Div className="balance-label">Balance Due</Div>
              <Div className="balance-amount">₹{fmtInr(dueAmount, 2)}</Div>
            </Div>
          </Div>

          <Div className="party-grid">
            <PartyBlock title="Bill To" />
            <PartyBlock title="Ship To" />
            <Div className="meta-col">
              <Div className="meta-row">
                <span>Invoice Date :</span>
                <span>{invoiceDate}</span>
              </Div>
              <Div className="meta-row">
                <span>Terms :</span>
                <span>{INVOICE_PAYMENT_TERMS}</span>
              </Div>
              <Div className="meta-row">
                <span>Due Date :</span>
                <span>{invoiceDate}</span>
              </Div>
            </Div>
          </Div>

          <Div className="supply-line">
            <strong>Place Of Supply:</strong> {INVOICE_SELLER.placeOfSupply}
          </Div>

          <table className="items">
            <thead>
              <tr>
                <th style={{ width: 28 }}>#</th>
                <th>Description</th>
                <th style={{ width: 72 }}>HSN/SAC</th>
                <th style={{ width: 64 }}>Qty</th>
                <th style={{ width: 56 }}>Rate</th>
                <th style={{ width: 64 }}>CGST</th>
                <th style={{ width: 64 }}>SGST</th>
                <th style={{ width: 76 }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td className="desc">{line.name}</td>
                  <td>{line.hsnCode}</td>
                  <td>
                    {line.quantity} {line.unit || 'Nos'}
                  </td>
                  <td>{fmtInr(line.unitPrice, 2)}</td>
                  <td>
                    {fmtInr(line.cgstAmount, 2)}
                    <div className="tax-pct">{line.cgstRate}%</div>
                  </td>
                  <td>
                    {fmtInr(line.sgstAmount, 2)}
                    <div className="tax-pct">{line.sgstRate}%</div>
                  </td>
                  <td className="amt">{fmtInr(line.lineTotal, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="totals">
            <tbody>
              <tr>
                <td>Sub Total</td>
                <td>{fmtInr(subtotal, 2)}</td>
              </tr>
              <tr>
                <td>{cgstLabel(halfRate)}</td>
                <td>{fmtInr(cgstTotal, 2)}</td>
              </tr>
              <tr>
                <td>{sgstLabel(halfRate)}</td>
                <td>{fmtInr(sgstTotal, 2)}</td>
              </tr>
              {Math.abs(rounding) >= 0.01 && (
                <tr>
                  <td>Rounding</td>
                  <td>{fmtInr(rounding, 2)}</td>
                </tr>
              )}
              <tr className="total-line">
                <td>Total</td>
                <td>₹{fmtInr(total, 2)}</td>
              </tr>
              <tr className="balance-due">
                <td>Balance Due</td>
                <td>₹{fmtInr(dueAmount, 2)}</td>
              </tr>
            </tbody>
          </table>

          <Div className="words-block">
            <strong>Total In Words:</strong>
            <em>{amountInIndianWords(total)}</em>
          </Div>

          <Div className="bank-block">
            <p style={{ margin: '0 0 10px' }}>Thanks for your business.</p>
            <div>
              <strong>Bank Name :</strong> <span>{INVOICE_BANK.bankName}</span>
            </div>
            <div>
              <strong>Acc Holder Name :</strong> <span>{INVOICE_BANK.accountHolder}</span>
            </div>
            <div>
              <strong>Account No. :</strong> <span>{INVOICE_BANK.accountNo}</span>
            </div>
            <div>
              <strong>IFSC Code :</strong> <span>{INVOICE_BANK.ifsc}</span>
            </div>
            <div>
              <strong>Branch :</strong> <span>{INVOICE_BANK.branch}</span>
            </div>
          </Div>

          <Div className="page-2">{INVOICE_TERMS_PAGE2}</Div>
        </Div>
      </div>
    </div>
  )
}

function Div({ children, className, style }: { children?: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={className} style={style}>
      {children}
    </div>
  )
}