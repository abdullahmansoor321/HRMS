'use client'

import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useAttendanceSummary } from '@/hooks/useAttendanceSummary'
import { useServerTime } from '@/hooks/useServerTime'
import {
    Clock,
    AlertTriangle,
    Target,
    CheckCircle2,
    BarChart3,
    Timer,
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
    const current = new Date(Date.UTC(startYear, startMonth - 1, startDay))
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

export function useMonthlyAttendance(day?: string) {
    const { serverDate } = useServerTime()
    // Use server date to determine today - no Date parsing
    const todayStr = day ?? serverDate ?? ''
    const monthStartStr = todayStr ? getStartOfMonth(todayStr) : ''

    // Get yesterday's date (day before today)
    function getYesterdayStr(dateStr: string): string {
        const [year, month, day] = dateStr.split('-').map(Number)
        const date = new Date(Date.UTC(year, month - 1, day))
        date.setUTCDate(date.getUTCDate() - 1)
        const y = date.getUTCFullYear()
        const m = String(date.getUTCMonth() + 1).padStart(2, '0')
        const d = String(date.getUTCDate()).padStart(2, '0')
        return `${y}-${m}-${d}`
    }

    const yesterdayStr = todayStr ? getYesterdayStr(todayStr) : ''

    // Fetch personal month-to-date summary - use yesterday as end date
    const { days, totalWorkedHours: backendTotalWorkedHours, totalViolationHours, netViolationHours, isLoading, summary, error, refetch } = useAttendanceSummary(
        monthStartStr || undefined,
        yesterdayStr || undefined
    )

    const stats = useMemo(() => {
        if (!days?.length || !todayStr) return null

        // Use worked_hours directly from backend (includes active session calculation)
        const totalWorkedHours = backendTotalWorkedHours

        // Calculate completed working days in month through yesterday (matching summary-aggregate bounds)
        const daysInMonth = yesterdayStr >= monthStartStr ? getDaysBetween(monthStartStr, yesterdayStr) : []
        const workingDays = daysInMonth.filter(d => !isWeekendDate(d)).length
        const daysWorked = days.filter(d => d.worked_hours > 0).length

        // Days with violations
        const daysWithViolations = days.filter(d => d.status === 'VIOLATION').length

        // Days OK (no violations)
        const daysOK = days.filter(d => d.status === 'OK').length

        // Leave days (server reports `NO_ATTENDANCE` and some endpoints may return `LEAVE`)
        const leaveDays = days.filter(d => d.status === 'NO_ATTENDANCE' || d.status === 'LEAVE').length

        // Expected hours - from backend aggregate (source of truth)
        const expectedHours = summary?.total_required_hours || 0
        const attendanceRate = expectedHours > 0 ? (totalWorkedHours / expectedHours) * 100 : 0

        // Average daily hours (worked days only)
        const avgDailyHours = daysWorked > 0 ? totalWorkedHours / daysWorked : 0

        // Streak calculation (consecutive OK days from last backwards)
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

        return {
            monthName: formatMonthYear(todayStr),
            workingDays,
            daysWorked,
            totalWorkedHours,
            totalViolationHours,
            netViolationHours,
            daysWithViolations,
            daysOK,
            leaveDays,
            expectedHours,
            attendanceRate,
            avgDailyHours,
            streak,
        }
    }, [days, monthStartStr, todayStr, yesterdayStr, backendTotalWorkedHours, totalViolationHours, netViolationHours, summary])

    return { stats, isLoading, error, refetch, yesterdayStr }
}

export function MyMonthlyStats() {
    const { stats, isLoading } = useMonthlyAttendance()
    const formatHours = (hours: number) => {
        const h = Math.floor(Math.abs(hours))
        const m = Math.round((Math.abs(hours) - h) * 60)
        const sign = hours < 0 ? '-' : ''
        return `${sign}${h}h ${m}m`
    }

    if (isLoading) {
        return (
            <Card className="glass-card border-border/50">
                <CardContent className="p-4 md:p-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[1, 2, 3, 4].map(i => (
                            <Skeleton key={i} className="h-24 rounded-xl bg-muted/50" />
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
        <Card className="glass-card border-border/50 overflow-hidden">
            {/* Gradient Header */}
            <div className="bg-gradient-to-r from-primary/20 via-blue-500/20 to-primary/20 px-4 md:px-6 py-4 border-b border-border/50">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-primary/20 backdrop-blur rounded-xl flex items-center justify-center">
                            <BarChart3 className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h3 className="text-foreground font-semibold text-lg">{stats.monthName} Summary</h3>
                            <p className="text-muted-foreground text-sm">
                                {stats.daysWorked} of {stats.workingDays} working days
                            </p>
                        </div>
                    </div>
                    <Badge className={cn(
                        "border-0 hidden sm:flex",
                        statusColor === 'emerald' && "bg-emerald-500/20 text-emerald-400",
                        statusColor === 'amber' && "bg-amber-500/20 text-amber-400",
                        statusColor === 'red' && "bg-red-500/20 text-red-400",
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
                    <div className="rounded-xl p-4 bg-pattern-blue">
                        <div className="flex items-center justify-between mb-2">
                            <Clock className="h-5 w-5 text-blue-400" />
                            <Badge variant="outline" className="text-[10px] bg-blue-500/20 border-blue-500/30 text-blue-400">
                                MTD
                            </Badge>
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-blue-400 tracking-tight">
                            {formatHours(stats.totalWorkedHours)}
                        </p>
                        <p className="text-xs text-blue-400/70 mt-1 font-medium uppercase tracking-wide">Total Worked Hours</p>
                    </div>

                    {/* Daily Average */}
                    <div className="rounded-xl p-4 bg-pattern-green">
                        <div className="flex items-center justify-between mb-2">
                            <Timer className="h-5 w-5 text-emerald-400" />
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-emerald-400 tracking-tight">
                            {formatHours(stats.avgDailyHours)}
                        </p>
                        <p className="text-xs text-emerald-400/70 mt-1 font-medium uppercase tracking-wide">Daily Average</p>
                    </div>

                    {/* Required Hours */}
                    <div className="rounded-xl p-4 bg-pattern-blue">
                        <div className="flex items-center justify-between mb-2">
                            <Target className="h-5 w-5 text-sky-400" />
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-sky-400 tracking-tight">
                            {formatHours(stats.expectedHours)}
                        </p>
                        <p className="text-xs text-sky-400/70 mt-1 font-medium uppercase tracking-wide">Required Hours</p>
                    </div>

                    {/* Attendance Rate */}
                    <div className="rounded-xl p-4 bg-pattern-amber">
                        <div className="flex items-center justify-between mb-2">
                            <Target className="h-5 w-5 text-amber-400" />
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-amber-400 tracking-tight">
                            {stats.attendanceRate.toFixed(0)}%
                        </p>
                        <p className="text-xs text-amber-400/70 mt-1 font-medium uppercase tracking-wide">Completion</p>
                    </div>
                </div>

                {/* Secondary Stats Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-4">
                    {/* OK Days */}
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl border border-border/50">
                        <div className="h-10 w-10 bg-emerald-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-foreground tracking-tight">{stats.daysOK}</p>
                            <p className="text-xs text-muted-foreground font-medium">Perfect Days</p>
                        </div>
                    </div>

                    {/* Violation Days */}
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl border border-border/50">
                        <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                            stats.daysWithViolations > 0 ? "bg-red-500/20" : "bg-muted"
                        )}>
                            <AlertTriangle className={cn(
                                "h-5 w-5",
                                stats.daysWithViolations > 0 ? "text-red-400" : "text-muted-foreground"
                            )} />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-foreground">{stats.daysWithViolations}</p>
                            <p className="text-xs text-muted-foreground">Violation Days</p>
                        </div>
                    </div>

                    {/* Leave Days */}
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl border border-border/50">
                        <div className="h-10 w-10 bg-violet-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                            <CalendarDays className="h-5 w-5 text-violet-400" />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-foreground">{stats.leaveDays}</p>
                            <p className="text-xs text-muted-foreground">Leave Days</p>
                        </div>
                    </div>

                    {/* Streak */}
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl border border-border/50">
                        <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                            stats.streak >= 5 ? "bg-amber-500/20" : "bg-muted"
                        )}>
                            <Zap className={cn(
                                "h-5 w-5",
                                stats.streak >= 5 ? "text-amber-400" : "text-muted-foreground"
                            )} />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-foreground">{stats.streak}</p>
                            <p className="text-xs text-muted-foreground">Day Streak</p>
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 p-4 bg-muted/50 rounded-xl border border-border/50">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-foreground">
                            Monthly Progress (Target: {formatHours(stats.expectedHours)})
                        </span>
                        <span className={cn(
                            "text-sm font-semibold",
                            stats.attendanceRate >= 90 ? "text-emerald-400" :
                                stats.attendanceRate >= 70 ? "text-amber-400" : "text-red-400"
                        )}>
                            {stats.attendanceRate.toFixed(1)}%
                        </span>
                    </div>
                    <div className="h-3 bg-muted rounded-full overflow-hidden">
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
                    <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                        <span>Logged: {formatHours(stats.totalWorkedHours)}</span>
                        <span>Target: {formatHours(stats.expectedHours)}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
