'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CalendarDays, List } from 'lucide-react'
import { AttendanceTimeline } from '@/components/attendance/AttendanceTimeline'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { useMonthlyAttendance } from '@/components/attendance/MyMonthlyStats'
import { MyWorkShell } from '@/components/attendance/MyWorkShell'
import {
    ErrorBanner,
    SectionPanel,
    StatusPill,
    TelemetryCell,
    TelemetryStrip,
} from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useAttendanceSummary, type DailySummaryItem } from '@/hooks/useAttendanceSummary'
import {
    attendanceDateLabel,
    attendanceShortDate,
    formatDuration,
    isAttendanceDate,
    recordedAttendanceTime,
    shiftAttendanceDay,
} from '@/lib/attendance-day'
import { cn } from '@/lib/utils'

type DateRange = { from: string; to: string }
type ViewMode = 'list' | 'calendar'

function defaultRange(today: string): DateRange {
    const weekday = new Date(today + 'T00:00:00Z').getUTCDay()
    return { from: shiftAttendanceDay(today, -((weekday + 6) % 7)), to: today }
}

function validRange({ from, to }: DateRange, today: string) {
    return isAttendanceDate(from) && isAttendanceDate(to) && from <= to && to <= today
}

function dayStatusMeta(day: DailySummaryItem, today: string) {
    const required = day.effective_required_hours ?? day.base_required_hours
    const overtime = day.worked_hours - required
    const exception = day.exception_type === 'OFF_DAY' ? 'Day off' : day.exception_type === 'WEEKEND' ? 'Weekend' : 'Holiday'

    if (day.status === 'OK') {
        return {
            label: overtime > 0 ? `Overtime +${formatDuration(overtime)}` : 'Present',
            tone: 'positive' as const,
        }
    }
    if (day.status === 'VIOLATION') {
        return day.date === today
            ? { label: 'In progress', tone: 'gold' as const }
            : {
                label: `Violation${day.violation_hours > 0 ? ` · ${formatDuration(day.violation_hours)}` : ''}`,
                tone: 'warning' as const,
            }
    }
    if (day.status === 'WEEKEND') {
        return { label: day.worked_hours > 0 ? 'Weekend worked' : 'Weekend', tone: 'neutral' as const }
    }
    if (day.status === 'EXCEPTION_DAY') {
        return { label: day.worked_hours > 0 ? `Worked (${exception})` : exception, tone: 'gold' as const }
    }
    return { label: 'No attendance', tone: 'neutral' as const }
}

