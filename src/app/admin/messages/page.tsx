'use client'

import { useEffect, useState } from 'react'
import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { Mail, Reply, Trash2, Inbox } from 'lucide-react'
import { toast } from 'sonner'

interface ContactMessage {
  id: number
  name: string
  email: string
  subject?: string
  message: string
  created_at: string
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/contact')
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then((data) => {
        if (active) setMessages(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (active) toast.error('Failed to load messages')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/contact?id=${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Message deleted')
      setMessages((prev) => prev.filter((m) => m.id !== deleteId))
    } catch {
      toast.error('Failed to delete message')
    } finally {
      setDeleteId(null)
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-6">
        <AdminPageHeader
          title="Messages"
          description="Enquiries sent through the Contact form on your landing page."
          actions={
            <Badge variant={messages.length > 0 ? 'active' : 'secondary'}>
              {messages.length} {messages.length === 1 ? 'message' : 'messages'}
            </Badge>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Inbox</CardTitle>
            <CardDescription>Newest enquiries appear first</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
                <Inbox className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                <p className="text-sm font-medium text-foreground">No messages yet</p>
                <p className="text-sm text-muted-foreground">
                  Submissions from your landing page contact form will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {messages.map((msg) => (
                  <li key={msg.id} className="py-5 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-headline-sm font-semibold text-foreground">
                            {msg.name}
                          </span>
                          <a
                            href={`mailto:${msg.email}`}
                            className="inline-flex items-center gap-1 text-label-md text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Mail className="h-3.5 w-3.5" strokeWidth={1.5} />
                            {msg.email}
                          </a>
                          {msg.created_at && (
                            <span className="text-label-sm text-muted-foreground tabular-nums">
                              {new Date(msg.created_at).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          )}
                        </div>

                        {msg.subject && (
                          <p className="text-sm font-medium text-foreground">{msg.subject}</p>
                        )}

                        <p className="whitespace-pre-line text-body-md text-muted-foreground max-w-3xl">
                          {msg.message}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button variant="outline" size="sm" asChild>
                          <a
                            href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject || 'Portfolio Enquiry'}`)}`}
                          >
                            <Reply className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                            Reply
                          </a>
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 rounded-[8px] text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteId(msg.id)}
                          aria-label="Delete message"
                          title="Delete message"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Message</AlertDialogTitle>
              <AlertDialogDescription>
                Remove this enquiry from your inbox? This action cannot be undone.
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
