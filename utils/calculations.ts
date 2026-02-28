
import { InvoiceData } from '../types';

export function calculateInvoiceTotals(data: InvoiceData) {
  const subtotal = data.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

  const discountAmount = data.discountType === 'percent'
    ? subtotal * (data.discount / 100)
    : data.discount;

  const afterDiscount = subtotal - discountAmount;
  const vatAmount = afterDiscount * (data.vatRate / 100);
  const total = afterDiscount + vatAmount;

  return { subtotal, discountAmount, afterDiscount, vatAmount, total };
}
