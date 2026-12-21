'use client'

import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Code2,
  ExternalLink,
  Film,
  ImageOff,
  Images,
  Layers,
  Pencil,
  Plus,
  Quote,
  Trash2,
  Upload,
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
import { Card, CardContent } from '@/components/ui/card'
import { SafeImage } from '@/components/ui/safe-image'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  ALLOWED_MEDIA_LABELS,
  isAllowedImageMime,
  isAllowedVideoMime,
  isVideoUrl,
  IMAGE_ACCEPT_ATTR,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  PROJECT_MEDIA_ACCEPT_ATTR,
} from '@/lib/media-formats'
import type { Project, ProjectMedia, ProjectMetric } from '@/types/admin'

const CATEGORIES = ['Mobile', 'Full-Stack', 'Frontend', 'Backend / API'] as const

interface ProjectFormMedia {
  media_type: string
  url: string
  caption: string
}

interface ProjectFormState {
  title: string
  category: string
  year: string
  role: string
  architecture: string
  tags: string
  link: string
  tagline: string
  description: string
  image_url: string
  detail_image_url: string
  paragraph1: string
  problem: string
  solution: string
  impact: string
  is_active: boolean
  metrics: ProjectMetric[]
  media: ProjectFormMedia[]
  includeCode: boolean
  codeFilename: string
  codeLanguage: string
  codeContent: string
  includeQuote: boolean
  quoteText: string
  quoteAuthor: string
  quoteRole: string
}

const emptyForm: ProjectFormState = {
  title: '',
  category: 'Full-Stack',
  year: '',
  role: '',
  architecture: '',
  tags: '',
  link: '',
  tagline: '',
  description: '',
  image_url: '',
  detail_image_url: '',
  paragraph1: '',
  problem: '',
  solution: '',
  impact: '',
  is_active: true,
  metrics: [],
  media: [],
  includeCode: false,
  codeFilename: '',
  codeLanguage: 'typescript',
  codeContent: '',
  includeQuote: false,
  quoteText: '',
  quoteAuthor: '',
  quoteRole: '',
}

function getNarrativeCount(p: Project): number {
  return [p.paragraph1, p.problem, p.solution, p.impact].filter(
    (s) => typeof s === 'string' && s.trim().length > 0
  ).length
}

