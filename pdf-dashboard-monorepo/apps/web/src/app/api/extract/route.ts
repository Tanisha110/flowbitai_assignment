// apps/web/src/app/api/extract/route.ts

import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { fileId, model } = await request.json()
    
    if (!fileId || !model) {
      return NextResponse.json(
        { success: false, error: 'Missing fileId or model' },
        { status: 400 }
      )
    }

    if (!['gemini', 'groq'].includes(model)) {
      return NextResponse.json(
        { success: false, error: 'Invalid model. Use "gemini" or "groq"' },
        { status: 400 }
      )
    }

    // In a real app, you would:
    // 1. Fetch the PDF file using fileId
    // 2. Send it to Gemini or Groq API
    // 3. Parse the response and extract invoice data

    // For now, we'll return mock data
    await new Promise(resolve => setTimeout(resolve, 2000)) // Simulate API delay

    const mockExtractedData = {
      vendor: {
        name: "ABC Corporation",
        address: "123 Business St, City, State 12345",
        taxId: "TAX123456789"
      },
      invoice: {
        number: "INV-2024-001",
        date: new Date().toISOString().split('T')[0],
        currency: "USD",
        subtotal: 1000.00,
        taxPercent: 8.25,
        total: 1082.50,
        poNumber: "PO-2024-001",
        poDate: new Date().toISOString().split('T')[0],
        lineItems: [
          {
            description: "Professional Services - Q1 2024",
            unitPrice: 250.00,
            quantity: 4,
            total: 1000.00
          }
        ]
      }
    }

    return NextResponse.json({
      success: true,
      data: mockExtractedData
    })

  } catch (error) {
    console.error('Extract error:', error)
    return NextResponse.json(
      { success: false, error: 'Extraction failed' },
      { status: 500 }
    )
  }
}