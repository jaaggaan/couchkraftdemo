/** Fixed seller & bank details — Maurya Enterprises (ME26-270050 reference). */
export const INVOICE_SELLER = {
  name: 'Maurya Enterprises',
  lines: [
    '5th B cross, kuvempu Extension',
    'Devasandra KR Puram Bengaluru',
    'Karnataka 560036',
    'India',
  ],
  gstin: '29GOIPM2051H1ZR',
  phone: '8073174325',
  email: 'upholstery.homes@gmail.com',
  placeOfSupply: 'Karnataka (29)',
  placeOfSupplyCode: '29',
}

export const INVOICE_BANK = {
  bankName: 'HDFC Bank LTD',
  accountHolder: 'Maurya Enterprises',
  accountNo: '50200121801199',
  ifsc: 'HDFC0008837',
  branch: 'KR Puram',
}

export const INVOICE_TERMS_PAGE2 =
  'Goods once sold are not returnable/exchangeable except with prior approval or in case of verified manufacturing defect.'

export const INVOICE_PAYMENT_TERMS = 'Due on Receipt'

/** Default when line item has no HSN / GST from catalogue */
export const DEFAULT_HSN = '94036000'
export const DEFAULT_GST_PERCENT = 18