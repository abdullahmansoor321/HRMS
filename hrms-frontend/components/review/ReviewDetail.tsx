'use client'

import type { RefObject } from 'react'
import Link from 'next/link'
import { ReviewEvidence } from '@/components/review/ReviewEvidence'
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { DecisionAction, EntryOutcome } from '@/hooks/useReviewDecisions'
import { attendanceDateLabel, recordedAttendanceTime } from '@/lib/attendance-day'
import { entryLabel, type ReviewEntry } from '@/lib/review-requests'
import { cn } from '@/lib/utils'

interface ReviewDetailProps {
    entries: ReviewEntry[]
    livePendingIds: ReadonlySet<number>
    outcomes: Record<number, EntryOutcome>
    busy: ReadonlySet<number>
    announcement: { ids: number[]; text: string }
    headingRef: RefObject<HTMLHeadingElement | null>
    backHref: string
    onDecide: (entries: ReviewEntry[], action: DecisionAction) => void
}

const badge = {
    pending: { label: 'Pending', style: 'bg-attendance-warning-surface text-attendance-warning' },
    working: { label: 'Working…', style: 'bg-muted text-muted-foreground' },
    approved: { label: 'Approved', style: 'bg-attendance-positive-surface text-attendance-positive' },
    rejected: { label: 'Rejected', style: 'bg-muted text-destructive' },
    failed: { label: 'Not completed', style: 'bg-attendance-warning-surface text-attendance-warning' },
    skipped: { label: 'Not attempted', style: 'bg-muted text-muted-foreground' },
    gone: { label: 'No longer pending', style: 'bg-muted text-muted-foreground' },
} as const

