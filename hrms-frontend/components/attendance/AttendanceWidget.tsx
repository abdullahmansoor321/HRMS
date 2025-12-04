'use client'

import { useAttendance } from '@/hooks/useAttendance'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'

export function AttendanceWidget() {
    const { isCheckedIn, checkIn, checkOut, isCheckingIn, isCheckingOut, isLoading, todayEvents, latestEvent, checkInTime } = useAttendance()
    const [currentTime, setCurrentTime] = useState(new Date())
    const [mounted, setMounted] = useState(false)

    // Set mounted state and update clock every second
    useEffect(() => {
        setMounted(true)
        const timer = setInterval(() => {
            setCurrentTime(new Date())
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    // No live duration displayed here to avoid inconsistencies across UI.

    if (isLoading) {
        return <Skeleton className="h-[200px] w-full rounded-xl" />
    }

    return (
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
                            <p>Last activity: {format(new Date(todayEvents[todayEvents.length - 1].event_timestamp), 'hh:mm a')}</p>
                        ) : (
                            <p>No activity today</p>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
