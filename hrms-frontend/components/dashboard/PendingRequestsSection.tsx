'use client'

import { useMemo, useState } from 'react'
import { usePendingRequests, type PendingRequest } from '@/hooks/usePendingRequests'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useApprovalActions } from '@/hooks/useApprovalActions'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
    ClipboardList,
    Check,
    Clock,
    Calendar as CalendarIcon,
    AlertTriangle,
    LogIn,
    LogOut as LogOutIcon,
    Ban,
} from 'lucide-react'

interface PendingRequestsSectionProps {
    /**
     * If true, uses the admin's usePendingRequests hook (direct table access).
     * If false, uses useApproverRequests hook (team-scoped via edge function).
     */
    useAdminDataSource?: boolean
}

// Session type for grouping CHECK_IN + CHECK_OUT requests
interface RequestSession {
    key: string
    employee: PendingRequest['employee'] | { name: string; email: string } | null
    employee_id: number
    date: string
    checkIn?: PendingRequest | any
    checkOut?: PendingRequest | any
    isComplete: boolean
    canApproveCheckIn: boolean
    canApproveCheckOut: boolean
}

/**
 * Shared Pending Requests component with session-based grouping.
 * Used by both Approver and Admin pages.
 * 
 * Groups CHECK_IN + CHECK_OUT requests for the same employee/date into "sessions".
 * Sessions can be approved/rejected together for better UX.
 */
