import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

import { useAppState } from '@/app/providers'
import { DesktopSidebar, TopBar } from '@/components/layout/top-bar'
import { SidebarNav, useMobileNavItems } from '@/components/layout/navigation'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

const OWNER_ONLY_PATHS = ['/branches', '/analytics']

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isManager } = useAppState()
  const location = useLocation()
  const navigate = useNavigate()
  const mobileNavItems = useMobileNavItems()

  useEffect(() => {
    if (isManager && OWNER_ONLY_PATHS.includes(location.pathname)) {
      navigate('/', { replace: true })
    }
  }, [isManager, location.pathname, navigate])

  return (
    <div className="bg-background flex min-h-svh">
      <DesktopSidebar collapsed={false} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-x-hidden pb-20 lg:pb-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mx-auto w-full max-w-[1600px] p-4 md:p-6"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <nav className="border-border bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {mobileNavItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 py-2 text-[11px]',
                    isActive ? 'text-primary' : 'text-muted-foreground',
                  )
                }
              >
                <Icon className="size-4" />
                <span>{item.label.split(' ')[0]}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="bg-sidebar text-sidebar-foreground w-72 p-0">
          <SheetHeader className="border-b border-white/10 p-4 text-left">
            <SheetTitle className="text-sidebar-foreground">SuperMed Menu</SheetTitle>
          </SheetHeader>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  )
}
