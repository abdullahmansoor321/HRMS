'use client'

import { useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AttendanceTimeline } from '@/components/attendance/AttendanceTimeline'
import { useMonthlyAttendance } from '@/components/attendance/MyMonthlyStats'
import { Button } from '@/components/ui/button'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useAttendanceSummary, type DailySummaryItem } from '@/hooks/useAttendanceSummary'
import {
    attendanceShortDate, formatDuration, isAttendanceDate, recordedAttendanceTime, shiftAttendanceDay,
} from '@/lib/attendance-day'
import { cn } from '@/lib/utils'

type DateRange = { from: string; to: string }

function defaultRange(today: string): DateRange {
    const weekday = new Date(today + 'T00:00:00Z').getUTCDay()
    return { from: shiftAttendanceDay(today, -((weekday + 6) % 7)), to: today }
}

function validRange({ from, to }: DateRange, today: string) {
    return isAttendanceDate(from) && isAttendanceDate(to) && from <= to && to <= today
}

function HistoryFilters({ range, today, onApply }: {
    range: DateRange
    today: string
    onApply: (range: DateRange) => void
}) {
    const [from, setFrom] = useState(range.from)
    const [to, setTo] = useState(range.to)
    const [error, setError] = useState('')
    const field = 'h-11 min-w-0 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring'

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
        <form noValidate onSubmit={submit} className="grid grid-cols-2 items-end gap-3 rounded-lg border border-border bg-card p-3 sm:flex sm:flex-wrap sm:p-4">
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold">
                From
                <input type="date" name="from" required max={today} value={from} onChange={event => setFrom(event.target.value)}
                    aria-invalid={!!error} aria-describedby={error ? 'range-error' : undefined} className={field} />
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold">
                To
                <input type="date" name="to" required max={today} value={to} onChange={event => setTo(event.target.value)}
                    aria-invalid={!!error} aria-describedby={error ? 'range-error' : undefined} className={field} />
            </label>
            <Button type="submit" className="h-11">Apply dates</Button>
            <label className="min-w-0 sm:ml-auto">
                <span className="sr-only">Quick range</span>
                <select className={cn(field, 'w-full')} value="" onChange={event => {
                    if (event.target.value === 'week') onApply(defaultRange(today))
                    else if (event.target.value !== '') onApply({ from: shiftAttendanceDay(today, -Number(event.target.value)), to: today })
                }}>
                    <option value="">Quick range</option>
                    <option value="week">This week</option>
                    <option value="0">Today</option>
                    {[7, 14, 30, 60, 90].map(days => <option key={days} value={days}>Last {days} days</option>)}
                </select>
            </label>
            {error && <p role="alert" id="range-error" className="col-span-2 w-full text-sm text-attendance-warning">{error}</p>}
        </form>
    )
}

function DayRecord({ day, today }: { day: DailySummaryItem; today: string }) {
    const sessions = day.sessions ?? []
    const first = sessions[0]?.check_in ?? day.first_check_in
    const last = sessions.length ? sessions[sessions.length - 1].check_out : day.last_check_out
    const required = day.effective_required_hours ?? day.base_required_hours
    const overtime = day.worked_hours - required
    const exception = day.exception_type === 'OFF_DAY' ? 'Day off' : day.exception_type === 'WEEKEND' ? 'Weekend' : 'Holiday'
    const status = {
        OK: overtime > 0 ? 'Overtime +' + formatDuration(overtime) : 'Present',
        VIOLATION: day.date === today ? 'In progress' : 'Violation' + (day.violation_hours > 0 ? ' · ' + formatDuration(day.violation_hours) : ''),
        NO_ATTENDANCE: 'No attendance',
        LEAVE: 'No attendance',
        WEEKEND: day.worked_hours > 0 ? 'Weekend worked' : 'Weekend',
        EXCEPTION_DAY: day.worked_hours > 0 ? 'Worked on ' + exception.toLowerCase() : exception,
    }[day.status]
    const metrics = (
        <>
            <time dateTime={day.date} className="font-semibold">{attendanceShortDate(day.date)}</time>
            <span><span className="text-xs text-muted-foreground sm:sr-only">In </span>{first ? recordedAttendanceTime(first) : '—'}</span>
            <span><span className="text-xs text-muted-foreground sm:sr-only">Out </span>{last ? recordedAttendanceTime(last) : '—'}</span>
            <span><span className="text-xs text-muted-foreground sm:sr-only">Worked </span>{formatDuration(day.worked_hours)}</span>
            <span><span className="text-xs text-muted-foreground sm:sr-only">Required </span>{formatDuration(required)}</span>
            <span className={cn('font-medium', day.status === 'VIOLATION' && day.date !== today && 'text-attendance-warning', day.status === 'OK' && 'text-attendance-positive')}>
                {status ?? 'Unavailable'}
            </span>
        </>
    )
    const layout = 'grid min-h-12 grid-cols-3 items-center gap-x-2 gap-y-2 px-3 py-3 text-xs tabular-nums sm:grid-cols-[1.25fr_.75fr_.75fr_.8fr_.8fr_1.4fr_6.5rem] sm:px-4 sm:text-sm'
    return (
        <li>
            {sessions.length ? (
                <details className="group">
                    <summary className={cn(layout, 'cursor-pointer list-none hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring')}>
                        {metrics}
                        <span className="col-span-3 text-xs font-semibold text-primary sm:col-span-1">Sessions ({sessions.length})</span>
                    </summary>
                    <div className="border-t border-border bg-muted">
                        <AttendanceTimeline sessions={sessions.map(session => ({
                            ...session, is_ongoing: day.date === today && !session.check_out && !session.is_orphan,
                        }))} />
                    </div>
                </details>
            ) : <div className={layout}>{metrics}</div>}
        </li>
    )
}

