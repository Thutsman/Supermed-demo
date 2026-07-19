import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'

import type { AppPreferences, AppState, BranchId, DemoData, UserRole } from '@/domain/types'
import {
  loadAppState,
  resetAppState,
  saveAppState,
  switchRole,
  updateDemoData,
  updatePreferences,
} from '@/repositories/local-storage/repository'

interface AppContextValue {
  state: AppState
  setPreferences: (preferences: Partial<AppPreferences>) => void
  setRole: (role: UserRole, branchId?: BranchId) => void
  setData: (updater: (data: DemoData) => DemoData) => void
  resetDemo: () => void
  selectedBranchId: BranchId | 'all'
  role: UserRole
  isManager: boolean
  isOwner: boolean
  managedBranchId: BranchId | null
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadAppState())
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
    [],
  )

  const role = state.preferences.role
  const isManager = role === 'branch_manager'
  const selectedBranchId = state.preferences.selectedBranchId

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      role,
      isManager,
      isOwner: !isManager,
      managedBranchId: isManager && selectedBranchId !== 'all' ? selectedBranchId : null,
      selectedBranchId,
      setPreferences: (preferences) => {
        const next = updatePreferences(preferences)
        setState(next)
      },
      setRole: (nextRole, branchId) => {
        const next = switchRole(nextRole, branchId)
        setState(next)
      },
      setData: (updater) => {
        const next = updateDemoData(updater)
        setState(next)
        queryClient.invalidateQueries()
      },
      resetDemo: () => {
        const next = resetAppState()
        setState(next)
        queryClient.clear()
      },
    }),
    [isManager, queryClient, role, selectedBranchId, state],
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme={state.preferences.theme} enableSystem>
        <AppContext.Provider value={value}>{children}</AppContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export function useAppState() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useAppState must be used within AppProvider')
  return context
}

export function persistSnapshot(state: AppState) {
  saveAppState(state)
}
