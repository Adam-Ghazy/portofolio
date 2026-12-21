'use client'

import { useEffect, useState } from 'react'
import { FileText, Image as ImageIcon, ImageOff, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'

import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { FormModal } from '@/components/admin/form-modal'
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
import { Textarea } from '@/components/ui/textarea'
import {
  ALLOWED_IMAGE_LABELS,
  IMAGE_ACCEPT_ATTR,
  isAllowedImageMime,
  MAX_IMAGE_SIZE_BYTES,
} from '@/lib/media-formats'
import type { Section } from '@/types/admin'

interface SectionConfig {
  slug: string
  label: string
  target: string
  description: string
  titleLabel: string
  titlePlaceholder: string
  titleHint?: string
  showSubtitle: boolean
  subtitleLabel?: string
  subtitlePlaceholder?: string
  showContent: boolean
  contentLabel?: string
  contentPlaceholder?: string
  contentHint?: string
  contentRows?: number
  showImage: boolean
  imageLabel?: string
}

const SECTION_CONFIGS: SectionConfig[] = [
  {
    slug: 'hero',
    label: 'Hero',
    target: 'Home Hero',
    description: 'Display name, intro paragraph, primary role line, and portrait photo.',
    titleLabel: 'Display Name *',
    titlePlaceholder: 'e.g. Adam Ghazy Al Falah',
    showSubtitle: true,
    subtitleLabel: 'Hero Intro Paragraph',
    subtitlePlaceholder: 'Short introduction shown directly under your display name...',
    showContent: true,
    contentLabel: 'Primary Role',
    contentPlaceholder: 'e.g. Mobile & Full-Stack Engineer',
    contentRows: 2,
    showImage: true,
    imageLabel: 'Portrait Photo',
  },
  {
    slug: 'about',
    label: 'About',
    target: 'Home + About Page',
    description: 'About heading, Home scroll-reveal statement, and About page biography.',
    titleLabel: 'About Heading *',
    titlePlaceholder: 'e.g. Engineering software that holds up in production',
    showSubtitle: true,
    subtitleLabel: 'Home Scroll-Reveal Statement',
    subtitlePlaceholder: 'High-impact statement revealed as visitors scroll the Home page...',
    showContent: true,
    contentLabel: 'About Bio Details',
    contentPlaceholder: 'Add your background and experience. Separate paragraphs with a blank line.',
    contentHint: 'Optional. Separate paragraphs with a blank line. Longer text can be expanded on the About page.',
    contentRows: 5,
    showImage: false,
  },
  {
    slug: 'projects',
    label: 'Projects',
    target: 'Projects Page',
    description: 'Section heading and subtitle for All projects.',
    titleLabel: 'Section Title *',
    titlePlaceholder: 'e.g. All projects',
    showSubtitle: true,
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Brief lead-in for your featured work and case studies...',
    showContent: false,
    showImage: false,
  },
  {
    slug: 'services',
    label: 'Areas of Focus',
    target: 'About Page (#skills)',
    description: 'Section heading and subtitle for Areas of Focus rendered on /about#skills.',
    titleLabel: 'Section Title *',
    titlePlaceholder: 'e.g. Areas of focus',
    showSubtitle: true,
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Short summary of your mobile, web, and backend focus areas...',
    showContent: false,
    showImage: false,
  },
  {
    slug: 'notes',
    label: 'Dev Notes',
    target: 'Home (Featured) + Notes',
    description: 'Section heading and subtitle for Engineering Notes (up to 2 featured notes shown on Home).',
    titleLabel: 'Section Title *',
    titlePlaceholder: 'e.g. Engineering notes',
    showSubtitle: true,
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Field notes on mobile offline sync, performance, and APIs...',
    showContent: false,
    showImage: false,
  },
  {
    slug: 'experience',
    label: 'Experience',
    target: 'Home + About (#experience)',
    description: 'Section heading and subtitle for Experience (Home shows work experience; About shows work & education).',
    titleLabel: 'Section Title *',
    titlePlaceholder: 'e.g. Experience & Education',
    showSubtitle: true,
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Teams, roles, and shipped products over the years...',
    showContent: false,
    showImage: false,
  },
  {
    slug: 'skills',
    label: 'Tech Stack',
    target: 'About Page (#skills)',
    description: 'Section heading and subtitle rendered on the /about#skills Tech Stack matrix.',
    titleLabel: 'Section Title *',
    titlePlaceholder: 'e.g. Tech stack & tools',
    showSubtitle: true,
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Core frameworks, databases, and tooling used in production...',
    showContent: false,
    showImage: false,
  },
  {
    slug: 'contact',
    label: 'Contact',
    target: 'Contact + About Pill',
    description: 'Contact page heading, intro text, and Availability Status Pill text.',
    titleLabel: 'Section Title *',
    titlePlaceholder: 'e.g. Start a conversation',
    showSubtitle: true,
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Invite prospective clients or teams to reach out...',
    showContent: true,
    contentLabel: 'Availability Status Pill',
    contentPlaceholder: 'e.g. Available for Q2 projects & full-time roles',
    contentHint: 'Shown in the live availability pill on Contact and About pages.',
    contentRows: 2,
    showImage: false,
  },
  {
    slug: 'footer',
    label: 'Footer',
    target: 'Global Footer',
    description: 'Large display headline and short subtitle in the site footer.',
    titleLabel: 'Footer Headline *',
    titlePlaceholder: 'e.g. Let us build',
    titleHint: 'Keep <= 3 words so it stays on 1 line!',
    showSubtitle: true,
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Short closing line below the display headline...',
    showContent: false,
    showImage: false,
  },
]

const SECTION_CONFIG_MAP: Record<string, SectionConfig> = Object.fromEntries(
  SECTION_CONFIGS.map((cfg) => [cfg.slug, cfg])
)

interface SectionFormState {
  slug: string
  title: string
  subtitle: string
  content: string
  aboutIntro: string
  image_url: string
}

const emptyForm: SectionFormState = {
  slug: '',
  title: '',
  subtitle: '',
  content: '',
  aboutIntro: '',
  image_url: '',
}

export default function SectionsPage() {
  const [sections, setSections] = useState<Section[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Section | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState<SectionFormState>(emptyForm)
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    fetchSections()
  }, [])

  async function fetchSections() {
    try {
      const res = await fetch('/api/sections?all=1')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setSections(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load sections')
    } finally {
      setLoading(false)
    }
  }

  function openCreate(presetSlug = '') {
    setEditing(null)
    setFormData({ ...emptyForm, slug: presetSlug })
    setFormOpen(true)
  }

  function handleEdit(section: Section) {
    const paragraphs = (section.content ?? '').trim().split(/\r?\n\s*\r?\n/)
    setEditing(section)
    setFormData({
      slug: section.slug,
      title: section.title ?? '',
      subtitle: section.subtitle ?? '',
      content: section.slug === 'about' ? paragraphs.slice(1).join('\n\n') : section.content ?? '',
      aboutIntro: section.slug === 'about' ? paragraphs[0] : '',
      image_url: section.image_url ?? '',
    })
    setFormOpen(true)
  }

  function handleCancel() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(false)
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!isAllowedImageMime(file.type)) {
      toast.error(`Unsupported file type. Use ${ALLOWED_IMAGE_LABELS}.`)
      e.target.value = ''
      return
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error('Image exceeds 5MB limit.')
      e.target.value = ''
      return
    }

    setUploading(true)
    const data = new FormData()
    data.append('file', file)

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: data })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Upload failed')
      }
      const json = await res.json()
      setFormData((prev) => ({ ...prev, image_url: json.url }))
      toast.success('Portrait photo uploaded')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload image')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const slug = formData.slug.toLowerCase().trim()
    const title = formData.title.trim()
    if (!slug || !title) {
      toast.error('Slug and title are required')
      return
    }

    if (slug === 'about' && formData.content.trim() && !formData.aboutIntro.trim()) {
      toast.error('Add an About bio introduction before the details')
      return
    }
    if (slug === 'about' && /\r?\n\s*\r?\n/.test(formData.aboutIntro.trim())) {
      toast.error('Keep the About bio introduction to one paragraph')
      return
    }

    setSubmitting(true)
    try {
      const url = editing ? `/api/sections/${editing.id}` : '/api/sections'
      const method = editing ? 'PUT' : 'POST'
      const body = {
        slug,
        title,
        subtitle: formData.subtitle.trim(),
        content: slug === 'about'
          ? [formData.aboutIntro.trim(), formData.content.trim()].filter(Boolean).join('\n\n')
          : formData.content.trim(),
        image_url: formData.image_url.trim(),
        sort_order: editing ? editing.sort_order : sections.length,
        is_active: 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save section')
      }

      toast.success(editing ? 'Section updated' : 'Section created')
      handleCancel()
      fetchSections()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save section')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/sections/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Section deleted')
      fetchSections()
    } catch {
      toast.error('Failed to delete section')
    } finally {
      setDeleteId(null)
    }
  }

  const existingSlugs = new Set(sections.map((s) => s.slug))
  const missingConfigs = SECTION_CONFIGS.filter((cfg) => !existingSlugs.has(cfg.slug))
  const activeConfig = formData.slug ? SECTION_CONFIG_MAP[formData.slug] : undefined

  // Sort active configured slugs in canonical page order, followed by any custom/legacy slugs
  const sortedSections = [...sections].sort((a, b) => {
    const idxA = SECTION_CONFIGS.findIndex((c) => c.slug === a.slug)
    const idxB = SECTION_CONFIGS.findIndex((c) => c.slug === b.slug)
    const orderA = idxA === -1 ? 999 : idxA
    const orderB = idxB === -1 ? 999 : idxB
    if (orderA !== orderB) return orderA - orderB
    return (a.sort_order ?? 0) - (b.sort_order ?? 0)
  })

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Sections & Copy"
          description="Edit headings, copy, availability status, and hero portrait. Home layout order is fixed (Hero, Selected projects, About Me, Experience, Engineering notes, Footer)."
          actions={
            <div className="flex items-center gap-2.5">
              <Badge variant="secondary" className="h-7 px-3 text-[12px]">
                {sections.filter((s) => Boolean(SECTION_CONFIG_MAP[s.slug])).length} /{' '}
                {SECTION_CONFIGS.length} Active
              </Badge>
              <Button onClick={() => openCreate()}>
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
                Add Section
              </Button>
            </div>
          }
        />

        {/* Quick-create pills for missing slugs */}
        {!loading && missingConfigs.length > 0 && (
          <Card className="rounded-[14px] border border-border bg-card">
            <CardContent className="flex flex-wrap items-center gap-2 p-4">
              <span className="mr-1 text-label-md font-semibold text-muted-foreground">
                Quick-create missing sections:
              </span>
              {missingConfigs.map((cfg) => (
                <button
                  key={cfg.slug}
                  type="button"
                  onClick={() => openCreate(cfg.slug)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-sidebar/70 px-3 py-1 text-[12px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-accent"
                >
                  <Plus className="h-3 w-3" strokeWidth={1.8} />
                  <span>{cfg.slug}</span>
                  <span className="text-muted-foreground">({cfg.target})</span>
                </button>
              ))}
            </CardContent>
          </Card>
        )}

        <FormModal
          open={formOpen}
          onOpenChange={(open) => {
            if (open) {
              setFormOpen(true)
            } else {
              handleCancel()
            }
          }}
          title={
            editing
              ? `Edit Section: ${activeConfig ? activeConfig.label : editing.slug}`
              : activeConfig
                ? `Create Section: ${activeConfig.label}`
                : 'Add Section'
          }
          description={
            activeConfig
              ? `${activeConfig.target}: ${activeConfig.description}`
              : 'Configure headings, copy, and media for a portfolio section.'
          }
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <Button type="button" variant="outline" onClick={handleCancel} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" form="section-form" disabled={submitting || uploading}>
                {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Section'}
              </Button>
            </div>
          }
        >
          <form id="section-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sec-slug">Section Slug *</Label>
              <Input
                id="sec-slug"
                value={formData.slug}
                onChange={(e) =>
                  setFormData({ ...formData, slug: e.target.value.toLowerCase().trim() })
                }
                placeholder="hero, about, projects, services, process, notes..."
                required
                disabled={Boolean(editing)}
              />
              {!editing && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SECTION_CONFIGS.map((cfg) => {
                    const selected = formData.slug === cfg.slug
                    const alreadyExists = existingSlugs.has(cfg.slug)
                    return (
                      <button
                        key={cfg.slug}
                        type="button"
                        onClick={() => setFormData({ ...formData, slug: cfg.slug })}
                        className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium transition-colors ${
                          selected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : alreadyExists
                              ? 'border-border bg-muted/50 text-muted-foreground hover:bg-accent'
                              : 'border-border bg-card text-foreground hover:bg-accent'
                        }`}
                      >
                        {cfg.slug}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {formData.slug && !activeConfig && (
              <div
                className="rounded-[10px] border px-3 py-2 text-body-sm"
                style={{
                  background: 'var(--color-status-pending-bg)',
                  borderColor: 'var(--color-status-pending-text)',
                  color: 'var(--color-status-pending-text)',
                }}
              >
                Slug &quot;{formData.slug}&quot; is not rendered on the active portfolio pages. Choose
                one of the active section slugs above so it appears on the live site.
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sec-title">{activeConfig?.titleLabel ?? 'Title *'}</Label>
              <Input
                id="sec-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder={activeConfig?.titlePlaceholder ?? 'Section heading'}
                required
              />
              {activeConfig?.titleHint && (
                <p className="text-label-sm font-medium text-muted-foreground">
                  {activeConfig.titleHint}
                </p>
              )}
            </div>

            {(activeConfig ? activeConfig.showSubtitle : true) && (
              <div className="space-y-1.5">
                <Label htmlFor="sec-subtitle">
                  {activeConfig?.subtitleLabel ?? 'Subtitle'}
                </Label>
                <Textarea
                  id="sec-subtitle"
                  rows={3}
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  placeholder={activeConfig?.subtitlePlaceholder ?? 'Supporting subtitle copy...'}
                />
              </div>
            )}

            {formData.slug === 'about' && (
              <div className="space-y-1.5">
                <Label htmlFor="sec-about-intro">About Bio Introduction</Label>
                <Textarea
                  id="sec-about-intro"
                  rows={3}
                  value={formData.aboutIntro}
                  onChange={(e) => setFormData({ ...formData, aboutIntro: e.target.value })}
                  placeholder="Introduce yourself and your main focus..."
                  aria-describedby="sec-about-intro-hint"
                  required={Boolean(formData.content.trim())}
                />
                <p id="sec-about-intro-hint" className="text-label-sm text-muted-foreground">
                  One short paragraph, ideally within three lines on desktop. Shown in bold on the About page.
                </p>
              </div>
            )}

            {(activeConfig ? activeConfig.showContent : true) && (
              <div className="space-y-1.5">
                <Label htmlFor="sec-content">{activeConfig?.contentLabel ?? 'Content'}</Label>
                <Textarea
                  id="sec-content"
                  rows={activeConfig?.contentRows ?? 3}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder={activeConfig?.contentPlaceholder ?? 'Additional section copy...'}
                  aria-describedby={activeConfig?.contentHint ? 'sec-content-hint' : undefined}
                />
                {activeConfig?.contentHint && (
                  <p id="sec-content-hint" className="text-label-sm text-muted-foreground">
                    {activeConfig.contentHint}
                  </p>
                )}
              </div>
            )}

            {activeConfig?.showImage && (
              <div className="space-y-2.5 rounded-[12px] border border-border bg-sidebar/40 p-3.5">
                <Label>{activeConfig.imageLabel ?? 'Portrait Photo'}</Label>
                <div className="flex items-center gap-2.5">
                  <label className="flex-1 cursor-pointer">
                    <Button
                      type="button"
                      variant="outline"
                      className="pointer-events-none w-full bg-card"
                      disabled={uploading}
                      asChild
                    >
                      <span>
                        <Upload className="mr-2 h-4 w-4" strokeWidth={1.6} />
                        {uploading ? 'Uploading...' : 'Upload Portrait Photo'}
                      </span>
                    </Button>
                    <input
                      type="file"
                      onChange={handleFileUpload}
                      className="hidden"
                      accept={IMAGE_ACCEPT_ATTR}
                      disabled={uploading}
                    />
                  </label>
                  {formData.image_url && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setFormData({ ...formData, image_url: '' })}
                    >
                      Remove
                    </Button>
                  )}
                </div>

                {formData.image_url && (
                  <div className="flex items-center gap-3 rounded-[10px] border border-border bg-card p-2.5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-border bg-muted">
                      <SafeImage
                        src={formData.image_url}
                        alt="Hero portrait preview"
                        className="h-full w-full object-cover"
                        fallback={
                          <ImageOff className="h-5 w-5 text-muted-foreground" strokeWidth={1.6} />
                        }
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <Badge variant="active">Active Photo</Badge>
                      <p className="truncate text-label-sm text-muted-foreground">
                        {formData.image_url}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
        </FormModal>

        {/* Sections Grid */}
        {loading ? (
          <Card className="rounded-[14px] border border-border bg-card">
            <CardContent className="py-14 text-center text-body-md text-muted-foreground">
              Loading sections...
            </CardContent>
          </Card>
        ) : sortedSections.length === 0 ? (
          <Card className="rounded-[14px] border border-border bg-card">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-muted text-muted-foreground">
                <FileText className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[15px] font-semibold text-foreground">No sections configured</p>
                <p className="mt-1 text-body-md text-muted-foreground">
                  Use the quick-create buttons above to populate your portfolio copy.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {sortedSections.map((section) => {
              const cfg = SECTION_CONFIG_MAP[section.slug]
              return (
                <Card
                  key={section.id}
                  className="rounded-[14px] border border-border bg-card transition-colors hover:border-border-strong"
                >
                  <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
                    <div className="flex items-start gap-3.5">
                      {section.image_url ? (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-border bg-muted">
                          <SafeImage
                            src={section.image_url}
                            alt={section.title}
                            className="h-full w-full object-cover"
                            fallback={
                              <span className="text-label-section uppercase text-muted-foreground">
                                {section.slug.slice(0, 3)}
                              </span>
                            }
                          />
                        </div>
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-border bg-sidebar text-label-section uppercase text-muted-foreground">
                          {section.slug.slice(0, 3)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary" className="font-mono text-[11px]">
                            {section.slug}
                          </Badge>
                          {cfg ? (
                            <Badge variant="active">{cfg.target}</Badge>
                          ) : (
                            <Badge variant="draft">Unused slug</Badge>
                          )}
                          {section.image_url && (
                            <span className="inline-flex items-center gap-1 text-label-sm text-muted-foreground">
                              <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.5} />
                              Photo
                            </span>
                          )}
                        </div>

                        <h3 className="text-[15.5px] font-semibold text-foreground">
                          {section.title}
                        </h3>

                        {section.subtitle && (
                          <p className="line-clamp-2 text-[13px] text-muted-foreground">
                            {section.subtitle}
                          </p>
                        )}

                        {section.content && (
                          <p className="line-clamp-2 rounded-[8px] border border-border bg-sidebar/50 px-2.5 py-1.5 text-[12px] text-muted-foreground">
                            {section.content}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-[8px]"
                          onClick={() => handleEdit(section)}
                          title="Edit section"
                          aria-label="Edit section"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.6} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-[8px] text-destructive hover:text-destructive"
                          onClick={() => setDeleteId(section.id ?? null)}
                          title="Delete section"
                          aria-label="Delete section"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </Button>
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
              <AlertDialogTitle>Delete Section</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this section? The live site will fall back to default copy.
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
