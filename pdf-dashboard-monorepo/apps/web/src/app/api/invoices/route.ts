// apps/web/src/app/api/invoices/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { InvoiceData } from '@/types'

// In-memory storage for demo purposes
// In a real app, this would be MongoDB
let invoices: InvoiceData[] = []

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')

    let filteredInvoices = invoices

    if (query) {
      const searchQuery = query.toLowerCase()
      filteredInvoices = invoices.filter(invoice => 
        invoice.vendor.name.toLowerCase().includes(searchQuery) ||
        invoice.invoice.number.toLowerCase().includes(searchQuery) ||
        invoice.fileName.toLowerCase().includes(searchQuery)
      )
    }

    return NextResponse.json({
      success: true,
      data: filteredInvoices
    })

  } catch (error) {
    console.error('Get invoices error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch invoices' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const invoiceData: InvoiceData = await request.json()
    
    // Generate an ID
    const newInvoice = {
      ...invoiceData,
      _id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
      createdAt: new Date().toISOString()
    }

    invoices.push(newInvoice)

    return NextResponse.json({
      success: true,
      data: newInvoice
    })

  } catch (error) {
    console.error('Create invoice error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create invoice' },
      { status: 500 }
    )
  }
}