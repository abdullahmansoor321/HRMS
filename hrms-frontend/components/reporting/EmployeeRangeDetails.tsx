'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useAttendanceSummary } from '@/hooks/useAttendanceSummary'
import { attendanceShortDate, formatDuration } from '@/lib/attendance-day'

function statusLabel(status: string) {
    if (status === 'NO_ATTENDANCE' || status === 'LEAVE') return 'No attendance'
    if (status === 'OK') return 'Present'
    if (status === 'VIOLATION') return 'Violation'
    if (status === 'EXCEPTION_DAY') return 'Exception day'
    if (status === 'WEEKEND') return 'Weekend'
    return 'Unavailable'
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
        <section aria-labelledby="employee-details-title" className="border-t border-border bg-card px-4 py-5 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 id="employee-details-title" className="text-lg font-semibold">{name}</h2>
                    {context && <p className="mt-1 text-sm text-muted-foreground">{context}</p>}
                </div>
                <Link
                    href={closeHref}
                    scroll={false}
                    className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    Close details
                </Link>
            </div>

            {isLoading ? (
                <p role="status" className="mt-4 text-sm text-muted-foreground">Loading attendance details…</p>
            ) : error ? (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <p role="status" className="text-sm text-attendance-warning">Could not load attendance details.</p>
                    <Button type="button" variant="outline" className="min-h-11" onClick={() => void refetch()}>
                        Retry details
                    </Button>
                </div>
            ) : days.length ? (
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-xs font-semibold text-muted-foreground">
                                <th scope="col" className="py-2 pr-4">Date</th>
                                <th scope="col" className="py-2 pr-4">Worked</th>
                                <th scope="col" className="py-2 pr-4">Required</th>
                                <th scope="col" className="py-2">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {days.map(day => (
                                <tr key={day.date} className="border-b border-border last:border-0">
                                    <td className="py-3 pr-4 whitespace-nowrap">{attendanceShortDate(day.date)}</td>
                                    <td className="py-3 pr-4 tabular-nums">{formatDuration(day.worked_hours)}</td>
                                    <td className="py-3 pr-4 tabular-nums">{formatDuration(day.effective_required_hours)}</td>
                                    <td className="py-3">{statusLabel(day.status)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="mt-4 text-sm text-muted-foreground">No attendance records in this date range.</p>
            )}
        </section>
    )
}
