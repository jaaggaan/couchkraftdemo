import { DEFAULT_GST_PERCENT, DEFAULT_HSN } from './constants.ts'

export type InvoiceLineInput = {
  name: string
  quantity: number
  unitPrice: number
  hsnCode?: string
  gstPercent?: number
  unit?: string
}

export type InvoiceLineComputed = InvoiceLineInput & {
  lineTotal: number
  taxableValue: number
  cgstRate: number
  sgstRate: number
  cgstAmount: number
  sgstAmount: number
  hsnCode: string
}

export function parseGstPercent(raw?: string | number): number {
  if (typeof raw === 'number' && raw > 0) return raw
  if (typeof raw === 'string') {
    const m = raw.match(/(\d+(?:\.\d+)?)\s*%/)
    if (m) return Number(m[1])
  }
  return DEFAULT_GST_PERCENT
}

export function normalizeHsn(raw?: string): string {
  const s = String(raw || DEFAULT_HSN).replace(/\s+/g, '')
  return s || DEFAULT_HSN
}

/** Build lines; unit prices treated as tax-inclusive (MRP-style). */
export function computeInvoiceLines(
  items: InvoiceLineInput[],
  orderDiscount: number,
): { lines: InvoiceLineComputed[]; subtotal: number; cgstTotal: number; sgstTotal: number } {
  const grossSum = items.reduce((s, it) => s + (Number(it.unitPrice) || 0) * (Number(it.quantity) || 1), 0)
  const discount = Math.min(Math.max(0, orderDiscount), grossSum)

  const lines: InvoiceLineComputed[] = items.map((it) => {
    const qty = Number(it.quantity) || 1
    const unitPrice = Number(it.unitPrice) || 0
    const lineGross = qty * unitPrice
    const discountShare = grossSum > 0 ? (lineGross / grossSum) * discount : 0
    const lineAfterDiscount = Math.max(0, lineGross - discountShare)
    const gstPercent = it.gstPercent ?? DEFAULT_GST_PERCENT
    const half = gstPercent / 2
    const taxableValue = lineAfterDiscount / (1 + gstPercent / 100)
    const cgstAmount = taxableValue * (half / 100)
    const sgstAmount = taxableValue * (half / 100)

    return {
      ...it,
      hsnCode: normalizeHsn(it.hsnCode),
      quantity: qty,
      unitPrice,
      lineTotal: lineAfterDiscount,
      taxableValue,
      cgstRate: half,
      sgstAmount,
      cgstAmount,
      sgstRate: half,
    }
  })

  const subtotal = lines.reduce((s, l) => s + l.taxableValue, 0)
  const cgstTotal = lines.reduce((s, l) => s + l.cgstAmount, 0)
  const sgstTotal = lines.reduce((s, l) => s + l.sgstAmount, 0)

  return { lines, subtotal, cgstTotal, sgstTotal }
}

export function roundInvoiceTotal(
  subtotal: number,
  cgst: number,
  sgst: number,
  targetTotal: number,
): { rounding: number; total: number; balanceDue: number } {
  const unrounded = subtotal + cgst + sgst
  const total = Math.round((targetTotal > 0 ? targetTotal : unrounded) * 100) / 100
  const rounding = Math.round((total - unrounded) * 100) / 100
  return { rounding, total, balanceDue: total }
}

/** ME/26-27/0050 style from order number + date */
export function formatMauryaInvoiceNumber(orderNumber: string, createdAt: string): string {
  const d = new Date(createdAt)
  const y = d.getFullYear()
  const m = d.getMonth() + 1
  const fyStart = m >= 4 ? y : y - 1
  const fyEndShort = String((fyStart + 1) % 100).padStart(2, '0')
  const fyStartShort = String(fyStart % 100).padStart(2, '0')
  const digits = orderNumber.replace(/\D/g, '')
  const serial = digits.slice(-4).padStart(4, '0') || '0001'
  return `ME/${fyStartShort}-${fyEndShort}/${serial}`
}

const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function twoDigits(n: number): string {
  if (n < 10) return ones[n]
  if (n < 20) return teens[n - 10]
  return `${tens[Math.floor(n / 10)]}${ones[n % 10] ? ` ${ones[n % 10]}` : ''}`.trim()
}

function chunkToWords(n: number): string {
  if (n === 0) return ''
  if (n < 100) return twoDigits(n)
  if (n < 1000) {
    const h = Math.floor(n / 100)
    const r = n % 100
    return `${ones[h]} Hundred${r ? ` ${twoDigits(r)}` : ''}`
  }
  return ''
}

/** Indian numbering: crore, lakh, thousand */
export function amountInIndianWords(amount: number): string {
  const rupees = Math.floor(Math.abs(amount))
  const paise = Math.round((Math.abs(amount) - rupees) * 100)
  if (rupees === 0 && paise === 0) return 'Indian Rupee Zero Only'

  const crore = Math.floor(rupees / 10000000)
  const lakh = Math.floor((rupees % 10000000) / 100000)
  const thousand = Math.floor((rupees % 100000) / 1000)
  const hundredRem = rupees % 1000

  const parts: string[] = []
  if (crore) parts.push(`${chunkToWords(crore)} Crore`)
  if (lakh) parts.push(`${chunkToWords(lakh)} Lakh`)
  if (thousand) parts.push(`${chunkToWords(thousand)} Thousand`)
  if (hundredRem) parts.push(chunkToWords(hundredRem))

  let words = `Indian Rupee ${parts.join(' ').replace(/\s+/g, ' ').trim()}`
  if (paise) words += ` And ${twoDigits(paise)} Paise`
  return `${words} Only`
}

export function fmtInr(n: number, decimals = 2): string {
  return (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function fmtDateInvoice(d: string | Date): string {
  const dt = typeof d === 'string' ? new Date(d) : d
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
}