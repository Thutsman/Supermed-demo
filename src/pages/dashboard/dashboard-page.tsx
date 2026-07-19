import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Boxes,
  CreditCard,
  Package,
  Pill,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { useAppState } from '@/app/providers'
import { generateCeoInsights } from '@/analytics/insights'
import * as analytics from '@/analytics/metrics'
import { ChartCard } from '@/components/shared/chart-card'
import { MetricCard } from '@/components/shared/metric-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { BranchId, PurchaseOrderStatus, StockLevel, TransferStatus } from '@/domain/types'
import { BRANCHES } from '@/domain/types'
import { formatCompact, formatCurrency, formatDate, formatDateTime, formatPercent } from '@/lib/format'
import { chartCurrency } from '@/lib/charts'
import { cn } from '@/lib/utils'

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

const STOCK_LEVEL_STYLES: Record<StockLevel, string> = {
  high: 'bg-success/80',
  medium: 'bg-warning/80',
  low: 'bg-destructive/80',
}

function resolveBranchId(branchId: BranchId | 'all'): BranchId | undefined {
  return branchId === 'all' ? undefined : branchId
}

function transferStatusVariant(status: TransferStatus) {
  if (status === 'delivered') return 'success' as const
  if (status === 'pending') return 'warning' as const
  return 'secondary' as const
}

function purchaseOrderStatusVariant(status: PurchaseOrderStatus) {
  if (status === 'received') return 'success' as const
  if (status === 'delayed') return 'destructive' as const
  if (status === 'in_transit') return 'warning' as const
  return 'secondary' as const
}

function alertSeverityVariant(severity: 'critical' | 'warning' | 'success' | 'info') {
  if (severity === 'critical') return 'destructive' as const
  if (severity === 'warning') return 'warning' as const
  if (severity === 'success') return 'success' as const
  return 'secondary' as const
}

