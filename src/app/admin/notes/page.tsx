'use client'

import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  Clock,
  ImageOff,
  Pencil,
  Plus,
  Sparkles,
  Star,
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
  ALLOWED_IMAGE_LABELS,
  IMAGE_ACCEPT_ATTR,
  isAllowedImageMime,
  MAX_IMAGE_SIZE_BYTES,
} from '@/lib/media-formats'
import { computeReadTime } from '@/lib/read-time'
import type { NoteItem } from '@/types/admin'

const CATEGORIES = ['Mobile', 'Frontend', 'Backend', 'DevOps'] as const
const FILTER_OPTIONS = ['All', ...CATEGORIES] as const

const VISUAL_THEMES = [
  { value: 'offline', label: 'Offline Sync (Mobile Queue)' },
  { value: 'lcp', label: 'LCP & Web Vitals (Performance)' },
  { value: 'laravel', label: 'Laravel & APIs (Backend)' },
  { value: 'motion', label: 'Motion & Micro-UI (Frontend)' },
  { value: 'migrations', label: 'Zero-Downtime Migrations (DevOps)' },
] as const

interface NoteFormState {
  title: string
  slug: string
  category: string
  date: string
  is_featured: boolean
  is_active: boolean
  image_url: string
  visual_theme: string
  excerpt: string
  content: string
}

