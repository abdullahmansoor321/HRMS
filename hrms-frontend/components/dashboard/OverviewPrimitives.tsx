'use client'

import { useId, type ReactNode } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowRight, CircleAlert, Clock, LogIn, LogOut, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAttendance } from '@/hooks/useAttendance'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { recordedAttendanceTime } from '@/lib/attendance-day'
import { cn } from '@/lib/utils'

export type SemanticTone = 'gold' | 'positive' | 'warning' | 'negative' | 'neutral'

const toneStyles: Record<SemanticTone, string> = {
    gold: 'border-primary/40 bg-accent text-accent-foreground',
    positive: 'border-attendance-positive/30 bg-attendance-positive-surface text-attendance-positive',
    warning: 'border-attendance-warning/35 bg-attendance-warning-surface text-attendance-warning',
    negative: 'border-attendance-negative/35 bg-attendance-negative-surface text-attendance-negative',
    neutral: 'border-border bg-muted text-muted-foreground',
}

export function StatusPill({
    tone = 'neutral',
    dot = false,
    children,
    className,
}: {
    tone?: SemanticTone
    dot?: boolean
    children: ReactNode
    className?: string
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                toneStyles[tone],
                className,
            )}
        >
            {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
            {children}
        </span>
    )
}

export function PageHeader({
    title,
    meta,
    actions,
    className,
    headingRef,
}: {
    title: string
    meta?: ReactNode
    actions?: ReactNode
    className?: string
    headingRef?: React.RefObject<HTMLHeadingElement | null>
}) {
    return (
        <header className={cn('flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between', className)}>
            <div className="min-w-0">
                <h1
                    ref={headingRef}
                    tabIndex={headingRef ? -1 : undefined}
                    className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground focus:outline-none sm:text-[2rem]"
                >
                    {title}
                </h1>
                {meta && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        {meta}
                    </div>
                )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
        </header>
    )
}

export interface WorkspaceTabItem {
    href: string
    label: string
    active: boolean
    badge?: number | string
}

export function WorkspaceTabNav({
    label,
    items,
    className,
}: {
    label: string
    items: WorkspaceTabItem[]
    className?: string
}) {
    return (
        <nav aria-label={label} className={cn('flex flex-wrap items-center gap-1.5 border-b border-border pb-3', className)}>
            {items.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    className={cn(
                        'inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                        item.active
                            ? 'border-primary/45 bg-accent text-accent-foreground'
                            : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground',
                    )}
                >
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                        <span
                            className={cn(
                                'rounded-full px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none tabular-nums',
                                item.active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'border border-border bg-muted text-muted-foreground',
                            )}
                        >
                            {item.badge}
                        </span>
                    )}
                </Link>
            ))}
        </nav>
    )
}

export function ProgressArc({
    percent,
    size = 54,
    strokeWidth = 5,
    label,
}: {
    percent: number | null
    size?: number
    strokeWidth?: number
    label?: string
}) {
    const gradId = useId()
    const clamped = percent === null ? 0 : Math.max(0, Math.min(100, percent))
    const radius = (size - strokeWidth) / 2
    const circumference = 2 * Math.PI * radius
    const dashOffset = circumference - (clamped / 100) * circumference

    return (
        <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
                <defs>
                    <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--gold-champagne)" />
                        <stop offset="100%" stopColor="var(--primary)" />
                    </linearGradient>
                </defs>
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth={strokeWidth}
                />
                {percent !== null && (
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={`url(#${gradId})`}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        className="transition-[stroke-dashoffset] duration-300"
                    />
                )}
            </svg>
            <span className="absolute text-xs font-semibold tabular-nums text-foreground">
                {label ?? (percent === null ? '—' : `${Math.round(clamped)}%`)}
            </span>
        </div>
    )
}

export function SectionPanel({
    title,
    subtitle,
    count,
    action,
    children,
    className,
    headerClassName,
    headingId,
}: {
    title: string
    subtitle?: string
    count?: number | string
    action?: ReactNode
    children: ReactNode
    className?: string
    headerClassName?: string
    headingId?: string
}) {
    return (
        <section
            aria-labelledby={headingId}
            className={cn('overflow-hidden rounded-xl border border-border bg-card', className)}
        >
            <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5', headerClassName)}>
                <div className="flex min-w-0 items-baseline gap-2.5">
                    <h2 id={headingId} className="text-[0.9375rem] font-semibold tracking-tight text-foreground">
                        {title}
                    </h2>
                    {count !== undefined && (
                        <span className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.6875rem] font-medium tabular-nums text-muted-foreground">
                            {count}
                        </span>
                    )}
                    {subtitle && (
                        <span className="hidden text-xs text-muted-foreground sm:inline">{subtitle}</span>
                    )}
                </div>
                {action}
            </div>
            {children}
        </section>
    )
}

export function TelemetryStrip({
    children,
    columns = 4,
    label,
    className,
}: {
    children: ReactNode
    columns?: 3 | 4 | 5
    label: string
    className?: string
}) {
    const gridCols = {
        3: 'sm:grid-cols-3',
        4: 'sm:grid-cols-2 xl:grid-cols-4',
        5: 'sm:grid-cols-2 lg:grid-cols-5',
    }[columns]

    return (
        <section
            aria-label={label}
            className={cn(
                'grid overflow-hidden rounded-xl border border-border bg-card divide-y divide-border sm:divide-y-0 sm:divide-x',
                gridCols,
                className,
            )}
        >
            {children}
        </section>
    )
}

