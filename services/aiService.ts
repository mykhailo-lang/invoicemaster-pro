
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { Template, InvoiceData, Company } from "../types";

/**
 * AI Service for Invoice Layout Cloning.
 * Extracts company identity, style, and visual assets (logo/stamp SVGs).
 */

const getAiClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('VITE_GEMINI_API_KEY не встановлено у .env.local');
  }
  return new GoogleGenAI({ apiKey });
};

export const generateAiDesign = async (prompt: string): Promise<Partial<Template>> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: `Створи стиль інвоїсу: "${prompt}". Поверни JSON.`,
    config: {
      systemInstruction: "Ти дизайнер. Генеруй стиль документів у форматі JSON.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          accentColor: { type: Type.STRING },
          title: { type: Type.STRING },
          design: {
            type: Type.OBJECT,
            properties: {
              fontFamily: { type: Type.STRING, enum: ['sans', 'serif', 'mono'] },
              baseFontSize: { type: Type.NUMBER },
              headerColor: { type: Type.STRING }
            }
          }
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Failed to parse AI design response:", response.text);
    return {};
  }
};

export interface AIResult {
  invoiceData?: Partial<InvoiceData>;
  templateUpdate?: Partial<Template>;
  companyUpdate?: Partial<Company>;
  /** SVG code for the detected logo */
  logoSvg?: string;
  /** SVG code for the detected stamp/signature */
  stampSvg?: string;
}

/**
 * Generate SVG replicas of logo and stamp from the document image.
 * Runs as a separate AI call to keep the main clone response clean.
 */
const extractVisualAssets = async (
  ai: GoogleGenAI,
  cleanBase64: string,
  mimeType: string
): Promise<{ logoSvg?: string; stampSvg?: string }> => {
  const prompt = `Look at this invoice document. I need you to recreate as SVG code:

1. THE COMPANY LOGO — the graphic/icon/emblem at the top (usually top-left).
   Recreate it as a clean SVG with viewBox="0 0 200 100".
   Use the actual colors, shapes, and text you see in the logo.
   If there is text in the logo, include it using <text> elements with appropriate fonts.
   Make it look as close to the original as possible.

2. THE STAMP/SIGNATURE — if there is a company stamp, seal, or signature at the bottom.
   Recreate it as SVG with viewBox="0 0 200 120".
   Include circular/rectangular borders if the stamp has them.
   Include any text visible in the stamp.
   If there is a handwritten signature, approximate it with a <path> element.
   If NO stamp/signature is visible, return null for stampSvg.

IMPORTANT RULES:
- Return ONLY valid JSON, no markdown
- SVG must be complete and valid (start with <svg, end with </svg>)
- Use actual colors from the document
- Keep SVG simple but recognizable
- Do NOT use external images or links in SVG

Return JSON:
{
  "logoSvg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 200 100\\">...</svg>",
  "stampSvg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 200 120\\">...</svg>"
}

If no logo found, set logoSvg to null.
If no stamp/signature found, set stampSvg to null.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: cleanBase64, mimeType } },
            { text: prompt }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
      }
    });

    const rawText = response.text || "{}";
    console.log("AI visual assets response:", rawText.substring(0, 300));
    const parsed = JSON.parse(rawText);
    return {
      logoSvg: parsed.logoSvg || undefined,
      stampSvg: parsed.stampSvg || undefined,
    };
  } catch (err) {
    console.warn("Failed to extract visual assets (non-critical):", err);
    return {};
  }
};

/** Convert raw SVG string to a data:image/svg+xml URL */
function svgToDataUrl(svg: string): string {
  // Ensure the SVG has xmlns
  let cleanSvg = svg.trim();
  if (!cleanSvg.includes('xmlns=')) {
    cleanSvg = cleanSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(cleanSvg)))}`;
}

