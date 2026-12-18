'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
    AlertTriangle,
    ArrowUpRight,
    CalendarClock,
    CheckCircle2,
    CircleAlert,
    Clock,
    FileText,
    LogIn,
    LogOut,
    XCircle,
} from 'lucide-react'
import { AttendanceTimeline } from '@/components/attendance/AttendanceTimeline'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { useMonthlyAttendance } from '@/components/attendance/MyMonthlyStats'
import {
    EmptyState,
    ErrorBanner,
    getPktGreeting,
    ProgressArc,
    SectionPanel,
    StatusPill,
    TelemetryCell,
    TelemetryStrip,
} from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/AuthContext'
import { useAttendance } from '@/hooks/useAttendance'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useAttendanceSummary, type DailySummaryItem } from '@/hooks/useAttendanceSummary'
import { useDailySummary, type DailySummary } from '@/hooks/useDailySummary'
import { useMyRequests } from '@/hooks/useMyRequests'
import {
    attendanceDateLabel,
    attendanceDay,
    attendanceInstant,
    attendanceShortDate,
    formatDuration,
    recordedAttendanceTime,
    shiftAttendanceDay,
} from '@/lib/attendance-day'
import { cn } from '@/lib/utils'

const actionSteps = {
    idle: 'Starting…',
    location: 'Getting location…',
    verifying: 'Verifying access…',
    recording: 'Recording…',
}

function coreTimeLabel(time: string) {
    return time.replace(/^(\d{1,2}:\d{2})(?::\d{2}(?:\.\d+)?)$/, '$1')
}

function getMondayOfWeek(day: string): string {
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
    return shiftAttendanceDay(day, -((weekday + 6) % 7))
}

function shortWeekdayLabel(day: string): { weekday: string; dayNum: string } {
    const date = new Date(`${day}T00:00:00+05:00`)
    const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', weekday: 'short' }).format(date)
    const dayNum = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: '2-digit', month: 'short' }).format(date)
    return { weekday, dayNum }
}

function RecordedDayStrip({
    day,
    time,
    sessions,
}: {
    day: string
    time: string
    sessions: DailySummary['sessions']
}) {
    const midnight = attendanceInstant(`${day}T00:00:00`)
    const now = attendanceInstant(`${day}T${time}:00`)
    const dayMs = 86_400_000
    const intervals = (sessions ?? []).flatMap((session) => {
        const start = Math.max(midnight, attendanceInstant(session.check_in))
        const end = Math.min(
            midnight + dayMs,
            session.check_out ? attendanceInstant(session.check_out) : session.is_ongoing ? now : NaN,
        )
        if (!(end > start)) return []
        return [{
            id: `${session.check_in}-${session.check_out ?? 'open'}`,
            left: ((start - midnight) / dayMs) * 100,
            width: Math.max(1.5, ((end - start) / dayMs) * 100),
            open: !session.check_out && !!session.is_ongoing,
        }]
    })

    if (intervals.length === 0) return null

    return (
        <div aria-hidden="true" className="border-b border-border bg-muted/35 px-5 py-3">
            <div className="mb-1.5 flex items-center justify-between text-[0.6875rem] font-medium text-muted-foreground">
                <span>24-hour PKT activity</span>
                <span className="font-mono">00:00 – 24:00</span>
            </div>
            <div className="relative h-2.5 overflow-hidden rounded-full border border-border bg-background">
                <div className="absolute inset-0 grid grid-cols-4 divide-x divide-border/70" />
                {intervals.map(({ id, left, width, open }) => (
                    <span
                        key={id}
                        className={cn(
                            'absolute inset-y-0 rounded-full',
                            open ? 'bg-attendance-positive' : 'bg-primary',
                        )}
                        style={{ left: `${left}%`, width: `${width}%` }}
                    />
                ))}
            </div>
        </div>
    )
}

