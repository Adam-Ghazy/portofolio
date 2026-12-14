'use client'

import Link from 'next/link'
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Settings,
  Wrench,
} from 'lucide-react'

import { cn } from '@/lib/utils'

interface AdminNavItem {
  name: string
  href: string
  icon: typeof LayoutDashboard
}

interface AdminNavSection {
  label: string
  items: AdminNavItem[]
}

export const adminNavigation: AdminNavSection[] = [
  {
    label: 'Overview',
    items: [
      { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
      { name: 'Messages', href: '/admin/messages', icon: Mail },
    ],
  },
  {
    label: 'Landing & Content',
    items: [
      { name: 'Sections', href: '/admin/sections', icon: FileText },
      { name: 'Projects', href: '/admin/my-projects', icon: Briefcase },
      { name: 'Experience', href: '/admin/experiences', icon: Building2 },
      { name: 'Education & Certs', href: '/admin/education', icon: GraduationCap },
    ],
  },
  {
    label: 'Library',
    items: [
      { name: 'Skills & Stack', href: '/admin/skills', icon: Wrench },
      { name: 'Stats', href: '/admin/stats', icon: BarChart3 },
    ],
  },
  {
    label: 'System',
    items: [{ name: 'Settings', href: '/admin/settings', icon: Settings }],
  },
]

const flatNavigation = adminNavigation.flatMap((section) => section.items)

export function adminPageTitle(pathname: string) {
  return (
    flatNavigation.find((item) =>
      item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
    )?.name ?? 'Dashboard'
  )
}

function isActive(pathname: string, href: string) {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
}

export function AdminSidebarNav({
  pathname,
  messageCount = 0,
  onNavigate,
}: {
  pathname: string
  messageCount?: number
  onNavigate?: () => void
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Brand header harmonized with landing page Adam. identity */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
        <Link
          href="/admin"
          prefetch={false}
          onClick={onNavigate}
          className="flex items-center gap-2.5 group"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#0a0a0a] text-[13px] font-semibold text-[#d6ff3f] ring-1 ring-black/10 dark:ring-white/10">
            A.
          </span>
          <div className="flex flex-col">
            <span className="text-[14px] font-semibold tracking-[-0.02em] text-foreground leading-tight">
              Adam Studio
            </span>
            <span className="text-[11px] text-muted-foreground leading-tight">
              Portfolio CMS
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Admin sections">
        {adminNavigation.map((section) => (
          <div key={section.label} className="mb-6 last:mb-0">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
              {section.label}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href)
                const isMessages = item.href === '/admin/messages'
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={false}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex h-9 items-center gap-2.5 rounded-[10px] px-3 text-[13.5px] transition-all duration-200',
                        active
                          ? 'bg-[#0a0a0a] font-medium text-white shadow-xs dark:bg-[#d6ff3f] dark:text-[#0a0a0a]'
                          : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground'
                      )}
                    >
                      <item.icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          active ? 'text-[#d6ff3f] dark:text-[#0a0a0a]' : 'text-muted-foreground'
                        )}
                        strokeWidth={1.6}
                      />
                      <span className="truncate flex-1">{item.name}</span>
                      {isMessages && messageCount > 0 && (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums',
                            active
                              ? 'bg-[#d6ff3f] text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-[#d6ff3f]'
                              : 'bg-foreground/10 text-foreground'
                          )}
                        >
                          {messageCount}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Dark preview island mirroring the landing page footer aesthetic */}
      <div className="shrink-0 border-t border-sidebar-border p-3.5">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="group block rounded-[14px] bg-[#0a0a0a] p-3.5 text-[#f4f4f4] transition-transform duration-200 hover:-translate-y-0.5 dark:border dark:border-white/10"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-white">
              <span className="h-2 w-2 rounded-full bg-[#d6ff3f]" />
              View Live Site
            </span>
            <ArrowUpRight
              className="h-4 w-4 text-[#d6ff3f] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.75}
            />
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#9a9a9a]">
            Preview your updated landing page in a new tab
          </p>
        </a>
      </div>
    </div>
  )
}
