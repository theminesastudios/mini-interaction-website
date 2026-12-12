import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/utils'

/**
 * Buttons measured from Devin's UI: 13px text, 8px radius, hairline border
 * with an L1 shadow on raised variants. The neutral "ink" button flips
 * between near-black (light) and near-white (dark) like Devin's send button.
 */
const buttonVariants = cva(
  'inline-flex cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap text-13 font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:bg-tint-secondary disabled:text-text-disabled disabled:shadow-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        /** Accent-neutral ink — flips black/white across themes, like the send pill */
        default:
          'bg-bg-accent-neutral text-text-primary-inverse shadow-l1 hover:opacity-85',
        /** Raised white/dark card button with hairline border */
        outline:
          'border border-border-primary bg-bg-elevated text-text-primary shadow-l1 hover:bg-tint-tertiary',
        /** Filled wash button, e.g. "+ New session" */
        secondary: 'bg-tint-secondary text-text-primary hover:bg-tint-primary',
        /** Quiet toolbar-style button */
        ghost: 'text-text-secondary hover:bg-tint-secondary hover:text-text-primary',
        destructive: 'bg-destructive text-white shadow-l1 hover:opacity-85',
        accent: 'bg-accent-primary text-white shadow-l1 hover:opacity-85',
        link: 'text-text-blue underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-8 rounded-lg px-3',
        sm: 'h-7 rounded-md px-2 text-sm',
        lg: 'h-9 rounded-[10px] px-3.5 text-md',
        icon: 'size-7 rounded-lg',
        'icon-sm': 'size-6 rounded-md',
      },
      shape: {
        default: '',
        pill: 'rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      shape: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, shape, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, shape }), className)}
      {...props}
    />
  )
)
Button.displayName = 'Button'

export { Button, buttonVariants }
