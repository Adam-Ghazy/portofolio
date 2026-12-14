'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  GraduationCap,
  Mail,
  Settings,
  Wrench,
} from 'lucide-react'

import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface DashboardStats {
  sections: number
  experiences: number
  projects: number
  skills: number
  stats: number
  education: number
  certifications: number
  messages: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    sections: 0,
    experiences: 0,
    projects: 0,
    skills: 0,
    stats: 0,
    education: 0,
    certifications: 0,
    messages: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const safeArr = (url: string) =>
      fetch(url)
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => (Array.isArray(d) ? d.length : 0))
        .catch(() => 0)

    Promise.all([
      safeArr('/api/sections'),
      safeArr('/api/experiences'),
      safeArr('/api/projects'),
      safeArr('/api/skills'),
      safeArr('/api/about-stats'),
      safeArr('/api/education'),
      safeArr('/api/certifications'),
      safeArr('/api/contact'),
    ])
      .then(([sections, experiences, projects, skills, statsCount, education, certifications, messages]) => {
        setStats({
          sections,
          experiences,
          projects,
          skills,
          stats: statsCount,
          education,
          certifications,
          messages,
        })
      })
      .finally(() => setLoading(false))
  }, [])

  const cards = [
    {
      title: 'Sections',
      description: 'Hero, About, Services, Footer copy',
      value: stats.sections,
      icon: FileText,
      href: '/admin/sections',
    },
    {
      title: 'Projects',
      description: 'Featured work & case studies',
      value: stats.projects,
      icon: Briefcase,
      href: '/admin/my-projects',
    },
    {
      title: 'Messages',
      description: 'Contact form enquiries',
      value: stats.messages,
      icon: Mail,
      href: '/admin/messages',
    },
    {
      title: 'Experience',
      description: 'Work & internship history',
      value: stats.experiences,
      icon: Building2,
      href: '/admin/experiences',
    },
    {
      title: 'Skills & Stack',
      description: 'Core stack & tools matrix',
      value: stats.skills,
      icon: Wrench,
      href: '/admin/skills',
    },
    {
      title: 'Stats & Education',
      description: `${stats.stats} metrics, ${stats.education} degrees, ${stats.certifications} certs`,
      value: stats.stats + stats.education + stats.certifications,
      icon: GraduationCap,
      href: '/admin/stats',
    },
  ]

  const landingSyncMap = [
    {
      block: 'Hero & Portrait Frame',
      source: 'Sections (hero)',
      href: '/admin/sections',
      status: 'Synced',
    },
    {
      block: 'Selected Projects & Case Studies',
      source: `Projects (${stats.projects} records)`,
      href: '/admin/my-projects',
      status: 'Synced',
    },
    {
      block: 'About Statement, Polaroid & Metrics',
      source: `Sections (about) + Stats (${stats.stats})`,
      href: '/admin/stats',
      status: 'Synced',
    },
    {
      block: 'Experience Timeline & Tech Stack',
      source: `Experience (${stats.experiences}) + Skills (${stats.skills})`,
      href: '/admin/experiences',
      status: 'Synced',
    },
    {
      block: 'Contact Form & Footer Links',
      source: `Settings + Inbox (${stats.messages})`,
      href: '/admin/settings',
      status: 'Synced',
    },
  ]

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-7">
        <AdminPageHeader
          title="Dashboard"
          description="Manage every block of your developer portfolio from one calm workspace."
          actions={
            <div className="flex items-center gap-2.5">
              <Badge variant={loading ? 'pending' : 'active'}>
                {loading ? 'Syncing' : 'Live Sync Active'}
              </Badge>
              <Button variant="outline" size="sm" asChild>
                <a href="/" target="_blank" rel="noopener noreferrer">
                  Preview Landing
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={1.6} />
                </a>
              </Button>
            </div>
          }
        />

        {/* KPI Grid */}
        <div className="admin-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[14px]"
            >
              <Card className="h-full cursor-pointer rounded-[14px] border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md">
                <div className="flex items-center justify-between">
                  <p className="text-[13.5px] font-medium text-muted-foreground">{card.title}</p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-muted text-foreground transition-colors group-hover:bg-[#0a0a0a] group-hover:text-[#d6ff3f] dark:group-hover:bg-[#d6ff3f] dark:group-hover:text-[#0a0a0a]">
                    <card.icon className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                </div>
                <div className="mt-3 text-[34px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground">
                  {loading ? '...' : card.value}
                </div>
                <p className="mt-2.5 text-[13px] text-muted-foreground">{card.description}</p>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          {/* Landing Page Live Binding Map */}
          <Card className="xl:col-span-7 rounded-[14px] border border-border bg-card">
            <CardHeader>
              <CardTitle className="text-[16px] font-semibold">Landing Page Sync Map</CardTitle>
              <CardDescription>
                Every section on your redesigned homepage and which CMS module controls it
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {landingSyncMap.map((item) => (
                <Link
                  key={item.block}
                  href={item.href}
                  className="flex items-center justify-between gap-4 rounded-[10px] border border-border px-4 py-3 transition-colors duration-200 hover:bg-accent"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-foreground">{item.block}</p>
                    <p className="truncate text-[12px] text-muted-foreground">{item.source}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-status-active-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-status-active-text)]">
                    <CheckCircle2 className="h-3 w-3" strokeWidth={1.8} />
                    {item.status}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Quick Actions & System Health */}
          <Card className="xl:col-span-5 rounded-[14px] border border-border bg-card flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="text-[16px] font-semibold">Quick Actions</CardTitle>
              <CardDescription>Jump straight to frequent portfolio updates</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {[
                { label: 'Edit Hero & Section Copy', href: '/admin/sections', icon: FileText },
                { label: 'Manage Projects & Media', href: '/admin/my-projects', icon: Briefcase },
                { label: 'Check Contact Inbox', href: '/admin/messages', icon: Mail },
                { label: 'Update Social & Email Links', href: '/admin/settings', icon: Settings },
                { label: 'Edit About Metrics', href: '/admin/stats', icon: BarChart3 },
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
