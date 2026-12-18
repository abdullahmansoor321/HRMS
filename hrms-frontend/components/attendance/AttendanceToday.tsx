'use client'

import { CircleAlert } from 'lucide-react'
import { AttendanceTimeline } from '@/components/attendance/AttendanceTimeline'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAttendance } from '@/hooks/useAttendance'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useDailySummary, type DailySummary } from '@/hooks/useDailySummary'
import { attendanceDateLabel, attendanceInstant, recordedAttendanceTime, formatDuration } from '@/lib/attendance-day'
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
        const end = Math.min(midnight + dayMilliseconds, session.check_out
            ? attendanceInstant(session.check_out)
            : session.is_ongoing ? now : NaN)

        if (!(end > start)) return []
        return [{
            id: `${session.check_in}-${session.check_out}`,
            left: (start - midnight) / dayMilliseconds * 100,
            width: (end - start) / dayMilliseconds * 100,
            open: !session.check_out && session.is_ongoing,
        }]
    })

    if (intervals.length === 0) return null

    return (
        <div aria-hidden="true" className="border-t border-border bg-background/45 px-4 py-3 sm:px-5">
            <p className="mb-2 text-[0.6875rem] font-semibold text-muted-foreground">Recorded time · PKT</p>
            <div className="relative h-4 overflow-hidden rounded-sm border border-border bg-background">
                <div className="absolute inset-0 grid grid-cols-4 divide-x divide-border" />
                {intervals.map(({ id, left, width, open }) => (
                    <span
                        key={id}
                        className={cn('absolute inset-y-0', open ? 'bg-attendance-positive' : 'bg-primary')}
                        style={{ left: `${left}%`, width: `${width}%` }}
                    />
                ))}
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[0.625rem] tabular-nums text-muted-foreground">
                {dayTicks.map((tick) => <span key={tick}>{tick}</span>)}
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

    return (
        <section aria-labelledby="hours-heading" className="self-start rounded-xl border border-border bg-card p-4 md:col-start-2">
            <h2 id="hours-heading" className="text-lg font-semibold tracking-tight">Daily hours</h2>
            {isLoading ? (
                <div role="status" className="mt-5">
                    <span className="sr-only">Loading daily hours</span>
                    <Skeleton className="h-16 w-full motion-reduce:animate-none" />
                </div>
            ) : summary ? (
                <div className="mt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
                        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <strong className="text-[2rem] leading-none font-semibold tracking-tight tabular-nums">{formatDuration(worked)}</strong>
                            <span className="text-sm text-muted-foreground">worked</span>
                        </p>
                        <p className="text-sm font-medium tabular-nums">{formatDuration(required)} required</p>
                    </div>
                    {hasTarget && hasWorked && (
                        <div className="mt-4">
                            <progress
                                className="attendance-progress"
                                aria-label="Worked hours toward required hours"
                                aria-valuetext={formatDuration(worked) + ' worked of ' + formatDuration(required) + ' required'}
                                max={required}
                                value={Math.min(worked, required)}
                            />
                            <p className="mt-2 text-xs text-muted-foreground">
                                {remaining === 0 ? 'Daily requirement met' : formatDuration((remaining ?? 0) / 60) + ' remaining'}
                            </p>
                        </div>
                    )}
                    {zeroBeforePunch && (
                        <p className="mt-3 max-w-58 text-xs leading-5 text-muted-foreground">
                            The daily summary reports 0h required before any attendance is recorded.
                        </p>
                    )}
                    <dl className="mt-5 border-t border-border pt-4">
                        <dt className="text-xs font-semibold text-muted-foreground">Configured core hours</dt>
                        <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                            {core ? coreTimeLabel(core.start) + ' – ' + coreTimeLabel(core.end) : 'Not configured'}
                        </dd>
                    </dl>
                </div>
            ) : (
                <p className="mt-3 text-sm text-muted-foreground">Daily hours are unavailable.</p>
            )}
        </section>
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
        <div className="mx-auto max-w-[68rem]">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.045em] sm:text-[2.625rem]">Today</h1>
                    <time dateTime={day} className="mt-2 block text-sm text-muted-foreground">{attendanceDateLabel(day)}</time>
                </div>
            </header>
            <div className="mt-4 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_19rem] md:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border border-border bg-accent p-3 sm:px-4 md:col-start-2">
                    <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                            <span className="font-mono text-[2rem] leading-none font-semibold tracking-[-0.07em] tabular-nums text-accent-foreground sm:text-[2.75rem]">{time}</span>
                            <span className="text-xs font-medium text-muted-foreground">PKT</span>
                        </div>
                        <p role="status" className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                            {isAvailable ? (
                                <>
                                    <span className={cn(
                                        'inline-flex items-center gap-1.5 font-semibold',
                                        attendance.isCheckedIn ? 'text-attendance-positive' : 'text-foreground',
                                    )}>
                                        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                                        {status}
                                    </span>
                                    {lastEvent && <span className="tabular-nums">{attendance.isCheckedIn ? 'since ' : 'at '}{recordedAttendanceTime(lastEvent.event_timestamp)}</span>}
                                </>
                            ) : attendance.latestError ? 'Status unavailable' : 'Checking attendance status…'}
                        </p>
                    </div>
                    {attendance.latestError ? (
                        <Button variant="outline" className="h-11" onClick={() => void attendance.refetchLatest()}>Retry status</Button>
                    ) : (
                        <Button
                            className="h-11 min-w-[6.5rem] px-3.5"
                            disabled={!isAvailable || isPending}
                            onClick={() => attendance.isCheckedIn ? attendance.checkOut() : attendance.checkIn()}
                        >
                            {action}
                        </Button>
                    )}
                    {isPending && <p role="status" className="col-span-2 border-t border-border pt-2 text-xs text-muted-foreground">{progress}</p>}
                    {mutationFailed && !isPending && (
                        <p role="alert" className="col-span-2 flex items-start gap-2 rounded-md bg-attendance-warning-surface px-3 py-2.5 text-sm text-attendance-warning">
                            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                            The action could not be confirmed. Check the recorded status before trying again.
                        </p>
                    )}
                </div>
                <section aria-labelledby="sessions-heading" className="min-w-0 overflow-hidden rounded-xl border border-border bg-card md:col-start-1 md:row-span-2 md:row-start-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-4">
                        <div>
                            <h2 id="sessions-heading" className="text-lg font-semibold tracking-tight">Work log</h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {sessions.length ? sessions.length + (sessions.length === 1 ? ' session' : ' sessions') + ' in PKT' : 'Pakistan Standard Time'}
                            </p>
                        </div>
                        <MissingEntryModal
                            triggerLabel="Request a correction"
                            triggerClassName="border-input bg-card shadow-none dark:bg-card dark:hover:bg-accent"
                        />
                    </div>
                    <RecordedTimeStrip day={day} time={time} sessions={sessions} />
                    <div className="overflow-hidden border-t border-border">
                        {summary && summaryError && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 text-sm">
                                <p role="status" className="text-attendance-warning">Showing the last available summary. Refresh failed.</p>
                                <Button variant="outline" className="h-11" onClick={() => void refetch()}>Retry summary</Button>
                            </div>
                        )}
                        {summaryLoading ? (
                            <div role="status" className="p-4 sm:p-5">
                                <span className="sr-only">Loading work sessions</span>
                                <Skeleton className="h-14 w-full motion-reduce:animate-none" />
                            </div>
                        ) : summaryUnavailable ? (
                            <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm sm:px-5">
                                <p role="status" className="flex items-center gap-2 text-attendance-warning">
                                    <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                                    Work sessions and totals are unavailable.
                                </p>
                                <Button variant="outline" className="h-11" onClick={() => void refetch()}>Retry summary</Button>
                            </div>
                        ) : sessions.length ? (
                            <AttendanceTimeline sessions={sessions} />
                        ) : (
                            <div className="flex items-start gap-3 p-4 sm:p-5">
                                <span aria-hidden="true" className="mt-1 size-3 shrink-0 rounded-full border-2 border-input" />
                                <div>
                                    <p className="text-sm font-semibold">No sessions recorded</p>
                                    <p className="mt-1 text-sm text-muted-foreground">Recorded check-ins and check-outs will appear here.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
                <DailyHours summary={summary} isLoading={summaryLoading} />
            </div>
        </div>
    )
}

export function AttendanceToday() {
    const { day, time } = useAttendanceClock()

    return day ? <DayRecord day={day} time={time} /> : (
        <>
            <h1 className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.045em] sm:text-[2.625rem]">Today</h1>
            <p role="status" className="mt-5 text-sm text-muted-foreground">Loading attendance…</p>
        </>
    )
}
