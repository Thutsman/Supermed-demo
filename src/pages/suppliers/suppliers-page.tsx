import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Clock, Package, Star, Truck } from 'lucide-react'

import { useAppState } from '@/app/providers'
import { getSupplierPerformance } from '@/analytics/metrics'
import { MetricCard } from '@/components/shared/metric-card'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { PurchaseOrderStatus } from '@/domain/types'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

function orderStatusVariant(status: PurchaseOrderStatus) {
  if (status === 'received') return 'success' as const
  if (status === 'delayed') return 'destructive' as const
  if (status === 'in_transit') return 'warning' as const
  return 'secondary' as const
}

function orderStatusLabel(status: PurchaseOrderStatus) {
  return status.replace('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase())
}

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const
  if (score >= 70) return 'warning' as const
  return 'destructive' as const
}

export default function SuppliersPage() {
  const { state } = useAppState()

  const performance = useMemo(() => getSupplierPerformance(state.data), [state.data])
  const purchaseOrders = useMemo(
    () =>
      [...state.data.purchaseOrders].sort(
        (a, b) => new Date(b.orderedAt).getTime() - new Date(a.orderedAt).getTime(),
      ),
    [state.data.purchaseOrders],
  )

  const openOrders = purchaseOrders.filter(
    (order) => order.status === 'ordered' || order.status === 'in_transit' || order.status === 'delayed',
  ).length
  const avgScore =
    performance.length > 0
      ? performance.reduce((sum, entry) => sum + entry.score, 0) / performance.length
      : 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        description="Supplier scorecards, delivery performance, and purchase order tracking."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Active Suppliers"
          value={state.data.suppliers.length}
          icon={<Truck className="size-4" />}
        />
        <MetricCard title="Avg Score" value={avgScore} format="number" icon={<Star className="size-4" />} />
        <MetricCard title="Open Orders" value={openOrders} icon={<Package className="size-4" />} />
        <MetricCard
          title="Total POs"
          value={purchaseOrders.length}
          hint="All time"
          icon={<Clock className="size-4" />}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {performance.slice(0, 9).map((entry, index) => (
          <motion.div
            key={entry.supplier.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
          >
            <Card className="hover-glow h-full gap-4 py-5">
              <CardHeader className="px-5 pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{entry.supplier.name}</CardTitle>
                    <CardDescription>{entry.supplier.contact}</CardDescription>
                  </div>
                  <Badge variant={scoreVariant(entry.score)}>{entry.score}/100</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 px-5 text-sm">
                <div className="flex flex-wrap gap-1">
                  {entry.supplier.categories.map((category) => (
                    <Badge key={category} variant="outline">
                      {category}
                    </Badge>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-muted-foreground text-xs">Avg Delivery</p>
                    <p className="font-semibold">{entry.averageDeliveryDays} days</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Late Deliveries</p>
                    <p className="font-semibold">{formatNumber(entry.lateDeliveries)}</p>
                  </div>
                </div>
                <p className="text-muted-foreground text-xs">
                  {entry.supplier.email} · {entry.supplier.phone}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Purchase Orders</CardTitle>
          <CardDescription>Recent procurement activity across branches</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Unit Cost</TableHead>
                <TableHead>Ordered</TableHead>
                <TableHead>Expected</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrders.slice(0, 50).map((order) => {
                const supplier = state.data.suppliers.find((s) => s.id === order.supplierId)
                const branch = state.data.branches.find((b) => b.id === order.branchId)
                const medicine = state.data.medicines.find((m) => m.id === order.medicineId)
                return (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{supplier?.name ?? order.supplierId}</TableCell>
                    <TableCell>{branch?.shortName ?? order.branchId}</TableCell>
                    <TableCell>{medicine?.name ?? order.medicineId}</TableCell>
                    <TableCell>{formatNumber(order.quantity)}</TableCell>
                    <TableCell>{formatCurrency(order.unitCost)}</TableCell>
                    <TableCell>{formatDate(order.orderedAt)}</TableCell>
                    <TableCell>{formatDate(order.expectedArrival)}</TableCell>
                    <TableCell>
                      <Badge variant={orderStatusVariant(order.status)}>
                        {orderStatusLabel(order.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(order.quantity * order.unitCost)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
