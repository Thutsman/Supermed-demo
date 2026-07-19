import type {
  BranchId,
  DemoData,
  Medicine,
  StockLevel,
  Transaction,
} from '@/domain/types'
import { getHour, getTrafficPeriod, isSameMonth, isToday } from '@/lib/format'

export interface AnalyticsFilters {
  branchId?: BranchId | 'all'
}

function filterTransactions(data: DemoData, filters: AnalyticsFilters): Transaction[] {
  return data.transactions.filter((transaction) =>
    filters.branchId && filters.branchId !== 'all'
      ? transaction.branchId === filters.branchId
      : true,
  )
}

function getBatchQuantity(data: DemoData, medicineId: string, branchId?: BranchId) {
  return data.batches
    .filter((batch) => batch.medicineId === medicineId && (!branchId || batch.branchId === branchId))
    .reduce((sum, batch) => sum + batch.quantity, 0)
}

export function getMedicineStock(data: DemoData, medicineId: string, branchId?: BranchId) {
  return getBatchQuantity(data, medicineId, branchId)
}

export function getInventoryValue(data: DemoData, branchId?: BranchId) {
  return data.batches.reduce((sum, batch) => {
    if (branchId && batch.branchId !== branchId) return sum
    const medicine = data.medicines.find((item) => item.id === batch.medicineId)
    if (!medicine) return sum
    return sum + batch.quantity * medicine.costPrice
  }, 0)
}

export function getTodayTransactions(data: DemoData, filters: AnalyticsFilters = {}) {
  return filterTransactions(data, filters).filter((transaction) => isToday(transaction.timestamp))
}

export function getMonthTransactions(data: DemoData, filters: AnalyticsFilters = {}) {
  return filterTransactions(data, filters).filter((transaction) => isSameMonth(transaction.timestamp))
}

export function getSalesToday(data: DemoData, filters: AnalyticsFilters = {}) {
  return getTodayTransactions(data, filters).reduce((sum, transaction) => sum + transaction.total, 0)
}

export function getSalesYesterday(data: DemoData, filters: AnalyticsFilters = {}) {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return filterTransactions(data, filters)
    .filter((transaction) => {
      const date = new Date(transaction.timestamp)
      return (
        date.getFullYear() === yesterday.getFullYear() &&
        date.getMonth() === yesterday.getMonth() &&
        date.getDate() === yesterday.getDate()
      )
    })
    .reduce((sum, transaction) => sum + transaction.total, 0)
}

export function getMonthlyRevenue(data: DemoData, filters: AnalyticsFilters = {}) {
  return getMonthTransactions(data, filters).reduce((sum, transaction) => sum + transaction.total, 0)
}

export function getGrossProfitPercent(data: DemoData, filters: AnalyticsFilters = {}) {
  const monthTransactions = getMonthTransactions(data, filters)
  const revenue = monthTransactions.reduce((sum, transaction) => sum + transaction.subtotal, 0)
  const cost = monthTransactions.reduce(
    (sum, transaction) =>
      sum + transaction.items.reduce((itemSum, item) => itemSum + item.costPrice * item.quantity, 0),
    0,
  )
  if (revenue === 0) return 0
  return ((revenue - cost) / revenue) * 100
}

export function getPrescriptionsToday(data: DemoData, filters: AnalyticsFilters = {}) {
  return getTodayTransactions(data, filters).reduce(
    (sum, transaction) => sum + transaction.prescriptionsFilled,
    0,
  )
}

export function getCustomersServedToday(data: DemoData, filters: AnalyticsFilters = {}) {
  return new Set(getTodayTransactions(data, filters).map((transaction) => transaction.customerId)).size
}

export function getAverageBasketValue(data: DemoData, filters: AnalyticsFilters = {}) {
  const today = getTodayTransactions(data, filters)
  if (today.length === 0) return 0
  return today.reduce((sum, transaction) => sum + transaction.total, 0) / today.length
}

export function getLowStockMedicines(data: DemoData, branchId?: BranchId) {
  return data.medicines.filter((medicine) => {
    const stock = getBatchQuantity(data, medicine.id, branchId)
    return stock > 0 && stock <= medicine.reorderLevel
  })
}

