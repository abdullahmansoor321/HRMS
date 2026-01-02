'use client'

import { useAttendance } from '@/hooks/useAttendance'
import { useDailySummary } from '@/hooks/useDailySummary'
import { useServerTime, formatTimestamp } from '@/hooks/useServerTime'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Clock, Zap } from 'lucide-react'

// Helper to get button text based on step
function getCheckInButtonText(step: string, isPending: boolean): string {
    if (!isPending) return 'Check In'
    switch (step) {
        case 'location': return '📍 Getting location & IP...'
        case 'verifying': return '🔐 Verifying access...'
        case 'recording': return '💾 Recording...'
        default: return 'Checking In...'
    }
}

function getCheckOutButtonText(step: string, isPending: boolean): string {
    if (!isPending) return 'Check Out'
    switch (step) {
        case 'location': return '📍 Getting location & IP...'
        case 'verifying': return '🔐 Verifying access...'
        case 'recording': return '💾 Recording...'
        default: return 'Checking Out...'
    }
}

export function AttendanceWidget() {
    const { isCheckedIn, checkIn, checkOut, isCheckingIn, isCheckingOut, isLoading, todayEvents, checkInStep, checkOutStep } = useAttendance()
    const { summary: dailySummary } = useDailySummary()
    const { currentTime12, mounted } = useServerTime()

    // No live duration displayed here to avoid inconsistencies across UI.

    if (isLoading) {
        return <Skeleton className="h-[200px] w-full rounded-xl" />
    }

    return (
        <div className="space-y-2">

            {/* Core Hours Banner - Always Visible */}
            <div className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-indigo-100 to-blue-100 rounded-lg border-2 border-indigo-300">
                <Clock className="h-4 w-4 text-indigo-600" />
                <p className="text-sm font-bold text-indigo-700">Core Hours: <span className="text-indigo-600">{dailySummary?.core_hours_info ? `${dailySummary.core_hours_info.start} - ${dailySummary.core_hours_info.end}` : 'Not Set'}</span></p>
            </div>
            <Card className="w-full shadow-md h-full">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Today&apos;s Attendance</CardTitle>
                    <Badge variant={isCheckedIn ? 'default' : 'secondary'} className={isCheckedIn ? 'bg-green-500 hover:bg-green-600' : ''}>
                        {isCheckedIn ? 'Checked In' : 'Checked Out'}
                    </Badge>
                </CardHeader>
                <CardContent className="flex flex-col justify-between h-full">
                    <div className="text-2xl font-bold text-center py-4">
                        {mounted ? currentTime12 : '--:--:-- --'}
                    </div>

                    {/* Duration display removed to avoid inconsistent readings across components */}

                    <div className="flex justify-center pt-2">
                        {isCheckedIn ? (
                            <Button
                                variant="destructive"
                                size="lg"
                                className="w-full sm:w-auto min-w-[180px]"
                                onClick={() => checkOut()}
                                disabled={isCheckingOut}
                            >
                                {getCheckOutButtonText(checkOutStep, isCheckingOut)}
                            </Button>
                        ) : (
                            <Button
                                size="lg"
                                className="w-full sm:w-auto min-w-[180px] bg-blue-600 hover:bg-blue-700"
                                onClick={() => checkIn()}
                                disabled={isCheckingIn}
                            >
                                {getCheckInButtonText(checkInStep, isCheckingIn)}
                            </Button>
                        )}
                    </div>

                    {mounted && (
                        <div className="mt-4 text-xs text-center text-muted-foreground">
                            {todayEvents && todayEvents.length > 0 ? (
                                <p>Last activity: {formatTimestamp(todayEvents[todayEvents.length - 1].event_timestamp)}</p>
                            ) : (
                                <p>No activity today</p>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
