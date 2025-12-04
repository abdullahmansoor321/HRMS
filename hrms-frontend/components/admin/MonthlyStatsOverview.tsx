'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useAllEmployeesSummary } from '@/hooks/useAllEmployeesSummary'
import {
    startOfMonth,
    endOfMonth,
    startOfWeek,
    format,
    differenceInBusinessDays,
    eachDayOfInterval,
    isWeekend
} from 'date-fns'
import {
    TrendingUp,
    TrendingDown,
    Clock,
    AlertTriangle,
    Calendar,
    Users,
    CalendarDays,
    Target,
    Award,
    XCircle,
    CheckCircle2,
    BarChart3,
    Timer,
    Minus
} from 'lucide-react'
import { cn } from '@/lib/utils'

export function MonthlyStatsOverview() {
    const today = new Date()
    const monthStart = startOfMonth(today)
    const monthEnd = endOfMonth(today)
    const weekStart = startOfWeek(today, { weekStartsOn: 1 })

    // Fetch month-to-date summary
    const { summaries, isLoading } = useAllEmployeesSummary(monthStart, today)

    // Fetch this week summary for comparison
    const { summaries: weekSummaries, isLoading: weekLoading } = useAllEmployeesSummary(weekStart, today)

    const stats = useMemo(() => {
        if (!summaries?.length) return null

        // Calculate working days in month so far
        const daysInMonth = eachDayOfInterval({ start: monthStart, end: today })
        const workingDays = daysInMonth.filter(d => !isWeekend(d)).length

        // Aggregate stats
        const totalEmployees = summaries.length
        const totalWorkedHours = summaries.reduce((acc, s) => acc + s.total_worked_hours, 0)
        const totalViolationHours = summaries.reduce((acc, s) => acc + s.total_violation_hours, 0)
        const totalLeaveDays = summaries.reduce((acc, s) => acc + s.leave_days, 0)

        // Average per employee
        const avgWorkedHours = totalEmployees > 0 ? totalWorkedHours / totalEmployees : 0
        const avgViolationHours = totalEmployees > 0 ? totalViolationHours / totalEmployees : 0

        // Employees with violations
        const employeesWithViolations = summaries.filter(s => s.total_violation_hours > 0).length
        const violationRate = totalEmployees > 0 ? (employeesWithViolations / totalEmployees) * 100 : 0

        // Perfect attendance (no violations)
        const perfectAttendance = summaries.filter(s =>
            s.total_violation_hours === 0 && s.total_worked_hours > 0
        ).length

        // Expected hours (8 hours per working day per employee)
        const expectedHoursPerEmployee = workingDays * 8
        const totalExpectedHours = expectedHoursPerEmployee * totalEmployees
        const attendanceRate = totalExpectedHours > 0 ? (totalWorkedHours / totalExpectedHours) * 100 : 0

        return {
            monthName: format(today, 'MMMM yyyy'),
            workingDays,
            totalEmployees,
            totalWorkedHours,
            totalViolationHours,
            totalLeaveDays,
            avgWorkedHours,
            avgViolationHours,
            employeesWithViolations,
            violationRate,
            perfectAttendance,
            attendanceRate,
            expectedHoursPerEmployee,
        }
    }, [summaries, monthStart, today])

    const weekStats = useMemo(() => {
        if (!weekSummaries?.length) return null

        const totalEmployees = weekSummaries.length
        const totalWorkedHours = weekSummaries.reduce((acc, s) => acc + s.total_worked_hours, 0)
        const totalViolationHours = weekSummaries.reduce((acc, s) => acc + s.total_violation_hours, 0)
        const avgWorkedHours = totalEmployees > 0 ? totalWorkedHours / totalEmployees : 0

        return {
            avgWorkedHours,
            totalViolationHours,
        }
    }, [weekSummaries])

    const formatHours = (hours: number) => {
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    if (isLoading || weekLoading) {
        return (
            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-2">
                    <Skeleton className="h-6 w-48" />
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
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

    // Determine trends (compare week vs month average scaled)
    const weekDays = eachDayOfInterval({ start: weekStart, end: today }).filter(d => !isWeekend(d)).length || 1
    const scaledWeekHours = weekStats?.avgWorkedHours || 0
    const scaledMonthHours = stats.avgWorkedHours / (stats.workingDays || 1) * weekDays
    const hoursTrend = scaledWeekHours > scaledMonthHours ? 'up' : scaledWeekHours < scaledMonthHours ? 'down' : 'same'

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
                            <h3 className="text-white font-semibold text-lg">{stats.monthName} Overview</h3>
                            <p className="text-slate-400 text-sm">
                                {stats.workingDays} working days • {stats.totalEmployees} employees
                            </p>
                        </div>
                    </div>
                    <Badge className="bg-white/10 text-white border-0 hidden sm:flex">
                        <Calendar className="h-3 w-3 mr-1" />
                        Month-to-Date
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
                            {hoursTrend === 'up' && <TrendingUp className="h-4 w-4 text-emerald-500" />}
                            {hoursTrend === 'down' && <TrendingDown className="h-4 w-4 text-red-500" />}
                            {hoursTrend === 'same' && <Minus className="h-4 w-4 text-slate-400" />}
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-blue-700">
                            {formatHours(stats.totalWorkedHours)}
                        </p>
                        <p className="text-xs text-blue-600 mt-1">Total Hours Logged</p>
                    </div>

                    {/* Average Per Employee */}
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-100">
                        <div className="flex items-center justify-between mb-2">
                            <Timer className="h-5 w-5 text-emerald-600" />
                            <Badge variant="outline" className="text-[10px] bg-white border-emerald-200 text-emerald-600">
                                /person
                            </Badge>
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-emerald-700">
                            {formatHours(stats.avgWorkedHours)}
                        </p>
                        <p className="text-xs text-emerald-600 mt-1">Avg Hours/Employee</p>
                    </div>

                    {/* Violation Hours */}
                    <div className={cn(
                        "rounded-xl p-4 border",
                        stats.totalViolationHours > 0
                            ? "bg-gradient-to-br from-red-50 to-rose-50 border-red-100"
                            : "bg-gradient-to-br from-slate-50 to-slate-100 border-slate-100"
                    )}>
                        <div className="flex items-center justify-between mb-2">
                            <AlertTriangle className={cn(
                                "h-5 w-5",
                                stats.totalViolationHours > 0 ? "text-red-600" : "text-slate-400"
                            )} />
                            {stats.employeesWithViolations > 0 && (
                                <Badge variant="destructive" className="text-[10px]">
                                    {stats.employeesWithViolations}
                                </Badge>
                            )}
                        </div>
                        <p className={cn(
                            "text-2xl md:text-3xl font-bold",
                            stats.totalViolationHours > 0 ? "text-red-700" : "text-slate-500"
                        )}>
                            {formatHours(stats.totalViolationHours)}
                        </p>
                        <p className={cn(
                            "text-xs mt-1",
                            stats.totalViolationHours > 0 ? "text-red-600" : "text-slate-500"
                        )}>
                            Total Violation Hours
                        </p>
                    </div>

                    {/* Attendance Rate */}
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-100">
                        <div className="flex items-center justify-between mb-2">
                            <Target className="h-5 w-5 text-amber-600" />
                        </div>
                        <p className="text-2xl md:text-3xl font-bold text-amber-700">
                            {stats.attendanceRate.toFixed(1)}%
                        </p>
                        <p className="text-xs text-amber-600 mt-1">Attendance Rate</p>
                    </div>
                </div>

                {/* Secondary Stats Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-4">
                    {/* Perfect Attendance */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="h-10 w-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Award className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.perfectAttendance}</p>
                            <p className="text-xs text-slate-500">Perfect Attendance</p>
                        </div>
                    </div>

                    {/* Employees with Violations */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                            stats.employeesWithViolations > 0 ? "bg-red-100" : "bg-slate-100"
                        )}>
                            <XCircle className={cn(
                                "h-5 w-5",
                                stats.employeesWithViolations > 0 ? "text-red-600" : "text-slate-400"
                            )} />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.employeesWithViolations}</p>
                            <p className="text-xs text-slate-500">With Violations</p>
                        </div>
                    </div>

                    {/* Leave Days */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="h-10 w-10 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <CalendarDays className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.totalLeaveDays}</p>
                            <p className="text-xs text-slate-500">Total Leave Days</p>
                        </div>
                    </div>

                    {/* Violation Rate */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                            stats.violationRate > 20 ? "bg-red-100" : stats.violationRate > 0 ? "bg-amber-100" : "bg-emerald-100"
                        )}>
                            <Users className={cn(
                                "h-5 w-5",
                                stats.violationRate > 20 ? "text-red-600" : stats.violationRate > 0 ? "text-amber-600" : "text-emerald-600"
                            )} />
                        </div>
                        <div>
                            <p className="text-xl font-bold text-slate-900">{stats.violationRate.toFixed(0)}%</p>
                            <p className="text-xs text-slate-500">Violation Rate</p>
                        </div>
                    </div>
                </div>

                {/* Progress Bar for Expected vs Actual */}
                <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700">
                            Hours Progress (Expected: {formatHours(stats.expectedHoursPerEmployee * stats.totalEmployees)})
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
                        <span>Target: {formatHours(stats.expectedHoursPerEmployee * stats.totalEmployees)}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