function MonthToDate({ today }: { today: string }) {
    const { stats, yesterdayStr, isLoading, error, refetch } = useMonthlyAttendance(today)
    return (
        <details className="rounded-lg border border-border bg-card">
            <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                Month-to-date summary
                {stats && <span className="text-xs font-medium text-muted-foreground">Through {attendanceShortDate(yesterdayStr)}</span>}
            </summary>
            <div className="border-t border-border p-4">
                {error && <p role="status" className="flex flex-wrap items-center gap-3 text-sm text-attendance-warning">
                    Could not refresh month-to-date totals. <Button variant="outline" onClick={() => void refetch()}>Retry month</Button>
                </p>}
                {isLoading && <p role="status" className="text-sm text-muted-foreground">Loading month-to-date totals…</p>}
                {!isLoading && !stats && !error && <p className="text-sm text-muted-foreground">No completed dates in the month-to-date summary.</p>}
                {stats && <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                        ['Worked', formatDuration(stats.totalWorkedHours)],
                        ['Daily average', formatDuration(stats.avgDailyHours)],
                        ['Required', formatDuration(stats.expectedHours)],
                        ['Completion', stats.attendanceRate.toFixed(0) + '%'],
                        ['Days worked', stats.daysWorked + ' of ' + stats.workingDays],
                        ['Compliant days', stats.daysOK],
                        ['Violation days', stats.daysWithViolations],
                        ['Days without attendance', stats.leaveDays],
                        ['Current streak', stats.streak],
                        ['Violation hours', formatDuration(stats.totalViolationHours)],
                        ['Net violation hours', formatDuration(stats.netViolationHours)],
                    ].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-semibold tabular-nums">{value}</dd></div>)}
                </dl>}
            </div>
        </details>
    )
}

function HistoryResults({ range, today }: { range: DateRange; today: string }) {
    const { summary, days, isLoading, error, refetch } = useAttendanceSummary(range.from, range.to)
    const sortedDays = [...days].sort((a, b) => b.date.localeCompare(a.date))
    return (
        <section className="overflow-hidden rounded-lg border border-border bg-card" aria-labelledby="history-results">
            <div className="flex flex-wrap items-end justify-between gap-2 p-4">
                <div>
                    <h2 id="history-results" className="text-lg font-semibold">Daily records</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">{attendanceShortDate(range.from)} to {attendanceShortDate(range.to)} in PKT</p>
                </div>
                {summary && <p className="text-xs text-muted-foreground">{days.length} {days.length === 1 ? 'day' : 'days'}</p>}
            </div>
            {error && <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3 text-sm">
                <p role="status" className="text-attendance-warning">{summary ? 'Refresh failed. Showing the last available results.' : 'Could not load daily records.'}</p>
                <Button variant="outline" onClick={() => void refetch()}>Retry records</Button>
            </div>}
            {isLoading && <p role="status" className="border-t border-border p-4 text-sm text-muted-foreground">Loading daily records…</p>}
            {summary && (
                <>
                    <dl className="grid grid-cols-2 gap-3 border-t border-border bg-muted px-4 py-3 sm:grid-cols-3 lg:grid-cols-6">
                        {[
                            ['Worked', formatDuration(summary.total_worked_hours)],
                            ['Required', formatDuration(summary.total_required_hours)],
                            ['Violation hours', formatDuration(summary.total_violation_hours)],
                            ['Compensatory', formatDuration(summary.total_compensatory_hours)],
                            ['Net violation hours', formatDuration(summary.net_violation_hours)],
                            ['No-attendance days', summary.total_leaves],
                        ].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-semibold tabular-nums">{value}</dd></div>)}
                    </dl>
                    {sortedDays.length ? (
                        <>
                            <div aria-hidden="true" className="hidden grid-cols-[1.25fr_.75fr_.75fr_.8fr_.8fr_1.4fr_6.5rem] gap-2 border-y border-border px-4 py-2 text-xs font-semibold text-muted-foreground sm:grid">
                                <span>Date</span><span>In</span><span>Out</span><span>Worked</span><span>Required</span><span>Status</span><span>Sessions</span>
                            </div>
                            <ul className="divide-y divide-border">{sortedDays.map(day => <DayRecord key={day.date} day={day} today={today} />)}</ul>
                        </>
                    ) : <p className="border-t border-border p-4 text-sm text-muted-foreground">No daily records in this range.</p>}
                </>
            )}
        </section>
    )
}

export function PersonalHistory() {
    const router = useRouter()
    const search = useSearchParams()
    const { day: today } = useAttendanceClock()
    const requested = { from: search.get('from') ?? '', to: search.get('to') ?? '' }
    const valid = today ? validRange(requested, today) : false
    const range = today ? valid ? requested : defaultRange(today) : null

    function apply({ from, to }: DateRange) {
        if (requested.from === from && requested.to === to) return
        router.push('/attendance/history?' + new URLSearchParams({ from, to }), { scroll: false })
    }

    return (
        <div className="flex flex-col gap-5">
            <header>
                <h1 className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.045em] sm:text-[2.625rem]">History</h1>
                <p className="mt-2 text-sm text-muted-foreground">Review your work sessions and attendance totals.</p>
            </header>
            {today && range ? (
                <>
                    {!valid && (search.has('from') || search.has('to')) && <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">That date range is invalid. Showing this week in PKT.</p>}
                    <HistoryFilters key={'filters:' + range.from + ':' + range.to} range={range} today={today} onApply={apply} />
                    <HistoryResults key={'results:' + range.from + ':' + range.to} range={range} today={today} />
                    <MonthToDate today={today} />
                </>
            ) : <p role="status" className="text-sm text-muted-foreground">Loading attendance history…</p>}
        </div>
    )
}
