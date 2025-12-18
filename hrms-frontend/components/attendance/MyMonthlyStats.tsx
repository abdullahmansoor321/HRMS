'use client'

import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useAttendanceSummary } from '@/hooks/useAttendanceSummary'
import { useServerTime } from '@/hooks/useServerTime'
import {
    TrendingUp,
    TrendingDown,
    Clock,
    AlertTriangle,
    Calendar,
    Target,
    Award,
    CheckCircle2,
    BarChart3,
    Timer,
    Minus,
    CalendarDays,
    Zap
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Helper to parse YYYY-MM-DD string to get start of month
function getStartOfMonth(dateStr: string): string {
    const [year, month] = dateStr.split('-')
    return `${year}-${month}-01`
}

// Helper to get all days between two date strings (inclusive)
function getDaysBetween(startStr: string, endStr: string): string[] {
    const days: string[] = []
    const [startYear, startMonth, startDay] = startStr.split('-').map(Number)
    const [endYear, endMonth, endDay] = endStr.split('-').map(Number)
    
    // Create dates without timezone conversion
    let current = new Date(Date.UTC(startYear, startMonth - 1, startDay))
    const end = new Date(Date.UTC(endYear, endMonth - 1, endDay))
    
    while (current <= end) {
        const year = current.getUTCFullYear()
        const month = String(current.getUTCMonth() + 1).padStart(2, '0')
        const day = String(current.getUTCDate()).padStart(2, '0')
        days.push(`${year}-${month}-${day}`)
        current.setUTCDate(current.getUTCDate() + 1)
    }
    return days
}

// Helper to check if a date string is a weekend
function isWeekendDate(dateStr: string): boolean {
    const [year, month, day] = dateStr.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    const dayOfWeek = date.getUTCDay()
    return dayOfWeek === 0 || dayOfWeek === 6
}

// Format month name from date string
function formatMonthYear(dateStr: string): string {
    const [year, month] = dateStr.split('-').map(Number)
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    return `${months[month - 1]} ${year}`
}

export function MyMonthlyStats() {
    const { serverDate } = useServerTime()
    // Use server date to determine today - no Date parsing
    const todayStr = serverDate || ''
    const monthStartStr = todayStr ? getStartOfMonth(todayStr) : ''

    // Fetch personal month-to-date summary - pass string dates directly
    const { days, totalWorkedHours: backendTotalWorkedHours, totalViolationHours, netViolationHours, isLoading, summary } = useAttendanceSummary(
        monthStartStr || undefined,
        todayStr || undefined
    )

    const stats = useMemo(() => {
        if (!days?.length || !todayStr) return null

        // Use worked_hours directly from backend (includes active session calculation)
        const totalWorkedHours = backendTotalWorkedHours

        // Calculate working days in month so far using string-based dates
        const daysInMonth = getDaysBetween(monthStartStr, todayStr)
        const workingDays = daysInMonth.filter(d => !isWeekendDate(d)).length
        const daysWorked = days.filter(d => d.worked_hours > 0).length

        // Days with violations - exclude today's in-progress status
        const daysWithViolations = days.filter(d => d.date !== todayStr && d.status === 'VIOLATION').length

        // Days OK (no violations)
        const daysOK = days.filter(d => d.status === 'OK').length

        // Leave days (server reports `NO_ATTENDANCE` and some endpoints may return `LEAVE`)
        const leaveDays = days.filter(d => d.status === 'NO_ATTENDANCE' || d.status === 'LEAVE').length

        // Expected hours - from backend aggregate (source of truth)
        const expectedHours = summary?.total_required_hours || 0
        const attendanceRate = expectedHours > 0 ? (totalWorkedHours / expectedHours) * 100 : 0

        // Average daily hours (worked days only)
        const avgDailyHours = daysWorked > 0 ? totalWorkedHours / daysWorked : 0

        // Streak calculation (consecutive OK days from today backwards)
        // Sort by date string (YYYY-MM-DD format sorts correctly)
        let streak = 0
        const sortedDays = [...days].sort((a, b) => b.date.localeCompare(a.date))
        for (const day of sortedDays) {
            if (day.status === 'OK' || (day.status === 'WEEKEND' && day.worked_hours > 0)) {
                streak++
            } else if (day.status !== 'WEEKEND' && day.status !== 'EXCEPTION_DAY') {
                break
            }
        }

        const totalViolationHoursExcludingToday = days.reduce((sum, d) => d.date === todayStr ? sum : sum + (d.violation_hours || 0), 0)

        return {
            monthName: formatMonthYear(todayStr),
            workingDays,
            daysWorked,
            totalWorkedHours,
            totalViolationHours: totalViolationHoursExcludingToday,
            netViolationHours,
            daysWithViolations,
            daysOK,
            leaveDays,
            expectedHours,
            attendanceRate,
            avgDailyHours,
            streak,
        }
    }, [days, monthStartStr, todayStr, backendTotalWorkedHours, totalViolationHours, netViolationHours, summary])

    const formatHours = (hours: number) => {
        const h = Math.floor(Math.abs(hours))
        const m = Math.round((Math.abs(hours) - h) * 60)
        const sign = hours < 0 ? '-' : ''
        return `${sign}${h}h ${m}m`
    }

    if (isLoading) {
        return (
            <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4 md:p-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[1, 2, 3, 4].map(i => (
                            <Skeleton key={i} className="h-24 rounded-xl" />
                        ))}
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (!stats) {
        return null
    }

    // Determine status
    const statusColor = stats.attendanceRate >= 90 ? 'emerald' :
        stats.attendanceRate >= 70 ? 'amber' : 'red'

    return (
        <Card className="border-slate-200 shadow-sm overflow-hidden">
            {/* Gradient Header */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-4 md:px-6 py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-white/10 backdrop-blur rounded-xl flex items-center justify-center">
                            <BarChart3 className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-white font-semibold text-lg">{stats.monthName} Summary</h3>
                            <p className="text-slate-400 text-sm">
                                {stats.daysWorked} of {stats.workingDays} working days
                            </p>
                        </div>
                    </div>
                    <Badge className={cn(
                        "text-white border-0 hidden sm:flex",
                        statusColor === 'emerald' && "bg-emerald-500/20",
                        statusColor === 'amber' && "bg-amber-500/20",
                        statusColor === 'red' && "bg-red-500/20",
                    )}>
                        {stats.attendanceRate >= 90 ? (
                            <><CheckCircle2 className="h-3 w-3 mr-1" /> On Track</>
                        ) : stats.attendanceRate >= 70 ? (
                            <><AlertTriangle className="h-3 w-3 mr-1" /> Needs Attention</>
                        ) : (
                            <><AlertTriangle className="h-3 w-3 mr-1" /> Behind</>
                        )}
                    </Badge>
                </div>
            </div>

            <CardContent className="p-4 md:p-6">
                {/* Main Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    {/* Total Hours Logged */}
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                        <div className="flex items-center justify-between mb-2">
                            <Clock className="h-5 w-5 text-blue-600" />
                            <Badge variant="outline" className="text-[10px] bg-white border-blue-200 text-blue-600">
                                MTD
                            </Badge>
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-blue-700">
                            {formatHours(stats.totalWorkedHours)}
                        </p>
                        <p className="text-xs text-blue-600 mt-1">Total Hours</p>
                    </div>

                    {/* Daily Average */}
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-100">
                        <div className="flex items-center justify-between mb-2">
                            <Timer className="h-5 w-5 text-emerald-600" />
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-emerald-700">
                            {formatHours(stats.avgDailyHours)}
                        </p>
                        <p className="text-xs text-emerald-600 mt-1">Daily Average</p>
                    </div>

                    {/* Net Balance */}
                    <div className={cn(
                        "rounded-xl p-4 border",
                        stats.netViolationHours > 0
                            ? "bg-gradient-to-br from-red-50 to-rose-50 border-red-100"
                            : stats.netViolationHours < 0
                                ? "bg-gradient-to-br from-emerald-50 to-green-50 border-emerald-100"
                                : "bg-gradient-to-br from-slate-50 to-slate-100 border-slate-100"
                    )}>
                        <div className="flex items-center justify-between mb-2">
                            {stats.netViolationHours > 0 ? (
                                <TrendingDown className="h-5 w-5 text-red-600" />
                            ) : stats.netViolationHours < 0 ? (
                                <TrendingUp className="h-5 w-5 text-emerald-600" />
                            ) : (
                                <Minus className="h-5 w-5 text-slate-400" />
                            )}
                            {stats.netViolationHours < 0 && (
                                <Badge className="bg-emerald-100 text-emerald-600 text-[10px] border-0">
                                    Credit
                                </Badge>
                            )}
                        </div>
                        <p className={cn(
                            "text-2xl md:text-3xl font-bold",
                            stats.netViolationHours > 0 ? "text-red-700" :
                                stats.netViolationHours < 0 ? "text-emerald-700" : "text-slate-500"
                        )}>
                            {formatHours(stats.netViolationHours)}
                        </p>
                        <p className={cn(
                            "text-xs mt-1",
                            stats.netViolationHours > 0 ? "text-red-600" :
                                stats.netViolationHours < 0 ? "text-emerald-600" : "text-slate-500"
                        )}>
                            Net Balance
                        </p>
                    </div>

                    {/* Attendance Rate */}
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-100">
                        <div className="flex items-center justify-between mb-2">
                            <Target className="h-5 w-5 text-amber-600" />
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-amber-700">
                            {stats.attendanceRate.toFixed(0)}%
                        </p>
                        <p className="text-xs text-amber-600 mt-1">Completion</p>
                    </div>
                </div>

                {/* Secondary Stats Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-4">
                    {/* OK Days */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="h-10 w-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.daysOK}</p>
                            <p className="text-xs text-slate-500">Perfect Days</p>
                        </div>
                    </div>

                    {/* Violation Days */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                            stats.daysWithViolations > 0 ? "bg-red-100" : "bg-slate-100"
                        )}>
                            <AlertTriangle className={cn(
                                "h-5 w-5",
                                stats.daysWithViolations > 0 ? "text-red-600" : "text-slate-400"
                            )} />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.daysWithViolations}</p>
                            <p className="text-xs text-slate-500">Violation Days</p>
                        </div>
                    </div>

                    {/* Leave Days */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="h-10 w-10 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <CalendarDays className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.leaveDays}</p>
                            <p className="text-xs text-slate-500">Leave Days</p>
                        </div>
                    </div>

                    {/* Streak */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                            stats.streak >= 5 ? "bg-amber-100" : "bg-slate-100"
                        )}>
                            <Zap className={cn(
                                "h-5 w-5",
                                stats.streak >= 5 ? "text-amber-600" : "text-slate-400"
                            )} />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.streak}</p>
                            <p className="text-xs text-slate-500">Day Streak</p>
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700">
                            Monthly Progress (Target: {formatHours(stats.expectedHours)})
                        </span>
                        <span className={cn(
                            "text-sm font-semibold",
                            stats.attendanceRate >= 90 ? "text-emerald-600" :
                                stats.attendanceRate >= 70 ? "text-amber-600" : "text-red-600"
                        )}>
                            {stats.attendanceRate.toFixed(1)}%
                        </span>
                    </div>
                    <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div
                            className={cn(
                                "h-full rounded-full transition-all duration-500",
                                stats.attendanceRate >= 90 ? "bg-gradient-to-r from-emerald-500 to-emerald-400" :
                                    stats.attendanceRate >= 70 ? "bg-gradient-to-r from-amber-500 to-amber-400" :
                                        "bg-gradient-to-r from-red-500 to-red-400"
                            )}
                            style={{ width: `${Math.min(stats.attendanceRate, 100)}%` }}
                        />
                    </div>
                    <div className="flex justify-between mt-2 text-xs text-slate-500">
                        <span>Logged: {formatHours(stats.totalWorkedHours)}</span>
                        <span>Target: {formatHours(stats.expectedHours)}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
