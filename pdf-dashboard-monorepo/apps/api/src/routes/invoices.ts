import express, { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { APIResponse, InvoiceData, PaginatedResponse, SearchParams } from '@pdf-dashboard/types';
import Invoice from '../models/Invoice';
import Joi from 'joi';

const router = express.Router();

// Validation schemas
const invoiceSchema = Joi.object({
  fileId: Joi.string().required(),
  fileName: Joi.string().required(),
  vendor: Joi.object({
    name: Joi.string().required(),
    address: Joi.string().allow(''),
    taxId: Joi.string().allow('')
  }).required(),
  invoice: Joi.object({
    number: Joi.string().required(),
    date: Joi.string().required(),
    currency: Joi.string().default('USD'),
    subtotal: Joi.number().min(0),
    taxPercent: Joi.number().min(0).max(100),
    total: Joi.number().min(0),
    poNumber: Joi.string().allow(''),
    poDate: Joi.string().allow(''),
    lineItems: Joi.array().items(
      Joi.object({
        description: Joi.string().required(),
        unitPrice: Joi.number().min(0).required(),
        quantity: Joi.number().min(0).required(),
        total: Joi.number().min(0).required()
      })
    ).default([])
  }).required()
});

const updateInvoiceSchema = invoiceSchema.fork(['fileId'], (schema) => schema.optional());

// GET /api/invoices - List invoices with search and pagination
router.get('/invoices', asyncHandler(async (req: Request, res: Response<APIResponse<PaginatedResponse<InvoiceData>>>) => {
  const {
    q = '',
    page = 1,
    limit = 10
  }: SearchParams = req.query;

  const pageNum = Math.max(1, parseInt(page as unknown as string));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit as unknown as string)));
  const skip = (pageNum - 1) * limitNum;

  try {
    // Build search query
    let searchQuery = {};
    if (q && q.trim()) {
      searchQuery = {
        $or: [
          { 'vendor.name': { $regex: q.trim(), $options: 'i' } },
          { 'invoice.number': { $regex: q.trim(), $options: 'i' } }
        ]
      };
    }

    // Execute queries in parallel
    const [invoices, total] = await Promise.all([
      Invoice.find(searchQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Invoice.countDocuments(searchQuery)
    ]);

    const totalPages = Math.ceil(total / limitNum);

    res.json({
      success: true,
      data: {
        data: invoices.map(invoice => ({
          ...invoice,
          _id: (invoice._id as any).toString()
        })),
        total,
        page: pageNum,
        limit: limitNum,
        totalPages
      }
    });

  } catch (error) {
    console.error('List invoices error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve invoices'
    });
  }
}));

// GET /api/invoices/:id - Get single invoice
router.get('/invoices/:id', asyncHandler(async (req: Request, res: Response<APIResponse<InvoiceData>>) => {
  const { id } = req.params;

  try {
    const invoice = await Invoice.findById(id).lean();
    
    if (!invoice) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found'
      });
    }

    res.json({
      success: true,
      data: {
        ...invoice,
        _id: (invoice._id as any).toString()
      }
    });

  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve invoice'
    });
  }
}));

// POST /api/invoices - Create new invoice
router.post('/invoices', asyncHandler(async (req: Request, res: Response<APIResponse<InvoiceData>>) => {
  // Validate request body
  const { error, value } = invoiceSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: error.details[0].message
    });
  }

  try {
    // Check if invoice with same fileId already exists
    const existingInvoice = await Invoice.findOne({ fileId: value.fileId });
    if (existingInvoice) {
      return res.status(409).json({
        success: false,
        error: 'Invoice with this file ID already exists'
      });
    }

    const invoice = new Invoice(value);
    const savedInvoice = await invoice.save();
    
    // Convert to plain object
    const invoiceObject = savedInvoice.toObject();

    res.status(201).json({
      success: true,
      data: {
        ...invoiceObject,
        _id: (savedInvoice._id as any).toString()
      },
      message: 'Invoice created successfully'
    });

  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create invoice'
    });
  }
}));

// PUT /api/invoices/:id - Update invoice
router.put('/invoices/:id', asyncHandler(async (req: Request, res: Response<APIResponse<InvoiceData>>) => {
  const { id } = req.params;

  // Validate request body
  const { error, value } = updateInvoiceSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: error.details[0].message
    });
  }

  try {
    const invoice = await Invoice.findByIdAndUpdate(
      id,
      { ...value, updatedAt: new Date().toISOString() },
      { new: true, runValidators: true }
    ).lean();

    if (!invoice) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found'
      });
    }

    res.json({
      success: true,
      data: {
        ...invoice,
        _id: (invoice._id as any).toString()
      },
      message: 'Invoice updated successfully'
    });

  } catch (error) {
    console.error('Update invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update invoice'
    });
  }
}));

// DELETE /api/invoices/:id - Delete invoice
router.delete('/invoices/:id', asyncHandler(async (req: Request, res: Response<APIResponse>) => {
  const { id } = req.params;

  try {
    const invoice = await Invoice.findByIdAndDelete(id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found'
      });
    }

    res.json({
      success: true,
      message: 'Invoice deleted successfully'
    });

  } catch (error) {
    console.error('Delete invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete invoice'
    });
  }
}));

export default router;