const emptyForm: NoteFormState = {
  title: '',
  slug: '',
  category: 'Frontend',
  date: '',
  is_featured: false,
  is_active: true,
  image_url: '',
  visual_theme: 'offline',
  excerpt: '',
  content: '',
}

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const { move: moveNote, saving: reordering } = useReorder('notes', notes, setNotes, fetchNotes)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NoteItem | null>(null)
  const [formData, setFormData] = useState<NoteFormState>(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  useEffect(() => {
    fetchNotes()
  }, [])

  async function fetchNotes() {
    try {
      const res = await fetch('/api/notes?all=1')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setNotes(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load dev notes')
    } finally {
      setLoading(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(true)
  }

  function handleEdit(note: NoteItem) {
    setEditing(note)
    setFormData({
      title: note.title ?? '',
      slug: note.slug ?? '',
      category: note.category || 'Frontend',
      date: note.date ?? '',
      is_featured: Boolean(note.is_featured),
      is_active: Boolean(note.is_active),
      image_url: note.image_url ?? '',
      visual_theme: note.visual_theme || 'offline',
      excerpt: note.excerpt ?? '',
      content: note.content ?? '',
    })
    setFormOpen(true)
  }

  function handleCancel() {
    setEditing(null)
    setFormData(emptyForm)
    setFormOpen(false)
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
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

    setUploadingCover(true)
    const fd = new FormData()
    fd.append('file', file)

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Upload failed')
      }
      const data = await res.json()
      setFormData((prev) => ({ ...prev, image_url: data.url }))
      toast.success('Cover image uploaded')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload cover image')
    } finally {
      setUploadingCover(false)
      e.target.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.title.trim()) {
      toast.error('Note title is required')
      return
    }

    setSubmitting(true)
    try {
      const url = editing ? `/api/notes/${editing.id}` : '/api/notes'
      const method = editing ? 'PUT' : 'POST'
      const body = {
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        category: formData.category || 'Frontend',
        date: formData.date.trim(),
        is_featured: formData.is_featured ? 1 : 0,
        image_url: formData.image_url.trim(),
        visual_theme: formData.visual_theme || 'offline',
        excerpt: formData.excerpt.trim(),
        content: formData.content,
        sort_order: editing ? editing.sort_order : notes.length,
        is_active: formData.is_active ? 1 : 0,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save note')
      }

      toast.success(editing ? 'Note updated' : 'Note published')
      handleCancel()
      fetchNotes()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save note')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/notes/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Note deleted')
      fetchNotes()
    } catch {
      toast.error('Failed to delete note')
    } finally {
      setDeleteId(null)
    }
  }

  const filteredNotes =
    selectedCategory === 'All'
      ? notes
      : notes.filter((n) => n.category.toLowerCase() === selectedCategory.toLowerCase())

  const canReorder = selectedCategory === 'All'

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Dev Notes"
          description="Write and manage engineering notes rendered on the Home preview and Notes reader."
          actions={
            <div className="flex items-center gap-2.5">
              <Badge variant="secondary" className="h-7 px-3 text-[12px]">
                {notes.length} {notes.length === 1 ? 'Note' : 'Notes'}
              </Badge>
              <Button onClick={openCreate}>
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
                New Note
              </Button>
            </div>
          }
        />

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((cat) => {
            const count =
              cat === 'All'
                ? notes.length
                : notes.filter((n) => n.category.toLowerCase() === cat.toLowerCase()).length
            const active = selectedCategory === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                    active ? 'bg-primary-foreground/15 text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
          {!canReorder && (
            <span className="ml-auto text-label-sm text-muted-foreground">
              Switch to &quot;All&quot; to reorder notes.
            </span>
          )}
        </div>

        {/* Note Editor Modal */}
        <FormModal
          open={formOpen}
          onOpenChange={(open) => {
            if (open) {
              setFormOpen(true)
            } else {
              handleCancel()
            }
          }}
          title={editing ? `Edit Note: ${editing.title}` : 'New Engineering Note'}
          description="Compose technical write-ups for the Home notes preview and full Notes reader."
          wide
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <Button type="button" variant="outline" onClick={handleCancel} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" form="note-form" disabled={submitting || uploadingCover}>
                {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Publish Note'}
              </Button>
            </div>
          }
        >
          <form id="note-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="note-title">Title *</Label>
                <Input
                  id="note-title"
                  placeholder="e.g. Designing an Offline-First Sync Queue in Flutter"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="note-slug">Slug (optional)</Label>
                <Input
                  id="note-slug"
                  placeholder="Leave blank to auto-generate from title"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="note-cat">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger id="note-cat">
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
                <Label htmlFor="note-date">Date</Label>
                <Input
                  id="note-date"
                  placeholder="Mar 2026"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Estimated Read Time</Label>
                <div className="flex h-9 items-center rounded-[8px] border border-border bg-muted/40 px-3 text-[13px] text-muted-foreground">
                  {computeReadTime(formData.content) || 'Calculated automatically from article content'}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="note-theme">Fallback Artwork Theme</Label>
                <Select
                  value={formData.visual_theme}
                  onValueChange={(value) => setFormData({ ...formData, visual_theme: value })}
                >
                  <SelectTrigger id="note-theme">
                    <SelectValue placeholder="Select artwork theme" />
                  </SelectTrigger>
                  <SelectContent>
                    {VISUAL_THEMES.map((theme) => (
                      <SelectItem key={theme.value} value={theme.value}>
                        {theme.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Published & Featured toggles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                htmlFor="note-active"
                className="flex cursor-pointer items-center justify-between rounded-[12px] border border-border bg-sidebar/50 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    id="note-active"
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <div>
                    <span className="block text-[13.5px] font-medium text-foreground">
                      Published
                    </span>
                    <span className="block text-label-sm text-muted-foreground">
                      Uncheck to keep as private draft.
                    </span>
                  </div>
                </div>
                <Badge variant={formData.is_active ? 'active' : 'draft'}>
                  {formData.is_active ? 'Published' : 'Draft'}
                </Badge>
              </label>

              <label
                htmlFor="note-featured"
                className="flex cursor-pointer items-center justify-between rounded-[12px] border border-border bg-sidebar/50 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    id="note-featured"
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <div>
                    <span className="block text-[13.5px] font-medium text-foreground">
                      Feature on Home &amp; Notes
                    </span>
                    <span className="block text-label-sm text-muted-foreground">
                      Up to 2 featured published notes appear on Home.
                    </span>
                  </div>
                </div>
                {formData.is_featured && <Badge variant="active">Featured</Badge>}
              </label>
            </div>

            {/* Optional Cover Image */}
            <div className="space-y-2.5 rounded-[12px] border border-border bg-sidebar/40 p-3.5">
              <Label>Cover Image (optional)</Label>
              <div className="flex items-center gap-2.5">
                <label className="flex-1 cursor-pointer">
                  <Button
                    type="button"
                    variant="outline"
                    className="pointer-events-none w-full bg-card"
                    disabled={uploadingCover}
                    asChild
                  >
                    <span>
                      <Upload className="mr-2 h-4 w-4" strokeWidth={1.6} />
                      {uploadingCover ? 'Uploading...' : 'Upload Cover Image'}
                    </span>
                  </Button>
                  <input
                    type="file"
                    onChange={handleCoverUpload}
                    className="hidden"
                    accept={IMAGE_ACCEPT_ATTR}
                    disabled={uploadingCover}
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
                  <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-border bg-muted">
                    <SafeImage
                      src={formData.image_url}
                      alt="Note cover preview"
                      className="h-full w-full object-cover"
                      fallback={
                        <ImageOff className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <Badge variant="active">Cover Attached</Badge>
                    <p className="truncate text-label-sm text-muted-foreground">
                      {formData.image_url}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note-excerpt">Excerpt</Label>
              <Textarea
                id="note-excerpt"
                rows={2}
                placeholder="Short 1-2 sentence summary shown on note cards..."
                value={formData.excerpt}
                onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note-content">Article Content</Label>
              <Textarea
                id="note-content"
                rows={10}
                placeholder={'Write your engineering note here...\n\n## Architecture Overview\nExplain the key trade-offs and implementation details.'}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              />
              <p className="text-label-sm text-muted-foreground">
                Separate paragraphs with a blank line. Start a line with ## for a subheading.
              </p>
            </div>
          </form>
        </FormModal>

        {/* Notes List */}
        {loading ? (
          <Card className="rounded-[14px] border border-border bg-card">
            <CardContent className="py-14 text-center text-body-md text-muted-foreground">
              Loading dev notes...
            </CardContent>
          </Card>
        ) : filteredNotes.length === 0 ? (
          <Card className="rounded-[14px] border border-border bg-card">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-muted text-muted-foreground">
                <BookOpen className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[15px] font-semibold text-foreground">
                  {selectedCategory === 'All'
                    ? 'No engineering notes yet'
                    : `No notes in ${selectedCategory}`}
                </p>
                <p className="mt-1 text-body-md text-muted-foreground">
                  {selectedCategory === 'All'
                    ? 'Write your first technical note to share insights on your portfolio.'
                    : 'Try another category filter or publish a new note.'}
                </p>
              </div>
              <Button onClick={openCreate} size="sm" className="mt-1">
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
                New Note
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3.5">
            {filteredNotes.map((note, index) => (
              <Card
                key={note.id}
                className="rounded-[14px] border border-border bg-card transition-colors hover:border-border-strong"
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* Cover thumbnail or theme badge */}
                    <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-border bg-sidebar sm:h-24 sm:w-36">
                      <SafeImage
                        src={note.image_url}
                        alt={note.title}
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex flex-col items-center justify-center gap-1 px-2 text-center text-muted-foreground">
                            <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                            <span className="text-[11px] font-medium capitalize">
                              {note.visual_theme || 'offline'}
                            </span>
                          </div>
                        }
                      />
                    </div>

                    {/* Note body */}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={note.is_active ? 'active' : 'draft'}>
                              {note.is_active ? 'Published' : 'Draft'}
                            </Badge>
                            {Boolean(note.is_featured) && (
                              <Badge variant="active">
                                <Star className="h-3 w-3" strokeWidth={1.8} />
                                Featured
                              </Badge>
                            )}
                            <Badge variant="secondary">{note.category || 'Frontend'}</Badge>
                            {note.date && (
                              <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                                <Calendar className="h-3 w-3" strokeWidth={1.5} />
                                {note.date}
                              </span>
                            )}
                            {computeReadTime(note.content) && (
                              <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                                <Clock className="h-3 w-3" strokeWidth={1.5} />
                                {computeReadTime(note.content)}
                              </span>
                            )}
                          </div>

                          <h2 className="text-[16px] font-semibold text-foreground">
                            {note.title}
                          </h2>
                          <p className="font-mono text-[11.5px] text-muted-foreground">
                            /notes/{note.slug}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveNote(index, -1)}
                            disabled={!canReorder || index === 0 || reordering}
                            title={canReorder ? 'Move up' : 'Switch to All to reorder'}
                            aria-label="Move note up"
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={1.6} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveNote(index, 1)}
                            disabled={
                              !canReorder || index === filteredNotes.length - 1 || reordering
                            }
                            title={canReorder ? 'Move down' : 'Switch to All to reorder'}
                            aria-label="Move note down"
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={1.6} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => handleEdit(note)}
                            title="Edit note"
                            aria-label="Edit note"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.6} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px] text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(note.id ?? null)}
                            title="Delete note"
                            aria-label="Delete note"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                          </Button>
                        </div>
                      </div>

                      {note.excerpt && (
                        <p className="line-clamp-2 text-[13.5px] text-muted-foreground">
                          {note.excerpt}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Note</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this engineering note? This action cannot be undone.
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
