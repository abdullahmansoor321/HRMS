'use client'

import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useApprovalActions } from '@/hooks/useApprovalActions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'
import { User, Clock, Calendar, FileText } from 'lucide-react'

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
                        <Skeleton className="h-32 w-full" />
                        <Skeleton className="h-32 w-full" />
                        <Skeleton className="h-32 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    const pendingRequests = requests?.filter(req => req.status === 'PENDING') || []

    const getInitials = (name: string) => {
        if (!name) return '?'
        return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Pending Requests ({pendingRequests.length})
                </CardTitle>
            </CardHeader>
            <CardContent>
                {pendingRequests.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="mx-auto h-16 w-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
                            <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <p className="text-lg font-medium text-gray-900">All caught up!</p>
                        <p className="text-sm text-gray-500 mt-1">No pending requests to review</p>
                        <p className="text-xs text-gray-400 mt-2">New requests from your team will appear here</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {pendingRequests.map((request) => (
                            <div
                                key={request.request_id}
                                className="border rounded-lg p-5 hover:shadow-md transition-all bg-white"
                            >
                                {/* Header with Employee Info */}
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                                            <span className="text-indigo-600 font-bold text-sm">
                                                {getInitials(request.employee_name)}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="font-semibold text-gray-900 text-lg">
                                                {request.employee_name || 'Unknown Employee'}
                                            </p>
                                            <p className="text-sm text-gray-500 flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {format(new Date(request.date_of_entry), 'EEEE, MMMM d, yyyy')}
                                            </p>
                                        </div>
                                    </div>
                                    <Badge 
                                        variant="outline" 
                                        className={`${
                                            request.entry_type === 'CHECK_IN' 
                                                ? 'bg-blue-50 text-blue-700 border-blue-200' 
                                                : 'bg-orange-50 text-orange-700 border-orange-200'
                                        } px-3 py-1`}
                                    >
                                        {request.entry_type === 'CHECK_IN' ? '🟢 Check In' : '🔴 Check Out'}
                                    </Badge>
                                </div>

                                {/* Request Details */}
                                <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-2">
                                    <div className="flex items-center gap-2 text-gray-700">
                                        <Clock className="h-4 w-4 text-gray-500" />
                                        <span className="font-medium">Proposed Time:</span>
                                        <span className="text-indigo-600 font-semibold">
                                            {format(new Date(request.proposed_time), 'hh:mm a')}
                                        </span>
                                    </div>
                                    <div className="flex items-start gap-2 text-gray-700">
                                        <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                                        <span className="font-medium">Reason:</span>
                                        <span className="flex-1">{request.reason || 'No reason provided'}</span>
                                    </div>
                                </div>

                                {/* Footer with timestamp and actions */}
                                <div className="flex items-center justify-between">
                                    <p className="text-xs text-gray-400">
                                        Submitted on {format(new Date(request.created_at), 'MMM d, yyyy \'at\' hh:mm a')}
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            onClick={() => approve(request.request_id)}
                                            disabled={isApproving || isRejecting}
                                            className="bg-green-600 hover:bg-green-700 px-4"
                                        >
                                            {isApproving ? 'Approving...' : '✓ Approve'}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={() => reject(request.request_id)}
                                            disabled={isApproving || isRejecting}
                                            className="px-4"
                                        >
                                            {isRejecting ? 'Rejecting...' : '✕ Reject'}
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