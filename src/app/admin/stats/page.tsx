'use client'

import { useEffect, useState } from 'react'
import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BarChart3, Pencil, Plus, Trash2, TrendingUp, ArrowDown, ArrowUp } from 'lucide-react'
import { useReorder } from '@/components/admin/use-reorder'
import { toast } from 'sonner'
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
import { AutoTranslateButton, LangTabs } from '@/components/admin/lang-tabs'
import { FormModal } from '@/components/admin/form-modal'

interface Stat {
  id: number
  value: string
  label: string
  label_id?: string
  sort_order: number
}

const emptyForm = { value: '', label: '', label_id: '' }

export default function StatsPage() {
  const [stats, setStats] = useState<Stat[]>([])
  const [loading, setLoading] = useState(true)
  const { move: moveStat } = useReorder('about_stats', stats, setStats, fetchStats)
  const [editing, setEditing] = useState<Stat | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [formOpen, setFormOpen] = useState(false)
  const [activeLangTab, setActiveLangTab] = useState<'id' | 'en'>('id')
  const [isTranslating, setIsTranslating] = useState(false)

  useEffect(() => {
    fetchStats()
  }, [])

  async function fetchStats() {
    try {
      const res = await fetch('/api/about-stats')
      if (!res.ok) throw new Error()
      setStats(await res.json())
    } catch {
      toast.error('Failed to load stats')
    } finally {
      setLoading(false)
    }
  }

  async function handleAutoTranslate() {
    if (!formData.label_id || formData.label_id.trim() === '') return
    setIsTranslating(true)
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: formData.label_id, from: 'id', to: 'en' }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setFormData((prev) => ({ ...prev, label: data.translatedText || prev.label }))
      toast.success('Successfully translated Indonesian to English')
    } catch {
      toast.error('Failed to auto-translate')
    } finally {
      setIsTranslating(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const url = editing ? `/api/about-stats/${editing.id}` : '/api/about-stats'
      const method = editing ? 'PUT' : 'POST'
      const body = {
        ...formData,
        label: formData.label || formData.label_id,
        label_id: formData.label_id || formData.label,
        sort_order: editing ? editing.sort_order : 0,
        is_active: 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) throw new Error()
      toast.success(editing ? 'Stat updated' : 'Stat created')
      setFormData(emptyForm)
      setEditing(null)
      setFormOpen(false)
      fetchStats()
    } catch {
      toast.error('Failed to save stat')
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/about-stats/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Stat deleted')
      fetchStats()
    } catch {
      toast.error('Failed to delete stat')
    } finally {
      setDeleteId(null)
    }
  }

  function handleEdit(stat: Stat) {
    setEditing(stat)
    setFormData({
      value: stat.value,
      label: stat.label,
      label_id: stat.label_id ?? '',
    })
    setFormOpen(true)
  }

  function handleCancel() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(false)
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="About Stats"
          description={`${stats.length} headline metrics rendered on the About section strip.`}
          actions={
            <Button
              onClick={() => {
                setEditing(null)
                setFormData(emptyForm)
                setFormOpen(true)
              }}
            >
              <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
              Add Stat
            </Button>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Existing Stats</CardTitle>
            <CardDescription>{stats.length} stats total</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
            ) : stats.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <BarChart3 className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                <p className="text-sm font-medium text-foreground">No stats yet</p>
                <p className="text-sm text-muted-foreground">Add your first statistic to highlight achievements.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {stats.map((stat, index) => (
                  <li
                    key={stat.id}
                    className="flex items-start justify-between gap-4 py-4 transition-colors hover:bg-sidebar"
                  >
                    <div className="flex min-w-0 gap-3">
                      <TrendingUp
                        className="mt-1 h-4 w-4 shrink-0 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                      <div className="min-w-0">
                        <p className="text-headline-lg tabular-nums text-foreground">{stat.value}</p>
                        <p className="mt-1 text-body-sm text-muted-foreground">{stat.label}</p>
                        {stat.label_id && stat.label_id !== stat.label && (
                          <p className="mt-1 text-label-md text-muted-foreground">ID: {stat.label_id}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => moveStat(index, -1)}
                        disabled={index === 0}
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
                        aria-label="Move stat down"
                      >
                        <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => handleEdit(stat)}
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.5} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => setDeleteId(stat.id)}
                        aria-label="Delete"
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

        <FormModal
          open={formOpen}
          onOpenChange={(open) => {
            if (open) setFormOpen(true)
            else handleCancel()
          }}
          title={editing ? 'Edit Stat' : 'Add Stat'}
          description={editing ? 'Update statistic' : 'Create a new statistic'}
          headerExtra={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <LangTabs value={activeLangTab} onChange={setActiveLangTab} />
              <AutoTranslateButton
                onClick={handleAutoTranslate}
                busy={isTranslating}
                disabled={!formData.label_id}
              />
            </div>
          }
          footer={
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={handleCancel}>
                Cancel
              </Button>
              <Button type="submit" form="stat-form" className="flex-1">
                {editing ? 'Update Stat' : 'Add Stat'}
              </Button>
            </div>
          }
        >
          <form id="stat-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="value">Value *</Label>
              <Input
                id="value"
                placeholder="1+ yr"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                required
              />
            </div>

            {activeLangTab === 'id' ? (
              <div className="space-y-2">
                <Label htmlFor="label_id">Label (ID) *</Label>
                <Input
                  id="label_id"
                  placeholder="contoh: Pengalaman Praktis"
                  value={formData.label_id}
                  onChange={(e) => setFormData({ ...formData, label_id: e.target.value })}
                  required={!formData.label}
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="label">Label (EN) *</Label>
                <Input
                  id="label"
                  placeholder="e.g. Hands-on Experience"
                  value={formData.label}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                  required={!formData.label_id}
                />
              </div>
            )}
          </form>
        </FormModal>

        <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Stat</AlertDialogTitle>
              <AlertDialogDescription>Are you sure? This action cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant={'destructive' as never} onClick={handleDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminShell>
  )
}