export const processDocumentWithAi = async (
  base64Data: string,
  mimeType: string,
  mode: 'clone_layout' | 'extract_data'
): Promise<AIResult> => {
  const ai = getAiClient();

  const clonePrompt = `INVOICE DOCUMENT ANALYSIS — CLONE MODE.
You MUST return valid JSON with these exact top-level keys: companyUpdate, templateUpdate, invoiceData.

YOUR TASK:
1. EXTRACT SENDER COMPANY IDENTITY into "companyUpdate":
   - name: Full company name (e.g. "Yuhuan AMG Just Valve Co., Ltd.")
   - address: Full address including country
   - bankName: Name of the bank (BENEFICIARY BANK)
   - beneficiaryName: Beneficiary name (may differ from company name)
   - iban: IBAN or ACCOUNT NO
   - swift: SWIFT/BIC code
   - bankAddress: Bank address if found
   - phone: Phone number if found
   - email: Email address if found

2. DETECT DOCUMENT STYLE and LAYOUT into "templateUpdate":
   - title: The document title exactly as shown (e.g. "INVOICE")
   - accentColor: Main accent color as hex (e.g. "#000000")
   - design.fontFamily: "sans", "serif", or "mono"
   - design.baseFontSize: Estimated base font size (10-14)
   - elementPositions: Map each block to x,y coordinates on a 0-100 grid where:
     * x=0 is left edge, x=100 is right edge
     * y=0 is top edge, y=100 is bottom edge
     Blocks: logo, seller (company info), header (title), buyer (TO:), invoiceDetails (No/Date), table, footer (bank details at bottom), stamp (signature area)

3. CRITICAL RULE — invoiceData MUST be null:
   - Do NOT return any buyer/recipient data, items, prices, quantities, invoice numbers or dates

Return this exact structure:
{
  "companyUpdate": {
    "name": "...",
    "address": "...",
    "bankName": "...",
    "beneficiaryName": "...",
    "iban": "...",
    "swift": "...",
    "bankAddress": "...",
    "phone": "...",
    "email": "..."
  },
  "templateUpdate": {
    "title": "INVOICE",
    "accentColor": "#000000",
    "design": { "fontFamily": "sans", "baseFontSize": 11 },
    "elementPositions": {
      "logo": {"x": 3, "y": 2},
      "seller": {"x": 18, "y": 2},
      "header": {"x": 35, "y": 14},
      "buyer": {"x": 3, "y": 20},
      "invoiceDetails": {"x": 65, "y": 20},
      "table": {"x": 3, "y": 33},
      "footer": {"x": 3, "y": 85},
      "stamp": {"x": 72, "y": 85}
    }
  },
  "invoiceData": null
}`;

  const extractPrompt = `DATA EXTRACTION MODE — Extract invoice data from this document.
Return JSON with these keys: companyUpdate, templateUpdate, invoiceData.

Extract ALL items from the table with their quantities, prices, units and amounts.
Extract the buyer/recipient info.
Extract invoice number and date.

Return this structure:
{
  "companyUpdate": null,
  "templateUpdate": null,
  "invoiceData": {
    "number": "...",
    "date": "YYYY-MM-DD",
    "receiverName": "...",
    "receiverAddress": "...",
    "currency": "USD",
    "items": [{"name": "...", "quantity": 1, "price": 100, "unit": "pcs"}],
    "notes": "Payment terms if found"
  }
}`;

  const prompt = mode === 'clone_layout' ? clonePrompt : extractPrompt;

  const cleanBase64 = base64Data.includes('base64,')
    ? base64Data.split('base64,')[1]
    : base64Data;

  let response: GenerateContentResponse;
  try {
    response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: cleanBase64, mimeType } },
            { text: prompt }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
      }
    });
  } catch (apiError: any) {
    console.error("AI API call failed:", apiError?.message || apiError, apiError);
    throw new Error(`AI API Error: ${apiError?.message || 'Unknown error'}`);
  }

  const rawText = response.text || "{}";
  console.log("AI raw response:", rawText.substring(0, 500));

  let result: AIResult;
  try {
    result = JSON.parse(rawText);
  } catch (e) {
    console.error("Failed to parse AI document response:", rawText);
    return {};
  }

  // For clone mode — also extract visual assets (logo + stamp) in parallel
  if (mode === 'clone_layout') {
    try {
      const assets = await extractVisualAssets(ai, cleanBase64, mimeType);

      if (assets.logoSvg) {
        result.logoSvg = assets.logoSvg;
      }
      if (assets.stampSvg) {
        result.stampSvg = assets.stampSvg;
      }
    } catch (err) {
      console.warn("Visual asset extraction failed (non-critical):", err);
    }
  }

  return result;
};

export { svgToDataUrl };
