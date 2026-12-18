'use client'

import { useRef, useState } from 'react'
import { EditMissingEntryModal } from '@/components/attendance/EditMissingEntryModal'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { Button } from '@/components/ui/button'
import { useMyRequests, type MyMissingEntryRequest } from '@/hooks/useMyRequests'
import { attendanceDay, attendanceInstant, attendanceShortDate, recordedAttendanceTime } from '@/lib/attendance-day'
import { groupPersonalRequests, personalSessionStatus, type PersonalRequestGroup } from '@/lib/personal-requests'
import { cn } from '@/lib/utils'

const states = {
    PENDING: { label: 'Pending', style: 'bg-attendance-warning-surface text-attendance-warning' },
    APPROVED: { label: 'Approved', style: 'bg-attendance-positive-surface text-attendance-positive' },
    REJECTED: { label: 'Rejected', style: 'bg-muted text-destructive' },
}

function RequestEntry({ entry }: { entry: MyMissingEntryRequest }) {
    const state = states[entry.status]
    const activityDate = attendanceInstant(entry.reviewed_at ?? entry.created_at)
    return (
        <li className="grid gap-x-4 gap-y-1 border-t border-border px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-start">
            <p className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{entry.entry_type === 'CHECK_IN' ? 'Check-in' : 'Check-out'}</span>
                <span className="font-mono tabular-nums">{recordedAttendanceTime(entry.proposed_time)}</span>
            </p>
            <p className="text-sm break-words text-muted-foreground">{entry.reason}</p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:justify-end">
                <span className={cn('rounded px-2 py-1 text-xs font-semibold', state.style)}>{state.label}</span>
                {Number.isFinite(activityDate) && (
                    <span className="text-xs text-muted-foreground">
                        {entry.reviewed_at ? 'Reviewed ' : 'Sent '}{attendanceShortDate(attendanceDay(activityDate))}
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
        <div className="flex flex-col gap-5">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 ref={heading} tabIndex={-1} className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.045em] sm:text-[2.625rem]">Requests</h1>
                    <p className="mt-2 text-sm text-muted-foreground">Submit attendance corrections and review their outcomes.</p>
                </div>
                <MissingEntryModal triggerLabel="Request a correction" triggerClassName="border-input bg-card shadow-none dark:bg-card dark:hover:bg-accent" />
            </header>
            <section aria-labelledby="request-list" className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                        <h2 id="request-list" className="text-lg font-semibold">Your requests</h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">Proposed times are in PKT.</p>
                    </div>
                    {requests && <span className="text-xs tabular-nums text-muted-foreground">{pendingCount} pending {pendingCount === 1 ? 'entry' : 'entries'}</span>}
                </div>
                {error && <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3">
                    <p role="status" className="text-sm text-attendance-warning">{requests ? 'Could not refresh requests. Showing the last available list.' : 'Could not load your requests.'}</p>
                    <Button variant="outline" onClick={() => void refetch()}>Retry requests</Button>
                </div>}
                {isLoading && <p role="status" className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Loading requests…</p>}
                {requests && (groups.length ? (
                    <ol className="border-t border-border">
                        {groups.map(group => {
                            const entries = group.type === 'pair' ? [group.checkIn, group.checkOut] : [group.req]
                            const editable = group.type === 'pair' ? personalSessionStatus(group) === 'PENDING' : group.req.status === 'PENDING'
                            const date = attendanceShortDate(group.date)
                            const type = group.type === 'pair' ? 'Session correction' : group.req.entry_type === 'CHECK_IN' ? 'Check-in correction' : 'Check-out correction'
                            return (
                                <li key={entries[0].request_id}>
                                    <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 bg-muted px-4 py-2">
                                        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                                            <time dateTime={group.date} className="font-semibold">{date}</time>
                                            <span className="text-xs text-muted-foreground">{type}</span>
                                        </p>
                                        {editable && <Button
                                            variant="outline"
                                            className="min-h-11 bg-card dark:bg-card"
                                            aria-label={'Edit ' + type.toLowerCase() + ' on ' + date}
                                            onClick={event => {
                                                editorTrigger.current = event.currentTarget
                                                setEditing(group)
                                            }}
                                        >Edit</Button>}
                                    </div>
                                    <ul>{entries.map(entry => <RequestEntry key={entry.request_id} entry={entry} />)}</ul>
                                </li>
                            )
                        })}
                    </ol>
                ) : <p className="border-t border-border p-4 text-sm text-muted-foreground">No correction requests yet.</p>)}
            </section>
            <EditMissingEntryModal
                key={editing ? (editing.type === 'pair' ? editing.checkIn.request_id : editing.req.request_id) : 'closed'}
                request={editing ? (editing.type === 'pair' ? editing.checkIn : editing.req) : null}
                session={editing?.type === 'pair' ? editing : null}
                open={!!editing}
                onOpenChange={open => { if (!open) setEditing(null) }}
                restoreFocus={() => {
                    const trigger = editorTrigger.current
                    if (trigger?.isConnected) trigger.focus()
                    else heading.current?.focus()
                }}
            />
        </div>
    )
}
