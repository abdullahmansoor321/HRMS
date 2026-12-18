'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { ArrowUpRight, CheckCircle2, Search, Users } from 'lucide-react'
import {
    EmployeeAvatar,
    EmptyState,
    ErrorBanner,
    PageHeader,
    StatusPill,
} from '@/components/dashboard/OverviewPrimitives'
import { ReviewDetail } from '@/components/review/ReviewDetail'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { usePendingRequests } from '@/hooks/usePendingRequests'
import { useReviewDecisions, type DecisionAction } from '@/hooks/useReviewDecisions'
import { attendanceShortDate, recordedAttendanceTime } from '@/lib/attendance-day'
import {
    entryLabel,
    findReviewItem,
    groupReviewItems,
    normalizeReviewRequests,
    parseRequestParam,
    type ReviewEntry,
    type ReviewItem,
    type ReviewScope,
} from '@/lib/review-requests'
import { cn } from '@/lib/utils'

function itemSummary(item: ReviewItem) {
    const [first, second] = item.entries
    if (second) return `In ${recordedAttendanceTime(first.proposedTime)} · Out ${recordedAttendanceTime(second.proposedTime)}`
    return `${entryLabel(first.type)} ${recordedAttendanceTime(first.proposedTime)}`
}

export function ReviewQueue({ scope: defaultScope }: { scope?: ReviewScope }) {
    const { isAdmin } = useAuth()
    const pathname = usePathname()
    const search = useSearchParams()

    const scopeParam = search.get('scope')
    const resolvedScope: ReviewScope = (() => {
        if (scopeParam === 'organization' && isAdmin) return 'organization'
        if (scopeParam === 'direct' || scopeParam === 'team') return 'team'
        return defaultScope ?? 'team'
    })()

    const isCanonicalInbox = pathname === '/inbox'
    const scopeQueryValue = resolvedScope === 'organization' ? 'organization' : 'direct'
    const basePath = isCanonicalInbox
        ? `/inbox?scope=${scopeQueryValue}`
        : resolvedScope === 'team'
            ? '/team/requests'
            : '/organization/requests'

    const detailHref = (requestKey: string | number) =>
        isCanonicalInbox
            ? `/inbox?scope=${scopeQueryValue}&request=${requestKey}`
            : `${basePath}?request=${requestKey}`

    const team = useApproverRequests({ enabled: resolvedScope === 'team' })
    const directReports = useApproverTeam({ enabled: resolvedScope === 'team' })
    const organization = usePendingRequests({ enabled: resolvedScope === 'organization' })
    const source = resolvedScope === 'team' ? team : organization

    const { decide, outcomes, busy, announcement } = useReviewDecisions()
    const [filter, setFilter] = useState('')
    const [snapshot, setSnapshot] = useState<ReviewEntry[] | null>(null)
    const pageHeading = useRef<HTMLHeadingElement>(null)
    const detailHeading = useRef<HTMLHeadingElement>(null)
    const previousRequest = useRef<number | null | undefined>(undefined)

    const title = 'Inbox'
    const scopeNote = resolvedScope === 'organization'
        ? 'Organization-wide pending attendance corrections · PKT'
        : 'Direct-report scope · Attendance-enabled reporting relationships · PKT'

    const directReportIds = useMemo(
        () => new Set((directReports.team ?? []).map((m) => m.employee_id)),
        [directReports.team],
    )

    // Filter out global admin bleed-through on Direct Reports scope so team scope stays accurate.
    const scopedSourceRequests = useMemo(() => {
        if (!source.requests) return undefined
        if (resolvedScope === 'team' && isAdmin && directReports.team) {
            return source.requests.filter((r) => directReportIds.has(r.employee_id))
        }
        return source.requests
    }, [source.requests, resolvedScope, isAdmin, directReports.team, directReportIds])

    const entries = useMemo(
        () => (scopedSourceRequests ? normalizeReviewRequests(scopedSourceRequests) : undefined),
        [scopedSourceRequests],
    )
    const items = useMemo(() => groupReviewItems(entries ?? []), [entries])
    const livePendingIds = useMemo(() => new Set((entries ?? []).map((entry) => entry.id)), [entries])

    const rawRequest = search.get('request')
    const requestId = parseRequestParam(rawRequest)
    const invalidLink = rawRequest !== null && requestId === null
    const liveItem = findReviewItem(items, requestId)
    const kept = requestId !== null && snapshot?.some((entry) => entry.id === requestId) ? snapshot : null
    const viewEntries = kept ?? liveItem?.entries ?? null
    const selectedKey = viewEntries?.[0]?.id ?? null

    const needle = filter.trim().toLowerCase()
    const visibleItems = needle
        ? items.filter((item) =>
            `${item.employeeName} ${item.team ?? ''} ${item.entries.map((e) => e.reason).join(' ')}`
                .toLowerCase()
                .includes(needle),
        )
        : items

    useEffect(() => {
        const before = previousRequest.current
        previousRequest.current = requestId
        if (before === undefined || before === requestId) return
        if (requestId !== null) {
            detailHeading.current?.focus()
            return
        }
        const row = before !== null ? document.getElementById('review-link-' + before) : null
        ;(row ?? pageHeading.current)?.focus()
    }, [requestId])

    async function handleDecide(target: ReviewEntry[], action: DecisionAction) {
        setSnapshot(viewEntries)
        const ran = await decide(target, action)
        if (ran) detailHeading.current?.focus()
    }

    const hasQueue = !!entries
    const showDetailPane = requestId !== null
    const hasZeroDirectReports =
        resolvedScope === 'team' && !directReports.isLoading && !directReports.error && (directReports.team?.length ?? 0) === 0

    const directScopeHref = isCanonicalInbox ? '/inbox?scope=direct' : '/team/requests'
    const orgScopeHref = isCanonicalInbox ? '/inbox?scope=organization' : '/organization/requests'

    return (
        <div className="flex flex-col gap-5">
            <PageHeader
                headingRef={pageHeading}
                title={title}
                meta={<span>{scopeNote}</span>}
                actions={
                    isAdmin ? (
                        <div className="inline-flex rounded-lg border border-border bg-card p-1 text-xs" role="group" aria-label="Approval scope">
                            <Link
                                href={directScopeHref}
                                className={cn(
                                    'rounded-md px-3 py-1.5 font-medium transition-colors',
                                    resolvedScope === 'team' ? 'cohesance-nav-active font-semibold' : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                Direct reports
                            </Link>
                            <Link
                                href={orgScopeHref}
                                className={cn(
                                    'rounded-md px-3 py-1.5 font-medium transition-colors',
                                    resolvedScope === 'organization' ? 'cohesance-nav-active font-semibold' : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                Organization
                            </Link>
                        </div>
                    ) : undefined
                }
            />

            {invalidLink && (
                <p role="status" className="rounded-lg border border-attendance-warning/35 bg-attendance-warning-surface px-4 py-2.5 text-sm text-attendance-warning">
                    That request link is not valid. Choose a request from the queue.
                </p>
            )}

            <div className={cn('grid gap-6', showDetailPane && 'lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start')}>
                <section aria-labelledby="queue-title" className={cn('overflow-hidden rounded-xl border border-border bg-card', showDetailPane && 'hidden lg:block')}>
                    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5">
                        <h2 id="queue-title" className="text-base font-semibold text-foreground">Pending</h2>
                        {hasQueue && (
                            <StatusPill tone={items.length > 0 ? 'gold' : 'neutral'}>
                                {items.length} {items.length === 1 ? 'request' : 'requests'}
                            </StatusPill>
                        )}
                    </div>

                    {items.length > 4 && (
                        <div className="border-b border-border bg-muted/25 px-4 py-3">
                            <label className="relative block">
                                <span className="sr-only">Filter by name or team</span>
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    type="search"
                                    value={filter}
                                    onChange={(event) => setFilter(event.target.value)}
                                    placeholder="Filter by name, team, or reason…"
                                    className="h-9 pl-9 text-xs"
                                />
                            </label>
                        </div>
                    )}

                    {source.error && (
                        <ErrorBanner
                            message={
                                hasQueue
                                    ? 'Could not refresh the queue. Showing the last loaded list.'
                                    : source.error instanceof Error && source.error.message
                                        ? `Could not load pending requests. ${source.error.message}`
                                        : 'Could not load pending requests.'
                            }
                            onRetry={() => void source.refetch()}
                            retryLabel="Retry queue"
                        />
                    )}

                    {source.isLoading && (
                        <p role="status" className="px-4 py-4 text-sm text-muted-foreground">Loading pending requests…</p>
                    )}

                    {hasQueue && !items.length && (
                        hasZeroDirectReports ? (
                            <EmptyState
                                icon={<Users className="size-5" aria-hidden="true" />}
                                title="No attendance-enabled direct reports"
                                description={
                                    isAdmin
                                        ? 'You have no attendance-enabled direct reports. Switch to Organization scope to review company-wide requests.'
                                        : 'No employees currently report to you for attendance approval.'
                                }
                                action={
                                    isAdmin ? (
                                        <Link
                                            href={orgScopeHref}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                                        >
                                            Switch to Organization scope
                                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                                        </Link>
                                    ) : undefined
                                }
                            />
                        ) : (
                            <EmptyState
                                icon={<CheckCircle2 className="size-5 text-attendance-positive" aria-hidden="true" />}
                                title="No pending requests"
                                description={
                                    resolvedScope === 'team' && isAdmin
                                        ? 'No pending corrections for your direct reports. Switch to Organization scope for global requests.'
                                        : 'New attendance correction requests appear here.'
                                }
                                action={
                                    resolvedScope === 'team' && isAdmin ? (
                                        <Link
                                            href={orgScopeHref}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                                        >
                                            Open Organization scope
                                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                                        </Link>
                                    ) : undefined
                                }
                            />
                        )
                    )}

                    {hasQueue && items.length > 0 && !visibleItems.length && (
                        <p className="px-4 py-5 text-sm text-muted-foreground">No pending requests match that filter.</p>
                    )}

                    {visibleItems.length > 0 && (
                        <ul className="divide-y divide-border">
                            {visibleItems.map((item) => {
                                const selected = item.entries[0].id === selectedKey
                                return (
                                    <li key={item.key}>
                                        <Link
                                            id={'review-link-' + item.key}
                                            href={detailHref(item.key)}
                                            scroll={false}
                                            aria-current={selected ? 'true' : undefined}
                                            className={cn(
                                                'flex items-start gap-3 px-4 py-3.5 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                                                selected ? 'cohesance-row-selected' : 'hover:bg-muted/30',
                                            )}
                                        >
                                            <EmployeeAvatar name={item.employeeName} size="sm" />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-baseline justify-between gap-2">
                                                    <span className="truncate text-sm font-semibold text-foreground">{item.employeeName}</span>
                                                    <span className="shrink-0 text-[0.6875rem] whitespace-nowrap text-muted-foreground">
                                                        {attendanceShortDate(item.date)}
                                                    </span>
                                                </div>
                                                <span className="mt-0.5 block font-mono text-xs tabular-nums text-primary">
                                                    {itemSummary(item)}
                                                </span>
                                                {item.team && (
                                                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.team}</span>
                                                )}
                                            </div>
                                        </Link>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </section>

                {showDetailPane && (
                    <section aria-label="Request detail">
                        {viewEntries ? (
                            <ReviewDetail
                                entries={viewEntries}
                                livePendingIds={livePendingIds}
                                outcomes={outcomes}
                                busy={busy}
                                announcement={announcement}
                                headingRef={detailHeading}
                                backHref={basePath}
                                onDecide={(target, action) => void handleDecide(target, action)}
                            />
                        ) : requestId !== null && hasQueue ? (
                            <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-5">
                                <h2 ref={detailHeading} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
                                    Request not in your queue
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    It is no longer pending, or it is outside the requests you can review. Nothing was changed.
                                </p>
                                <Link
                                    href={basePath}
                                    scroll={false}
                                    className="inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                >
                                    Back to queue
                                </Link>
                            </div>
                        ) : (
                            <p role="status" className="text-sm text-muted-foreground">Loading request…</p>
                        )}
                    </section>
                )}
            </div>
        </div>
    )
}
