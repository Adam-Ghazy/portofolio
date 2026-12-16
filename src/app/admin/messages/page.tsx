'use client'

import { useEffect, useState } from 'react'
import { CheckCheck, Inbox, Mail, MailOpen, Reply, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { AdminPageHeader, AdminShell } from '@/components/admin/admin-shell'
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
import { cn } from '@/lib/utils'

interface ContactMessage {
  id: number
  name: string
  email: string
  subject?: string
  message: string
  is_read: number
  created_at: string
}

function notifyMessagesUpdated() {
  window.dispatchEvent(new Event('admin-messages-updated'))
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [markingAll, setMarkingAll] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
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

  const unreadCount = messages.filter((m) => !m.is_read).length

  async function handleToggleRead(msg: ContactMessage) {
    const nextIsRead = msg.is_read ? 0 : 1
    setTogglingId(msg.id)
    try {
      const res = await fetch('/api/contact', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: msg.id, is_read: nextIsRead }),
      })
      if (!res.ok) throw new Error()
      setMessages((prev) =>
        prev.map((item) => (item.id === msg.id ? { ...item, is_read: nextIsRead } : item))
      )
      notifyMessagesUpdated()
      toast.success(nextIsRead ? 'Marked as read' : 'Marked as unread')
    } catch {
      toast.error('Failed to update message status')
    } finally {
      setTogglingId(null)
    }
  }

  async function handleMarkAllRead() {
    if (unreadCount === 0) return
    setMarkingAll(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      })
      if (!res.ok) throw new Error()
      setMessages((prev) => prev.map((item) => ({ ...item, is_read: 1 })))
      notifyMessagesUpdated()
      toast.success('All messages marked as read')
    } catch {
      toast.error('Failed to mark all messages as read')
    } finally {
      setMarkingAll(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/contact?id=${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Message deleted')
      setMessages((prev) => prev.filter((m) => m.id !== deleteId))
      notifyMessagesUpdated()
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
          description="Enquiries sent through the Contact form on your portfolio."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {unreadCount > 0 ? (
                <Badge variant="active">{unreadCount} unread</Badge>
              ) : (
                <Badge variant="secondary">All read</Badge>
              )}
              <Badge variant="outline">
                {messages.length} {messages.length === 1 ? 'total' : 'total'}
              </Badge>
              {unreadCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMarkAllRead}
                  disabled={markingAll}
                >
                  <CheckCheck className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.6} />
                  {markingAll ? 'Updating...' : 'Mark all read'}
                </Button>
              )}
            </div>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Inbox</CardTitle>
            <CardDescription>
              Newest enquiries appear first · Unread items are highlighted
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="py-12 text-center text-body-md text-muted-foreground">Loading...</p>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
                <Inbox className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                <p className="text-sm font-medium text-foreground">No messages yet</p>
                <p className="text-sm text-muted-foreground">
                  Submissions from your portfolio contact form will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {messages.map((msg) => {
                  const isUnread = !msg.is_read
                  return (
                    <li
                      key={msg.id}
                      className={cn(
                        'py-5 transition-colors first:pt-2 last:pb-2',
                        isUnread && 'rounded-[10px] bg-status-active-bg/25 px-3 -mx-3'
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {isUnread && (
                              <span
                                aria-hidden
                                className="h-2 w-2 shrink-0 rounded-full bg-[#d6ff3f] ring-1 ring-[#0a0a0a]/30"
                              />
                            )}
                            <span
                              className={cn(
                                'text-headline-sm text-foreground',
                                isUnread ? 'font-semibold' : 'font-medium'
                              )}
                            >
                              {msg.name}
                            </span>
                            {isUnread && <Badge variant="active">Unread</Badge>}
                            <a
                              href={`mailto:${msg.email}`}
                              className="inline-flex items-center gap-1 text-label-md text-muted-foreground transition-colors hover:text-foreground"
                            >
                              <Mail className="h-3.5 w-3.5" strokeWidth={1.5} />
                              {msg.email}
                            </a>
                            {msg.created_at && (
                              <span className="text-label-sm tabular-nums text-muted-foreground">
                                {new Date(msg.created_at).toLocaleDateString('en-GB', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                            )}
                          </div>

                          {msg.subject && (
                            <p
                              className={cn(
                                'text-sm text-foreground',
                                isUnread ? 'font-semibold' : 'font-medium'
                              )}
                            >
                              {msg.subject}
                            </p>
                          )}

                          <p className="max-w-3xl whitespace-pre-line text-body-md text-muted-foreground">
                            {msg.message}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleRead(msg)}
                            disabled={togglingId === msg.id}
                            title={isUnread ? 'Mark as read' : 'Mark as unread'}
                          >
                            {isUnread ? (
                              <>
                                <MailOpen className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                                Mark read
                              </>
                            ) : (
                              <>
                                <Mail className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                                Mark unread
                              </>
                            )}
                          </Button>

                          <Button variant="outline" size="sm" asChild>
                            <a
                              href={`mailto:${msg.email}?subject=${encodeURIComponent(
                                `Re: ${msg.subject || 'Portfolio Enquiry'}`
                              )}`}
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
                  )
                })}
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
