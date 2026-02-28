
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { InvoiceData, Company, Template, Position, InvoiceItem } from '../types';
import { calculateInvoiceTotals } from '../utils/calculations';

interface EditableTextProps {
  value: string | number;
  onChange: (value: string) => void;
  className?: string;
  multiline?: boolean;
  style?: React.CSSProperties;
}

const EditableText: React.FC<EditableTextProps> = ({ value, onChange, className = "", multiline = false, style }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localValue, setLocalValue] = useState(String(value));

  useEffect(() => { setLocalValue(String(value)); }, [value]);

  const handleBlur = () => { setIsEditing(false); onChange(localValue); };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !multiline) handleBlur();
    if (e.key === 'Escape') { setLocalValue(String(value)); setIsEditing(false); }
  };

  if (isEditing) {
    const commonProps = {
      value: localValue,
      onChange: (e: any) => setLocalValue(e.target.value),
      onBlur: handleBlur,
      onKeyDown: handleKeyDown,
      autoFocus: true,
      style: { ...style, color: 'inherit', font: 'inherit', width: '100%', border: 'none', background: 'rgba(59, 130, 246, 0.1)', outline: '2px solid #3b82f6', borderRadius: '2px' },
      className: className
    };
    return multiline ? <textarea {...commonProps} rows={4} /> : <input {...commonProps} />;
  }

  return (
    <span onClick={() => setIsEditing(true)} className={`cursor-text hover:bg-blue-50/50 rounded transition-colors px-1 -mx-1 inline-block ${className}`} style={style}>
      {value || <span className="text-gray-300 italic opacity-50">...</span>}
    </span>
  );
};

// ==================== DRAGGABLE ELEMENT ====================

interface DraggableProps {
  id: keyof Template['elementPositions'];
  position: Position;
  onPositionChange: (id: keyof Template['elementPositions'], pos: Position) => void;
  designMode: boolean;
  children: React.ReactNode;
  /** max width in % of container */
  widthPercent?: number;
}

const CONTAINER_W = 800;
const CONTAINER_H = 1130;

const DraggableElement: React.FC<DraggableProps> = ({ id, position, onPositionChange, designMode, children, widthPercent }) => {
  const [isDragging, setIsDragging] = useState(false);
  const startPos = useRef({ x: 0, y: 0 });
  const startElPos = useRef({ x: 0, y: 0 });

  const onMouseDown = (e: React.MouseEvent) => {
    if (!designMode) return;
    setIsDragging(true);
    startPos.current = { x: e.clientX, y: e.clientY };
    startElPos.current = { x: position.x, y: position.y };
    e.preventDefault();
  };

  useEffect(() => {
    if (!isDragging) return;
    const onMouseMove = (e: MouseEvent) => {
      const dx = ((e.clientX - startPos.current.x) / CONTAINER_W) * 100;
      const dy = ((e.clientY - startPos.current.y) / CONTAINER_H) * 100;
      onPositionChange(id, {
        x: Math.max(0, Math.min(95, startElPos.current.x + dx)),
        y: Math.max(0, Math.min(98, startElPos.current.y + dy))
      });
    };
    const onMouseUp = () => setIsDragging(false);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging, id, onPositionChange]);

  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        position: 'absolute',
        left: `${position.x}%`,
        top: `${position.y}%`,
        cursor: designMode ? 'move' : 'default',
        zIndex: isDragging ? 50 : 10,
        maxWidth: widthPercent ? `${widthPercent}%` : undefined,
      }}
      className={designMode ? 'p-1 border border-dashed border-blue-400 bg-blue-50/10 hover:bg-blue-50/30' : ''}
    >
      {designMode && (
        <span className="absolute -top-4 left-0 text-[8px] font-bold text-blue-500 bg-blue-50 px-1 rounded whitespace-nowrap">{id}</span>
      )}
      {children}
    </div>
  );
};

// ==================== MAIN COMPONENT ====================

interface Props {
  data: InvoiceData;
  company: Company;
  template: Template;
  onTemplateUpdate?: (updates: Partial<Template>) => void;
  onInvoiceUpdate?: (updates: Partial<InvoiceData>) => void;
  onCompanyUpdate?: (updates: Partial<Company>) => void;
  designMode: boolean;
}

