'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Cpu,
  FolderKanban,
  Layers,
  Mail,
  Settings,
  Workflow,
  type LucideIcon,
} from 'lucide-react'

import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface DashboardStats {
  sections: number
  projects: number
  services: number
  process: number
  notes: number
  faqs: number
  experiences: number
  education: number
  skills: number
  heroSkills: number
  stats: number
  totalMessages: number
  unreadMessages: number
}

interface KpiCard {
  title: string
  description: string
  value: number
  icon: LucideIcon
  href: string
  highlight?: boolean
}

const initialStats: DashboardStats = {
  sections: 0,
  projects: 0,
  services: 0,
  process: 0,
  notes: 0,
  faqs: 0,
  experiences: 0,
  education: 0,
  skills: 0,
  heroSkills: 0,
  stats: 0,
  totalMessages: 0,
  unreadMessages: 0,
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>(initialStats)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const fetchArr = async (url: string): Promise<Record<string, unknown>[]> => {
      try {
        const res = await fetch(url)
        if (!res.ok) return []
        const data: unknown = await res.json()
        return Array.isArray(data) ? (data as Record<string, unknown>[]) : []
      } catch {
        return []
      }
    }

    Promise.all([
      fetchArr('/api/sections?all=1'),
      fetchArr('/api/projects?all=1'),
      fetchArr('/api/services?all=1'),
      fetchArr('/api/process?all=1'),
      fetchArr('/api/notes?all=1'),
      fetchArr('/api/faqs?all=1'),
      fetchArr('/api/experiences?all=1'),
      fetchArr('/api/education?all=1'),
      fetchArr('/api/skills?all=1'),
      fetchArr('/api/about-stats?all=1'),
      fetchArr('/api/contact'),
    ])
      .then(
        ([
          sections,
          projects,
          services,
          processSteps,
          notes,
          faqs,
          experiences,
          education,
          skills,
          aboutStats,
          messages,
        ]) => {
          if (!active) return
          const heroSkills = skills.filter((s) => Boolean(s.is_active) && Boolean(s.show_in_hero)).length
          const unreadMessages = messages.filter((m) => !m.is_read).length
          setStats({
            sections: sections.length,
            projects: projects.length,
            services: services.length,
            process: processSteps.length,
            notes: notes.length,
            faqs: faqs.length,
            experiences: experiences.length,
            education: education.length,
            skills: skills.length,
            heroSkills,
            stats: aboutStats.length,
            totalMessages: messages.length,
            unreadMessages,
          })
        }
      )
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const cards: KpiCard[] = [
    {
      title: 'Projects',
      description: 'Featured work & case studies',
      value: stats.projects,
      icon: FolderKanban,
      href: '/admin/my-projects',
    },
    {
      title: 'Capabilities & Process',
      description: `${stats.services} services · ${stats.process} workflow steps`,
      value: stats.services + stats.process,
      icon: Workflow,
      href: '/admin/capabilities',
    },
    {
      title: 'Dev Notes',
      description: 'Engineering notes & write-ups',
      value: stats.notes,
      icon: BookOpen,
      href: '/admin/notes',
    },
    {
      title: 'Unread Messages',
      description:
        stats.totalMessages === 1
          ? '1 total enquiry in inbox'
          : `${stats.totalMessages} total enquiries in inbox`,
      value: stats.unreadMessages,
      icon: Mail,
      href: '/admin/messages',
      highlight: stats.unreadMessages > 0,
    },
    {
      title: 'Skills & Stack',
      description: `${stats.heroSkills} pinned to Hero · ${stats.skills} total`,
      value: stats.skills,
      icon: Cpu,
      href: '/admin/skills',
    },
    {
      title: 'Experience & Education',
      description: `${stats.experiences} work roles · ${stats.education} education`,
      value: stats.experiences + stats.education,
      icon: Briefcase,
      href: '/admin/experiences',
    },
    {
      title: 'Stats & FAQs',
      description: `${stats.stats} metrics · ${stats.faqs} FAQs`,
      value: stats.stats + stats.faqs,
      icon: BarChart3,
      href: '/admin/stats',
    },
    {
      title: 'Sections & Copy',
      description: 'Hero, About, Contact & Footer copy',
      value: stats.sections,
      icon: Layers,
      href: '/admin/sections',
    },
  ]

  const livePortfolioSyncMap = [
    {
      block: 'Hero & About',
      source: `Sections (${stats.sections}) · Hero Stack (${stats.heroSkills}) · About Metrics (${stats.stats})`,
      href: '/admin/sections',
    },
    {
      block: 'Projects & Case Studies',
      source: `Projects (${stats.projects} published case studies)`,
      href: '/admin/my-projects',
    },
    {
      block: 'Areas of Focus (/about#skills)',
      source: `Capabilities (${stats.services}) · Archived Process Steps (${stats.process})`,
      href: '/admin/capabilities',
    },
    {
      block: 'Dev Notes Reader',
      source: `Dev Notes (${stats.notes} articles)`,
      href: '/admin/notes',
    },
    {
      block: 'Timeline, Stack & FAQs',
      source: `Experience (${stats.experiences}) · Education (${stats.education}) · Skills (${stats.skills}) · FAQs (${stats.faqs})`,
      href: '/admin/experiences',
    },
    {
      block: 'Contact & Footer',
      source: `Settings · Inbox (${stats.unreadMessages} unread / ${stats.totalMessages} total)`,
      href: '/admin/settings',
    },
  ]

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-7">
        <AdminPageHeader
          title="Dashboard"
          description="Live 1:1 overview of every section powering your portfolio."
          actions={
            <div className="flex items-center gap-2.5">
              <Badge variant={loading ? 'pending' : 'active'}>
                {loading ? 'Syncing' : 'Live Sync Active'}
              </Badge>
              <Button variant="outline" size="sm" asChild>
                <a href="/" target="_blank" rel="noopener noreferrer">
                  Preview Portfolio
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={1.6} />
                </a>
              </Button>
            </div>
          }
        />

        {/* KPI Grid */}
        <div className="admin-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="h-full cursor-pointer rounded-[14px] border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                    {card.highlight && (
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full bg-[#d6ff3f] ring-1 ring-[#0a0a0a]/30"
                      />
                    )}
                    <span>{card.title}</span>
                  </p>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-muted text-foreground transition-colors group-hover:bg-[#0a0a0a] group-hover:text-[#d6ff3f] dark:group-hover:bg-[#d6ff3f] dark:group-hover:text-[#0a0a0a]">
                    <card.icon className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                </div>
                <div className="mt-3 text-[32px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground">
                  {loading ? '...' : card.value}
                </div>
                <p className="mt-2.5 text-[12.5px] text-muted-foreground">{card.description}</p>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          {/* Live Portfolio Sync Map */}
          <Card className="rounded-[14px] border border-border bg-card xl:col-span-7">
            <CardHeader>
              <CardTitle className="text-[16px] font-semibold">Live Portfolio Sync Map</CardTitle>
              <CardDescription>
                Every public portfolio area mapped directly to its CMS module and live record count
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {livePortfolioSyncMap.map((item) => (
                <Link
                  key={item.block}
                  href={item.href}
                  className="group flex items-center justify-between gap-4 rounded-[10px] border border-border px-4 py-3 transition-colors duration-200 hover:bg-accent"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-foreground">{item.block}</p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {loading ? 'Loading live counts...' : item.source}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-status-active-bg px-2.5 py-1 text-[11px] font-medium text-status-active-text">
                    <CheckCircle2 className="h-3 w-3" strokeWidth={1.8} />
                    Synced
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="flex flex-col justify-between rounded-[14px] border border-border bg-card xl:col-span-5">
            <CardHeader>
              <CardTitle className="text-[16px] font-semibold">Quick Actions</CardTitle>
              <CardDescription>Jump straight into frequent portfolio edits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'Edit Hero & Section Copy', href: '/admin/sections', icon: Layers },
                { label: 'Manage Projects & Case Studies', href: '/admin/my-projects', icon: FolderKanban },
                { label: 'Update Capabilities & Process', href: '/admin/capabilities', icon: Workflow },
                { label: 'Write or Edit Dev Notes', href: '/admin/notes', icon: BookOpen },
                { label: 'Review Contact Inbox', href: '/admin/messages', icon: Mail },
                { label: 'Configure Brand & Social Settings', href: '/admin/settings', icon: Settings },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center justify-between rounded-[10px] border border-border px-3.5 py-2.5 text-[13.5px] font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <action.icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                    {action.label}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  )
}
