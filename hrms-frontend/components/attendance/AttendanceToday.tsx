'use client'

import Link from 'next/link'
import { ArrowUpRight, CalendarClock, CircleAlert, FileText, LogIn, LogOut } from 'lucide-react'
import { AttendanceTimeline } from '@/components/attendance/AttendanceTimeline'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { MyWorkShell } from '@/components/attendance/MyWorkShell'
import {
    EmptyState,
    ErrorBanner,
    ProgressArc,
    SectionPanel,
    StatusPill,
} from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAttendance } from '@/hooks/useAttendance'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useAttendanceSummary } from '@/hooks/useAttendanceSummary'
import { useDailySummary, type DailySummary } from '@/hooks/useDailySummary'
import { useMyRequests } from '@/hooks/useMyRequests'
import {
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

const dayTicks = ['00:00', '06:00', '12:00', '18:00', '24:00']
const dayMilliseconds = 86_400_000

function RecordedTimeStrip({ day, time, sessions }: { day: string; time: string; sessions: DailySummary['sessions'] }) {
    const midnight = attendanceInstant(`${day}T00:00:00`)
    const now = attendanceInstant(`${day}T${time}:00`)
    const intervals = (sessions ?? []).flatMap((session) => {
        const start = Math.max(midnight, attendanceInstant(session.check_in))
        const end = Math.min(
            midnight + dayMilliseconds,
            session.check_out
                ? attendanceInstant(session.check_out)
                : session.is_ongoing
                    ? now
                    : NaN,
        )

        if (!(end > start)) return []
        return [{
            id: `${session.check_in}-${session.check_out}`,
            left: ((start - midnight) / dayMilliseconds) * 100,
            width: Math.max(1.25, ((end - start) / dayMilliseconds) * 100),
            open: !session.check_out && session.is_ongoing,
        }]
    })

    if (intervals.length === 0) return null

    return (
        <div aria-hidden="true" className="border-b border-border bg-muted/35 px-5 py-3.5">
            <p className="mb-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
                Recorded time · PKT
            </p>
            <div className="relative h-3.5 overflow-hidden rounded-full border border-border bg-background">
                <div className="absolute inset-0 grid grid-cols-4 divide-x divide-border/70" />
                {intervals.map(({ id, left, width, open }) => (
                    <span
                        key={id}
                        className={cn('absolute inset-y-0 rounded-full', open ? 'bg-attendance-positive' : 'bg-primary')}
                        style={{ left: `${left}%`, width: `${width}%` }}
                    />
                ))}
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[0.625rem] tabular-nums text-muted-foreground">
                {dayTicks.map((tick) => (
                    <span key={tick}>{tick}</span>
                ))}
            </div>
        </div>
    )
}

function DailyHours({ summary, isLoading }: { summary?: DailySummary | null; isLoading: boolean }) {
    const worked = summary?.worked_hours
    const required = summary?.effective_required_hours ?? summary?.base_required_hours
    const core = summary?.core_hours_info
    const hasTarget = typeof required === 'number' && Number.isFinite(required) && required > 0
    const hasWorked = typeof worked === 'number' && Number.isFinite(worked) && worked >= 0
    const zeroBeforePunch = required === 0 && summary?.status === 'LEAVE' && !summary.sessions?.length
    const remaining = hasTarget && hasWorked ? Math.max(0, Math.round((required - worked) * 60)) : null
    const pct = hasTarget && hasWorked ? Math.min(100, (worked / required) * 100) : null

    return (
        <SectionPanel headingId="hours-heading" title="Daily target & policy">
            <div className="p-5">
                {isLoading ? (
                    <div role="status">
                        <span className="sr-only">Loading daily hours</span>
                        <Skeleton className="h-24 w-full" />
                    </div>
                ) : summary ? (
                    <div>
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <p className="flex flex-wrap items-baseline gap-2">
                                    <strong className="text-3xl leading-none font-semibold tracking-tight tabular-nums text-foreground">
                                        {formatDuration(worked)}
                                    </strong>
                                    <span className="text-sm text-muted-foreground">worked</span>
                                </p>
                                <p className="mt-1.5 text-xs font-medium tabular-nums text-muted-foreground">
                                    {hasTarget
                                        ? remaining === 0
                                            ? `${formatDuration(required)} requirement met`
                                            : `${formatDuration((remaining ?? 0) / 60)} remaining of ${formatDuration(required)}`
                                        : `${formatDuration(required)} required today`}
                                </p>
                            </div>
                            {hasTarget && <ProgressArc percent={pct} size={58} strokeWidth={5} />}
                        </div>

                        {hasTarget && <progress className="attendance-progress mt-4" max={100} value={pct ?? 0} />}

                        <dl className="mt-4 divide-y divide-border rounded-lg border border-border bg-muted/25 text-xs">
                            <div className="flex items-center justify-between px-3 py-2">
                                <dt className="text-muted-foreground">Core window</dt>
                                <dd className="font-mono font-medium tabular-nums text-foreground">
                                    {core ? `${coreTimeLabel(core.start)} – ${coreTimeLabel(core.end)}` : 'Not set'}
                                </dd>
                            </div>
                            {core && (
                                <div className="flex items-center justify-between px-3 py-2">
                                    <dt className="text-muted-foreground">Core status</dt>
                                    <dd>
                                        <StatusPill tone={summary.core_absence_hours > 0 ? 'warning' : 'positive'}>
                                            {summary.core_absence_hours > 0
                                                ? `${formatDuration(summary.core_absence_hours)} outside core`
                                                : 'Within core'}
                                        </StatusPill>
                                    </dd>
                                </div>
                            )}
                            {summary.violation_hours > 0 && (
                                <div className="flex items-center justify-between px-3 py-2">
                                    <dt className="text-muted-foreground">Violation</dt>
                                    <dd className="font-mono font-semibold text-attendance-warning tabular-nums">
                                        {formatDuration(summary.violation_hours)}
                                    </dd>
                                </div>
                            )}
                        </dl>

                        {zeroBeforePunch && (
                            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                                Zero hours are shown prior to your first check-in today. This does not record leave or absence.
                            </p>
                        )}
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">Daily target could not be loaded.</p>
                )}
            </div>
        </SectionPanel>
    )
}

function RecentWeekContext({ today }: { today: string }) {
    const monday = (() => {
        const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()
        return shiftAttendanceDay(today, -((weekday + 6) % 7))
    })()

    const { days, isLoading } = useAttendanceSummary(monday, today)
    const { requests } = useMyRequests()
    const recentRequests = (requests ?? []).slice(0, 3)

    return (
        <SectionPanel
            headingId="week-requests-context"
            title="This week & recent requests"
            action={
                <Link href="/my-work/timesheets" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                    Timesheets
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
            }
        >
            <div className="divide-y divide-border">
                <div className="px-5 py-3.5">
                    <p className="mb-2 text-xs font-medium text-muted-foreground">Recorded days since Monday</p>
                    {isLoading ? (
                        <Skeleton className="h-10 w-full" />
                    ) : days.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No prior recorded days in this week.</p>
                    ) : (
                        <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-7">
                            {Array.from({ length: 7 }, (_, i) => shiftAttendanceDay(monday, i)).map((d) => {
                                const rec = days.find((item) => item.date === d)
                                const isFuture = d > today
                                return (
                                    <li
                                        key={d}
                                        className={cn(
                                            'rounded-md border px-2 py-1.5 text-center font-mono text-[0.6875rem] tabular-nums',
                                            d === today ? 'border-primary/45 bg-accent text-accent-foreground' : 'border-border bg-muted/25 text-muted-foreground',
                                            isFuture && 'opacity-45',
                                        )}
                                    >
                                        <span className="block font-sans text-[0.625rem]">{attendanceShortDate(d).split(' ')[0]}</span>
                                        <span className="mt-0.5 block font-semibold text-foreground">
                                            {isFuture ? '—' : rec ? `${rec.worked_hours.toFixed(1)}h` : '0h'}
                                        </span>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>

                <div className="px-5 py-3.5">
                    <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-medium text-muted-foreground">Recent corrections</p>
                        <Link href="/my-work/requests" className="text-xs font-medium text-primary hover:underline">
                            All requests →
                        </Link>
                    </div>
                    {recentRequests.length === 0 ? (
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <FileText className="size-3.5" aria-hidden="true" />
                            No correction requests submitted.
                        </p>
                    ) : (
                        <ul className="space-y-1.5 text-xs">
                            {recentRequests.map((req) => (
                                <li key={req.request_id} className="flex items-center justify-between gap-2">
                                    <span className="truncate text-foreground">
                                        {attendanceShortDate(req.date_of_entry)} · {req.entry_type === 'CHECK_IN' ? 'In' : 'Out'}{' '}
                                        <span className="font-mono">{recordedAttendanceTime(req.proposed_time)}</span>
                                    </span>
                                    <StatusPill
                                        tone={req.status === 'APPROVED' ? 'positive' : req.status === 'REJECTED' ? 'negative' : 'warning'}
                                    >
                                        {req.status === 'APPROVED' ? 'Approved' : req.status === 'REJECTED' ? 'Rejected' : 'Pending'}
                                    </StatusPill>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </SectionPanel>
    )
}

function DayRecord({ day, time }: { day: string; time: string }) {
    const attendance = useAttendance(day)
    const { summary, isLoading: summaryLoading, error: summaryError, refetch } = useDailySummary(day)
    const isPending = attendance.isCheckingIn || attendance.isCheckingOut
    const isAvailable = !attendance.isLoading && !attendance.latestError
    const action = attendance.isCheckedIn ? 'Check out' : 'Check in'
    const lastEvent = attendance.latestEvent
    const status = attendance.isCheckedIn ? 'Checked in' : lastEvent ? 'Checked out' : 'Ready to check in'
    const progress = actionSteps[attendance.isCheckingIn ? attendance.checkInStep : attendance.checkOutStep]
    const mutationFailed = attendance.checkInError || attendance.checkOutError
    const sessions = summary?.sessions ?? []
    const summaryUnavailable = !summaryLoading && !summary

    return (
        <div className="space-y-6">
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_23rem]">
                <div className="space-y-6">
                    <SectionPanel
                        headingId="sessions-heading"
                        title="Today's sessions"
                        subtitle="Pakistan Standard Time"
                        count={sessions.length}
                    >
                        <RecordedTimeStrip day={day} time={time} sessions={sessions} />

                        {summary && summaryError && (
                            <ErrorBanner
                                message="Showing the last available summary. Refresh failed."
                                onRetry={() => void refetch()}
                                retryLabel="Retry summary"
                            />
                        )}

                        {summaryLoading ? (
                            <div role="status" className="p-5">
                                <span className="sr-only">Loading work sessions</span>
                                <Skeleton className="h-20 w-full" />
                            </div>
                        ) : summaryUnavailable ? (
                            <ErrorBanner
                                message="Work sessions and totals are unavailable."
                                onRetry={() => void refetch()}
                                retryLabel="Retry summary"
                            />
                        ) : sessions.length ? (
                            <AttendanceTimeline sessions={sessions} />
                        ) : (
                            <EmptyState
                                icon={<CalendarClock className="size-5" aria-hidden="true" />}
                                title="No attendance recorded today"
                                description={
                                    attendance.isCheckedIn
                                        ? 'Check-in recorded; session pairing will appear momentarily.'
                                        : 'Use Check In on the right to start recording today, or request a correction for a missed punch.'
                                }
                            />
                        )}
                    </SectionPanel>

                    <RecentWeekContext today={day} />
                </div>

                <div className="space-y-5">
                    <section aria-label="Attendance clock and action" className="cohesance-hero-band rounded-xl border border-border p-5">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="flex items-baseline gap-2">
                                    <span className="font-mono text-3xl leading-none font-semibold tracking-tight tabular-nums text-foreground">
                                        {time}
                                    </span>
                                    <span className="text-xs font-medium text-muted-foreground">PKT</span>
                                </div>
                                <div role="status" className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                    {isAvailable ? (
                                        <>
                                            <StatusPill tone={attendance.isCheckedIn ? 'positive' : 'neutral'} dot>
                                                {status}
                                            </StatusPill>
                                            {lastEvent && (
                                                <span className="font-mono tabular-nums text-muted-foreground">
                                                    {attendance.isCheckedIn ? 'since ' : 'at '}
                                                    {recordedAttendanceTime(lastEvent.event_timestamp)}
                                                </span>
                                            )}
                                        </>
                                    ) : attendance.latestError ? (
                                        <span className="text-attendance-warning">Status unavailable</span>
                                    ) : (
                                        <span className="text-muted-foreground">Checking status…</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-col gap-2">
                            {attendance.latestError ? (
                                <Button variant="outline" className="h-10 w-full" onClick={() => void attendance.refetchLatest()}>
                                    Retry status
                                </Button>
                            ) : (
                                <Button
                                    variant={attendance.isCheckedIn ? 'outline' : 'gold'}
                                    className={cn('h-10 w-full', attendance.isCheckedIn && 'border-primary/45 hover:bg-accent')}
                                    disabled={!isAvailable || isPending}
                                    onClick={() => (attendance.isCheckedIn ? attendance.checkOut() : attendance.checkIn())}
                                >
                                    {attendance.isCheckedIn ? (
                                        <LogOut className="size-4" aria-hidden="true" />
                                    ) : (
                                        <LogIn className="size-4" aria-hidden="true" />
                                    )}
                                    {isPending ? progress : action}
                                </Button>
                            )}
                            <MissingEntryModal
                                triggerLabel="Request correction for today"
                                initialDateStr={day}
                                triggerClassName="w-full justify-center"
                            />
                        </div>

                        {mutationFailed && !isPending && (
                            <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-3 py-2 text-xs text-attendance-warning">
                                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                                The action could not be confirmed. Check the recorded status before trying again.
                            </p>
                        )}
                    </section>

                    <DailyHours summary={summary} isLoading={summaryLoading} />
                </div>
            </div>
        </div>
    )
}

export function AttendanceToday() {
    const { day, time } = useAttendanceClock()

    return (
        <MyWorkShell
            actions={
                day ? (
                    <MissingEntryModal
                        triggerLabel="Request correction"
                        initialDateStr={day}
                        triggerClassName="border-border bg-card hover:border-primary/45 hover:bg-accent"
                    />
                ) : undefined
            }
        >
            {day ? (
                <DayRecord day={day} time={time} />
            ) : (
                <p role="status" className="text-sm text-muted-foreground">Loading attendance…</p>
            )}
        </MyWorkShell>
    )
}
