'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Upload, FileText, Loader2 } from 'lucide-react'
import PDFViewer from './PDFViewer'
import InvoiceForm from './InvoiceForm'
import { InvoiceData, AIModel } from '../types'

export default function PDFDashboard() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileId, setFileId] = useState<string | null>(null)
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const [selectedModel, setSelectedModel] = useState<AIModel>('gemini')

  const handleFileUpload = async (file: File) => {
    if (!file || file.type !== 'application/pdf') {
      alert('Please select a PDF file')
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      alert('File size must be less than 25MB')
      return
    }

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()
      
      if (result.success) {
        setSelectedFile(file)
        setFileId(result.data.fileId)
        setInvoiceData(null) // Reset previous data
      } else {
        alert('Upload failed: ' + result.error)
      }
    } catch (error) {
      console.error('Upload error:', error)
      alert('Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  const handleExtract = async () => {
    if (!fileId) return

    setIsExtracting(true)
    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileId,
          model: selectedModel,
        }),
      })

      const result = await response.json()
      
      if (result.success) {
        setInvoiceData({
          fileId,
          fileName: selectedFile?.name || '',
          ...result.data,
          createdAt: new Date().toISOString(),
        })
      } else {
        alert('Extraction failed: ' + result.error)
      }
    } catch (error) {
      console.error('Extraction error:', error)
      alert('Extraction failed')
    } finally {
      setIsExtracting(false)
    }
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="border-b p-4 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6" />
            <h1 className="text-xl font-semibold">PDF Invoice Extractor</h1>
          </div>
          <div className="flex items-center gap-2">
            {selectedFile && (
              <Badge variant="secondary">
                {selectedFile.name}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Left Panel - PDF Viewer */}
        <div className="w-1/2 border-r bg-gray-50">
          <div className="p-4 border-b bg-white">
            <div className="flex items-center gap-2">
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFileUpload(file)
                }}
                className="hidden"
                id="pdf-upload"
              />
              <Button
                onClick={() => document.getElementById('pdf-upload')?.click()}
                disabled={isUploading}
                className="flex items-center gap-2"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                Upload PDF
              </Button>
              
              {fileId && (
                <>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value as AIModel)}
                    className="px-3 py-2 border rounded-md"
                  >
                    <option value="gemini">Gemini</option>
                    <option value="groq">Groq</option>
                  </select>
                  
                  <Button
                    onClick={handleExtract}
                    disabled={isExtracting}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    {isExtracting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null}
                    Extract with AI
                  </Button>
                </>
              )}
            </div>
          </div>
          
          <div className="flex-1">
            {selectedFile ? (
              <PDFViewer file={selectedFile} />
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p>Upload a PDF to get started</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Invoice Form */}
        <div className="w-1/2 bg-white">
          <div className="p-4 border-b">
            <h2 className="text-lg font-medium">Invoice Data</h2>
          </div>
          
          <div className="flex-1 overflow-auto">
            {invoiceData ? (
              <InvoiceForm
                data={invoiceData}
                onSave={(updatedData) => {
                  setInvoiceData(updatedData)
                  // Here you would typically save to your backend
                }}
              />
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <p>Upload a PDF and extract data to see invoice details</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}