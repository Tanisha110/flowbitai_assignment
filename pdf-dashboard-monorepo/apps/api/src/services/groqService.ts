import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import { InvoiceData } from '@pdf-dashboard/types';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Define the expected invoice structure for the AI prompt
const INVOICE_SCHEMA = {
  fileId: "string",
  fileName: "string", 
  vendor: {
    name: "string (required)",
    address: "string (optional)",
    taxId: "string (optional)"
  },
  invoice: {
    number: "string (required)",
    date: "string (required, format: YYYY-MM-DD)",
    currency: "string (optional, default: USD)",
    subtotal: "number (optional)",
    taxPercent: "number (optional)",
    total: "number (optional)",
    poNumber: "string (optional)",
    poDate: "string (optional, format: YYYY-MM-DD)",
    lineItems: [
      {
        description: "string (required)",
        unitPrice: "number (required)",
        quantity: "number (required)",
        total: "number (required)"
      }
    ]
  }
};

/**
 * Extract invoice data from PDF using Google Gemini AI
 */
export async function extractWithGemini(
  filePath: string,
  fileId: string,
  fileName: string
): Promise<Omit<InvoiceData, '_id' | 'createdAt' | 'updatedAt'>> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY environment variable is not set');
    }

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    // Read PDF file
    const fileBuffer = fs.readFileSync(filePath);
    const base64Data = fileBuffer.toString('base64');

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Create the prompt for invoice extraction
    const prompt = `
    You are an AI assistant that extracts structured data from invoice PDFs. 
    
    Please analyze this PDF invoice and extract the following information in valid JSON format:
    
    Expected JSON structure:
    ${JSON.stringify(INVOICE_SCHEMA, null, 2)}
    
    Rules:
    1. Return ONLY valid JSON, no additional text or explanation
    2. If a field is not found, use null for optional fields or empty string for required string fields
    3. For dates, use YYYY-MM-DD format
    4. For numbers, use actual numeric values (not strings)
    5. Extract all line items you can find
    6. Be precise with vendor name and invoice number
    7. Calculate totals if not explicitly stated
    
    The fileId should be: "${fileId}"
    The fileName should be: "${fileName}"
    
    Analyze the PDF and return the extracted invoice data:
    `;

    // Generate content with the PDF
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: 'application/pdf',
          data: base64Data
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();

    // Clean up the response text (remove any markdown formatting)
    let cleanedText = text.trim();
    if (cleanedText.startsWith('```json')) {
      cleanedText = cleanedText.replace(/```json\s*/, '').replace(/```\s*$/, '');
    }
    if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.replace(/```\s*/, '').replace(/```\s*$/, '');
    }

    // Parse the JSON response
    let extractedData;
    try {
      extractedData = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('Failed to parse Gemini response as JSON:', cleanedText);
      throw new Error(`Invalid JSON response from Gemini: ${parseError.message}`);
    }

    // Validate and clean the extracted data
    const validatedData = validateAndCleanInvoiceData(extractedData, fileId, fileName);

    return validatedData;

  } catch (error) {
    console.error('Gemini extraction error:', error);
    
    if (error.message?.includes('API_KEY')) {
      throw new Error('Gemini API key is invalid or not set');
    }
    
    if (error.message?.includes('quota')) {
      throw new Error('Gemini API quota exceeded');
    }

    if (error.message?.includes('File not found')) {
      throw error;
    }

    throw new Error(`Failed to extract data with Gemini: ${error.message}`);
  }
}

/**
 * Validate and clean the extracted invoice data
 */
function validateAndCleanInvoiceData(
  data: any,
  fileId: string,
  fileName: string
): Omit<InvoiceData, '_id' | 'createdAt' | 'updatedAt'> {
  // Set required fields
  data.fileId = fileId;
  data.fileName = fileName;

  // Validate vendor
  if (!data.vendor) {
    data.vendor = { name: '', address: '', taxId: '' };
  }
  if (!data.vendor.name) {
    data.vendor.name = 'Unknown Vendor';
  }

  // Validate invoice
  if (!data.invoice) {
    data.invoice = {};
  }
  
  if (!data.invoice.number) {
    data.invoice.number = 'Unknown';
  }
  
  if (!data.invoice.date) {
    data.invoice.date = new Date().toISOString().split('T')[0];
  }

  if (!data.invoice.currency) {
    data.invoice.currency = 'USD';
  }

  // Ensure line items is an array
  if (!Array.isArray(data.invoice.lineItems)) {
    data.invoice.lineItems = [];
  }

  // Clean line items
  data.invoice.lineItems = data.invoice.lineItems.map((item: any) => ({
    description: item.description || 'Unknown Item',
    unitPrice: Number(item.unitPrice) || 0,
    quantity: Number(item.quantity) || 1,
    total: Number(item.total) || 0
  }));

  // Convert numeric fields
  if (data.invoice.subtotal) data.invoice.subtotal = Number(data.invoice.subtotal);
  if (data.invoice.taxPercent) data.invoice.taxPercent = Number(data.invoice.taxPercent);
  if (data.invoice.total) data.invoice.total = Number(data.invoice.total);

  return data;
}