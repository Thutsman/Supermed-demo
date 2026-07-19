import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Heart, Mail, Phone, Users, Wallet } from 'lucide-react'

import { useAppState } from '@/app/providers'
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

export default function CustomersPage() {
  const { state, selectedBranchId } = useAppState()

  const customers = useMemo(() => {
    const filtered =
      selectedBranchId === 'all'
        ? state.data.customers
        : state.data.customers.filter((customer) => customer.branchId === selectedBranchId)
    return [...filtered].sort((a, b) => b.lifetimeValue - a.lifetimeValue)
  }, [state.data.customers, selectedBranchId])

  const totalVisits = useMemo(
    () => customers.reduce((sum, customer) => sum + customer.totalVisits, 0),
    [customers],
  )
  const totalLtv = useMemo(
    () => customers.reduce((sum, customer) => sum + customer.lifetimeValue, 0),
    [customers],
  )
  const avgLtv = customers.length ? totalLtv / customers.length : 0
  const medicalAidCount = customers.filter((customer) => customer.medicalAid).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Customer profiles with visit history, medical aid coverage, and lifetime value."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Customers"
          value={customers.length}
          icon={<Users className="size-4" />}
        />
        <MetricCard
          title="Total Visits"
          value={totalVisits}
          hint="All time"
          icon={<Heart className="size-4" />}
        />
        <MetricCard
          title="Avg Lifetime Value"
          value={avgLtv}
          format="currency"
          icon={<Wallet className="size-4" />}
        />
        <MetricCard
          title="Medical Aid"
          value={medicalAidCount}
          hint="Registered members"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {customers.slice(0, 6).map((customer, index) => {
          const branch = state.data.branches.find((b) => b.id === customer.branchId)
          return (
            <motion.div
              key={customer.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
            >
              <Card className="hover-glow h-full gap-4 py-5">
                <CardHeader className="px-5 pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{customer.name}</CardTitle>
                      <CardDescription>{branch?.shortName ?? customer.branchId}</CardDescription>
                    </div>
                    {customer.medicalAid ? <Badge variant="secondary">{customer.medicalAid}</Badge> : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 px-5 text-sm">
                  <div className="flex items-center gap-2">
                    <Phone className="text-muted-foreground size-4" />
                    {customer.phone}
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="text-muted-foreground size-4" />
                    <span className="truncate">{customer.email}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <p className="text-muted-foreground text-xs">Visits</p>
                      <p className="font-semibold">{formatNumber(customer.totalVisits)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Lifetime Value</p>
                      <p className="font-semibold">{formatCompact(customer.lifetimeValue)}</p>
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
          <CardTitle>Customer Directory</CardTitle>
          <CardDescription>Sorted by lifetime value descending</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Medical Aid</TableHead>
                <TableHead>Visits</TableHead>
                <TableHead className="text-right">Lifetime Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => {
                const branch = state.data.branches.find((b) => b.id === customer.branchId)
                return (
                  <TableRow key={customer.id}>
                    <TableCell className="font-medium">{customer.name}</TableCell>
                    <TableCell>{branch?.name ?? customer.branchId}</TableCell>
                    <TableCell>{customer.phone}</TableCell>
                    <TableCell>{customer.email}</TableCell>
                    <TableCell>
                      {customer.medicalAid ? (
                        <Badge variant="outline">{customer.medicalAid}</Badge>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>{formatNumber(customer.totalVisits)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(customer.lifetimeValue)}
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
