import mongoose, { Schema, Document } from 'mongoose';
import { InvoiceData, LineItem, Vendor, Invoice as InvoiceType } from '@pdf-dashboard/types';

interface InvoiceDocument extends Omit<InvoiceData, '_id'>, Document {}

const LineItemSchema = new Schema<LineItem>({
  description: { type: String, required: true },
  unitPrice: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 }
}, { _id: false });

const VendorSchema = new Schema<Vendor>({
  name: { type: String, required: true, trim: true },
  address: { type: String, trim: true },
  taxId: { type: String, trim: true }
}, { _id: false });

const InvoiceDetailsSchema = new Schema<InvoiceType>({
  number: { type: String, required: true, trim: true },
  date: { type: String, required: true },
  currency: { type: String, default: 'USD', trim: true },
  subtotal: { type: Number, min: 0 },
  taxPercent: { type: Number, min: 0, max: 100 },
  total: { type: Number, min: 0 },
  poNumber: { type: String, trim: true },
  poDate: { type: String, trim: true },
  lineItems: { type: [LineItemSchema], default: [] }
}, { _id: false });

const InvoiceSchema = new Schema<InvoiceDocument>({
  fileId: { 
    type: String, 
    required: true, 
    trim: true,
    index: true 
  },
  fileName: { 
    type: String, 
    required: true, 
    trim: true 
  },
  vendor: { 
    type: VendorSchema, 
    required: true 
  },
  invoice: { 
    type: InvoiceDetailsSchema, 
    required: true 
  },
  createdAt: { 
    type: String, 
    default: () => new Date().toISOString() 
  },
  updatedAt: { 
    type: String, 
    default: () => new Date().toISOString() 
  }
}, {
  timestamps: false // We handle timestamps manually
});

// Indexes for search functionality
InvoiceSchema.index({ 'vendor.name': 'text', 'invoice.number': 'text' });
InvoiceSchema.index({ createdAt: -1 });
InvoiceSchema.index({ fileId: 1 }, { unique: true });

// Update the updatedAt field on save
InvoiceSchema.pre('save', function(next) {
  if (this.isModified() && !this.isNew) {
    this.updatedAt = new Date().toISOString();
  }
  next();
});

export default mongoose.model<InvoiceDocument>('Invoice', InvoiceSchema);