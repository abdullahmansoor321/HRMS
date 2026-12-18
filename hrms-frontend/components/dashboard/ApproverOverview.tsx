'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import {
    AlertTriangle,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    ClipboardCheck,
    Clock,
    Inbox,
    Users,
} from 'lucide-react'
import {
    CompactAttendanceBar,
    EmployeeAvatar,
    EmptyState,
    ErrorBanner,
    PageHeader,
    SectionPanel,
    StatusPill,
    TelemetryCell,
    TelemetryStrip,
} from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/AuthContext'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useTeamSummary } from '@/hooks/useTeamSummary'
import {
    attendanceDateLabel,
    attendancePickerDate,
    attendanceShortDate,
    formatDuration,
    recordedAttendanceTime,
    shiftAttendanceDay,
} from '@/lib/attendance-day'
import { serializeReportRange } from '@/lib/reporting/date-range'
import { entryLabel, groupReviewItems, normalizeReviewRequests } from '@/lib/review-requests'
import { cn } from '@/lib/utils'

function getMondayOfWeek(day: string): string {
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
    return shiftAttendanceDay(day, -((weekday + 6) % 7))
}

export function ApproverOverview() {
    const { isAdmin } = useAuth()
    const { day } = useAttendanceClock()

    const { team, isLoading: teamLoading, error: teamError, refetch: refetchTeam } = useApproverTeam()
    const { requests, isLoading: reqLoading, error: reqError, refetch: refetchRequests } = useApproverRequests()

    const monday = day ? getMondayOfWeek(day) : undefined
    const weekRange = useMemo(
        () => (day && monday ? { from: monday, to: day } : undefined),
        [day, monday],
    )

    const {
        summaries = [],
        teamTotals,
        isLoading: summaryLoading,
        error: summaryError,
        refetch: refetchSummary,
    } = useTeamSummary(
        monday ? attendancePickerDate(monday) : undefined,
        day ? attendancePickerDate(day) : undefined,
    )

    const teamEmployeeIds = useMemo(() => new Set((team ?? []).map((m) => m.employee_id)), [team])

    // approver-requests returns all employees for Admins; keep Approver view scoped to attendance-enabled direct reports.
    const scopedRequests = useMemo(() => {
        if (!requests) return []
        if (isAdmin && team) {
            return requests.filter((r) => teamEmployeeIds.has(r.employee_id))
        }
        return requests
    }, [requests, isAdmin, team, teamEmployeeIds])

    const normalizedEntries = useMemo(
        () => normalizeReviewRequests(scopedRequests),
        [scopedRequests],
    )

    // Prioritize oldest pending requests first by entry date so overdue reviews lead the workbench.
    const oldestFirstQueue = useMemo(
        () => [...groupReviewItems(normalizedEntries)].sort((a, b) => a.date.localeCompare(b.date)),
        [normalizedEntries],
    )

    const availableSummaries = useMemo(
        () => summaries.filter((s) => s.summaryState === 'available'),
        [summaries],
    )
    const unavailableCount = summaries.length - availableSummaries.length

    const membersWithViolations = useMemo(
        () => availableSummaries.filter((s) => (s.total_violation_hours ?? 0) > 0),
        [availableSummaries],
    )

    const sortedRoster = useMemo(() => {
        return [...summaries].sort((a, b) => {
            if (a.summaryState !== b.summaryState) return a.summaryState === 'unavailable' ? -1 : 1
            const vDiff = (b.total_violation_hours ?? 0) - (a.total_violation_hours ?? 0)
            if (vDiff !== 0) return vDiff
            return (a.total_worked_hours ?? 0) - (b.total_worked_hours ?? 0)
        })
    }, [summaries])

    const maxTeamWorked = useMemo(
        () => Math.max(...availableSummaries.map((s) => Math.max(s.total_worked_hours ?? 0, s.total_required_hours ?? 0)), 8),
        [availableSummaries],
    )

    const hasNoDirectReports = !teamLoading && !teamError && (team?.length ?? 0) === 0
    const recordsHref = `/attendance/records?scope=direct${weekRange ? `&${serializeReportRange(weekRange)}` : ''}`

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <PageHeader
                    title="Team Supervision"
                    meta={
                        <>
                            {day && monday && (
                                <time dateTime={day}>
                                    {attendanceDateLabel(day)} (Week from {attendanceShortDate(monday)})
                                </time>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>Attendance-enabled direct reports</span>
                        </>
                    }
                    actions={
                        <>
                            <Button asChild variant="outline" className="h-10">
                                <Link href={recordsHref}>
                                    Team records
                                    <ArrowUpRight className="size-4" aria-hidden="true" />
                                </Link>
                            </Button>
                            <Button asChild variant="gold" className="h-10">
                                <Link href="/inbox?scope=direct">
                                    Open Inbox ({oldestFirstQueue.length})
                                </Link>
                            </Button>
                        </>
                    }
                />

                <CompactAttendanceBar />
            </div>

            {hasNoDirectReports ? (
                <SectionPanel
                    headingId="no-direct-reports-heading"
                    title="No attendance-enabled direct reports"
                >
                    <EmptyState
                        icon={<Users className="size-5" aria-hidden="true" />}
                        title="Direct-report scope is currently empty"
                        description="Only employees linked to you via an attendance-enabled reporting relationship appear here. Ask an administrator to assign reporting relationships if you supervise team members."
                        action={
                            <Button asChild variant="outline" size="sm">
                                <Link href="/my-work">Open My work</Link>
                            </Button>
                        }
                    />
                </SectionPanel>
            ) : (
                <>
                    <TelemetryStrip label="Direct-report supervision metrics">
                        <TelemetryCell
                            highlight={oldestFirstQueue.length > 0}
                            label="Pending queue"
                            value={reqLoading ? <Skeleton className="h-7 w-16" /> : oldestFirstQueue.length}
                            detail={`${normalizedEntries.length} ${normalizedEntries.length === 1 ? 'entry' : 'entries'} awaiting decision`}
                            badge={<ClipboardCheck className="size-4 text-primary" aria-hidden="true" />}
                        />

                        <TelemetryCell
                            label="Direct reports"
                            value={teamLoading ? <Skeleton className="h-7 w-16" /> : (team?.length ?? 0)}
                            detail={
                                unavailableCount > 0
                                    ? `${availableSummaries.length} of ${summaries.length} summaries loaded`
                                    : 'Attendance-enabled scope'
                            }
                            badge={<Users className="size-4 text-primary" aria-hidden="true" />}
                        />

                        <TelemetryCell
                            label="Week worked"
                            value={
                                summaryLoading ? (
                                    <Skeleton className="h-7 w-24" />
                                ) : teamTotals.totalWorkedHours !== null ? (
                                    formatDuration(teamTotals.totalWorkedHours)
                                ) : (
                                    'Partial'
                                )
                            }
                            detail={
                                teamTotals.totalWorkedHours !== null
                                    ? `Across ${summaries.length} direct ${summaries.length === 1 ? 'report' : 'reports'}`
                                    : `${unavailableCount} member ${unavailableCount === 1 ? 'summary' : 'summaries'} unavailable`
                            }
                            badge={<Clock className="size-4 text-primary" aria-hidden="true" />}
                        />

                        <TelemetryCell
                            label="Week shortfalls"
                            value={
                                summaryLoading ? (
                                    <Skeleton className="h-7 w-24" />
                                ) : teamTotals.totalViolationHours !== null ? (
                                    formatDuration(teamTotals.totalViolationHours)
                                ) : (
                                    `${membersWithViolations.length} flagged`
                                )
                            }
                            detail={`${membersWithViolations.length} ${membersWithViolations.length === 1 ? 'member' : 'members'} with violation hours`}
                            badge={
                                <AlertTriangle
                                    className={cn(
                                        'size-4',
                                        membersWithViolations.length > 0 ? 'text-attendance-warning' : 'text-attendance-positive',
                                    )}
                                    aria-hidden="true"
                                />
                            }
                        />
                    </TelemetryStrip>

                    {teamError && (
                        <ErrorBanner
                            message="Could not confirm direct-report roster."
                            onRetry={() => void refetchTeam()}
                        />
                    )}

                    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
                        {/* Priority Pending Decisions (Leads directly to /inbox?scope=direct) */}
                        <SectionPanel
                            headingId="approver-queue-heading"
                            title="Pending decisions"
                            subtitle="Oldest first"
                            count={oldestFirstQueue.length}
                            action={
                                <Link
                                    href="/inbox?scope=direct"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    Review in Inbox
                                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                                </Link>
                            }
                        >
                            {reqLoading ? (
                                <div className="space-y-3 p-5">
                                    <Skeleton className="h-16 w-full" />
                                    <Skeleton className="h-16 w-full" />
                                </div>
                            ) : reqError ? (
                                <ErrorBanner
                                    message="Could not load pending requests."
                                    onRetry={() => void refetchRequests()}
                                />
                            ) : oldestFirstQueue.length === 0 ? (
                                <EmptyState
                                    icon={<CheckCircle2 className="size-5 text-attendance-positive" aria-hidden="true" />}
                                    title="Queue clear"
                                    description="No pending correction requests from your direct reports."
                                />
                            ) : (
                                <ul className="divide-y divide-border">
                                    {oldestFirstQueue.slice(0, 7).map((item) => {
                                        const [first, second] = item.entries
                                        const summaryTime = second
                                            ? `${recordedAttendanceTime(first.proposedTime)} – ${recordedAttendanceTime(second.proposedTime)}`
                                            : `${entryLabel(first.type)} ${recordedAttendanceTime(first.proposedTime)}`

                                        return (
                                            <li key={item.key}>
                                                <Link
                                                    href={`/inbox?scope=direct&request=${encodeURIComponent(item.key)}`}
                                                    className="group flex items-start justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-muted/35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                                >
                                                    <div className="flex min-w-0 items-start gap-3">
                                                        <span className="mt-0.5 shrink-0">
                                                            <EmployeeAvatar name={item.employeeName} size="sm" />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                                                                    {item.employeeName}
                                                                </span>
                                                                <StatusPill tone={item.entries.length > 1 ? 'gold' : 'neutral'}>
                                                                    {item.entries.length > 1 ? 'Paired entry' : entryLabel(first.type)}
                                                                </StatusPill>
                                                            </div>
                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                <span className="font-medium text-foreground">{attendanceShortDate(item.date)}</span>
                                                                {' · '}
                                                                <span className="font-mono tabular-nums">{summaryTime} PKT</span>
                                                            </p>
                                                            {first.reason && (
                                                                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                                                                    {first.reason}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <span className="inline-flex shrink-0 items-center gap-1 pt-1 text-xs font-medium text-primary group-hover:underline">
                                                        <Inbox className="size-3.5" aria-hidden="true" />
                                                        Review
                                                        <ArrowRight className="size-3.5" aria-hidden="true" />
                                                    </span>
                                                </Link>
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </SectionPanel>

                        {/* Week Period Snapshot */}
                        <SectionPanel
                            headingId="approver-roster-heading"
                            title="Team week snapshot"
                            count={summaries.length}
                            action={
                                <Link
                                    href={recordsHref}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    All records
                                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                                </Link>
                            }
                        >
                            {summaryLoading ? (
                                <div className="space-y-3 p-5">
                                    <Skeleton className="h-12 w-full" />
                                    <Skeleton className="h-12 w-full" />
                                    <Skeleton className="h-12 w-full" />
                                </div>
                            ) : summaryError ? (
                                <ErrorBanner message="Could not load team attendance summaries." onRetry={() => void refetchSummary()} />
                            ) : sortedRoster.length === 0 ? (
                                <EmptyState
                                    icon={<Users className="size-5" aria-hidden="true" />}
                                    title="No team summaries"
                                    description="Direct-report week summaries will appear once attendance data loads."
                                />
                            ) : (
                                <ul className="divide-y divide-border">
                                    {sortedRoster.map((member) => {
                                        const isUnavailable = member.summaryState === 'unavailable'
                                        const worked = member.total_worked_hours ?? 0
                                        const required = member.total_required_hours ?? 0
                                        const violation = member.total_violation_hours ?? 0
                                        const widthPct = Math.min(100, Math.round((worked / maxTeamWorked) * 100))

                                        return (
                                            <li key={member.employee_id} className="px-5 py-3.5 hover:bg-muted/25">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <EmployeeAvatar name={member.name} size="sm" />
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-medium text-foreground">
                                                                {member.name}
                                                            </p>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {member.job_title} · {member.team_name}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {isUnavailable ? (
                                                        <StatusPill tone="warning">Unavailable</StatusPill>
                                                    ) : (
                                                        <div className="text-right font-mono text-xs tabular-nums">
                                                            <p className="font-semibold text-foreground">{formatDuration(worked)}</p>
                                                            {violation > 0 ? (
                                                                <p className="text-attendance-warning">-{formatDuration(violation)}</p>
                                                            ) : (
                                                                <p className="text-muted-foreground">of {formatDuration(required)}</p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {!isUnavailable && (
                                                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className={cn(
                                                                'h-full rounded-full transition-[width]',
                                                                violation > 0 ? 'bg-attendance-warning' : 'bg-primary',
                                                            )}
                                                            style={{ width: `${widthPct}%` }}
                                                        />
                                                    </div>
                                                )}
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </SectionPanel>
                    </div>
                </>
            )}
        </div>
    )
}
