// apps/web/src/app/api/invoices/[id]/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { InvoiceData } from '@/types'

// This would typically import the same storage as the parent route
// For demo purposes, we'll use the same in-memory array
// In a real app, this would be a shared database connection
declare global {
  var invoices: InvoiceData[] | undefined
}

if (!global.invoices) {
  global.invoices = []
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoice = global.invoices!.find(inv => inv._id === params.id)
    
    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: invoice
    })

  } catch (error) {
    console.error('Get invoice error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch invoice' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const updatedData: InvoiceData = await request.json()
    const index = global.invoices!.findIndex(inv => inv._id === params.id)
    
    if (index === -1) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      )
    }

    const updatedInvoice = {
      ...updatedData,
      _id: params.id,
      updatedAt: new Date().toISOString()
    }

    global.invoices![index] = updatedInvoice

    return NextResponse.json({
      success: true,
      data: updatedInvoice
    })

  } catch (error) {
    console.error('Update invoice error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update invoice' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const index = global.invoices!.findIndex(inv => inv._id === params.id)
    
    if (index === -1) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      )
    }

    global.invoices!.splice(index, 1)

    return NextResponse.json({
      success: true,
      data: { message: 'Invoice deleted successfully' }
    })

  } catch (error) {
    console.error('Delete invoice error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete invoice' },
      { status: 500 }
    )
  }
}