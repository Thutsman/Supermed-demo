import { useMemo } from 'react'
import { CreditCard, Pill, Receipt, ShoppingCart } from 'lucide-react'

import { useAppState } from '@/app/providers'
import {
  getAverageBasketValue,
  getMonthTransactions,
  getPrescriptionsToday,
  getSalesToday,
} from '@/analytics/metrics'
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
import type { AnalyticsFilters } from '@/analytics/metrics'
import type { BranchId, PaymentMethod } from '@/domain/types'
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/format'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

function paymentLabel(method: PaymentMethod) {
  if (method === 'medical_aid') return 'Medical Aid'
  return method.charAt(0).toUpperCase() + method.slice(1)
}

function paymentVariant(method: PaymentMethod) {
  if (method === 'cash') return 'success' as const
  if (method === 'card') return 'secondary' as const
  return 'outline' as const
}

export default function SalesPage() {
  const { state, selectedBranchId } = useAppState()
  const branchFilter = selectedBranchId === 'all' ? 'all' : selectedBranchId

  const filters = useMemo<AnalyticsFilters>(
    () => ({ branchId: branchFilter as BranchId | 'all' }),
    [branchFilter],
  )
  const monthTransactions = useMemo(
    () => getMonthTransactions(state.data, filters),
    [state.data, filters],
  )
  const salesToday = useMemo(() => getSalesToday(state.data, filters), [state.data, filters])
  const avgBasket = useMemo(() => getAverageBasketValue(state.data, filters), [state.data, filters])
  const prescriptionsToday = useMemo(
    () => getPrescriptionsToday(state.data, filters),
    [state.data, filters],
  )

  const sortedTransactions = useMemo(
    () =>
      [...monthTransactions].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      ),
    [monthTransactions],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales"
        description="Transaction history with payment methods, VAT breakdown, and prescription counts."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Sales Today"
          value={salesToday}
          format="currency"
          icon={<ShoppingCart className="size-4" />}
        />
        <MetricCard
          title="Transactions"
          value={monthTransactions.length}
          hint="This month"
          icon={<Receipt className="size-4" />}
        />
        <MetricCard
          title="Avg Basket"
          value={avgBasket}
          format="currency"
          icon={<CreditCard className="size-4" />}
        />
        <MetricCard
          title="Prescriptions Today"
          value={prescriptionsToday}
          icon={<Pill className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
          <CardDescription>
            {formatNumber(sortedTransactions.length)} transactions this month
            {selectedBranchId !== 'all'
              ? ` · ${state.data.branches.find((b) => b.id === selectedBranchId)?.name}`
              : ' · All branches'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>VAT</TableHead>
                <TableHead>Rx</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedTransactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-muted-foreground py-8 text-center">
                    No transactions found for the selected branch.
                  </TableCell>
                </TableRow>
              ) : (
                sortedTransactions.slice(0, 100).map((transaction) => {
                  const branch = state.data.branches.find((b) => b.id === transaction.branchId)
                  const customer = state.data.customers.find((c) => c.id === transaction.customerId)
                  const rxItems = transaction.items.filter((item) => item.isPrescription).length
                  return (
                    <TableRow key={transaction.id}>
                      <TableCell>{formatDateTime(transaction.timestamp)}</TableCell>
                      <TableCell>{branch?.shortName ?? transaction.branchId}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{customer?.name ?? 'Walk-in'}</p>
                          {customer?.medicalAid ? (
                            <p className="text-muted-foreground text-xs">{customer.medicalAid}</p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>{transaction.items.length}</TableCell>
                      <TableCell>
                        <Badge variant={paymentVariant(transaction.paymentMethod)}>
                          {paymentLabel(transaction.paymentMethod)}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatCurrency(transaction.subtotal)}</TableCell>
                      <TableCell>{formatCurrency(transaction.vatAmount)}</TableCell>
                      <TableCell>
                        {transaction.prescriptionsFilled > 0 || rxItems > 0 ? (
                          <Badge variant="outline">{transaction.prescriptionsFilled || rxItems}</Badge>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(transaction.total)}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
