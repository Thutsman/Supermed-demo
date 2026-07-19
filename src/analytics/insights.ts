import type { BranchId, DemoData } from '@/domain/types'
import {
  getAverageBasketValue,
  getBranchRanking,
  getExpiringMedicines,
  getGrossProfitPercent,
  getMonthlyRevenue,
  getProjectedStockOutDays,
  getSalesToday,
  getSalesYesterday,
} from '@/analytics/metrics'

export interface CeoInsight {
  id: string
  tone: 'positive' | 'neutral' | 'warning'
  message: string
  actionLabel?: string
  actionPath?: string
}

export function generateCeoInsights(data: DemoData, branchFilter: BranchId | 'all' = 'all'): CeoInsight[] {
  const filters = { branchId: branchFilter }
  const salesToday = getSalesToday(data, filters)
  const salesYesterday = getSalesYesterday(data, filters)
  const weeklyGrowth =
    salesYesterday > 0 ? ((salesToday - salesYesterday) / salesYesterday) * 100 : salesToday > 0 ? 100 : 0
  const ranking = getBranchRanking(data)
  const topBranch = ranking[0]
  const weakestBasket = [...ranking].sort((a, b) => a.averageBasket - b.averageBasket)[0]
  const expiring30 = getExpiringMedicines(data, 30).length
  const amoxicillinDays = getProjectedStockOutDays(data, 'Amoxicillin', 'hillside')

  const insights: CeoInsight[] = [
    {
      id: 'insight-growth',
      tone: weeklyGrowth >= 0 ? 'positive' : 'warning',
      message: `Revenue ${weeklyGrowth >= 0 ? 'increased' : 'decreased'} ${Math.abs(weeklyGrowth).toFixed(0)}% compared with yesterday.`,
      actionLabel: 'View sales trend',
      actionPath: '/analytics',
    },
    {
      id: 'insight-branch-share',
      tone: 'neutral',
      message: topBranch
        ? `${topBranch.branch.name} contributes ${((topBranch.sales / Math.max(getMonthlyRevenue(data), 1)) * 100).toFixed(0)}% of total revenue this month.`
        : 'Branch contribution data is unavailable.',
      actionLabel: 'Compare branches',
      actionPath: '/branches',
    },
  ]

  if (amoxicillinDays) {
    insights.push({
      id: 'insight-stockout',
      tone: 'warning',
      message: `Hillside is likely to run out of Amoxicillin in ${amoxicillinDays} days.`,
      actionLabel: 'Review inventory',
      actionPath: '/inventory',
    })
  }

  if (weakestBasket) {
    insights.push({
      id: 'insight-basket',
      tone: 'neutral',
      message: `${weakestBasket.branch.name} has the lowest average basket value at $${weakestBasket.averageBasket.toFixed(2)}.`,
      actionLabel: 'Open branch report',
      actionPath: '/branches',
    })
  }

  insights.push({
    id: 'insight-expiry',
    tone: expiring30 > 8 ? 'warning' : 'neutral',
    message: `${expiring30} medicines expire within 30 days.`,
    actionLabel: 'Review expiry report',
    actionPath: '/reports',
  })

  insights.push({
    id: 'insight-margin',
    tone: getGrossProfitPercent(data, filters) >= 30 ? 'positive' : 'warning',
    message: `Gross profit margin is ${getGrossProfitPercent(data, filters).toFixed(0)}% with an average basket of $${getAverageBasketValue(data, filters).toFixed(2)} today.`,
    actionLabel: 'Open analytics',
    actionPath: '/analytics',
  })

  return insights
}