function getCoverMedia(p: Project): { url: string; isVideo: boolean } | null {
  if (p.media && p.media.length > 0 && p.media[0].url) {
    const url = p.media[0].url.trim()
    return { url, isVideo: p.media[0].media_type === 'video' || isVideoUrl(url) }
  }
  if (p.image_url && p.image_url.trim()) {
    const url = p.image_url.trim()
    return { url, isVideo: isVideoUrl(url) }
  }
  return null
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const { move: moveProject, saving: reordering } = useReorder(
    'projects',
    projects,
    setProjects,
    fetchProjects
  )
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [formData, setFormData] = useState<ProjectFormState>(emptyForm)
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [uploadingDetailImage, setUploadingDetailImage] = useState(false)

  useEffect(() => {
    fetchProjects()
  }, [])

  async function fetchProjects() {
    try {
      const res = await fetch('/api/projects?all=1')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setProjects(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(true)
  }

  function handleEdit(p: Project) {
    const hasCode = Boolean(
      p.code_snippet && (p.code_snippet.code?.trim() || p.code_snippet.filename?.trim())
    )
    const hasQuote = Boolean(
      p.quote && (p.quote.text?.trim() || p.quote.author?.trim())
    )

    setEditing(p)
    setFormData({
      title: p.title ?? '',
      category: p.category || 'Full-Stack',
      year: p.year ?? '',
      role: p.role ?? '',
      architecture: p.architecture ?? '',
      tags: p.tags ?? '',
      link: p.link ?? '',
      tagline: p.tagline ?? '',
      description: p.description ?? '',
      image_url: p.image_url ?? '',
      detail_image_url: p.detail_image_url ?? '',
      paragraph1: p.paragraph1 ?? '',
      problem: p.problem ?? '',
      solution: p.solution ?? '',
      impact: p.impact ?? '',
      is_active: Boolean(p.is_active),
      metrics: Array.isArray(p.metrics)
        ? p.metrics.map((m) => ({ value: m.value ?? '', label: m.label ?? '' }))
        : [],
      media: Array.isArray(p.media)
        ? p.media.map((m: ProjectMedia) => ({
            media_type: m.media_type || 'image',
            url: m.url,
            caption: m.caption ?? '',
          }))
        : [],
      includeCode: hasCode,
      codeFilename: p.code_snippet?.filename ?? '',
      codeLanguage: p.code_snippet?.language || 'typescript',
      codeContent: p.code_snippet?.code ?? '',
      includeQuote: hasQuote,
      quoteText: p.quote?.text ?? '',
      quoteAuthor: p.quote?.author ?? '',
      quoteRole: p.quote?.role ?? '',
    })
    setFormOpen(true)
  }

  function handleCancel() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.title.trim()) {
      toast.error('Project title is required')
      return
    }

    setSubmitting(true)
    try {
      const cleanMedia = formData.media
        .filter((m) => m.url.trim() !== '')
        .map((m, i) => ({
          media_type: m.media_type || 'image',
          url: m.url.trim(),
          caption: m.caption.trim(),
          sort_order: i,
        }))

      const cleanMetrics = formData.metrics
        .map((m) => ({ value: m.value.trim(), label: m.label.trim() }))
        .filter((m) => m.value !== '' || m.label !== '')

      const codeSnippet =
        formData.includeCode && formData.codeContent.trim()
          ? {
              filename: formData.codeFilename.trim() || 'snippet.ts',
              language: formData.codeLanguage.trim() || 'typescript',
              code: formData.codeContent,
            }
          : null

      const quote =
        formData.includeQuote && formData.quoteText.trim()
          ? {
              text: formData.quoteText.trim(),
              author: formData.quoteAuthor.trim(),
              role: formData.quoteRole.trim(),
            }
          : null

      const coverUrl = cleanMedia[0]?.url || formData.image_url.trim() || ''

      const body = {
        title: formData.title.trim(),
        category: formData.category || 'Full-Stack',
        year: formData.year.trim(),
        role: formData.role.trim(),
        architecture: formData.architecture.trim(),
        tags: formData.tags.trim(),
        link: formData.link.trim(),
        tagline: formData.tagline.trim(),
        description: formData.description.trim(),
        image_url: coverUrl,
        detail_image_url: formData.detail_image_url.trim(),
        paragraph1: formData.paragraph1.trim(),
        problem: formData.problem.trim(),
        solution: formData.solution.trim(),
        impact: formData.impact.trim(),
        metrics: cleanMetrics,
        media: cleanMedia,
        code_snippet: codeSnippet,
        quote,
        sort_order: editing ? editing.sort_order : projects.length,
        is_active: formData.is_active ? 1 : 0,
      }

      const url = editing ? `/api/projects/${editing.id}` : '/api/projects'
      const method = editing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save project')
      }

      toast.success(editing ? 'Project updated' : 'Project created')
      handleCancel()
      fetchProjects()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save project')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/projects/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Project deleted')
      fetchProjects()
    } catch {
      toast.error('Failed to delete project')
    } finally {
      setDeleteId(null)
    }
  }

  async function handleToggleActive(p: Project) {
    if (!p.id) return
    const nextActive = p.is_active ? 0 : 1
    try {
      const res = await fetch(`/api/projects/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: p.title,
          is_active: nextActive,
        }),
      })
      if (!res.ok) throw new Error()
      toast.success(nextActive ? 'Project published' : 'Project moved to draft')
      fetchProjects()
    } catch {
      toast.error('Failed to update project status')
    }
  }

  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const isVideo = isAllowedVideoMime(file.type)
    const isImage = isAllowedImageMime(file.type)

    if (!isVideo && !isImage) {
      toast.error(`Unsupported file type. Use ${ALLOWED_MEDIA_LABELS}.`)
      e.target.value = ''
      return
    }

    const maxSize = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES
    if (file.size > maxSize) {
      toast.error(isVideo ? 'Video exceeds 50MB limit.' : 'Image exceeds 5MB limit.')
      e.target.value = ''
      return
    }

    setUploadingMedia(true)
    try {
      const fd = new FormData()
      fd.append('file', file)

      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Upload failed')
      }
      const data = await res.json()
      setFormData((prev) => {
        const nextMedia = [
          ...prev.media,
          { media_type: data.media_type || 'image', url: data.url, caption: '' },
        ]
        return {
          ...prev,
          media: nextMedia,
          image_url: prev.image_url || (data.media_type !== 'video' ? data.url : ''),
        }
      })
      toast.success(isVideo ? 'Video uploaded' : 'Image uploaded and converted to WebP')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload media')
    } finally {
      setUploadingMedia(false)
      e.target.value = ''
    }
  }

  async function handleDetailImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!isAllowedImageMime(file.type)) {
      toast.error(`Unsupported file type. Use an image format: ${ALLOWED_MEDIA_LABELS}.`)
      e.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error('Image exceeds 5MB limit.')
      e.target.value = ''
      return
    }

    setUploadingDetailImage(true)
    try {
      const fd = new FormData()
      fd.append('file', file)

      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Upload failed')
      }
      const data = await res.json()
      setFormData((prev) => ({ ...prev, detail_image_url: data.url }))
      toast.success('Detail image uploaded and converted to WebP')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload detail image')
    } finally {
      setUploadingDetailImage(false)
      e.target.value = ''
    }
  }

  function updateMedia(idx: number, patch: Partial<ProjectFormMedia>) {
    setFormData((prev) => ({
      ...prev,
      media: prev.media.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }))
  }

  function moveMedia(idx: number, dir: -1 | 1) {
    setFormData((prev) => {
      const next = [...prev.media]
      const target = idx + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return {
        ...prev,
        media: next,
        image_url: next[0]?.url || prev.image_url,
      }
    })
  }

  function removeMedia(idx: number) {
    setFormData((prev) => {
      const removed = prev.media[idx]
      const nextMedia = prev.media.filter((_, i) => i !== idx)
      const nextCover =
        nextMedia[0]?.url ||
        (removed && prev.image_url === removed.url ? '' : prev.image_url)
      return {
        ...prev,
        media: nextMedia,
        image_url: nextCover,
      }
    })
  }

  function addMetric() {
    setFormData((prev) => ({
      ...prev,
      metrics: [...prev.metrics, { value: '', label: '' }],
    }))
  }

  function updateMetric(idx: number, patch: Partial<ProjectMetric>) {
    setFormData((prev) => ({
      ...prev,
      metrics: prev.metrics.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }))
  }

  function removeMetric(idx: number) {
    setFormData((prev) => ({
      ...prev,
      metrics: prev.metrics.filter((_, i) => i !== idx),
    }))
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Projects"
          description="Manage portfolio projects and full case study pages (Overview, Challenge, Approach, Result, Metrics, Code & Quote)."
          actions={
            <div className="flex items-center gap-2.5">
              <Badge variant="secondary" className="h-7 px-3 text-[12px]">
                {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
              </Badge>
              <Button onClick={openCreate}>
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
                Add Project
              </Button>
            </div>
          }
        />

        <FormModal
          open={formOpen}
          onOpenChange={(open) => {
            if (open) {
              setFormOpen(true)
            } else {
              handleCancel()
            }
          }}
          title={editing ? `Edit Project: ${editing.title}` : 'Add Project'}
          description="Configure card metadata, spec strip, case study narrative, metrics, media, code snippet, and testimonial."
          wide
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <Button type="button" variant="outline" onClick={handleCancel} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" form="project-form" disabled={submitting || uploadingMedia}>
                {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Project'}
              </Button>
            </div>
          }
        >
          <form id="project-form" onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Basics & Spec Strip */}
            <section className="space-y-4 rounded-[12px] border border-border bg-sidebar/40 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-label-section uppercase text-muted-foreground">
                  1. Basics & Spec Strip
                </h3>
                <span className="text-label-sm text-muted-foreground">Cards + Case Study Hero</span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="proj-title">Title *</Label>
                  <Input
                    id="proj-title"
                    placeholder="e.g. FoodLAB Campus Ordering"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger id="proj-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-year">Year</Label>
                  <Input
                    id="proj-year"
                    placeholder="2025"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-role">Role</Label>
                  <Input
                    id="proj-role"
                    placeholder="Mobile & Full-Stack Developer"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-arch">Architecture</Label>
                  <Input
                    id="proj-arch"
                    placeholder="Flutter + Laravel + PostgreSQL"
                    value={formData.architecture}
                    onChange={(e) => setFormData({ ...formData, architecture: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-tags">Stack / Tags (comma-separated)</Label>
                  <Input
                    id="proj-tags"
                    placeholder="Flutter, Laravel, MySQL"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-link">Live / Repository URL</Label>
                  <Input
                    id="proj-link"
                    type="url"
                    placeholder="https://github.com/username/project"
                    value={formData.link}
                    onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="proj-tagline">Tagline</Label>
                  <Input
                    id="proj-tagline"
                    placeholder="Short 1-line hero subtitle for the Case Study page"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="proj-desc">Card Summary</Label>
                  <Textarea
                    id="proj-desc"
                    rows={2}
                    placeholder="Short teaser shown on Home and Projects cards..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="proj-active"
                    className="flex cursor-pointer items-center justify-between rounded-[12px] border border-border bg-card px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        id="proj-active"
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                      <div>
                        <span className="block text-[13.5px] font-medium text-foreground">
                          Published on Public Portfolio
                        </span>
                        <span className="block text-label-sm text-muted-foreground">
                          Uncheck to keep this project as a private draft (hidden from public pages and API).
                        </span>
                      </div>
                    </div>
                    <Badge variant={formData.is_active ? 'active' : 'draft'}>
                      {formData.is_active ? 'Published' : 'Draft'}
                    </Badge>
                  </label>
                </div>
              </div>
            </section>

            {/* 2. Case Study Narrative */}
            <section className="space-y-3.5 rounded-[12px] border border-border bg-sidebar/40 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-label-section uppercase text-muted-foreground">
                  2. Case Study Narrative
                </h3>
                <span className="text-label-sm text-muted-foreground">
                  Rendered in order on Case Study page
                </span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-overview">Overview</Label>
                <Textarea
                  id="proj-overview"
                  rows={3}
                  placeholder="Context, product goal, and scope of the engagement..."
                  value={formData.paragraph1}
                  onChange={(e) => setFormData({ ...formData, paragraph1: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-problem">The Challenge</Label>
                <Textarea
                  id="proj-problem"
                  rows={3}
                  placeholder="Key bottlenecks, user pain points, or technical constraints..."
                  value={formData.problem}
                  onChange={(e) => setFormData({ ...formData, problem: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-solution">The Approach</Label>
                <Textarea
                  id="proj-solution"
                  rows={3}
                  placeholder="System design, implementation decisions, and engineering trade-offs..."
                  value={formData.solution}
                  onChange={(e) => setFormData({ ...formData, solution: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-impact">The Result</Label>
                <Textarea
                  id="proj-impact"
                  rows={3}
                  placeholder="Measured outcomes, adoption, speed gains, or business impact..."
                  value={formData.impact}
                  onChange={(e) => setFormData({ ...formData, impact: e.target.value })}
                />
              </div>
            </section>

            {/* 3. Key Metrics */}
            <section className="space-y-3 rounded-[12px] border border-border bg-sidebar/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-label-section uppercase text-muted-foreground">
                    3. Key Metrics
                  </h3>
                  <p className="mt-0.5 text-label-sm text-muted-foreground">
                    Highlight quantifiable outcomes in the Case Study metrics band.
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addMetric}>
                  <Plus className="mr-1 h-3.5 w-3.5" strokeWidth={1.6} />
                  Add Metric
                </Button>
              </div>

              {formData.metrics.length === 0 ? (
                <p className="rounded-[10px] border border-dashed border-border bg-card/60 px-3 py-3 text-center text-body-sm text-muted-foreground">
                  No metrics yet. Click &quot;Add Metric&quot; to add KPI highlights.
                </p>
              ) : (
                <div className="space-y-2">
                  {formData.metrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-2 rounded-[10px] border border-border bg-card p-2.5 sm:flex-row sm:items-center"
                    >
                      <Input
                        placeholder="Value (e.g. 300+)"
                        value={metric.value}
                        onChange={(e) => updateMetric(idx, { value: e.target.value })}
                        className="sm:w-36"
                      />
                      <Input
                        placeholder="Label (e.g. Daily orders)"
                        value={metric.label}
                        onChange={(e) => updateMetric(idx, { label: e.target.value })}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0 rounded-[8px] text-destructive hover:text-destructive"
                        onClick={() => removeMetric(idx)}
                        aria-label="Remove metric"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Cover & Gallery Media */}
            <section className="space-y-3 rounded-[12px] border border-border bg-sidebar/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Images className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                  <h3 className="text-label-section uppercase text-muted-foreground">
                    4. Cover & Gallery Media
                  </h3>
                </div>
                <span className="text-label-sm text-muted-foreground">
                  {formData.media.length} {formData.media.length === 1 ? 'item' : 'items'} (optional)
                </span>
              </div>

              <label className="block cursor-pointer">
                <Button
                  type="button"
                  variant="outline"
                  className="pointer-events-none w-full bg-card"
                  disabled={uploadingMedia}
                  asChild
                >
                  <span>
                    <Upload className="mr-2 h-4 w-4" strokeWidth={1.6} />
                    {uploadingMedia ? 'Uploading...' : 'Upload Image or Video'}
                  </span>
                </Button>
                <input
                  type="file"
                  onChange={handleMediaUpload}
                  className="hidden"
                  accept={PROJECT_MEDIA_ACCEPT_ATTR}
                  disabled={uploadingMedia}
                />
              </label>

              <p className="text-label-sm text-muted-foreground">
                Supported formats: {ALLOWED_MEDIA_LABELS}. Images convert to WebP automatically (max 5MB). Videos max 50MB. First item is used as the project cover.
              </p>

              <div className="space-y-2 rounded-[10px] border border-border bg-card p-3">
                <div>
                  <h4 className="text-[13px] font-medium text-foreground">Case Study Detail Image</h4>
                  <p className="mt-0.5 text-label-sm text-muted-foreground">
                    Optional image for the project detail page. When unset, the detail page uses the project&apos;s list/gallery cover.
                  </p>
                </div>
                {formData.detail_image_url ? (
                  <div className="flex items-center gap-3 rounded-[10px] border border-border bg-background p-2.5">
                    <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-border bg-muted">
                      <SafeImage
                        src={formData.detail_image_url}
                        alt="Case study detail image preview"
                        className="h-full w-full object-cover"
                        fallback={
                          <ImageOff className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                        }
                      />
                    </div>
                    <p className="min-w-0 flex-1 truncate text-label-sm text-muted-foreground">
                      {formData.detail_image_url}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setFormData((prev) => ({ ...prev, detail_image_url: '' }))}
                      aria-label="Clear case study detail image"
                    >
                      Clear
                    </Button>
                  </div>
                ) : (
                  <p className="text-label-sm text-muted-foreground">Using the list/gallery cover as the detail image.</p>
                )}
                <label className="block cursor-pointer">
                  <Button
                    type="button"
                    variant="outline"
                    className="pointer-events-none w-full"
                    disabled={uploadingDetailImage}
                    asChild
                  >
                    <span>
                      <Upload className="mr-2 h-4 w-4" strokeWidth={1.6} />
                      {uploadingDetailImage ? 'Uploading detail image...' : formData.detail_image_url ? 'Replace Detail Image' : 'Upload Detail Image'}
                    </span>
                  </Button>
                  <input
                    type="file"
                    onChange={handleDetailImageUpload}
                    className="hidden"
                    accept={IMAGE_ACCEPT_ATTR}
                    disabled={uploadingDetailImage}
                    aria-label="Upload case study detail image"
                  />
                </label>
                <p className="text-label-sm text-muted-foreground">
                  Image formats only, max 5MB. This does not change the list/gallery cover.
                </p>
              </div>

              {formData.media.length === 0 && formData.image_url && (
                <div className="flex items-center gap-3 rounded-[10px] border border-border bg-card p-2.5">
                  <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-border bg-muted">
                    <SafeImage
                      src={formData.image_url}
                      alt="Current cover"
                      className="h-full w-full object-cover"
                      fallback={
                        <ImageOff className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Badge variant="active">Cover URL</Badge>
                    <p className="mt-1 truncate text-label-sm text-muted-foreground">
                      {formData.image_url}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setFormData((prev) => ({ ...prev, image_url: '' }))}
                  >
                    Remove
                  </Button>
                </div>
              )}

              {formData.media.map((m, idx) => (
                <div
                  key={`${m.url}-${idx}`}
                  className="space-y-2.5 rounded-[10px] border border-border bg-card p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-border bg-muted">
                      {m.media_type === 'video' ? (
                        <video
                          src={`${m.url}#t=0.001`}
                          preload="metadata"
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <SafeImage
                          src={m.url}
                          alt={m.caption || `Media ${idx + 1}`}
                          className="h-full w-full object-cover"
                          fallback={
                            <ImageOff className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                          }
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {idx === 0 && <Badge variant="active">Cover</Badge>}
                        <Badge variant="secondary">
                          {m.media_type === 'video' ? (
                            <Film className="h-3 w-3" strokeWidth={1.6} />
                          ) : null}
                          {m.media_type === 'video' ? 'Video' : 'Image'} #{idx + 1}
                        </Badge>
                      </div>
                      <p className="truncate text-label-sm text-muted-foreground">{m.url}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 rounded-[8px]"
                        onClick={() => moveMedia(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        aria-label="Move media up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 rounded-[8px]"
                        onClick={() => moveMedia(idx, 1)}
                        disabled={idx === formData.media.length - 1}
                        title="Move down"
                        aria-label="Move media down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 rounded-[8px] text-destructive hover:text-destructive"
                        onClick={() => removeMedia(idx)}
                        title="Delete media"
                        aria-label="Delete media"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </Button>
                    </div>
                  </div>

                  <Input
                    placeholder="Caption (optional)"
                    value={m.caption}
                    onChange={(e) => updateMedia(idx, { caption: e.target.value })}
                  />
                </div>
              ))}
            </section>

            {/* 5. Optional Code Snippet */}
            <section className="space-y-3 rounded-[12px] border border-border bg-sidebar/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="proj-include-code"
                  className="flex cursor-pointer items-center gap-2.5"
                >
                  <input
                    id="proj-include-code"
                    type="checkbox"
                    checked={formData.includeCode}
                    onChange={(e) => setFormData({ ...formData, includeCode: e.target.checked })}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-foreground">
                    <Code2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                    Include Code Snippet
                  </span>
                </label>
                <span className="text-label-sm text-muted-foreground">Optional</span>
              </div>

              {formData.includeCode && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-code-file">Filename</Label>
                      <Input
                        id="proj-code-file"
                        placeholder="sync_queue.dart"
                        value={formData.codeFilename}
                        onChange={(e) =>
                          setFormData({ ...formData, codeFilename: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-code-lang">Language</Label>
                      <Input
                        id="proj-code-lang"
                        placeholder="dart, typescript, php"
                        value={formData.codeLanguage}
                        onChange={(e) =>
                          setFormData({ ...formData, codeLanguage: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="proj-code-body">Code</Label>
                    <Textarea
                      id="proj-code-body"
                      rows={6}
                      className="font-mono text-[12.5px]"
                      placeholder="Paste a concise architecture or implementation snippet..."
                      value={formData.codeContent}
                      onChange={(e) => setFormData({ ...formData, codeContent: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* 6. Optional Testimonial Quote */}
            <section className="space-y-3 rounded-[12px] border border-border bg-sidebar/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="proj-include-quote"
                  className="flex cursor-pointer items-center gap-2.5"
                >
                  <input
                    id="proj-include-quote"
                    type="checkbox"
                    checked={formData.includeQuote}
                    onChange={(e) => setFormData({ ...formData, includeQuote: e.target.checked })}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-foreground">
                    <Quote className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                    Include Client / Team Quote
                  </span>
                </label>
                <span className="text-label-sm text-muted-foreground">Optional</span>
              </div>

              {formData.includeQuote && (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="proj-quote-text">Quote Text</Label>
                    <Textarea
                      id="proj-quote-text"
                      rows={3}
                      placeholder="Direct feedback on delivery speed, quality, or reliability..."
                      value={formData.quoteText}
                      onChange={(e) => setFormData({ ...formData, quoteText: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-quote-author">Author</Label>
                      <Input
                        id="proj-quote-author"
                        placeholder="e.g. Raka Pratama"
                        value={formData.quoteAuthor}
                        onChange={(e) =>
                          setFormData({ ...formData, quoteAuthor: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-quote-role">Role / Company</Label>
                      <Input
                        id="proj-quote-role"
                        placeholder="e.g. Product Lead, Campus Ops"
                        value={formData.quoteRole}
                        onChange={(e) => setFormData({ ...formData, quoteRole: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>
          </form>
        </FormModal>

        {/* Projects List */}
        {loading ? (
          <Card className="rounded-[14px] border border-border bg-card">
            <CardContent className="py-14 text-center text-body-md text-muted-foreground">
              Loading projects...
            </CardContent>
          </Card>
        ) : projects.length === 0 ? (
          <Card className="rounded-[14px] border border-border bg-card">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-muted text-muted-foreground">
                <Briefcase className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[15px] font-semibold text-foreground">No projects yet</p>
                <p className="mt-1 text-body-md text-muted-foreground">
                  Create your first portfolio project and case study.
                </p>
              </div>
              <Button onClick={openCreate} size="sm" className="mt-1">
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
                Add Project
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3.5">
            {projects.map((p, index) => {
              const cover = getCoverMedia(p)
              const narrativeCount = getNarrativeCount(p)
              const metricsCount = Array.isArray(p.metrics) ? p.metrics.length : 0
              const mediaCount = Array.isArray(p.media) ? p.media.length : 0
              const hasCode = Boolean(p.code_snippet && p.code_snippet.code?.trim())
              const hasQuote = Boolean(p.quote && p.quote.text?.trim())
              const tagList = (p.tags || '')
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)

              return (
                <Card
                  key={p.id}
                  className="rounded-[14px] border border-border bg-card transition-colors hover:border-border-strong"
                >
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {/* Cover thumbnail */}
                      <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-border bg-muted/60 sm:h-24 sm:w-36">
                        {cover ? (
                          cover.isVideo ? (
                            <video
                              src={`${cover.url}#t=0.001`}
                              preload="metadata"
                              muted
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <SafeImage
                              src={cover.url}
                              alt={p.title}
                              className="h-full w-full object-cover"
                              fallback={
                                <div className="flex flex-col items-center justify-center gap-1 px-2 text-center text-muted-foreground">
                                  <ImageOff className="h-4 w-4" strokeWidth={1.5} />
                                  <span className="text-[11px] font-medium">No Image</span>
                                </div>
                              }
                            />
                          )
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-1 px-2 text-center text-muted-foreground">
                            <ImageOff className="h-4 w-4" strokeWidth={1.5} />
                            <span className="text-[11px] font-medium">No Image</span>
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-[16px] font-semibold text-foreground">
                                {p.title}
                              </h2>
                              <Badge variant={p.is_active ? 'active' : 'draft'}>
                                {p.is_active ? 'Published' : 'Draft'}
                              </Badge>
                              <Badge variant="secondary">{p.category || 'Full-Stack'}</Badge>
                              {p.year && <Badge variant="outline">{p.year}</Badge>}
                              {Boolean(p.is_active) &&
                                projects.filter((item) => Boolean(item.is_active)).slice(0, 4).some((item) => item.id === p.id) && (
                                  <Badge variant="active">Home Selected</Badge>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-muted-foreground">
                              {p.role && <span>{p.role}</span>}
                              {p.architecture && (
                                <span className="inline-flex items-center gap-1">
                                  <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                                  {p.architecture}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Row actions */}
                          <div className="flex shrink-0 items-center gap-0.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className="mr-1 h-8 rounded-[8px] px-2.5 text-[12px]"
                              onClick={() => handleToggleActive(p)}
                            >
                              {p.is_active ? 'Unpublish' : 'Publish'}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-[8px]"
                              onClick={() => moveProject(index, -1)}
                              disabled={index === 0 || reordering}
                              title="Move up"
                              aria-label="Move project up"
                            >
                              <ArrowUp className="h-4 w-4" strokeWidth={1.6} />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-[8px]"
                              onClick={() => moveProject(index, 1)}
                              disabled={index === projects.length - 1 || reordering}
                              title="Move down"
                              aria-label="Move project down"
                            >
                              <ArrowDown className="h-4 w-4" strokeWidth={1.6} />
                            </Button>
                            {p.link && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 rounded-[8px]"
                                asChild
                                title="Open URL"
                              >
                                <a
                                  href={p.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label="Open project URL"
                                >
                                  <ExternalLink className="h-4 w-4" strokeWidth={1.6} />
                                </a>
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-[8px]"
                              onClick={() => handleEdit(p)}
                              title="Edit"
                              aria-label="Edit project"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.6} />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-[8px] text-destructive hover:text-destructive"
                              onClick={() => setDeleteId(p.id ?? null)}
                              title="Delete"
                              aria-label="Delete project"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                            </Button>
                          </div>
                        </div>

                        {(p.tagline || p.description) && (
                          <p className="line-clamp-2 text-[13.5px] text-muted-foreground">
                            {p.tagline || p.description}
                          </p>
                        )}

                        {/* Tags + Case Study completion status pills */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap gap-1.5">
                            {tagList.map((tag, i) => (
                              <Badge key={`${tag}-${i}`} variant="outline" className="font-normal">
                                {tag}
                              </Badge>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={
                                narrativeCount === 4
                                  ? 'active'
                                  : narrativeCount > 0
                                    ? 'pending'
                                    : 'draft'
                              }
                            >
                              {narrativeCount}/4 Narrative
                            </Badge>
                            {metricsCount > 0 && (
                              <Badge variant="secondary">
                                {metricsCount} {metricsCount === 1 ? 'Metric' : 'Metrics'}
                              </Badge>
                            )}
                            {hasCode && <Badge variant="secondary">Code</Badge>}
                            {hasQuote && <Badge variant="secondary">Quote</Badge>}
                            {mediaCount > 0 && (
                              <Badge variant="secondary">{mediaCount} Media</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Project</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this project and its case study data? This action cannot be undone.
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
