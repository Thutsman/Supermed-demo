import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import {
  getCategoryPerformance,
  getCustomerTraffic,
  getDailySalesTrend,
  getGrossProfitPercent,
  getHourlySales,
  getMonthlyRevenue,
  getPaymentMix,
  getStockTurnover,
} from '@/analytics/metrics'
import { ChartCard } from '@/components/shared/chart-card'
import { MetricCard } from '@/components/shared/metric-card'
import { BarChart3, PieChartIcon, TrendingUp, Users } from 'lucide-react'
import { formatCompact, formatPercent } from '@/lib/format'
import { chartCurrency, chartCurrencyPair } from '@/lib/charts'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

export default function AnalyticsPage() {
  const { state, selectedBranchId } = useAppState()
  const filters = useMemo(
    () => ({ branchId: selectedBranchId }),
    [selectedBranchId],
  )

  const dailyTrend = useMemo(() => getDailySalesTrend(state.data, 30, filters), [state.data, filters])
  const hourlySales = useMemo(() => getHourlySales(state.data, filters), [state.data, filters])
  const categories = useMemo(() => getCategoryPerformance(state.data, filters), [state.data, filters])
  const paymentMix = useMemo(() => getPaymentMix(state.data, filters), [state.data, filters])
  const traffic = useMemo(() => getCustomerTraffic(state.data, filters), [state.data, filters])
  const monthlyRevenue = useMemo(() => getMonthlyRevenue(state.data, filters), [state.data, filters])
  const grossProfit = useMemo(() => getGrossProfitPercent(state.data, filters), [state.data, filters])
  const turnover = useMemo(() => getStockTurnover(state.data, filters), [state.data, filters])

  const paymentData = paymentMix.map((entry) => ({
    ...entry,
    name:
      entry.method === 'medical_aid'
        ? 'Medical Aid'
        : entry.method.charAt(0).toUpperCase() + entry.method.slice(1),
  }))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Sales trends, hourly patterns, category mix, and payment distribution."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Monthly Revenue"
          value={monthlyRevenue}
          format="currency"
          icon={<TrendingUp className="size-4" />}
        />
        <MetricCard title="Gross Profit" value={grossProfit} format="percent" icon={<BarChart3 className="size-4" />} />
        <MetricCard title="Stock Turnover" value={turnover} hint="COGS / inventory" />
        <MetricCard
          title="Peak Traffic"
          value={Math.max(...traffic.map((t) => t.count), 0)}
          hint={traffic.sort((a, b) => b.count - a.count)[0]?.period ?? '—'}
          icon={<Users className="size-4" />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Daily Sales Trend" description="Last 30 days">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value: string) => value.slice(5)}
                  tick={{ fontSize: 11 }}
                />
                <YAxis tickFormatter={(value: number) => formatCompact(value)} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={chartCurrencyPair}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Hourly Sales" description="Transaction value by hour of day">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlySales}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} />
                <YAxis tickFormatter={(value: number) => formatCompact(value)} tick={{ fontSize: 11 }} />
                <Tooltip formatter={chartCurrencyPair} />
                <Bar dataKey="sales" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Category Performance" description="Revenue by medicine category">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis type="number" tickFormatter={(value: number) => formatCompact(value)} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="category" width={110} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => chartCurrencyPair(value, 'Revenue')} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {categories.map((entry, index) => (
                    <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Payment Mix"
          description="Share of revenue by payment method"
          action={<PieChartIcon className="text-muted-foreground size-4" />}
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {paymentData.map((entry, index) => (
                    <Cell key={entry.method} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={chartCurrency} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {paymentData.map((entry, index) => (
              <div key={entry.method} className="flex items-center gap-2 text-xs">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                />
                {entry.name}: {formatPercent((entry.value / paymentData.reduce((s, e) => s + e.value, 0)) * 100, 0)}
              </div>
            ))}
          </div>
        </ChartCard>
      </div>
    </div>
  )
}
