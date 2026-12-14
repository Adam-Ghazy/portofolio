'use client'

import Link from 'next/link'
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Cpu,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Mail,
  Settings,
  Workflow,
  type LucideIcon,
} from 'lucide-react'

import { cn } from '@/lib/utils'

export interface AdminNavItem {
  name: string
  href: string
  icon: LucideIcon
  keywords?: string
}

export interface AdminNavSection {
  label: string
  items: AdminNavItem[]
}

export const adminNavigation: AdminNavSection[] = [
  {
    label: 'Overview',
    items: [
      {
        name: 'Dashboard',
        href: '/admin',
        icon: LayoutDashboard,
        keywords: 'home overview stats summary kpi',
      },
      {
        name: 'Messages',
        href: '/admin/messages',
        icon: Mail,
        keywords: 'inbox contact enquiries unread mail',
      },
    ],
  },
  {
    label: 'Portfolio Content',
    items: [
      {
        name: 'Sections & Copy',
        href: '/admin/sections',
        icon: Layers,
        keywords: 'hero about footer copy portrait text',
      },
      {
        name: 'Projects',
        href: '/admin/my-projects',
        icon: FolderKanban,
        keywords: 'portfolio work case studies showcase',
      },
      {
        name: 'Capabilities & Process',
        href: '/admin/capabilities',
        icon: Workflow,
        keywords: 'services workflow steps offerings',
      },
      {
        name: 'Dev Notes',
        href: '/admin/notes',
        icon: BookOpen,
        keywords: 'articles blog writing posts guides',
      },
    ],
  },
  {
    label: 'Profile & Bio',
    items: [
      {
        name: 'Experience & Education',
        href: '/admin/experiences',
        icon: Briefcase,
        keywords: 'career work history jobs degree university timeline',
      },
      {
        name: 'Skills & Stack',
        href: '/admin/skills',
        icon: Cpu,
        keywords: 'tech stack tools languages frameworks hero',
      },
      {
        name: 'Stats & FAQs',
        href: '/admin/stats',
        icon: BarChart3,
        keywords: 'metrics numbers about questions answers faq',
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        name: 'Settings',
        href: '/admin/settings',
        icon: Settings,
        keywords: 'brand wordmark roles social links email password security',
      },
    ],
  },
]

const flatNavigation = adminNavigation.flatMap((section) => section.items)

const ROUTE_TITLE_MAP: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/messages': 'Messages',
  '/admin/sections': 'Sections & Copy',
  '/admin/my-projects': 'Projects',
  '/admin/capabilities': 'Capabilities & Process',
  '/admin/notes': 'Dev Notes',
  '/admin/experiences': 'Experience & Education',
  '/admin/education': 'Experience & Education',
  '/admin/skills': 'Skills & Stack',
  '/admin/stats': 'Stats & FAQs',
  '/admin/settings': 'Settings',
}

export function adminPageTitle(pathname: string): string {
  if (ROUTE_TITLE_MAP[pathname]) {
    return ROUTE_TITLE_MAP[pathname]
  }
  return (
    flatNavigation.find((item) =>
      item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
    )?.name ?? 'Dashboard'
  )
}

function isActive(pathname: string, href: string) {
  if (href === '/admin/experiences' && pathname.startsWith('/admin/education')) {
    return true
  }
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
}

export function AdminSidebarNav({
  pathname,
  unreadCount = 0,
  onNavigate,
}: {
  pathname: string
  unreadCount?: number
  onNavigate?: () => void
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Brand header harmonized with Snapline portfolio identity */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
        <Link
          href="/admin"
          prefetch={false}
          onClick={onNavigate}
          className="group flex items-center gap-2.5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#0a0a0a] text-[13px] font-semibold text-[#d6ff3f] ring-1 ring-black/10 dark:ring-white/10">
            A.
          </span>
          <div className="flex flex-col">
            <span className="text-[14px] font-semibold leading-tight tracking-[-0.02em] text-foreground">
              Adam Studio
            </span>
            <span className="text-[11px] leading-tight text-muted-foreground">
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
                      <span className="flex-1 truncate">{item.name}</span>
                      {isMessages && unreadCount > 0 && (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums',
                            active
                              ? 'bg-[#d6ff3f] text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-[#d6ff3f]'
                              : 'bg-status-active-bg text-status-active-text'
                          )}
                          aria-label={`${unreadCount} unread messages`}
                        >
                          {unreadCount}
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
            Preview your updated portfolio in a new tab
          </p>
        </a>
      </div>
    </div>
  )
}
