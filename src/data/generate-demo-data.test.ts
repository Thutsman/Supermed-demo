import { describe, expect, it } from 'vitest'

import { generateDemoData } from '@/data/generate-demo-data'
import {
  getGrossProfitPercent,
  getInventoryValue,
  getMonthlyRevenue,
  getSalesToday,
} from '@/analytics/metrics'
import { generateCeoInsights } from '@/analytics/insights'
import { loadAppState, resetAppState, saveAppState } from '@/repositories/local-storage/repository'

describe('generateDemoData', () => {
  it('creates the expected demo dataset sizes', () => {
    const data = generateDemoData()
    expect(data.branches).toHaveLength(4)
    expect(data.medicines).toHaveLength(150)
    expect(data.suppliers).toHaveLength(30)
    expect(data.employees).toHaveLength(20)
    expect(data.customers).toHaveLength(200)
    expect(data.transactions).toHaveLength(2000)
  })
})

describe('analytics', () => {
  it('derives non-zero executive metrics from transactions', () => {
    const data = generateDemoData()
    expect(getSalesToday(data)).toBeGreaterThan(0)
    expect(getMonthlyRevenue(data)).toBeGreaterThan(0)
    expect(getInventoryValue(data)).toBeGreaterThan(0)
    expect(getGrossProfitPercent(data)).toBeGreaterThan(0)
    expect(generateCeoInsights(data).length).toBeGreaterThan(3)
  })
})

describe('repository', () => {
  it('persists and resets app state in localStorage', () => {
    const initial = resetAppState()
    saveAppState(initial)
    const loaded = loadAppState()
    expect(loaded.data.transactions).toHaveLength(2000)
    const reset = resetAppState()
    expect(reset.data.generatedAt).toBeTruthy()
  })
})