export function TelemetryCell({
    label,
    value,
    detail,
    badge,
    visual,
    highlight = false,
    className,
}: {
    label: string
    value: ReactNode
    detail?: ReactNode
    badge?: ReactNode
    visual?: ReactNode
    highlight?: boolean
    className?: string
}) {
    return (
        <div
            className={cn(
                'flex items-center justify-between gap-4 px-5 py-4',
                highlight && 'cohesance-hero-band',
                className,
            )}
        >
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">{label}</span>
                    {badge}
                </div>
                <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    {value}
                </div>
                {detail && (
                    <div className="mt-1 text-xs tabular-nums text-muted-foreground">
                        {detail}
                    </div>
                )}
            </div>
            {visual}
        </div>
    )
}

export function ErrorBanner({
    message,
    onRetry,
    retryLabel = 'Retry',
    className,
}: {
    message: string
    onRetry?: () => void
    retryLabel?: string
    className?: string
}) {
    return (
        <div
            role="status"
            className={cn(
                'flex flex-wrap items-center justify-between gap-3 border-b border-border bg-attendance-warning-surface/65 px-5 py-3 text-sm text-attendance-warning',
                className,
            )}
        >
            <span className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{message}</span>
            </span>
            {onRetry && (
                <Button type="button" size="sm" variant="outline" onClick={onRetry}>
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    {retryLabel}
                </Button>
            )}
        </div>
    )
}

export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: {
    icon: ReactNode
    title: string
    description?: string
    action?: ReactNode
    className?: string
}) {
    return (
        <div className={cn('flex flex-col items-center justify-center px-6 py-10 text-center', className)}>
            <div className="mb-3 grid size-11 place-items-center rounded-xl border border-border bg-muted/60 text-primary">
                {icon}
            </div>
            <p className="text-sm font-semibold text-foreground">{title}</p>
            {description && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    )
}

export function EmployeeAvatar({
    name,
    size = 'md',
    active,
}: {
    name: string
    size?: 'sm' | 'md' | 'lg'
    active?: boolean
}) {
    const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase() || '?'

    const dims = {
        sm: 'size-8 text-xs',
        md: 'size-9 text-xs',
        lg: 'size-12 text-sm',
    }[size]

    return (
        <span className="relative inline-flex shrink-0">
            <span
                aria-hidden="true"
                className={cn(
                    'grid place-items-center rounded-full border border-primary/40 bg-accent font-semibold text-accent-foreground',
                    dims,
                )}
            >
                {initials}
            </span>
            {active !== undefined && (
                <span
                    aria-hidden="true"
                    className={cn(
                        'absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-card',
                        active ? 'bg-attendance-positive' : 'bg-muted-foreground',
                    )}
                />
            )}
        </span>
    )
}

const stepLabels = {
    idle: 'Starting…',
    location: 'Locating…',
    verifying: 'Verifying…',
    recording: 'Saving…',
}

export function CompactAttendanceBar() {
    const { day } = useAttendanceClock()
    const attendance = useAttendance(day)
    const isPending = attendance.isCheckingIn || attendance.isCheckingOut
    const isAvailable = !attendance.isLoading && !attendance.latestError
    const lastEvent = attendance.latestEvent
    const stepText = stepLabels[attendance.isCheckingIn ? attendance.checkInStep : attendance.checkOutStep]
    const mutationFailed = attendance.checkInError || attendance.checkOutError

    return (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-card/85 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                    <Clock className="size-3.5 text-primary" aria-hidden="true" />
                    Your shift
                </span>
                {isAvailable ? (
                    <StatusPill tone={attendance.isCheckedIn ? 'positive' : 'neutral'} dot>
                        {attendance.isCheckedIn ? 'Checked in' : lastEvent ? 'Checked out' : 'Not checked in'}
                    </StatusPill>
                ) : attendance.latestError ? (
                    <span className="text-attendance-warning">Status unavailable</span>
                ) : (
                    <span className="text-muted-foreground">Checking…</span>
                )}
                {lastEvent && isAvailable && (
                    <span className="font-mono tabular-nums text-muted-foreground">
                        {attendance.isCheckedIn ? 'since ' : 'at '}
                        {recordedAttendanceTime(lastEvent.event_timestamp)} PKT
                    </span>
                )}
                {isPending && (
                    <span role="status" className="text-primary">
                        {stepText}
                    </span>
                )}
                {mutationFailed && !isPending && (
                    <span role="alert" className="inline-flex items-center gap-1 text-attendance-warning">
                        <CircleAlert className="size-3.5" aria-hidden="true" />
                        Action could not be confirmed
                    </span>
                )}
            </div>

            <div className="flex items-center gap-2">
                <Link
                    href="/my-work"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                    My work
                    <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
                {attendance.latestError ? (
                    <Button size="sm" variant="outline" onClick={() => void attendance.refetchLatest()}>
                        Retry
                    </Button>
                ) : (
                    <Button
                        size="sm"
                        variant={attendance.isCheckedIn ? 'outline' : 'gold'}
                        disabled={!isAvailable || isPending}
                        onClick={() => (attendance.isCheckedIn ? attendance.checkOut() : attendance.checkIn())}
                    >
                        {attendance.isCheckedIn ? (
                            <>
                                <LogOut className="size-3.5" aria-hidden="true" />
                                Check Out
                            </>
                        ) : (
                            <>
                                <LogIn className="size-3.5" aria-hidden="true" />
                                Check In
                            </>
                        )}
                    </Button>
                )}
            </div>
        </div>
    )
}

export function getPktGreeting(timeStr: string): string {
    const hour = Number.parseInt(timeStr.split(':')[0] ?? '', 10)
    if (!Number.isFinite(hour)) return 'Welcome back'
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}
