'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  HelpCircle,
  Info,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'

import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { FormModal } from '@/components/admin/form-modal'
import { useReorder } from '@/components/admin/use-reorder'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

interface StatItem {
  id: number
  value: string
  label: string
  sort_order: number
  is_active: number
}

interface FaqRecord {
  id: number
  question: string
  answer: string
  sort_order: number
  is_active: number
}

const emptyStatForm = { value: '', label: '' }
const emptyFaqForm = { question: '', answer: '' }

function StatsAndFaqsContent() {
  const searchParams = useSearchParams()
  const [selectedTab, setSelectedTab] = useState<'stats' | 'faqs' | null>(null)
  const activeTab: 'stats' | 'faqs' =
    selectedTab ?? (searchParams.get('tab') === 'faqs' ? 'faqs' : 'stats')

  // About Stats state
  const [stats, setStats] = useState<StatItem[]>([])
  const [loadingStats, setLoadingStats] = useState(true)
  const [editingStat, setEditingStat] = useState<StatItem | null>(null)
  const [statFormOpen, setStatFormOpen] = useState(false)
  const [statForm, setStatForm] = useState(emptyStatForm)
  const [savingStat, setSavingStat] = useState(false)
  const [deleteStatId, setDeleteStatId] = useState<number | null>(null)

  // FAQs state
  const [faqs, setFaqs] = useState<FaqRecord[]>([])
  const [loadingFaqs, setLoadingFaqs] = useState(true)
  const [editingFaq, setEditingFaq] = useState<FaqRecord | null>(null)
  const [faqFormOpen, setFaqFormOpen] = useState(false)
  const [faqForm, setFaqForm] = useState(emptyFaqForm)
  const [savingFaq, setSavingFaq] = useState(false)
  const [deleteFaqId, setDeleteFaqId] = useState<number | null>(null)

  const { move: moveStat } = useReorder('about_stats', stats, setStats, fetchStats)
  const { move: moveFaq } = useReorder('faqs', faqs, setFaqs, fetchFaqs)

  useEffect(() => {
    fetchStats()
    fetchFaqs()
  }, [])

  async function fetchStats() {
    try {
      const res = await fetch('/api/about-stats')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setStats(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load stats')
    } finally {
      setLoadingStats(false)
    }
  }

  async function fetchFaqs() {
    try {
      const res = await fetch('/api/faqs')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setFaqs(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load FAQs')
    } finally {
      setLoadingFaqs(false)
    }
  }

  // Stats handlers
  function openCreateStat() {
    setEditingStat(null)
    setStatForm(emptyStatForm)
    setStatFormOpen(true)
  }

  function openEditStat(stat: StatItem) {
    setEditingStat(stat)
    setStatForm({ value: stat.value ?? '', label: stat.label ?? '' })
    setStatFormOpen(true)
  }

  function closeStatModal() {
    setEditingStat(null)
    setStatForm(emptyStatForm)
    setStatFormOpen(false)
  }

  async function handleStatSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSavingStat(true)
    try {
      const url = editingStat ? `/api/about-stats/${editingStat.id}` : '/api/about-stats'
      const method = editingStat ? 'PUT' : 'POST'
      const label = statForm.label.trim()
      const body = {
        value: statForm.value.trim(),
        label,
        label_id: label,
        sort_order: editingStat ? editingStat.sort_order : stats.length,
        is_active: editingStat ? editingStat.is_active : 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      toast.success(editingStat ? 'Stat updated' : 'Stat added')
      closeStatModal()
      fetchStats()
    } catch {
      toast.error('Failed to save stat')
    } finally {
      setSavingStat(false)
    }
  }

  async function handleStatDelete() {
    if (!deleteStatId) return
    try {
      const res = await fetch(`/api/about-stats/${deleteStatId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Stat deleted')
      fetchStats()
    } catch {
      toast.error('Failed to delete stat')
    } finally {
      setDeleteStatId(null)
    }
  }

  // FAQ handlers
  function openCreateFaq() {
    setEditingFaq(null)
    setFaqForm(emptyFaqForm)
    setFaqFormOpen(true)
  }

  function openEditFaq(faq: FaqRecord) {
    setEditingFaq(faq)
    setFaqForm({ question: faq.question ?? '', answer: faq.answer ?? '' })
    setFaqFormOpen(true)
  }

  function closeFaqModal() {
    setEditingFaq(null)
    setFaqForm(emptyFaqForm)
    setFaqFormOpen(false)
  }

  async function handleFaqSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSavingFaq(true)
    try {
      const url = editingFaq ? `/api/faqs/${editingFaq.id}` : '/api/faqs'
      const method = editingFaq ? 'PUT' : 'POST'
      const body = {
        question: faqForm.question.trim(),
        answer: faqForm.answer.trim(),
        sort_order: editingFaq ? editingFaq.sort_order : faqs.length,
        is_active: editingFaq ? editingFaq.is_active : 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      toast.success(editingFaq ? 'FAQ updated' : 'FAQ added')
      closeFaqModal()
      fetchFaqs()
    } catch {
      toast.error('Failed to save FAQ')
    } finally {
      setSavingFaq(false)
    }
  }

  async function handleFaqDelete() {
    if (!deleteFaqId) return
    try {
      const res = await fetch(`/api/faqs/${deleteFaqId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('FAQ deleted')
      fetchFaqs()
    } catch {
      toast.error('Failed to delete FAQ')
    } finally {
      setDeleteFaqId(null)
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Stats & FAQs"
          description="Manage headline metrics for your About page and frequently asked questions."
          actions={
            activeTab === 'stats' ? (
              <Button onClick={openCreateStat}>
                <Plus className="mr-2 h-4 w-4" strokeWidth={1.6} />
                Add Stat
              </Button>
            ) : (
              <Button onClick={openCreateFaq}>
                <Plus className="mr-2 h-4 w-4" strokeWidth={1.6} />
                Add FAQ
              </Button>
            )
          }
        />

        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (value === 'stats' || value === 'faqs') {
              setSelectedTab(value)
            }
          }}
          className="space-y-6"
        >
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="stats" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" strokeWidth={1.5} />
              <span>About Stats ({stats.length})</span>
            </TabsTrigger>
            <TabsTrigger value="faqs" className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4" strokeWidth={1.5} />
              <span>FAQs ({faqs.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: About Stats */}
          <TabsContent value="stats" className="space-y-4">
            <div className="flex items-center gap-2.5 rounded-[12px] border border-border bg-muted/40 px-4 py-3 text-[13px] text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.6} />
              <span>First 4 stats appear in the About page metrics strip.</span>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>About Metrics</CardTitle>
                <CardDescription>
                  {stats.length} {stats.length === 1 ? 'stat' : 'stats'} configured
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingStats ? (
                  <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
                ) : stats.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                    <BarChart3 className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                    <p className="text-sm font-medium text-foreground">No stats yet</p>
                    <p className="text-sm text-muted-foreground">
                      Add concise metrics like shipped apps, years of experience, or uptime.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {stats.map((stat, index) => (
                      <li
                        key={stat.id}
                        className="flex items-center justify-between gap-4 py-4 transition-colors hover:bg-sidebar/50 px-2 -mx-2 rounded-[10px]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-border bg-muted text-foreground">
                            <TrendingUp className="h-4 w-4" strokeWidth={1.6} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-headline-lg tabular-nums text-foreground">
                                {stat.value}
                              </p>
                              {index < 4 && <Badge variant="active">Strip #{index + 1}</Badge>}
                            </div>
                            <p className="mt-0.5 text-body-sm text-muted-foreground">
                              {stat.label}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveStat(index, -1)}
                            disabled={index === 0}
                            title="Move up"
                            aria-label="Move stat up"
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveStat(index, 1)}
                            disabled={index === stats.length - 1}
                            title="Move down"
                            aria-label="Move stat down"
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => openEditStat(stat)}
                            title="Edit"
                            aria-label="Edit stat"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px] text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteStatId(stat.id)}
                            title="Delete"
                            aria-label="Delete stat"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 2: FAQs */}
          <TabsContent value="faqs" className="space-y-4">
            <div className="flex items-center gap-2.5 rounded-[12px] border border-border bg-muted/40 px-4 py-3 text-[13px] text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.6} />
              <span>FAQs appear on both the About and Contact pages.</span>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Frequently Asked Questions</CardTitle>
                <CardDescription>
                  {faqs.length} {faqs.length === 1 ? 'question' : 'questions'} published
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingFaqs ? (
                  <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
                ) : faqs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                    <HelpCircle className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                    <p className="text-sm font-medium text-foreground">No FAQs yet</p>
                    <p className="text-sm text-muted-foreground">
                      Add common client questions about availability, process, or pricing.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {faqs.map((faq, index) => (
                      <li
                        key={faq.id}
                        className="flex flex-wrap items-start justify-between gap-4 py-4 transition-colors hover:bg-sidebar/50 px-2 -mx-2 rounded-[10px]"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <h3 className="text-headline-sm text-foreground">{faq.question}</h3>
                          </div>
                          <p className="max-w-3xl whitespace-pre-line text-body-md text-muted-foreground pl-6">
                            {faq.answer}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveFaq(index, -1)}
                            disabled={index === 0}
                            title="Move up"
                            aria-label="Move FAQ up"
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveFaq(index, 1)}
                            disabled={index === faqs.length - 1}
                            title="Move down"
                            aria-label="Move FAQ down"
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => openEditFaq(faq)}
                            title="Edit"
                            aria-label="Edit FAQ"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px] text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteFaqId(faq.id)}
                            title="Delete"
                            aria-label="Delete FAQ"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Stat Form Modal */}
        <FormModal
          open={statFormOpen}
          onOpenChange={(open) => (open ? setStatFormOpen(true) : closeStatModal())}
          title={editingStat ? 'Edit Stat' : 'Add Stat'}
          description="Headline metric displayed in the About page metrics strip."
          footer={
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={closeStatModal}>
                Cancel
              </Button>
              <Button type="submit" form="stat-form" className="flex-1" disabled={savingStat}>
                {savingStat ? 'Saving...' : editingStat ? 'Update Stat' : 'Add Stat'}
              </Button>
            </div>
          }
        >
          <form id="stat-form" onSubmit={handleStatSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="stat-value">Value *</Label>
              <Input
                id="stat-value"
                placeholder="e.g. 3+"
                value={statForm.value}
                onChange={(e) => setStatForm({ ...statForm, value: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stat-label">Label *</Label>
              <Input
                id="stat-label"
                placeholder="e.g. Production apps shipped"
                value={statForm.label}
                onChange={(e) => setStatForm({ ...statForm, label: e.target.value })}
                required
              />
            </div>
          </form>
        </FormModal>

        {/* FAQ Form Modal */}
        <FormModal
          open={faqFormOpen}
          onOpenChange={(open) => (open ? setFaqFormOpen(true) : closeFaqModal())}
          title={editingFaq ? 'Edit FAQ' : 'Add FAQ'}
          description="Displayed on both the About and Contact pages."
          footer={
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={closeFaqModal}>
                Cancel
              </Button>
              <Button type="submit" form="faq-form" className="flex-1" disabled={savingFaq}>
                {savingFaq ? 'Saving...' : editingFaq ? 'Update FAQ' : 'Add FAQ'}
              </Button>
            </div>
          }
        >
          <form id="faq-form" onSubmit={handleFaqSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="faq-question">Question *</Label>
              <Input
                id="faq-question"
                placeholder="e.g. What is your typical project timeline?"
                value={faqForm.question}
                onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="faq-answer">Answer *</Label>
              <Textarea
                id="faq-answer"
                placeholder="Write a clear, helpful answer..."
                value={faqForm.answer}
                onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                rows={4}
                required
              />
            </div>
          </form>
        </FormModal>

        {/* Delete Stat Dialog */}
        <AlertDialog open={deleteStatId !== null} onOpenChange={() => setDeleteStatId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Stat</AlertDialogTitle>
              <AlertDialogDescription>
                Remove this stat from your About page? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleStatDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete FAQ Dialog */}
        <AlertDialog open={deleteFaqId !== null} onOpenChange={() => setDeleteFaqId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete FAQ</AlertDialogTitle>
              <AlertDialogDescription>
                Remove this FAQ from your About and Contact pages? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleFaqDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminShell>
  )
}

export default function StatsAndFaqsPage() {
  return (
    <Suspense fallback={null}>
      <StatsAndFaqsContent />
    </Suspense>
  )
}
