'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Search, Users } from 'lucide-react'
import { AttendanceWorkspaceShell } from '@/components/attendance/AttendanceWorkspaceShell'
import {
    EmployeeAvatar,
    EmptyState,
    ErrorBanner,
    SectionPanel,
    StatusPill,
} from '@/components/dashboard/OverviewPrimitives'
import { EmployeeRangeDetails } from '@/components/reporting/EmployeeRangeDetails'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { useTeamSummary, type TeamMemberSummary } from '@/hooks/useTeamSummary'
import { attendanceDay, attendancePickerDate, formatDuration, isAttendanceDate } from '@/lib/attendance-day'
import { parseReportRange, serializeReportRange } from '@/lib/reporting/date-range'
import { cn } from '@/lib/utils'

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
    const pathname = usePathname()
    const search = useSearchParams()
    const { profile } = useAuth()
    const profileDate = profile?.serverDate
    const [browserToday] = useState(() => attendanceDay(Date.now()))
    const today = profileDate && isAttendanceDate(profileDate) ? profileDate : browserToday
    const params = reportParams(search)
    const range = parseReportRange(params, today)
    const currentRange = range ?? parseReportRange(new URLSearchParams(), today)!
    const rawEmployeeId = params.get('employee')
    const selectedEmployeeId = parseEmployeeId(rawEmployeeId)
    const [searchTerm, setSearchTerm] = useState('')
    const committedKey = `${currentRange.from}|${currentRange.to}`
    const [draftState, setDraftState] = useState(() => ({
        key: committedKey,
        from: currentRange.from,
        to: currentRange.to,
    }))
    const draft = draftState.key === committedKey
        ? draftState
        : { key: committedKey, from: currentRange.from, to: currentRange.to }
    const draftFrom = draft.from
    const draftTo = draft.to

    function setDraftFrom(from: string) {
        setDraftState({ ...draft, from })
    }

    function setDraftTo(to: string) {
        setDraftState({ ...draft, to })
    }

    const {
        summaries = [],
        isLoading,
        error,
        refetch,
        refetchTeam,
    } = useTeamSummary(attendancePickerDate(currentRange.from), attendancePickerDate(currentRange.to))
    const selectedEmployee = selectedEmployeeId === null
        ? undefined
        : summaries.find((summary) => summary.employee_id === selectedEmployeeId)
    const normalizedSearch = searchTerm.trim().toLowerCase()
    const filteredSummaries = summaries.filter((summary) =>
        !normalizedSearch
        || summary.name.toLowerCase().includes(normalizedSearch)
        || summary.email.toLowerCase().includes(normalizedSearch),
    )
    const availableCount = summaries.filter((summary) => summary.summaryState === 'available').length

    const recordsBase = pathname === '/attendance/records' ? '/attendance/records' : '/team/attendance'

    function recordHref(range: { from: string; to: string }, empId?: number) {
        const query = serializeReportRange(range, empId)
        return pathname === '/attendance/records'
            ? `/attendance/records?scope=direct&${query}`
            : `${recordsBase}?${query}`
    }

    function applyRange(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!isAttendanceDate(draftFrom) || !isAttendanceDate(draftTo) || draftFrom > draftTo || draftTo > today) return

        router.push(recordHref({ from: draftFrom, to: draftTo }, selectedEmployeeId ?? undefined), { scroll: false })
    }

    async function retryTeam() {
        await refetchTeam()
        await refetch()
    }

    const invalidRange = !range && (params.has('from') || params.has('to'))
    const invalidEmployee = rawEmployeeId !== null && selectedEmployeeId === null

    return (
        <AttendanceWorkspaceShell
            meta={<span>Attendance-enabled direct reports · Scoped period totals and daily logs in PKT.</span>}
        >

            {invalidRange && (
                <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                    That date range is invalid. Showing the current week in PKT.
                </p>
            )}
            {invalidEmployee && (
                <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                    That employee link is not valid. Choose a person from the roster.
                </p>
            )}

            <form
                onSubmit={applyRange}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-end"
            >
                <label className="flex flex-1 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                    From
                    <Input
                        type="date"
                        value={draftFrom}
                        max={today}
                        onChange={(event) => setDraftFrom(event.target.value)}
                        className="h-10"
                    />
                </label>
                <label className="flex flex-1 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                    To
                    <Input
                        type="date"
                        value={draftTo}
                        max={today}
                        onChange={(event) => setDraftTo(event.target.value)}
                        className="h-10"
                    />
                </label>
                <Button type="submit" variant="gold" className="h-10">
                    Apply dates
                </Button>
            </form>

            <SectionPanel
                headingId="team-attendance-heading"
                title="Attendance summary"
                count={summaries.length > 0 ? `${availableCount}/${summaries.length} loaded` : undefined}
                action={
                    <label className="relative block w-full sm:w-64">
                        <span className="sr-only">Search team</span>
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <Input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search name or email…"
                            className="h-9 pl-9 text-xs"
                        />
                    </label>
                }
            >
                {error ? (
                    <ErrorBanner
                        message="Could not load the team report."
                        onRetry={() => void retryTeam()}
                        retryLabel="Retry report"
                    />
                ) : isLoading ? (
                    <p role="status" className="px-5 py-5 text-sm text-muted-foreground">Loading team attendance…</p>
                ) : !filteredSummaries.length ? (
                    <EmptyState
                        icon={<Users className="size-5" aria-hidden="true" />}
                        title={summaries.length ? 'No matching team members' : 'No direct reports available'}
                        description={
                            summaries.length
                                ? 'No team members match that search.'
                                : 'No attendance-enabled direct reports are assigned to your account.'
                        }
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                    <th scope="col" className="py-3 pl-5 pr-3">Employee</th>
                                    <th scope="col" className="px-3 py-3">Worked</th>
                                    <th scope="col" className="px-3 py-3">Required</th>
                                    <th scope="col" className="px-3 py-3">Violation</th>
                                    <th scope="col" className="px-3 py-3">Compensatory</th>
                                    <th scope="col" className="py-3 pl-3 pr-5 text-right">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {filteredSummaries.map((employee: TeamMemberSummary) => {
                                    const isSelected = selectedEmployeeId === employee.employee_id
                                    return (
                                        <tr
                                            key={employee.employee_id}
                                            className={cn('hover:bg-muted/25', isSelected && 'cohesance-row-selected')}
                                        >
                                            <th scope="row" className="py-3 pl-5 pr-3 text-left font-normal">
                                                <div className="flex items-center gap-3">
                                                    <EmployeeAvatar name={employee.name || 'Unnamed'} size="sm" />
                                                    <div>
                                                        <span className="block font-semibold text-foreground">
                                                            {employee.name || 'Unnamed employee'}
                                                        </span>
                                                        <span className="block text-xs text-muted-foreground">
                                                            {employee.job_title || employee.team_name || 'Direct report'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </th>
                                            <td className="px-3 py-3 font-mono font-medium tabular-nums text-foreground">
                                                {formatMetric(employee.total_worked_hours)}
                                            </td>
                                            <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
                                                {formatMetric(employee.total_required_hours)}
                                            </td>
                                            <td className="px-3 py-3 tabular-nums">
                                                {employee.total_violation_hours !== null && employee.total_violation_hours > 0 ? (
                                                    <StatusPill tone="warning">{formatDuration(employee.total_violation_hours)}</StatusPill>
                                                ) : (
                                                    <span className="font-mono text-muted-foreground">
                                                        {formatMetric(employee.total_violation_hours)}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
                                                {formatMetric(employee.total_compensatory_hours)}
                                            </td>
                                            <td className="py-3 pl-3 pr-5 text-right">
                                                {employee.summaryState === 'unavailable' ? (
                                                    <Button type="button" variant="link" className="h-9 px-0 text-xs" onClick={() => void refetch()}>
                                                        Retry summary
                                                    </Button>
                                                ) : (
                                                    <Link
                                                        href={recordHref(currentRange, employee.employee_id)}
                                                        scroll={false}
                                                        aria-current={isSelected ? 'page' : undefined}
                                                        className="inline-flex min-h-9 items-center font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                                    >
                                                        View details
                                                    </Link>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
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
                        closeHref={recordHref(currentRange)}
                    />
                )}
                {selectedEmployeeId !== null && !selectedEmployee && !isLoading && !error && (
                    <p role="status" className="border-t border-border px-5 py-4 text-sm text-muted-foreground">
                        That employee is no longer available in this report.
                    </p>
                )}
            </SectionPanel>
        </AttendanceWorkspaceShell>
    )
}
