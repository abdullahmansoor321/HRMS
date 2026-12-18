import { useId } from 'react'
import { cn } from '@/lib/utils'

interface CohesanceLogoProps {
    collapsed?: boolean
    size?: 'sm' | 'md' | 'lg'
    className?: string
    showSubtitle?: boolean
}

const iconSizes = {
    sm: 'size-7',
    md: 'size-8',
    lg: 'size-10',
}

/**
 * Cohesance architectural monogram + editorial wordmark.
 * Renders a precision-faceted C-mark in brushed gold with warm ivory wordmark.
 */
export function CohesanceLogo({
    collapsed = false,
    size = 'md',
    className,
    showSubtitle = true,
}: CohesanceLogoProps) {
    const gradId = useId()

    return (
        <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
            <svg
                viewBox="0 0 36 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className={cn(iconSizes[size], 'shrink-0')}
            >
                <defs>
                    <linearGradient id={gradId} x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#F0D483" />
                        <stop offset="50%" stopColor="#D4AF37" />
                        <stop offset="100%" stopColor="#927022" />
                    </linearGradient>
                </defs>
                <rect
                    x="1"
                    y="1"
                    width="34"
                    height="34"
                    rx="8"
                    className="fill-background stroke-border"
                    strokeWidth="1.25"
                />
                <path
                    d="M24.2 11.4A9 9 0 1 0 24.2 24.6"
                    stroke={`url(#${gradId})`}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                />
                <path
                    d="M21.5 14.5A5 5 0 1 0 21.5 21.5"
                    stroke={`url(#${gradId})`}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity="0.72"
                />
                <circle cx="25.5" cy="18" r="1.75" fill="#E8C46A" />
            </svg>

            {!collapsed && (
                <div className="flex min-w-0 flex-col">
                    <span className="font-display text-[1.125rem] leading-none font-semibold tracking-[-0.02em] text-foreground">
                        Cohesance
                    </span>
                    {showSubtitle && (
                        <span className="mt-1 truncate text-[0.625rem] leading-none font-medium tracking-[0.14em] text-muted-foreground uppercase">
                            Workforce Management
                        </span>
                    )}
                </div>
            )}
        </div>
    )
}