const InvoicePreview: React.FC<Props> = ({ data, company, template, designMode, onTemplateUpdate, onInvoiceUpdate, onCompanyUpdate }) => {
  const { subtotal, discountAmount, vatAmount, total } = calculateInvoiceTotals(data);
  const pos = template.elementPositions;

  const handlePos = useCallback((id: keyof Template['elementPositions'], p: Position) => {
    onTemplateUpdate?.({ elementPositions: { ...template.elementPositions, [id]: p } });
  }, [template, onTemplateUpdate]);

  const containerStyle: React.CSSProperties = {
    fontFamily: template.design.fontFamily === 'serif' ? 'Georgia, serif' : (template.design.fontFamily === 'mono' ? 'Courier New, monospace' : 'Arial, Helvetica, sans-serif'),
    fontSize: `${template.design.baseFontSize}px`,
    color: '#000',
    backgroundColor: 'white',
    width: `${CONTAINER_W}px`,
    height: `${CONTAINER_H}px`,
    position: 'relative',
    overflow: 'hidden',
    boxShadow: '0 0 40px rgba(0,0,0,0.05)',
  };

  return (
    <div id="invoice-render-area" style={containerStyle}>

      {/* LOGO — top left (customLogoUrl has priority over company logo) */}
      <DraggableElement id="logo" position={pos.logo} onPositionChange={handlePos} designMode={designMode}>
        {(template.customLogoUrl || company.logoUrl) ? (
          <img src={template.customLogoUrl || company.logoUrl} alt="Logo" style={{ maxWidth: '90px', maxHeight: '70px', objectFit: 'contain' }} />
        ) : (
          <div style={{ width: '90px', height: '50px', border: '1px dashed #ccc', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '8px', color: '#aaa', textTransform: 'uppercase' }}>
            Logo
          </div>
        )}
      </DraggableElement>

      {/* SELLER / Company info — top center area */}
      <DraggableElement id="seller" position={pos.seller} onPositionChange={handlePos} designMode={designMode} widthPercent={65}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '2px' }}>
            <EditableText value={company.name} onChange={(v) => onCompanyUpdate?.({ name: v })} />
          </h2>
          <div style={{ fontSize: '9px', lineHeight: 1.4, opacity: 0.8 }}>
            <p><EditableText value={company.address} onChange={(v) => onCompanyUpdate?.({ address: v })} multiline /></p>
            {company.phone && <p>Tel: {company.phone}</p>}
            {company.email && <p>Email: {company.email}</p>}
          </div>
        </div>
      </DraggableElement>

      {/* HEADER / Invoice title */}
      <DraggableElement id="header" position={pos.header} onPositionChange={handlePos} designMode={designMode}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 900, textDecoration: 'underline', textUnderlineOffset: '6px', letterSpacing: '2px' }}>
            <EditableText value={template.title} onChange={(v) => onTemplateUpdate?.({ title: v })} />
          </h1>
        </div>
      </DraggableElement>

      {/* BUYER — left side */}
      <DraggableElement id="buyer" position={pos.buyer} onPositionChange={handlePos} designMode={designMode} widthPercent={50}>
        <div style={{ lineHeight: 1.4 }}>
          <p style={{ fontWeight: 'bold', fontSize: '11px', marginBottom: '3px' }}>
            TO: <EditableText value={data.receiverName} onChange={(v) => onInvoiceUpdate?.({ receiverName: v })} />
          </p>
          <div style={{ fontSize: '10px' }}>
            <EditableText value={data.receiverAddress} onChange={(v) => onInvoiceUpdate?.({ receiverAddress: v })} multiline />
            {data.receiverVat && (
              <p>VAT: <EditableText value={data.receiverVat} onChange={(v) => onInvoiceUpdate?.({ receiverVat: v })} /></p>
            )}
            {data.receiverPhone && (
              <p>Tel: <EditableText value={data.receiverPhone} onChange={(v) => onInvoiceUpdate?.({ receiverPhone: v })} /></p>
            )}
            {data.receiverEmail && (
              <p>Email: <EditableText value={data.receiverEmail} onChange={(v) => onInvoiceUpdate?.({ receiverEmail: v })} /></p>
            )}
          </div>
        </div>
      </DraggableElement>

      {/* INVOICE DETAILS — right side */}
      <DraggableElement id="invoiceDetails" position={pos.invoiceDetails} onPositionChange={handlePos} designMode={designMode}>
        <div style={{ textAlign: 'right', fontSize: '11px', lineHeight: 1.5 }}>
          <p style={{ fontWeight: 'bold', fontStyle: 'italic' }}>
            INVOICE No: <EditableText value={data.number} onChange={(v) => onInvoiceUpdate?.({ number: v })} />
          </p>
          <p style={{ fontWeight: 'bold' }}>
            DATE: <EditableText value={data.date} onChange={(v) => onInvoiceUpdate?.({ date: v })} />
          </p>
          {data.dueDate && (
            <p>DUE DATE: <EditableText value={data.dueDate} onChange={(v) => onInvoiceUpdate?.({ dueDate: v })} /></p>
          )}
        </div>
      </DraggableElement>

      {/* TABLE — items */}
      <DraggableElement id="table" position={pos.table} onPositionChange={handlePos} designMode={designMode} widthPercent={92}>
        <div style={{ width: '700px' }}>
          {/* Shipping & Payment info — above table */}
          <div style={{ fontSize: '9px', marginBottom: '8px', lineHeight: 1.6 }}>
            {data.paymentTerms && (
              <p><span style={{ fontWeight: 'bold' }}>Payment terms: </span>
                <EditableText value={data.paymentTerms} onChange={(v) => onInvoiceUpdate?.({ paymentTerms: v })} />
              </p>
            )}
            {data.shipperName && (
              <p><span style={{ fontWeight: 'bold' }}>Shipper: </span>
                <EditableText value={data.shipperName} onChange={(v) => onInvoiceUpdate?.({ shipperName: v })} />
              </p>
            )}
            {(data.incoterms || data.deliveryPlace) && (
              <p><span style={{ fontWeight: 'bold' }}>Delivery: </span>
                {data.incoterms && <>{data.incoterms} </>}
                {data.incotermsPlace && <>{data.incotermsPlace}</>}
                {data.deliveryPlace && data.deliveryPlace !== data.incotermsPlace && <> → {data.deliveryPlace}</>}
              </p>
            )}
            {(data.pol || data.pod) && (
              <p><span style={{ fontWeight: 'bold' }}>Route: </span>
                {data.pol && <>POL: {data.pol}</>}
                {data.pol && data.pod && <> → </>}
                {data.pod && <>POD: {data.pod}</>}
              </p>
            )}
            {data.blNumber && (
              <p><span style={{ fontWeight: 'bold' }}>B/L No.: </span>{data.blNumber}
                {data.blDate && <> dated {data.blDate}</>}
              </p>
            )}
            {data.containerNumber && (
              <p><span style={{ fontWeight: 'bold' }}>Container: </span>{data.containerNumber}</p>
            )}
          </div>

          <table style={{ width: '100%', fontSize: '10px', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderTop: '2px solid #000', borderBottom: '2px solid #000' }}>
                <th style={{ padding: '5px 6px', textAlign: 'left', fontWeight: 'bold', textTransform: 'uppercase' }}>Goods Description</th>
                <th style={{ padding: '5px 6px', textAlign: 'center', fontWeight: 'bold', textTransform: 'uppercase', width: '60px' }}>Origin</th>
                <th style={{ padding: '5px 6px', textAlign: 'center', fontWeight: 'bold', textTransform: 'uppercase', width: '55px' }}>Qty</th>
                <th style={{ padding: '5px 6px', textAlign: 'center', fontWeight: 'bold', textTransform: 'uppercase', width: '50px' }}>Unit</th>
                <th style={{ padding: '5px 6px', textAlign: 'right', fontWeight: 'bold', textTransform: 'uppercase', width: '75px' }}>Price, {data.currency}</th>
                <th style={{ padding: '5px 6px', textAlign: 'right', fontWeight: 'bold', textTransform: 'uppercase', width: '80px' }}>Amount, {data.currency}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #e5e5e5' }}>
                  <td style={{ padding: '3px 6px' }}>
                    <EditableText value={item.name} onChange={(v) => {
                      const ni = data.items.map((it, i) => i === idx ? { ...it, name: v } : it);
                      onInvoiceUpdate?.({ items: ni });
                    }} />
                  </td>
                  <td style={{ padding: '3px 6px', textAlign: 'center', fontSize: '8px' }}>
                    <EditableText value={item.countryOfOrigin || ''} onChange={(v) => {
                      const ni = data.items.map((it, i) => i === idx ? { ...it, countryOfOrigin: v } : it);
                      onInvoiceUpdate?.({ items: ni });
                    }} />
                  </td>
                  <td style={{ padding: '3px 6px', textAlign: 'center' }}>
                    <EditableText value={item.quantity} onChange={(v) => {
                      const ni = data.items.map((it, i) => i === idx ? { ...it, quantity: parseFloat(v) || 0 } : it);
                      onInvoiceUpdate?.({ items: ni });
                    }} />
                  </td>
                  <td style={{ padding: '3px 6px', textAlign: 'center' }}>
                    <EditableText value={item.unit} onChange={(v) => {
                      const ni = data.items.map((it, i) => i === idx ? { ...it, unit: v } : it);
                      onInvoiceUpdate?.({ items: ni });
                    }} />
                  </td>
                  <td style={{ padding: '3px 6px', textAlign: 'right' }}>
                    <EditableText value={item.price} onChange={(v) => {
                      const ni = data.items.map((it, i) => i === idx ? { ...it, price: parseFloat(v) || 0 } : it);
                      onInvoiceUpdate?.({ items: ni });
                    }} />
                  </td>
                  <td style={{ padding: '3px 6px', textAlign: 'right', fontWeight: 'bold' }}>
                    {(item.quantity * item.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals — right aligned inside table area */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
            <div style={{ width: '260px', fontSize: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 6px', borderTop: '2px solid #000' }}>
                <span style={{ fontWeight: 900, textTransform: 'uppercase' }}>Subtotal</span>
                <span style={{ fontWeight: 900 }}>{subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} {data.currency}</span>
              </div>
              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 6px', fontSize: '9px' }}>
                  <span>Discount{data.discountType === 'percent' ? ` (${data.discount}%)` : ''}</span>
                  <span>- {discountAmount.toFixed(2)}</span>
                </div>
              )}
              {data.vatRate > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 6px', fontSize: '9px' }}>
                  <span>VAT ({data.vatRate}%)</span>
                  <span>{vatAmount.toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px', borderTop: '2px solid #000', marginTop: '2px', fontSize: '13px', fontWeight: 900 }}>
                <span>TOTAL AMOUNT</span>
                <span style={{ textDecoration: 'underline', textDecorationStyle: 'double' as any }}>{total.toLocaleString('en-US', { minimumFractionDigits: 2 })} {data.currency}</span>
              </div>
            </div>
          </div>
        </div>
      </DraggableElement>

      {/* FOOTER — bank details, bottom left */}
      <DraggableElement id="footer" position={pos.footer} onPositionChange={handlePos} designMode={designMode} widthPercent={60}>
        <div style={{ borderTop: '2px solid #000', paddingTop: '10px' }}>
          <div style={{ fontSize: '8px', lineHeight: 1.5 }}>
            <p style={{ fontWeight: 'bold', marginBottom: '2px' }}>BENEFICIARY: {company.beneficiaryName || company.name}</p>
            <p>ACCOUNT NO: <span style={{ fontFamily: 'monospace' }}>{company.iban}</span></p>
            <p>BENEFICIARY BANK: {company.bankName}</p>
            <p>SWIFT: <span style={{ fontFamily: 'monospace' }}>{company.swift}</span></p>
            {company.bankAddress && <p>BANK ADDRESS: {company.bankAddress}</p>}
          </div>
        </div>
      </DraggableElement>

      {/* STAMP — signature area, bottom right */}
      {template.showStamp && (
        <DraggableElement id="stamp" position={pos.stamp} onPositionChange={handlePos} designMode={designMode}>
          {template.stampUrl ? (
            <img src={template.stampUrl} alt="Stamp" style={{ maxWidth: '160px', maxHeight: '100px', objectFit: 'contain' }} />
          ) : (
            <div style={{ width: '140px', height: '90px', border: '1px dashed #ccc', borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: '6px', fontSize: '7px', textTransform: 'uppercase', letterSpacing: '2px', color: '#999' }}>
              <p>Печатка / Підпис</p>
            </div>
          )}
        </DraggableElement>
      )}
    </div>
  );
};

export default InvoicePreview;
