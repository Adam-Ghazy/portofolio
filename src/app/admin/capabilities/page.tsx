'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Clock,
  Cpu,
  GitBranch,
  Layers,
  Pencil,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
  Workflow,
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
import type { ProcessStep, Service } from '@/types/admin'

const SERVICE_THEMES = [
  { value: 'mobile', label: 'Mobile (App Screens)' },
  { value: 'frontend', label: 'Frontend (Web UI)' },
  { value: 'backend', label: 'Backend (API & DB)' },
  { value: 'performance', label: 'Performance (Speed & Scale)' },
] as const

const PROCESS_THEMES = [
  { value: 'architecture', label: 'Architecture (System Blueprint)' },
  { value: 'build', label: 'Build (Active Sprint)' },
  { value: 'qa', label: 'QA (Testing & Profiling)' },
  { value: 'deploy', label: 'Deploy (Release & Monitor)' },
] as const

interface ServiceFormState {
  title: string
  description: string
  timeline: string
  visual_theme: string
}

const emptyServiceForm: ServiceFormState = {
  title: '',
  description: '',
  timeline: '',
  visual_theme: 'mobile',
}

interface ProcessFormState {
  num: string
  phase: string
  trigger_label: string
  title: string
  description: string
  align: 'left' | 'right'
  visual_theme: string
}

const emptyProcessForm: ProcessFormState = {
  num: '',
  phase: '',
  trigger_label: '',
  title: '',
  description: '',
  align: 'left',
  visual_theme: 'architecture',
}

function CapabilitiesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeTab: 'services' | 'process' =
    searchParams.get('tab') === 'process' ? 'process' : 'services'

  const [services, setServices] = useState<Service[]>([])
  const [steps, setSteps] = useState<ProcessStep[]>([])
  const [loading, setLoading] = useState(true)

  const { move: moveService, saving: reorderingServices } = useReorder(
    'services',
    services,
    setServices,
    fetchServices
  )
  const { move: moveStep, saving: reorderingSteps } = useReorder(
    'process_steps',
    steps,
    setSteps,
    fetchSteps
  )

  // Service modal state
  const [serviceModalOpen, setServiceModalOpen] = useState(false)
  const [editingService, setEditingService] = useState<Service | null>(null)
  const [serviceForm, setServiceForm] = useState<ServiceFormState>(emptyServiceForm)
  const [savingService, setSavingService] = useState(false)
  const [deleteServiceId, setDeleteServiceId] = useState<number | null>(null)

  // Process modal state
  const [stepModalOpen, setStepModalOpen] = useState(false)
  const [editingStep, setEditingStep] = useState<ProcessStep | null>(null)
  const [stepForm, setStepForm] = useState<ProcessFormState>(emptyProcessForm)
  const [savingStep, setSavingStep] = useState(false)
  const [deleteStepId, setDeleteStepId] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([fetchServices(), fetchSteps()]).finally(() => setLoading(false))
  }, [])

  function switchTab(next: 'services' | 'process') {
    const url = next === 'process' ? '/admin/capabilities?tab=process' : '/admin/capabilities'
    router.replace(url, { scroll: false })
  }

  async function fetchServices() {
    try {
      const res = await fetch('/api/services?all=1')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setServices(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load capabilities')
    }
  }

  async function fetchSteps() {
    try {
      const res = await fetch('/api/process?all=1')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setSteps(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Failed to load workflow steps')
    }
  }

  // Service handlers
  function openCreateService() {
    setEditingService(null)
    setServiceForm(emptyServiceForm)
    setServiceModalOpen(true)
  }

  function openEditService(item: Service) {
    setEditingService(item)
    setServiceForm({
      title: item.title ?? '',
      description: item.description ?? '',
      timeline: item.timeline ?? '',
      visual_theme: item.visual_theme || 'mobile',
    })
    setServiceModalOpen(true)
  }

  function closeServiceModal() {
    setEditingService(null)
    setServiceForm(emptyServiceForm)
    setServiceModalOpen(false)
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault()
    if (!serviceForm.title.trim()) {
      toast.error('Capability title is required')
      return
    }

    setSavingService(true)
    try {
      const url = editingService ? `/api/services/${editingService.id}` : '/api/services'
      const method = editingService ? 'PUT' : 'POST'
      const body = {
        title: serviceForm.title.trim(),
        description: serviceForm.description.trim(),
        timeline: serviceForm.timeline.trim(),
        visual_theme: serviceForm.visual_theme || 'mobile',
        sort_order: editingService ? editingService.sort_order : services.length,
        is_active: editingService ? editingService.is_active : 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save capability')
      }

      toast.success(editingService ? 'Capability updated' : 'Capability created')
      closeServiceModal()
      fetchServices()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save capability')
    } finally {
      setSavingService(false)
    }
  }

  async function handleDeleteService() {
    if (!deleteServiceId) return
    try {
      const res = await fetch(`/api/services/${deleteServiceId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Capability deleted')
      fetchServices()
    } catch {
      toast.error('Failed to delete capability')
    } finally {
      setDeleteServiceId(null)
    }
  }

  // Process step handlers
  function openCreateStep() {
    const nextNum = String(steps.length + 1).padStart(2, '0')
    const defaultAlign: 'left' | 'right' = steps.length % 2 === 0 ? 'left' : 'right'
    setEditingStep(null)
    setStepForm({
      ...emptyProcessForm,
      num: nextNum,
      align: defaultAlign,
    })
    setStepModalOpen(true)
  }

  function openEditStep(step: ProcessStep) {
    setEditingStep(step)
    setStepForm({
      num: step.num ?? '',
      phase: step.phase ?? '',
      trigger_label: step.trigger_label ?? '',
      title: step.title ?? '',
      description: step.description ?? '',
      align: step.align === 'right' ? 'right' : 'left',
      visual_theme: step.visual_theme || 'architecture',
    })
    setStepModalOpen(true)
  }

  function closeStepModal() {
    setEditingStep(null)
    setStepForm(emptyProcessForm)
    setStepModalOpen(false)
  }

  async function handleSaveStep(e: React.FormEvent) {
    e.preventDefault()
    if (!stepForm.title.trim() || !stepForm.phase.trim()) {
      toast.error('Title and phase label are required')
      return
    }

    setSavingStep(true)
    try {
      const url = editingStep ? `/api/process/${editingStep.id}` : '/api/process'
      const method = editingStep ? 'PUT' : 'POST'
      const body = {
        num: stepForm.num.trim() || String(steps.length + 1).padStart(2, '0'),
        phase: stepForm.phase.trim().toUpperCase(),
        trigger_label: stepForm.trigger_label.trim(),
        title: stepForm.title.trim(),
        description: stepForm.description.trim(),
        align: stepForm.align === 'right' ? 'right' : 'left',
        visual_theme: stepForm.visual_theme || 'architecture',
        sort_order: editingStep ? editingStep.sort_order : steps.length,
        is_active: editingStep ? editingStep.is_active : 1,
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save workflow step')
      }

      toast.success(editingStep ? 'Workflow step updated' : 'Workflow step created')
      closeStepModal()
      fetchSteps()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save workflow step')
    } finally {
      setSavingStep(false)
    }
  }

  async function handleDeleteStep() {
    if (!deleteStepId) return
    try {
      const res = await fetch(`/api/process/${deleteStepId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Workflow step deleted')
      fetchSteps()
    } catch {
      toast.error('Failed to delete workflow step')
    } finally {
      setDeleteStepId(null)
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <AdminPageHeader
        title="Areas of Focus & Archive"
        description="Manage Areas of Focus cards rendered on /about#skills. Workflow steps are archived and no longer displayed on Home."
        actions={
          activeTab === 'services' ? (
            <Button onClick={openCreateService}>
              <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
              Add Capability
            </Button>
          ) : (
            <Button onClick={openCreateStep}>
              <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
              Add Workflow Step
            </Button>
          )
        }
      />

      {/* Segmented Tab Switcher */}
      <div
        role="tablist"
        aria-label="Capabilities and workflow tabs"
        className="inline-flex rounded-[12px] border border-border bg-sidebar p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'services'}
          onClick={() => switchTab('services')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-[9px] px-4 py-2 text-[13.5px] font-medium transition-colors ${
            activeTab === 'services'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Layers className="h-4 w-4" strokeWidth={1.6} />
          <span>Capabilities</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              activeTab === 'services'
                ? 'bg-muted text-foreground'
                : 'bg-background/70 text-muted-foreground'
            }`}
          >
            {services.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'process'}
          onClick={() => switchTab('process')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-[9px] px-4 py-2 text-[13.5px] font-medium transition-colors ${
            activeTab === 'process'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Workflow className="h-4 w-4" strokeWidth={1.6} />
          <span>Workflow Steps</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              activeTab === 'process'
                ? 'bg-muted text-foreground'
                : 'bg-background/70 text-muted-foreground'
            }`}
          >
            {steps.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Capabilities */}
      {activeTab === 'services' && (
        <>
          {loading ? (
            <Card className="rounded-[14px] border border-border bg-card">
              <CardContent className="py-14 text-center text-body-md text-muted-foreground">
                Loading capabilities...
              </CardContent>
            </Card>
          ) : services.length === 0 ? (
            <Card className="rounded-[14px] border border-border bg-card">
              <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-muted text-muted-foreground">
                  <Smartphone className="h-6 w-6" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="text-[15px] font-semibold text-foreground">No capabilities yet</p>
                  <p className="mt-1 text-body-md text-muted-foreground">
                    Add your first service card for the Home page capabilities grid.
                  </p>
                </div>
                <Button onClick={openCreateService} size="sm" className="mt-1">
                  <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
                  Add Capability
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {services.map((svc, index) => (
                <Card
                  key={svc.id}
                  className="rounded-[14px] border border-border bg-card transition-colors hover:border-border-strong"
                >
                  <CardContent className="flex items-start justify-between gap-4 p-5">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-border bg-sidebar text-foreground">
                        <Cpu className="h-5 w-5" strokeWidth={1.5} />
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[16px] font-semibold text-foreground">{svc.title}</h3>
                          {svc.timeline && (
                            <Badge variant="active">
                              <Clock className="h-3 w-3" strokeWidth={1.7} />
                              {svc.timeline}
                            </Badge>
                          )}
                          <Badge variant="secondary" className="capitalize">
                            <Sparkles className="h-3 w-3" strokeWidth={1.6} />
                            {svc.visual_theme || 'mobile'}
                          </Badge>
                        </div>
                        {svc.description && (
                          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                            {svc.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => moveService(index, -1)}
                        disabled={index === 0 || reorderingServices}
                        title="Move up"
                        aria-label="Move capability up"
                      >
                        <ArrowUp className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => moveService(index, 1)}
                        disabled={index === services.length - 1 || reorderingServices}
                        title="Move down"
                        aria-label="Move capability down"
                      >
                        <ArrowDown className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => openEditService(svc)}
                        title="Edit capability"
                        aria-label="Edit capability"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px] text-destructive hover:text-destructive"
                        onClick={() => setDeleteServiceId(svc.id ?? null)}
                        title="Delete capability"
                        aria-label="Delete capability"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Tab 2: Workflow Steps */}
      {activeTab === 'process' && (
        <>
          {loading ? (
            <Card className="rounded-[14px] border border-border bg-card">
              <CardContent className="py-14 text-center text-body-md text-muted-foreground">
                Loading workflow steps...
              </CardContent>
            </Card>
          ) : steps.length === 0 ? (
            <Card className="rounded-[14px] border border-border bg-card">
              <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-muted text-muted-foreground">
                  <GitBranch className="h-6 w-6" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="text-[15px] font-semibold text-foreground">
                    No workflow steps yet
                  </p>
                  <p className="mt-1 text-body-md text-muted-foreground">
                    Add steps for the Engineering Workflow pipeline on the Home page.
                  </p>
                </div>
                <Button onClick={openCreateStep} size="sm" className="mt-1">
                  <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} />
                  Add Workflow Step
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {steps.map((step, index) => (
                <Card
                  key={step.id}
                  className="rounded-[14px] border border-border bg-card transition-colors hover:border-border-strong"
                >
                  <CardContent className="flex items-start justify-between gap-4 p-5">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-border bg-sidebar font-mono text-[14px] font-semibold text-foreground">
                        {step.num || String(index + 1).padStart(2, '0')}
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary" className="font-mono uppercase">
                            {step.phase}
                          </Badge>
                          {step.trigger_label && (
                            <Badge variant="active">{step.trigger_label}</Badge>
                          )}
                          <Badge variant="outline" className="capitalize">
                            {step.align === 'right' ? (
                              <AlignRight className="h-3 w-3" strokeWidth={1.6} />
                            ) : (
                              <AlignLeft className="h-3 w-3" strokeWidth={1.6} />
                            )}
                            {step.align === 'right' ? 'Right' : 'Left'}
                          </Badge>
                          <Badge variant="outline" className="capitalize">
                            {step.visual_theme || 'architecture'}
                          </Badge>
                        </div>

                        <h3 className="text-[16px] font-semibold text-foreground">{step.title}</h3>

                        {step.description && (
                          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                            {step.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => moveStep(index, -1)}
                        disabled={index === 0 || reorderingSteps}
                        title="Move up"
                        aria-label="Move workflow step up"
                      >
                        <ArrowUp className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => moveStep(index, 1)}
                        disabled={index === steps.length - 1 || reorderingSteps}
                        title="Move down"
                        aria-label="Move workflow step down"
                      >
                        <ArrowDown className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px]"
                        onClick={() => openEditStep(step)}
                        title="Edit workflow step"
                        aria-label="Edit workflow step"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-[8px] text-destructive hover:text-destructive"
                        onClick={() => setDeleteStepId(step.id ?? null)}
                        title="Delete workflow step"
                        aria-label="Delete workflow step"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Service Form Modal */}
      <FormModal
        open={serviceModalOpen}
        onOpenChange={(open) => {
          if (open) {
            setServiceModalOpen(true)
          } else {
            closeServiceModal()
          }
        }}
        title={editingService ? 'Edit Capability' : 'Add Capability'}
        description="Configure an Areas of Focus card shown on /about#skills."
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={closeServiceModal}
              disabled={savingService}
            >
              Cancel
            </Button>
            <Button type="submit" form="service-form" disabled={savingService}>
              {savingService ? 'Saving...' : editingService ? 'Save Changes' : 'Create Capability'}
            </Button>
          </div>
        }
      >
        <form id="service-form" onSubmit={handleSaveService} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="svc-title">Title *</Label>
            <Input
              id="svc-title"
              placeholder="e.g. Cross-Platform Mobile Apps"
              value={serviceForm.title}
              onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="svc-desc">Description</Label>
            <Textarea
              id="svc-desc"
              rows={3}
              placeholder="Explain deliverables, architecture focus, and production guarantees..."
              value={serviceForm.description}
              onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="svc-timeline">Focus Stack Badge</Label>
              <Input
                id="svc-timeline"
                placeholder="e.g. Flutter, Dart, Android"
                value={serviceForm.timeline}
                onChange={(e) => setServiceForm({ ...serviceForm, timeline: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-theme">Card Artwork Theme</Label>
              <Select
                value={serviceForm.visual_theme}
                onValueChange={(value) => setServiceForm({ ...serviceForm, visual_theme: value })}
              >
                <SelectTrigger id="svc-theme">
                  <SelectValue placeholder="Select theme" />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_THEMES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </form>
      </FormModal>

      {/* Workflow Step Form Modal */}
      <FormModal
        open={stepModalOpen}
        onOpenChange={(open) => {
          if (open) {
            setStepModalOpen(true)
          } else {
            closeStepModal()
          }
        }}
        title={editingStep ? 'Edit Workflow Step' : 'Add Workflow Step'}
        description="Archived workflow record (not rendered on the public Home page)."
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={closeStepModal} disabled={savingStep}>
              Cancel
            </Button>
            <Button type="submit" form="step-form" disabled={savingStep}>
              {savingStep ? 'Saving...' : editingStep ? 'Save Changes' : 'Create Step'}
            </Button>
          </div>
        }
      >
        <form id="step-form" onSubmit={handleSaveStep} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="step-num">Step Number</Label>
              <Input
                id="step-num"
                placeholder="01"
                value={stepForm.num}
                onChange={(e) => setStepForm({ ...stepForm, num: e.target.value })}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="step-phase">Phase Label *</Label>
              <Input
                id="step-phase"
                placeholder="ARCHITECTURE"
                value={stepForm.phase}
                onChange={(e) => setStepForm({ ...stepForm, phase: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="step-trigger">Pipeline Noodle Trigger</Label>
            <Input
              id="step-trigger"
              placeholder="Design spec"
              value={stepForm.trigger_label}
              onChange={(e) => setStepForm({ ...stepForm, trigger_label: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="step-title">Title *</Label>
            <Input
              id="step-title"
              placeholder="e.g. Data model and API contracts first"
              value={stepForm.title}
              onChange={(e) => setStepForm({ ...stepForm, title: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="step-desc">Description</Label>
            <Textarea
              id="step-desc"
              rows={3}
              placeholder="Describe what happens during this engineering phase..."
              value={stepForm.description}
              onChange={(e) => setStepForm({ ...stepForm, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="step-align">Card Alignment</Label>
              <Select
                value={stepForm.align}
                onValueChange={(value) =>
                  setStepForm({ ...stepForm, align: value === 'right' ? 'right' : 'left' })
                }
              >
                <SelectTrigger id="step-align">
                  <SelectValue placeholder="Select alignment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Left</SelectItem>
                  <SelectItem value="right">Right</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="step-theme">Artwork Theme</Label>
              <Select
                value={stepForm.visual_theme}
                onValueChange={(value) => setStepForm({ ...stepForm, visual_theme: value })}
              >
                <SelectTrigger id="step-theme">
                  <SelectValue placeholder="Select artwork theme" />
                </SelectTrigger>
                <SelectContent>
                  {PROCESS_THEMES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </form>
      </FormModal>

      {/* Delete Capability Confirm */}
      <AlertDialog
        open={deleteServiceId !== null}
        onOpenChange={(open) => !open && setDeleteServiceId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Capability</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this capability card? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDeleteService}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Workflow Step Confirm */}
      <AlertDialog
        open={deleteStepId !== null}
        onOpenChange={(open) => !open && setDeleteStepId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Workflow Step</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this workflow step? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDeleteStep}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default function CapabilitiesPage() {
  return (
    <AdminShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1400px] py-12 text-center text-body-md text-muted-foreground">
            Loading capabilities...
          </div>
        }
      >
        <CapabilitiesContent />
      </Suspense>
    </AdminShell>
  )
}
