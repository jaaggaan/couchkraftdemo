/** Prepare API order rows for invoice rendering (safe items + address). */
export function normalizeOrderForInvoice(order: Record<string, unknown>): Record<string, unknown> {
  let items: unknown = order.items
  if (typeof items === 'string') {
    try {
      items = JSON.parse(items) as unknown
    } catch {
      items = []
    }
  }
  if (!Array.isArray(items)) items = []

  const shipping = order.shippingAddress ?? order.address
  return {
    ...order,
    items,
    address: shipping && typeof shipping === 'object' ? shipping : null,
    contact: order.contact && typeof order.contact === 'object' ? order.contact : {},
  }
}