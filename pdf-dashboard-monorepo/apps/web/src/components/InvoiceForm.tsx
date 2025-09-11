'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Trash2, Plus, Save, Loader2 } from 'lucide-react'
import { InvoiceData, LineItem } from '../types'

interface InvoiceFormProps {
  data: InvoiceData
  onSave: (data: InvoiceData) => void
}

export default function InvoiceForm({ data, onSave }: InvoiceFormProps) {
  const [formData, setFormData] = useState<InvoiceData>(data)
  const [isSaving, setIsSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)

  useEffect(() => {
    setFormData(data)
    setIsDirty(false)
  }, [data])

  const updateField = (path: string, value: any) => {
    setFormData(prev => {
      const newData = { ...prev }
      const keys = path.split('.')
      let current = newData as any
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!(keys[i] in current)) {
          current[keys[i]] = {}
        }
        current = current[keys[i]]
      }
      
      current[keys[keys.length - 1]] = value
      return newData
    })
    setIsDirty(true)
  }

  const addLineItem = () => {
    const newLineItem: LineItem = {
      description: '',
      unitPrice: 0,
      quantity: 1,
      total: 0
    }
    
    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        lineItems: [...prev.invoice.lineItems, newLineItem]
      }
    }))
    setIsDirty(true)
  }

  const removeLineItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        lineItems: prev.invoice.lineItems.filter((_, i) => i !== index)
      }
    }))
    setIsDirty(true)
  }

  const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
    setFormData(prev => {
      const lineItems = [...prev.invoice.lineItems]
      lineItems[index] = { ...lineItems[index], [field]: value }
      
      // Auto-calculate total for line item
      if (field === 'unitPrice' || field === 'quantity') {
        const unitPrice = field === 'unitPrice' ? parseFloat(value) || 0 : lineItems[index].unitPrice
        const quantity = field === 'quantity' ? parseFloat(value) || 0 : lineItems[index].quantity
        lineItems[index].total = unitPrice * quantity
      }
      
      return {
        ...prev,
        invoice: {
          ...prev.invoice,
          lineItems
        }
      }
    })
    setIsDirty(true)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const dataToSave = {
        ...formData,
        updatedAt: new Date().toISOString()
      }

      if (formData._id) {
        // Update existing record
        const response = await fetch(`/api/invoices/${formData._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(dataToSave),
        })

        const result = await response.json()
        if (result.success) {
          onSave(result.data)
          setIsDirty(false)
        } else {
          alert('Save failed: ' + result.error)
        }
      } else {
        // Create new record
        const response = await fetch('/api/invoices', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(dataToSave),
        })

        const result = await response.json()
        if (result.success) {
          onSave(result.data)
          setIsDirty(false)
        } else {
          alert('Save failed: ' + result.error)
        }
      }
    } catch (error) {
      console.error('Save error:', error)
      alert('Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Save Button */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Invoice Details</h3>
        <Button
          onClick={handleSave}
          disabled={!isDirty || isSaving}
          className="flex items-center gap-2"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save
        </Button>
      </div>

      {/* Vendor Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Vendor Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="vendor-name">Vendor Name</Label>
            <Input
              id="vendor-name"
              value={formData.vendor.name}
              onChange={(e) => updateField('vendor.name', e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="vendor-address">Address</Label>
            <Input
              id="vendor-address"
              value={formData.vendor.address || ''}
              onChange={(e) => updateField('vendor.address', e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="vendor-taxid">Tax ID</Label>
            <Input
              id="vendor-taxid"
              value={formData.vendor.taxId || ''}
              onChange={(e) => updateField('vendor.taxId', e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Invoice Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invoice Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="invoice-number">Invoice Number</Label>
              <Input
                id="invoice-number"
                value={formData.invoice.number}
                onChange={(e) => updateField('invoice.number', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="invoice-date">Date</Label>
              <Input
                id="invoice-date"
                type="date"
                value={formData.invoice.date}
                onChange={(e) => updateField('invoice.date', e.target.value)}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="currency">Currency</Label>
              <Input
                id="currency"
                value={formData.invoice.currency || ''}
                onChange={(e) => updateField('invoice.currency', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="tax-percent">Tax %</Label>
              <Input
                id="tax-percent"
                type="number"
                step="0.01"
                value={formData.invoice.taxPercent || ''}
                onChange={(e) => updateField('invoice.taxPercent', parseFloat(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="po-number">PO Number</Label>
              <Input
                id="po-number"
                value={formData.invoice.poNumber || ''}
                onChange={(e) => updateField('invoice.poNumber', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="po-date">PO Date</Label>
              <Input
                id="po-date"
                type="date"
                value={formData.invoice.poDate || ''}
                onChange={(e) => updateField('invoice.poDate', e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Line Items */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-base">Line Items</CardTitle>
            <Button onClick={addLineItem} size="sm" variant="outline">
              <Plus className="w-4 h-4 mr-2" />
              Add Item
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {formData.invoice.lineItems.map((item, index) => (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-4">
                  <span className="font-medium">Item {index + 1}</span>
                  <Button
                    onClick={() => removeLineItem(index)}
                    size="sm"
                    variant="outline"
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <Label htmlFor={`item-desc-${index}`}>Description</Label>
                    <Input
                      id={`item-desc-${index}`}
                      value={item.description}
                      onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                    />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor={`item-price-${index}`}>Unit Price</Label>
                      <Input
                        id={`item-price-${index}`}
                        type="number"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateLineItem(index, 'unitPrice', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`item-qty-${index}`}>Quantity</Label>
                      <Input
                        id={`item-qty-${index}`}
                        type="number"
                        step="0.01"
                        value={item.quantity}
                        onChange={(e) => updateLineItem(index, 'quantity', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`item-total-${index}`}>Total</Label>
                      <Input
                        id={`item-total-${index}`}
                        type="number"
                        step="0.01"
                        value={item.total}
                        readOnly
                        className="bg-gray-50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {formData.invoice.lineItems.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No line items yet. Click "Add Item" to get started.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Totals */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Totals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="subtotal">Subtotal</Label>
              <Input
                id="subtotal"
                type="number"
                step="0.01"
                value={formData.invoice.subtotal || ''}
                onChange={(e) => updateField('invoice.subtotal', parseFloat(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="tax-amount">Tax Amount</Label>
              <Input
                id="tax-amount"
                type="number"
                step="0.01"
                value={((formData.invoice.subtotal || 0) * (formData.invoice.taxPercent || 0)) / 100}
                readOnly
                className="bg-gray-50"
              />
            </div>
            <div>
              <Label htmlFor="total">Total</Label>
              <Input
                id="total"
                type="number"
                step="0.01"
                value={formData.invoice.total || ''}
                onChange={(e) => updateField('invoice.total', parseFloat(e.target.value))}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}