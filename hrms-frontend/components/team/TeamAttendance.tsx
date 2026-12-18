'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmployeeRangeDetails } from '@/components/reporting/EmployeeRangeDetails'
import { useAuth } from '@/contexts/AuthContext'
import { useTeamSummary, type TeamMemberSummary } from '@/hooks/useTeamSummary'
import { attendanceDay, attendancePickerDate, formatDuration, isAttendanceDate } from '@/lib/attendance-day'
import { parseReportRange, serializeReportRange } from '@/lib/reporting/date-range'

function formatMetric(value: number | null): string {
    return value === null ? 'Unavailable' : formatDuration(value)
}

function reportParams(search: URLSearchParams) {
    return new URLSearchParams(search.toString())
}

function parseEmployeeId(value: string | null): number | null {
    if (!value || !/^[1-9]\d*$/.test(value)) return null
    const employeeId = Number(value)
    return Number.isSafeInteger(employeeId) ? employeeId : null
}

export function TeamAttendance() {
    const router = useRouter()
    const search = useSearchParams()
    const { profile } = useAuth()
    const profileDate = profile?.serverDate
    const today = profileDate && isAttendanceDate(profileDate) ? profileDate : attendanceDay(Date.now())
    const params = reportParams(search)
    const range = parseReportRange(params, today)
    const currentRange = range ?? parseReportRange(new URLSearchParams(), today)!
    const rawEmployeeId = params.get('employee')
    const selectedEmployeeId = parseEmployeeId(rawEmployeeId)
    const [searchTerm, setSearchTerm] = useState('')
    const [draftFrom, setDraftFrom] = useState(currentRange.from)
    const [draftTo, setDraftTo] = useState(currentRange.to)

    useEffect(() => {
        setDraftFrom(currentRange.from)
        setDraftTo(currentRange.to)
    }, [currentRange.from, currentRange.to])

    const {
        summaries = [],
        isLoading,
        error,
        refetch,
        refetchTeam,
    } = useTeamSummary(attendancePickerDate(currentRange.from), attendancePickerDate(currentRange.to))
    const selectedEmployee = selectedEmployeeId === null
        ? undefined
        : summaries.find(summary => summary.employee_id === selectedEmployeeId)
    const normalizedSearch = searchTerm.trim().toLowerCase()
    const filteredSummaries = summaries.filter(summary =>
        !normalizedSearch
        || summary.name.toLowerCase().includes(normalizedSearch)
        || summary.email.toLowerCase().includes(normalizedSearch),
    )
    const availableCount = summaries.filter(summary => summary.summaryState === 'available').length

    function applyRange(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!isAttendanceDate(draftFrom) || !isAttendanceDate(draftTo) || draftFrom > draftTo || draftTo > today) return

        const query = serializeReportRange(
            { from: draftFrom, to: draftTo },
            selectedEmployeeId ?? undefined,
        )
        router.push(`/team/attendance?${query}`, { scroll: false })
    }

    async function retryTeam() {
        await refetchTeam()
        await refetch()
    }

    const invalidRange = !range && (params.has('from') || params.has('to'))
    const invalidEmployee = rawEmployeeId !== null && selectedEmployeeId === null

    return (
        <div className="flex flex-col gap-6">
            <header>
                <h1 className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[2.625rem]">Team attendance</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Attendance-enabled direct reports. Dates and recorded work use Pakistan time (PKT).
                </p>
            </header>

            {invalidRange && (
                <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">
                    That date range is invalid. Showing the current week in PKT.
                </p>
            )}
            {invalidEmployee && (
                <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">
                    That employee link is not valid. Choose a person from the roster.
                </p>
            )}

            <form onSubmit={applyRange} className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end">
                <label className="flex flex-1 flex-col gap-1.5 text-xs font-semibold">
                    From
                    <Input
                        type="date"
                        value={draftFrom}
                        max={today}
                        onChange={event => setDraftFrom(event.target.value)}
                        className="h-11"
                    />
                </label>
                <label className="flex flex-1 flex-col gap-1.5 text-xs font-semibold">
                    To
                    <Input
                        type="date"
                        value={draftTo}
                        max={today}
                        onChange={event => setDraftTo(event.target.value)}
                        className="h-11"
                    />
                </label>
                <Button type="submit" className="min-h-11">Apply dates</Button>
            </form>

            <section aria-label="Team attendance results" className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <h2 className="text-base font-semibold">Attendance summary</h2>
                        {summaries.length > 0 && (
                            <p className="text-xs tabular-nums text-muted-foreground">
                                {availableCount} of {summaries.length} summaries available
                            </p>
                        )}
                    </div>
                    <label className="flex w-full flex-col gap-1.5 text-xs font-semibold sm:max-w-64">
                        Search team
                        <Input
                            type="search"
                            value={searchTerm}
                            onChange={event => setSearchTerm(event.target.value)}
                            placeholder="Name or email"
                            className="h-11"
                        />
                    </label>
                </div>

                {error ? (
                    <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-4">
                        <p role="status" className="text-sm text-attendance-warning">Could not load the team report.</p>
                        <Button type="button" variant="outline" className="min-h-11" onClick={() => void retryTeam()}>
                            Retry report
                        </Button>
                    </div>
                ) : isLoading ? (
                    <p role="status" className="border-t border-border px-4 py-4 text-sm text-muted-foreground">Loading team attendance…</p>
                ) : !filteredSummaries.length ? (
                    <p className="border-t border-border px-4 py-5 text-sm text-muted-foreground">
                        {summaries.length ? 'No team members match that search.' : 'No attendance-enabled direct reports are available.'}
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-y border-border bg-muted/50 text-xs font-semibold text-muted-foreground">
                                    <th scope="col" className="px-4 py-3 sm:px-5">Employee</th>
                                    <th scope="col" className="px-4 py-3">Worked</th>
                                    <th scope="col" className="px-4 py-3">Required</th>
                                    <th scope="col" className="px-4 py-3">Violation</th>
                                    <th scope="col" className="px-4 py-3">Compensatory</th>
                                    <th scope="col" className="px-4 py-3">Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSummaries.map((employee: TeamMemberSummary) => (
                                    <tr key={employee.employee_id} className="border-b border-border last:border-0">
                                        <th scope="row" className="px-4 py-3 text-left font-medium sm:px-5">
                                            <span className="block">{employee.name || 'Unnamed employee'}</span>
                                            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                                                {employee.team_name || employee.job_title || 'No team assignment'}
                                            </span>
                                        </th>
                                        <td className="px-4 py-3 tabular-nums">{formatMetric(employee.total_worked_hours)}</td>
                                        <td className="px-4 py-3 tabular-nums">{formatMetric(employee.total_required_hours)}</td>
                                        <td className="px-4 py-3 tabular-nums">{formatMetric(employee.total_violation_hours)}</td>
                                        <td className="px-4 py-3 tabular-nums">{formatMetric(employee.total_compensatory_hours)}</td>
                                        <td className="px-4 py-3">
                                            {employee.summaryState === 'unavailable' ? (
                                                <Button type="button" variant="link" className="h-11 px-0" onClick={() => void refetch()}>
                                                    Retry summary
                                                </Button>
                                            ) : (
                                                <Link
                                                    href={`/team/attendance?${serializeReportRange(currentRange, employee.employee_id)}`}
                                                    scroll={false}
                                                    aria-current={selectedEmployeeId === employee.employee_id ? 'page' : undefined}
                                                    className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                                >
                                                    View details
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {selectedEmployee && (
                    <EmployeeRangeDetails
                        employeeId={selectedEmployee.employee_id}
                        name={selectedEmployee.name}
                        context={`${selectedEmployee.team_name || 'No team'}${selectedEmployee.job_title ? ` · ${selectedEmployee.job_title}` : ''}`}
                        from={currentRange.from}
                        to={currentRange.to}
                        closeHref={`/team/attendance?${serializeReportRange(currentRange)}`}
                    />
                )}
                {selectedEmployeeId !== null && !selectedEmployee && !isLoading && !error && (
                    <p role="status" className="border-t border-border px-4 py-4 text-sm text-muted-foreground">
                        That employee is no longer available in this report.
                    </p>
                )}
            </section>
        </div>
    )
}
