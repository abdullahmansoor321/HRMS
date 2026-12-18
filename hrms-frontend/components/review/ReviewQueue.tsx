'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ReviewDetail } from '@/components/review/ReviewDetail'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { usePendingRequests } from '@/hooks/usePendingRequests'
import { useReviewDecisions, type DecisionAction } from '@/hooks/useReviewDecisions'
import { attendanceShortDate, recordedAttendanceTime } from '@/lib/attendance-day'
import {
    entryLabel, findReviewItem, groupReviewItems, normalizeReviewRequests, parseRequestParam,
    type ReviewEntry, type ReviewItem, type ReviewScope,
} from '@/lib/review-requests'
import { cn } from '@/lib/utils'

function itemSummary(item: ReviewItem) {
    const [first, second] = item.entries
    if (second) return `In ${recordedAttendanceTime(first.proposedTime)} · Out ${recordedAttendanceTime(second.proposedTime)}`
    return `${entryLabel(first.type)} ${recordedAttendanceTime(first.proposedTime)} only`
}

export function ReviewQueue({ scope }: { scope: ReviewScope }) {
    const { isAdmin } = useAuth()
    const search = useSearchParams()
    const team = useApproverRequests({ enabled: scope === 'team' })
    const organization = usePendingRequests({ enabled: scope === 'organization' })
    const source = scope === 'team' ? team : organization
    const { decide, outcomes, busy, announcement } = useReviewDecisions()
    const [filter, setFilter] = useState('')
    const [snapshot, setSnapshot] = useState<ReviewEntry[] | null>(null)
    const pageHeading = useRef<HTMLHeadingElement>(null)
    const detailHeading = useRef<HTMLHeadingElement>(null)
    const previousRequest = useRef<number | null | undefined>(undefined)

    const basePath = scope === 'team' ? '/team/requests' : '/organization/requests'
    const title = scope === 'team' ? 'Team requests' : 'Organization requests'
    const scopeNote = scope === 'organization'
        ? 'Every employee. Pending attendance corrections.'
        : isAdmin ? 'Administrator view: every employee. Pending attendance corrections.'
            : 'Your direct reports with an attendance relationship. Pending attendance corrections.'

    const entries = useMemo(() => (source.requests ? normalizeReviewRequests(source.requests) : undefined), [source.requests])
    const items = useMemo(() => groupReviewItems(entries ?? []), [entries])
    const livePendingIds = useMemo(() => new Set((entries ?? []).map(entry => entry.id)), [entries])

    const rawRequest = search.get('request')
    const requestId = parseRequestParam(rawRequest)
    const invalidLink = rawRequest !== null && requestId === null
    const liveItem = findReviewItem(items, requestId)
    const kept = requestId !== null && snapshot?.some(entry => entry.id === requestId) ? snapshot : null
    const viewEntries = kept ?? liveItem?.entries ?? null
    const selectedKey = viewEntries?.[0]?.id ?? null

    const needle = filter.trim().toLowerCase()
    const visibleItems = needle
        ? items.filter(item => (item.employeeName + ' ' + (item.team ?? '')).toLowerCase().includes(needle))
        : items

    // Keyboard and screen-reader focus: into the opened request, and back to its row on close.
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

    return (
        <div className="flex flex-col gap-5">
            <header>
                <h1 ref={pageHeading} tabIndex={-1} className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.045em] focus:outline-none sm:text-[2.625rem]">{title}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{scopeNote} Times are Pakistan time (PKT).</p>
            </header>

            {invalidLink && (
                <p role="status" className="rounded-md bg-attendance-warning-surface px-3 py-2 text-sm text-attendance-warning">
                    That request link is not valid. Choose a request from the queue.
                </p>
            )}

            <div className={cn('grid gap-5', showDetailPane && 'lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)] lg:items-start')}>
                <section aria-labelledby="queue-title" className={cn('overflow-hidden rounded-lg border border-border bg-card', showDetailPane && 'hidden lg:block')}>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                        <h2 id="queue-title" className="text-lg font-semibold">Pending</h2>
                        {hasQueue && (
                            <span className="text-xs tabular-nums text-muted-foreground">
                                {items.length} {items.length === 1 ? 'request' : 'requests'}
                            </span>
                        )}
                    </div>
                    {items.length > 5 && (
                        <div className="border-t border-border px-4 py-3">
                            <label className="flex flex-col gap-1.5 text-xs font-semibold">
                                Filter by name or team
                                <input
                                    type="search"
                                    value={filter}
                                    onChange={event => setFilter(event.target.value)}
                                    className="h-11 min-w-0 rounded-md border border-input bg-card px-3 text-sm font-normal text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                                />
                            </label>
                        </div>
                    )}
                    {source.error && (
                        <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3">
                            <p role="status" className="text-sm text-attendance-warning">
                                {hasQueue ? 'Could not refresh the queue. Showing the last loaded list.' : 'Could not load pending requests.'}
                                {!hasQueue && source.error instanceof Error && source.error.message ? ' ' + source.error.message : ''}
                            </p>
                            <Button variant="outline" className="min-h-11" onClick={() => void source.refetch()}>Retry queue</Button>
                        </div>
                    )}
                    {source.isLoading && <p role="status" className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Loading pending requests…</p>}
                    {hasQueue && !items.length && (
                        <p className="border-t border-border px-4 py-6 text-sm text-muted-foreground">No pending requests. New correction requests appear here.</p>
                    )}
                    {hasQueue && items.length > 0 && !visibleItems.length && (
                        <p className="border-t border-border px-4 py-4 text-sm text-muted-foreground">No pending requests match that filter.</p>
                    )}
                    {visibleItems.length > 0 && (
                        <ul className="border-t border-border">
                            {visibleItems.map(item => {
                                const selected = item.entries[0].id === selectedKey
                                return (
                                    <li key={item.key} className="border-b border-border last:border-b-0">
                                        <Link
                                            id={'review-link-' + item.key}
                                            href={`${basePath}?request=${item.key}`}
                                            scroll={false}
                                            aria-current={selected ? 'true' : undefined}
                                            className="grid min-h-14 gap-0.5 px-4 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=true]:bg-accent"
                                        >
                                            <span className="flex items-baseline justify-between gap-3">
                                                <span className="text-sm font-semibold">{item.employeeName}</span>
                                                <span className="text-xs whitespace-nowrap text-muted-foreground">{attendanceShortDate(item.date)}</span>
                                            </span>
                                            <span className="text-sm tabular-nums text-muted-foreground">{itemSummary(item)}</span>
                                            {item.team && <span className="text-xs text-muted-foreground">{item.team}</span>}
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
                            <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-4">
                                <h2 ref={detailHeading} tabIndex={-1} className="text-lg font-semibold focus:outline-none">Request not in your queue</h2>
                                <p className="text-sm text-muted-foreground">
                                    It is no longer pending, or it is outside the requests you can review. Nothing was changed.
                                </p>
                                <Link href={basePath} scroll={false} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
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
