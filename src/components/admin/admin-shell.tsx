'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Inbox, LogOut, Menu, Search, UserRound } from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'
import { useMounted } from '@/hooks/use-mounted'
import { cn } from '@/lib/utils'
import { ErrorBoundary } from './error-boundary'
import { ThemeToggle } from './ThemeToggle'
import { CommandPalette } from './command-palette'
import { AdminSidebarNav, adminPageTitle } from './app-sidebar'

interface ContactRow {
  is_read?: number | boolean
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const mounted = useMounted()
  const pathname = usePathname() || ''
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const title = adminPageTitle(pathname)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [])

  const refreshUnread = useCallback(() => {
    fetch('/api/contact')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: unknown) => {
        if (Array.isArray(rows)) {
          const unread = (rows as ContactRow[]).filter((m) => !m.is_read).length
          setUnreadCount(unread)
        }
      })
      .catch(() => {})
  }, [])

  // Fetch live unread inbox count on route change and whenever Messages updates
  useEffect(() => {
    refreshUnread()
  }, [pathname, refreshUnread])

  useEffect(() => {
    window.addEventListener('admin-messages-updated', refreshUnread)
    return () => window.removeEventListener('admin-messages-updated', refreshUnread)
  }, [refreshUnread])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth', { method: 'DELETE' })
    } catch (err) {
      console.error('Logout error:', err)
    }
    window.location.href = '/admin/login'
  }

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-body-md text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen bg-background text-foreground">
        {/* Desktop fixed sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar md:block">
          <AdminSidebarNav pathname={pathname} unreadCount={unreadCount} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col md:pl-64">
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md md:px-8">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 md:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="h-4 w-4" strokeWidth={1.6} />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 border-sidebar-border bg-sidebar p-0 [&>button]:right-3"
              >
                <SheetTitle className="sr-only">Admin navigation</SheetTitle>
                <AdminSidebarNav
                  pathname={pathname}
                  unreadCount={unreadCount}
                  onNavigate={() => setMobileOpen(false)}
                />
              </SheetContent>
            </Sheet>

            <Separator orientation="vertical" className="h-5 md:hidden" />

            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <Link
                    href="/admin"
                    prefetch={false}
                    className="text-[13.5px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Dashboard
                  </Link>
                </BreadcrumbItem>
                {pathname !== '/admin' && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage className="max-w-[40vw] truncate text-[13.5px] font-medium text-foreground">
                        {title}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>

            <div className="ml-auto flex items-center gap-1.5">
              {/* Calm command-bar trigger button */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden h-9 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3.5 text-[12.5px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground sm:inline-flex"
                aria-label="Quick search (Ctrl+K)"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Jump to...</span>
                <kbd className="ml-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  Ctrl K
                </kbd>
              </button>

              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:hidden"
                onClick={() => setPaletteOpen(true)}
                aria-label="Search"
              >
                <Search className="h-4 w-4" strokeWidth={1.6} />
              </Button>

              <ThemeToggle />

              <Button
                variant="ghost"
                size="icon"
                className="relative h-9 w-9"
                asChild
                aria-label={
                  unreadCount > 0 ? `Inbox messages (${unreadCount} unread)` : 'Inbox messages'
                }
                title={
                  unreadCount > 0 ? `Messages Inbox (${unreadCount} unread)` : 'Messages Inbox'
                }
              >
                <Link href="/admin/messages" prefetch={false}>
                  <Inbox className="h-4 w-4" strokeWidth={1.6} />
                  {unreadCount > 0 && (
                    <span
                      aria-hidden
                      className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#d6ff3f] ring-1 ring-[#0a0a0a]/40"
                    />
                  )}
                </Link>
              </Button>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="cursor-pointer rounded-full outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Open account menu"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-[#0a0a0a] text-[11px] font-semibold text-[#d6ff3f]">
                        AG
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span className="text-label-md text-foreground">Adam Ghazy</span>
                      <span className="text-label-sm text-muted-foreground">
                        Portfolio Admin
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/admin/settings')}>
                    <UserRound className="h-4 w-4" strokeWidth={1.5} />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => window.open('/', '_blank', 'noopener,noreferrer')}
                  >
                    <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                    View Live Site
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault()
                      handleLogout()
                    }}
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.5} />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 px-4 py-7 md:px-8 md:py-9">{children}</main>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} onLogout={handleLogout} />
      <Toaster />
    </ErrorBoundary>
  )
}

export function AdminPageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-4 pb-1', className)}>
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-[14px] text-muted-foreground">{description}</p>
        )}
      </div>
      {actions}
    </div>
  )
}
