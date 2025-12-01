'use client'

import { useRouter, useParams } from 'next/navigation'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useEffect } from 'react'
import { useApproverRequest } from '@/hooks/useApproverRequest'
import { useApprovalActions } from '@/hooks/useApprovalActions'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'
import { Check, Clock, UserCircle, X } from 'lucide-react'

function ApproverRequestDetailPage() {
    const router = useRouter()
    const params = useParams()
    const requestId = parseInt(params.id as string)

    const { request, isLoading } = useApproverRequest(requestId)
    const { approve, reject, isApproving, isRejecting } = useApprovalActions()

    useEffect(() => {
        if (!isLoading && !request) {
            // If not found, redirect back to approver dashboard
            router.replace('/approver')
        }
    }, [isLoading, request, router])

    if (isLoading || !request) {
        return (
            <div className="min-h-screen bg-gray-50">
                <header className="bg-white shadow">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                        <h1 className="text-xl font-bold">Request</h1>
                    </div>
                </header>
                <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="p-6 bg-white rounded-md shadow">
                        <p className="text-sm text-gray-500">Loading...</p>
                    </div>
                </main>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <UserCircle className="h-6 w-6 text-gray-500" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Request by {request.employee_name}</h1>
                            <p className="text-sm text-gray-500">Request ID: {request.request_id}</p>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Card className="shadow-sm">
                    <CardHeader className="border-b bg-gray-50">
                        <CardTitle className="flex items-center gap-3">
                            <Clock className="h-4 w-4 text-gray-400" />
                            {request.entry_type === 'CHECK_IN' ? 'Check In' : 'Check Out'} - {format(new Date(request.date_of_entry), 'dd MMM yyyy')}
                            <span className="ml-2">•</span>
                            <Badge className={`${request.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' : request.status === 'APPROVED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {request.status}
                            </Badge>
                        </CardTitle>
                        <CardDescription>{format(new Date(request.proposed_time), 'hh:mm a')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="prose">
                            <h3>Reason</h3>
                            <p>{request.reason || 'No reason provided'}</p>
                            <h3 className="mt-4">Details</h3>
                            <ul>
                                <li>Employee: {request.employee_name}</li>
                                <li>Date: {format(new Date(request.date_of_entry), 'dd MMM yyyy')}</li>
                                <li>Proposed Time: {format(new Date(request.proposed_time), 'hh:mm a')}</li>
                                <li>Submitted: {format(new Date(request.created_at), 'dd MMM yyyy')}</li>
                            </ul>
                        </div>
                        <div className="mt-6 flex gap-2 justify-end">
                            <Button size="sm" variant="destructive" disabled={isApproving || isRejecting} onClick={() => { reject(request.request_id); router.push('/approver') }}>
                                <X className="h-4 w-4 mr-1" />
                                Reject
                            </Button>
                            <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={isApproving || isRejecting} onClick={() => { approve(request.request_id); router.push('/approver') }}>
                                <Check className="h-4 w-4 mr-1" />
                                Approve
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}

export default function ProtectedApproverRequestDetailPage() {
    return (
        <ProtectedRoute requiredRole="approver">
            <ApproverRequestDetailPage />
        </ProtectedRoute>
    )
}
