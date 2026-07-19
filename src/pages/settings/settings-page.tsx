import { useMemo, useState } from 'react'
import { useTheme } from 'next-themes'
import { Building2, Database, Moon, Palette, RotateCcw, Sun, UserRound } from 'lucide-react'

import { useAppState } from '@/app/providers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { BRANCHES, type BranchId, type UserRole } from '@/domain/types'
import { formatDateTime } from '@/lib/format'
import { getStorageSummary } from '@/repositories/local-storage/repository'

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  )
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function SettingsPage() {
  const { state, setPreferences, setRole, resetDemo, selectedBranchId, role, isManager } = useAppState()
  const { setTheme } = useTheme()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const storage = useMemo(() => getStorageSummary(), [state.data.generatedAt])

  const managerName = useMemo(() => {
    if (!isManager || selectedBranchId === 'all') return null
    const branch = state.data.branches.find((item) => item.id === selectedBranchId)
    const manager = state.data.employees.find((employee) => employee.id === branch?.managerId)
    return manager?.name ?? 'Branch Manager'
  }, [isManager, selectedBranchId, state.data.branches, state.data.employees])

  const handleReset = () => {
    resetDemo()
    setConfirmOpen(false)
  }

  const handleRoleChange = (nextRole: UserRole) => {
    if (nextRole === 'owner') {
      setRole('owner')
      return
    }
    const branchId =
      selectedBranchId === 'all' ? ('main-street' as BranchId) : (selectedBranchId as BranchId)
    setRole('branch_manager', branchId)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Switch demo roles, customize appearance, and manage local data."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4" />
              Demo Role
            </CardTitle>
            <CardDescription>
              Switch between the owner command centre and a branch manager workspace. This is a demo
              role switcher — no real login required.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                variant={role === 'owner' ? 'default' : 'outline'}
                className="h-auto flex-col items-start gap-1 py-4 text-left"
                onClick={() => handleRoleChange('owner')}
              >
                <span className="font-semibold">Owner / Executive</span>
                <span className="text-xs opacity-80">
                  Network KPIs, branch comparison, analytics, CEO insights
                </span>
              </Button>
              <Button
                variant={role === 'branch_manager' ? 'default' : 'outline'}
                className="h-auto flex-col items-start gap-1 py-4 text-left"
                onClick={() => handleRoleChange('branch_manager')}
              >
                <span className="font-semibold">Branch Manager</span>
                <span className="text-xs opacity-80">
                  Single-branch dashboard, inventory, transfers, invoice posting
                </span>
              </Button>
            </div>

            {isManager ? (
              <div className="space-y-2">
                <Label htmlFor="manager-branch">Assigned branch</Label>
                <select
                  id="manager-branch"
                  value={selectedBranchId === 'all' ? 'main-street' : selectedBranchId}
                  onChange={(event) =>
                    setRole('branch_manager', event.target.value as BranchId)
                  }
                  className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                >
                  {BRANCHES.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
                {managerName ? (
                  <p className="text-muted-foreground text-xs">
                    Signed in as <span className="text-foreground font-medium">{managerName}</span>
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                Owner view can filter any branch from the top bar, including All branches.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="size-4" />
              Appearance
            </CardTitle>
            <CardDescription>Choose your preferred colour theme</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'dark', 'system'] as const).map((theme) => (
                <Button
                  key={theme}
                  variant={state.preferences.theme === theme ? 'default' : 'outline'}
                  className="flex flex-col gap-1.5 py-6"
                  onClick={() => {
                    setTheme(theme)
                    setPreferences({ theme })
                  }}
                >
                  {theme === 'light' ? (
                    <Sun className="size-4" />
                  ) : theme === 'dark' ? (
                    <Moon className="size-4" />
                  ) : (
                    <Palette className="size-4" />
                  )}
                  <span className="capitalize">{theme}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="size-4" />
              Branch Preference
            </CardTitle>
            <CardDescription>
              {isManager
                ? 'Managers are locked to their assigned branch'
                : 'Default branch filter for dashboards and reports'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label htmlFor="branch-select">Selected branch</Label>
            <select
              id="branch-select"
              value={selectedBranchId}
              disabled={isManager}
              onChange={(event) =>
                setPreferences({
                  selectedBranchId: event.target.value as typeof selectedBranchId,
                })
              }
              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm disabled:opacity-60"
            >
              {!isManager ? <option value="all">All branches</option> : null}
              {BRANCHES.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
            <p className="text-muted-foreground text-xs">
              {isManager
                ? 'Change assigned branch under Demo Role above.'
                : 'This preference syncs with the branch selector in the top bar.'}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="size-4" />
              Storage Summary
            </CardTitle>
            <CardDescription>Local demo data persisted in your browser</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass-card rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Storage Key</p>
                <p className="mt-1 truncate font-mono text-xs">{storage.key}</p>
              </div>
              <div className="glass-card rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Data Size</p>
                <p className="mt-1 text-xl font-semibold">{formatBytes(storage.bytes)}</p>
              </div>
              <div className="glass-card rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Generated At</p>
                <p className="mt-1 font-medium">{formatDateTime(state.data.generatedAt)}</p>
              </div>
              <div className="glass-card rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Data Version</p>
                <p className="mt-1 font-medium">
                  v{state.data.version}
                  <Badge variant="secondary" className="ml-2">
                    Demo
                  </Badge>
                </p>
              </div>
            </div>

            <Separator className="my-6" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">Reset Demo Data</p>
                <p className="text-muted-foreground text-sm">
                  Restore all medicines, transactions, and preferences to the default demo state.
                </p>
              </div>
              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                <RotateCcw className="size-4" />
                Reset Demo
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset demo data?</DialogTitle>
            <DialogDescription>
              This will permanently clear your local SuperMed demo data and regenerate fresh sample
              records. Your theme, role, and branch preferences will also reset. This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReset}>
              Yes, reset demo
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
