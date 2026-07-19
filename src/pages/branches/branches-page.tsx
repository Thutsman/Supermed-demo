import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Building2, MapPin, Phone, Trophy, Users } from 'lucide-react'

import { useAppState } from '@/app/providers'
import { getBranchComparison, getBranchRanking } from '@/analytics/metrics'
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
import { formatCompact, formatCurrency, formatNumber } from '@/lib/format'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

export default function BranchesPage() {
  const { state } = useAppState()

  const ranking = useMemo(() => getBranchRanking(state.data), [state.data])
  const comparison = useMemo(() => getBranchComparison(state.data), [state.data])
  const totalSales = useMemo(
    () => comparison.reduce((sum, entry) => sum + entry.sales, 0),
    [comparison],
  )
  const topBranch = ranking[0]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branches"
        description="Compare performance across SuperMed locations with rankings and monthly metrics."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Active Branches"
          value={state.data.branches.length}
          icon={<Building2 className="size-4" />}
        />
        <MetricCard
          title="Network Sales"
          value={totalSales}
          format="currency"
          hint="This month"
        />
        <MetricCard
          title="Top Performer"
          value={topBranch?.sales ?? 0}
          format="currency"
          hint={topBranch?.branch.shortName ?? '—'}
          icon={<Trophy className="size-4" />}
        />
        <MetricCard
          title="Total Customers"
          value={comparison.reduce((sum, entry) => sum + entry.customers, 0)}
          icon={<Users className="size-4" />}
          hint="Unique this month"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {ranking.map((entry, index) => {
          const manager = state.data.employees.find((employee) => employee.id === entry.branch.managerId)
          return (
            <motion.div
              key={entry.branch.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="hover-glow h-full gap-4 py-5">
                <CardHeader className="px-5 pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle>{entry.branch.name}</CardTitle>
                      <CardDescription>{entry.branch.shortName}</CardDescription>
                    </div>
                    <Badge variant={index === 0 ? 'success' : 'secondary'}>#{index + 1}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 px-5">
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    <span className="text-muted-foreground">{entry.branch.address}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="text-muted-foreground size-4" />
                    <span>{entry.branch.phone}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <p className="text-muted-foreground text-xs">Monthly Sales</p>
                      <p className="font-semibold">{formatCompact(entry.sales)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Profit</p>
                      <p className="font-semibold">{formatCompact(entry.profit)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Customers</p>
                      <p className="font-semibold">{formatNumber(entry.customers)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Manager</p>
                      <p className="truncate font-semibold">{manager?.name ?? '—'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Branch Comparison</CardTitle>
          <CardDescription>Side-by-side monthly performance metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Sales</TableHead>
                <TableHead>Profit</TableHead>
                <TableHead>Customers</TableHead>
                <TableHead>Avg Basket</TableHead>
                <TableHead>Stock Value</TableHead>
                <TableHead>Target</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comparison
                .sort((a, b) => b.sales - a.sales)
                .map((entry, index) => {
                  const targetHit = entry.sales >= entry.branch.targetDailySales * 30
                  return (
                    <TableRow key={entry.branch.id}>
                      <TableCell>
                        <Badge variant={index === 0 ? 'success' : 'outline'}>#{index + 1}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{entry.branch.name}</TableCell>
                      <TableCell>{formatCurrency(entry.sales)}</TableCell>
                      <TableCell>{formatCurrency(entry.profit)}</TableCell>
                      <TableCell>{formatNumber(entry.customers)}</TableCell>
                      <TableCell>{formatCurrency(entry.averageBasket)}</TableCell>
                      <TableCell>{formatCurrency(entry.stockValue)}</TableCell>
                      <TableCell>
                        <Badge variant={targetHit ? 'success' : 'warning'}>
                          {targetHit ? 'On track' : 'Below target'}
                        </Badge>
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
