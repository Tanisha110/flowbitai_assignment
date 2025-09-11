// apps/web/src/app/api/upload/route.ts

import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      )
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { success: false, error: 'File must be a PDF' },
        { status: 400 }
      )
    }

    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: 'File size must be less than 25MB' },
        { status: 400 }
      )
    }

    // In a real app, you would:
    // 1. Save the file to storage (Vercel Blob or MongoDB GridFS)
    // 2. Generate a unique fileId
    // 3. Return the fileId and fileName

    // For now, we'll mock this
    const fileId = `file_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
    
    return NextResponse.json({
      success: true,
      data: {
        fileId,
        fileName: file.name
      }
    })

  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { success: false, error: 'Upload failed' },
      { status: 500 }
    )
  }
}