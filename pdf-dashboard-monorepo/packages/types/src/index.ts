// Shared types across the monorepo

export interface LineItem {
  description: string;
  unitPrice: number;
  quantity: number;
  total: number;
}

export interface Vendor {
  name: string;
  address?: string;
  taxId?: string;
}

export interface Invoice {
  number: string;
  date: string;
  currency?: string;
  subtotal?: number;
  taxPercent?: number;
  total?: number;
  poNumber?: string;
  poDate?: string;
  lineItems: LineItem[];
}

export interface InvoiceData {
  _id?: string;
  fileId: string;
  fileName: string;
  vendor: Vendor;
  invoice: Invoice;
  createdAt: string;
  updatedAt?: string;
}

export interface UploadResponse {
  fileId: string;
  fileName: string;
}

export interface ExtractRequest {
  fileId: string;
  model: 'gemini' | 'groq';
}

export interface ExtractResponse {
  vendor: Vendor;
  invoice: Invoice;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// API endpoint types
export interface SearchParams {
  q?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}