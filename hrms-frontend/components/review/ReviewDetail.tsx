'use client'

import type { RefObject } from 'react'
import Link from 'next/link'
import { Check, Clock, X } from 'lucide-react'
import { EmployeeAvatar, SectionPanel, StatusPill, type SemanticTone } from '@/components/dashboard/OverviewPrimitives'
import { ReviewEvidence } from '@/components/review/ReviewEvidence'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { DecisionAction, EntryOutcome } from '@/hooks/useReviewDecisions'
import { attendanceDateLabel, attendanceShortDate, attendanceTime, attendanceInstant, attendanceDay, recordedAttendanceTime } from '@/lib/attendance-day'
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

const badge: Record<string, { label: string; tone: SemanticTone }> = {
    pending: { label: 'Pending', tone: 'warning' },
    working: { label: 'Working…', tone: 'neutral' },
    approved: { label: 'Approved', tone: 'positive' },
    rejected: { label: 'Rejected', tone: 'negative' },
    failed: { label: 'Not completed', tone: 'warning' },
    skipped: { label: 'Not attempted', tone: 'neutral' },
    gone: { label: 'No longer pending', tone: 'neutral' },
}

function RejectAction({
    entries,
    name,
    date,
    label,
    disabled,
    className,
    onConfirm,
}: {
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
                <Button variant="outline" disabled={disabled} className={cn('min-h-10 text-destructive hover:border-destructive/50', className)}>
                    <X className="size-4" aria-hidden="true" />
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
                <ul className="divide-y divide-border rounded-lg border border-border">
                    {entries.map((entry) => (
                        <li key={entry.id} className="grid gap-1 px-3.5 py-2.5 text-sm">
                            <span className="flex items-baseline justify-between gap-3">
                                <span className="font-medium">{entryLabel(entry.type)}</span>
                                <span className="font-mono tabular-nums text-primary">{recordedAttendanceTime(entry.proposedTime)} PKT</span>
                            </span>
                            <span className="break-words text-xs text-muted-foreground">{entry.reason}</span>
                        </li>
                    ))}
                </ul>
                <AlertDialogFooter>
                    <AlertDialogCancel className="min-h-10">Keep pending</AlertDialogCancel>
                    <AlertDialogAction className="min-h-10 bg-destructive text-white hover:bg-destructive/90" onClick={onConfirm}>
                        Reject
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

export function ReviewDetail({
    entries,
    livePendingIds,
    outcomes,
    busy,
    announcement,
    headingRef,
    backHref,
    onDecide,
}: ReviewDetailProps) {
    const first = entries[0]
    const closed = ['approved', 'rejected', 'working']
    const actionable = entries.filter((entry) => livePendingIds.has(entry.id) && !closed.includes(outcomes[entry.id]?.state ?? ''))
    const working = entries.some((entry) => busy.has(entry.id))
    const checkInWaiting = entries.length > 1 && actionable.some((entry) => entry.type === 'CHECK_IN')
    const sessionLabel = actionable.length === 1
        ? entryLabel(actionable[0].type).toLowerCase()
        : actionable.length === entries.length ? 'session' : 'remaining'
    const live = announcement.ids.some((id) => entries.some((entry) => entry.id === id)) ? announcement.text : ''

    const submittedStamp = attendanceInstant(first.createdAt)
    const submittedText = Number.isFinite(submittedStamp)
        ? `${attendanceShortDate(attendanceDay(submittedStamp))} · ${attendanceTime(submittedStamp)} PKT`
        : first.createdAt

    return (
        <article aria-labelledby="review-heading" className="flex flex-col gap-5">
            <Link
                href={backHref}
                scroll={false}
                className="inline-flex min-h-10 items-center self-start text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"
            >
                ← Back to queue
            </Link>

            {/* Executive Request Header */}
            <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="cohesance-hero-band flex flex-wrap items-start justify-between gap-4 border-b border-border p-5">
                    <div className="flex min-w-0 items-center gap-3.5">
                        <EmployeeAvatar name={first.employeeName} size="lg" />
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2
                                    id="review-heading"
                                    ref={headingRef}
                                    tabIndex={-1}
                                    className="font-display text-xl font-semibold text-foreground focus:outline-none sm:text-2xl"
                                >
                                    {first.employeeName}
                                </h2>
                                <span className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                                    REQ-{first.id}
                                </span>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {first.team ? `${first.team} · ` : ''}
                                {attendanceDateLabel(first.date)}
                            </p>
                            {first.employeeEmail && (
                                <p className="mt-0.5 text-xs break-all text-muted-foreground">{first.employeeEmail}</p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-right text-xs text-muted-foreground">
                        <StatusPill tone={actionable.length > 0 ? 'gold' : 'neutral'} dot>
                            {actionable.length > 0 ? 'Pending Approval' : 'Reviewed'}
                        </StatusPill>
                        <span className="inline-flex items-center gap-1 pt-1">
                            <Clock className="size-3" aria-hidden="true" />
                            Submitted {submittedText}
                        </span>
                    </div>
                </div>

                {/* Request Timeline */}
                <div className="grid gap-3 bg-muted/25 px-5 py-3.5 text-xs sm:grid-cols-3">
                    <div className="flex items-center gap-2">
                        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-attendance-positive-surface text-attendance-positive">
                            <Check className="size-3" aria-hidden="true" />
                        </span>
                        <div>
                            <p className="font-semibold text-foreground">Request Submitted</p>
                            <p className="text-muted-foreground">{submittedText}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={cn(
                            'grid size-5 shrink-0 place-items-center rounded-full border',
                            actionable.length > 0 ? 'border-primary bg-accent text-primary' : 'border-attendance-positive/40 bg-attendance-positive-surface text-attendance-positive',
                        )}>
                            <span className="size-1.5 rounded-full bg-current" />
                        </span>
                        <div>
                            <p className="font-semibold text-foreground">
                                {actionable.length > 0 ? 'Pending Your Approval' : 'Decision Recorded'}
                            </p>
                            <p className="text-muted-foreground">
                                {actionable.length > 0 ? 'Awaiting action' : 'Processed in queue'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="grid size-5 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-current" />
                        </span>
                        <div>
                            <p className="font-medium text-muted-foreground">Attendance Ledger</p>
                            <p className="text-muted-foreground">Updates automatically on approval</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Proposed Corrections vs Recorded Evidence */}
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <SectionPanel headingId="proposed-entries" title="Proposed entries" subtitle="PKT wall-clock">
                    <ol className="divide-y divide-border">
                        {entries.map((entry) => {
                            const outcome = outcomes[entry.id]
                            const state = outcome?.state ?? (livePendingIds.has(entry.id) ? 'pending' : 'gone')
                            const tag = badge[state] ?? badge.pending
                            const waitingOnCheckIn = entry.type === 'CHECK_OUT' && checkInWaiting
                            const rowActionable = actionable.some((candidate) => candidate.id === entry.id)
                            const hintId = `entry-hint-${entry.id}`
                            const message = outcome && 'message' in outcome ? outcome.message : ''

                            return (
                                <li key={entry.id} className="grid gap-2.5 px-5 py-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-baseline gap-3">
                                            <span className="text-sm font-semibold text-foreground">{entryLabel(entry.type)}</span>
                                            <time dateTime={entry.proposedTime.replace(' ', 'T')} className="font-mono text-base font-semibold tabular-nums text-primary">
                                                {recordedAttendanceTime(entry.proposedTime)} PKT
                                            </time>
                                        </div>
                                        <StatusPill tone={tag.tone}>{tag.label}</StatusPill>
                                    </div>

                                    <p className="rounded-lg border border-border bg-muted/35 px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap text-muted-foreground">
                                        <span className="font-medium text-foreground">Reason: </span>
                                        {entry.reason || 'No reason given.'}
                                    </p>

                                    {message && <p className="text-sm text-attendance-warning">{message}</p>}

                                    {entry.type === 'CHECK_OUT' && entries.length === 1 && (
                                        <p className="text-xs text-attendance-warning">
                                            No check-in was requested with this check-out. Hosted validation confirms whether an open check-in exists.
                                        </p>
                                    )}

                                    {actionable.length > 1 && rowActionable && (
                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                            <Button
                                                size="sm"
                                                variant="outline"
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
                                                className="h-9"
                                                onConfirm={() => onDecide([entry], 'reject')}
                                            />
                                            {waitingOnCheckIn && (
                                                <p id={hintId} className="text-xs text-muted-foreground">
                                                    Approve check-in first.
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </li>
                            )
                        })}
                    </ol>
                </SectionPanel>

                <ReviewEvidence employeeId={first.employeeId} date={first.date} />
            </div>

            {/* Decision Footer */}
            {actionable.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4">
                    <p className="text-xs text-muted-foreground">
                        {actionable.length > 1
                            ? 'Approving a session records the check-in first, then the check-out.'
                            : 'Decision records immediately to the employee attendance log.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <RejectAction
                            entries={actionable}
                            name={first.employeeName}
                            date={first.date}
                            label={sessionLabel}
                            disabled={working}
                            onConfirm={() => onDecide(actionable, 'reject')}
                        />
                        <Button variant="gold" className="min-h-10 min-w-36" disabled={working} onClick={() => onDecide(actionable, 'approve')}>
                            <Check className="size-4" aria-hidden="true" />
                            {working ? 'Working…' : `Approve ${sessionLabel}`}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/45 px-5 py-4 text-sm">
                    <p className="text-foreground">Nothing left to decide for this request.</p>
                    <Link
                        href={backHref}
                        scroll={false}
                        className="inline-flex min-h-10 items-center font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                        Back to queue
                    </Link>
                </div>
            )}

            <p role="status" aria-live="polite" className="sr-only">{live}</p>
        </article>
    )
}
