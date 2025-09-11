'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FileText, List, Upload } from 'lucide-react'
import PDFDashboard from '@/components/PDFDashboard'
import InvoiceList from '@/components/InvoiceList'
import { InvoiceData } from '@/types'

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [editingInvoice, setEditingInvoice] = useState<InvoiceData | null>(null)

  const handleEditInvoice = (invoice: InvoiceData) => {
    setEditingInvoice(invoice)
    setActiveTab('dashboard')
  }

  const handleNewInvoice = () => {
    setEditingInvoice(null)
    setActiveTab('dashboard')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white">
        <div className="container mx-auto px-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-2">
                <FileText className="w-6 h-6 text-blue-600" />
                <h1 className="text-xl font-semibold">Invoice Extractor</h1>
              </div>
              
              <TabsList className="grid w-fit grid-cols-2">
                <TabsTrigger value="dashboard" className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Dashboard
                </TabsTrigger>
                <TabsTrigger value="invoices" className="flex items-center gap-2">
                  <List className="w-4 h-4" />
                  Invoices
                </TabsTrigger>
              </TabsList>
            </div>
          </Tabs>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsContent value="dashboard" className="m-0">
          <div className="h-[calc(100vh-80px)]">
            <PDFDashboard editingInvoice={editingInvoice} />
          </div>
        </TabsContent>
        
        <TabsContent value="invoices" className="m-0">
          <div className="container mx-auto">
            <InvoiceList 
              onEdit={handleEditInvoice}
              onNew={handleNewInvoice}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}