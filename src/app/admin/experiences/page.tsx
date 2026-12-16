'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Calendar,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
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

interface ExperienceItem {
  id: number
  company: string
  position: string
  period: string
  description: string
  sort_order: number
  is_active: number
}

interface EducationItem {
  id: number
  institution: string
  degree: string
  period: string
  description?: string
  sort_order: number
  is_active: number
}

const emptyExpForm = {
  company: '',
  position: '',
  period: '',
  description: '',
}

const emptyEduForm = {
  institution: '',
  degree: '',
  period: '',
  description: '',
}

function ExperiencesContent() {
  const searchParams = useSearchParams()
  const [selectedTab, setSelectedTab] = useState<'experience' | 'education' | null>(null)
  const activeTab: 'experience' | 'education' =
    selectedTab ?? (searchParams.get('tab') === 'education' ? 'education' : 'experience')

  // Work Experience state
  const [experiences, setExperiences] = useState<ExperienceItem[]>([])
  const [loadingExp, setLoadingExp] = useState(true)
  const [editingExp, setEditingExp] = useState<ExperienceItem | null>(null)
  const [expFormOpen, setExpFormOpen] = useState(false)
  const [expForm, setExpForm] = useState(emptyExpForm)
  const [savingExp, setSavingExp] = useState(false)
  const [deleteExpId, setDeleteExpId] = useState<number | null>(null)

  // Education state
  const [educationList, setEducationList] = useState<EducationItem[]>([])
  const [loadingEdu, setLoadingEdu] = useState(true)
  const [editingEdu, setEditingEdu] = useState<EducationItem | null>(null)
  const [eduFormOpen, setEduFormOpen] = useState(false)
  const [eduForm, setEduForm] = useState(emptyEduForm)
  const [savingEdu, setSavingEdu] = useState(false)
  const [deleteEduId, setDeleteEduId] = useState<number | null>(null)

  const { move: moveExperience } = useReorder(
    'experiences',
    experiences,
    setExperiences,
    fetchExperiences
  )
  const { move: moveEducation } = useReorder(
    'education',
    educationList,
    setEducationList,
    fetchEducation
  )

  useEffect(() => {
    fetchExperiences()
    fetchEducation()
  }, [])

  async function fetchExperiences() {
    try {
      const res = await fetch('/api/experiences')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setExperiences(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load work experience')
    } finally {
      setLoadingExp(false)
    }
  }

  async function fetchEducation() {
    try {
      const res = await fetch('/api/education')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setEducationList(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load education records')
    } finally {
      setLoadingEdu(false)
    }
  }

  // Experience handlers
  function openCreateExp() {
    setEditingExp(null)
    setExpForm(emptyExpForm)
    setExpFormOpen(true)
  }

  function openEditExp(exp: ExperienceItem) {
    setEditingExp(exp)
    setExpForm({
      company: exp.company ?? '',
      position: exp.position ?? '',
      period: exp.period ?? '',
      description: exp.description ?? '',
    })
    setExpFormOpen(true)
  }

  function closeExpModal() {
    setEditingExp(null)
    setExpForm(emptyExpForm)
    setExpFormOpen(false)
  }

  async function handleExpSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSavingExp(true)
    try {
      const url = editingExp ? `/api/experiences/${editingExp.id}` : '/api/experiences'
      const method = editingExp ? 'PUT' : 'POST'
      const body = {
        company: expForm.company.trim(),
        position: expForm.position.trim(),
        position_id: expForm.position.trim(),
        period: expForm.period.trim(),
        description: expForm.description.trim(),
        description_id: expForm.description.trim(),
        sort_order: editingExp ? editingExp.sort_order : experiences.length,
        is_active: editingExp ? editingExp.is_active : 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      toast.success(editingExp ? 'Experience updated' : 'Experience added')
      closeExpModal()
      fetchExperiences()
    } catch {
      toast.error('Failed to save experience')
    } finally {
      setSavingExp(false)
    }
  }

  async function handleExpDelete() {
    if (!deleteExpId) return
    try {
      const res = await fetch(`/api/experiences/${deleteExpId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Experience deleted')
      fetchExperiences()
    } catch {
      toast.error('Failed to delete experience')
    } finally {
      setDeleteExpId(null)
    }
  }

  // Education handlers
  function openCreateEdu() {
    setEditingEdu(null)
    setEduForm(emptyEduForm)
    setEduFormOpen(true)
  }

  function openEditEdu(edu: EducationItem) {
    setEditingEdu(edu)
    setEduForm({
      institution: edu.institution ?? '',
      degree: edu.degree ?? '',
      period: edu.period ?? '',
      description: edu.description ?? '',
    })
    setEduFormOpen(true)
  }

  function closeEduModal() {
    setEditingEdu(null)
    setEduForm(emptyEduForm)
    setEduFormOpen(false)
  }

  async function handleEduSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSavingEdu(true)
    try {
      const url = editingEdu ? `/api/education/${editingEdu.id}` : '/api/education'
      const method = editingEdu ? 'PUT' : 'POST'
      const body = {
        institution: eduForm.institution.trim(),
        degree: eduForm.degree.trim(),
        degree_id: eduForm.degree.trim(),
        period: eduForm.period.trim(),
        description: eduForm.description.trim(),
        description_id: eduForm.description.trim(),
        sort_order: editingEdu ? editingEdu.sort_order : educationList.length,
        is_active: editingEdu ? editingEdu.is_active : 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      toast.success(editingEdu ? 'Education updated' : 'Education added')
      closeEduModal()
      fetchEducation()
    } catch {
      toast.error('Failed to save education record')
    } finally {
      setSavingEdu(false)
    }
  }

  async function handleEduDelete() {
    if (!deleteEduId) return
    try {
      const res = await fetch(`/api/education/${deleteEduId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Education deleted')
      fetchEducation()
    } catch {
      toast.error('Failed to delete education record')
    } finally {
      setDeleteEduId(null)
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Experience & Education"
          description="Manage the career roles and academic timeline shown on your About page."
          actions={
            activeTab === 'experience' ? (
              <Button onClick={openCreateExp}>
                <Plus className="mr-2 h-4 w-4" strokeWidth={1.6} />
                Add Experience
              </Button>
            ) : (
              <Button onClick={openCreateEdu}>
                <Plus className="mr-2 h-4 w-4" strokeWidth={1.6} />
                Add Education
              </Button>
            )
          }
        />

        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (value === 'experience' || value === 'education') {
              setSelectedTab(value)
            }
          }}
          className="space-y-6"
        >
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="experience" className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" strokeWidth={1.5} />
              <span>Work Experience ({experiences.length})</span>
            </TabsTrigger>
            <TabsTrigger value="education" className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4" strokeWidth={1.5} />
              <span>Education ({educationList.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* Work Experience Tab */}
          <TabsContent value="experience" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Work Experience</CardTitle>
                <CardDescription>
                  Ordered top-to-bottom on your About timeline ({experiences.length} entries)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingExp ? (
                  <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
                ) : experiences.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                    <Briefcase className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                    <p className="text-sm font-medium text-foreground">No work experience yet</p>
                    <p className="text-sm text-muted-foreground">
                      Add your roles and internships to populate the About timeline.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {experiences.map((exp, index) => (
                      <li
                        key={exp.id}
                        className="flex flex-wrap items-start justify-between gap-4 py-4 transition-colors hover:bg-sidebar/50 px-2 -mx-2 rounded-[10px]"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-headline-sm text-foreground">{exp.position}</h3>
                            {exp.period && (
                              <Badge variant="secondary" className="tabular-nums font-normal">
                                <Calendar className="h-3 w-3" strokeWidth={1.5} />
                                {exp.period}
                              </Badge>
                            )}
                          </div>
                          <p className="text-body-sm font-medium text-muted-foreground">
                            {exp.company}
                          </p>
                          {exp.description && (
                            <p className="max-w-3xl whitespace-pre-line text-body-md text-muted-foreground">
                              {exp.description}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveExperience(index, -1)}
                            disabled={index === 0}
                            title="Move up"
                            aria-label="Move experience up"
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveExperience(index, 1)}
                            disabled={index === experiences.length - 1}
                            title="Move down"
                            aria-label="Move experience down"
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => openEditExp(exp)}
                            title="Edit"
                            aria-label="Edit experience"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px] text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteExpId(exp.id)}
                            title="Delete"
                            aria-label="Delete experience"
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

          {/* Education Tab */}
          <TabsContent value="education" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Education</CardTitle>
                <CardDescription>
                  Academic degrees and programs rendered alongside your career timeline (
                  {educationList.length} entries)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingEdu ? (
                  <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
                ) : educationList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                    <GraduationCap className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                    <p className="text-sm font-medium text-foreground">No education records yet</p>
                    <p className="text-sm text-muted-foreground">
                      Add your degree or academic program to display on the About page.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {educationList.map((edu, index) => (
                      <li
                        key={edu.id}
                        className="flex flex-wrap items-start justify-between gap-4 py-4 transition-colors hover:bg-sidebar/50 px-2 -mx-2 rounded-[10px]"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-headline-sm text-foreground">{edu.degree}</h3>
                            {edu.period && (
                              <Badge variant="secondary" className="tabular-nums font-normal">
                                <Calendar className="h-3 w-3" strokeWidth={1.5} />
                                {edu.period}
                              </Badge>
                            )}
                          </div>
                          <p className="text-body-sm font-medium text-muted-foreground">
                            {edu.institution}
                          </p>
                          {edu.description && (
                            <p className="max-w-3xl whitespace-pre-line text-body-md text-muted-foreground">
                              {edu.description}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveEducation(index, -1)}
                            disabled={index === 0}
                            title="Move up"
                            aria-label="Move education up"
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => moveEducation(index, 1)}
                            disabled={index === educationList.length - 1}
                            title="Move down"
                            aria-label="Move education down"
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px]"
                            onClick={() => openEditEdu(edu)}
                            title="Edit"
                            aria-label="Edit education"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-[8px] text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteEduId(edu.id)}
                            title="Delete"
                            aria-label="Delete education"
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

        {/* Experience Modal */}
        <FormModal
          open={expFormOpen}
          onOpenChange={(open) => (open ? setExpFormOpen(true) : closeExpModal())}
          title={editingExp ? 'Edit Work Experience' : 'Add Work Experience'}
          description="Displayed directly in your About page career timeline."
          footer={
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={closeExpModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="experience-form"
                className="flex-1"
                disabled={savingExp}
              >
                {savingExp
                  ? 'Saving...'
                  : editingExp
                    ? 'Update Experience'
                    : 'Add Experience'}
              </Button>
            </div>
          }
        >
          <form id="experience-form" onSubmit={handleExpSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="exp-company">Company *</Label>
              <Input
                id="exp-company"
                placeholder="e.g. PT. Industri Kereta Api (Persero)"
                value={expForm.company}
                onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exp-position">Role / Position *</Label>
              <Input
                id="exp-position"
                placeholder="e.g. Junior Software Developer"
                value={expForm.position}
                onChange={(e) => setExpForm({ ...expForm, position: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exp-period">Period</Label>
              <Input
                id="exp-period"
                placeholder="e.g. 2024 - Present"
                value={expForm.period}
                onChange={(e) => setExpForm({ ...expForm, period: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exp-description">Highlights / Detail</Label>
              <Textarea
                id="exp-description"
                placeholder="Concise summary of key responsibilities, shipped systems, and outcomes..."
                value={expForm.description}
                onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                rows={4}
              />
            </div>
          </form>
        </FormModal>

        {/* Education Modal */}
        <FormModal
          open={eduFormOpen}
          onOpenChange={(open) => (open ? setEduFormOpen(true) : closeEduModal())}
          title={editingEdu ? 'Edit Education' : 'Add Education'}
          description="Displayed directly in your About page education timeline."
          footer={
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={closeEduModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="education-form"
                className="flex-1"
                disabled={savingEdu}
              >
                {savingEdu ? 'Saving...' : editingEdu ? 'Update Education' : 'Add Education'}
              </Button>
            </div>
          }
        >
          <form id="education-form" onSubmit={handleEduSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edu-institution">Institution *</Label>
              <Input
                id="edu-institution"
                placeholder="e.g. Electronic Engineering Polytechnic Institute of Surabaya"
                value={eduForm.institution}
                onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edu-degree">Degree / Program *</Label>
              <Input
                id="edu-degree"
                placeholder="e.g. Bachelor of Applied Informatics Engineering"
                value={eduForm.degree}
                onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edu-period">Period</Label>
              <Input
                id="edu-period"
                placeholder="e.g. 2021 - 2025"
                value={eduForm.period}
                onChange={(e) => setEduForm({ ...eduForm, period: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edu-description">Detail / Highlights</Label>
              <Textarea
                id="edu-description"
                placeholder="Key coursework, thesis focus, GPA, or notable honors..."
                value={eduForm.description}
                onChange={(e) => setEduForm({ ...eduForm, description: e.target.value })}
                rows={4}
              />
            </div>
          </form>
        </FormModal>

        {/* Delete Experience Dialog */}
        <AlertDialog open={deleteExpId !== null} onOpenChange={() => setDeleteExpId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Work Experience</AlertDialogTitle>
              <AlertDialogDescription>
                Remove this role from your timeline? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleExpDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Education Dialog */}
        <AlertDialog open={deleteEduId !== null} onOpenChange={() => setDeleteEduId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Education</AlertDialogTitle>
              <AlertDialogDescription>
                Remove this academic record from your timeline? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleEduDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminShell>
  )
}

export default function ExperiencesPage() {
  return (
    <Suspense fallback={null}>
      <ExperiencesContent />
    </Suspense>
  )
}
