'use client'

import { usePendingRequests, PendingRequest } from '@/hooks/usePendingRequests'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useState } from 'react'
import { format } from 'date-fns'
import { Clock, CheckCircle2, XCircle, AlertCircle, RefreshCw } from 'lucide-react'

export function AdminPendingRequests() {
    const { requests, isLoading, error, refetch, approveRequest, rejectRequest } = usePendingRequests()
    const [confirmDialog, setConfirmDialog] = useState<{
        open: boolean
        action: 'approve' | 'reject' | null
        request: PendingRequest | null
    }>({ open: false, action: null, request: null })

    const handleAction = async () => {
        if (!confirmDialog.request || !confirmDialog.action) return

        if (confirmDialog.action === 'approve') {
            await approveRequest.mutateAsync(confirmDialog.request.request_id)
        } else {
            await rejectRequest.mutateAsync(confirmDialog.request.request_id)
        }

        setConfirmDialog({ open: false, action: null, request: null })
    }

    const formatDateTime = (timestamp: string) => {
        return format(new Date(timestamp), 'MMM dd, yyyy hh:mm a')
    }

    const formatDate = (date: string) => {
        return format(new Date(date), 'MMM dd, yyyy (EEEE)')
    }

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Pending Missing Entry Requests</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Pending Missing Entry Requests</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-600">Failed to load pending requests.</p>
                        <p className="text-xs text-gray-500 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                        <Button onClick={() => refetch()} className="mt-4" variant="outline">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Try Again
                        </Button>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Pending Missing Entry Requests</CardTitle>
                            <CardDescription>
                                Review and process attendance correction requests ({requests?.length || 0} pending)
                            </CardDescription>
                        </div>
                        <Button onClick={() => refetch()} variant="outline" size="sm">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Refresh
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {requests && requests.length > 0 ? (
                        <div className="space-y-4">
                            {requests.map((request) => (
                                <div
                                    key={request.request_id}
                                    className="p-4 bg-white border rounded-lg hover:shadow-sm transition-shadow"
                                >
                                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                                        <div className="flex-1">
                                            {/* Employee Info */}
                                            <div className="flex items-center gap-2 mb-2">
                                                <p className="font-medium text-gray-900">
                                                    {request.Employees.name}
                                                </p>
                                                <Badge variant="outline">
                                                    {request.Employees.Departments?.department_name || 'No Department'}
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-3">
                                                {request.Employees.email}
                                            </p>

                                            {/* Request Details */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                                <div>
                                                    <span className="text-gray-500">Date of Entry:</span>
                                                    <p className="font-medium">{formatDate(request.date_of_entry)}</p>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">Missing Entry Type:</span>
                                                    <p className="font-medium">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                request.entry_type === 'CHECK_IN'
                                                                    ? 'bg-green-100 text-green-700 border-green-200'
                                                                    : 'bg-orange-100 text-orange-700 border-orange-200'
                                                            }
                                                        >
                                                            {request.entry_type === 'CHECK_IN'
                                                                ? 'Check In'
                                                                : 'Check Out'}
                                                        </Badge>
                                                    </p>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">Proposed Time:</span>
                                                    <p className="font-medium flex items-center gap-1">
                                                        <Clock className="h-4 w-4 text-gray-400" />
                                                        {formatDateTime(request.proposed_time)}
                                                    </p>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">Submitted:</span>
                                                    <p className="text-gray-600">
                                                        {formatDateTime(request.created_at)}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Reason */}
                                            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                                                <span className="text-xs text-gray-500 uppercase tracking-wide">
                                                    Reason
                                                </span>
                                                <p className="text-sm text-gray-700 mt-1">{request.reason}</p>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex gap-2 md:flex-col">
                                            <Button
                                                onClick={() =>
                                                    setConfirmDialog({
                                                        open: true,
                                                        action: 'approve',
                                                        request,
                                                    })
                                                }
                                                disabled={approveRequest.isPending || rejectRequest.isPending}
                                                className="flex-1 md:flex-none bg-green-600 hover:bg-green-700"
                                            >
                                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                                Approve
                                            </Button>
                                            <Button
                                                onClick={() =>
                                                    setConfirmDialog({
                                                        open: true,
                                                        action: 'reject',
                                                        request,
                                                    })
                                                }
                                                disabled={approveRequest.isPending || rejectRequest.isPending}
                                                variant="outline"
                                                className="flex-1 md:flex-none text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                                <XCircle className="mr-2 h-4 w-4" />
                                                Reject
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <CheckCircle2 className="h-12 w-12 text-green-400 mx-auto mb-4" />
                            <p className="text-lg font-medium text-gray-900">All Caught Up!</p>
                            <p className="text-sm text-gray-500 mt-1">
                                No pending requests to review at the moment.
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Confirmation Dialog */}
            <AlertDialog
                open={confirmDialog.open}
                onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {confirmDialog.action === 'approve'
                                ? 'Approve Request'
                                : 'Reject Request'}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {confirmDialog.action === 'approve' ? (
                                <>
                                    Are you sure you want to approve the missing{' '}
                                    <strong>
                                        {confirmDialog.request?.entry_type === 'CHECK_IN'
                                            ? 'check-in'
                                            : 'check-out'}
                                    </strong>{' '}
                                    request from <strong>{confirmDialog.request?.Employees.name}</strong>?
                                    This will create an attendance event at the proposed time.
                                </>
                            ) : (
                                <>
                                    Are you sure you want to reject the request from{' '}
                                    <strong>{confirmDialog.request?.Employees.name}</strong>?
                                    This action cannot be undone.
                                </>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleAction}
                            className={
                                confirmDialog.action === 'approve'
                                    ? 'bg-green-600 hover:bg-green-700'
                                    : 'bg-red-600 hover:bg-red-700'
                            }
                        >
                            {confirmDialog.action === 'approve' ? 'Approve' : 'Reject'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
