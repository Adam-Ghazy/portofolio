'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Cpu, Pencil, Plus, Trash2 } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'

interface SkillItem {
  id: number
  title: string
  badge?: string
  description: string
  show_in_hero?: number
  sort_order: number
  is_active: number
}

const emptyForm = {
  title: '',
  badge: '',
  description: '',
  show_in_hero: true,
  is_active: true,
}

function deriveBadge(title: string): string {
  const cleaned = title.trim()
  if (!cleaned) return 'SK'
  const parts = cleaned
    .split(/[\s./+-]+/)
    .map((p) => p.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  const alnum = cleaned.replace(/[^a-zA-Z0-9]/g, '')
  return (alnum.slice(0, 2) || 'SK').toUpperCase()
}

export default function SkillsPage() {
  const [skills, setSkills] = useState<SkillItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<SkillItem | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [formData, setFormData] = useState(emptyForm)

  const { move: moveSkill } = useReorder('skills', skills, setSkills, fetchSkills)

  useEffect(() => {
    fetchSkills()
  }, [])

  async function fetchSkills() {
    try {
      const res = await fetch('/api/skills?all=1')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setSkills(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load skills')
    } finally {
      setLoading(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(true)
  }

  function openEdit(skill: SkillItem) {
    setEditing(skill)
    setFormData({
      title: skill.title ?? '',
      badge: skill.badge ?? '',
      description: skill.description ?? '',
      show_in_hero: Boolean(skill.show_in_hero),
      is_active: Boolean(skill.is_active),
    })
    setFormOpen(true)
  }

  function closeModal() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const url = editing ? `/api/skills/${editing.id}` : '/api/skills'
      const method = editing ? 'PUT' : 'POST'
      const title = formData.title.trim()
      const badge = (formData.badge.trim() || deriveBadge(title)).toUpperCase().slice(0, 2)
      const description = formData.description.trim()

      const body = {
        title,
        badge,
        description,
        show_in_hero: formData.show_in_hero ? 1 : 0,
        sort_order: editing ? editing.sort_order : skills.length,
        is_active: formData.is_active ? 1 : 0,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      toast.success(editing ? 'Skill updated' : 'Skill created')
      closeModal()
      fetchSkills()
    } catch {
      toast.error('Failed to save skill')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/skills/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Skill deleted')
      fetchSkills()
    } catch {
      toast.error('Failed to delete skill')
    } finally {
      setDeleteId(null)
    }
  }

  const heroCount = skills.filter((s) => Boolean(s.is_active) && Boolean(s.show_in_hero)).length

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Skills & Stack"
          description={`${skills.length} tools in your About Tech Stack matrix · ${heroCount} highlighted in Hero Core Stack.`}
          actions={
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" strokeWidth={1.6} />
              Add Skill
            </Button>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Tech Stack Matrix</CardTitle>
            <CardDescription>
              Use up/down arrows to control display order across Hero and About
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
            ) : skills.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <Cpu className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                <p className="text-sm font-medium text-foreground">No skills yet</p>
                <p className="text-sm text-muted-foreground">
                  Add your first framework, language, or tool to populate your portfolio stack.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {skills.map((skill, index) => {
                  const badgeCode = (skill.badge?.trim() || deriveBadge(skill.title)).toUpperCase()
                  return (
                    <li
                      key={skill.id}
                      className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-sidebar/50 px-2 -mx-2 rounded-[10px]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-border bg-muted font-mono text-[12px] font-semibold tracking-wider text-foreground">
                          {badgeCode}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-headline-sm text-foreground">{skill.title}</p>
                            {!skill.is_active && <Badge variant="draft">Inactive</Badge>}
                            {Boolean(skill.is_active) && Boolean(skill.show_in_hero) && (
                              <Badge variant="active">Hero Stack</Badge>
                            )}
                          </div>
                          {skill.description && (
                            <p className="mt-0.5 line-clamp-1 text-body-sm text-muted-foreground">
                              {skill.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-[8px]"
                          onClick={() => moveSkill(index, -1)}
                          disabled={index === 0}
                          title="Move up"
                          aria-label="Move skill up"
                        >
                          <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-[8px]"
                          onClick={() => moveSkill(index, 1)}
                          disabled={index === skills.length - 1}
                          title="Move down"
                          aria-label="Move skill down"
                        >
                          <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-[8px]"
                          onClick={() => openEdit(skill)}
                          title="Edit"
                          aria-label="Edit skill"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-[8px] text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteId(skill.id)}
                          title="Delete"
                          aria-label="Delete skill"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <FormModal
          open={formOpen}
          onOpenChange={(open) => (open ? setFormOpen(true) : closeModal())}
          title={editing ? 'Edit Skill' : 'Add Skill'}
          description="Rendered in the About Tech Stack matrix and optionally in the Hero Core Stack."
          footer={
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" form="skill-form" className="flex-1" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Update Skill' : 'Add Skill'}
              </Button>
            </div>
          }
        >
          <form id="skill-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="skill-title">Skill Name *</Label>
                <Input
                  id="skill-title"
                  placeholder="e.g. Flutter, Next.js, Laravel"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="skill-badge">Short Badge</Label>
                <Input
                  id="skill-badge"
                  maxLength={2}
                  placeholder={formData.title ? deriveBadge(formData.title) : 'FL'}
                  value={formData.badge}
                  onChange={(e) =>
                    setFormData({ ...formData, badge: e.target.value.toUpperCase() })
                  }
                  className="font-mono uppercase"
                />
              </div>
            </div>
            <p className="-mt-2 text-label-sm text-muted-foreground">
              2-letter tag like FL, NX, LV. Auto-generated from Skill Name if left blank.
            </p>

            <div className="space-y-2">
              <Label htmlFor="skill-description">Toolkit Note</Label>
              <Textarea
                id="skill-description"
                placeholder="Concise 1-sentence note displayed in the About Tech Stack matrix..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <label
              htmlFor="skill-active"
              className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50"
            >
              <input
                id="skill-active"
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-input accent-[#0a0a0a] dark:accent-[#d6ff3f]"
              />
              <div className="space-y-0.5">
                <span className="block text-[13.5px] font-medium text-foreground">
                  Active on Public Site
                </span>
                <span className="block text-[12px] text-muted-foreground">
                  Uncheck to hide this skill from both the Hero Core Stack and About Tech Stack.
                </span>
              </div>
            </label>

            <label
              htmlFor="skill-hero"
              className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50"
            >
              <input
                id="skill-hero"
                type="checkbox"
                checked={formData.show_in_hero}
                onChange={(e) => setFormData({ ...formData, show_in_hero: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-input accent-[#0a0a0a] dark:accent-[#d6ff3f]"
              />
              <div className="space-y-0.5">
                <span className="block text-[13.5px] font-medium text-foreground">
                  Show in Hero Core Stack
                </span>
                <span className="block text-[12px] text-muted-foreground">
                  Pins this tool to the Hero section core stack strip on your homepage.
                </span>
              </div>
            </label>
          </form>
        </FormModal>

        <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Skill</AlertDialogTitle>
              <AlertDialogDescription>
                Remove this skill from your stack? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminShell>
  )
}
