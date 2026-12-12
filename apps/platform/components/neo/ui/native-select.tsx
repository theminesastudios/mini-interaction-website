import * as React from 'react'
import { cn } from '../lib/utils'

/** Styled native select — same frame as the Input component. */
const NativeSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-8 w-full cursor-pointer appearance-none rounded-lg border border-border-primary bg-bg-elevated px-2.5 text-13 text-text-primary shadow-l1 outline-none transition-colors hover:bg-tint-tertiary focus-visible:border-accent-primary disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
)
NativeSelect.displayName = 'NativeSelect'

export { NativeSelect }
