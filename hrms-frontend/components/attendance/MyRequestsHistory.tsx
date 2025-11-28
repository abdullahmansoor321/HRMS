'use client'

import { useMyRequests, type MyMissingEntryRequest } from '@/hooks/useMyRequests'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'

export function MyRequestsHistory() {
    const { requests, pendingCount, isLoading } = useMyRequests()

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
                                            {request.entry_type === 'CHECK_IN' ? 'Check In' : 'Check Out'} - {format(new Date(request.date_of_entry), 'dd MMM yyyy')}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Proposed: {format(new Date(request.proposed_time), 'hh:mm a')} • 
                                            Submitted: {format(new Date(request.created_at), 'dd MMM')}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                                            {request.reason}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    {getStatusBadge(request.status)}
                                    {request.reviewed_at && (
                                        <p className="text-xs text-gray-400">
                                            {format(new Date(request.reviewed_at), 'dd MMM')}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
