'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Download, Search, Users } from 'lucide-react'
import { AttendanceWorkspaceShell } from '@/components/attendance/AttendanceWorkspaceShell'
import {
    EmployeeAvatar,
    EmptyState,
    ErrorBanner,
    SectionPanel,
    StatusPill,
    TelemetryCell,
    TelemetryStrip,
} from '@/components/dashboard/OverviewPrimitives'
import { EmployeeRangeDetails } from '@/components/reporting/EmployeeRangeDetails'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { useAllEmployeesSummary, type EmployeeSummary } from '@/hooks/useAllEmployeesSummary'
import { attendanceDay, attendancePickerDate, formatDuration, isAttendanceDate } from '@/lib/attendance-day'
import { buildAttendanceCsv } from '@/lib/reporting/csv'
import { parseReportRange, serializeReportRange } from '@/lib/reporting/date-range'
import { cn } from '@/lib/utils'

function parseId(value: string | null): number | null {
    if (!value || !/^[1-9]\d*$/.test(value)) return null
    const id = Number(value)
    return Number.isSafeInteger(id) ? id : null
}

function reportHref(basePath: string, range: { from: string; to: string }, teamId: string, employeeId?: number) {
    const params = new URLSearchParams(serializeReportRange(range, employeeId))
    if (teamId !== 'all') params.set('team', teamId)
    return `${basePath}?${params.toString()}`
}

function displayMetric(value: number | null) {
    return value === null ? 'Unavailable' : formatDuration(value)
}

