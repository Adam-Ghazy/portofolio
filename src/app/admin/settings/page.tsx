'use client'

import { useEffect, useState } from 'react'
import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AutoTranslateButton, LangTabs } from '@/components/admin/lang-tabs'
import { toast } from 'sonner'

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeLangTab, setActiveLangTab] = useState<'id' | 'en'>('id')
  const [isTranslating, setIsTranslating] = useState(false)
  const [formData, setFormData] = useState({
    site_title: '',
    site_description: '',
    site_description_id: '',
    footer_tagline: '',
    footer_tagline_id: '',
    email: '',
    phone: '',
    linkedin: '',
    github: '',
    location: '',
  })

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then((data: Record<string, string>) => {
        setFormData({
          site_title: data.site_title ?? '',
          site_description: data.site_description ?? '',
          site_description_id: data.site_description_id ?? '',
          footer_tagline: data.footer_tagline ?? '',
          footer_tagline_id: data.footer_tagline_id ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          linkedin: data.linkedin ?? '',
          github: data.github ?? '',
          location: data.location ?? '',
        })
      })
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false))
  }, [])

  async function handleAutoTranslate() {
    setIsTranslating(true)
    try {
      const translateField = async (text?: string) => {
        if (!text || text.trim() === '') return ''
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, from: 'id', to: 'en' }),
        })
        if (!res.ok) return text
        const data = await res.json()
        return data.translatedText || text
      }

      const [enDesc, enTagline] = await Promise.all([
        formData.site_description_id ? translateField(formData.site_description_id) : Promise.resolve(formData.site_description),
        formData.footer_tagline_id ? translateField(formData.footer_tagline_id) : Promise.resolve(formData.footer_tagline),
      ])

      setFormData((prev) => ({
        ...prev,
        site_description: enDesc || prev.site_description,
        footer_tagline: enTagline || prev.footer_tagline,
      }))
      toast.success('Successfully translated Indonesian to English')
    } catch {
      toast.error('Failed to auto-translate')
    } finally {
      setIsTranslating(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...formData,
        site_description: formData.site_description || formData.site_description_id,
        site_description_id: formData.site_description_id || formData.site_description,
        footer_tagline: formData.footer_tagline || formData.footer_tagline_id,
        footer_tagline_id: formData.footer_tagline_id || formData.footer_tagline,
        email: formData.email,
        phone: formData.phone,
        linkedin: formData.linkedin,
        github: formData.github,
        location: formData.location,
      }

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error()
      toast.success('Settings saved')
    } catch {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault()
    const form = e.target as HTMLFormElement
    const currentPassword = (form.elements.namedItem('current_password') as HTMLInputElement).value
    const newPassword = (form.elements.namedItem('new_password') as HTMLInputElement).value
    const confirmPassword = (form.elements.namedItem('confirm_password') as HTMLInputElement).value

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })

      if (res.ok) {
        toast.success('Password changed successfully')
        form.reset()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to change password')
      }
    } catch {
      toast.error('Failed to change password')
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Settings"
          description="Global site metadata, social links, contact info, and admin security."
        />

        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>Site Information</CardTitle>
                  <CardDescription>Synced with your landing page footer and contact view</CardDescription>
                </div>
                <LangTabs value={activeLangTab} onChange={setActiveLangTab} />
              </div>
              <AutoTranslateButton
                onClick={handleAutoTranslate}
                busy={isTranslating}
                disabled={isTranslating || (!formData.site_description_id && !formData.footer_tagline_id)}
              />
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="py-8 text-center text-body-md text-muted-foreground">Loading...</p>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="site_title">Site Title</Label>
                    <Input
                      id="site_title"
                      value={formData.site_title}
                      onChange={(e) => setFormData({ ...formData, site_title: e.target.value })}
                    />
                  </div>

                  {activeLangTab === 'id' ? (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="site_description_id">Deskripsi Situs (ID)</Label>
                        <Textarea
                          id="site_description_id"
                          value={formData.site_description_id}
                          onChange={(e) => setFormData({ ...formData, site_description_id: e.target.value })}
                          rows={3}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="footer_tagline_id">Tagline Footer (ID)</Label>
                        <Input
                          id="footer_tagline_id"
                          placeholder="mengubah masalah menjadi solusi"
                          value={formData.footer_tagline_id}
                          onChange={(e) => setFormData({ ...formData, footer_tagline_id: e.target.value })}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="site_description">Site Description (EN)</Label>
                        <Textarea
                          id="site_description"
                          value={formData.site_description}
                          onChange={(e) => setFormData({ ...formData, site_description: e.target.value })}
                          rows={3}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="footer_tagline">Footer Tagline (EN)</Label>
                        <Input
                          id="footer_tagline"
                          placeholder="turning problems into solutions"
                          value={formData.footer_tagline}
                          onChange={(e) => setFormData({ ...formData, footer_tagline: e.target.value })}
                        />
                      </div>
                    </>
                  )}

                  <div className="space-y-3 rounded-[12px] border border-border bg-muted/25 p-4">
                    <p className="text-label-section uppercase text-muted-foreground">Contact &amp; Social Links</p>
                    <p className="text-label-md text-muted-foreground">Displayed in the dark footer island and on the Contact page.</p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="email">E-mail</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="you@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          placeholder="(+62) 8xx-xxxx-xxxx"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="github">GitHub URL</Label>
                        <Input
                          id="github"
                          type="url"
                          placeholder="https://github.com/username"
                          value={formData.github}
                          onChange={(e) => setFormData({ ...formData, github: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="linkedin">LinkedIn URL</Label>
                        <Input
                          id="linkedin"
                          type="url"
                          placeholder="https://www.linkedin.com/in/username"
                          value={formData.linkedin}
                          onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="location">Location</Label>
                        <Input
                          id="location"
                          placeholder="Madiun, Indonesia"
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Settings'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your admin password</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current_password">Current Password</Label>
                  <Input id="current_password" name="current_password" type="password" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new_password">New Password</Label>
                  <Input id="new_password" name="new_password" type="password" minLength={6} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm_password">Confirm Password</Label>
                  <Input id="confirm_password" name="confirm_password" type="password" minLength={6} required />
                </div>

                <Button type="submit" className="w-full">Change Password</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  )
}