export function getOutOfStockMedicines(data: DemoData, branchId?: BranchId) {
  return data.medicines.filter((medicine) => getBatchQuantity(data, medicine.id, branchId) === 0)
}

export function getExpiringMedicines(data: DemoData, withinDays = 60, branchId?: BranchId) {
  const now = Date.now()
  const unique = new Map<string, Medicine>()
  data.batches.forEach((batch) => {
    if (branchId && batch.branchId !== branchId) return
    const days = Math.ceil((new Date(batch.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24))
    if (days > 0 && days <= withinDays) {
      const medicine = data.medicines.find((item) => item.id === batch.medicineId)
      if (medicine) unique.set(medicine.id, medicine)
    }
  })
  return [...unique.values()]
}

export function getTopSellingMedicines(data: DemoData, limit = 5, filters: AnalyticsFilters = {}) {
  const counts = new Map<string, number>()
  filterTransactions(data, filters).forEach((transaction) => {
    transaction.items.forEach((item) => {
      counts.set(item.medicineId, (counts.get(item.medicineId) ?? 0) + item.quantity)
    })
  })
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([medicineId, quantity]) => ({
      medicine: data.medicines.find((medicine) => medicine.id === medicineId)!,
      quantity,
    }))
    .filter((entry) => entry.medicine)
}

export function getSlowMovingMedicines(data: DemoData, days: number, branchId?: BranchId) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  const sold = new Set<string>()
  data.transactions.forEach((transaction) => {
    if (branchId && transaction.branchId !== branchId) return
    if (new Date(transaction.timestamp).getTime() >= cutoff) {
      transaction.items.forEach((item) => sold.add(item.medicineId))
    }
  })
  return data.medicines.filter((medicine) => {
    const stock = getBatchQuantity(data, medicine.id, branchId)
    return stock > 0 && !sold.has(medicine.id)
  })
}

export function getDeadStockMedicines(data: DemoData, days = 120, branchId?: BranchId) {
  return getSlowMovingMedicines(data, days, branchId)
}

export function getSalesByBranch(data: DemoData) {
  return data.branches.map((branch) => ({
    branch,
    sales: getMonthTransactions(data, { branchId: branch.id }).reduce(
      (sum, transaction) => sum + transaction.total,
      0,
    ),
  }))
}

export function getBranchComparison(data: DemoData) {
  return data.branches.map((branch) => {
    const monthTransactions = getMonthTransactions(data, { branchId: branch.id })
    const revenue = monthTransactions.reduce((sum, transaction) => sum + transaction.subtotal, 0)
    const cost = monthTransactions.reduce(
      (sum, transaction) =>
        sum + transaction.items.reduce((itemSum, item) => itemSum + item.costPrice * item.quantity, 0),
      0,
    )
    const customers = new Set(monthTransactions.map((transaction) => transaction.customerId)).size
    const sales = monthTransactions.reduce((sum, transaction) => sum + transaction.total, 0)
    return {
      branch,
      sales,
      profit: revenue - cost,
      customers,
      averageBasket: monthTransactions.length ? sales / monthTransactions.length : 0,
      stockValue: getInventoryValue(data, branch.id),
    }
  })
}

export function getBranchRanking(data: DemoData) {
  return getBranchComparison(data).sort((a, b) => b.sales - a.sales)
}

export function getStockHeatMap(data: DemoData) {
  return data.branches.map((branch) => ({
    branch,
    medicines: data.medicines.slice(0, 12).map((medicine) => {
      const stock = getBatchQuantity(data, medicine.id, branch.id)
      let level: StockLevel = 'high'
      if (stock === 0 || stock <= medicine.reorderLevel * 0.4) level = 'low'
      else if (stock <= medicine.reorderLevel) level = 'medium'
      return { medicine, stock, level }
    }),
  }))
}

export function getDailySalesTrend(data: DemoData, days = 30, filters: AnalyticsFilters = {}) {
  const result: { date: string; sales: number }[] = []
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date()
    date.setDate(date.getDate() - index)
    const key = date.toISOString().slice(0, 10)
    const sales = filterTransactions(data, filters)
      .filter((transaction) => transaction.timestamp.slice(0, 10) === key)
      .reduce((sum, transaction) => sum + transaction.total, 0)
    result.push({ date: key, sales })
  }
  return result
}