function insightToneVariant(tone: 'positive' | 'neutral' | 'warning') {
  if (tone === 'positive') return 'success' as const
  if (tone === 'warning') return 'warning' as const
  return 'secondary' as const
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { state, selectedBranchId, isManager } = useAppState()
  const data = state.data
  const filters = useMemo(() => ({ branchId: selectedBranchId }), [selectedBranchId])
  const branchId = resolveBranchId(selectedBranchId)

  const branchLabel =
    selectedBranchId === 'all'
      ? 'All branches'
      : (BRANCHES.find((branch) => branch.id === selectedBranchId)?.name ?? 'Selected branch')

  const managerName = useMemo(() => {
    if (!isManager || selectedBranchId === 'all') return null
    const branch = data.branches.find((item) => item.id === selectedBranchId)
    return data.employees.find((employee) => employee.id === branch?.managerId)?.name ?? null
  }, [data.branches, data.employees, isManager, selectedBranchId])

  const metrics = useMemo(() => {
    const salesToday = analytics.getSalesToday(data, filters)
    const salesYesterday = analytics.getSalesYesterday(data, filters)
    const salesDelta =
      salesYesterday > 0
        ? ((salesToday - salesYesterday) / salesYesterday) * 100
        : salesToday > 0
          ? 100
          : 0

    return {
      salesToday,
      salesDelta,
      monthlyRevenue: analytics.getMonthlyRevenue(data, filters),
      grossProfitPercent: analytics.getGrossProfitPercent(data, filters),
      prescriptionsToday: analytics.getPrescriptionsToday(data, filters),
      customersServed: analytics.getCustomersServedToday(data, filters),
      averageBasket: analytics.getAverageBasketValue(data, filters),
      inventoryValue: analytics.getInventoryValue(data, branchId),
      lowStockCount: analytics.getLowStockMedicines(data, branchId).length,
      outOfStockCount: analytics.getOutOfStockMedicines(data, branchId).length,
      expiringCount: analytics.getExpiringMedicines(data, 60, branchId).length,
      deadStockCount: analytics.getDeadStockMedicines(data, 120, branchId).length,
      stockTurnover: analytics.getStockTurnover(data, filters),
      vatSummary: analytics.getVatSummary(data, filters),
    }
  }, [branchId, data, filters])

  const topSelling = useMemo(() => analytics.getTopSellingMedicines(data, 8, filters), [data, filters])

  const slowMoving = useMemo(
    () => ({
      days30: analytics.getSlowMovingMedicines(data, 30, branchId).length,
      days60: analytics.getSlowMovingMedicines(data, 60, branchId).length,
      days90: analytics.getSlowMovingMedicines(data, 90, branchId).length,
    }),
    [branchId, data],
  )

  const salesByBranch = useMemo(() => analytics.getSalesByBranch(data), [data])
  const branchComparison = useMemo(() => analytics.getBranchComparison(data), [data])
  const branchRanking = useMemo(() => analytics.getBranchRanking(data), [data])

  const stockHeatMap = useMemo(() => {
    const heatMap = analytics.getStockHeatMap(data)
    return selectedBranchId === 'all'
      ? heatMap
      : heatMap.filter((entry) => entry.branch.id === selectedBranchId)
  }, [data, selectedBranchId])

  const dailySalesTrend = useMemo(() => analytics.getDailySalesTrend(data, 30, filters), [data, filters])
  const hourlySales = useMemo(() => analytics.getHourlySales(data, filters), [data, filters])
  const customerTraffic = useMemo(() => analytics.getCustomerTraffic(data, filters), [data, filters])
  const categoryPerformance = useMemo(() => analytics.getCategoryPerformance(data, filters), [data, filters])

  const profitableCategories = useMemo(
    () => [...categoryPerformance].sort((a, b) => b.value - a.value).slice(0, 6),
    [categoryPerformance],
  )

  const paymentMix = useMemo(() => {
    return analytics.getPaymentMix(data, filters).map((entry) => ({
      ...entry,
      label:
        entry.method === 'cash'
          ? 'Cash'
          : entry.method === 'card'
            ? 'Card'
            : 'Medical Aid',
    }))
  }, [data, filters])

  const cashCardMix = useMemo(
    () => paymentMix.filter((entry) => entry.method === 'cash' || entry.method === 'card'),
    [paymentMix],
  )

  const supplierPerformance = useMemo(() => analytics.getSupplierPerformance(data), [data])

  const transfers = useMemo(() => {
    const items = [...data.transfers].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
    if (selectedBranchId === 'all') return items.slice(0, 8)
    return items
      .filter(
        (transfer) =>
          transfer.fromBranchId === selectedBranchId || transfer.toBranchId === selectedBranchId,
      )
      .slice(0, 8)
  }, [data.transfers, selectedBranchId])

  const purchaseOrders = useMemo(() => {
    const items = [...data.purchaseOrders].sort(
      (a, b) => new Date(b.orderedAt).getTime() - new Date(a.orderedAt).getTime(),
    )
    if (selectedBranchId === 'all') return items.slice(0, 8)
    return items.filter((order) => order.branchId === selectedBranchId).slice(0, 8)
  }, [data.purchaseOrders, selectedBranchId])

  const alerts = useMemo(() => {
    const unread = analytics.getUnreadAlerts(data)
    const scoped =
      selectedBranchId === 'all'
        ? unread
        : unread.filter((alert) => !alert.branchId || alert.branchId === selectedBranchId)
    return scoped.slice(0, 6)
  }, [data, selectedBranchId])

  const ceoInsights = useMemo(
    () => generateCeoInsights(data, selectedBranchId),
    [data, selectedBranchId],
  )

  const getBranchName = (id: BranchId) => BRANCHES.find((branch) => branch.id === id)?.shortName ?? id
  const getMedicineName = (id: string) => data.medicines.find((medicine) => medicine.id === id)?.name ?? id
  const getSupplierName = (id: string) => data.suppliers.find((supplier) => supplier.id === id)?.name ?? id

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {isManager ? 'Branch Operations' : 'Command Centre'}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {isManager ? (
              <>
                Manager workspace for{' '}
                <span className="text-foreground font-medium">{branchLabel}</span>
                {managerName ? (
                  <>
                    {' '}
                    · <span className="text-foreground font-medium">{managerName}</span>
                  </>
                ) : null}
              </>
            ) : (
              <>
                Executive pharmacy overview for{' '}
                <span className="text-foreground font-medium">{branchLabel}</span>
              </>
            )}
          </p>
        </div>
        <Badge variant="outline" className="w-fit">
          Live demo data · {formatDate(data.generatedAt)}
        </Badge>
      </motion.div>

      {isManager ? (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Receive stock invoice', path: '/document-intelligence', variant: 'default' as const },
            { label: 'Request transfer', path: '/transfers', variant: 'secondary' as const },
            { label: 'Review low stock', path: '/inventory', variant: 'outline' as const },
            { label: "Today's sales", path: '/sales', variant: 'outline' as const },
          ].map((action) => (
            <Button
              key={action.path + action.label}
              variant={action.variant}
              size="lg"
              className="h-12 w-full justify-between px-4"
              onClick={() => navigate(action.path)}
            >
              <span>{action.label}</span>
              <ArrowRight className="size-4" />
            </Button>
          ))}
        </section>
      ) : null}

      {/* Primary KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Sales Today"
          value={metrics.salesToday}
          format="currency"
          delta={metrics.salesDelta}
          hint="vs yesterday"
          icon={<TrendingUp className="size-4" />}
        />
        <MetricCard
          title="Revenue This Month"
          value={metrics.monthlyRevenue}
          format="currency"
          icon={<Receipt className="size-4" />}
        />
        <MetricCard
          title="Gross Profit %"
          value={metrics.grossProfitPercent}
          format="percent"
          icon={<Banknote className="size-4" />}
        />
        <MetricCard
          title="Prescriptions Filled Today"
          value={metrics.prescriptionsToday}
          icon={<Pill className="size-4" />}
        />
        <MetricCard
          title="Customers Served"
          value={metrics.customersServed}
          icon={<Users className="size-4" />}
        />
        <MetricCard
          title="Average Basket Value"
          value={metrics.averageBasket}
          format="currency"
          icon={<ShoppingCart className="size-4" />}
        />
        <MetricCard
          title="Total Inventory Value"
          value={metrics.inventoryValue}
          format="currency"
          icon={<Warehouse className="size-4" />}
        />
        <MetricCard
          title="Low Stock Items"
          value={metrics.lowStockCount}
          hint="At or below reorder level"
          icon={<Package className="size-4" />}
        />
        <MetricCard
          title="Out of Stock"
          value={metrics.outOfStockCount}
          icon={<AlertTriangle className="size-4" />}
        />
        <MetricCard
          title="Expiring within 60 days"
          value={metrics.expiringCount}
          icon={<Boxes className="size-4" />}
        />
        <MetricCard
          title="Stock Turnover"
          value={metrics.stockTurnover}
          hint="COGS / inventory (monthly)"
          icon={<TrendingUp className="size-4" />}
        />
        <MetricCard
          title="Dead Stock (120+ days)"
          value={metrics.deadStockCount}
          hint="No sales in 120 days"
          icon={<Package className="size-4" />}
        />
      </section>

      {/* Insights & Alerts */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="hover-glow h-full gap-4 py-5">
            <CardHeader className="px-5 pb-0">
              <CardTitle>{isManager ? 'Branch Insights' : 'CEO Insights'}</CardTitle>
              <CardDescription>
                {isManager
                  ? 'Operational signals for your store today'
                  : 'Actionable executive signals derived from live metrics'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-5">
              {ceoInsights.map((insight) => (
                <div
                  key={insight.id}
                  className="border-border/60 flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <Badge variant={insightToneVariant(insight.tone)}>{insight.tone}</Badge>
                    <p className="text-sm leading-relaxed">{insight.message}</p>
                  </div>
                  {insight.actionPath && insight.actionLabel ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() => {
                        const path = insight.actionPath!
                        if (isManager && (path === '/analytics' || path === '/branches')) {
                          navigate('/reports')
                          return
                        }
                        navigate(path)
                      }}
                    >
                      {insight.actionLabel}
                      <ArrowRight className="size-3.5" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="hover-glow h-full gap-4 py-5">
            <CardHeader className="px-5 pb-0">
              <CardTitle>Alerts Panel</CardTitle>
              <CardDescription>{alerts.length} unread alerts requiring attention</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-5">
              {alerts.length === 0 ? (
                <p className="text-muted-foreground text-sm">No unread alerts for this view.</p>
              ) : (
                alerts.map((alert) => (
                  <div key={alert.id} className="border-border/60 rounded-lg border p-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <Badge variant={alertSeverityVariant(alert.severity)}>{alert.severity}</Badge>
                      <span className="text-muted-foreground text-xs">{formatDateTime(alert.createdAt)}</span>
                    </div>
                    <p className="text-sm font-medium">{alert.title}</p>
                    <p className="text-muted-foreground mt-1 text-xs">{alert.message}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </motion.div>
      </section>

      {/* Sales trends */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Daily Sales Trend" description="Last 30 days">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={dailySalesTrend}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => value.slice(5)}
                tick={{ fontSize: 11 }}
              />
              <YAxis tickFormatter={(value: number) => formatCompact(value)} tick={{ fontSize: 11 }} />
              <Tooltip formatter={chartCurrency} />
              <Line
                type="monotone"
                dataKey="sales"
                stroke="var(--chart-1)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Revenue by Hour" description="Transaction totals by hour of day">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={hourlySales}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} />
              <YAxis tickFormatter={(value: number) => formatCompact(value)} tick={{ fontSize: 11 }} />
              <Tooltip formatter={chartCurrency} />
              <Bar dataKey="sales" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* Branch performance — owner network view only */}
      {!isManager ? (
      <>
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard title="Sales by Branch" description="Monthly revenue per branch" className="xl:col-span-1">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={salesByBranch} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis type="number" tickFormatter={(value: number) => formatCompact(value)} tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="branch.shortName"
                width={72}
                tick={{ fontSize: 11 }}
              />
              <Tooltip formatter={chartCurrency} />
              <Bar dataKey="sales" fill="var(--chart-3)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Branch Comparison" description="Monthly performance metrics" className="xl:col-span-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Branch</TableHead>
                <TableHead>Sales</TableHead>
                <TableHead>Profit</TableHead>
                <TableHead>Customers</TableHead>
                <TableHead>Avg Basket</TableHead>
                <TableHead>Stock Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {branchComparison.map((row) => (
                <TableRow key={row.branch.id}>
                  <TableCell className="font-medium">{row.branch.shortName}</TableCell>
                  <TableCell>{formatCurrency(row.sales)}</TableCell>
                  <TableCell>{formatCurrency(row.profit)}</TableCell>
                  <TableCell>{row.customers}</TableCell>
                  <TableCell>{formatCurrency(row.averageBasket)}</TableCell>
                  <TableCell>{formatCompact(row.stockValue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartCard>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Branch Performance Ranking" description="Ranked by monthly sales">
          <div className="space-y-2 px-3 sm:px-0">
            {branchRanking.map((entry, index) => (
              <div
                key={entry.branch.id}
                className="border-border/60 flex items-center justify-between rounded-lg border px-3 py-2"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex size-7 items-center justify-center rounded-full text-xs font-semibold',
                      index === 0
                        ? 'bg-chart-1/20 text-chart-1'
                        : index === 1
                          ? 'bg-chart-2/20 text-chart-2'
                          : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{entry.branch.name}</p>
                    <p className="text-muted-foreground text-xs">{entry.customers} customers</p>
                  </div>
                </div>
                <p className="text-sm font-semibold">{formatCompact(entry.sales)}</p>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="Customer Traffic" description="Morning / Afternoon / Evening" className="lg:col-span-1">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={customerTraffic}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="VAT Summary" description="Monthly VAT collected vs paid" className="lg:col-span-1">
          <div className="grid gap-4 px-3 sm:px-0">
            <div className="border-border/60 rounded-lg border p-4">
              <p className="text-muted-foreground text-xs">VAT Collected</p>
              <p className="mt-1 text-2xl font-semibold">{formatCurrency(metrics.vatSummary.collected)}</p>
            </div>
            <div className="border-border/60 rounded-lg border p-4">
              <p className="text-muted-foreground text-xs">VAT Paid (Input)</p>
              <p className="mt-1 text-2xl font-semibold">{formatCurrency(metrics.vatSummary.paid)}</p>
            </div>
            <div className="border-border/60 rounded-lg border p-4">
              <p className="text-muted-foreground text-xs">Net VAT Position</p>
              <p className="mt-1 text-2xl font-semibold">
                {formatCurrency(metrics.vatSummary.collected - metrics.vatSummary.paid)}
              </p>
            </div>
          </div>
        </ChartCard>
      </section>
      </>
      ) : (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard title="Customer Traffic" description="Morning / Afternoon / Evening">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={customerTraffic}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="VAT Summary" description="Monthly VAT collected vs paid">
            <div className="grid gap-4 px-3 sm:px-0 sm:grid-cols-3">
              <div className="border-border/60 rounded-lg border p-4">
                <p className="text-muted-foreground text-xs">VAT Collected</p>
                <p className="mt-1 text-xl font-semibold">{formatCurrency(metrics.vatSummary.collected)}</p>
              </div>
              <div className="border-border/60 rounded-lg border p-4">
                <p className="text-muted-foreground text-xs">VAT Paid</p>
                <p className="mt-1 text-xl font-semibold">{formatCurrency(metrics.vatSummary.paid)}</p>
              </div>
              <div className="border-border/60 rounded-lg border p-4">
                <p className="text-muted-foreground text-xs">Net Position</p>
                <p className="mt-1 text-xl font-semibold">
                  {formatCurrency(metrics.vatSummary.collected - metrics.vatSummary.paid)}
                </p>
              </div>
            </div>
          </ChartCard>
        </section>
      )}

      {/* Category & payment */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard title="Category Performance" description="Revenue by medicine category">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={categoryPerformance}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis dataKey="category" tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(value: number) => formatCompact(value)} tick={{ fontSize: 11 }} />
              <Tooltip formatter={chartCurrency} />
              <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Most Profitable Categories" description="Top categories by revenue share">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={profitableCategories}
                dataKey="value"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
              >
                {profitableCategories.map((entry, index) => (
                  <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={chartCurrency} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Cash vs Card Payment Mix" description="Payment method breakdown">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={cashCardMix}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
              >
                <Cell fill="var(--chart-1)" />
                <Cell fill="var(--chart-2)" />
              </Pie>
              <Tooltip formatter={chartCurrency} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* Inventory insights */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Top Selling Medicines" description="Units sold across filtered transactions">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Units</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topSelling.map((entry, index) => (
                <TableRow key={entry.medicine.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell className="font-medium">{entry.medicine.name}</TableCell>
                  <TableCell>{entry.medicine.category}</TableCell>
                  <TableCell className="text-right">{entry.quantity}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartCard>

        <ChartCard title="Slow Moving Stock" description="In-stock items with no recent sales">
          <div className="grid grid-cols-1 gap-3 px-3 sm:grid-cols-3 sm:px-0">
            {[
              { label: '30 days', value: slowMoving.days30 },
              { label: '60 days', value: slowMoving.days60 },
              { label: '90 days', value: slowMoving.days90 },
            ].map((bucket) => (
              <div key={bucket.label} className="border-border/60 rounded-lg border p-4 text-center">
                <p className="text-muted-foreground text-xs">{bucket.label}</p>
                <p className="mt-2 text-3xl font-semibold">{bucket.value}</p>
                <p className="text-muted-foreground mt-1 text-xs">SKUs</p>
              </div>
            ))}
          </div>
          <p className="text-muted-foreground mt-4 px-3 text-xs sm:px-0">
            {metrics.deadStockCount} items have had no movement in 120+ days.
          </p>
        </ChartCard>
      </section>

      {/* Stock heat map */}
      <ChartCard title="Stock Heat Map" description="Red = low · Amber = medium · Green = high stock levels">
        <div className="overflow-x-auto px-1">
          <div className="min-w-[640px] space-y-3">
            {stockHeatMap.map((branchRow) => (
              <div key={branchRow.branch.id}>
                <p className="mb-2 text-sm font-medium">{branchRow.branch.shortName}</p>
                <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
                  {branchRow.medicines.map((cell) => (
                    <div
                      key={`${branchRow.branch.id}-${cell.medicine.id}`}
                      title={`${cell.medicine.name}: ${cell.stock} units (${cell.level})`}
                      className={cn(
                        'flex h-10 flex-col items-center justify-center rounded-md text-[10px] font-medium text-white',
                        STOCK_LEVEL_STYLES[cell.level],
                      )}
                    >
                      <span className="truncate px-1">{cell.medicine.name.split(' ')[0]}</span>
                      <span>{cell.stock}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </ChartCard>

      {/* Operations tables */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Inter-Branch Transfers" description="Recent stock movement requests">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground text-center">
                    No transfers for this view.
                  </TableCell>
                </TableRow>
              ) : (
                transfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell>{getBranchName(transfer.fromBranchId)}</TableCell>
                    <TableCell>{getBranchName(transfer.toBranchId)}</TableCell>
                    <TableCell>{getMedicineName(transfer.medicineId)}</TableCell>
                    <TableCell>{transfer.quantity}</TableCell>
                    <TableCell>
                      <Badge variant={transferStatusVariant(transfer.status)}>{transfer.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ChartCard>

        <ChartCard title="Purchase Orders" description="Open and recent supplier orders">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground text-center">
                    No purchase orders for this view.
                  </TableCell>
                </TableRow>
              ) : (
                purchaseOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>{getSupplierName(order.supplierId)}</TableCell>
                    <TableCell>{getBranchName(order.branchId)}</TableCell>
                    <TableCell>{getMedicineName(order.medicineId)}</TableCell>
                    <TableCell>{order.quantity}</TableCell>
                    <TableCell>
                      <Badge variant={purchaseOrderStatusVariant(order.status)}>{order.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ChartCard>
      </section>

      {/* Supplier performance */}
      <ChartCard title="Supplier Performance" description="Delivery reliability and score ranking">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rank</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Avg Delivery</TableHead>
              <TableHead>Late Deliveries</TableHead>
              <TableHead>Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {supplierPerformance.map((entry, index) => (
              <TableRow key={entry.supplier.id}>
                <TableCell>{index + 1}</TableCell>
                <TableCell className="font-medium">{entry.supplier.name}</TableCell>
                <TableCell>{entry.averageDeliveryDays} days</TableCell>
                <TableCell>{entry.lateDeliveries}</TableCell>
                <TableCell>
                  <Badge variant={entry.score >= 85 ? 'success' : entry.score >= 70 ? 'warning' : 'destructive'}>
                    {formatPercent(entry.score, 0)}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ChartCard>

      {/* Payment summary footer */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {paymentMix.map((entry) => {
          const total = paymentMix.reduce((sum, item) => sum + item.value, 0)
          const share = total > 0 ? (entry.value / total) * 100 : 0
          return (
            <Card key={entry.method} className="hover-glow gap-3 py-4">
              <CardContent className="flex items-center gap-3 px-5">
                <div className="bg-primary/10 text-primary rounded-lg p-2">
                  {entry.method === 'cash' ? (
                    <Banknote className="size-4" />
                  ) : entry.method === 'card' ? (
                    <CreditCard className="size-4" />
                  ) : (
                    <Truck className="size-4" />
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">{entry.label}</p>
                  <p className="text-lg font-semibold">{formatCurrency(entry.value)}</p>
                </div>
                <Badge variant="outline" className="ml-auto">
                  {formatPercent(share, 0)}
                </Badge>
              </CardContent>
            </Card>
          )
        })}
      </section>
    </div>
  )
}
