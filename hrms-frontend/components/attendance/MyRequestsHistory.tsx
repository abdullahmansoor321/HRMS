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
    const [editModalOpen, setEditModalOpen] = useState(false)

    const handleEditClick = (request: MyMissingEntryRequest) => {
        setEditingRequest(request)
        setEditModalOpen(true)
    }

    const handleEditModalClose = (open: boolean) => {
        setEditModalOpen(open)
        if (!open) {
            setEditingRequest(null)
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
                {pendingCount > 0 && (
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
                        {requests.map((request) => (
                            <div
                                key={request.request_id}
                                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`p-2 rounded-full ${request.entry_type === 'CHECK_IN' ? 'bg-green-100' : 'bg-red-100'}`}>
                                        {request.entry_type === 'CHECK_IN' ? (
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
                                            {request.entry_type === 'CHECK_IN' ? 'Check In' : 'Check Out'} - {formatDateString(request.date_of_entry)}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Proposed: {formatTimestamp(request.proposed_time)} • 
                                            Submitted: {formatDateShort(extractDate(request.created_at))}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                                            {request.reason}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {request.status === 'PENDING' && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleEditClick(request)}
                                            className="text-gray-600 hover:text-gray-900"
                                        >
                                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Edit
                                        </Button>
                                    )}
                                    <div className="flex flex-col items-end gap-1">
                                        {getStatusBadge(request.status)}
                                        {request.reviewed_at && (
                                            <p className="text-xs text-gray-400">
                                                {formatDateShort(extractDate(request.reviewed_at))}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Edit Modal */}
                <EditMissingEntryModal
                    request={editingRequest}
                    open={editModalOpen}
                    onOpenChange={handleEditModalClose}
                />
            </CardContent>
        </Card>
    )
}
