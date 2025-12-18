'use client'

import { useAttendance } from '@/hooks/useAttendance'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Clock, CheckCircle2, AlertCircle, TrendingUp, LogIn, LogOut } from 'lucide-react'
import { getPKTNow, parsePKT, toPKT } from '@/lib/utils'

export function AttendanceDashboardCard() {
    const { isCheckedIn, checkIn, checkOut, isCheckingIn, isCheckingOut, isLoading, todayEvents, latestEvent, checkInTime } = useAttendance()
    const [currentTime, setCurrentTime] = useState(getPKTNow())
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
        const timer = setInterval(() => {
            setCurrentTime(getPKTNow())
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    // We no longer show duration in the left panel; keep mounted for clock and other UI
    useEffect(() => setMounted(true), [])

    if (isLoading) {
        return <Skeleton className="h-full w-full rounded-xl" />
    }

    return (
        <div className="space-y-4 h-full flex flex-col">
            {/* Status Card */}
            <Card className="w-full shadow-sm border-l-4" style={{ borderLeftColor: isCheckedIn ? '#22c55e' : '#ef4444' }}>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-sm font-semibold">Status</CardTitle>
                        </div>
                        <Badge className={isCheckedIn ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                            {isCheckedIn ? (
                                <>
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    Checked In
                                </>
                            ) : (
                                <>
                                    <AlertCircle className="h-3 w-3 mr-1" />
                                    Checked Out
                                </>
                            )}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="pt-0">
                    <p className="text-xs text-muted-foreground">
                        {isCheckedIn ? 'You are currently working' : 'You have checked out for the day'}
                    </p>
                </CardContent>
            </Card>

            {/* Clock Card */}
            <Card className="w-full shadow-sm">
                <CardContent className="pt-6 pb-6 text-center">
                    <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider font-medium">Current Time</p>
                    <p className="text-5xl font-bold text-blue-600 dark:text-blue-400 font-mono tracking-tight">
                        {mounted ? format(currentTime, 'HH:mm:ss') : '--:--:--'}
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">{mounted ? format(currentTime, 'EEEE, MMM d') : '---'}</p>
                </CardContent>
            </Card>

            {/* NOTE: Session duration display removed to avoid inconsistent readings */}

            {/* Check In/Out Action Card */}
            <Card className="w-full shadow-sm">
                <CardContent className="pt-4 pb-4">
                    {isCheckedIn ? (
                        <Button
                            variant="destructive"
                            className="w-full h-10"
                            onClick={() => checkOut()}
                            disabled={isCheckingOut}
                        >
                            <LogOut className="h-4 w-4 mr-2" />
                            {isCheckingOut ? 'Checking Out...' : 'Check Out'}
                        </Button>
                    ) : (
                        <Button
                            className="w-full h-10 bg-blue-600 hover:bg-blue-700"
                            onClick={() => checkIn()}
                            disabled={isCheckingIn}
                        >
                            <LogIn className="h-4 w-4 mr-2" />
                            {isCheckingIn ? 'Checking In...' : 'Check In'}
                        </Button>
                    )}
                </CardContent>
            </Card>

            {/* Activity Summary Card */}
            {mounted && (
                <Card className="w-full shadow-sm">
                    <CardContent className="pt-4 pb-4">
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">Activity Summary</p>
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">Total Events</span>
                                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">{todayEvents?.length || 0}</span>
                            </div>
                            {todayEvents && todayEvents.length > 0 && (
                                <div className="flex justify-between items-center pt-2 border-t">
                                    <span className="text-xs text-muted-foreground">Last Activity</span>
                                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                        {format(toPKT(todayEvents[todayEvents.length - 1].event_timestamp), 'hh:mm a')}
                                    </span>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
