import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  Building2,
  FileScan,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  ArrowLeftRight,
  FileText,
} from 'lucide-react'

import { useAppState } from '@/app/providers'
import type { UserRole } from '@/domain/types'
import { cn } from '@/lib/utils'

const allNavItems: {
  to: string
  label: string
  icon: typeof LayoutDashboard
  roles: UserRole[]
}[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['owner', 'branch_manager'] },
  { to: '/inventory', label: 'Inventory', icon: Package, roles: ['owner', 'branch_manager'] },
  { to: '/branches', label: 'Branches', icon: Building2, roles: ['owner'] },
  { to: '/sales', label: 'Sales', icon: ShoppingCart, roles: ['owner', 'branch_manager'] },
  { to: '/customers', label: 'Customers', icon: Users, roles: ['owner', 'branch_manager'] },
  { to: '/transfers', label: 'Transfers', icon: ArrowLeftRight, roles: ['owner', 'branch_manager'] },
  { to: '/suppliers', label: 'Suppliers', icon: Truck, roles: ['owner', 'branch_manager'] },
  { to: '/reports', label: 'Reports', icon: FileText, roles: ['owner', 'branch_manager'] },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['owner'] },
  {
    to: '/document-intelligence',
    label: 'Document Intelligence',
    icon: FileScan,
    roles: ['owner', 'branch_manager'],
  },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['owner', 'branch_manager'] },
]

export function useNavItems() {
  const { role } = useAppState()
  return allNavItems.filter((item) => item.roles.includes(role))
}

export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const navItems = useNavItems()

  return (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              )
            }
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed ? <span>{item.label}</span> : null}
          </NavLink>
        )
      })}
    </nav>
  )
}

export function useMobileNavItems() {
  const navItems = useNavItems()
  const preferred = ['/', '/inventory', '/sales', '/transfers', '/settings']
  const ordered = preferred
    .map((path) => navItems.find((item) => item.to === path))
    .filter(Boolean) as typeof navItems
  return ordered.length ? ordered : navItems.slice(0, 5)
}
