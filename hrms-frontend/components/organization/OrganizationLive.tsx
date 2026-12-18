'use client'

import Link from 'next/link'
import { ArrowUpRight, Radio } from 'lucide-react'
import { ActivityTicker } from '@/components/admin/ActivityTicker'
import { TeamTable } from '@/components/admin/TeamTable'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrgSummary } from '@/hooks/useOrgSummary'

export function OrganizationLive() {
    const { summary, isLoading, error, refetch } = useOrgSummary()

    const openShare = summary && summary.total_employees > 0
        ? Math.round(100 * summary.present_today / summary.total_employees)
        : null

    return (
        <section className="space-y-4">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-[2rem] leading-none font-semibold tracking-[-0.055em] sm:text-[2.625rem]">Live attendance</h1>
                    <p className="mt-2 text-sm text-muted-foreground">Team presence and today&apos;s punches in PKT</p>
                </div>
                <Button asChild variant="outline" className="min-h-10 bg-card">
                    <Link href="/organization/reports/attendance">Attendance report <ArrowUpRight aria-hidden="true" /></Link>
                </Button>
            </header>

            <section aria-labelledby="live-summary-heading" className="rounded-xl border border-border bg-card p-4">
                <h2 id="live-summary-heading" className="flex items-center gap-2 text-sm font-semibold"><Radio aria-hidden="true" className="size-4 text-attendance-positive" />Today&apos;s attendance</h2>
                {isLoading ? (
                    <div role="status" aria-label="Loading live attendance" className="grid gap-4 border-y border-border py-5 sm:grid-cols-3">
                        <Skeleton className="h-14 w-full" />
                        <Skeleton className="h-14 w-full" />
                        <Skeleton className="h-14 w-full" />
                    </div>
                ) : error ? (
                    <div className="flex flex-wrap items-center gap-3 border-y border-border py-4">
                        <p role="status" className="text-sm text-attendance-warning">Could not load live attendance summary.</p>
                        <Button type="button" variant="outline" className="min-h-11" onClick={() => void refetch()}>
                            Retry live summary
                        </Button>
                    </div>
                ) : summary ? (
                    <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[1.65fr_1fr_1fr]">
                        <div className="col-span-2 rounded-lg bg-accent px-4 py-3 sm:col-span-1">
                            <dt className="text-xs font-medium text-muted-foreground">Open sessions</dt>
                            <dd className="mt-1 text-4xl leading-none font-semibold tracking-[-0.06em] tabular-nums text-accent-foreground">{summary.present_today}</dd>
                            {openShare !== null && <dd className="mt-1 text-xs text-muted-foreground">{openShare}% of active employees</dd>}
                        </div>
                        <div className="border-l border-border px-3 py-3">
                            <dt className="text-xs font-medium text-muted-foreground">Active employees</dt>
                            <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{summary.total_employees}</dd>
                        </div>
                        <div className="border-l border-border px-3 py-3">
                            <dt className="text-xs font-medium text-muted-foreground">No open session</dt>
                            <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{summary.absent_today}</dd>
                        </div>
                    </dl>
                ) : (
                    <p role="status" className="border-y border-border py-4 text-sm text-muted-foreground">
                        Live attendance summary is unavailable.
                    </p>
                )}
            </section>

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <div className="min-w-0 rounded-xl border border-border bg-card p-4"><TeamTable /></div>
                <div className="min-w-0 rounded-xl border border-border bg-card p-4"><ActivityTicker /></div>
            </div>
        </section>
    )
}
