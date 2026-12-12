import * as React from 'react'
import { cn } from '../lib/utils'

/** Devin-styled textarea: 14px text, hairline border, 10px radius. */
const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[60px] w-full resize-none rounded-[10px] border border-border-primary bg-bg-elevated px-3 py-2 text-md text-text-primary shadow-l1 outline-none transition-colors placeholder:text-text-disabled focus-visible:border-accent-primary disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
)
Textarea.displayName = 'Textarea'

export { Textarea }
