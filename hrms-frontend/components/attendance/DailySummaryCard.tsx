'use client'

import { useDailySummary, type DailySummary } from '@/hooks/useDailySummary'
import { useAttendance } from '@/hooks/useAttendance'
import { format, parseISO, differenceInSeconds } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Clock, LogIn, LogOut, AlertTriangle, CheckCircle2, Timer, Target, AlertCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

interface DailySummaryCardProps {
    summary?: DailySummary | null
    isLoading?: boolean
    employeeId?: number
}

export function DailySummaryCard({ summary: propSummary, isLoading: propIsLoading, employeeId }: DailySummaryCardProps = {}) {
    // Use props if provided, otherwise use hook
    const hookData = useDailySummary(undefined, employeeId)
    const summary = propSummary !== undefined ? propSummary : hookData.summary
    const isLoading = propIsLoading !== undefined ? propIsLoading : hookData.isLoading
    
    // Get the active check-in time from useAttendance for synced duration calculation
    const { isCheckedIn, checkInTime, latestEvent } = useAttendance()

    // Live clock for in-progress sessions (update every 15 seconds)
    const [now, setNow] = useState<Date>(() => new Date())
    useEffect(() => {
        const handle = setInterval(() => setNow(new Date()), 15 * 1000)
        return () => clearInterval(handle)
    }, [])

    const formatHours = (hours: number) => {
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    const formatDuration = (hours: number) => {
        // Ensure non-negative duration
        const safeHours = Math.max(0, hours)
        
        const totalSeconds = Math.round(safeHours * 3600)
        const mins = Math.floor(totalSeconds / 60)
        const secs = totalSeconds % 60
        
        // Always show MM:SS for durations under 1 hour for consistency
        if (safeHours < 1) {
            return `${mins}:${secs.toString().padStart(2, '0')}`
        }
        
        const h = Math.floor(safeHours)
        const m = Math.round((safeHours - h) * 60)
        if (h === 0) return `${m}m`
        return `${h}h ${m}m`
    }

    const formatTime = (timestamp?: string | null) => {
        if (!timestamp) return '-'
        try {
            return format(new Date(timestamp), 'hh:mm:ss a')
        } catch {
            return '-'
        }
    }

    const getStatusConfig = () => {
        if (!summary) return { color: 'gray', label: 'Unknown', icon: AlertCircle }
        switch (summary.status) {
            case 'OK': return { color: 'green', label: 'Present', icon: CheckCircle2 }
            case 'VIOLATION': return { color: 'red', label: 'Violation', icon: AlertTriangle }
            case 'NO_ATTENDANCE': return { color: 'orange', label: 'No Attendance', icon: AlertCircle }
            case 'WEEKEND': return { color: 'blue', label: summary.worked_hours > 0 ? 'Weekend Worked' : 'Weekend', icon: Clock }
            case 'EXCEPTION_DAY': return { color: 'purple', label: summary.exception_type || 'Exception Day', icon: Clock }
            default: return { color: 'gray', label: summary.status, icon: Clock }
        }
    }

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-[100px] w-full rounded-xl" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Skeleton className="h-[80px] rounded-xl" />
                    <Skeleton className="h-[80px] rounded-xl" />
                    <Skeleton className="h-[80px] rounded-xl" />
                    <Skeleton className="h-[80px] rounded-xl" />
                </div>
            </div>
        )
    }

    if (!summary) {
        return (
            <Card className="shadow-md">
                <CardContent className="py-8">
                    <div className="text-center">
                        <Clock className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                        <p className="text-sm text-gray-500">No attendance data available for today</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    const todayStr = format(new Date(), 'yyyy-MM-dd')
    const isToday = summary.date === todayStr
    const statusConfig = getStatusConfig()
    const StatusIcon = statusConfig.icon
    // If the summary is for today, we shouldn't display violations yet
    if (isToday && summary.status === 'VIOLATION') {
        statusConfig.label = 'Pending'
        statusConfig.color = 'gray'
        statusConfig.icon = Clock
    }

    

    // Calculate live worked hours: base + in-progress sessions
    const liveWorkedHours = () => {
        if (!summary) return 0
        const openExtra = (summary.sessions || []).reduce((acc, s) => {
                if (!s.check_out) {
                const since = Math.max(new Date(s.check_in).getTime(), 0)
                return acc + ((now.getTime() - since) / (1000 * 60 * 60))
            }
            return acc
        }, 0)
        return summary.worked_hours + openExtra
    }

    // Calculate metrics for better insights
    const liveWorked = liveWorkedHours()
    const effectiveRaw = summary.effective_required_hours ?? 0
    const baseRaw = summary.base_required_hours ?? 0
    const requiredHours = effectiveRaw > 0 ? effectiveRaw : baseRaw
    const difference = liveWorked - requiredHours
    const diffPercentage = requiredHours > 0 ? (difference / requiredHours) * 100 : 0
    const isOnTrack = difference >= 0
    const totalSessions = summary.sessions?.length || 0
    const activeSessions = (summary.sessions || []).filter(s => !s.check_out).length

    return (
        <div className="space-y-4 h-full flex flex-col">
            {/* Main Status Card - Prominent Display - hidden for today's summary */}
            {!isToday && (
            <>
            <Card className="shadow-md overflow-hidden">
                <div 
                    className="h-2 w-full"
                    style={{ 
                        backgroundColor: isToday 
                            ? '#94a3b8'  // slate for pending/today
                            : isOnTrack 
                            ? '#22c55e'  // green for on track
                            : '#ef4444'  // red for behind
                    }}
                />
                <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="text-base font-semibold">Today&apos;s Status</CardTitle>
                            <p className="text-xs text-muted-foreground mt-1">{summary.core_hours_window || 'Core Hours: Not Set'}</p>
                        </div>
                        <Badge
                            className={`text-sm px-3 py-1 ${
                                isToday 
                                    ? 'bg-slate-100 text-slate-700' 
                                    : isOnTrack 
                                    ? 'bg-green-100 text-green-700' 
                                    : 'bg-red-100 text-red-700'
                            }`}
                        >
                            <StatusIcon className="h-3 w-3 mr-1.5" />
                            {isToday ? 'In Progress' : statusConfig.label}
                        </Badge>
                    </div>
                </CardHeader>
            </Card>
            </>
            )}

                {/* Primary Metrics - Work Hours Analysis */}
                    <div className="grid grid-cols-2 gap-3">
                {/* Worked Hours */}
                <Card className="shadow-sm border-l-4 border-l-green-500 h-full">
                    <CardContent className="pt-4 pb-4 flex flex-col justify-between h-full">
                        <div>
                            <p className="text-xs text-muted-foreground font-medium">Worked</p>
                            <p className="text-3xl font-bold text-green-600 mt-1">{formatHours(liveWorked)}</p>
                        </div>
                        {activeSessions > 0 && (
                            <p className="text-xs text-blue-600 mt-2 font-medium">
                                {activeSessions} session{activeSessions > 1 ? 's' : ''} active
                            </p>
                        )}
                    </CardContent>
                </Card>

                {/* Required Hours */}
                <Card className="shadow-sm border-l-4 border-l-blue-500 h-full">
                    <CardContent className="pt-4 pb-4 flex flex-col justify-between h-full">
                        <div>
                            <p className="text-xs text-muted-foreground font-medium">Required</p>
                            <p className="text-3xl font-bold text-blue-600 mt-1">{formatHours(requiredHours)}</p>
                        </div>
                            <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
                            <div 
                                className={`h-1.5 rounded-full transition-all ${isOnTrack ? 'bg-green-500' : 'bg-red-500'}`}
                                style={{ width: `${requiredHours > 0 ? Math.min(100, (liveWorked / requiredHours) * 100) : 0}%` }}
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Note: Balance card intentionally removed for cleaner layout (recomputed in footer or detailed view) */}
            </div>

            {/* Session Timeline Card */}
            {totalSessions > 0 && (
                <Card className="shadow-md h-full">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                            <Timer className="h-4 w-4 text-blue-500" />
                            Work Sessions ({totalSessions})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {summary.sessions!.map((session, idx) => {
                                const isActive = !session.check_out
                                let sessionDuration = 0
                                
                                if (isActive) {
                                    // For active sessions, use the synced check-in time from useAttendance
                                    // This ensures the duration matches the AttendanceDashboardCard
                                    const sessionStartDate = checkInTime ?? (latestEvent?.event_type === 'CHECK_IN' ? new Date(latestEvent.event_timestamp) : (session.check_in ? parseISO(session.check_in) : null))
                                    if (sessionStartDate) {
                                        const diffInSeconds = differenceInSeconds(now, sessionStartDate)
                                        sessionDuration = diffInSeconds > 0 ? diffInSeconds / 3600 : 0
                                    } else {
                                        sessionDuration = 0
                                    }
                                } else {
                                    // For completed sessions, use the backend duration
                                    sessionDuration = session.duration_hours || 0
                                }
                                
                                // Ensure non-negative duration
                                sessionDuration = Math.max(0, sessionDuration)
                                return (
                                    <div 
                                        key={idx} 
                                        className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                                            isActive 
                                                ? 'bg-blue-50 dark:bg-blue-900 border-blue-200 dark:border-blue-800' 
                                                : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <div className="text-xs font-semibold text-muted-foreground w-12 flex-shrink-0">S{idx + 1}</div>
                                            <div className="flex items-center gap-2 text-sm min-w-0">
                                                <span className="text-green-600 font-medium">{formatTime(session.check_in)}</span>
                                                <span className="text-muted-foreground">→</span>
                                                <span className={isActive ? 'text-blue-600 font-medium' : 'text-red-600 font-medium'}>
                                                    {isActive ? 'Now' : formatTime(session.check_out)}
                                                </span>
                                            </div>
                                        </div>
                                        {/* Duration intentionally removed to prevent mismatched readings */}
                                    </div>
                                )
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Contextual Info Card */}
            {isToday && (
                <Card className="shadow-md border-l-4 border-l-indigo-500 bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950 dark:to-blue-950">
                    <CardContent className="py-4">
                        <div className="flex items-start gap-3">
                            <div className="p-2 bg-indigo-200 dark:bg-indigo-800 rounded-lg flex-shrink-0">
                                <Clock className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-indigo-900 dark:text-indigo-100">
                                    {activeSessions > 0 ? 'You have an active session' : 'Your day in progress'}
                                </p>
                                <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-1">
                                    {activeSessions > 0
                                        ? `Keep your session open if you're still working. Violations are calculated at day's end.`
                                        : `Work sessions recorded: ${totalSessions}.`
                                    }
                                </p>
                                {activeSessions === 0 && totalSessions > 0 && (
                                    <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 font-medium">
                                        ✓ Last session ended {formatTime(summary.sessions![summary.sessions!.length - 1].check_out || null)}
                                    </p>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {!isToday && summary.status === 'OK' && (
                <Card className="shadow-md border-l-4 border-l-green-500 bg-green-50 dark:bg-green-950">
                    <CardContent className="py-4">
                        <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-semibold text-green-800 dark:text-green-200">All Requirements Met</p>
                                <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                                    You worked {formatHours(liveWorked)} out of {formatHours(requiredHours)} required hours.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {!isToday && summary.status === 'VIOLATION' && (
                <Card className="shadow-md border-l-4 border-l-red-500 bg-red-50 dark:bg-red-950">
                    <CardContent className="py-4">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-semibold text-red-800 dark:text-red-200">Violation on This Day</p>
                                <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                                    You worked {formatHours(liveWorked)} but {formatHours(requiredHours)} was required. 
                                    <span className="block mt-1">Short by {formatHours(Math.abs(difference))}.</span>
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {summary.status === 'NO_ATTENDANCE' && (
                <Card className="shadow-md border-l-4 border-l-orange-500 bg-orange-50 dark:bg-orange-950">
                    <CardContent className="py-4">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-semibold text-orange-800 dark:text-orange-200">No Check-In Record</p>
                                <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                                    No attendance recorded. Submit a missing entry request if you worked today.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