export function AttendanceReport() {
    const router = useRouter()
    const pathname = usePathname()
    const search = useSearchParams()
    const basePath = pathname === '/attendance/analytics' ? '/attendance/analytics' : '/organization/reports/attendance'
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
            .map((employee) => [employee.team_id, employee.team_name] as const),
    )].map(([id, name]) => ({ id, name }))

    const teamFilterNotFound = teamFilter !== 'all' && !teamOptions.some((team) => String(team.id) === teamFilter)
    const filteredByTeam = teamFilter === 'all'
        ? summaries
        : summaries.filter((employee) => String(employee.team_id) === teamFilter)
    const normalizedSearch = searchTerm.trim().toLowerCase()
    const filteredSummaries = filteredByTeam.filter((employee) =>
        !normalizedSearch
        || employee.name.toLowerCase().includes(normalizedSearch)
        || employee.email.toLowerCase().includes(normalizedSearch),
    )
    const selectedEmployee = selectedEmployeeId === null
        ? undefined
        : filteredSummaries.find((employee) => employee.employee_id === selectedEmployeeId)
    const availableSummaries = filteredSummaries.filter((employee) => employee.summaryState === 'available')
    const availableCount = availableSummaries.length

    const orgTotals = availableSummaries.length > 0 && availableCount === filteredSummaries.length
        ? {
            worked: availableSummaries.reduce((acc, s) => acc + (s.total_worked_hours ?? 0), 0),
            required: availableSummaries.reduce((acc, s) => acc + (s.total_required_hours ?? 0), 0),
            violation: availableSummaries.reduce((acc, s) => acc + (s.total_violation_hours ?? 0), 0),
        }
        : null

    const exportRows = filteredSummaries.map((employee) => ({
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
        const nextParams = new URLSearchParams(serializeReportRange({ from: draftFrom, to: draftTo }, selectedEmployeeId ?? undefined))
        if (draftTeam !== 'all') nextParams.set('team', draftTeam)
        router.push(`${basePath}?${nextParams.toString()}`, { scroll: false })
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

    const teamBreakdown = (() => {
        const grouped = new Map<string, { worked: number; required: number; count: number }>()
        for (const emp of availableSummaries) {
            const label = emp.team_name || 'Unassigned'
            const entry = grouped.get(label) ?? { worked: 0, required: 0, count: 0 }
            entry.worked += emp.total_worked_hours ?? 0
            entry.required += emp.total_required_hours ?? 0
            entry.count += 1
            grouped.set(label, entry)
        }
        return [...grouped.entries()]
            .map(([name, data]) => ({ name, ...data }))
            .filter((row) => row.worked > 0 || row.required > 0)
            .sort((a, b) => b.worked - a.worked)
    })()

    return (
        <AttendanceWorkspaceShell
            meta={<span>Policy-based attendance totals and export for active employees · Pakistan time (PKT).</span>}
            actions={
                <Button type="button" variant="outline" className="h-10" disabled={!csv} onClick={exportCsv}>
                    <Download className="size-4" aria-hidden="true" />
                    Export CSV
                </Button>
            }
        >

            {invalidRange && (
                <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                    That date range is invalid. Showing the current week in PKT.
                </p>
            )}
            {invalidTeam && (
                <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                    That team filter is invalid. Showing all teams.
                </p>
            )}
            {invalidEmployee && (
                <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                    That employee link is not valid. Choose a person from the report.
                </p>
            )}
            {teamFilterNotFound && !isLoading && !error && (
                <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                    That team is not available in the active employee report.
                </p>
            )}

            <form
                noValidate
                onSubmit={applyFilters}
                className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(10rem,1fr)_minmax(10rem,1fr)_minmax(12rem,1fr)_auto] lg:items-end"
            >
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                    From
                    <Input
                        type="date"
                        value={draftFrom}
                        max={today}
                        onChange={(event) => updateDraft({ from: event.target.value })}
                        aria-invalid={!!rangeError}
                        aria-describedby={rangeError ? 'attendance-report-range-error' : undefined}
                        className="h-10"
                    />
                </label>
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                    To
                    <Input
                        type="date"
                        value={draftTo}
                        max={today}
                        onChange={(event) => updateDraft({ to: event.target.value })}
                        aria-invalid={!!rangeError}
                        aria-describedby={rangeError ? 'attendance-report-range-error' : undefined}
                        className="h-10"
                    />
                </label>
                <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                    Team
                    <select
                        value={draftTeam}
                        onChange={(event) => updateDraft({ team: event.target.value })}
                        className="h-10 min-w-0 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        <option value="all">All teams</option>
                        {teamOptions.map((team) => (
                            <option key={team.id} value={team.id}>
                                {team.name}
                            </option>
                        ))}
                    </select>
                </label>
                <Button type="submit" variant="gold" className="h-10">
                    Apply filters
                </Button>
                {rangeError && (
                    <p role="alert" id="attendance-report-range-error" className="text-xs text-attendance-warning sm:col-span-2 lg:col-span-4">
                        {rangeError}
                    </p>
                )}
            </form>

            {orgTotals && (
                <TelemetryStrip label="Filtered report totals" columns={4}>
                    <TelemetryCell label="Employees included" value={filteredSummaries.length} />
                    <TelemetryCell label="Total worked" value={formatDuration(orgTotals.worked)} />
                    <TelemetryCell label="Total required" value={formatDuration(orgTotals.required)} />
                    <TelemetryCell
                        label="Total violations"
                        value={formatDuration(orgTotals.violation)}
                        detail={orgTotals.required > 0 ? `${Math.round((orgTotals.worked / orgTotals.required) * 100)}% fulfillment` : undefined}
                    />
                </TelemetryStrip>
            )}

            {teamBreakdown.length > 0 && !isLoading && (
                <SectionPanel
                    headingId="analytics-team-breakdown"
                    title="Department worked vs required"
                    subtitle={`${availableCount} of ${filteredSummaries.length} employee rows loaded`}
                >
                    <ul className="divide-y divide-border">
                        {teamBreakdown.map((row) => {
                            const max = Math.max(...teamBreakdown.map((r) => Math.max(r.worked, r.required)), 1)
                            const workedPct = Math.min(100, Math.round((row.worked / max) * 100))
                            const reqPct = Math.min(100, Math.round((row.required / max) * 100))
                            return (
                                <li key={row.name} className="px-5 py-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <span className="font-medium text-foreground">
                                            {row.name} <span className="text-muted-foreground">({row.count})</span>
                                        </span>
                                        <span className="font-mono tabular-nums text-muted-foreground">
                                            <strong className="font-semibold text-foreground">{formatDuration(row.worked)}</strong> worked ·{' '}
                                            {formatDuration(row.required)} required
                                        </span>
                                    </div>
                                    <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-muted">
                                        <div
                                            className="absolute inset-y-0 left-0 rounded-full bg-border"
                                            style={{ width: `${reqPct}%` }}
                                        />
                                        <div
                                            className="relative h-full rounded-full bg-primary"
                                            style={{ width: `${workedPct}%` }}
                                        />
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </SectionPanel>
            )}

            <SectionPanel
                headingId="report-employees-heading"
                title="Employees"
                count={filteredSummaries.length > 0 ? `${availableCount}/${filteredSummaries.length} loaded` : undefined}
                action={
                    <label className="relative block w-full sm:w-64">
                        <span className="sr-only">Search employees by name or email</span>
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
                        message="Could not load the organization report."
                        onRetry={() => void refetch()}
                        retryLabel="Retry report"
                    />
                ) : isLoading ? (
                    <p role="status" className="px-5 py-5 text-sm text-muted-foreground">Loading attendance report…</p>
                ) : !filteredSummaries.length ? (
                    <EmptyState
                        icon={<Users className="size-5" aria-hidden="true" />}
                        title={summaries.length ? 'No matching employees' : 'No active employees available'}
                        description="Adjust your filters or date range."
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[58rem] border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                    <th scope="col" className="py-3 pl-5 pr-3">Employee</th>
                                    <th scope="col" className="px-3 py-3">Team</th>
                                    <th scope="col" className="px-3 py-3">Worked</th>
                                    <th scope="col" className="px-3 py-3">Required</th>
                                    <th scope="col" className="px-3 py-3">Violation</th>
                                    <th scope="col" className="px-3 py-3">No attendance</th>
                                    <th scope="col" className="py-3 pl-3 pr-5 text-right">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {filteredSummaries.map((employee: EmployeeSummary) => {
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
                                                            {employee.job_title || employee.email}
                                                        </span>
                                                    </div>
                                                </div>
                                            </th>
                                            <td className="px-3 py-3 text-muted-foreground">{employee.team_name || 'Unassigned'}</td>
                                            <td className="px-3 py-3 font-mono font-medium tabular-nums text-foreground">
                                                {displayMetric(employee.total_worked_hours)}
                                            </td>
                                            <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
                                                {displayMetric(employee.total_required_hours)}
                                            </td>
                                            <td className="px-3 py-3 tabular-nums">
                                                {employee.total_violation_hours !== null && employee.total_violation_hours > 0 ? (
                                                    <StatusPill tone="warning">{formatDuration(employee.total_violation_hours)}</StatusPill>
                                                ) : (
                                                    <span className="font-mono text-muted-foreground">
                                                        {displayMetric(employee.total_violation_hours)}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
                                                {employee.leave_days ?? 'Unavailable'}
                                            </td>
                                            <td className="py-3 pl-3 pr-5 text-right">
                                                {employee.summaryState === 'unavailable' ? (
                                                    <div>
                                                        <Button
                                                            type="button"
                                                            variant="link"
                                                            className="h-9 px-0 text-xs"
                                                            disabled={retryingEmployeeId !== null}
                                                            onClick={() => void retryEmployee(employee.employee_id)}
                                                        >
                                                            {retryingEmployeeId === employee.employee_id ? 'Retrying…' : 'Retry summary'}
                                                        </Button>
                                                        {retryErrorEmployeeId === employee.employee_id && (
                                                            <p role="alert" className="text-xs text-attendance-warning">
                                                                Could not retry. Refresh and try again.
                                                            </p>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <Link
                                                        href={reportHref(basePath, range, teamFilter, employee.employee_id)}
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
                        from={range.from}
                        to={range.to}
                        closeHref={reportHref(basePath, range, teamFilter)}
                    />
                )}
                {selectedEmployeeId !== null && !selectedEmployee && !isLoading && !error && (
                    <p role="status" className="border-t border-border px-5 py-4 text-sm text-muted-foreground">
                        That employee is not included in the current report.
                    </p>
                )}
            </SectionPanel>
        </AttendanceWorkspaceShell>
    )
}
