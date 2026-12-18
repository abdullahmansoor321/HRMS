'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmployeeRangeDetails } from '@/components/reporting/EmployeeRangeDetails'
import { useAuth } from '@/contexts/AuthContext'
import { useAllEmployeesSummary, type EmployeeSummary } from '@/hooks/useAllEmployeesSummary'
import { attendanceDay, attendancePickerDate, formatDuration, isAttendanceDate } from '@/lib/attendance-day'
import { buildAttendanceCsv } from '@/lib/reporting/csv'
import { parseReportRange, serializeReportRange } from '@/lib/reporting/date-range'

function parseId(value: string | null): number | null {
    if (!value || !/^[1-9]\d*$/.test(value)) return null
    const id = Number(value)
    return Number.isSafeInteger(id) ? id : null
}

function reportHref(range: { from: string; to: string }, teamId: string, employeeId?: number) {
    const params = new URLSearchParams(serializeReportRange(range, employeeId))
    if (teamId !== 'all') params.set('team', teamId)
    return `/organization/reports/attendance?${params.toString()}`
}

function displayMetric(value: number | null) {
    return value === null ? 'Unavailable' : formatDuration(value)
}

export function AttendanceReport() {
    const router = useRouter()
    const search = useSearchParams()
    const { profile } = useAuth()
    const profileDate = profile?.serverDate
    const [browserToday] = useState(() => attendanceDay(Date.now()))
    const today = profileDate && isAttendanceDate(profileDate) ? profileDate : browserToday
    const params = new URLSearchParams(search.toString())
    const parsedRange = parseReportRange(params, today)
    const fallbackRange = parseReportRange(new URLSearchParams(), today)
    const range = parsedRange ?? fallbackRange!
    const rawTeam = params.get('team')
    const parsedTeamId = parseId(rawTeam)
    const teamFilter = rawTeam === null ? 'all' : parsedTeamId === null ? 'all' : String(parsedTeamId)
    const rawEmployee = params.get('employee')
    const selectedEmployeeId = parseId(rawEmployee)
    const committedFilterKey = `${range.from}|${range.to}|${teamFilter}`
    const [draftState, setDraftState] = useState(() => ({
        key: committedFilterKey,
        from: range.from,
        to: range.to,
        team: teamFilter,
    }))
    const draft = draftState.key === committedFilterKey
        ? draftState
        : { key: committedFilterKey, from: range.from, to: range.to, team: teamFilter }
    const draftFrom = draft.from
    const draftTo = draft.to
    const draftTeam = draft.team
    const [searchTerm, setSearchTerm] = useState('')
    const [rangeErrorState, setRangeErrorState] = useState({ key: committedFilterKey, message: '' })
    const rangeError = rangeErrorState.key === committedFilterKey ? rangeErrorState.message : ''
    const [retryingEmployeeId, setRetryingEmployeeId] = useState<number | null>(null)
    const [retryErrorEmployeeId, setRetryErrorEmployeeId] = useState<number | null>(null)

    function updateDraft(patch: Partial<Pick<typeof draft, 'from' | 'to' | 'team'>>) {
        setDraftState({ ...draft, ...patch })
    }

    const {
        summaries,
        isLoading,
        error,
        refetch,
        retryEmployeeSummary,
    } = useAllEmployeesSummary(attendancePickerDate(range.from), attendancePickerDate(range.to))

    const teamOptions = [...new Map(
        summaries
            .filter((employee): employee is EmployeeSummary & { team_id: number } =>
                employee.team_id !== null && employee.team_name !== '',
            )
            .map(employee => [employee.team_id, employee.team_name] as const),
    )].map(([id, name]) => ({ id, name }))
    const teamFilterNotFound = teamFilter !== 'all' && !teamOptions.some(team => String(team.id) === teamFilter)
    const filteredByTeam = teamFilter === 'all'
        ? summaries
        : summaries.filter(employee => String(employee.team_id) === teamFilter)
    const normalizedSearch = searchTerm.trim().toLowerCase()
    const filteredSummaries = filteredByTeam.filter(employee =>
        !normalizedSearch
        || employee.name.toLowerCase().includes(normalizedSearch)
        || employee.email.toLowerCase().includes(normalizedSearch),
    )
    const selectedEmployee = selectedEmployeeId === null
        ? undefined
        : filteredSummaries.find(employee => employee.employee_id === selectedEmployeeId)
    const availableCount = filteredSummaries.filter(employee => employee.summaryState === 'available').length
    const exportRows = filteredSummaries.map(employee => ({
        employee: employee.name || 'Unnamed employee',
        team: employee.team_name || 'No team',
        workedHours: employee.total_worked_hours,
        requiredHours: employee.total_required_hours,
        violationHours: employee.total_violation_hours,
        leaveDays: employee.leave_days,
        summaryState: employee.summaryState,
    }))
    const csv = buildAttendanceCsv(exportRows)
    const invalidRange = !parsedRange && (params.has('from') || params.has('to'))
    const invalidTeam = rawTeam !== null && parsedTeamId === null
    const invalidEmployee = rawEmployee !== null && selectedEmployeeId === null

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!isAttendanceDate(draftFrom) || !isAttendanceDate(draftTo) || draftFrom > draftTo || draftTo > today) {
            setRangeErrorState({
                key: committedFilterKey,
                message: 'Choose valid dates in PKT, through today, with the start on or before the end.',
            })
            return
        }
        setRangeErrorState({ key: committedFilterKey, message: '' })
        const params = new URLSearchParams(serializeReportRange({ from: draftFrom, to: draftTo }, selectedEmployeeId ?? undefined))
        if (draftTeam !== 'all') params.set('team', draftTeam)
        router.push(`/organization/reports/attendance?${params.toString()}`, { scroll: false })
    }

    async function retryEmployee(employeeId: number) {
        setRetryingEmployeeId(employeeId)
        setRetryErrorEmployeeId(null)
        try {
            await retryEmployeeSummary(employeeId)
        } catch {
            setRetryErrorEmployeeId(employeeId)
        } finally {
            setRetryingEmployeeId(null)
        }
    }

    function exportCsv() {
        if (!csv) return
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `organization-attendance-${range.from}-to-${range.to}-${teamFilter === 'all' ? 'all-teams' : `team-${teamFilter}`}.csv`
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 0)
    }

    return (
        <div className="flex flex-col gap-6">
            <header>
                <h1 className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[2.625rem]">Attendance report</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Policy-based attendance totals for active employees. Dates use Pakistan time (PKT).
                </p>
            </header>

            {invalidRange && (
                <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">
                    That date range is invalid. Showing the current week in PKT.
                </p>
            )}
            {invalidTeam && (
                <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">
                    That team filter is invalid. Showing all teams.
                </p>
            )}
            {invalidEmployee && (
                <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">
                    That employee link is not valid. Choose a person from the report.
                </p>
            )}
            {teamFilterNotFound && !isLoading && !error && (
                <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">
                    That team is not available in the active employee report.
                </p>
            )}

            <form noValidate onSubmit={applyFilters} className="grid gap-3 border-b border-border pb-5 sm:grid-cols-2 lg:grid-cols-[minmax(10rem,1fr)_minmax(10rem,1fr)_minmax(12rem,1fr)_auto] lg:items-end">
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold">
                    From
                    <Input
                        type="date"
                        value={draftFrom}
                        max={today}
                        onChange={event => updateDraft({ from: event.target.value })}
                        aria-invalid={!!rangeError}
                        aria-describedby={rangeError ? 'attendance-report-range-error' : undefined}
                        className="h-11"
                    />
                </label>
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold">
                    To
                    <Input
                        type="date"
                        value={draftTo}
                        max={today}
                        onChange={event => updateDraft({ to: event.target.value })}
                        aria-invalid={!!rangeError}
                        aria-describedby={rangeError ? 'attendance-report-range-error' : undefined}
                        className="h-11"
                    />
                </label>
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold">
                    Team
                    <select
                        value={draftTeam}
                        onChange={event => updateDraft({ team: event.target.value })}
                        className="h-11 min-w-0 rounded-md border border-input bg-card px-3 text-sm font-normal text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        <option value="all">All teams</option>
                        {teamOptions.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                    </select>
                </label>
                <Button type="submit" className="min-h-11">Apply filters</Button>
                {rangeError && <p role="alert" id="attendance-report-range-error" className="text-sm text-attendance-warning sm:col-span-2 lg:col-span-4">{rangeError}</p>}
            </form>

            <section aria-label="Organization attendance results" className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <h2 className="text-base font-semibold">Employees</h2>
                        {filteredSummaries.length > 0 && (
                            <p className="text-xs tabular-nums text-muted-foreground">
                                {availableCount} of {filteredSummaries.length} summaries available
                            </p>
                        )}
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <label className="w-full sm:w-64">
                            <span className="sr-only">Search employees by name or email</span>
                            <Input
                                type="search"
                                value={searchTerm}
                                onChange={event => setSearchTerm(event.target.value)}
                                placeholder="Search name or email"
                                className="h-11"
                            />
                        </label>
                        <Button type="button" variant="outline" className="min-h-11" disabled={!csv} onClick={exportCsv}>
                            Export CSV
                        </Button>
                    </div>
                </div>

                {error ? (
                    <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-4">
                        <p role="status" className="text-sm text-attendance-warning">Could not load the organization report.</p>
                        <Button type="button" variant="outline" className="min-h-11" onClick={() => void refetch()}>
                            Retry report
                        </Button>
                    </div>
                ) : isLoading ? (
                    <p role="status" className="border-t border-border px-4 py-4 text-sm text-muted-foreground">Loading attendance report…</p>
                ) : !filteredSummaries.length ? (
                    <p className="border-t border-border px-4 py-5 text-sm text-muted-foreground">
                        {summaries.length ? 'No employees match those filters.' : 'No active employees are available for this report.'}
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[58rem] border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-y border-border bg-muted/50 text-xs font-semibold text-muted-foreground">
                                    <th scope="col" className="px-4 py-3 sm:px-5">Employee</th>
                                    <th scope="col" className="px-4 py-3">Team</th>
                                    <th scope="col" className="px-4 py-3">Worked</th>
                                    <th scope="col" className="px-4 py-3">Required</th>
                                    <th scope="col" className="px-4 py-3">Violation</th>
                                    <th scope="col" className="px-4 py-3">No attendance</th>
                                    <th scope="col" className="px-4 py-3">Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSummaries.map((employee: EmployeeSummary) => (
                                    <tr key={employee.employee_id} className="border-b border-border last:border-0">
                                        <th scope="row" className="px-4 py-3 text-left font-medium sm:px-5">
                                            <span className="block">{employee.name || 'Unnamed employee'}</span>
                                            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                                                {employee.job_title || employee.email}
                                            </span>
                                        </th>
                                        <td className="px-4 py-3">{employee.team_name || 'No team'}</td>
                                        <td className="px-4 py-3 tabular-nums">{displayMetric(employee.total_worked_hours)}</td>
                                        <td className="px-4 py-3 tabular-nums">{displayMetric(employee.total_required_hours)}</td>
                                        <td className="px-4 py-3 tabular-nums">{displayMetric(employee.total_violation_hours)}</td>
                                        <td className="px-4 py-3 tabular-nums">{employee.leave_days ?? 'Unavailable'}</td>
                                        <td className="px-4 py-3">
                                            {employee.summaryState === 'unavailable' ? (
                                                <div>
                                                    <Button
                                                        type="button"
                                                        variant="link"
                                                        className="h-11 px-0"
                                                        disabled={retryingEmployeeId !== null}
                                                        onClick={() => void retryEmployee(employee.employee_id)}
                                                    >
                                                        {retryingEmployeeId === employee.employee_id ? 'Retrying…' : 'Retry summary'}
                                                    </Button>
                                                    {retryErrorEmployeeId === employee.employee_id && (
                                                        <p role="alert" className="text-xs text-attendance-warning">Could not retry. Refresh the report and try again.</p>
                                                    )}
                                                </div>
                                            ) : (
                                                <Link
                                                    href={reportHref(range, teamFilter, employee.employee_id)}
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
                        from={range.from}
                        to={range.to}
                        closeHref={reportHref(range, teamFilter)}
                    />
                )}
                {selectedEmployeeId !== null && !selectedEmployee && !isLoading && !error && (
                    <p role="status" className="border-t border-border px-4 py-4 text-sm text-muted-foreground">
                        That employee is not included in the current report.
                    </p>
                )}
            </section>
        </div>
    )
}
