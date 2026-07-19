import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

import { AnimatedCounter } from '@/components/shared/animated-counter'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface MetricCardProps {
  title: string
  value: number
  format?: 'currency' | 'number' | 'percent'
  delta?: number
  hint?: string
  icon?: ReactNode
  className?: string
}

export function MetricCard({
  title,
  value,
  format = 'number',
  delta,
  hint,
  icon,
  className,
}: MetricCardProps) {
  const prefix = format === 'currency' ? '$' : ''
  const suffix = format === 'percent' ? '%' : ''
  const decimals = format === 'percent' ? 0 : format === 'currency' && value < 1000 ? 2 : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.35 }}
      className={cn('h-full', className)}
    >
      <Card className="hover-glow h-full gap-4 py-5">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 px-5 pb-0">
          <div>
            <CardTitle className="text-muted-foreground text-sm font-medium">{title}</CardTitle>
            {hint ? <p className="text-muted-foreground mt-1 text-xs">{hint}</p> : null}
          </div>
          {icon ? <div className="text-primary bg-primary/10 rounded-lg p-2">{icon}</div> : null}
        </CardHeader>
        <CardContent className="px-5">
          <div className="flex items-end gap-3">
            <AnimatedCounter
              value={value}
              prefix={prefix}
              suffix={suffix}
              decimals={decimals}
              className="text-3xl font-semibold tracking-tight"
            />
            {typeof delta === 'number' ? (
              <Badge variant={delta >= 0 ? 'success' : 'destructive'} className="mb-1">
                {delta >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {Math.abs(delta).toFixed(0)}%
              </Badge>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
