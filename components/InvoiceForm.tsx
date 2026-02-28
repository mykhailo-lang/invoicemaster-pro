
import React from 'react';
import { InvoiceData, InvoiceItem, Company } from '../types';
import {
  PlusIcon,
  TrashIcon,
  ArrowPathIcon,
  BuildingOfficeIcon,
  UserIcon,
  ShoppingBagIcon,
  BanknotesIcon,
  TruckIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';
import { fetch1CVariables } from '../services/oneC';

interface Props {
  data: InvoiceData;
  setData: React.Dispatch<React.SetStateAction<InvoiceData>>;
  companies: Company[];
}

const InputField = ({ label, icon: Icon, children, required }: any) => (
  <div className="group">
    <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 transition-colors group-focus-within:text-blue-600">
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}
      {required && <span className="text-red-400">*</span>}
    </label>
    {children}
  </div>
);

const SectionTitle = ({ icon: Icon, title }: { icon: any; title: string }) => (
  <h3 className="text-sm font-black text-gray-800 flex items-center gap-2 uppercase tracking-widest">
    <Icon className="w-4 h-4 text-blue-500" />
    {title}
  </h3>
);

const InvoiceForm: React.FC<Props> = ({ data, setData, companies }) => {
  const [loading1C, setLoading1C] = React.useState(false);

  const handle1CSync = async () => {
    setLoading1C(true);
    try {
      const oneCData = await fetch1CVariables(data.number);
      setData(prev => ({ ...prev, ...oneCData }));
    } finally {
      setLoading1C(false);
    }
  };

  const addItem = () => {
    const newItem: InvoiceItem = {
      id: Math.random().toString(36).substring(2, 11),
      name: '',
      quantity: 1,
      price: 0,
      unit: 'pcs',
      countryOfOrigin: ''
    };
    setData({ ...data, items: [...data.items, newItem] });
  };

  const removeItem = (id: string) => {
    setData({ ...data, items: data.items.filter(i => i.id !== id) });
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setData({
      ...data,
      items: data.items.map(i => i.id === id ? { ...i, [field]: value } : i)
    });
  };

  const inputClass = "w-full bg-gray-50 border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 placeholder:text-gray-300 py-2.5";
  const inputSmall = "w-full bg-white/50 border-gray-100 rounded-lg text-xs";

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* 1C Sync Header */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-5 rounded-2xl shadow-lg shadow-blue-100 text-white mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-bold">Інтеграція 1С</h2>
            <p className="text-blue-100 text-[10px] uppercase tracking-widest font-medium mt-0.5">Автоматичне заповнення</p>
          </div>
          <button
            onClick={handle1CSync}
            disabled={loading1C}
            className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-white/20 group disabled:opacity-50"
          >
            <ArrowPathIcon className={`w-5 h-5 ${loading1C ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
          </button>
        </div>
      </div>

      {/* ===== ДОКУМЕНТ ===== */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-6">
        <SectionTitle icon={BuildingOfficeIcon} title="Документ" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <InputField label="Постачальник" icon={BuildingOfficeIcon} required>
            <select
              value={data.companyId}
              onChange={(e) => setData({ ...data, companyId: e.target.value })}
              className={inputClass}
            >
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </InputField>
          <InputField label="№ Інвойсу" required>
            <input type="text" value={data.number}
              onChange={(e) => setData({ ...data, number: e.target.value })}
              placeholder="24AMG0802" className={inputClass} />
          </InputField>
          <InputField label="Дата документу" required>
            <input type="date" value={data.date}
              onChange={(e) => setData({ ...data, date: e.target.value })}
              className={inputClass} />
          </InputField>
          <InputField label="Валюта" required>
            <select value={data.currency}
              onChange={(e) => setData({ ...data, currency: e.target.value })}
              className={inputClass}>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="UAH">UAH</option>
              <option value="CNY">CNY</option>
            </select>
          </InputField>
        </div>
      </div>

      {/* ===== ПОКУПЕЦЬ / ПЛАТНИК ===== */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
        <SectionTitle icon={UserIcon} title="Покупець / Платник" />
        <InputField label="Назва компанії" required>
          <input type="text" placeholder="Alltag und Gerätetechnik GmbH"
            value={data.receiverName}
            onChange={(e) => setData({ ...data, receiverName: e.target.value })}
            className={inputClass} />
        </InputField>
        <InputField label="Юридична адреса" required>
          <input type="text" placeholder="Musterstraße 12, 10115 Berlin, Germany"
            value={data.receiverAddress}
            onChange={(e) => setData({ ...data, receiverAddress: e.target.value })}
            className={inputClass} />
        </InputField>
        <div className="grid grid-cols-2 gap-4">
          <InputField label="VAT / ІНН">
            <input type="text" value={data.receiverVat}
              onChange={(e) => setData({ ...data, receiverVat: e.target.value })}
              placeholder="DE123456789" className={inputClass} />
          </InputField>
          <InputField label="ЄДРПОУ">
            <input type="text" value={data.receiverEdrpou}
              onChange={(e) => setData({ ...data, receiverEdrpou: e.target.value })}
              className={inputClass} />
          </InputField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <InputField label="Телефон">
            <input type="text" value={data.receiverPhone}
              onChange={(e) => setData({ ...data, receiverPhone: e.target.value })}
              placeholder="+49 30 1234567" className={inputClass} />
          </InputField>
          <InputField label="E-mail">
            <input type="text" value={data.receiverEmail}
              onChange={(e) => setData({ ...data, receiverEmail: e.target.value })}
              placeholder="info@company.de" className={inputClass} />
          </InputField>
        </div>
      </div>

      {/* ===== ПОСТАВКИ / ДОСТАВКА ===== */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
        <SectionTitle icon={TruckIcon} title="Дані поставки" />
        <InputField label="Відправник (Shipper)">
          <input type="text" value={data.shipperName}
            onChange={(e) => setData({ ...data, shipperName: e.target.value })}
            placeholder="AIDITE (Qinhuangdao) International Trade Co., Ltd."
            className={inputClass} />
        </InputField>
        <div className="grid grid-cols-2 gap-4">
          <InputField label="Incoterms">
            <select value={data.incoterms}
              onChange={(e) => setData({ ...data, incoterms: e.target.value })}
              className={inputClass}>
              <option value="">—</option>
              <option value="FOB">FOB</option>
              <option value="CIF">CIF</option>
              <option value="CFR">CFR</option>
              <option value="EXW">EXW</option>
              <option value="DDP">DDP</option>
              <option value="DAP">DAP</option>
              <option value="FCA">FCA</option>
            </select>
          </InputField>
          <InputField label="Місце поставки">
            <input type="text" value={data.incotermsPlace}
              onChange={(e) => setData({ ...data, incotermsPlace: e.target.value })}
              placeholder="Ningbo, China" className={inputClass} />
          </InputField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <InputField label="POL (порт навантаження)">
            <input type="text" value={data.pol}
              onChange={(e) => setData({ ...data, pol: e.target.value })}
              placeholder="Ningbo, China" className={inputClass} />
          </InputField>
          <InputField label="POD (порт розвантаження)">
            <input type="text" value={data.pod}
              onChange={(e) => setData({ ...data, pod: e.target.value })}
              placeholder="Hamburg, Germany" className={inputClass} />
          </InputField>
        </div>
        <InputField label="Місце доставки/розвантаження">
          <input type="text" value={data.deliveryPlace}
            onChange={(e) => setData({ ...data, deliveryPlace: e.target.value })}
            placeholder="Hamburg, Germany" className={inputClass} />
        </InputField>
        <div className="grid grid-cols-3 gap-4">
          <InputField label="B/L No.">
            <input type="text" value={data.blNumber}
              onChange={(e) => setData({ ...data, blNumber: e.target.value })}
              className={inputClass} />
          </InputField>
          <InputField label="Дата коносаменту">
            <input type="date" value={data.blDate}
              onChange={(e) => setData({ ...data, blDate: e.target.value })}
              className={inputClass} />
          </InputField>
          <InputField label="Container No.">
            <input type="text" value={data.containerNumber}
              onChange={(e) => setData({ ...data, containerNumber: e.target.value })}
              placeholder="CMAU1234567" className={inputClass} />
          </InputField>
        </div>
      </div>

      {/* ===== ТОВАРИ ===== */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
        <div className="flex justify-between items-center">
          <SectionTitle icon={ShoppingBagIcon} title="Товарні позиції" />
          <button onClick={addItem}
            className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors">
            <PlusIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {data.items.map((item) => (
            <div key={item.id} className="relative group p-4 bg-gray-50 rounded-xl border border-transparent hover:border-blue-100 hover:bg-white transition-all">
              <button onClick={() => removeItem(item.id)}
                className="absolute -top-2 -right-2 p-1.5 bg-white border border-red-100 text-red-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:text-red-600">
                <TrashIcon className="w-3.5 h-3.5" />
              </button>
              <div className="space-y-3">
                <input
                  className="w-full bg-transparent font-medium text-sm border-none focus:ring-0 p-0 placeholder:text-gray-300"
                  placeholder="Назва товару / послуги..."
                  value={item.name}
                  onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                />
                <div className="grid grid-cols-4 gap-3">
                  <InputField label="Кількість">
                    <input className={inputSmall} type="number" value={item.quantity}
                      onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value))} />
                  </InputField>
                  <InputField label="Ціна">
                    <input className={inputSmall} type="number" value={item.price}
                      onChange={(e) => updateItem(item.id, 'price', parseFloat(e.target.value))} />
                  </InputField>
                  <InputField label="Од. виміру">
                    <input className={inputSmall} type="text" value={item.unit}
                      onChange={(e) => updateItem(item.id, 'unit', e.target.value)} />
                  </InputField>
                  <InputField label="Країна">
                    <input className={inputSmall} type="text" value={item.countryOfOrigin}
                      onChange={(e) => updateItem(item.id, 'countryOfOrigin', e.target.value)}
                      placeholder="China" />
                  </InputField>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ===== РОЗРАХУНКИ ===== */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-6">
        <SectionTitle icon={BanknotesIcon} title="Розрахунки" />
        <div className="grid grid-cols-2 gap-4">
          <InputField label="Вид платежу">
            <input type="text" value={data.paymentType}
              onChange={(e) => setData({ ...data, paymentType: e.target.value })}
              placeholder="T/T bank transfer" className={inputClass} />
          </InputField>
          <InputField label="Договір">
            <input type="text" value={data.contractNumber}
              onChange={(e) => setData({ ...data, contractNumber: e.target.value })}
              className={inputClass} />
          </InputField>
        </div>
        <InputField label="Умови оплати (Payment terms)">
          <textarea rows={2} value={data.paymentTerms}
            onChange={(e) => setData({ ...data, paymentTerms: e.target.value })}
            className={inputClass + " resize-none"}
            placeholder="30% advance, 70% before shipment..." />
        </InputField>
        <div className="grid grid-cols-2 gap-4">
          <InputField label="Ставка ПДВ (%)">
            <input type="number" value={data.vatRate}
              onChange={(e) => setData({ ...data, vatRate: parseFloat(e.target.value) })}
              className={inputClass} />
          </InputField>
          <InputField label="Знижка">
            <div className="flex gap-2">
              <select value={data.discountType}
                onChange={(e) => setData({ ...data, discountType: e.target.value as 'fixed' | 'percent' })}
                className="bg-gray-50 border-gray-200 rounded-xl text-sm w-24 py-2.5">
                <option value="fixed">Сума</option>
                <option value="percent">%</option>
              </select>
              <input type="number" value={data.discount}
                onChange={(e) => setData({ ...data, discount: parseFloat(e.target.value) || 0 })}
                className={inputClass} />
            </div>
          </InputField>
        </div>
        <InputField label="Примітки">
          <textarea rows={2} value={data.notes}
            onChange={(e) => setData({ ...data, notes: e.target.value })}
            className={inputClass + " resize-none"}
            placeholder="Додаткова інформація..." />
        </InputField>
      </div>
    </div>
  );
};

export default InvoiceForm;