function HistoryFilters({
    range,
    today,
    viewMode,
    onViewChange,
    onApply,
}: {
    range: DateRange
    today: string
    viewMode: ViewMode
    onViewChange: (mode: ViewMode) => void
    onApply: (range: DateRange) => void
}) {
    const [from, setFrom] = useState(range.from)
    const [to, setTo] = useState(range.to)
    const [error, setError] = useState('')

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!validRange({ from, to }, today)) {
            setError('Choose a start date on or before the end date, through today in PKT.')
            return
        }
        setError('')
        onApply({ from, to })
    }

    return (
        <form
            noValidate
            onSubmit={submit}
            className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4"
        >
            <div className="flex flex-wrap items-end gap-3">
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                    From
                    <Input
                        type="date"
                        name="from"
                        required
                        max={today}
                        value={from}
                        onChange={(event) => setFrom(event.target.value)}
                        aria-invalid={!!error}
                        aria-describedby={error ? 'range-error' : undefined}
                        className="h-10"
                    />
                </label>
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                    To
                    <Input
                        type="date"
                        name="to"
                        required
                        max={today}
                        value={to}
                        onChange={(event) => setTo(event.target.value)}
                        aria-invalid={!!error}
                        aria-describedby={error ? 'range-error' : undefined}
                        className="h-10"
                    />
                </label>
                <Button type="submit" variant="gold" className="h-10">
                    Apply dates
                </Button>
                <label className="min-w-0">
                    <span className="sr-only">Quick range</span>
                    <select
                        className="h-10 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        value=""
                        onChange={(event) => {
                            if (event.target.value === 'week') onApply(defaultRange(today))
                            else if (event.target.value !== '') {
                                onApply({ from: shiftAttendanceDay(today, -Number(event.target.value)), to: today })
                            }
                        }}
                    >
                        <option value="">Quick range…</option>
                        <option value="week">This week</option>
                        <option value="0">Today</option>
                        {[7, 14, 30, 60, 90].map((days) => (
                            <option key={days} value={days}>
                                Last {days} days
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div
                role="group"
                aria-label="Timesheet view mode"
                className="inline-flex rounded-lg border border-border bg-muted/45 p-0.5 text-xs"
            >
                <button
                    type="button"
                    aria-pressed={viewMode === 'list'}
                    onClick={() => onViewChange('list')}
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                        viewMode === 'list'
                            ? 'bg-accent text-accent-foreground border border-primary/35'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    <List className="size-3.5" aria-hidden="true" />
                    List
                </button>
                <button
                    type="button"
                    aria-pressed={viewMode === 'calendar'}
                    onClick={() => onViewChange('calendar')}
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                        viewMode === 'calendar'
                            ? 'bg-accent text-accent-foreground border border-primary/35'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    Calendar
                </button>
            </div>

            {error && (
                <p role="alert" id="range-error" className="w-full text-xs text-attendance-warning">
                    {error}
                </p>
            )}
        </form>
    )
}

function DayInspectorPanel({
    selectedDay,
    today,
}: {
    selectedDay: DailySummaryItem | null
    today: string
}) {
    if (!selectedDay) {
        return (
            <SectionPanel headingId="day-inspector-heading" title="Selected day">
                <p className="p-5 text-sm text-muted-foreground">
                    Select any day from the list or calendar to inspect sessions, policy target, and submit a correction.
                </p>
            </SectionPanel>
        )
    }

    const sessions = selectedDay.sessions ?? []
    const required = selectedDay.effective_required_hours ?? selectedDay.base_required_hours
    const statusInfo = dayStatusMeta(selectedDay, today)
    const minEligibleDay = shiftAttendanceDay(today, -7)
    const isEligibleForCorrection = selectedDay.date >= minEligibleDay && selectedDay.date <= today

    return (
        <SectionPanel
            headingId="day-inspector-heading"
            title={attendanceDateLabel(selectedDay.date)}
            action={<StatusPill tone={statusInfo.tone}>{statusInfo.label}</StatusPill>}
        >
            <div className="divide-y divide-border">
                <dl className="grid grid-cols-3 gap-2 px-5 py-3.5 text-xs">
                    <div>
                        <dt className="text-muted-foreground">Worked</dt>
                        <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                            {formatDuration(selectedDay.worked_hours)}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Required</dt>
                        <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                            {formatDuration(required)}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Violation</dt>
                        <dd
                            className={cn(
                                'mt-0.5 font-mono text-sm font-semibold tabular-nums',
                                selectedDay.violation_hours > 0 ? 'text-attendance-warning' : 'text-foreground',
                            )}
                        >
                            {formatDuration(selectedDay.violation_hours)}
                        </dd>
                    </div>
                </dl>

                {sessions.length > 0 ? (
                    <AttendanceTimeline
                        sessions={sessions.map((session) => ({
                            ...session,
                            is_ongoing: selectedDay.date === today && !session.check_out && !session.is_orphan,
                        }))}
                    />
                ) : (
                    <p className="px-5 py-4 text-sm text-muted-foreground">
                        {selectedDay.status === 'WEEKEND'
                            ? 'Policy weekend day with no recorded attendance.'
                            : selectedDay.status === 'EXCEPTION_DAY'
                                ? 'Policy exception day with no recorded attendance.'
                                : 'No recorded attendance punches for this date.'}
                    </p>
                )}

                <div className="flex flex-col gap-2 px-5 py-4">
                    {isEligibleForCorrection ? (
                        <MissingEntryModal
                            triggerLabel={`Request correction for ${attendanceShortDate(selectedDay.date)}`}
                            triggerVariant="gold"
                            initialDateStr={selectedDay.date}
                            triggerClassName="w-full justify-center"
                        />
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            Correction requests are permitted only for dates within the last 7 PKT days.
                        </p>
                    )}
                </div>
            </div>
        </SectionPanel>
    )
}

function CalendarView({
    days,
    today,
    selectedDate,
    onSelect,
}: {
    days: DailySummaryItem[]
    today: string
    selectedDate: string | null
    onSelect: (date: string) => void
}) {
    const ordered = [...days].sort((a, b) => a.date.localeCompare(b.date))
    const firstDate = ordered[0]?.date
    const mondayOffset = firstDate
        ? ((new Date(`${firstDate}T00:00:00Z`).getUTCDay() + 6) % 7)
        : 0

    return (
        <div className="p-4">
            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[0.6875rem] font-medium text-muted-foreground">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <span key={d}>{d}</span>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: mondayOffset }, (_, idx) => (
                    <div key={`pad-${idx}`} aria-hidden="true" className="min-h-20 rounded-lg border border-transparent" />
                ))}
                {ordered.map((day) => {
                    const selected = selectedDate === day.date
                    const meta = dayStatusMeta(day, today)
                    return (
                        <button
                            key={day.date}
                            type="button"
                            onClick={() => onSelect(day.date)}
                            aria-pressed={selected}
                            className={cn(
                                'flex min-h-20 flex-col justify-between rounded-lg border p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                                selected
                                    ? 'cohesance-row-selected border-primary'
                                    : 'border-border bg-muted/20 hover:bg-muted/45',
                            )}
                        >
                            <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                                    {day.date.slice(8)}
                                </span>
                                {day.violation_hours > 0 && (
                                    <span className="size-1.5 rounded-full bg-attendance-warning" aria-label="Violation" />
                                )}
                            </div>
                            <div className="space-y-0.5">
                                <p className="font-mono text-xs font-semibold tabular-nums text-foreground">
                                    {formatDuration(day.worked_hours)}
                                </p>
                                <p className="truncate text-[0.625rem] text-muted-foreground">{meta.label}</p>
                            </div>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

function MonthToDate({ today }: { today: string }) {
    const { stats, yesterdayStr, isLoading, error, refetch } = useMonthlyAttendance(today)

    return (
        <details className="overflow-hidden rounded-xl border border-border bg-card">
            <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm font-semibold hover:bg-muted/25 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                <span>Month-to-date completed-day summary</span>
                {stats && (
                    <span className="text-xs font-medium text-muted-foreground">
                        Through {attendanceShortDate(yesterdayStr)} (cutoff before today)
                    </span>
                )}
            </summary>
            <div className="border-t border-border p-5">
                {error && (
                    <ErrorBanner
                        message="Could not refresh month-to-date totals."
                        onRetry={() => void refetch()}
                        retryLabel="Retry month"
                    />
                )}
                {isLoading && <p role="status" className="text-sm text-muted-foreground">Loading month-to-date totals…</p>}
                {!isLoading && !stats && !error && (
                    <p className="text-sm text-muted-foreground">No completed dates in the month-to-date summary.</p>
                )}
                {stats && (
                    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {[
                            ['Worked', formatDuration(stats.totalWorkedHours)],
                            ['Daily average', formatDuration(stats.avgDailyHours)],
                            ['Required', formatDuration(stats.expectedHours)],
                            ['Completion', `${stats.attendanceRate.toFixed(0)}%`],
                            ['Days worked', `${stats.daysWorked} of ${stats.workingDays}`],
                            ['Compliant days', stats.daysOK],
                            ['Violation days', stats.daysWithViolations],
                            ['Unrecorded days', stats.leaveDays],
                            ['Current streak', stats.streak],
                            ['Violation hours', formatDuration(stats.totalViolationHours)],
                            [
                                stats.netViolationHours < 0 ? 'Compensatory credit' : 'Net violation hours',
                                stats.netViolationHours < 0
                                    ? `+${formatDuration(Math.abs(stats.netViolationHours))}`
                                    : formatDuration(stats.netViolationHours),
                            ],
                        ].map(([label, value]) => (
                            <div key={String(label)} className="rounded-lg border border-border bg-muted/25 px-3.5 py-2.5">
                                <dt className="text-xs text-muted-foreground">{label}</dt>
                                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">{value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </div>
        </details>
    )
}

function HistoryResults({
    range,
    today,
    viewMode,
}: {
    range: DateRange
    today: string
    viewMode: ViewMode
}) {
    const { summary, days, isLoading, error, refetch } = useAttendanceSummary(range.from, range.to)
    const sortedDays = useMemo(() => [...days].sort((a, b) => b.date.localeCompare(a.date)), [days])
    const [selectedDate, setSelectedDate] = useState<string | null>(null)
    const activeDay = useMemo(
        () => sortedDays.find((d) => d.date === selectedDate) ?? sortedDays[0] ?? null,
        [sortedDays, selectedDate],
    )

    return (
        <div className="space-y-5">
            {summary && (
                <TelemetryStrip label="Range attendance totals" columns={5}>
                    <TelemetryCell label="Worked" value={formatDuration(summary.total_worked_hours)} />
                    <TelemetryCell label="Required" value={formatDuration(summary.total_required_hours)} />
                    <TelemetryCell label="Violation" value={formatDuration(summary.total_violation_hours)} />
                    <TelemetryCell label="Compensatory" value={formatDuration(summary.total_compensatory_hours)} />
                    <TelemetryCell
                        label={summary.net_violation_hours < 0 ? 'Net credit' : 'Net violation'}
                        value={
                            summary.net_violation_hours < 0
                                ? `+${formatDuration(Math.abs(summary.net_violation_hours))}`
                                : formatDuration(summary.net_violation_hours)
                        }
                        detail={`${summary.total_leaves} unrecorded`}
                    />
                </TelemetryStrip>
            )}

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_23rem]">
                <SectionPanel
                    headingId="history-results"
                    title="Daily records"
                    subtitle={`${attendanceShortDate(range.from)} – ${attendanceShortDate(range.to)} · PKT`}
                    count={days.length}
                >
                    {error && (
                        <ErrorBanner
                            message={summary ? 'Refresh failed. Showing the last available results.' : 'Could not load daily records.'}
                            onRetry={() => void refetch()}
                            retryLabel="Retry records"
                        />
                    )}
                    {isLoading && <p role="status" className="p-5 text-sm text-muted-foreground">Loading daily records…</p>}
                    {summary && (
                        sortedDays.length === 0 ? (
                            <p className="p-5 text-sm text-muted-foreground">No daily records in this range.</p>
                        ) : viewMode === 'calendar' ? (
                            <CalendarView
                                days={days}
                                today={today}
                                selectedDate={activeDay?.date ?? null}
                                onSelect={(d) => setSelectedDate(d)}
                            />
                        ) : (
                            <>
                                <div
                                    aria-hidden="true"
                                    className="hidden grid-cols-[1.1fr_.65fr_.65fr_.75fr_.75fr_1.3fr] gap-2 border-b border-border bg-muted/35 px-5 py-2.5 text-xs font-medium text-muted-foreground sm:grid"
                                >
                                    <span>Date</span>
                                    <span>In</span>
                                    <span>Out</span>
                                    <span>Worked</span>
                                    <span>Required</span>
                                    <span>Status</span>
                                </div>
                                <ul className="divide-y divide-border">
                                    {sortedDays.map((day) => {
                                        const sessions = day.sessions ?? []
                                        const first = sessions[0]?.check_in ?? day.first_check_in
                                        const last = sessions.length ? sessions[sessions.length - 1].check_out : day.last_check_out
                                        const required = day.effective_required_hours ?? day.base_required_hours
                                        const statusInfo = dayStatusMeta(day, today)
                                        const selected = activeDay?.date === day.date

                                        return (
                                            <li key={day.date}>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedDate(day.date)}
                                                    aria-pressed={selected}
                                                    className={cn(
                                                        'grid min-h-12 w-full grid-cols-3 items-center gap-x-2 gap-y-2 px-4 py-3 text-left text-xs tabular-nums transition-colors hover:bg-muted/35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:grid-cols-[1.1fr_.65fr_.65fr_.75fr_.75fr_1.3fr] sm:px-5 sm:text-sm',
                                                        selected && 'cohesance-row-selected',
                                                    )}
                                                >
                                                    <time dateTime={day.date} className="font-medium text-foreground">
                                                        {attendanceShortDate(day.date)}
                                                    </time>
                                                    <span className="font-mono text-muted-foreground">
                                                        {first ? recordedAttendanceTime(first) : '—'}
                                                    </span>
                                                    <span className="font-mono text-muted-foreground">
                                                        {last ? recordedAttendanceTime(last) : '—'}
                                                    </span>
                                                    <span className="font-mono font-semibold text-foreground">
                                                        {formatDuration(day.worked_hours)}
                                                    </span>
                                                    <span className="font-mono text-muted-foreground">
                                                        {formatDuration(required)}
                                                    </span>
                                                    <span>
                                                        <StatusPill tone={statusInfo.tone}>{statusInfo.label}</StatusPill>
                                                    </span>
                                                </button>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </>
                        )
                    )}
                </SectionPanel>

                <DayInspectorPanel selectedDay={activeDay} today={today} />
            </div>
        </div>
    )
}

export function PersonalHistory() {
    const router = useRouter()
    const pathname = usePathname()
    const search = useSearchParams()
    const { day: today } = useAttendanceClock()
    const [viewMode, setViewMode] = useState<ViewMode>('list')
    const requested = { from: search.get('from') ?? '', to: search.get('to') ?? '' }
    const valid = today ? validRange(requested, today) : false
    const range = today ? (valid ? requested : defaultRange(today)) : null

    function apply({ from, to }: DateRange) {
        if (requested.from === from && requested.to === to) return
        const base = pathname.startsWith('/attendance/') ? '/attendance/history' : '/my-work/timesheets'
        router.push(`${base}?${new URLSearchParams({ from, to })}`, { scroll: false })
    }

    return (
        <MyWorkShell>
            {today && range ? (
                <div className="flex flex-col gap-5">
                    {!valid && (search.has('from') || search.has('to')) && (
                        <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                            That date range is invalid. Showing this week in PKT.
                        </p>
                    )}
                    <HistoryFilters
                        key={`filters:${range.from}:${range.to}`}
                        range={range}
                        today={today}
                        viewMode={viewMode}
                        onViewChange={setViewMode}
                        onApply={apply}
                    />
                    <HistoryResults key={`results:${range.from}:${range.to}`} range={range} today={today} viewMode={viewMode} />
                    <MonthToDate today={today} />
                </div>
            ) : (
                <p role="status" className="text-sm text-muted-foreground">Loading attendance history…</p>
            )}
        </MyWorkShell>
    )
}
