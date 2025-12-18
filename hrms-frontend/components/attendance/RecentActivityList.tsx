'use client'

import { useRecentActivity, type AttendanceEvent } from '@/hooks/useRecentActivity'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { parsePKT } from '@/lib/utils'

interface RecentActivityListProps {
    events?: AttendanceEvent[]
    isLoading?: boolean
    employeeId?: number
    limit?: number
}

export function RecentActivityList({ events: propEvents, isLoading: propIsLoading, employeeId, limit = 10 }: RecentActivityListProps = {}) {
    // Use props if provided, otherwise use hook
    const hookData = useRecentActivity(limit, employeeId)
    const events = propEvents !== undefined ? propEvents : hookData.events
    const isLoading = propIsLoading !== undefined ? propIsLoading : hookData.isLoading

    if (isLoading) {
        return (
            <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
            </div>
        )
    }

    if (!events || events.length === 0) {
        return (
            <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="mt-2 text-sm text-gray-500">No recent activity found</p>
                <p className="text-xs text-gray-400">Check in to start tracking your attendance</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {events.map((event) => (
                <div
                    key={event.event_id}
                    className="flex items-center justify-between p-4 bg-white border rounded-lg shadow-sm hover:bg-gray-50 transition-colors"
                >
                    <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-full ${event.event_type === 'CHECK_IN' ? 'bg-green-100' : 'bg-red-100'}`}>
                            {event.event_type === 'CHECK_IN' ? (
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                </svg>
                            ) : (
                                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3

 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                </svg>
                            )}
                        </div>
                        <div>
                            <p className="font-medium text-gray-900">
                                {event.event_type === 'CHECK_IN' ? 'Checked In' : 'Checked Out'}
                            </p>
                            <p className="text-xs text-gray-500">
                                {format(parsePKT(event.event_timestamp), 'MMMM d, yyyy')}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                            {format(parsePKT(event.event_timestamp), 'hh:mm a')}
                        </p>
                        {event.event_source && (
                            <Badge variant="outline" className="text-xs">
                                {event.event_source === 'MANUAL' ? 'Manual' : 'System'}
                            </Badge>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
}
