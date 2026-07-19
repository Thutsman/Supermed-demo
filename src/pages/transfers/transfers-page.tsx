import { useMemo } from 'react'
import { ArrowRight, Package, Truck } from 'lucide-react'

import { useAppState } from '@/app/providers'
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
import type { TransferStatus } from '@/domain/types'
import { formatDateTime, formatNumber } from '@/lib/format'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

function statusVariant(status: TransferStatus) {
  if (status === 'delivered') return 'success' as const
  if (status === 'pending') return 'warning' as const
  return 'secondary' as const
}

function statusLabel(status: TransferStatus) {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export default function TransfersPage() {
  const { state } = useAppState()

  const transfers = useMemo(
    () =>
      [...state.data.transfers].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [state.data.transfers],
  )

  const counts = useMemo(
    () => ({
      requested: transfers.filter((t) => t.status === 'requested').length,
      pending: transfers.filter((t) => t.status === 'pending').length,
      delivered: transfers.filter((t) => t.status === 'delivered').length,
    }),
    [transfers],
  )

  const renderTable = (rows: typeof transfers) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Route</TableHead>
          <TableHead>Medicine</TableHead>
          <TableHead>Quantity</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Requested</TableHead>
          <TableHead>Updated</TableHead>
          <TableHead>Notes</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="text-muted-foreground py-8 text-center">
              No transfers in this category.
            </TableCell>
          </TableRow>
        ) : (
          rows.map((transfer) => {
            const from = state.data.branches.find((b) => b.id === transfer.fromBranchId)
            const to = state.data.branches.find((b) => b.id === transfer.toBranchId)
            const medicine = state.data.medicines.find((m) => m.id === transfer.medicineId)
            return (
              <TableRow key={transfer.id}>
                <TableCell>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">{from?.shortName}</span>
                    <ArrowRight className="text-muted-foreground size-3" />
                    <span className="font-medium">{to?.shortName}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium">{medicine?.name ?? transfer.medicineId}</p>
                    <p className="text-muted-foreground text-xs">{medicine?.sku}</p>
                  </div>
                </TableCell>
                <TableCell>
                  {formatNumber(transfer.quantity)} {medicine?.unit ?? 'units'}
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(transfer.status)}>{statusLabel(transfer.status)}</Badge>
                </TableCell>
                <TableCell>{formatDateTime(transfer.requestedAt)}</TableCell>
                <TableCell>{formatDateTime(transfer.updatedAt)}</TableCell>
                <TableCell className="max-w-[200px] truncate">{transfer.notes ?? '—'}</TableCell>
              </TableRow>
            )
          })
        )}
      </TableBody>
    </Table>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transfers"
        description="Inter-branch stock movements with live status tracking."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Total Transfers" value={transfers.length} icon={<Truck className="size-4" />} />
        <MetricCard title="Requested" value={counts.requested} />
        <MetricCard title="In Transit" value={counts.pending} hint="Pending delivery" />
        <MetricCard title="Delivered" value={counts.delivered} icon={<Package className="size-4" />} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transfer Log</CardTitle>
          <CardDescription>Stock rebalancing between SuperMed branches</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All ({transfers.length})</TabsTrigger>
              <TabsTrigger value="requested">Requested ({counts.requested})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({counts.pending})</TabsTrigger>
              <TabsTrigger value="delivered">Delivered ({counts.delivered})</TabsTrigger>
            </TabsList>
            <TabsContent value="all" className="mt-4">
              {renderTable(transfers)}
            </TabsContent>
            <TabsContent value="requested" className="mt-4">
              {renderTable(transfers.filter((t) => t.status === 'requested'))}
            </TabsContent>
            <TabsContent value="pending" className="mt-4">
              {renderTable(transfers.filter((t) => t.status === 'pending'))}
            </TabsContent>
            <TabsContent value="delivered" className="mt-4">
              {renderTable(transfers.filter((t) => t.status === 'delivered'))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
