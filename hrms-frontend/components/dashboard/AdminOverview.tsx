'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import {
    AlertCircle,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    Inbox,
    Layers,
    Radio,
    RefreshCw,
    Users,
    UsersRound,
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
import { useAdminActivityFeed } from '@/hooks/useAdminActivityFeed'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useOrgSummary } from '@/hooks/useOrgSummary'
import { usePendingRequests } from '@/hooks/usePendingRequests'
import { useAllTeamsDailySummary } from '@/hooks/useTeamsSummary'
import {
    attendanceDateLabel,
    attendanceShortDate,
    recordedAttendanceTime,
} from '@/lib/attendance-day'
import { entryLabel, groupReviewItems, normalizeReviewRequests } from '@/lib/review-requests'
import { cn } from '@/lib/utils'

export function AdminOverview() {
    const { day, time } = useAttendanceClock()

    const { summary, isLoading: orgLoading, isFetching: orgFetching, error: orgError, refetch: refetchOrg } = useOrgSummary(day)
    const { teams, isLoading: teamsLoading, error: teamsError, refetch: refetchTeams } = useAllTeamsDailySummary(day)
    const { requests, isLoading: reqLoading, error: reqError, refetch: refetchRequests } = usePendingRequests()
    const {
        activities,
        hasData: hasActivityData,
        isLoading: activityLoading,
        error: activityError,
        refetch: refetchActivity,
    } = useAdminActivityFeed()

    const sortedTeams = useMemo(() => {
        if (!teams) return []
        return [...teams].sort((a, b) => {
            if (a.team_id === 0) return 1
            if (b.team_id === 0) return -1
            return b.total_employees - a.total_employees || a.team_name.localeCompare(b.team_name)
        })
    }, [teams])

    const unassignedTeam = useMemo(
        () => sortedTeams.find((t) => t.team_id === 0),
        [sortedTeams],
    )

    const unassignedCount = unassignedTeam?.total_employees ?? 0
    const assignedCount = summary ? Math.max(0, summary.total_employees - unassignedCount) : null
    const noOpenCount = summary ? Math.max(0, summary.total_employees - summary.present_today) : 0

    const teamsWithZeroOpen = useMemo(
        () => sortedTeams.filter((t) => t.team_id !== 0 && t.total_employees > 0 && t.present_today === 0),
        [sortedTeams],
    )

    const reviewItems = useMemo(() => {
        if (!requests) return []
        return [...groupReviewItems(normalizeReviewRequests(requests))].sort((a, b) => a.date.localeCompare(b.date))
    }, [requests])

    const activityPreview = useMemo(() => activities.slice(0, 6), [activities])

    const attentionQueueEmpty =
        !reqLoading && !teamsLoading && reviewItems.length === 0 && unassignedCount === 0 && teamsWithZeroOpen.length === 0

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <PageHeader
                    title="Workforce Overview"
                    meta={
                        <>
                            <span>Organization scope</span>
                            {day && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <time dateTime={day}>
                                        As of {attendanceDateLabel(day)}, {time} PKT
                                    </time>
                                </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{orgFetching ? 'Refreshing snapshot…' : 'Snapshot synchronized'}</span>
                        </>
                    }
                    actions={
                        <>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={orgFetching}
                                onClick={() => {
                                    void refetchOrg()
                                    void refetchTeams()
                                    void refetchRequests()
                                    void refetchActivity()
                                }}
                                className="h-10 gap-1.5 text-muted-foreground hover:text-foreground"
                            >
                                <RefreshCw className={cn('size-3.5', orgFetching && 'animate-spin')} aria-hidden="true" />
                                Refresh
                            </Button>
                            <Button asChild variant="outline" className="h-10">
                                <Link href="/attendance/live">
                                    Open Live
                                    <ArrowUpRight className="size-4" aria-hidden="true" />
                                </Link>
                            </Button>
                            <Button asChild variant="gold" className="h-10">
                                <Link href="/inbox?scope=organization">
                                    Inbox ({reviewItems.length})
                                </Link>
                            </Button>
                        </>
                    }
                />

                <CompactAttendanceBar />
            </div>

            {orgError && (
                <ErrorBanner
                    message="Could not load organization attendance snapshot."
                    onRetry={() => void refetchOrg()}
                />
            )}

            {/* Compact 4-signal operational strip linking directly to destination workspaces */}
            <TelemetryStrip label="Organization signals">
                <TelemetryCell
                    label="Active workforce"
                    value={orgLoading ? <Skeleton className="h-7 w-16" /> : (summary?.total_employees ?? '—')}
                    detail={
                        <Link href="/people" className="text-xs font-medium text-primary hover:underline">
                            Open directory
                        </Link>
                    }
                    badge={<UsersRound className="size-4 text-primary" aria-hidden="true" />}
                />

                <TelemetryCell
                    highlight={(summary?.present_today ?? 0) > 0}
                    label="Open sessions"
                    value={orgLoading ? <Skeleton className="h-7 w-16" /> : (summary?.present_today ?? '—')}
                    detail={
                        summary ? (
                            <Link href="/attendance/live" className="text-xs font-medium text-primary hover:underline">
                                {noOpenCount} with no open session
                            </Link>
                        ) : 'Current PKT check-ins'
                    }
                    badge={<Radio className="size-4 text-attendance-positive" aria-hidden="true" />}
                />

                <TelemetryCell
                    highlight={reviewItems.length > 0}
                    label="Pending inbox"
                    value={reqLoading ? <Skeleton className="h-7 w-16" /> : reviewItems.length}
                    detail={
                        <Link href="/inbox?scope=organization" className="text-xs font-medium text-primary hover:underline">
                            {requests?.length ?? 0} {(requests?.length ?? 0) === 1 ? 'entry' : 'entries'} awaiting decision
                        </Link>
                    }
                    badge={<Inbox className="size-4 text-primary" aria-hidden="true" />}
                />

                <TelemetryCell
                    label="Team assignment"
                    value={
                        orgLoading || teamsLoading ? (
                            <Skeleton className="h-7 w-20" />
                        ) : assignedCount !== null ? (
                            `${assignedCount} / ${summary?.total_employees ?? 0}`
                        ) : '—'
                    }
                    detail={
                        unassignedCount > 0 ? (
                            <Link href="/people?team=0" className="text-xs font-medium text-attendance-warning hover:underline">
                                {unassignedCount} active unassigned
                            </Link>
                        ) : (
                            <Link href="/people/departments" className="text-xs font-medium text-primary hover:underline">
                                View departments
                            </Link>
                        )
                    }
                    badge={<Layers className="size-4 text-primary" aria-hidden="true" />}
                />
            </TelemetryStrip>

            {/* Primary Focus: Attention & Decision Center | Secondary: Team Distribution & Activity Preview */}
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
                <SectionPanel
                    headingId="attention-center-heading"
                    title="Attention center"
                    count={reviewItems.length + (unassignedCount > 0 ? 1 : 0) + teamsWithZeroOpen.length}
                    action={
                        <Link
                            href="/inbox?scope=organization"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            Open Inbox
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    }
                >
                    {reqLoading && teamsLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                        </div>
                    ) : reqError ? (
                        <ErrorBanner message="Could not load pending requests." onRetry={() => void refetchRequests()} />
                    ) : attentionQueueEmpty ? (
                        <EmptyState
                            icon={<CheckCircle2 className="size-5 text-attendance-positive" aria-hidden="true" />}
                            title="No immediate attention items"
                            description="All pending requests are cleared and active staff have department assignments."
                        />
                    ) : (
                        <div className="divide-y divide-border">
                            {unassignedCount > 0 && (
                                <Link
                                    href="/people?team=0"
                                    className="flex items-center justify-between gap-4 bg-attendance-warning-surface/40 px-5 py-3.5 transition-colors hover:bg-attendance-warning-surface/65 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                >
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-attendance-warning" aria-hidden="true" />
                                        <div>
                                            <p className="text-sm font-medium text-foreground">
                                                {unassignedCount} active {unassignedCount === 1 ? 'employee lacks' : 'employees lack'} a department assignment
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Assign departments in People Directory so default team policies apply cleanly.
                                            </p>
                                        </div>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-attendance-warning">
                                        Review staff
                                        <ArrowRight className="size-3.5" aria-hidden="true" />
                                    </span>
                                </Link>
                            )}

                            {reviewItems.slice(0, 6).map((item) => {
                                const [first, second] = item.entries
                                const timeSummary = second
                                    ? `${recordedAttendanceTime(first.proposedTime)} – ${recordedAttendanceTime(second.proposedTime)}`
                                    : `${entryLabel(first.type)} ${recordedAttendanceTime(first.proposedTime)}`

                                return (
                                    <Link
                                        key={item.key}
                                        href={`/inbox?scope=organization&request=${encodeURIComponent(item.key)}`}
                                        className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-muted/35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <EmployeeAvatar name={item.employeeName} size="sm" />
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
                                                    {attendanceShortDate(item.date)} ·{' '}
                                                    <span className="font-mono tabular-nums text-foreground">{timeSummary} PKT</span>
                                                    {item.team ? ` · ${item.team}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                                            Inspect
                                            <ArrowRight className="size-3.5" aria-hidden="true" />
                                        </span>
                                    </Link>
                                )
                            })}

                            {reviewItems.length > 6 && (
                                <div className="px-5 py-3 text-right">
                                    <Link href="/inbox?scope=organization" className="text-xs font-medium text-primary hover:underline">
                                        View all {reviewItems.length} pending requests in Inbox →
                                    </Link>
                                </div>
                            )}

                            {teamsWithZeroOpen.length > 0 && (
                                <div className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs">
                                    <div className="min-w-0">
                                        <span className="font-medium text-foreground">
                                            {teamsWithZeroOpen.length} {teamsWithZeroOpen.length === 1 ? 'department has' : 'departments have'} no open check-ins today
                                        </span>
                                        <p className="mt-0.5 truncate text-muted-foreground">
                                            {teamsWithZeroOpen.slice(0, 4).map((t) => `${t.team_name} (${t.total_employees})`).join(' · ')}
                                        </p>
                                    </div>
                                    <Link href="/attendance/live" className="shrink-0 font-medium text-primary hover:underline">
                                        Check Live →
                                    </Link>
                                </div>
                            )}
                        </div>
                    )}
                </SectionPanel>

                {/* Right Column: Team Headcount Distribution + Concise Recent Activity Preview */}
                <div className="space-y-6">
                    <SectionPanel
                        headingId="team-dist-heading"
                        title="Department snapshot"
                        count={sortedTeams.length}
                        action={
                            <Link
                                href="/people/departments"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                Departments
                                <ArrowUpRight className="size-3.5" aria-hidden="true" />
                            </Link>
                        }
                    >
                        {teamsLoading ? (
                            <div className="space-y-3 p-5">
                                <Skeleton className="h-9 w-full" />
                                <Skeleton className="h-9 w-full" />
                                <Skeleton className="h-9 w-full" />
                            </div>
                        ) : teamsError ? (
                            <ErrorBanner message="Could not load department distribution." onRetry={() => void refetchTeams()} />
                        ) : sortedTeams.length === 0 ? (
                            <EmptyState
                                icon={<Users className="size-5" aria-hidden="true" />}
                                title="No active departments"
                                description="Create departments under People to organize staff and defaults."
                            />
                        ) : (
                            <ul className="divide-y divide-border">
                                {sortedTeams.slice(0, 6).map((team) => {
                                    const pct = team.total_employees > 0
                                        ? Math.round((team.present_today / team.total_employees) * 100)
                                        : 0
                                    return (
                                        <li key={team.team_id} className="px-5 py-3">
                                            <div className="flex items-center justify-between gap-2 text-sm">
                                                <span className={cn(
                                                    'truncate font-medium',
                                                    team.team_id === 0 ? 'text-attendance-warning' : 'text-foreground',
                                                )}>
                                                    {team.team_name}
                                                </span>
                                                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                                                    <strong className="font-semibold text-foreground">{team.present_today}</strong> / {team.total_employees} open
                                                </span>
                                            </div>
                                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className={cn(
                                                        'h-full rounded-full transition-[width]',
                                                        team.team_id === 0 ? 'bg-attendance-warning' : 'bg-primary',
                                                    )}
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </li>
                                    )
                                })}
                            </ul>
                        )}
                    </SectionPanel>

                    <SectionPanel
                        headingId="org-activity-preview-heading"
                        title="Latest check-ins & outs"
                        action={
                            <Link
                                href="/attendance/live"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                Open Live workspace
                                <ArrowUpRight className="size-3.5" aria-hidden="true" />
                            </Link>
                        }
                    >
                        {activityLoading ? (
                            <div className="space-y-3 p-5">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        ) : activityError && !hasActivityData ? (
                            <ErrorBanner message="Could not load latest punches." onRetry={() => void refetchActivity()} />
                        ) : activityPreview.length === 0 ? (
                            <p className="p-5 text-sm text-muted-foreground">
                                No attendance events recorded today yet.
                            </p>
                        ) : (
                            <ol className="divide-y divide-border">
                                {activityPreview.map((event) => {
                                    const isIn = event.event_type === 'CHECK_IN'
                                    return (
                                        <li key={event.event_id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                                            <span className="truncate font-medium text-foreground">{event.employee_name}</span>
                                            <div className="flex shrink-0 items-center gap-2">
                                                <StatusPill tone={isIn ? 'positive' : 'neutral'} dot>
                                                    {isIn ? 'In' : 'Out'}
                                                </StatusPill>
                                                <time
                                                    dateTime={event.event_timestamp}
                                                    className="font-mono text-xs tabular-nums text-muted-foreground"
                                                >
                                                    {event.formatted_time}
                                                </time>
                                            </div>
                                        </li>
                                    )
                                })}
                            </ol>
                        )}
                    </SectionPanel>
                </div>
            </div>
        </div>
    )
}
