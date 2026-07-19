import { useMemo } from 'react'
import { AlertTriangle, Archive, Clock, Receipt } from 'lucide-react'

import { useAppState } from '@/app/providers'
import {
  getDeadStockMedicines,
  getExpiringMedicines,
  getInventoryValue,
  getSlowMovingMedicines,
  getVatSummary,
} from '@/analytics/metrics'
import { MetricCard } from '@/components/shared/metric-card'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { daysUntil, formatCurrency, formatDate, formatNumber, formatPercent } from '@/lib/format'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

export default function ReportsPage() {
  const { state, selectedBranchId } = useAppState()
  const branchFilter = selectedBranchId === 'all' ? undefined : selectedBranchId
  const filters = useMemo(
    () => ({ branchId: selectedBranchId }),
    [selectedBranchId],
  )

  const expiring = useMemo(
    () => getExpiringMedicines(state.data, 60, branchFilter),
    [state.data, branchFilter],
  )
  const slowMoving = useMemo(
    () => getSlowMovingMedicines(state.data, 90, branchFilter),
    [state.data, branchFilter],
  )
  const deadStock = useMemo(
    () => getDeadStockMedicines(state.data, 120, branchFilter),
    [state.data, branchFilter],
  )
  const vat = useMemo(() => getVatSummary(state.data, filters), [state.data, filters])
  const inventoryValue = useMemo(
    () => getInventoryValue(state.data, branchFilter),
    [state.data, branchFilter],
  )

  const expiringRows = useMemo(() => {
    return expiring.map((medicine) => {
      const batches = state.data.batches.filter(
        (batch) =>
          batch.medicineId === medicine.id &&
          (!branchFilter || batch.branchId === branchFilter),
      )
      const nearest = batches.sort(
        (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime(),
      )[0]
      return { medicine, batch: nearest }
    })
  }, [expiring, state.data.batches, branchFilter])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Operational reports for expiry risk, slow stock, dead stock, and VAT reconciliation."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Expiring Soon"
          value={expiring.length}
          hint="Within 60 days"
          icon={<Clock className="size-4" />}
        />
        <MetricCard
          title="Slow Moving"
          value={slowMoving.length}
          hint="No sales in 90 days"
          icon={<AlertTriangle className="size-4" />}
        />
        <MetricCard
          title="Dead Stock"
          value={deadStock.length}
          hint="No sales in 120 days"
          icon={<Archive className="size-4" />}
        />
        <MetricCard
          title="Inventory Value"
          value={inventoryValue}
          format="currency"
          icon={<Receipt className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>VAT Summary</CardTitle>
          <CardDescription>Monthly VAT collected vs estimated input VAT paid</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-card rounded-lg p-4">
              <p className="text-muted-foreground text-sm">VAT Collected</p>
              <p className="text-2xl font-semibold">{formatCurrency(vat.collected)}</p>
            </div>
            <div className="glass-card rounded-lg p-4">
              <p className="text-muted-foreground text-sm">Input VAT (Est.)</p>
              <p className="text-2xl font-semibold">{formatCurrency(vat.paid)}</p>
            </div>
            <div className="glass-card rounded-lg p-4">
              <p className="text-muted-foreground text-sm">Net Position</p>
              <p className="text-2xl font-semibold">{formatCurrency(vat.collected - vat.paid)}</p>
              <Badge variant={vat.collected >= vat.paid ? 'success' : 'warning'} className="mt-2">
                {formatPercent(vat.paid ? ((vat.collected - vat.paid) / vat.paid) * 100 : 0, 1)} margin
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Stock Reports</CardTitle>
          <CardDescription>Actionable inventory intelligence</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="expiry">
            <TabsList>
              <TabsTrigger value="expiry">Expiry ({expiring.length})</TabsTrigger>
              <TabsTrigger value="slow">Slow Stock ({slowMoving.length})</TabsTrigger>
              <TabsTrigger value="dead">Dead Stock ({deadStock.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="expiry" className="mt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Days Left</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Qty</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiringRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                        No medicines expiring within 60 days.
                      </TableCell>
                    </TableRow>
                  ) : (
                    expiringRows.map(({ medicine, batch }) => (
                      <TableRow key={`${medicine.id}-${batch?.id ?? 'none'}`}>
                        <TableCell className="font-medium">{medicine.name}</TableCell>
                        <TableCell>{batch?.batchNumber ?? '—'}</TableCell>
                        <TableCell>{batch ? formatDate(batch.expiryDate) : '—'}</TableCell>
                        <TableCell>
                          {batch ? (
                            <Badge variant={daysUntil(batch.expiryDate) <= 30 ? 'destructive' : 'warning'}>
                              {daysUntil(batch.expiryDate)} days
                            </Badge>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell>{medicine.category}</TableCell>
                        <TableCell>{batch ? formatNumber(batch.quantity) : '—'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="slow" className="mt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Sell Price</TableHead>
                    <TableHead>Reorder Level</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {slowMoving.map((medicine) => (
                    <TableRow key={medicine.id}>
                      <TableCell className="font-medium">{medicine.name}</TableCell>
                      <TableCell>{medicine.category}</TableCell>
                      <TableCell>{medicine.sku}</TableCell>
                      <TableCell>{formatCurrency(medicine.sellPrice)}</TableCell>
                      <TableCell>{formatNumber(medicine.reorderLevel)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="dead" className="mt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Cost Price</TableHead>
                    <TableHead>Sell Price</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deadStock.map((medicine) => (
                    <TableRow key={medicine.id}>
                      <TableCell className="font-medium">{medicine.name}</TableCell>
                      <TableCell>{medicine.category}</TableCell>
                      <TableCell>{formatCurrency(medicine.costPrice)}</TableCell>
                      <TableCell>{formatCurrency(medicine.sellPrice)}</TableCell>
                      <TableCell>
                        <Badge variant="destructive">No movement 120d</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
