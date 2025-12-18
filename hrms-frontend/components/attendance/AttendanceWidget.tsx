'use client'

import { useAttendance } from '@/hooks/useAttendance'
import { useDailySummary } from '@/hooks/useDailySummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Clock } from 'lucide-react'
import { getPKTNow, parsePKT, toPKT } from '@/lib/utils'

export function AttendanceWidget() {
    const { isCheckedIn, checkIn, checkOut, isCheckingIn, isCheckingOut, isLoading, todayEvents, latestEvent, checkInTime } = useAttendance()
    const { summary: dailySummary } = useDailySummary()
    const [currentTime, setCurrentTime] = useState(getPKTNow())
    const [mounted, setMounted] = useState(false)

    // Set mounted state and update clock every second
    useEffect(() => {
        setMounted(true)
        const timer = setInterval(() => {
            setCurrentTime(getPKTNow())
        }, 1000)
        return () => clearInterval(timer)
    }, [])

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
                    {mounted ? format(currentTime, 'hh:mm:ss a') : '--:--:-- --'}
                </div>

                {/* Duration display removed to avoid inconsistent readings across components */}

                <div className="flex justify-center pt-2">
                    {isCheckedIn ? (
                        <Button
                            variant="destructive"
                            size="lg"
                            className="w-full sm:w-auto min-w-[150px]"
                            onClick={() => checkOut()}
                            disabled={isCheckingOut}
                        >
                            {isCheckingOut ? 'Checking Out...' : 'Check Out'}
                        </Button>
                    ) : (
                        <Button
                            size="lg"
                            className="w-full sm:w-auto min-w-[150px] bg-blue-600 hover:bg-blue-700"
                            onClick={() => checkIn()}
                            disabled={isCheckingIn}
                        >
                            {isCheckingIn ? 'Checking In...' : 'Check In'}
                        </Button>
                    )}
                </div>

                {mounted && (
                    <div className="mt-4 text-xs text-center text-muted-foreground">
                        {todayEvents && todayEvents.length > 0 ? (
                            <p>Last activity: {format(toPKT(todayEvents[todayEvents.length - 1].event_timestamp), 'hh:mm a')}</p>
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
