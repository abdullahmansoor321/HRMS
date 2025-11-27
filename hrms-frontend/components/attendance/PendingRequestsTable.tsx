'use client'

import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useApprovalActions } from '@/hooks/useApprovalActions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

export function PendingRequestsTable() {
    const { requests, isLoading, error } = useApproverRequests()
    const { approve, reject, isApproving, isRejecting } = useApprovalActions()

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Pending Requests</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="p-4 border rounded-lg">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-2">
                                        <Skeleton className="h-4 w-32" />
                                        <Skeleton className="h-3 w-24" />
                                        <Skeleton className="h-3 w-48" />
                                    </div>
                                    <div className="flex space-x-2">
                                        <Skeleton className="h-8 w-16" />
                                        <Skeleton className="h-8 w-16" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Pending Requests</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-red-600">Failed to load requests</p>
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
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="mt-2 text-sm text-gray-500">No pending requests</p>
                        <p className="text-xs text-gray-400">All caught up! New requests will appear here</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {pendingRequests.map((request) => (
                            <div key={request.request_id} className="p-4 border rounded-lg">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-2">
                                        <div className="flex items-center space-x-2">
                                            <span className="font-medium">{request.employee.name}</span>
                                            <Badge variant={request.entry_type === 'CHECK_IN' ? 'default' : 'secondary'}>
                                                {request.entry_type.replace('_', ' ')}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-gray-600">{request.employee.email}</p>
                                        <div className="text-sm">
                                            <p><span className="font-medium">Date:</span> {new Date(request.date_of_entry).toLocaleDateString()}</p>
                                            <p><span className="font-medium">Time:</span> {new Date(request.proposed_time).toLocaleTimeString()}</p>
                                        </div>
                                        <div className="text-sm">
                                            <p className="font-medium">Reason:</p>
                                            <p className="text-gray-600">{request.reason}</p>
                                        </div>
                                        <p className="text-xs text-gray-400">
                                            Submitted: {new Date(request.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="flex space-x-2">
                                        <Button
                                            size="sm"
                                            onClick={() => approve(request.request_id)}
                                            disabled={isApproving || isRejecting}
                                        >
                                            Approve
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => reject(request.request_id)}
                                            disabled={isApproving || isRejecting}
                                        >
                                            Reject
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}