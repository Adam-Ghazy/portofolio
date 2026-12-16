'use client'

import { useEffect, useState } from 'react'
import { KeyRound, Link2, Save, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface SettingsFormState {
  brand_name: string
  hero_roles: string
  email: string
  location: string
  github: string
  linkedin: string
}

const emptySettings: SettingsFormState = {
  brand_name: '',
  hero_roles: '',
  email: '',
  location: '',
  github: '',
  linkedin: '',
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [formData, setFormData] = useState<SettingsFormState>(emptySettings)

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => {
        if (!r.ok) throw new Error()
        return r.json()
      })
      .then((data: Record<string, string>) => {
        setFormData({
          brand_name: data.brand_name ?? '',
          hero_roles: data.hero_roles ?? '',
          email: data.email ?? '',
          location: data.location ?? '',
          github: data.github ?? '',
          linkedin: data.linkedin ?? '',
        })
      })
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false))
  }, [])

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload: SettingsFormState = {
        brand_name: formData.brand_name.trim(),
        hero_roles: formData.hero_roles,
        email: formData.email.trim(),
        location: formData.location.trim(),
        github: formData.github.trim(),
        linkedin: formData.linkedin.trim(),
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

  async function handlePasswordChange(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const currentPassword = (form.elements.namedItem('current_password') as HTMLInputElement).value
    const newPassword = (form.elements.namedItem('new_password') as HTMLInputElement).value
    const confirmPassword = (form.elements.namedItem('confirm_password') as HTMLInputElement).value

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setChangingPassword(true)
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
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to change password')
      }
    } catch {
      toast.error('Failed to change password')
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Settings"
          description="Global brand identity, contact links, and admin account security."
          actions={
            <Button type="submit" form="portfolio-settings-form" disabled={loading || saving}>
              <Save className="mr-2 h-4 w-4" strokeWidth={1.6} />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          }
        />

        <div className="grid gap-6 xl:grid-cols-12">
          {/* Left column: Brand & Hero Identity + Contact & Social Links */}
          <form
            id="portfolio-settings-form"
            onSubmit={handleSaveSettings}
            className="space-y-6 xl:col-span-7"
          >
            {/* Card 1: Brand & Hero Identity */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                  <CardTitle>Brand &amp; Hero Identity</CardTitle>
                </div>
                <CardDescription>
                  Controls the navigation wordmark and rotating roles in your Hero section
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <p className="py-6 text-center text-body-md text-muted-foreground">Loading...</p>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="brand_name">Brand Wordmark</Label>
                      <Input
                        id="brand_name"
                        placeholder="Adam."
                        value={formData.brand_name}
                        onChange={(e) => setFormData({ ...formData, brand_name: e.target.value })}
                      />
                      <p className="text-label-sm text-muted-foreground">
                        Shown in the Top Floating Navigation Header across all pages.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="hero_roles">Hero Rotating Roles</Label>
                      <Textarea
                        id="hero_roles"
                        placeholder={'Full-Stack Developer\nMobile Engineer\nUI Systems Builder'}
                        value={formData.hero_roles}
                        onChange={(e) => setFormData({ ...formData, hero_roles: e.target.value })}
                        rows={4}
                      />
                      <p className="text-label-sm text-muted-foreground">
                        Enter one role per line for the Hero typewriter animation.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Card 2: Contact & Social Links */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                  <CardTitle>Contact &amp; Social Links</CardTitle>
                </div>
                <CardDescription>
                  Displayed in your Contact page and portfolio footer island
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <p className="py-6 text-center text-body-md text-muted-foreground">Loading...</p>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="you@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="location">Location</Label>
                        <Input
                          id="location"
                          placeholder="Madiun, Indonesia"
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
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
                    </div>

                    <div className="pt-2">
                      <Button type="submit" className="w-full sm:w-auto" disabled={saving}>
                        <Save className="mr-2 h-4 w-4" strokeWidth={1.6} />
                        {saving ? 'Saving...' : 'Save Settings'}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </form>

          {/* Right column: Card 3 Account Security */}
          <div className="xl:col-span-5">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                  <CardTitle>Account Security</CardTitle>
                </div>
                <CardDescription>Update your admin CMS login password</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current_password">Current Password</Label>
                    <Input
                      id="current_password"
                      name="current_password"
                      type="password"
                      autoComplete="current-password"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="new_password">New Password</Label>
                    <Input
                      id="new_password"
                      name="new_password"
                      type="password"
                      autoComplete="new-password"
                      minLength={12}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm_password">Confirm Password</Label>
                    <Input
                      id="confirm_password"
                      name="confirm_password"
                      type="password"
                      autoComplete="new-password"
                      minLength={12}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={changingPassword}>
                    {changingPassword ? 'Updating...' : 'Change Password'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}
