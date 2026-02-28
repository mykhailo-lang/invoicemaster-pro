
import { InvoiceData } from '../types';

export const fetch1CVariables = async (invoiceNumber: string): Promise<Partial<InvoiceData>> => {
  // Симуляція затримки мережі
  await new Promise(resolve => setTimeout(resolve, 800));

  // Mock дані, як прийшли б з 1С
  return {
    number: invoiceNumber || `INV-${Math.floor(Math.random() * 10000)}`,
    date: '2024-07-05',
    currency: 'USD',

    // Організація (Покупець/Платник)
    receiverName: 'Alltag und Gerätetechnik GmbH',
    receiverAddress: 'Musterstraße 12, 10115 Berlin, Germany',
    receiverVat: 'DE298745632',
    receiverPhone: '+49 30 1234567',
    receiverEmail: 'import@alltag-gmbh.de',
    receiverEdrpou: '',

    // Поставка
    shipperName: 'AIDITE (Qinhuangdao) International Trade Co., Ltd.',
    incoterms: 'FOB',
    incotermsPlace: 'Ningbo, China',
    deliveryPlace: 'Hamburg, Germany',
    pol: 'Ningbo, China',
    pod: 'Hamburg, Germany',
    blNumber: 'COSU6283741520',
    blDate: '2024-07-10',
    containerNumber: 'CMAU2345678',

    // Розрахунки
    contractNumber: 'AGT-2024/056',
    paymentType: 'T/T bank transfer',
    paymentTerms: '30% advance payment, 70% against B/L copy',
    vatRate: 0,
    discount: 0,
    discountType: 'fixed' as const,

    // Товари
    items: [
      { id: '1', name: 'Ball Valve DN50 PN16 Full Bore SS316', quantity: 200, price: 12.50, unit: 'pcs', countryOfOrigin: 'China' },
      { id: '2', name: 'Gate Valve DN80 PN25 WCB Body', quantity: 100, price: 28.00, unit: 'pcs', countryOfOrigin: 'China' },
      { id: '3', name: 'Check Valve DN65 PN16 Wafer Type', quantity: 150, price: 8.75, unit: 'pcs', countryOfOrigin: 'China' },
    ]
  };
};
