
import { InvoiceData, Company } from '../types';
import { calculateInvoiceTotals } from '../utils/calculations';
import { escapeXml } from '../utils/xml';

/**
 * Generates a basic MXL (1C Spreadsheet XML) format string.
 * This is a simplified version of the 1C:Enterprise spreadsheet format.
 */
export const generateMXL = (data: InvoiceData, company: Company) => {
  const { subtotal, discountAmount, afterDiscount, vatAmount, total } = calculateInvoiceTotals(data);

  const discountLabel = data.discountType === 'percent'
    ? `Знижка (${data.discount}%):`
    : 'Знижка:';

  const mxlContent = `<?xml version="1.0" encoding="UTF-8"?>
<document xmlns="http://v8.1c.ru/8.2/mxl" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <columns>
    <column><width>40</width></column>
    <column><width>250</width></column>
    <column><width>60</width></column>
    <column><width>60</width></column>
    <column><width>100</width></column>
    <column><width>120</width></column>
  </columns>
  <rows>
    <row>
      <c><f>1</f><v xsi:type="xs:string">РАХУНОК-ФАКТУРА № ${escapeXml(data.number)}</v></c>
    </row>
    <row>
      <c><v xsi:type="xs:string">від ${new Date(data.date).toLocaleDateString('uk-UA')}</v></c>
    </row>
    <row></row>
    <row>
      <c><v xsi:type="xs:string">Постачальник: ${escapeXml(company.name)}, ${escapeXml(company.address)}</v></c>
    </row>
    <row>
      <c><v xsi:type="xs:string">Рахунок: ${escapeXml(company.iban)} в ${escapeXml(company.bankName)}, SWIFT: ${escapeXml(company.swift)}</v></c>
    </row>
    <row></row>
    <row>
      <c><v xsi:type="xs:string">Покупець: ${escapeXml(data.receiverName)}, ЄДРПОУ ${escapeXml(data.receiverEdrpou)}, ${escapeXml(data.receiverAddress)}</v></c>
    </row>
    <row></row>
    <row>
      <c><v xsi:type="xs:string">№</v></c>
      <c><v xsi:type="xs:string">Товари (роботи, послуги)</v></c>
      <c><v xsi:type="xs:string">Кількість</v></c>
      <c><v xsi:type="xs:string">Од.</v></c>
      <c><v xsi:type="xs:string">Ціна</v></c>
      <c><v xsi:type="xs:string">Сума</v></c>
    </row>
    ${data.items.map((item, index) => `
    <row>
      <c><v xsi:type="xs:decimal">${index + 1}</v></c>
      <c><v xsi:type="xs:string">${escapeXml(item.name)}</v></c>
      <c><v xsi:type="xs:decimal">${item.quantity}</v></c>
      <c><v xsi:type="xs:string">${escapeXml(item.unit)}</v></c>
      <c><v xsi:type="xs:decimal">${item.price}</v></c>
      <c><v xsi:type="xs:decimal">${item.quantity * item.price}</v></c>
    </row>`).join('')}
    <row></row>
    <row>
      <c></c><c></c><c></c><c></c>
      <c><v xsi:type="xs:string">Підсумок:</v></c>
      <c><v xsi:type="xs:decimal">${subtotal}</v></c>
    </row>${discountAmount > 0 ? `
    <row>
      <c></c><c></c><c></c><c></c>
      <c><v xsi:type="xs:string">${discountLabel}</v></c>
      <c><v xsi:type="xs:decimal">-${discountAmount}</v></c>
    </row>` : ''}
    <row>
      <c></c><c></c><c></c><c></c>
      <c><v xsi:type="xs:string">Разом без ПДВ:</v></c>
      <c><v xsi:type="xs:decimal">${afterDiscount}</v></c>
    </row>
    <row>
      <c></c><c></c><c></c><c></c>
      <c><v xsi:type="xs:string">ПДВ (${data.vatRate}%):</v></c>
      <c><v xsi:type="xs:decimal">${vatAmount}</v></c>
    </row>
    <row>
      <c></c><c></c><c></c><c></c>
      <c><v xsi:type="xs:string">Всього до сплати:</v></c>
      <c><v xsi:type="xs:decimal">${total}</v></c>
    </row>
  </rows>
  <styles>
    <style><id>1</id><font faceName="Arial" height="14" bold="true"/></style>
  </styles>
</document>`;

  const blob = new Blob([mxlContent], { type: 'application/vnd.1c-report+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `invoice_${data.number || 'blank'}.mxl`;
  try {
    document.body.appendChild(link);
    link.click();
  } finally {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};
