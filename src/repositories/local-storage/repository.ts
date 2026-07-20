import { createDefaultAppState, DEMO_DATA_VERSION, generateDemoData } from '@/data/generate-demo-data'
import type { AppPreferences, AppState, BranchId, DemoData, UserRole } from '@/domain/types'
import { isToday } from '@/lib/format'

const STORAGE_KEY = 'supermed-command-centre-v1'

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export function normalizePreferences(preferences: Partial<AppPreferences> | undefined): AppPreferences {
  const defaults = createDefaultAppState().preferences
  const merged: AppPreferences = {
    ...defaults,
    ...preferences,
    role: preferences?.role === 'branch_manager' ? 'branch_manager' : 'owner',
  }

  if (merged.role === 'branch_manager' && merged.selectedBranchId === 'all') {
    merged.selectedBranchId = 'main-street'
  }

  return merged
}

export function loadAppState(): AppState {
  if (!isBrowser()) return createDefaultAppState()

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    const initial = createDefaultAppState()
    saveAppState(initial)
    return initial
  }

  try {
    const parsed = JSON.parse(raw) as AppState
    if (!parsed.data || parsed.data.version !== DEMO_DATA_VERSION) {
      const migrated = createDefaultAppState()
      saveAppState(migrated)
      return migrated
    }
    const next: AppState = {
      data: isToday(parsed.data.generatedAt) ? parsed.data : generateDemoData(),
      preferences: normalizePreferences(parsed.preferences),
    }
    saveAppState(next)
    return next
  } catch {
    const fallback = createDefaultAppState()
    saveAppState(fallback)
    return fallback
  }
}

export function saveAppState(state: AppState): void {
  if (!isBrowser()) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function resetAppState(): AppState {
  const next = createDefaultAppState()
  saveAppState(next)
  return next
}

export function updateDemoData(updater: (data: DemoData) => DemoData): AppState {
  const current = loadAppState()
  const next: AppState = {
    ...current,
    data: updater(current.data),
  }
  saveAppState(next)
  return next
}

export function updatePreferences(preferences: Partial<AppPreferences>): AppState {
  const current = loadAppState()
  const next: AppState = {
    ...current,
    preferences: normalizePreferences({
      ...current.preferences,
      ...preferences,
    }),
  }
  saveAppState(next)
  return next
}

export function switchRole(role: UserRole, branchId?: BranchId): AppState {
  if (role === 'owner') {
    return updatePreferences({ role: 'owner' })
  }
  return updatePreferences({
    role: 'branch_manager',
    selectedBranchId: branchId && branchId !== ('all' as BranchId) ? branchId : 'main-street',
  })
}

export function reseedDemoData(): AppState {
  const current = loadAppState()
  const next: AppState = {
    ...current,
    data: generateDemoData(),
  }
  saveAppState(next)
  return next
}

export function getStorageSummary() {
  if (!isBrowser()) return { bytes: 0, key: STORAGE_KEY }
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return {
    key: STORAGE_KEY,
    bytes: raw ? new Blob([raw]).size : 0,
  }
}