export function getHourlySales(data: DemoData, filters: AnalyticsFilters = {}) {
  return Array.from({ length: 24 }, (_, hour) => ({
    hour: `${hour.toString().padStart(2, '0')}:00`,
    sales: filterTransactions(data, filters)
      .filter((transaction) => getHour(transaction.timestamp) === hour)
      .reduce((sum, transaction) => sum + transaction.total, 0),
  }))
}

export function getCustomerTraffic(data: DemoData, filters: AnalyticsFilters = {}) {
  const buckets = { Morning: 0, Afternoon: 0, Evening: 0 }
  filterTransactions(data, filters).forEach((transaction) => {
    buckets[getTrafficPeriod(getHour(transaction.timestamp))] += 1
  })
  return Object.entries(buckets).map(([period, count]) => ({ period, count }))
}

export function getCategoryPerformance(data: DemoData, filters: AnalyticsFilters = {}) {
  const totals = new Map<string, number>()
  filterTransactions(data, filters).forEach((transaction) => {
    transaction.items.forEach((item) => {
      const medicine = data.medicines.find((entry) => entry.id === item.medicineId)
      if (!medicine) return
      totals.set(medicine.category, (totals.get(medicine.category) ?? 0) + item.unitPrice * item.quantity)
    })
  })
  return [...totals.entries()].map(([category, value]) => ({ category, value }))
}

export function getPaymentMix(data: DemoData, filters: AnalyticsFilters = {}) {
  const totals = { cash: 0, card: 0, medical_aid: 0 }
  filterTransactions(data, filters).forEach((transaction) => {
    totals[transaction.paymentMethod] += transaction.total
  })
  return Object.entries(totals).map(([method, value]) => ({ method, value }))
}

export function getVatSummary(data: DemoData, filters: AnalyticsFilters = {}) {
  const monthTransactions = getMonthTransactions(data, filters)
  const collected = monthTransactions.reduce((sum, transaction) => sum + transaction.vatAmount, 0)
  const paid = monthTransactions.reduce(
    (sum, transaction) =>
      sum +
      transaction.items.reduce((itemSum, item) => itemSum + item.costPrice * item.quantity * 0.15, 0),
    0,
  )
  return { collected, paid }
}

export function getStockTurnover(data: DemoData, filters: AnalyticsFilters = {}) {
  const monthTransactions = getMonthTransactions(data, filters)
  const cogs = monthTransactions.reduce(
    (sum, transaction) =>
      sum + transaction.items.reduce((itemSum, item) => itemSum + item.costPrice * item.quantity, 0),
    0,
  )
  const inventory = getInventoryValue(data, filters.branchId === 'all' ? undefined : filters.branchId)
  if (inventory === 0) return 0
  return cogs / inventory
}

export function getSupplierPerformance(data: DemoData) {
  return data.suppliers
    .map((supplier) => ({
      supplier,
      averageDeliveryDays: supplier.averageDeliveryDays,
      lateDeliveries: supplier.lateDeliveries,
      score: supplier.score,
    }))
    .sort((a, b) => b.score - a.score)
}

export function getUnreadAlerts(data: DemoData) {
  return data.alerts.filter((alert) => !alert.read)
}

export function getProjectedStockOutDays(data: DemoData, medicineName: string, branchId: BranchId) {
  const medicine = data.medicines.find((item) => item.name.toLowerCase() === medicineName.toLowerCase())
  if (!medicine) return null
  const stock = getBatchQuantity(data, medicine.id, branchId)
  const last30 = data.transactions
    .filter((transaction) => transaction.branchId === branchId)
    .slice(0, 300)
  const sold = last30.reduce((sum, transaction) => {
    const item = transaction.items.find((entry) => entry.medicineId === medicine.id)
    return sum + (item?.quantity ?? 0)
  }, 0)
  const dailyRate = sold / 30
  if (dailyRate <= 0) return null
  return Math.max(1, Math.round(stock / dailyRate))
}
