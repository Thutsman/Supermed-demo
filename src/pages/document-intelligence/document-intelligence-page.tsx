import { useCallback, useMemo, useRef, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  FileScan,
  FileText,
  History,
  Loader2,
  PackagePlus,
  ScanLine,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react'
import { z } from 'zod'

import { useAppState } from '@/app/providers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Batch, BranchId, Medicine, Supplier, SupplierInvoice, SupplierInvoiceLine } from '@/domain/types'
import { formatCurrency, formatDate, formatPercent } from '@/lib/format'
import { addDays, randomFloat, randomInt } from '@/lib/random'
import { cn } from '@/lib/utils'

type ScanPhase = 'idle' | 'uploading' | 'scanning' | 'extracted'

const lineItemSchema = z.object({
  medicineId: z.string(),
  medicineName: z.string().min(1, 'Medicine name is required'),
  batchNumber: z.string().min(1, 'Batch number is required'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
  unitCost: z.coerce.number().min(0, 'Cost cannot be negative'),
  expiryDate: z.string().min(1, 'Expiry date is required'),
  confidence: z.number().min(0).max(1),
})

const invoiceFormSchema = z.object({
  supplierId: z.string().min(1, 'Select a supplier'),
  invoiceNumber: z.string().min(1, 'Invoice number is required'),
  invoiceDate: z.string().min(1, 'Invoice date is required'),
  lines: z.array(lineItemSchema).min(1, 'At least one line item is required'),
})

type InvoiceFormValues = {
  supplierId: string
  invoiceNumber: string
  invoiceDate: string
  lines: SupplierInvoiceLine[]
}

interface SupplierMatch {
  supplier: Supplier
  score: number
  method: 'exact' | 'fuzzy'
}

function matchSupplier(extractedName: string, suppliers: Supplier[]): SupplierMatch | null {
  const normalized = extractedName.trim().toLowerCase()
  if (!normalized) return null

  const exact = suppliers.find((supplier) => supplier.name.toLowerCase() === normalized)
  if (exact) return { supplier: exact, score: 1, method: 'exact' }

  let best: SupplierMatch | null = null
  for (const supplier of suppliers) {
    const nameLower = supplier.name.toLowerCase()
    const tokens = nameLower.split(/\s+/).filter((token) => token.length > 3)
    const overlap = tokens.some((token) => normalized.includes(token) || token.includes(normalized))
    if (overlap || nameLower.includes(normalized) || normalized.includes(nameLower.split(' ')[0]!)) {
      const score = 0.78 + (nameLower.startsWith(normalized.slice(0, 4)) ? 0.15 : 0.08)
      if (!best || score > best.score) {
        best = { supplier, score: Math.min(score, 0.97), method: 'fuzzy' }
      }
    }
  }
  return best
}

function isDuplicateInvoiceNumber(invoiceNumber: string, invoices: SupplierInvoice[]): boolean {
  const normalized = invoiceNumber.trim().toLowerCase()
  return invoices.some((invoice) => invoice.invoiceNumber.trim().toLowerCase() === normalized)
}

function generateSimulatedExtraction(
  suppliers: Supplier[],
  medicines: Medicine[],
  existingInvoices: SupplierInvoice[],
  seed: number,
): {
  extractedSupplierName: string
  supplierMatch: SupplierMatch
  invoiceNumber: string
  invoiceDate: string
  lines: SupplierInvoiceLine[]
} {
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  const pickedSupplier = suppliers[randomInt(random, 0, suppliers.length - 1)]!
  const extractedSupplierName =
    random() > 0.35
      ? pickedSupplier.name
      : pickedSupplier.name.split(' ').slice(0, 2).join(' ')
  const supplierMatch =
    matchSupplier(extractedSupplierName, suppliers) ?? {
      supplier: pickedSupplier,
      score: randomFloat(random, 0.88, 0.98),
      method: 'fuzzy' as const,
    }

  let invoiceNumber = `SUP-${20260800 + randomInt(random, 10, 99)}`
  if (random() > 0.75 && existingInvoices.length > 0) {
    invoiceNumber = existingInvoices[randomInt(random, 0, existingInvoices.length - 1)]!.invoiceNumber
  }

  const lineCount = randomInt(random, 3, 5)
  const baseDate = new Date('2026-07-19T08:00:00.000Z')
  const lines: SupplierInvoiceLine[] = Array.from({ length: lineCount }, (_, index) => {
    const medicine = medicines[(randomInt(random, 0, medicines.length - 1) + index * 7) % medicines.length]!
    return {
      medicineId: medicine.id,
      medicineName: medicine.name,
      batchNumber: `SIM-${Date.now().toString().slice(-6)}-${index + 1}`,
      quantity: randomInt(random, 12, 96),
      unitCost: medicine.costPrice,
      expiryDate: addDays(baseDate, randomInt(random, 150, 480)).toISOString().slice(0, 10),
      confidence: randomFloat(random, 0.84, 0.99),
    }
  })

  return {
    extractedSupplierName,
    supplierMatch,
    invoiceNumber,
    invoiceDate: addDays(baseDate, -randomInt(random, 0, 5)).toISOString().slice(0, 10),
    lines,
  }
}

function confidenceBadgeVariant(confidence: number): 'success' | 'warning' | 'destructive' {
  if (confidence >= 0.92) return 'success'
  if (confidence >= 0.85) return 'warning'
  return 'destructive'
}

function invoiceStatusBadge(status: SupplierInvoice['status']) {
  switch (status) {
    case 'posted':
      return <Badge variant="success">Posted</Badge>
    case 'duplicate':
      return <Badge variant="destructive">Duplicate</Badge>
    default:
      return <Badge variant="warning">Pending</Badge>
  }
}

export default function DocumentIntelligencePage() {
  const { state, setData, selectedBranchId } = useAppState()
  const { suppliers, medicines, invoices, batches } = state.data

  const [phase, setPhase] = useState<ScanPhase>('idle')
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [supplierMatch, setSupplierMatch] = useState<SupplierMatch | null>(null)
  const [extractedSupplierName, setExtractedSupplierName] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [postSuccess, setPostSuccess] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema) as never,
    defaultValues: {
      supplierId: '',
      invoiceNumber: '',
      invoiceDate: '',
      lines: [],
    },
  })

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: 'lines',
  })

  const watchedValues = form.watch()
  const invoiceNumber = watchedValues.invoiceNumber ?? ''
  const isDuplicate = useMemo(
    () => Boolean(invoiceNumber && isDuplicateInvoiceNumber(invoiceNumber, invoices)),
    [invoiceNumber, invoices],
  )

  const targetBranchId: BranchId =
    selectedBranchId === 'all' ? 'main-street' : selectedBranchId

  const inventoryPreview = useMemo(() => {
    const lines = watchedValues.lines ?? []
    return lines.map((line) => {
      const currentStock = batches
        .filter(
          (batch) => batch.medicineId === line.medicineId && batch.branchId === targetBranchId,
        )
        .reduce((sum, batch) => sum + batch.quantity, 0)
      const quantityAdded = Number(line.quantity) || 0
      return {
        medicineName: line.medicineName,
        batchNumber: line.batchNumber,
        quantityAdded,
        currentStock,
        newStock: currentStock + quantityAdded,
        expiryDate: line.expiryDate,
        unitCost: Number(line.unitCost) || 0,
        lineTotal: quantityAdded * (Number(line.unitCost) || 0),
      }
    })
  }, [batches, targetBranchId, watchedValues.lines])

  const previewTotals = useMemo(() => {
    const subtotal = inventoryPreview.reduce((sum, row) => sum + row.lineTotal, 0)
    const vatAmount = Number((subtotal * 0.15).toFixed(2))
    return { subtotal, vatAmount, total: subtotal + vatAmount }
  }, [inventoryPreview])

  const sortedInvoices = useMemo(
    () =>
      [...invoices].sort(
        (a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime(),
      ),
    [invoices],
  )

  const resetWorkflow = useCallback(() => {
    setPhase('idle')
    setUploadedFileName(null)
    setSupplierMatch(null)
    setExtractedSupplierName('')
    setPostSuccess(false)
    form.reset({ supplierId: '', invoiceNumber: '', invoiceDate: '', lines: [] })
    replace([])
  }, [form, replace])

  const runExtractionSimulation = useCallback(
    async (fileName: string) => {
      setUploadedFileName(fileName)
      setPhase('uploading')
      setPostSuccess(false)

      await new Promise((resolve) => setTimeout(resolve, 1200))
      setPhase('scanning')
      await new Promise((resolve) => setTimeout(resolve, 2200))

      const extraction = generateSimulatedExtraction(
        suppliers,
        medicines,
        invoices,
        fileName.length + Date.now(),
      )

      setExtractedSupplierName(extraction.extractedSupplierName)
      setSupplierMatch(extraction.supplierMatch)

      form.reset({
        supplierId: extraction.supplierMatch.supplier.id,
        invoiceNumber: extraction.invoiceNumber,
        invoiceDate: extraction.invoiceDate,
        lines: extraction.lines.map((line) => ({
          ...line,
          expiryDate: line.expiryDate.slice(0, 10),
        })),
      })
      replace(
        extraction.lines.map((line) => ({
          ...line,
          expiryDate: line.expiryDate.slice(0, 10),
        })),
      )

      setPhase('extracted')
    },
    [form, invoices, medicines, replace, suppliers],
  )

  const handleFile = useCallback(
    (file: File | null) => {
      if (!file) return
      const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
      if (!allowed.includes(file.type) && !file.name.match(/\.(pdf|png|jpe?g|webp)$/i)) {
        return
      }
      void runExtractionSimulation(file.name)
    },
    [runExtractionSimulation],
  )

  const onDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setIsDragging(false)
      handleFile(event.dataTransfer.files[0] ?? null)
    },
    [handleFile],
  )

  const handlePostToInventory = form.handleSubmit((values) => {
    if (isDuplicate) return

    const subtotal = values.lines.reduce(
      (sum, line) => sum + line.quantity * line.unitCost,
      0,
    )
    const vatAmount = Number((subtotal * 0.15).toFixed(2))
    const totalAmount = Number((subtotal + vatAmount).toFixed(2))
    const invoiceId = `inv-${Date.now()}`
    const receivedDate = new Date().toISOString()

    setData((data) => {
      const newBatches: Batch[] = values.lines.map((line, index) => ({
        id: `batch-${Date.now()}-${index}`,
        medicineId: line.medicineId,
        branchId: targetBranchId,
        batchNumber: line.batchNumber,
        quantity: line.quantity,
        expiryDate: new Date(line.expiryDate).toISOString(),
        receivedDate,
        supplierId: values.supplierId,
      }))

      const newInvoice: SupplierInvoice = {
        id: invoiceId,
        supplierId: values.supplierId,
        invoiceNumber: values.invoiceNumber,
        invoiceDate: new Date(values.invoiceDate).toISOString(),
        totalAmount,
        vatAmount,
        status: 'posted',
        lines: values.lines.map((line) => ({
          medicineId: line.medicineId,
          medicineName: line.medicineName,
          batchNumber: line.batchNumber,
          quantity: line.quantity,
          unitCost: line.unitCost,
          expiryDate: new Date(line.expiryDate).toISOString(),
          confidence: line.confidence,
        })),
      }

      return {
        ...data,
        batches: [...data.batches, ...newBatches],
        invoices: [newInvoice, ...data.invoices],
      }
    })

    setPreviewOpen(false)
    setPostSuccess(true)
    setPhase('idle')
    setUploadedFileName(null)
    form.reset({ supplierId: '', invoiceNumber: '', invoiceDate: '', lines: [] })
    replace([])
  })

  const selectedSupplier = suppliers.find((supplier) => supplier.id === watchedValues.supplierId)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="size-3" />
              Demo Simulation
            </Badge>
            <Badge variant="outline">No OCR — simulated extraction only</Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Document Intelligence</h1>
          <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
            Upload supplier invoices to simulate AI scanning, validate extracted fields, preview
            inventory impact, and post received stock to SuperMed batches.
          </p>
        </div>
        <div className="flex gap-2">
          {phase !== 'idle' ? (
            <Button variant="outline" onClick={resetWorkflow}>
              Start over
            </Button>
          ) : null}
        </div>
      </div>

      {postSuccess ? (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-success/30 bg-success/10 text-success flex items-center gap-3 rounded-xl border p-4"
        >
          <CheckCircle2 className="size-5 shrink-0" />
          <div>
            <p className="font-medium">Invoice posted to inventory</p>
            <p className="text-sm opacity-90">
              New batches were added for {targetBranchId.replace('-', ' ')} branch.
            </p>
          </div>
        </motion.div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileScan className="text-primary size-5" />
                Invoice Upload
              </CardTitle>
              <CardDescription>
                Drag and drop a supplier invoice PDF or image, or browse to upload.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                onDragOver={(event) => {
                  event.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                className={cn(
                  'relative flex min-h-[220px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors',
                  isDragging
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30',
                  phase !== 'idle' && phase !== 'extracted' && 'pointer-events-none',
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*"
                  className="hidden"
                  onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
                />

                <AnimatePresence mode="wait">
                  {phase === 'idle' && (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className="flex flex-col items-center gap-4 text-center"
                    >
                      <div className="bg-primary/10 text-primary rounded-full p-4">
                        <Upload className="size-8" />
                      </div>
                      <div>
                        <p className="font-medium">Drop invoice here</p>
                        <p className="text-muted-foreground mt-1 text-sm">PDF, PNG, JPG up to 10MB</p>
                      </div>
                      <Button type="button" onClick={() => fileInputRef.current?.click()}>
                        Browse files
                      </Button>
                    </motion.div>
                  )}

                  {phase === 'uploading' && (
                    <motion.div
                      key="uploading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-4"
                    >
                      <Loader2 className="text-primary size-10 animate-spin" />
                      <div className="text-center">
                        <p className="font-medium">Uploading…</p>
                        <p className="text-muted-foreground text-sm">{uploadedFileName}</p>
                      </div>
                      <div className="bg-muted h-2 w-48 overflow-hidden rounded-full">
                        <motion.div
                          className="bg-primary h-full rounded-full"
                          initial={{ width: '0%' }}
                          animate={{ width: '100%' }}
                          transition={{ duration: 1.1, ease: 'easeInOut' }}
                        />
                      </div>
                    </motion.div>
                  )}

                  {phase === 'scanning' && (
                    <motion.div
                      key="scanning"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-4"
                    >
                      <div className="relative">
                        <FileText className="text-muted-foreground size-16" />
                        <motion.div
                          className="from-primary/80 to-primary/0 absolute inset-x-0 h-1 bg-gradient-to-b"
                          initial={{ top: 0, opacity: 0.8 }}
                          animate={{ top: '100%', opacity: 0.2 }}
                          transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <ScanLine className="text-primary size-4 animate-pulse" />
                        <p className="font-medium">Scanning & extracting fields…</p>
                      </div>
                      <p className="text-muted-foreground text-sm">
                        Matching supplier, line items, batch numbers, and costs
                      </p>
                    </motion.div>
                  )}

                  {phase === 'extracted' && (
                    <motion.div
                      key="extracted"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex w-full flex-col items-center gap-3"
                    >
                      <CheckCircle2 className="text-success size-10" />
                      <p className="font-medium">Extraction complete</p>
                      <p className="text-muted-foreground text-sm">{uploadedFileName}</p>
                      <Badge variant="success">Review and edit fields below</Badge>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>

          <AnimatePresence>
            {phase === 'extracted' && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Extracted Invoice</CardTitle>
                    <CardDescription>
                      Fields were simulated from the uploaded document. Edit before posting.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {isDuplicate ? (
                      <div className="border-destructive/30 bg-destructive/10 flex items-start gap-3 rounded-lg border p-4">
                        <AlertTriangle className="text-destructive mt-0.5 size-5 shrink-0" />
                        <div>
                          <p className="text-destructive font-medium">Duplicate invoice detected</p>
                          <p className="text-muted-foreground mt-1 text-sm">
                            Invoice number <strong>{invoiceNumber}</strong> already exists in purchase
                            history. Change the number before posting to inventory.
                          </p>
                        </div>
                      </div>
                    ) : null}

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="supplier">Supplier (matched)</Label>
                        <select
                          id="supplier"
                          className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
                          {...form.register('supplierId')}
                        >
                          <option value="">Select supplier…</option>
                          {suppliers.map((supplier) => (
                            <option key={supplier.id} value={supplier.id}>
                              {supplier.name}
                            </option>
                          ))}
                        </select>
                        {form.formState.errors.supplierId ? (
                          <p className="text-destructive text-xs">
                            {form.formState.errors.supplierId.message}
                          </p>
                        ) : null}
                        {supplierMatch ? (
                          <div className="bg-muted/50 flex flex-wrap items-center gap-2 rounded-md p-2 text-xs">
                            <span className="text-muted-foreground">OCR read:</span>
                            <span className="font-medium">{extractedSupplierName}</span>
                            <Badge variant={supplierMatch.method === 'exact' ? 'success' : 'warning'}>
                              {formatPercent(supplierMatch.score * 100, 0)} match
                            </Badge>
                            {selectedSupplier && selectedSupplier.id !== supplierMatch.supplier.id ? (
                              <span className="text-muted-foreground">(manually overridden)</span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="invoiceNumber">Invoice number</Label>
                        <Input id="invoiceNumber" {...form.register('invoiceNumber')} />
                        {form.formState.errors.invoiceNumber ? (
                          <p className="text-destructive text-xs">
                            {form.formState.errors.invoiceNumber.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="invoiceDate">Invoice date</Label>
                        <Input id="invoiceDate" type="date" {...form.register('invoiceDate')} />
                        {form.formState.errors.invoiceDate ? (
                          <p className="text-destructive text-xs">
                            {form.formState.errors.invoiceDate.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-2">
                        <Label>Target branch</Label>
                        <Input value={targetBranchId.replace('-', ' ')} disabled />
                        <p className="text-muted-foreground text-xs">
                          Batches post to the branch selected in the top bar.
                        </p>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-medium">Line items</h3>
                        <Badge variant="outline">{fields.length} items</Badge>
                      </div>
                      <div className="overflow-x-auto rounded-lg border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Medicine</TableHead>
                              <TableHead>Batch</TableHead>
                              <TableHead>Qty</TableHead>
                              <TableHead>Unit cost</TableHead>
                              <TableHead>Expiry</TableHead>
                              <TableHead>Confidence</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {fields.map((field, index) => {
                              const confidence = form.watch(`lines.${index}.confidence`) ?? 0
                              return (
                                <TableRow key={field.id}>
                                  <TableCell className="min-w-[160px]">
                                    <Input
                                      className="h-8"
                                      {...form.register(`lines.${index}.medicineName`)}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      className="h-8 w-28"
                                      {...form.register(`lines.${index}.batchNumber`)}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      className="h-8 w-20"
                                      type="number"
                                      min={1}
                                      {...form.register(`lines.${index}.quantity`)}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      className="h-8 w-24"
                                      type="number"
                                      step="0.01"
                                      min={0}
                                      {...form.register(`lines.${index}.unitCost`)}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      className="h-8 w-36"
                                      type="date"
                                      {...form.register(`lines.${index}.expiryDate`)}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant={confidenceBadgeVariant(confidence)}>
                                      {formatPercent(confidence * 100, 0)}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setPreviewOpen(true)}
                        disabled={!form.formState.isValid && !watchedValues.lines?.length}
                      >
                        <PackagePlus className="size-4" />
                        Preview inventory changes
                      </Button>
                      <Button
                        type="button"
                        onClick={() => void form.trigger().then((valid) => valid && setPreviewOpen(true))}
                        disabled={isDuplicate}
                      >
                        Post to inventory
                      </Button>
                      {isDuplicate ? (
                        <p className="text-destructive flex items-center gap-1 text-sm">
                          <XCircle className="size-4" />
                          Resolve duplicate before posting
                        </p>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="text-secondary size-5" />
                Purchase History
              </CardTitle>
              <CardDescription>Previously captured supplier invoices in demo data.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
                {sortedInvoices.map((invoice) => {
                  const supplier = suppliers.find((item) => item.id === invoice.supplierId)
                  return (
                    <motion.div
                      key={invoice.id}
                      layout
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="glass-card hover-glow rounded-lg p-4"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium">{invoice.invoiceNumber}</p>
                          <p className="text-muted-foreground text-sm">
                            {supplier?.name ?? 'Unknown supplier'}
                          </p>
                        </div>
                        {invoiceStatusBadge(invoice.status)}
                      </div>
                      <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                        <span>{formatDate(invoice.invoiceDate)}</span>
                        <span>{invoice.lines.length} lines</span>
                        <span>{formatCurrency(invoice.totalAmount)}</span>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Inventory impact preview</DialogTitle>
            <DialogDescription>
              Simulated batch additions for{' '}
              <span className="font-medium capitalize">{targetBranchId.replace('-', ' ')}</span>{' '}
              branch before posting.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Current</TableHead>
                  <TableHead>Add</TableHead>
                  <TableHead>New stock</TableHead>
                  <TableHead>Expiry</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryPreview.map((row) => (
                  <TableRow key={`${row.batchNumber}-${row.medicineName}`}>
                    <TableCell>{row.medicineName}</TableCell>
                    <TableCell>{row.batchNumber}</TableCell>
                    <TableCell>{row.currentStock}</TableCell>
                    <TableCell className="text-success font-medium">+{row.quantityAdded}</TableCell>
                    <TableCell>{row.newStock}</TableCell>
                    <TableCell>{formatDate(row.expiryDate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="bg-muted/40 space-y-1 rounded-lg p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(previewTotals.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">VAT (15%)</span>
              <span>{formatCurrency(previewTotals.vatAmount)}</span>
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between font-medium">
              <span>Invoice total</span>
              <span>{formatCurrency(previewTotals.total)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handlePostToInventory} disabled={isDuplicate}>
              Confirm & post to inventory
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