export function PendingRequestsSection({ useAdminDataSource = false }: PendingRequestsSectionProps) {
    // Use appropriate data source based on role
    const adminHook = usePendingRequests({ enabled: useAdminDataSource })
    const approverHook = useApproverRequests()
    const { approveSilent, rejectSilent, isApproving, isRejecting } = useApprovalActions()

    // Select the right data based on prop
    const requests = useAdminDataSource ? adminHook.requests : approverHook.requests
    const isLoading = useAdminDataSource ? adminHook.isLoading : approverHook.isLoading
    const error = useAdminDataSource ? adminHook.error : approverHook.error
    const refetch = useAdminDataSource ? adminHook.refetch : approverHook.refetch

    // Processing state for session approval
    const [processingSession, setProcessingSession] = useState<string | null>(null)

    // Filter to only pending requests
    const pendingRequests = useMemo(() => {
        return requests?.filter(req => req.status === 'PENDING') || []
    }, [requests])

    // Group pending requests into sessions (by employee + date)
    const sessions = useMemo(() => {
        if (!pendingRequests || pendingRequests.length === 0) return []

        // Group by employee_id + date_of_entry
        const grouped = new Map<string, any[]>()

        for (const req of pendingRequests) {
            const key = `${req.employee_id}_${req.date_of_entry}`
            const existing = grouped.get(key) || []
            existing.push(req)
            grouped.set(key, existing)
        }

        // Convert to session objects
        const sessionList: RequestSession[] = []

        grouped.forEach((requestList, key) => {
            const checkIn = requestList.find((r: any) => r.entry_type === 'CHECK_IN')
            const checkOut = requestList.find((r: any) => r.entry_type === 'CHECK_OUT')

            // Sort by proposed_time to determine order
            const sorted = [...requestList].sort((a: any, b: any) =>
                a.proposed_time.localeCompare(b.proposed_time)
            )

            sessionList.push({
                key,
                employee: sorted[0].employee || { name: sorted[0].employee_name || 'Unknown', email: sorted[0].email || '' },
                employee_id: sorted[0].employee_id,
                date: sorted[0].date_of_entry,
                checkIn,
                checkOut,
                isComplete: !!(checkIn && checkOut),
                canApproveCheckIn: !!checkIn,
                canApproveCheckOut: !!checkOut && !checkIn,
            })
        })

        // Sort sessions by date (newest first)
        return sessionList.sort((a, b) => b.date.localeCompare(a.date))
    }, [pendingRequests])

    // Handle session approval (approve CHECK_IN first, wait, then approve CHECK_OUT)
    const handleApproveSession = async (session: RequestSession) => {
        if (!session.checkIn && !session.checkOut) return

        setProcessingSession(session.key)

        try {
            if (session.checkIn && session.checkOut) {
                // Step 1: Approve CHECK_IN (this creates an AttendanceEvent)
                await new Promise<void>((resolve, reject) => {
                    approveSilent(session.checkIn.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err: any) => reject(err),
                    })
                })

                // Step 2: Wait for backend to process
                await new Promise(r => setTimeout(r, 1000))

                // Step 3: Approve CHECK_OUT
                await new Promise<void>((resolve, reject) => {
                    approveSilent(session.checkOut.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err: any) => reject(err),
                    })
                })

                toast.success('Session approved', {
                    description: 'Both check-in and check-out have been approved'
                })
            } else if (session.checkIn) {
                await new Promise<void>((resolve, reject) => {
                    approveSilent(session.checkIn.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err: any) => reject(err),
                    })
                })
                toast.success('Check-in approved', {
                    description: 'The check-in entry has been created'
                })
            } else if (session.checkOut) {
                await new Promise<void>((resolve, reject) => {
                    approveSilent(session.checkOut.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err: any) => reject(err),
                    })
                })
                toast.success('Check-out approved', {
                    description: 'The check-out entry has been created'
                })
            }
        } catch (err: any) {
            toast.error('Failed to approve session', {
                description: err?.message || 'An error occurred during approval'
            })
        } finally {
            setProcessingSession(null)
            refetch()
        }
    }

    // Handle session rejection (reject both CHECK_IN and CHECK_OUT)
    const handleRejectSession = async (session: RequestSession) => {
        if (!session.checkIn && !session.checkOut) return

        setProcessingSession(session.key)

        try {
            const rejectPromises: Promise<void>[] = []

            if (session.checkIn) {
                rejectPromises.push(
                    new Promise<void>((resolve, reject) => {
                        rejectSilent(session.checkIn.request_id, {
                            onSuccess: () => resolve(),
                            onError: (err: any) => reject(err),
                        })
                    })
                )
            }

            if (session.checkOut) {
                rejectPromises.push(
                    new Promise<void>((resolve, reject) => {
                        rejectSilent(session.checkOut.request_id, {
                            onSuccess: () => resolve(),
                            onError: (err: any) => reject(err),
                        })
                    })
                )
            }

            await Promise.all(rejectPromises)

            toast.success('Session rejected', {
                description: session.isComplete
                    ? 'Both check-in and check-out have been rejected'
                    : session.checkIn ? 'Check-in has been rejected' : 'Check-out has been rejected'
            })
        } catch (err: any) {
            toast.error('Failed to reject session', {
                description: err?.message || 'An error occurred during rejection'
            })
        } finally {
            setProcessingSession(null)
            refetch()
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-orange-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Pending Sessions</h3>
                    {sessions && sessions.length > 0 && (
                        <span className="ml-2 inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                            {sessions.length} session{sessions.length !== 1 ? 's' : ''}
                        </span>
                    )}
                </div>
            </div>

            <Card className="shadow-sm">
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="p-6 space-y-3">
                            <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
                            <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
                        </div>
                    ) : error ? (
                        <div className="p-6">
                            <div className="rounded-md bg-yellow-50 border border-yellow-100 p-4">
                                <p className="font-medium text-yellow-800">Unable to load pending requests</p>
                                <p className="text-sm text-yellow-700 mt-2">{(error as any)?.message || 'An error occurred while fetching requests.'}</p>
                                <div className="mt-3">
                                    <Button size="sm" onClick={() => refetch()}>Retry</Button>
                                </div>
                            </div>
                        </div>
                    ) : (!sessions || sessions.length === 0) ? (
                        <div className="p-12 text-center">
                            <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Check className="h-8 w-8 text-green-600" />
                            </div>
                            <p className="text-lg font-medium text-gray-900">All caught up!</p>
                            <p className="text-sm text-gray-500 mt-1">No pending sessions to review</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {sessions.map((session) => {
                                const isProcessing = processingSession === session.key
                                const employeeName = session.employee?.name || 'Unknown'

                                return (
                                    <div
                                        key={session.key}
                                        className={cn(
                                            "p-4 transition-colors",
                                            isProcessing ? "bg-blue-50" : "hover:bg-orange-50/50"
                                        )}
                                    >
                                        {/* Session Header */}
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                                                    {employeeName.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-900">{employeeName}</div>
                                                    <div className="text-sm text-gray-500 flex items-center gap-2">
                                                        <CalendarIcon className="h-3.5 w-3.5" />
                                                        {new Date(session.date).toLocaleDateString('en-US', {
                                                            weekday: 'short',
                                                            month: 'short',
                                                            day: 'numeric'
                                                        })}
                                                        {session.isComplete && (
                                                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                                                                Full Session
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Session Actions */}
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700"
                                                    disabled={isProcessing || isApproving || isRejecting}
                                                    onClick={() => handleApproveSession(session)}
                                                >
                                                    {isProcessing ? (
                                                        <Clock className="h-4 w-4 mr-1 animate-spin" />
                                                    ) : (
                                                        <Check className="h-4 w-4 mr-1" />
                                                    )}
                                                    Approve {session.isComplete ? 'Session' : ''}
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    disabled={isProcessing || isApproving || isRejecting}
                                                    onClick={() => handleRejectSession(session)}
                                                >
                                                    <Ban className="h-4 w-4 mr-1" />
                                                    Reject {session.isComplete ? 'Session' : ''}
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Session Details */}
                                        <div className="ml-13 pl-0 lg:pl-13 grid grid-cols-1 lg:grid-cols-2 gap-3">
                                            {/* Check-In Card */}
                                            {session.checkIn ? (
                                                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-100">
                                                    <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                                                        <LogIn className="h-4 w-4 text-green-600" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-sm font-medium text-green-800">Check In</div>
                                                        <div className="text-lg font-bold text-green-700">
                                                            {new Date(session.checkIn.proposed_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                    </div>
                                                    <div className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">Pending</div>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 opacity-50">
                                                    <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                                                        <LogIn className="h-4 w-4 text-gray-400" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-sm font-medium text-gray-500">Check In</div>
                                                        <div className="text-sm text-gray-400">Not requested / Already approved</div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Check-Out Card */}
                                            {session.checkOut ? (
                                                <div className={cn(
                                                    "flex items-center gap-3 p-3 rounded-lg border",
                                                    session.checkIn
                                                        ? "bg-amber-50 border-amber-100"
                                                        : "bg-red-50 border-red-100"
                                                )}>
                                                    <div className={cn(
                                                        "h-8 w-8 rounded-full flex items-center justify-center",
                                                        session.checkIn ? "bg-amber-100" : "bg-red-100"
                                                    )}>
                                                        <LogOutIcon className={cn(
                                                            "h-4 w-4",
                                                            session.checkIn ? "text-amber-600" : "text-red-600"
                                                        )} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className={cn(
                                                            "text-sm font-medium",
                                                            session.checkIn ? "text-amber-800" : "text-red-800"
                                                        )}>Check Out</div>
                                                        <div className={cn(
                                                            "text-lg font-bold",
                                                            session.checkIn ? "text-amber-700" : "text-red-700"
                                                        )}>
                                                            {new Date(session.checkOut.proposed_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                    </div>
                                                    {session.checkIn ? (
                                                        <div className="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded flex items-center gap-1">
                                                            <Clock className="h-3 w-3" />
                                                            Waiting
                                                        </div>
                                                    ) : (
                                                        <div className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded">Pending</div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 opacity-50">
                                                    <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                                                        <LogOutIcon className="h-4 w-4 text-gray-400" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-sm font-medium text-gray-500">Check Out</div>
                                                        <div className="text-sm text-gray-400">Not requested / Already approved</div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Reason */}
                                        {(session.checkIn?.reason || session.checkOut?.reason) && (
                                            <div className="mt-3 ml-13 pl-0 lg:pl-13">
                                                <div className="text-xs text-gray-500 mb-1">Reason:</div>
                                                <div className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 border border-gray-100 whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                                                    {session.checkIn?.reason || session.checkOut?.reason}
                                                </div>
                                            </div>
                                        )}

                                        {/* Warning for incomplete sessions */}
                                        {session.checkOut && !session.checkIn && (
                                            <div className="mt-3 ml-13 pl-0 lg:pl-13">
                                                <div className="flex items-center gap-2 text-amber-700 bg-amber-50 rounded p-2 border border-amber-100">
                                                    <AlertTriangle className="h-4 w-4 shrink-0" />
                                                    <span className="text-xs">
                                                        Standalone check-out request. Ensure a check-in exists before approving.
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
