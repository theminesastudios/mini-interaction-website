import * as React from 'react'
import { cn } from '../lib/utils'

export interface AppRailItem {
  key: string
  icon: React.ReactNode
  label: string
  onClick?: () => void
}

export interface AppRailProps extends React.HTMLAttributes<HTMLElement> {
  /** Top cluster items — navigation destinations like Home, Bots, Search */
  items: AppRailItem[]
  /** Items pinned to the bottom cluster, e.g. Help, Customizations, Settings */
  bottomItems?: AppRailItem[]
  /** Key of the active item — rendered in primary ink over a tint fill */
  activeKey?: string
  /** Scrollable middle content between the clusters, e.g. pinned items */
  children?: React.ReactNode
  /** Org/user avatar slot rendered at the very bottom */
  avatar?: React.ReactNode
}

const railItemClass = (active: boolean) =>
  cn(
    'inline-flex size-9 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-[10px] outline-none transition-colors',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-[18px]',
    active
      ? 'bg-tint-secondary text-text-primary'
      : 'bg-transparent text-text-secondary hover:bg-tint-secondary hover:text-text-primary'
  )

/**
 * Devin's app navigation rail — measured 1:1 from production: a 52px-wide
 * vertical strip (px-2, gap-0.5) of 36px rounded-[10px] icon slots with
 * 18px icons. Secondary ink brightens over a tint fill on hover; the active
 * destination holds the fill. A hairline divider separates the scrollable
 * middle section from the bottom cluster, and the org avatar anchors the end.
 */
function AppRail({ items, bottomItems = [], activeKey, avatar, children, className, ...props }: AppRailProps) {
  return (
    <nav
      className={cn('flex h-full min-h-0 w-[52px] shrink-0 flex-col items-center gap-0.5 px-2 pb-1 pt-1', className)}
      {...props}
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          aria-label={item.label}
          aria-current={item.key === activeKey ? 'page' : undefined}
          onClick={item.onClick}
          className={railItemClass(item.key === activeKey)}
        >
          {item.icon}
        </button>
      ))}

      {children && (
        <>
          <div className="-mx-2 flex shrink-0 justify-center self-stretch py-1.5">
            <hr className="w-5 border-t border-border-secondary" />
          </div>
          <div className="-mx-2 -my-1 flex min-h-0 flex-1 flex-col items-center gap-0.5 self-stretch overflow-y-auto px-2 py-1">
            {children}
          </div>
        </>
      )}

      {!children && <div className="min-h-0 flex-1" />}

      {(bottomItems.length > 0 || avatar) && (
        <div className="flex shrink-0 flex-col items-center gap-0.5">
          {bottomItems.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-label={item.label}
              aria-current={item.key === activeKey ? 'page' : undefined}
              onClick={item.onClick}
              className={railItemClass(item.key === activeKey)}
            >
              {item.icon}
            </button>
          ))}
          {avatar}
        </div>
      )}
    </nav>
  )
}

/** A single rail slot, for composing custom middle sections. */
function AppRailItemButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  active?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={railItemClass(!!active)}
    >
      {icon}
    </button>
  )
}

export { AppRail, AppRailItemButton }
