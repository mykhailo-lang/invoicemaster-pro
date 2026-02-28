
import { InvoiceData, Company } from '../types';
import { calculateInvoiceTotals } from '../utils/calculations';
import { escapeXml } from '../utils/xml';

/**
 * Generates structured XML for import into 1C:Enterprise via ЧтениеXML.
 *
 * Tag naming maps to 1C constructor variables (Реквізити конструктора):
 *
 * Покупець/Платник:
 *   Організація_Найменування, Організація_ЮрАдрес, ІНН,
 *   Організація_Телефон, Організація_EMAIL
 *
 * Контрагент/Постачальник:
 *   Контрагент_Найменування, Контрагент_ЮрАдрес,
 *   Контрагент_Bank, Контрагент_IBAN, Контрагент_SWIFT,
 *   Контрагент_BankAddress
 *
 * Документ:
 *   ВходящійДокумент_Номер, ВходящійДокумент_Дата_Анг, Валюта
 *
 * Поставки:
 *   Відправник, УсловіеПоставки, МестоПоставки_Анг,
 *   POL, POD, B/L_No, ДатаКоносамента, Container_No
 *
 * Розрахунки:
 *   Ітого_Сумма, Payment_terms
 *
 * Товарні позиції:
 *   Строка_НоменклатураНаіменованіеПолное, Строка_ЕдІзмер_Анг,
 *   Строка_Ціна, Строка_Количество, Строка_СтранаПроісхожденіяНоменклатури
 */
export const generateXML = (data: InvoiceData, company: Company) => {
  const { subtotal, discountAmount, afterDiscount, vatAmount, total } = calculateInvoiceTotals(data);

  const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<Інвойс>
  <Документ>
    <ВходящійДокумент_Номер>${escapeXml(data.number)}</ВходящійДокумент_Номер>
    <ВходящійДокумент_Дата_Анг>${escapeXml(data.date)}</ВходящійДокумент_Дата_Анг>
    <Валюта>${escapeXml(data.currency)}</Валюта>
    <НазваДокументу>${escapeXml('INVOICE')}</НазваДокументу>
  </Документ>

  <Контрагент>
    <Контрагент_Найменування>${escapeXml(company.name)}</Контрагент_Найменування>
    <Контрагент_ЮрАдрес>${escapeXml(company.address)}</Контрагент_ЮрАдрес>
    <Контрагент_Bank>${escapeXml(company.bankName)}</Контрагент_Bank>
    <Контрагент_BeneficiaryName>${escapeXml(company.beneficiaryName)}</Контрагент_BeneficiaryName>
    <Контрагент_IBAN>${escapeXml(company.iban)}</Контрагент_IBAN>
    <Контрагент_SWIFT>${escapeXml(company.swift)}</Контрагент_SWIFT>
    <Контрагент_BankAddress>${escapeXml(company.bankAddress)}</Контрагент_BankAddress>
    <Контрагент_Телефон>${escapeXml(company.phone)}</Контрагент_Телефон>
    <Контрагент_Email>${escapeXml(company.email)}</Контрагент_Email>
  </Контрагент>

  <Організація>
    <Організація_Найменування>${escapeXml(data.receiverName)}</Організація_Найменування>
    <Організація_ЮрАдрес>${escapeXml(data.receiverAddress)}</Організація_ЮрАдрес>
    <ІНН>${escapeXml(data.receiverVat)}</ІНН>
    <Організація_Телефон>${escapeXml(data.receiverPhone)}</Організація_Телефон>
    <Організація_EMAIL>${escapeXml(data.receiverEmail)}</Організація_EMAIL>
  </Організація>

  <Поставка>
    <Відправник>${escapeXml(data.shipperName)}</Відправник>
    <УсловіеПоставки>${escapeXml(data.incoterms)}</УсловіеПоставки>
    <МестоПоставки_Анг>${escapeXml(data.incotermsPlace)}</МестоПоставки_Анг>
    <МестоРозвантаження>${escapeXml(data.deliveryPlace)}</МестоРозвантаження>
    <POL>${escapeXml(data.pol)}</POL>
    <POD>${escapeXml(data.pod)}</POD>
    <BL_No>${escapeXml(data.blNumber)}</BL_No>
    <ДатаКоносамента>${escapeXml(data.blDate)}</ДатаКоносамента>
    <Container_No>${escapeXml(data.containerNumber)}</Container_No>
  </Поставка>

  <ТоварніПозиції>
${data.items.map((item, index) => `    <Позиція>
      <НомерРядка>${index + 1}</НомерРядка>
      <Строка_НоменклатураНаіменованіеПолное>${escapeXml(item.name)}</Строка_НоменклатураНаіменованіеПолное>
      <Строка_Количество>${item.quantity}</Строка_Количество>
      <Строка_ЕдІзмер_Анг>${escapeXml(item.unit)}</Строка_ЕдІзмер_Анг>
      <Строка_Ціна>${item.price}</Строка_Ціна>
      <Строка_Сума>${(item.quantity * item.price).toFixed(2)}</Строка_Сума>
      <Строка_СтранаПроісхожденіяНоменклатури>${escapeXml(item.countryOfOrigin)}</Строка_СтранаПроісхожденіяНоменклатури>
    </Позиція>`).join('\n')}
  </ТоварніПозиції>

  <Розрахунки>
    <Payment_terms>${escapeXml(data.paymentTerms)}</Payment_terms>
    <ВидПлатежу>${escapeXml(data.paymentType)}</ВидПлатежу>
    <Підсумок>${subtotal.toFixed(2)}</Підсумок>
    <ТипЗнижки>${data.discountType === 'percent' ? 'Відсоток' : 'Сума'}</ТипЗнижки>
    <ЗнижкаСума>${discountAmount.toFixed(2)}</ЗнижкаСума>
    <СтавкаПДВ>${data.vatRate}</СтавкаПДВ>
    <СумаПДВ>${vatAmount.toFixed(2)}</СумаПДВ>
    <Ітого_Сумма>${total.toFixed(2)}</Ітого_Сумма>
  </Розрахунки>
</Інвойс>`;

  const blob = new Blob([xmlContent], { type: 'application/xml; charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `invoice_${data.number || 'blank'}.xml`;
  try {
    document.body.appendChild(link);
    link.click();
  } finally {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};
