import { Bell, Menu, Moon, Search, Sun, UserRound } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAppState } from '@/app/providers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { SidebarNav } from '@/components/layout/navigation'
import { BRANCHES } from '@/domain/types'
import { getUnreadAlerts } from '@/analytics/metrics'
import { formatDateTime } from '@/lib/format'

export function TopBar({ onOpenMobileNav }: { onOpenMobileNav?: () => void }) {
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const { state, setPreferences, selectedBranchId, isManager, role } = useAppState()
  const [search, setSearch] = useState('')
  const unreadAlerts = useMemo(() => {
    const alerts = getUnreadAlerts(state.data)
    if (!isManager || selectedBranchId === 'all') return alerts
    return alerts.filter((alert) => !alert.branchId || alert.branchId === selectedBranchId)
  }, [isManager, selectedBranchId, state.data])

  const branchName =
    selectedBranchId === 'all'
      ? 'All branches'
      : BRANCHES.find((branch) => branch.id === selectedBranchId)?.name ?? 'Branch'

  return (
    <header className="border-border/60 bg-background/70 sticky top-0 z-40 flex h-16 items-center gap-3 border-b px-4 backdrop-blur-xl md:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMobileNav}>
        <Menu className="size-5" />
      </Button>

      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && search.trim()) {
              navigate(`/inventory?q=${encodeURIComponent(search.trim())}`)
            }
          }}
          placeholder="Search medicines, barcodes, batches..."
          className="pl-9"
        />
      </div>

      <Badge variant={isManager ? 'secondary' : 'default'} className="hidden gap-1.5 sm:inline-flex">
        <UserRound className="size-3.5" />
        {isManager ? `Manager · ${branchName}` : 'Owner'}
      </Badge>

      {isManager ? (
        <div className="border-input bg-muted text-muted-foreground hidden h-9 items-center rounded-md border px-3 text-sm md:flex">
          {branchName}
        </div>
      ) : (
        <select
          value={selectedBranchId}
          onChange={(event) =>
            setPreferences({ selectedBranchId: event.target.value as typeof selectedBranchId })
          }
          className="border-input bg-background hidden h-9 rounded-md border px-3 text-sm md:block"
        >
          <option value="all">All branches</option>
          {BRANCHES.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      )}

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="relative">
            <Bell className="size-4" />
            {unreadAlerts.length ? (
              <span className="bg-destructive absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-[10px] text-white">
                {unreadAlerts.length}
              </span>
            ) : null}
          </Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Alerts</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-3 p-4">
            {(isManager && selectedBranchId !== 'all'
              ? state.data.alerts.filter(
                  (alert) => !alert.branchId || alert.branchId === selectedBranchId,
                )
              : state.data.alerts
            )
              .slice(0, 8)
              .map((alert) => (
                <div key={alert.id} className="glass-card rounded-lg p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        alert.severity === 'critical'
                          ? 'destructive'
                          : alert.severity === 'warning'
                            ? 'warning'
                            : alert.severity === 'success'
                              ? 'success'
                              : 'secondary'
                      }
                    >
                      {alert.severity}
                    </Badge>
                    <span className="text-muted-foreground text-xs">
                      {formatDateTime(alert.createdAt)}
                    </span>
                  </div>
                  <p className="font-medium">{alert.title}</p>
                  <p className="text-muted-foreground text-sm">{alert.message}</p>
                </div>
              ))}
          </div>
        </SheetContent>
      </Sheet>

      <Button
        variant="outline"
        size="icon"
        onClick={() => {
          const next = theme === 'dark' ? 'light' : 'dark'
          setTheme(next)
          setPreferences({ theme: next })
        }}
      >
        <Sun className="size-4 dark:hidden" />
        <Moon className="hidden size-4 dark:block" />
      </Button>

      <span className="sr-only">{role}</span>
    </header>
  )
}

export function DesktopSidebar({ collapsed }: { collapsed: boolean }) {
  const { isManager } = useAppState()

  return (
    <aside
      className={`bg-sidebar text-sidebar-foreground hidden border-r lg:flex lg:flex-col ${collapsed ? 'w-20' : 'w-72'}`}
    >
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
        <div className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-xl font-bold">
          SM
        </div>
        {!collapsed ? (
          <div>
            <p className="font-semibold">SuperMed</p>
            <p className="text-sidebar-foreground/70 text-xs">
              {isManager ? 'Branch Manager Workspace' : 'Executive Command Centre'}
            </p>
          </div>
        ) : null}
      </div>
      <SidebarNav collapsed={collapsed} />
    </aside>
  )
}
