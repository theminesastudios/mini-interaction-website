import * as React from 'react'
import { cn } from '../lib/utils'

/**
 * Devin's app chrome — the top-level frame measured from production:
 * the 52px icon rail on the left edge, an optional sidebar panel next to it
 * (the Sessions list), and the main content surface filling the rest.
 */
function AppShell({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex h-dvh w-full overflow-hidden bg-bg-page text-text-primary', className)} {...props} />
  )
}

function AppShellRail({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex h-full shrink-0 flex-col', className)} {...props} />
}

function AppShellSidebar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex h-full w-[320px] shrink-0 flex-col border-r border-border-secondary', className)} {...props} />
}

function AppShellMain({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <main id="main-content" className={cn('flex min-w-0 flex-1 flex-col overflow-hidden bg-bg-page', className)} {...props} />
}

export { AppShell, AppShellRail, AppShellSidebar, AppShellMain }
