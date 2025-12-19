'use client'

import { useState } from 'react'
import { useMyRequests, type MyMissingEntryRequest } from '@/hooks/useMyRequests'
import { EditMissingEntryModal } from './EditMissingEntryModal'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatTimestamp, formatDateString, formatDateShort, extractDate } from '@/hooks/useServerTime'

export function MyRequestsHistory() {
    const { requests, pendingCount, isLoading } = useMyRequests()
    const [editingRequest, setEditingRequest] = useState<MyMissingEntryRequest | null>(null)
    const [editingSession, setEditingSession] = useState<{ checkIn?: MyMissingEntryRequest, checkOut?: MyMissingEntryRequest } | null>(null)
    const [editModalOpen, setEditModalOpen] = useState(false)

    const computeSessionStatus = (session: { checkIn?: MyMissingEntryRequest, checkOut?: MyMissingEntryRequest }) => {
        if (!session) return 'APPROVED'
        const hasRejected = (session.checkIn && session.checkIn.status === 'REJECTED') || (session.checkOut && session.checkOut.status === 'REJECTED')
        if (hasRejected) return 'REJECTED'
        const hasPending = (session.checkIn && session.checkIn.status === 'PENDING') || (session.checkOut && session.checkOut.status === 'PENDING')
        if (hasPending) return 'PENDING'
        return 'APPROVED'
    }

    const handleEditClick = (request: MyMissingEntryRequest) => {
        setEditingRequest(request)
        setEditingSession(null)
        setEditModalOpen(true)
    }

    const handleEditSession = (session: { checkIn?: MyMissingEntryRequest, checkOut?: MyMissingEntryRequest }) => {
        const status = computeSessionStatus(session)
        if (status !== 'PENDING') {
            // Only pending sessions are editable
            // using title attribute or tooltip is better, but a toast helps for quick feedback
            // import toast lazily if needed
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const { toast } = require('sonner')
            toast.info('Only pending sessions can be edited')
            return
        }
        setEditingSession(session)
        setEditingRequest(session.checkIn ?? session.checkOut ?? null)
        setEditModalOpen(true)
    }

    const handleEditModalClose = (open: boolean) => {
        setEditModalOpen(open)
        if (!open) {
            setEditingRequest(null)
            setEditingSession(null)
        }
    }

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>My Missing Entry Requests</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    // Group requests into session-aware pairs (check-in + check-out) per date
    const groupIntoSessions = (reqs: MyMissingEntryRequest[]) => {
        const byDate = new Map<string, MyMissingEntryRequest[]>()
        for (const r of reqs) {
            const arr = byDate.get(r.date_of_entry) || []
            arr.push(r)
            byDate.set(r.date_of_entry, arr)
        }

        const sessions: Array<any> = []
        // For each date, pair first check-in with first check-out etc.
        for (const [date, arr] of Array.from(byDate.entries()).sort((a,b) => b[0].localeCompare(a[0]))) {
            const remaining = [...arr]
            // sort so CHECK_IN first (makes pairing predictable)
            remaining.sort((a,b) => a.entry_type.localeCompare(b.entry_type))
            while (remaining.length > 0) {
                const item = remaining.shift()!
                if (item.entry_type === 'CHECK_IN') {
                    // try find a CHECK_OUT to pair
                    const outIdx = remaining.findIndex(r => r.entry_type === 'CHECK_OUT')
                    if (outIdx !== -1) {
                        const out = remaining.splice(outIdx, 1)[0]
                        sessions.push({ type: 'pair', date, checkIn: item, checkOut: out })
                    } else {
                        sessions.push({ type: 'single', date, req: item })
                    }
                } else {
                    // CHECK_OUT without preceding check-in (single)
                    // try find an earlier CHECK_IN not already paired? But we already processed in order; treat as single
                    sessions.push({ type: 'single', date, req: item })
                }
            }
        }
        return sessions
    }

    const sessions = groupIntoSessions(requests || [])


    const getStatusBadge = (status: MyMissingEntryRequest['status']) => {
        switch (status) {
            case 'PENDING':
                return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">Pending</Badge>
            case 'APPROVED':
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Approved</Badge>
            case 'REJECTED':
                return <Badge variant="destructive">Rejected</Badge>
        }
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>My Missing Entry Requests</CardTitle>
                {pendingCount > 0 && !editModalOpen && (
                    <Badge variant="outline" className="bg-yellow-50">
                        {pendingCount} Pending
                    </Badge>
                )}
            </CardHeader>
            <CardContent>
                {!requests || requests.length === 0 ? (
                    <div className="text-center py-8">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="mt-2 text-sm text-gray-500">No requests submitted</p>
                        <p className="text-xs text-gray-400">Use the button above to request a missing entry</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {sessions.map((s, idx) => (
                        s.type === 'pair' ? (
                            <div key={`pair-${s.date}-${idx}`} className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-4">
                                        <div className="flex flex-col gap-2">
                                            <div className="flex items-center gap-2">
                                                <div className={`p-2 rounded-full ${s.checkIn.entry_type === 'CHECK_IN' ? 'bg-green-100' : 'bg-red-100'}`}>
                                                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">Session - {formatDateString(s.date)}</p>
                                                    <p className="text-xs text-gray-500">In: {formatTimestamp(s.checkIn.proposed_time)}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 ml-8">
                                                <div className={`p-2 rounded-full ${s.checkOut.entry_type === 'CHECK_OUT' ? 'bg-red-100' : 'bg-green-100'}`}>
                                                    <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-900">Out: {formatTimestamp(s.checkOut.proposed_time)}</p>
                                                    <p className="text-xs text-gray-500">Submitted: {formatDateShort(extractDate(s.checkOut.created_at))}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <div className="flex items-center gap-2">
                                            {(() => {
                                                const sessionStatus = computeSessionStatus({ checkIn: s.checkIn, checkOut: s.checkOut })
                                                return (sessionStatus === 'PENDING' && !editModalOpen) ? (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => handleEditSession({ checkIn: s.checkIn, checkOut: s.checkOut })}
                                                        title="Edit pending session"
                                                        aria-label="Edit pending session"
                                                    >
                                                        Edit
                                                    </Button>
                                                ) : null
                                            })()}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {/* Aggregated session status: Rejected > Pending > Approved */}
                                            {(() => {
                                                const sessionStatus = computeSessionStatus({ checkIn: s.checkIn, checkOut: s.checkOut })
                                                if (sessionStatus === 'REJECTED') {
                                                    return <Badge variant="destructive" title="Session status: Rejected" aria-label="Session status: Rejected">Rejected</Badge>
                                                }
                                                if (sessionStatus === 'PENDING') {
                                                    // show single pending badge
                                                    return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100" title="Session status: Pending" aria-label="Session status: Pending">Pending</Badge>
                                                }
                                                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100" title="Session status: Approved" aria-label="Session status: Approved">Approved</Badge>
                                            })()}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div
                                key={s.req.request_id}
                                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`p-2 rounded-full ${s.req.entry_type === 'CHECK_IN' ? 'bg-green-100' : 'bg-red-100'}`}>
                                        {s.req.entry_type === 'CHECK_IN' ? (
                                            <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14" />
                                            </svg>
                                        ) : (
                                            <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7" />
                                            </svg>
                                        )}
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">
                                            {s.req.entry_type === 'CHECK_IN' ? 'Check In' : 'Check Out'} - {formatDateString(s.req.date_of_entry)}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Proposed: {formatTimestamp(s.req.proposed_time)} • 
                                            Submitted: {formatDateShort(extractDate(s.req.created_at))}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                                            {s.req.reason}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {s.req.status === 'PENDING' && !editModalOpen && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleEditClick(s.req)}
                                            className="text-gray-600 hover:text-gray-900"
                                        >
                                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Edit
                                        </Button>
                                    )}
                                    <div className="flex flex-col items-end gap-1">
                                        {getStatusBadge(s.req.status)}
                                        {s.req.reviewed_at && (
                                            <p className="text-xs text-gray-400">
                                                {formatDateShort(extractDate(s.req.reviewed_at))}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    ))}
                    </div>
                )}

                {/* Edit Modal */}
                <EditMissingEntryModal
                    request={editingRequest}
                    session={editingSession}
                    open={editModalOpen}
                    onOpenChange={handleEditModalClose}
                />
            </CardContent>
        </Card>
    )
}
