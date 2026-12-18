'use client'

import Link from 'next/link'
import { ArrowUpRight, Radio, RefreshCw } from 'lucide-react'
import { ActivityTicker } from '@/components/admin/ActivityTicker'
import { TeamTable } from '@/components/admin/TeamTable'
import { AttendanceWorkspaceShell } from '@/components/attendance/AttendanceWorkspaceShell'
import { ErrorBanner, ProgressArc } from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useOrgSummary } from '@/hooks/useOrgSummary'
import { attendanceDateLabel } from '@/lib/attendance-day'
import { cn } from '@/lib/utils'

export function OrganizationLive() {
    const { day, time } = useAttendanceClock()
    const { summary, isLoading, isFetching, error, refetch } = useOrgSummary(day)

    const openShare = summary && summary.total_employees > 0
        ? Math.round((100 * summary.present_today) / summary.total_employees)
        : null

    return (
        <AttendanceWorkspaceShell
            meta={
                <>
                    <span>Organization live event snapshot (latest PKT event, not physical presence)</span>
                    {day && (
                        <>
                            <span aria-hidden="true">·</span>
                            <time dateTime={day}>{attendanceDateLabel(day)}, {time} PKT</time>
                        </>
                    )}
                </>
            }
            actions={
                <>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                        className="h-10 gap-1.5 text-muted-foreground hover:text-foreground"
                    >
                        <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} aria-hidden="true" />
                        Refresh
                    </Button>
                    <Button asChild variant="outline" className="h-10">
                        <Link href="/attendance/analytics">
                            Analytics & export
                            <ArrowUpRight className="size-4" aria-hidden="true" />
                        </Link>
                    </Button>
                </>
            }
        >
            <section
                aria-labelledby="live-summary-heading"
                className="overflow-hidden rounded-xl border border-border bg-card"
            >
                <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                    <div className="flex items-center gap-2">
                        <Radio aria-hidden="true" className="size-4 text-attendance-positive" />
                        <h2 id="live-summary-heading" className="text-sm font-semibold text-foreground">
                            Current open check-in snapshot
                        </h2>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {isFetching ? 'Syncing…' : `As of ${time} PKT`}
                    </span>
                </div>

                {isLoading ? (
                    <div role="status" aria-label="Loading live attendance" className="grid gap-4 p-5 sm:grid-cols-3">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                ) : error ? (
                    <ErrorBanner
                        message="Could not load live attendance summary."
                        onRetry={() => void refetch()}
                        retryLabel="Retry live summary"
                    />
                ) : summary ? (
                    <dl className="grid grid-cols-2 divide-y divide-border sm:grid-cols-[1.5fr_1fr_1fr] sm:divide-x sm:divide-y-0">
                        <div className="cohesance-hero-band col-span-2 flex items-center justify-between gap-4 px-5 py-4 sm:col-span-1">
                            <div>
                                <dt className="text-xs font-medium text-muted-foreground">Open sessions</dt>
                                <dd className="mt-1 text-3xl leading-none font-semibold tracking-tight tabular-nums text-foreground">
                                    {summary.present_today}
                                </dd>
                                {openShare !== null && (
                                    <dd className="mt-1 text-xs text-muted-foreground">{openShare}% of active workforce</dd>
                                )}
                            </div>
                            <ProgressArc percent={openShare} size={52} />
                        </div>
                        <div className="px-5 py-4">
                            <dt className="text-xs font-medium text-muted-foreground">Active workforce</dt>
                            <dd className="mt-1 text-3xl leading-none font-semibold tracking-tight tabular-nums text-foreground">
                                {summary.total_employees}
                            </dd>
                        </div>
                        <div className="px-5 py-4">
                            <dt className="text-xs font-medium text-muted-foreground">No open session</dt>
                            <dd className="mt-1 text-3xl leading-none font-semibold tracking-tight tabular-nums text-foreground">
                                {summary.absent_today}
                            </dd>
                            <dd className="mt-1 text-xs text-muted-foreground">Includes not yet punched or checked out</dd>
                        </div>
                    </dl>
                ) : (
                    <p role="status" className="px-5 py-4 text-sm text-muted-foreground">
                        Live attendance summary is unavailable.
                    </p>
                )}
            </section>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <TeamTable />
                <ActivityTicker />
            </div>
        </AttendanceWorkspaceShell>
    )
}
