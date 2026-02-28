
export interface Company {
  id: string;
  name: string;              // Контрагент_Найменування
  logoUrl: string;
  edrpou: string;
  address: string;           // Контрагент_ЮрАдрес
  bankName: string;          // Контрагент_Bank (BENEFICIARY BANK)
  beneficiaryName: string;   // BENEFICIARY NAME (може відрізнятись від name)
  iban: string;              // Контрагент_IBAN (ACCOUNT NO)
  swift: string;             // Контрагент_SWIFT
  bankAddress: string;       // Контрагент_BankAddress
  phone: string;
  email: string;
}

export interface InvoiceItem {
  id: string;
  name: string;              // Строка_НоменклатураНаіменованіеПолное
  quantity: number;          // Строка_Количество
  price: number;             // Строка_Ціна
  unit: string;              // Строка_ЕдІзмер_Анг
  countryOfOrigin: string;   // Строка_СтранаПроісхожденіяНоменклатури
}

export interface Position {
  x: number;
  y: number;
}

export interface ElementPositions {
  logo: Position;
  header: Position;
  seller: Position;
  buyer: Position;
  table: Position;
  stamp: Position;
  footer: Position;
  invoiceDetails: Position;
}

export interface DesignSettings {
  fontFamily: 'sans' | 'serif' | 'mono';
  baseFontSize: number;
  lineThickness: number;
  borderColor: string;
  textColor: string;
  headerColor: string;
}

export interface Template {
  id: string;
  companyId: string;
  name: string;
  title: string;
  accentColor: string;
  layoutType: 'standard' | 'modern' | 'minimal';
  variables: string[];
  elementPositions: ElementPositions;
  design: DesignSettings;
  customLogoUrl?: string;
  stampUrl?: string;
  showStamp: boolean;
  footerText: string;
}

export interface InvoiceData {
  id?: string;
  // --- Дані документу ---
  number: string;             // ВходящійДокумент_Номер
  date: string;               // ВходящійДокумент_Дата_Анг
  dueDate: string;
  companyId: string;
  status: 'draft' | 'sent' | 'paid';

  // --- Дані Покупця/Платника (нашої компанії) ---
  receiverName: string;       // Організація_Найменування
  receiverAddress: string;    // Організація_ЮрАдрес
  receiverVat: string;        // ІНН / VAT number
  receiverPhone: string;      // Організація_Телефон
  receiverEmail: string;      // Організація_EMAIL
  receiverEdrpou: string;

  // --- Дані про поставки ---
  shipperName: string;        // Відправник (Shipper)
  incoterms: string;          // УсловіеПоставки (e.g. "FOB", "CIF")
  incotermsPlace: string;     // МестоПоставки_Анг
  deliveryPlace: string;      // місце розвантаження
  pol: string;                // POL (Port of Loading)
  pod: string;                // POD (Port of Discharge)
  blNumber: string;           // B/L No. (номер коносаменту)
  blDate: string;             // Дата коносаменту
  containerNumber: string;    // Container No.

  // --- Дані про розрахунки ---
  contractNumber: string;
  currency: string;           // Валюта
  paymentType: string;        // Вид платежу (e.g. "T/T bank transfer")
  paymentTerms: string;       // Payment_terms
  vatRate: number;
  discount: number;
  discountType: 'fixed' | 'percent';
  notes: string;

  // --- Товарна номенклатура ---
  items: InvoiceItem[];
}
