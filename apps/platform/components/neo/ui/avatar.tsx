import * as React from 'react'
import { cn } from '../lib/utils'

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string
  alt?: string
  /** Fallback content (initials or icon) when no image or while it loads */
  fallback?: React.ReactNode
  size?: 'xs' | 'sm' | 'md' | 'lg'
  /** square = rounded square like org/bot avatars, round = circle */
  shape?: 'square' | 'round'
}

const sizes = {
  xs: 'size-[18px] rounded-[3px] text-[9px]',
  sm: 'size-6 rounded-[4px] text-[10px]',
  md: 'size-9 rounded-[6px] text-13',
  lg: 'size-12 rounded-[8px] text-15',
}

/**
 * Devin's avatar — measured from production: org avatars are 18px squares
 * with a 3px radius, bot avatars 36px object-cover tiles. Falls back to
 * initials on a tint fill when no image is available.
 */
const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ src, alt = '', fallback, size = 'md', shape = 'square', className, ...props }, ref) => {
    const [error, setError] = React.useState(false)
    const showImg = src && !error
    return (
      <div
        ref={ref}
        className={cn(
          'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden bg-tint-secondary font-medium text-text-secondary',
          sizes[size],
          shape === 'round' && 'rounded-full',
          className
        )}
        {...props}
      >
        {showImg ? (
          <img
            src={src}
            alt={alt}
            onError={() => setError(true)}
            className="size-full object-cover"
          />
        ) : (
          fallback ?? alt.slice(0, 2).toUpperCase()
        )}
      </div>
    )
  }
)
Avatar.displayName = 'Avatar'

export { Avatar }
