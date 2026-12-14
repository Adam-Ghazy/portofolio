'use client'

import { useRouter } from 'next/navigation'
import { ExternalLink, LogOut } from 'lucide-react'

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { adminNavigation } from './app-sidebar'

/**
 * Cmd/Ctrl+K palette: navigates every CMS module + quick actions.
 */
export function CommandPalette({
  open,
  onOpenChange,
  onLogout,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLogout: () => void
}) {
  const router = useRouter()

  const go = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Jump to a CMS page or command..." />
      <CommandList>
        <CommandEmpty>No matching pages or commands.</CommandEmpty>
        {adminNavigation.map((section) => (
          <CommandGroup key={section.label} heading={section.label}>
            {section.items.map((item) => (
              <CommandItem
                key={item.href}
                value={`${item.name} ${section.label} ${item.keywords ?? ''}`}
                onSelect={() => go(item.href)}
              >
                <item.icon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                {item.name}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        <CommandSeparator />
        <CommandGroup heading="Quick Actions">
          <CommandItem
            value="view live site open public portfolio preview"
            onSelect={() => {
              onOpenChange(false)
              window.open('/', '_blank', 'noopener,noreferrer')
            }}
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            View Live Site
          </CommandItem>
          <CommandItem
            value="log out sign out exit admin"
            onSelect={() => {
              onOpenChange(false)
              onLogout()
            }}
          >
            <LogOut className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            Log out
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
