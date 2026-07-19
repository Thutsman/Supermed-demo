import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, Package, Search, ShieldAlert } from 'lucide-react'

import { useAppState } from '@/app/providers'
import {
  getInventoryValue,
  getLowStockMedicines,
  getMedicineStock,
  getOutOfStockMedicines,
  getStockHeatMap,
} from '@/analytics/metrics'
import { MetricCard } from '@/components/shared/metric-card'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { daysUntil, formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

function stockBadgeVariant(stock: number, reorderLevel: number) {
  if (stock === 0) return 'destructive' as const
  if (stock <= reorderLevel) return 'warning' as const
  return 'success' as const
}

function heatLevelClass(level: 'high' | 'medium' | 'low') {
  if (level === 'high') return 'bg-success/80'
  if (level === 'medium') return 'bg-warning/80'
  return 'bg-destructive/80'
}

export default function InventoryPage() {
  const { state, selectedBranchId } = useAppState()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const [localQuery, setLocalQuery] = useState(query)
  const branchFilter = selectedBranchId === 'all' ? undefined : selectedBranchId

  useEffect(() => {
    setLocalQuery(query)
  }, [query])

  const lowStock = useMemo(
    () => getLowStockMedicines(state.data, branchFilter),
    [state.data, branchFilter],
  )
  const outOfStock = useMemo(
    () => getOutOfStockMedicines(state.data, branchFilter),
    [state.data, branchFilter],
  )
  const inventoryValue = useMemo(
    () => getInventoryValue(state.data, branchFilter),
    [state.data, branchFilter],
  )
  const heatMap = useMemo(() => getStockHeatMap(state.data), [state.data])

  const medicineRows = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return state.data.medicines
      .map((medicine) => {
        const stock = getMedicineStock(state.data, medicine.id, branchFilter)
        const batches = state.data.batches.filter(
          (batch) =>
            batch.medicineId === medicine.id &&
            (!branchFilter || batch.branchId === branchFilter),
        )
        const nearestExpiry = batches
          .map((batch) => batch.expiryDate)
          .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0]
        return { medicine, stock, batches, nearestExpiry }
      })
      .filter(({ medicine, batches }) => {
        if (!normalized) return true
        return (
          medicine.name.toLowerCase().includes(normalized) ||
          medicine.genericName.toLowerCase().includes(normalized) ||
          medicine.sku.toLowerCase().includes(normalized) ||
          medicine.barcode.includes(normalized) ||
          batches.some((batch) => batch.batchNumber.toLowerCase().includes(normalized))
        )
      })
      .sort((a, b) => a.medicine.name.localeCompare(b.medicine.name))
  }, [state.data, query, branchFilter])

  const filterByTab = (tab: string, rows: typeof medicineRows) => {
    if (tab === 'low') {
      const ids = new Set(lowStock.map((m) => m.id))
      return rows.filter((row) => ids.has(row.medicine.id))
    }
    if (tab === 'out') {
      const ids = new Set(outOfStock.map((m) => m.id))
      return rows.filter((row) => ids.has(row.medicine.id))
    }
    return rows
  }

  const applySearch = (value: string) => {
    setLocalQuery(value)
    if (value.trim()) {
      setSearchParams({ q: value.trim() })
    } else {
      setSearchParams({})
    }
  }

  const renderTable = (rows: typeof medicineRows) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Medicine</TableHead>
          <TableHead>Barcode</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Stock</TableHead>
          <TableHead>Batches</TableHead>
          <TableHead>Expiry</TableHead>
          <TableHead>Flags</TableHead>
          <TableHead className="text-right">Sell Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="text-muted-foreground py-8 text-center">
              No medicines match your search.
            </TableCell>
          </TableRow>
        ) : (
          rows.map(({ medicine, stock, batches, nearestExpiry }) => (
            <TableRow key={medicine.id}>
              <TableCell>
                <div>
                  <p className="font-medium">{medicine.name}</p>
                  <p className="text-muted-foreground text-xs">{medicine.genericName}</p>
                </div>
              </TableCell>
              <TableCell className="font-mono text-xs">{medicine.barcode}</TableCell>
              <TableCell>{medicine.category}</TableCell>
              <TableCell>
                <Badge variant={stockBadgeVariant(stock, medicine.reorderLevel)}>
                  {formatNumber(stock)} {medicine.unit}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{batches.length} batch{batches.length !== 1 ? 'es' : ''}</Badge>
              </TableCell>
              <TableCell>
                {nearestExpiry ? (
                  <div className="flex flex-col gap-1">
                    <span>{formatDate(nearestExpiry)}</span>
                    {daysUntil(nearestExpiry) <= 60 ? (
                      <Badge variant="warning">{daysUntil(nearestExpiry)}d left</Badge>
                    ) : null}
                  </div>
                ) : (
                  '—'
                )}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {medicine.isControlled ? (
                    <Badge variant="destructive">
                      <ShieldAlert className="size-3" />
                      Controlled
                    </Badge>
                  ) : null}
                  {medicine.requiresPrescription ? (
                    <Badge variant="outline">Rx</Badge>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="text-right">{formatCurrency(medicine.sellPrice)}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="Searchable medicine catalogue with batch tracking, stock levels, and branch heat map."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total SKUs"
          value={state.data.medicines.length}
          icon={<Package className="size-4" />}
        />
        <MetricCard
          title="Low Stock"
          value={lowStock.length}
          hint="At or below reorder level"
          icon={<AlertTriangle className="size-4" />}
        />
        <MetricCard
          title="Out of Stock"
          value={outOfStock.length}
          icon={<AlertTriangle className="size-4" />}
        />
        <MetricCard
          title="Inventory Value"
          value={inventoryValue}
          format="currency"
          hint={selectedBranchId === 'all' ? 'All branches' : 'Selected branch'}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock Heat Map</CardTitle>
          <CardDescription>Quick visual summary of top medicines across branches</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="mb-2 grid grid-cols-[140px_repeat(4,minmax(0,1fr))] gap-2 text-xs font-medium">
              <div />
              {heatMap.map(({ branch }) => (
                <div key={branch.id} className="text-center">
                  {branch.shortName}
                </div>
              ))}
            </div>
            {heatMap[0]?.medicines.map((_, index) => (
              <div
                key={heatMap[0].medicines[index].medicine.id}
                className="mb-1 grid grid-cols-[140px_repeat(4,minmax(0,1fr))] gap-2"
              >
                <div className="truncate text-xs">{heatMap[0].medicines[index].medicine.name}</div>
                {heatMap.map(({ branch, medicines }) => {
                  const cell = medicines[index]
                  return (
                    <motion.div
                      key={branch.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={cn(
                        'flex h-8 items-center justify-center rounded-md text-[10px] font-medium text-white',
                        heatLevelClass(cell.level),
                      )}
                      title={`${cell.medicine.name}: ${cell.stock} units`}
                    >
                      {cell.stock}
                    </motion.div>
                  )
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Medicine Catalogue</CardTitle>
            <CardDescription>
              Search by name, SKU, barcode, or batch number. Use ?q= in the URL for deep links.
            </CardDescription>
          </div>
          <div className="relative w-full sm:max-w-sm">
            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={localQuery}
              onChange={(event) => applySearch(event.target.value)}
              placeholder="Search medicines or scan barcode..."
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All ({medicineRows.length})</TabsTrigger>
              <TabsTrigger value="low">Low Stock ({lowStock.length})</TabsTrigger>
              <TabsTrigger value="out">Out of Stock ({outOfStock.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="all" className="mt-4">
              {renderTable(medicineRows)}
            </TabsContent>
            <TabsContent value="low" className="mt-4">
              {renderTable(filterByTab('low', medicineRows))}
            </TabsContent>
            <TabsContent value="out" className="mt-4">
              {renderTable(filterByTab('out', medicineRows))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
