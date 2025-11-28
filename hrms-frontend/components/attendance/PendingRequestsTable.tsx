'use client'

import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useApprovalActions } from '@/hooks/useApprovalActions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'

export function PendingRequestsTable() {
    const { requests, isLoading } = useApproverRequests()
    const { approve, reject, isApproving, isRejecting } = useApprovalActions()

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Pending Requests</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    const pendingRequests = requests?.filter(req => req.status === 'PENDING') || []

    return (
        <Card>
            <CardHeader>
                <CardTitle>Pending Requests ({pendingRequests.length})</CardTitle>
            </CardHeader>
            <CardContent>
                {pendingRequests.length === 0 ? (
                    <div className="text-center py-8">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="mt-2 text-sm text-gray-500">No pending requests</p>
                        <p className="text-xs text-gray-400">Requests from your team will appear here</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {pendingRequests.map((request) => (
                            <div
                                key={request.request_id}
                                className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <p className="font-medium text-gray-900">{request.employee_name}</p>
                                        <p className="text-sm text-gray-500">
                                            {format(new Date(request.date_of_entry), 'MMMM d, yyyy')}
                                        </p>
                                    </div>
                                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                        {request.entry_type === 'CHECK_IN' ? 'Check In' : 'Check Out'}
                                    </Badge>
                                </div>

                                <div className="mb-3">
                                    <p className="text-sm text-gray-700">
                                        <span className="font-medium">Proposed Time:</span>{' '}
                                        {format(new Date(request.proposed_time), 'hh:mm a')}
                                    </p>
                                    <p className="text-sm text-gray-700 mt-1">
                                        <span className="font-medium">Reason:</span>{' '}
                                        {request.reason}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Requested on {format(new Date(request.created_at), 'MMM d, yyyy hh:mm a')}
                                    </p>
                                </div>

                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        onClick={() => approve(request.request_id)}
                                        disabled={isApproving || isRejecting}
                                        className="bg-green-600 hover:bg-green-700"
                                    >
                                        {isApproving ? 'Approving...' : 'Approve'}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => reject(request.request_id)}
                                        disabled={isApproving || isRejecting}
                                    >
                                        {isRejecting ? 'Rejecting...' : 'Reject'}
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}