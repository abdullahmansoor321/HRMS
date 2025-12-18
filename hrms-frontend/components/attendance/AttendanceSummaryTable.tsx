'use client'

import React, { useState, useEffect } from 'react'
import { useAttendanceSummary, type DailySummaryItem } from '@/hooks/useAttendanceSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format, startOfWeek, parseISO, differenceInSeconds } from 'date-fns'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn, parsePKT, getPKTNow, toPKT } from '@/lib/utils'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { DateRangePicker } from '@/components/ui/date-range-picker'

interface AttendanceSummaryTableProps {
    employeeId?: number
}

export function AttendanceSummaryTable({ employeeId }: AttendanceSummaryTableProps) {
    // Default to current week starting from Monday
    const [startDate, setStartDate] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }))
    const [endDate, setEndDate] = useState<Date>(new Date())
    const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set())

    const {
        days,
        totalWorkedHours,
        totalViolationHours,
        totalLeaves,
        netViolationHours,
        isLoading,
        refetch
    } = useAttendanceSummary(startDate, endDate, employeeId)

    const toggleExpanded = (date: string) => {
        setExpandedDates(prev => {
            const newSet = new Set(prev)
            if (newSet.has(date)) {
                newSet.delete(date)
            } else {
                newSet.add(date)
            }
            return newSet
        })
    }

    const formatTime = (timestamp: string | null) => {
        if (!timestamp) return '-'
        return format(toPKT(timestamp), 'h:mm a')
    }

    const formatHours = (hours: number) => {
        if (hours === 0) return '0:00'
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}:${m.toString().padStart(2, '0')}`
    }
    const todayStr = format(getPKTNow(), 'yyyy-MM-dd')
    const [now, setNow] = useState<Date>(() => new Date())
    useEffect(() => {
        const handle = setInterval(() => setNow(new Date()), 15 * 1000)
        return () => clearInterval(handle)
    }, [])

    const getStatusLabel = (item: DailySummaryItem) => {
        switch (item.status) {
            case 'OK':
                return 'Present'
            case 'VIOLATION':
                return 'Violation'
            case 'NO_ATTENDANCE':
                // Frontend shows NO_ATTENDANCE as Leave (no check-in/check-out found)
                return 'Leave'
            case 'LEAVE':
                // Approved leave
                return 'Leave'
            case 'WEEKEND':
                // Show "Weekend Work" if employee worked on weekend
                if (item.worked_hours > 0) {
                    return 'Weekend Worked'
                }
                return 'Weekend'
            case 'EXCEPTION_DAY':
                // Show "Worked on HOLIDAY" if employee worked on exception day
                if (item.worked_hours > 0) {
                    return `Worked on ${item.exception_type || 'Holiday'}`
                }
                return item.exception_type || 'Holiday'
            default:
                return ''
        }
    }

    const getStatusBadge = (item: DailySummaryItem) => {
        const label = getStatusLabel(item)
        switch (item.status) {
            case 'OK':
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">{label}</Badge>
            case 'VIOLATION':
                return <Badge variant="destructive">{label}{item.violation_hours > 0 ? ` (-${formatHours(item.violation_hours)})` : ''}</Badge>
            case 'NO_ATTENDANCE':
                // NO_ATTENDANCE is displayed as Leave (secondary badge)
                return <Badge variant="secondary">{label}</Badge>
            case 'LEAVE':
                // Approved leave - yellow/warm badge
                return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">{label}</Badge>
            case 'WEEKEND':
                // Blue badge for worked on weekend (compensatory hours)
                if (item.worked_hours > 0) {
                    return (
                        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                            {label}
                        </Badge>
                    )
                }
                return (
                    <Badge variant="secondary">
                        {label}
                    </Badge>
                )
            case 'EXCEPTION_DAY':
                // Blue badge for worked on exception day (compensatory hours)
                if (item.worked_hours > 0) {
                    return (
                        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                            {label}
                        </Badge>
                    )
                }
                return (
                    <Badge variant="secondary">
                        {label}
                    </Badge>
                )
            default:
                return null
        }
    }

    const handleApply = () => {
        refetch()
    }

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Attendance Summary</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-64 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <CardTitle>Attendance Summary</CardTitle>
                    <DateRangePicker
                        startDate={startDate}
                        endDate={endDate}
                        onStartDateChange={setStartDate}
                        onEndDateChange={setEndDate}
                        onApply={handleApply}
                        autoApply={true}
                    />
                </div>
            </CardHeader>
            <CardContent>
                {/* Enhanced Summary Stats - Hours Logged, Required, Violations, Leaves */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {/* Total Worked Hours */}
                    <div className="p-4 rounded-lg border border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-green-700 dark:text-green-300 uppercase tracking-wider">Hours Logged</p>
                                <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-2">
                                    {formatHours(totalWorkedHours + days.reduce((acc, d) => {
                                        if (d.date !== todayStr) return acc
                                        const openExtra = (d.sessions || []).reduce((sub, s) => sub + ((s.check_out ? 0 : ((differenceInSeconds(now, parsePKT(s.check_in)) / 3600)))), 0)
                                        return acc + openExtra
                                    }, 0))}
                                </p>
                            </div>
                            <div className="text-3xl text-green-200 dark:text-green-900">📊</div>
                        </div>
                        <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                            {(() => {
                                // Calculate compensation hours: overworked on regular days + weekend/holiday work
                                const overworkedHours = days.reduce((acc, d) => {
                                    // Skip today (still in progress), weekends, exception days
                                    if (d.date === todayStr) return acc
                                    if (d.status === 'WEEKEND' || d.status === 'EXCEPTION_DAY') {
                                        // All worked hours on weekends/holidays count as compensation
                                        return acc + d.worked_hours
                                    }
                                    // For regular days, count hours worked beyond required
                                    if (d.status === 'OK' && d.worked_hours > d.effective_required_hours) {
                                        return acc + (d.worked_hours - d.effective_required_hours)
                                    }
                                    return acc
                                }, 0)
                                return overworkedHours > 0
                                    ? `+${formatHours(overworkedHours)} compensation`
                                    : `${days.length} ${days.length === 1 ? 'day' : 'days'} tracked`
                            })()}
                        </p>
                    </div>

                    {/* Total Required Hours */}
                    <div className="p-4 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wider">Required</p>
                                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                                    {formatHours(days.reduce((acc, d) => acc + d.effective_required_hours, 0))}
                                </p>
                            </div>
                            <div className="text-3xl text-blue-200 dark:text-blue-900">📋</div>
                        </div>
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                            Avg {formatHours(days.length > 0 ? (days.reduce((acc, d) => acc + d.effective_required_hours, 0) / days.length) : 0)}/day
                        </p>
                    </div>

                    {/* Violations */}
                    <div className="p-4 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-amber-700 dark:text-amber-300 uppercase tracking-wider">Violations</p>
                                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-2">
                                    {(() => {
                                        const violationDays = days.filter(d => d.date !== todayStr && d.status === 'VIOLATION').length
                                        return violationDays === 0 ? '—' : violationDays
                                    })()}
                                </p>
                            </div>
                            <div className="text-3xl text-amber-200 dark:text-amber-900">⚠️</div>
                        </div>
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                            {(() => {
                                const totalViolationHrs = days.reduce((sum, d) => (d.date === todayStr ? sum : sum + (d.violation_hours || 0)), 0)
                                return totalViolationHrs > 0 ? `${formatHours(totalViolationHrs)} deficit` : 'All compliant'
                            })()}
                        </p>
                    </div>

                    {/* Leaves */}
                    <div className="p-4 rounded-lg border border-purple-200 bg-purple-50 dark:bg-purple-950 dark:border-purple-800">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wider">Leaves</p>
                                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-2">
                                    {totalLeaves === 0 ? '—' : totalLeaves}
                                </p>
                            </div>
                            <div className="text-3xl text-purple-200 dark:text-purple-900">🏖️</div>
                        </div>
                        <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                            {(() => {
                                const workingDays = days.filter(d => d.status !== 'WEEKEND' && d.status !== 'EXCEPTION_DAY').length
                                return totalLeaves > 0
                                    ? `${workingDays - Math.ceil(totalLeaves)} working days`
                                    : `${days.filter(d => d.status === 'OK').length} compliant days`
                            })()}
                        </p>
                    </div>
                </div>

                {/* Attendance Table */}
                {days.length === 0 ? (
                    <div className="text-center py-8">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <p className="mt-2 text-sm text-gray-500">No attendance records found</p>
                        <p className="text-xs text-gray-400">Select a different date range</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>In</TableHead>
                                    <TableHead>Out</TableHead>
                                    <TableHead className="text-right">Worked Hours</TableHead>
                                    <TableHead className="text-right">Req Hours</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {days.map((day) => {
                                    const statusLabel = getStatusLabel(day)
                                    const isToday = day.date === todayStr
                                    // For multi-session days, show first check-in and last check-out
                                    // Show backend times consistently
                                    const displayIn = day.sessions && day.sessions.length > 0
                                        ? formatTime(day.sessions[0].check_in)
                                        : formatTime(day.first_check_in)
                                    const displayOut = day.sessions && day.sessions.length > 0
                                        ? formatTime(day.sessions[day.sessions.length - 1].check_out)
                                        : formatTime(day.last_check_out)
                                    const sessionCount = day.sessions?.length || 0
                                    const isExpanded = expandedDates.has(day.date)
                                    const isTodayRow = day.date === todayStr
                                    const openExtraForDay = (day.sessions || []).reduce((acc, s) => acc + (s.check_out ? 0 : ((differenceInSeconds(now, parsePKT(s.check_in)) / 3600))), 0)
                                    const liveWorkedForDay = day.worked_hours + openExtraForDay
                                    const hasMultipleSessions = sessionCount > 1

                                    return (
                                        <React.Fragment key={day.date}>
                                            <TableRow
                                                className={`
                                            ${day.status === 'VIOLATION' && !isToday
                                                        ? 'bg-red-50 hover:bg-red-100'
                                                        : day.status === 'NO_ATTENDANCE'
                                                            ? 'bg-yellow-50 hover:bg-yellow-100'
                                                            : day.status === 'EXCEPTION_DAY'
                                                                ? 'bg-blue-50 hover:bg-blue-100'
                                                                : day.status === 'WEEKEND'
                                                                    ? 'bg-gray-50 hover:bg-gray-100'
                                                                    : ''}
                                            ${hasMultipleSessions ? 'cursor-pointer' : ''}
                                        `}
                                                onClick={hasMultipleSessions ? () => toggleExpanded(day.date) : undefined}
                                            >
                                                <TableCell className="font-medium whitespace-nowrap">
                                                    <div className="flex items-center gap-1">
                                                        {hasMultipleSessions && (
                                                            isExpanded ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />
                                                        )}
                                                        {format(new Date(day.date), 'dd-MMM')}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {(day.status === 'NO_ATTENDANCE' || (day.status === 'WEEKEND' && !day.first_check_in) || (day.status === 'EXCEPTION_DAY' && !day.first_check_in)) ? (
                                                        <span className="text-muted-foreground">-</span>
                                                    ) : (
                                                        <span>{displayIn}</span>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    {(day.status === 'NO_ATTENDANCE' || (day.status === 'WEEKEND' && !day.first_check_in) || (day.status === 'EXCEPTION_DAY' && !day.first_check_in)) ? (
                                                        <span className="text-muted-foreground">-</span>
                                                    ) : (
                                                        <div className="flex items-center gap-1">
                                                            <span>{displayOut}</span>
                                                            {sessionCount > 1 && (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="text-xs px-1.5 py-0 h-5 cursor-pointer hover:bg-gray-100"
                                                                >
                                                                    {sessionCount} sessions
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <span className={`font-medium ${day.status === 'VIOLATION' ? 'text-red-600' : (day.status === 'WEEKEND' || day.status === 'EXCEPTION_DAY') && day.worked_hours > 0 ? 'text-blue-600' : ''}`}>
                                                        {day.status === 'NO_ATTENDANCE' || (day.status === 'WEEKEND' && day.worked_hours === 0) || (day.status === 'EXCEPTION_DAY' && day.worked_hours === 0) ? '0:00' : formatHours(isTodayRow ? liveWorkedForDay : day.worked_hours)}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-right text-muted-foreground">
                                                    {day.status === 'WEEKEND' || day.status === 'EXCEPTION_DAY' || day.status === 'LEAVE' ? '-' : (() => {
                                                        const eff = day.effective_required_hours ?? 0
                                                        const base = day.base_required_hours ?? 0
                                                        const required = eff > 0 ? eff : base
                                                        return formatHours(required)
                                                    })()}
                                                </TableCell>
                                                <TableCell>
                                                    {day.status === 'LEAVE' ? (
                                                        <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100" title="Approved Leave">Leave</Badge>
                                                    ) : day.status === 'NO_ATTENDANCE' ? (
                                                        <Badge variant="secondary" title="No check-in/check-out found - counted as Leave">Leave</Badge>
                                                    ) : day.status === 'WEEKEND' ? (
                                                        day.worked_hours > 0 ? (
                                                            <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100" title="Worked on a weekend (compensatory hours)">Weekend Worked</Badge>
                                                        ) : (
                                                            <Badge variant="secondary" title="Weekend: No work recorded">Weekend</Badge>
                                                        )
                                                    ) : day.status === 'EXCEPTION_DAY' ? (
                                                        day.worked_hours > 0 ? (
                                                            <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100" title={`Worked on ${day.exception_type || 'Holiday'} (compensatory)`}>Worked on {day.exception_type || 'Holiday'}</Badge>
                                                        ) : (
                                                            <Badge variant="secondary" title={`${day.exception_type || 'Holiday'}: No work recorded`}>{day.exception_type || 'Holiday'}</Badge>
                                                        )
                                                    ) : day.status === 'VIOLATION' ? (
                                                        isToday ? (
                                                            <Badge variant="outline" className="text-xs" title={`Violation (pending for today)`}>
                                                                Pending
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="destructive" className="text-xs" title={`Violation: ${formatHours(day.violation_hours)} shortfall`}>
                                                                Violation {day.violation_hours > 0 ? `(-${formatHours(day.violation_hours)})` : ''}
                                                            </Badge>
                                                        )
                                                    ) : (
                                                        <Badge className="bg-green-100 text-green-700 hover:bg-green-100" title="Present: No violations recorded">Present</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                            {/* Expanded sessions row */}
                                            {isExpanded && hasMultipleSessions && day.sessions && (
                                                <TableRow key={`${day.date}-sessions`} className="bg-gray-50">
                                                    <TableCell colSpan={6} className="py-2 px-4">
                                                        <div className="ml-6 space-y-1">
                                                            <p className="text-xs font-medium text-gray-500 mb-2">Session Details:</p>
                                                            {day.sessions.map((session, idx) => {
                                                                let sessionDuration = session.check_in && session.check_out
                                                                    ? (parsePKT(session.check_out).getTime() - parsePKT(session.check_in).getTime()) / (1000 * 60 * 60)
                                                                    : (session.check_in ? (differenceInSeconds(now, parsePKT(session.check_in)) / 3600) : 0)

                                                                // Ensure non-negative duration
                                                                sessionDuration = Math.max(0, sessionDuration)
                                                                return (
                                                                    <div key={idx} className={`flex items-center gap-4 text-sm py-1 px-3 bg-white rounded border ${session.is_orphan ? 'border-orange-300 bg-orange-50' : ''}`}>
                                                                        <span className="text-gray-500 font-medium w-20">Session {idx + 1}</span>
                                                                        <span className="text-green-600">In: {formatTime(session.check_in)}</span>
                                                                        {session.is_orphan ? (
                                                                            <span className="text-orange-600 font-medium">Out: Missing</span>
                                                                        ) : (
                                                                            <span className={`text-red-600`}>Out: {session.check_out ? formatTime(session.check_out) : 'Current'}</span>
                                                                        )}
                                                                        <span className="text-gray-600 ml-auto">
                                                                            {session.is_orphan ? (
                                                                                <Badge variant="outline" className="text-orange-600 border-orange-300">Pending</Badge>
                                                                            ) : (
                                                                                ''
                                                                            )}
                                                                        </span>
                                                                    </div>
                                                                )
                                                            })}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </React.Fragment>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