function WeeklyTrendChart({
    today,
    todaySummary,
    weekDays,
    isLoading,
    error,
    onRetry,
}: {
    today: string
    todaySummary?: DailySummary | null
    weekDays: DailySummaryItem[]
    isLoading: boolean
    error: unknown
    onRetry: () => void
}) {
    const monday = getMondayOfWeek(today)
    const [hoveredDay, setHoveredDay] = useState<string | null>(null)

    const weekSlots = useMemo(() => {
        const dayMap = new Map<string, DailySummaryItem>()
        for (const item of weekDays) {
            dayMap.set(item.date, item)
        }
        return Array.from({ length: 5 }, (_, idx) => {
            const date = shiftAttendanceDay(monday, idx)
            const { weekday, dayNum } = shortWeekdayLabel(date)
            const isToday = date === today
            const isFuture = date > today
            const record = dayMap.get(date)

            const worked = isToday && todaySummary ? todaySummary.worked_hours : (record?.worked_hours ?? null)
            const required = isToday && todaySummary
                ? (todaySummary.effective_required_hours ?? todaySummary.base_required_hours)
                : (record ? (record.effective_required_hours ?? record.base_required_hours) : null)
            const status = isToday && todaySummary ? todaySummary.status : record?.status

            return {
                date,
                weekday,
                dayNum,
                isToday,
                isFuture,
                worked,
                required,
                status,
            }
        })
    }, [monday, today, todaySummary, weekDays])

    const targetHours = useMemo(() => {
        const found = weekSlots.find((s) => typeof s.required === 'number' && s.required > 0)?.required
        return found ?? 8
    }, [weekSlots])

    const maxScale = Math.max(10, targetHours + 2, ...weekSlots.map((s) => s.worked ?? 0))
    const activeSlot = weekSlots.find((s) => s.date === hoveredDay) ?? weekSlots.find((s) => s.isToday) ?? weekSlots[0]
    const targetPct = Math.min(100, (targetHours / maxScale) * 100)

    return (
        <SectionPanel
            headingId="weekly-trend-heading"
            title="Attendance trend"
            subtitle="This week (PKT)"
            action={
                <Link
                    href="/attendance/history"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    Timesheets
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
            }
        >
            <div className="p-5">
                {isLoading ? (
                    <div role="status" className="space-y-3">
                        <span className="sr-only">Loading weekly attendance</span>
                        <Skeleton className="h-44 w-full" />
                    </div>
                ) : error ? (
                    <ErrorBanner
                        message="Could not load weekly attendance trend."
                        onRetry={onRetry}
                        className="rounded-lg border border-border"
                    />
                ) : (
                    <>
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/35 px-3.5 py-2 text-xs">
                            <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">
                                    {activeSlot.weekday}, {activeSlot.dayNum}
                                </span>
                                {activeSlot.isToday ? (
                                    <>
                                        <StatusPill tone="gold">Today</StatusPill>
                                        {activeSlot.worked !== null && activeSlot.worked >= (activeSlot.required || targetHours) ? (
                                            <StatusPill tone="positive">Target met</StatusPill>
                                        ) : (
                                            <StatusPill tone="neutral">In progress</StatusPill>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {activeSlot.status === 'VIOLATION' && <StatusPill tone="warning">Shortfall</StatusPill>}
                                        {activeSlot.status === 'OK' && <StatusPill tone="positive">Target met</StatusPill>}
                                    </>
                                )}
                            </div>
                            <div className="flex items-center gap-3 font-mono tabular-nums text-muted-foreground">
                                <span>
                                    Worked:{' '}
                                    <strong className="text-foreground">
                                        {activeSlot.isFuture || activeSlot.worked === null
                                            ? '—'
                                            : formatDuration(activeSlot.worked)}
                                    </strong>
                                </span>
                                <span>
                                    Target:{' '}
                                    <strong className="text-foreground">
                                        {activeSlot.required !== null && activeSlot.required > 0
                                            ? formatDuration(activeSlot.required)
                                            : formatDuration(targetHours)}
                                    </strong>
                                </span>
                            </div>
                        </div>

                        <div className="relative pt-2">
                            <div className="relative h-44">
                                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                                    {[maxScale, Math.round(maxScale / 2), 0].map((tick) => (
                                        <div key={tick} className="flex items-center gap-2">
                                            <span className="w-7 text-right font-mono text-[0.625rem] tabular-nums text-muted-foreground">
                                                {tick}h
                                            </span>
                                            <div className="h-px flex-1 bg-border/60" />
                                        </div>
                                    ))}
                                </div>

                                <div
                                    className="pointer-events-none absolute right-0 left-9 border-t border-dashed border-primary/55"
                                    style={{ bottom: `${targetPct}%` }}
                                    aria-hidden="true"
                                >
                                    <span className="absolute -top-4 right-0 rounded bg-card/90 px-1 font-mono text-[0.625rem] text-primary">
                                        Req {formatDuration(targetHours)}
                                    </span>
                                </div>

                                <div className="relative z-10 ml-9 grid h-full grid-cols-5 items-end gap-2.5 px-1 pt-2 sm:gap-3 sm:px-2">
                                    {weekSlots.map((slot) => {
                                        const worked = slot.worked ?? 0
                                        const heightPct = slot.isFuture
                                            ? (targetHours / maxScale) * 100
                                            : worked > 0
                                                ? Math.max(4, Math.min(100, (worked / maxScale) * 100))
                                                : 0
                                        const selected = activeSlot.date === slot.date

                                        return (
                                            <button
                                                key={slot.date}
                                                type="button"
                                                onMouseEnter={() => setHoveredDay(slot.date)}
                                                onFocus={() => setHoveredDay(slot.date)}
                                                onClick={() => setHoveredDay(slot.date)}
                                                aria-label={`${slot.weekday} ${slot.dayNum}: ${slot.isFuture ? 'Upcoming workday' : slot.worked !== null ? formatDuration(slot.worked) + ' worked' : 'No data'}`}
                                                className="group flex h-full flex-col items-center justify-end focus:outline-none"
                                            >
                                                <span className="mb-1.5 font-mono text-[0.6875rem] font-medium tabular-nums text-muted-foreground group-hover:text-foreground">
                                                    {slot.isFuture
                                                        ? ''
                                                        : slot.worked !== null && slot.worked > 0
                                                            ? formatDuration(slot.worked)
                                                            : '0h'}
                                                </span>
                                                <div
                                                    className={cn(
                                                        'w-full max-w-11 rounded-t-md transition-all duration-200',
                                                        slot.isFuture
                                                            ? 'cohesance-hatch border border-dashed border-border bg-transparent'
                                                            : slot.isToday
                                                                ? 'bg-gradient-to-t from-primary to-gold-champagne shadow-xs'
                                                                : slot.status === 'VIOLATION'
                                                                    ? 'bg-primary/55 ring-1 ring-attendance-warning/50'
                                                                    : worked > 0
                                                                        ? 'bg-primary/80 group-hover:bg-primary'
                                                                        : 'h-1 bg-border',
                                                        selected && !slot.isFuture && 'ring-2 ring-ring ring-offset-2 ring-offset-card',
                                                    )}
                                                    style={{ height: worked === 0 && !slot.isFuture ? '4px' : `${heightPct}%` }}
                                                />
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="ml-9 mt-2 grid grid-cols-5 gap-2.5 px-1 text-center sm:gap-3 sm:px-2">
                                {weekSlots.map((slot) => (
                                    <div key={slot.date} className="text-xs">
                                        <p className={cn('font-medium', slot.isToday ? 'text-primary' : 'text-foreground')}>
                                            {slot.weekday}
                                        </p>
                                        <p className="text-[0.6875rem] text-muted-foreground">{slot.dayNum}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="size-2.5 rounded-xs bg-primary" aria-hidden="true" />
                                Worked hours
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="size-2.5 rounded-xs bg-gold-champagne" aria-hidden="true" />
                                Today
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="cohesance-hatch size-2.5 rounded-xs border border-dashed border-border" aria-hidden="true" />
                                Upcoming workday
                            </span>
                        </div>
                    </>
                )}
            </div>
        </SectionPanel>
    )
}

const requestStatusTone: Record<'PENDING' | 'APPROVED' | 'REJECTED', { label: string; tone: 'warning' | 'positive' | 'negative' }> = {
    PENDING: { label: 'Pending', tone: 'warning' },
    APPROVED: { label: 'Approved', tone: 'positive' },
    REJECTED: { label: 'Rejected', tone: 'negative' },
}

export function EmployeeOverview() {
    const { profile } = useAuth()
    const { day, time } = useAttendanceClock()
    const firstName = profile?.name?.trim().split(/\s+/)[0] || 'there'

    const attendance = useAttendance(day)
    const { summary, isLoading: summaryLoading, error: summaryError, refetch: refetchSummary } = useDailySummary(day)
    const monday = day ? getMondayOfWeek(day) : undefined
    const weekSummary = useAttendanceSummary(monday, day)
    const monthly = useMonthlyAttendance(day)
    const { requests, pendingCount, approvedCount, rejectedCount, isLoading: requestsLoading, error: requestsError, refetch: refetchRequests } = useMyRequests()

    const [requestFilter, setRequestFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL')

    const isPending = attendance.isCheckingIn || attendance.isCheckingOut
    const isAvailable = !attendance.isLoading && !attendance.latestError
    const lastEvent = attendance.latestEvent
    const statusLabel = attendance.isCheckedIn ? 'Checked in' : lastEvent ? 'Checked out' : 'Ready to check in'
    const progressText = actionSteps[attendance.isCheckingIn ? attendance.checkInStep : attendance.checkOutStep]
    const mutationFailed = attendance.checkInError || attendance.checkOutError

    const worked = summary?.worked_hours
    const required = summary?.effective_required_hours ?? summary?.base_required_hours
    const hasTarget = typeof required === 'number' && Number.isFinite(required) && required > 0
    const hasWorked = typeof worked === 'number' && Number.isFinite(worked) && worked >= 0
    const todayPct = hasTarget && hasWorked ? Math.min(100, (worked / required) * 100) : null
    const remainingMinutes = hasTarget && hasWorked ? Math.max(0, Math.round((required - worked) * 60)) : null
    const sessions = summary?.sessions ?? []
    const core = summary?.core_hours_info

    const weekWorkedHours = useMemo(() => {
        const priorDays = (weekSummary.days ?? [])
            .filter((d) => d.date !== day)
            .reduce((acc, d) => acc + (d.worked_hours || 0), 0)
        return priorDays + (worked ?? 0)
    }, [weekSummary.days, day, worked])

    const weekRequiredHours = useMemo(() => {
        const priorReq = (weekSummary.days ?? [])
            .filter((d) => d.date !== day)
            .reduce((acc, d) => acc + (d.effective_required_hours ?? d.base_required_hours ?? 0), 0)
        return priorReq + (required ?? 0)
    }, [weekSummary.days, day, required])

    const filteredRequests = useMemo(() => {
        const list = requests ?? []
        const scoped = requestFilter === 'ALL' ? list : list.filter((r) => r.status === requestFilter)
        return scoped.slice(0, 5)
    }, [requests, requestFilter])

    const recentFeed = useMemo(() => {
        const items: { id: string; title: string; detail: string; stamp: number; tone: 'positive' | 'warning' | 'negative' | 'gold' }[] = []

        for (const ev of attendance.todayEvents ?? []) {
            const stamp = attendanceInstant(ev.event_timestamp)
            items.push({
                id: `ev-${ev.event_id}`,
                title: ev.event_type === 'CHECK_IN' ? 'Checked in' : 'Checked out',
                detail: `Today at ${recordedAttendanceTime(ev.event_timestamp)} PKT`,
                stamp: Number.isFinite(stamp) ? stamp : 0,
                tone: ev.event_type === 'CHECK_IN' ? 'positive' : 'gold',
            })
        }

        for (const req of (requests ?? []).slice(0, 5)) {
            const ts = req.reviewed_at ?? req.created_at
            const stamp = attendanceInstant(ts)
            const actionLabel = req.status === 'APPROVED'
                ? 'Correction approved'
                : req.status === 'REJECTED'
                    ? 'Correction rejected'
                    : 'Correction submitted'
            items.push({
                id: `req-${req.request_id}`,
                title: `${actionLabel} (${req.entry_type === 'CHECK_IN' ? 'In' : 'Out'})`,
                detail: `${attendanceShortDate(req.date_of_entry)} · ${recordedAttendanceTime(req.proposed_time)} PKT`,
                stamp: Number.isFinite(stamp) ? stamp : 0,
                tone: req.status === 'APPROVED' ? 'positive' : req.status === 'REJECTED' ? 'negative' : 'warning',
            })
        }

        return items.sort((a, b) => b.stamp - a.stamp).slice(0, 6)
    }, [attendance.todayEvents, requests])

    if (!day) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-36 w-full rounded-xl" />
                <div className="grid gap-5 xl:grid-cols-3">
                    <Skeleton className="h-72 rounded-xl" />
                    <Skeleton className="h-72 rounded-xl" />
                    <Skeleton className="h-72 rounded-xl" />
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Hero Command Surface + Integrated 4-Column Telemetry Strip */}
            <section className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="cohesance-hero-band flex flex-col gap-4 border-b border-border px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-[2rem]">
                                {getPktGreeting(time)}, {firstName}
                            </h1>
                            {summary?.exception_type && (
                                <StatusPill tone="gold">
                                    {summary.exception_type.replace('_', ' ')}
                                </StatusPill>
                            )}
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                            <time dateTime={day}>{attendanceDateLabel(day)}</time>
                            <span aria-hidden="true">·</span>
                            <span>
                                Core window:{' '}
                                <strong className="font-medium text-foreground tabular-nums">
                                    {core ? `${coreTimeLabel(core.start)} – ${coreTimeLabel(core.end)} PKT` : 'Not configured'}
                                </strong>
                            </span>
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {isAvailable ? (
                            <StatusPill tone={attendance.isCheckedIn ? 'positive' : 'neutral'} dot className="py-1 text-xs">
                                {statusLabel}
                                {lastEvent && ` · ${recordedAttendanceTime(lastEvent.event_timestamp)}`}
                            </StatusPill>
                        ) : (
                            <StatusPill tone="warning">Status unavailable</StatusPill>
                        )}
                        <MissingEntryModal
                            triggerLabel="Request correction"
                            triggerClassName="h-10 border-border bg-card hover:border-primary/45 hover:bg-accent"
                        />
                        {attendance.latestError ? (
                            <Button variant="outline" className="h-10" onClick={() => void attendance.refetchLatest()}>
                                Retry status
                            </Button>
                        ) : (
                            <Button
                                variant={attendance.isCheckedIn ? 'outline' : 'gold'}
                                className={cn(
                                    'h-10 min-w-36',
                                    attendance.isCheckedIn && 'border-primary/50 hover:border-primary hover:bg-accent',
                                )}
                                disabled={!isAvailable || isPending}
                                onClick={() => (attendance.isCheckedIn ? attendance.checkOut() : attendance.checkIn())}
                            >
                                {attendance.isCheckedIn ? (
                                    <>
                                        <LogOut className="size-4" aria-hidden="true" />
                                        {isPending ? progressText : 'Check Out'}
                                    </>
                                ) : (
                                    <>
                                        <LogIn className="size-4" aria-hidden="true" />
                                        {isPending ? progressText : 'Check In'}
                                    </>
                                )}
                            </Button>
                        )}
                    </div>
                </div>

                {mutationFailed && !isPending && (
                    <div role="alert" className="flex items-start gap-2.5 border-b border-border bg-attendance-warning-surface/75 px-5 py-3 text-sm text-attendance-warning">
                        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <span>The attendance action could not be confirmed. Verify your current status before trying again.</span>
                    </div>
                )}

                <TelemetryStrip label="Attendance summary metrics" className="rounded-none border-0">
                    <TelemetryCell
                        label="Today's worked"
                        value={summaryLoading ? <Skeleton className="h-7 w-20" /> : formatDuration(worked)}
                        detail={
                            summaryLoading ? null : hasTarget
                                ? remainingMinutes === 0
                                    ? `${formatDuration(required)} requirement met`
                                    : `${formatDuration((remainingMinutes ?? 0) / 60)} left of ${formatDuration(required)}`
                                : summary?.status === 'LEAVE' && !sessions.length
                                    ? 'Awaiting first check-in'
                                    : `${formatDuration(required)} required`
                        }
                        visual={hasTarget ? <ProgressArc percent={todayPct} /> : undefined}
                    />

                    <TelemetryCell
                        label="This week (PKT)"
                        value={weekSummary.isLoading && summaryLoading ? <Skeleton className="h-7 w-24" /> : formatDuration(weekWorkedHours)}
                        detail={
                            weekRequiredHours > 0
                                ? `of ${formatDuration(weekRequiredHours)} scheduled to date`
                                : 'Week-to-date logged hours'
                        }
                        badge={<Clock className="size-3.5 text-primary" aria-hidden="true" />}
                    />

                    <TelemetryCell
                        label={monthly.stats?.monthName ?? 'Month-to-date'}
                        value={monthly.isLoading ? <Skeleton className="h-7 w-24" /> : monthly.stats ? formatDuration(monthly.stats.totalWorkedHours) : '—'}
                        detail={
                            monthly.stats
                                ? `${monthly.stats.daysWorked} of ${monthly.stats.workingDays} completed workdays`
                                : 'Starts after Day 1'
                        }
                        badge={
                            monthly.stats && monthly.stats.expectedHours > 0 ? (
                                <StatusPill tone={monthly.stats.attendanceRate >= 90 ? 'positive' : monthly.stats.attendanceRate >= 70 ? 'gold' : 'warning'}>
                                    {Math.round(monthly.stats.attendanceRate)}%
                                </StatusPill>
                            ) : undefined
                        }
                    />

                    <TelemetryCell
                        label="My requests"
                        value={requestsLoading ? <Skeleton className="h-7 w-20" /> : `${pendingCount} Pending`}
                        detail={`${approvedCount} Approved · ${rejectedCount} Rejected`}
                        badge={
                            <Link href="/my-work/requests" className="text-xs font-medium text-primary hover:underline">
                                Open
                            </Link>
                        }
                    />
                </TelemetryStrip>
            </section>

            {/* Middle Row: Today's Sessions + Weekly Attendance Trend + Month at a Glance */}
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,0.95fr)]">
                <SectionPanel
                    headingId="today-sessions-heading"
                    title="Today's attendance"
                    count={sessions.length}
                    action={
                        <Link
                            href="/my-work"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            Open My work
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    }
                >
                    <RecordedDayStrip day={day} time={time} sessions={sessions} />
                    {summaryLoading ? (
                        <div className="p-5">
                            <Skeleton className="h-28 w-full" />
                        </div>
                    ) : summaryError && !summary ? (
                        <ErrorBanner
                            message="Today's sessions are unavailable."
                            onRetry={() => void refetchSummary()}
                        />
                    ) : sessions.length > 0 ? (
                        <AttendanceTimeline sessions={sessions} />
                    ) : (
                        <EmptyState
                            icon={<CalendarClock className="size-5" aria-hidden="true" />}
                            title="No attendance recorded today"
                            description={
                                attendance.isCheckedIn
                                    ? 'Your check-in is recorded; session totals refresh momentarily.'
                                    : core
                                        ? `Policy core window ${coreTimeLabel(core.start)} – ${coreTimeLabel(core.end)} PKT. Check in above when starting work.`
                                        : 'Use Check In above when starting work.'
                            }
                        />
                    )}
                </SectionPanel>

                <WeeklyTrendChart
                    today={day}
                    todaySummary={summary}
                    weekDays={weekSummary.days ?? []}
                    isLoading={weekSummary.isLoading}
                    error={weekSummary.error}
                    onRetry={() => void weekSummary.refetch()}
                />

                <SectionPanel
                    headingId="month-ledger-heading"
                    title="Month at a glance"
                    subtitle={monthly.yesterdayStr ? `Through ${attendanceShortDate(monthly.yesterdayStr)}` : undefined}
                    action={
                        <Link
                            href="/my-work/timesheets"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            Timesheets
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    }
                >
                    {monthly.isLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-8 w-full" />
                        </div>
                    ) : monthly.stats ? (
                        <>
                            <div className="divide-y divide-border text-sm">
                                <div className="flex items-center justify-between px-5 py-2.5">
                                    <span className="text-muted-foreground">Completed workdays</span>
                                    <span className="font-medium tabular-nums">{monthly.stats.workingDays}</span>
                                </div>
                                <div className="flex items-center justify-between px-5 py-2.5">
                                    <span className="text-muted-foreground">Days present</span>
                                    <span className="font-medium tabular-nums">{monthly.stats.daysWorked}</span>
                                </div>
                                <div className="flex items-center justify-between px-5 py-2.5">
                                    <span className="text-muted-foreground">Compliant days</span>
                                    <span className="font-medium tabular-nums text-attendance-positive">{monthly.stats.daysOK}</span>
                                </div>
                                <div className="flex items-center justify-between px-5 py-2.5">
                                    <span className="text-muted-foreground">Violation days</span>
                                    <span className={cn('font-medium tabular-nums', monthly.stats.daysWithViolations > 0 && 'text-attendance-warning')}>
                                        {monthly.stats.daysWithViolations}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between px-5 py-2.5">
                                    <span className="text-muted-foreground">Unrecorded weekdays</span>
                                    <span className="font-medium tabular-nums">{monthly.stats.leaveDays}</span>
                                </div>
                                <div className="flex items-center justify-between px-5 py-2.5">
                                    <span className="text-muted-foreground">
                                        {monthly.stats.netViolationHours < 0 ? 'Compensatory credit' : 'Net violation'}
                                    </span>
                                    <span className={cn(
                                        'font-mono font-semibold tabular-nums',
                                        monthly.stats.netViolationHours < 0 ? 'text-attendance-positive' : 'text-foreground',
                                    )}>
                                        {monthly.stats.netViolationHours < 0
                                            ? `+${formatDuration(Math.abs(monthly.stats.netViolationHours))}`
                                            : formatDuration(monthly.stats.netViolationHours)}
                                    </span>
                                </div>
                            </div>

                            {monthly.stats.expectedHours > 0 && (
                                <div className="cohesance-nav-active m-4 flex items-center justify-between rounded-lg px-4 py-2.5">
                                    <span className="text-xs font-semibold uppercase tracking-wider">Attendance rate</span>
                                    <span className="font-mono text-base font-bold tabular-nums">
                                        {monthly.stats.attendanceRate.toFixed(1)}%
                                    </span>
                                </div>
                            )}

                            {monthly.stats.daysWithViolations > 0 && (
                                <div className="flex items-start gap-2 border-t border-border bg-attendance-warning-surface/65 px-5 py-3 text-xs text-attendance-warning">
                                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                                    <span>
                                        {monthly.stats.daysWithViolations}{' '}
                                        {monthly.stats.daysWithViolations === 1 ? 'day shows' : 'days show'} a shortfall.{' '}
                                        <Link href="/my-work/timesheets" className="font-semibold underline">
                                            Review timesheets
                                        </Link>
                                    </span>
                                </div>
                            )}
                        </>
                    ) : (
                        <EmptyState
                            icon={<FileText className="size-5" aria-hidden="true" />}
                            title="Month ledger pending"
                            description="Completed-day metrics appear after the first completed workday."
                        />
                    )}
                </SectionPanel>
            </div>

            {/* Bottom Row: My Requests Table + Recent Activity */}
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                <SectionPanel
                    headingId="my-requests-heading"
                    title="My correction requests"
                    action={
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex rounded-lg border border-border bg-muted/45 p-0.5 text-xs">
                                {([
                                    ['ALL', `All (${requests?.length ?? 0})`],
                                    ['PENDING', `Pending (${pendingCount})`],
                                    ['APPROVED', `Approved (${approvedCount})`],
                                    ['REJECTED', `Rejected (${rejectedCount})`],
                                ] as const).map(([key, label]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => setRequestFilter(key)}
                                        className={cn(
                                            'rounded-md px-2.5 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                                            requestFilter === key
                                                ? 'bg-accent text-accent-foreground border border-primary/30'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <Link
                                href="/my-work/requests"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                Manage
                                <ArrowUpRight className="size-3.5" aria-hidden="true" />
                            </Link>
                        </div>
                    }
                >
                    {requestsLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ) : requestsError ? (
                        <ErrorBanner message="Could not load your requests." onRetry={() => void refetchRequests()} />
                    ) : filteredRequests.length === 0 ? (
                        <EmptyState
                            icon={<FileText className="size-5" aria-hidden="true" />}
                            title={requests?.length ? 'No requests in this filter' : 'No correction requests yet'}
                            description="Submit a correction if you missed a check-in or check-out punch within the last 7 days."
                            action={<MissingEntryModal triggerLabel="Create request" triggerClassName="h-9 text-xs" />}
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                        <th scope="col" className="py-2.5 pl-5 pr-3">Date</th>
                                        <th scope="col" className="px-2.5 py-2.5">Entry</th>
                                        <th scope="col" className="px-2.5 py-2.5">PKT</th>
                                        <th scope="col" className="hidden px-2.5 py-2.5 sm:table-cell">Reason</th>
                                        <th scope="col" className="py-2.5 pl-2.5 pr-5 text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredRequests.map((req) => {
                                        const badge = requestStatusTone[req.status]
                                        return (
                                            <tr key={req.request_id} className="hover:bg-muted/25">
                                                <td className="py-3 pl-5 pr-3 font-medium whitespace-nowrap tabular-nums">
                                                    {attendanceShortDate(req.date_of_entry)}
                                                </td>
                                                <td className="px-2.5 py-3 whitespace-nowrap text-muted-foreground">
                                                    {req.entry_type === 'CHECK_IN' ? 'Check-in' : 'Check-out'}
                                                </td>
                                                <td className="px-2.5 py-3 font-mono whitespace-nowrap tabular-nums text-foreground">
                                                    {recordedAttendanceTime(req.proposed_time)}
                                                </td>
                                                <td className="hidden max-w-[14rem] truncate px-2.5 py-3 text-muted-foreground sm:table-cell" title={req.reason}>
                                                    {req.reason}
                                                </td>
                                                <td className="py-3 pl-2.5 pr-5 text-right whitespace-nowrap">
                                                    <StatusPill tone={badge.tone}>{badge.label}</StatusPill>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </SectionPanel>

                <SectionPanel
                    headingId="recent-activity-heading"
                    title="Recent activity"
                    action={
                        <Link
                            href="/my-work/requests"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            View all
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    }
                >
                    {recentFeed.length === 0 ? (
                        <EmptyState
                            icon={<Clock className="size-5" aria-hidden="true" />}
                            title="No recent activity"
                            description="Today's check-ins, check-outs, and correction request updates appear here."
                        />
                    ) : (
                        <ol className="divide-y divide-border">
                            {recentFeed.map((item) => (
                                <li key={item.id} className="flex items-start gap-3 px-5 py-3">
                                    <span
                                        className={cn(
                                            'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border',
                                            item.tone === 'positive' && 'border-attendance-positive/40 bg-attendance-positive-surface text-attendance-positive',
                                            item.tone === 'warning' && 'border-attendance-warning/40 bg-attendance-warning-surface text-attendance-warning',
                                            item.tone === 'negative' && 'border-attendance-negative/40 bg-attendance-negative-surface text-attendance-negative',
                                            item.tone === 'gold' && 'border-primary/40 bg-accent text-accent-foreground',
                                        )}
                                    >
                                        {item.tone === 'positive' ? (
                                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                        ) : item.tone === 'negative' ? (
                                            <XCircle className="size-3.5" aria-hidden="true" />
                                        ) : (
                                            <Clock className="size-3.5" aria-hidden="true" />
                                        )}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                                        <p className="text-xs text-muted-foreground">{item.detail}</p>
                                    </div>
                                    <span className="shrink-0 font-mono text-[0.6875rem] tabular-nums text-muted-foreground">
                                        {item.stamp ? attendanceShortDate(attendanceDay(item.stamp)) : ''}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    )}
                </SectionPanel>
            </div>
        </div>
    )
}