function RejectAction({ entries, name, date, label, disabled, className, onConfirm }: {
    entries: ReviewEntry[]
    name: string
    date: string
    label: string
    disabled: boolean
    className?: string
    onConfirm: () => void
}) {
    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={disabled} className={cn('min-h-11 text-destructive', className)}>
                    Reject {label}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Reject {entries.length === 1 ? 'this request' : `these ${entries.length} requests`}?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {name}, {attendanceDateLabel(date)}. No attendance record is created. The employee sees the rejection in Requests.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <ul className="divide-y divide-border rounded-md border border-border">
                    {entries.map(entry => (
                        <li key={entry.id} className="grid gap-1 px-3 py-2 text-sm">
                            <span className="flex items-baseline justify-between gap-3">
                                <span className="font-medium">{entryLabel(entry.type)}</span>
                                <span className="font-mono tabular-nums">{recordedAttendanceTime(entry.proposedTime)} PKT</span>
                            </span>
                            <span className="break-words text-muted-foreground">{entry.reason}</span>
                        </li>
                    ))}
                </ul>
                <AlertDialogFooter>
                    <AlertDialogCancel className="min-h-11">Keep pending</AlertDialogCancel>
                    <AlertDialogAction className="min-h-11 bg-destructive text-white hover:bg-destructive/90" onClick={onConfirm}>
                        Reject
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

export function ReviewDetail({
    entries, livePendingIds, outcomes, busy, announcement, headingRef, backHref, onDecide,
}: ReviewDetailProps) {
    const first = entries[0]
    const closed = ['approved', 'rejected', 'working']
    const actionable = entries.filter(entry => livePendingIds.has(entry.id) && !closed.includes(outcomes[entry.id]?.state ?? ''))
    const working = entries.some(entry => busy.has(entry.id))
    const checkInWaiting = entries.length > 1 && actionable.some(entry => entry.type === 'CHECK_IN')
    const sessionLabel = actionable.length === 1
        ? entryLabel(actionable[0].type).toLowerCase()
        : actionable.length === entries.length ? 'session' : 'remaining'
    const live = announcement.ids.some(id => entries.some(entry => entry.id === id)) ? announcement.text : ''

    return (
        <article aria-labelledby="review-heading" className="flex flex-col gap-4">
            <Link href={backHref} scroll={false} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden">
                ← Back to queue
            </Link>
            <header>
                <h2 id="review-heading" ref={headingRef} tabIndex={-1} className="text-[1.625rem] leading-tight font-semibold tracking-[-0.03em] focus:outline-none">
                    {first.employeeName}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    {first.team ? first.team + ' · ' : ''}{attendanceDateLabel(first.date)}
                </p>
                {first.employeeEmail && <p className="mt-0.5 text-xs break-all text-muted-foreground">{first.employeeEmail}</p>}
            </header>

            <section aria-labelledby="proposed-entries" className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="px-4 py-3">
                    <h3 id="proposed-entries" className="text-base font-semibold">Proposed entries</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">Times are Pakistan time (PKT), as entered by the employee.</p>
                </div>
                <ol>
                    {entries.map(entry => {
                        const outcome = outcomes[entry.id]
                        const state = outcome?.state ?? (livePendingIds.has(entry.id) ? 'pending' : 'gone')
                        const tag = badge[state]
                        const waitingOnCheckIn = entry.type === 'CHECK_OUT' && checkInWaiting
                        const rowActionable = actionable.some(candidate => candidate.id === entry.id)
                        const hintId = `entry-hint-${entry.id}`
                        const message = outcome && 'message' in outcome ? outcome.message : ''
                        return (
                            <li key={entry.id} className="grid gap-2 border-t border-border px-4 py-3">
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <p className="flex items-baseline gap-3 text-sm">
                                        <span className="font-semibold">{entryLabel(entry.type)}</span>
                                        <time dateTime={entry.proposedTime.replace(' ', 'T')} className="font-mono text-base font-medium tabular-nums">
                                            {recordedAttendanceTime(entry.proposedTime)} PKT
                                        </time>
                                    </p>
                                    <span className={cn('rounded px-2 py-1 text-xs font-semibold', tag.style)}>{tag.label}</span>
                                </div>
                                <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
                                    <span className="font-medium text-foreground">Reason: </span>{entry.reason || 'No reason given.'}
                                </p>
                                {message && <p className="text-sm text-attendance-warning">{message}</p>}
                                {entry.type === 'CHECK_OUT' && entries.length === 1 && (
                                    <p className="text-sm text-attendance-warning">
                                        No check-in was requested with this check-out. The hosted rules decide whether a recorded check-in exists.
                                    </p>
                                )}
                                {actionable.length > 1 && rowActionable && (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            variant="outline"
                                            className="min-h-11"
                                            disabled={working || waitingOnCheckIn}
                                            aria-describedby={waitingOnCheckIn ? hintId : undefined}
                                            onClick={() => onDecide([entry], 'approve')}
                                        >
                                            Approve {entryLabel(entry.type).toLowerCase()}
                                        </Button>
                                        <RejectAction
                                            entries={[entry]}
                                            name={entry.employeeName}
                                            date={entry.date}
                                            label={entryLabel(entry.type).toLowerCase()}
                                            disabled={working}
                                            onConfirm={() => onDecide([entry], 'reject')}
                                        />
                                        {waitingOnCheckIn && <p id={hintId} className="text-xs text-muted-foreground">Approve the check-in first.</p>}
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ol>
            </section>

            <ReviewEvidence employeeId={first.employeeId} date={first.date} />

            {actionable.length > 0 ? (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
                    <Button className="min-h-11" disabled={working} onClick={() => onDecide(actionable, 'approve')}>
                        {working ? 'Working…' : `Approve ${sessionLabel}`}
                    </Button>
                    <RejectAction
                        entries={actionable}
                        name={first.employeeName}
                        date={first.date}
                        label={sessionLabel}
                        disabled={working}
                        onConfirm={() => onDecide(actionable, 'reject')}
                    />
                    {actionable.length > 1 && (
                        <p className="text-xs text-muted-foreground">Approving a session records the check-in first, then the check-out.</p>
                    )}
                </div>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted p-4 text-sm">
                    <p>Nothing left to decide for this request.</p>
                    <Link href={backHref} scroll={false} className="inline-flex min-h-11 items-center font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                        Back to queue
                    </Link>
                </div>
            )}
            <p role="status" aria-live="polite" className="sr-only">{live}</p>
        </article>
    )
}
