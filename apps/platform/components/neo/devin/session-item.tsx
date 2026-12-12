import * as React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  CloudIcon,
  SlackIcon,
  ComputerIcon,
  GitPullRequestIcon,
} from '@hugeicons/core-free-icons'
import { cn } from '../lib/utils'

export interface SessionItemProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string
  /** e.g. "Working", "59 minutes ago" */
  status?: string
  prCount?: number
  commentCount?: number
  hasSlack?: boolean
  hasMachine?: boolean
  active?: boolean
}

/**
 * One row of Devin's Sessions sidebar: 10px radius, 13px title, 12px muted
 * metadata row with machine status, PR/comment counts, Slack and desktop
 * indicators. Hover uses the tint-secondary fill.
 */
const SessionItem = React.forwardRef<HTMLDivElement, SessionItemProps>(
  (
    { title, status, prCount, commentCount, hasSlack, hasMachine, active, className, ...props },
    ref
  ) => (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      className={cn(
        'group cursor-default rounded-[10px] px-2 py-1.5 transition-colors hover:bg-tint-secondary',
        active && 'bg-tint-secondary',
        className
      )}
      {...props}
    >
      <div className="truncate text-13 leading-snug text-text-primary">{title}</div>
      <div className="mt-0.5 flex items-center gap-1 text-sm text-text-secondary">
        <HugeiconsIcon icon={CloudIcon} size={14} strokeWidth={1.5} className="shrink-0" />
        {status && <span className="truncate">{status}</span>}
        {prCount !== undefined && prCount > 0 && (
          <>
            <span className="opacity-40">·</span>
            <HugeiconsIcon icon={GitPullRequestIcon} size={13} strokeWidth={1.5} className="text-text-purple" />
            <span className="text-text-purple">{prCount}</span>
          </>
        )}
        {commentCount !== undefined && commentCount > 0 && (
          <>
            <span className="opacity-40">·</span>
            <span className="text-text-red">{commentCount}</span>
          </>
        )}
        {hasSlack && (
          <>
            <span className="opacity-40">·</span>
            <HugeiconsIcon icon={SlackIcon} size={13} strokeWidth={1.5} />
          </>
        )}
        {hasMachine && (
          <>
            <span className="opacity-40">·</span>
            <HugeiconsIcon icon={ComputerIcon} size={13} strokeWidth={1.5} />
          </>
        )}
      </div>
    </div>
  )
)
SessionItem.displayName = 'SessionItem'

export { SessionItem }
