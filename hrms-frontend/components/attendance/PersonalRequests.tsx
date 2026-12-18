'use client'

import { useRef, useState } from 'react'
import { FileText } from 'lucide-react'
import { EditMissingEntryModal } from '@/components/attendance/EditMissingEntryModal'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { MyWorkShell } from '@/components/attendance/MyWorkShell'
import {
    EmptyState,
    ErrorBanner,
    SectionPanel,
    StatusPill,
} from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { useMyRequests, type MyMissingEntryRequest } from '@/hooks/useMyRequests'
import { attendanceDay, attendanceInstant, attendanceShortDate, recordedAttendanceTime } from '@/lib/attendance-day'
import { groupPersonalRequests, personalSessionStatus, type PersonalRequestGroup } from '@/lib/personal-requests'

const states = {
    PENDING: { label: 'Pending', tone: 'warning' as const },
    APPROVED: { label: 'Approved', tone: 'positive' as const },
    REJECTED: { label: 'Rejected', tone: 'negative' as const },
}

function RequestEntry({ entry }: { entry: MyMissingEntryRequest }) {
    const state = states[entry.status]
    const activityDate = attendanceInstant(entry.reviewed_at ?? entry.created_at)
    return (
        <li className="grid gap-x-4 gap-y-1.5 border-t border-border px-5 py-3.5 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-start">
            <p className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-foreground">
                    {entry.entry_type === 'CHECK_IN' ? 'Check-in' : 'Check-out'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-primary">
                    {recordedAttendanceTime(entry.proposed_time)}
                </span>
            </p>
            <p className="text-sm break-words text-muted-foreground">{entry.reason}</p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:justify-end">
                <StatusPill tone={state.tone}>{state.label}</StatusPill>
                {Number.isFinite(activityDate) && (
                    <span className="text-xs text-muted-foreground">
                        {entry.reviewed_at ? 'Reviewed ' : 'Sent '}
                        {attendanceShortDate(attendanceDay(activityDate))}
                    </span>
                )}
            </div>
        </li>
    )
}

export function PersonalRequests() {
    const { requests, pendingCount, isLoading, error, refetch } = useMyRequests()
    const [editing, setEditing] = useState<PersonalRequestGroup | null>(null)
    const editorTrigger = useRef<HTMLButtonElement | null>(null)
    const heading = useRef<HTMLHeadingElement>(null)
    const groups = groupPersonalRequests(requests ?? [])

    return (
        <MyWorkShell
            actions={
                <MissingEntryModal
                    triggerLabel="Request a correction"
                    triggerVariant="gold"
                    triggerClassName="font-semibold"
                />
            }
        >
            <h2 ref={heading} tabIndex={-1} className="sr-only focus:outline-none">
                Personal correction requests
            </h2>
            <SectionPanel
                headingId="request-list"
                title="Your requests"
                subtitle="Proposed times in PKT"
                count={requests ? `${pendingCount} pending` : undefined}
            >
                {error && (
                    <ErrorBanner
                        message={
                            requests
                                ? 'Could not refresh requests. Showing the last available list.'
                                : 'Could not load your requests.'
                        }
                        onRetry={() => void refetch()}
                        retryLabel="Retry requests"
                    />
                )}
                {isLoading && <p role="status" className="px-5 py-4 text-sm text-muted-foreground">Loading requests…</p>}
                {requests && (
                    groups.length ? (
                        <ol className="divide-y divide-border">
                            {groups.map((group) => {
                                const entries = group.type === 'pair' ? [group.checkIn, group.checkOut] : [group.req]
                                const editable = group.type === 'pair'
                                    ? personalSessionStatus(group) === 'PENDING'
                                    : group.req.status === 'PENDING'
                                const date = attendanceShortDate(group.date)
                                const type = group.type === 'pair'
                                    ? 'Session correction'
                                    : group.req.entry_type === 'CHECK_IN'
                                        ? 'Check-in correction'
                                        : 'Check-out correction'

                                return (
                                    <li key={entries[0].request_id}>
                                        <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 bg-muted/35 px-5 py-2.5">
                                            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                                                <time dateTime={group.date} className="font-semibold text-foreground">{date}</time>
                                                <span className="text-xs text-muted-foreground">{type}</span>
                                            </p>
                                            {editable && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    aria-label={`Edit ${type.toLowerCase()} on ${date}`}
                                                    onClick={(event) => {
                                                        editorTrigger.current = event.currentTarget
                                                        setEditing(group)
                                                    }}
                                                >
                                                    Edit
                                                </Button>
                                            )}
                                        </div>
                                        <ul>
                                            {entries.map((entry) => (
                                                <RequestEntry key={entry.request_id} entry={entry} />
                                            ))}
                                        </ul>
                                    </li>
                                )
                            })}
                        </ol>
                    ) : (
                        <EmptyState
                            icon={<FileText className="size-5" aria-hidden="true" />}
                            title="No correction requests yet"
                            description="Submit a correction if you missed a check-in or check-out punch within the last 7 days."
                        />
                    )
                )}
            </SectionPanel>

            <EditMissingEntryModal
                key={editing ? (editing.type === 'pair' ? editing.checkIn.request_id : editing.req.request_id) : 'closed'}
                request={editing ? (editing.type === 'pair' ? editing.checkIn : editing.req) : null}
                session={editing?.type === 'pair' ? editing : null}
                open={!!editing}
                onOpenChange={(open) => {
                    if (!open) setEditing(null)
                }}
                restoreFocus={() => {
                    const trigger = editorTrigger.current
                    if (trigger?.isConnected) trigger.focus()
                    else heading.current?.focus()
                }}
            />
        </MyWorkShell>
    )
}
