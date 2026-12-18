'use client'

import Link from 'next/link'
import { ErrorBanner, StatusPill } from '@/components/dashboard/OverviewPrimitives'
import { useAttendanceSummary } from '@/hooks/useAttendanceSummary'
import { attendanceShortDate, formatDuration } from '@/lib/attendance-day'

function statusMeta(status: string): { label: string; tone: 'positive' | 'warning' | 'gold' | 'neutral' } {
    if (status === 'OK') return { label: 'Present', tone: 'positive' }
    if (status === 'VIOLATION') return { label: 'Violation', tone: 'warning' }
    if (status === 'EXCEPTION_DAY') return { label: 'Exception day', tone: 'gold' }
    if (status === 'WEEKEND') return { label: 'Weekend', tone: 'neutral' }
    if (status === 'NO_ATTENDANCE' || status === 'LEAVE') return { label: 'No attendance', tone: 'neutral' }
    return { label: 'Unavailable', tone: 'neutral' }
}

export function EmployeeRangeDetails({
    employeeId,
    name,
    context,
    from,
    to,
    closeHref,
}: {
    employeeId: number
    name: string
    context?: string
    from: string
    to: string
    closeHref: string
}) {
    const { days, isLoading, error, refetch } = useAttendanceSummary(from, to, employeeId)

    return (
        <section aria-labelledby="employee-details-title" className="border-t border-border bg-muted/20 px-5 py-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 id="employee-details-title" className="font-display text-lg font-semibold text-foreground">{name}</h2>
                    {context && <p className="mt-0.5 text-xs text-muted-foreground">{context}</p>}
                </div>
                <Link
                    href={closeHref}
                    scroll={false}
                    className="inline-flex min-h-9 items-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    Close details
                </Link>
            </div>

            {isLoading ? (
                <p role="status" className="mt-4 text-sm text-muted-foreground">Loading attendance details…</p>
            ) : error ? (
                <ErrorBanner
                    message="Could not load attendance details."
                    onRetry={() => void refetch()}
                    retryLabel="Retry details"
                    className="mt-4 rounded-lg border border-border"
                />
            ) : days.length ? (
                <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-card">
                    <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                <th scope="col" className="px-4 py-2.5">Date</th>
                                <th scope="col" className="px-4 py-2.5">Worked</th>
                                <th scope="col" className="px-4 py-2.5">Required</th>
                                <th scope="col" className="px-4 py-2.5 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {days.map((day) => {
                                const badge = statusMeta(day.status)
                                return (
                                    <tr key={day.date} className="hover:bg-muted/20">
                                        <td className="px-4 py-2.5 font-medium whitespace-nowrap text-foreground">
                                            {attendanceShortDate(day.date)}
                                        </td>
                                        <td className="px-4 py-2.5 font-mono tabular-nums text-foreground">
                                            {formatDuration(day.worked_hours)}
                                        </td>
                                        <td className="px-4 py-2.5 font-mono tabular-nums text-muted-foreground">
                                            {formatDuration(day.effective_required_hours)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <StatusPill tone={badge.tone}>{badge.label}</StatusPill>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="mt-4 text-sm text-muted-foreground">No attendance records in this date range.</p>
            )}
        </section>
    )
}
