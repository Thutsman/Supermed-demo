import { formatCurrency } from '@/lib/format'

export function chartCurrency(value: unknown) {
  return formatCurrency(Number(value ?? 0))
}

export function chartCurrencyPair(value: unknown, name?: unknown) {
  return [formatCurrency(Number(value ?? 0)), String(name ?? 'Sales')] as [string, string]
}
