'use client'

import React, { useState, useEffect } from 'react'
import { useAttendanceSummary, type DailySummaryItem } from '@/hooks/useAttendanceSummary'
import { useServerTime, formatTimestamp, formatDateShort } from '@/hooks/useServerTime'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { DateRangePicker } from '@/components/ui/date-range-picker'

// Helper to get start of week (Monday) from a date string
function getStartOfWeek(dateStr: string): Date {
    const [year, month, day] = dateStr.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    const dayOfWeek = date.getDay()
    // Adjust to Monday (day 1). If Sunday (0), go back 6 days
    const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    date.setDate(date.getDate() - diff)
    return date
}

// Helper to convert date string to Date object
function dateStringToDate(dateStr: string): Date {
    const [year, month, day] = dateStr.split('-').map(Number)
    return new Date(year, month - 1, day)
}

interface AttendanceSummaryTableProps {
    employeeId?: number
}

export function AttendanceSummaryTable({ employeeId }: AttendanceSummaryTableProps) {
    const { serverDate, mounted } = useServerTime()
    // Default date range state - initialized once serverDate is available
    const [startDate, setStartDate] = useState<Date | undefined>(undefined)
    const [endDate, setEndDate] = useState<Date | undefined>(undefined)
    const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set())

    // Initialize dates once serverDate is available - default to current week starting Monday
    useEffect(() => {
        if (serverDate && !startDate && !endDate) {
            setEndDate(dateStringToDate(serverDate))
            setStartDate(getStartOfWeek(serverDate))
        }
    }, [serverDate, startDate, endDate])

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
        return formatTimestamp(timestamp)
    }

    const formatHours = (hours: number) => {
        if (hours === 0) return '0:00'
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}:${m.toString().padStart(2, '0')}`
    }
    // Use server date as today string
    const todayStr = serverDate || ''

    const getStatusLabel = (item: DailySummaryItem) => {
        switch (item.status) {
            case 'OK': {
                const required = item.effective_required_hours ?? item.base_required_hours ?? 0
                const overtime = item.worked_hours - required
                return overtime > 0
                    ? `Overtime (+${formatHours(overtime)})`
                    : 'Present'
            }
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
            case 'OK': {
                const required = item.effective_required_hours ?? item.base_required_hours ?? 0
                const overtime = item.worked_hours - required
                // Overtime should be shown with purple styling
                if (overtime > 0) {
                    return <Badge className="bg-violet-500/20 text-violet-400 border border-violet-500/30 hover:bg-violet-500/30" title={`Overtime: +${formatHours(overtime)} compensation`}>{label}</Badge>
                }
                return <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30" title="No Violation">{label}</Badge>
            }
            case 'VIOLATION':
                return <Badge variant="destructive">{label}{item.violation_hours > 0 ? ` (-${formatHours(item.violation_hours)})` : ''}</Badge>
            case 'NO_ATTENDANCE':
                // NO_ATTENDANCE is displayed as Leave (secondary badge)
                return <Badge variant="secondary">{label}</Badge>
            case 'LEAVE':
                // Approved leave - yellow/warm badge
                return <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30">{label}</Badge>
            case 'WEEKEND':
                // Blue badge for worked on weekend (compensatory hours)
                if (item.worked_hours > 0) {
                    return (
                        <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30">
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
                        <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30">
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

    // Show loading state if dates are not yet initialized or data is loading
    if (!mounted || !startDate || !endDate || isLoading) {
        return (
            <Card className="glass-card border-border/50">
                <CardHeader>
                    <CardTitle className="text-foreground">Attendance Summary</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-10 w-full bg-muted/50" />
                        <Skeleton className="h-64 w-full bg-muted/50" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="glass-card border-border/50">
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <CardTitle className="text-foreground">Attendance Summary</CardTitle>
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
                    <div className="p-4 rounded-xl bg-pattern-green">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-emerald-400 uppercase tracking-wider">Hours Logged</p>
                                <p className="text-2xl font-bold text-emerald-400 mt-2 tracking-tight">
                                    {formatHours(totalWorkedHours)}
                                </p>
                            </div>
                            <div className="text-3xl opacity-30">📊</div>
                        </div>
                        <p className="text-xs text-emerald-400/70 mt-1">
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
                    <div className="p-4 rounded-xl bg-pattern-blue">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-blue-400 uppercase tracking-wider">Required</p>
                                <p className="text-2xl font-bold text-blue-400 mt-2 tracking-tight">
                                    {formatHours(days.reduce((acc, d) => acc + d.effective_required_hours, 0))}
                                </p>
                            </div>
                            <div className="text-3xl opacity-30">📋</div>
                        </div>
                        <p className="text-xs text-blue-400/70 mt-1">
                            Avg {formatHours(days.length > 0 ? (days.reduce((acc, d) => acc + d.effective_required_hours, 0) / days.length) : 0)}/day
                        </p>
                    </div>

                    {/* Violations */}
                    <div className="p-4 rounded-xl bg-pattern-amber">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-amber-400 uppercase tracking-wider">Violations</p>
                                <p className="text-2xl font-bold text-amber-400 mt-2">
                                    {(() => {
                                        const violationDays = days.filter(d => d.date !== todayStr && d.status === 'VIOLATION').length
                                        return violationDays === 0 ? '—' : violationDays
                                    })()}
                                </p>
                            </div>
                            <div className="text-3xl opacity-30">⚠️</div>
                        </div>
                        <p className="text-xs text-amber-400/70 mt-1">
                            {(() => {
                                const totalViolationHrs = days.reduce((sum, d) => (d.date === todayStr ? sum : sum + (d.violation_hours || 0)), 0)
                                return totalViolationHrs > 0 ? `${formatHours(totalViolationHrs)} deficit` : 'All compliant'
                            })()}
                        </p>
                    </div>

                    {/* Leaves */}
                    <div className="p-4 rounded-xl bg-pattern-violet">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <p className="text-xs font-medium text-violet-400 uppercase tracking-wider">Leaves</p>
                                <p className="text-2xl font-bold text-violet-400 mt-2">
                                    {totalLeaves === 0 ? '—' : totalLeaves}
                                </p>
                            </div>
                            <div className="text-3xl opacity-30">🏖️</div>
                        </div>
                        <p className="text-xs text-violet-400/70 mt-1">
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
                        <svg className="mx-auto h-12 w-12 text-muted-foreground/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <p className="mt-2 text-sm text-muted-foreground">No attendance records found</p>
                        <p className="text-xs text-muted-foreground/70">Select a different date range</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-border/50 hover:bg-transparent">
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Date</TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">In</TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Out</TableHead>
                                    <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Worked Hours</TableHead>
                                    <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Req Hours</TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Status</TableHead>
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
                                    // Use backend-calculated worked_hours directly
                                    const liveWorkedForDay = day.worked_hours
                                    const hasMultipleSessions = sessionCount > 1

                                    return (
                                        <React.Fragment key={day.date}>
                                            <TableRow
                                                className={`border-border/50 transition-colors
                                            ${day.status === 'VIOLATION' && !isToday
                                                        ? 'bg-red-500/10 hover:bg-red-500/20'
                                                        : day.status === 'NO_ATTENDANCE'
                                                            ? 'bg-amber-500/10 hover:bg-amber-500/20'
                                                            : day.status === 'EXCEPTION_DAY'
                                                                ? 'bg-blue-500/10 hover:bg-blue-500/20'
                                                                : day.status === 'WEEKEND'
                                                                    ? 'bg-muted/50 hover:bg-muted'
                                                                    : 'hover:bg-accent/50'}
                                            ${hasMultipleSessions ? 'cursor-pointer' : ''}
                                        `}
                                                onClick={hasMultipleSessions ? () => toggleExpanded(day.date) : undefined}
                                            >
                                                <TableCell className="font-medium whitespace-nowrap text-foreground">
                                                    <div className="flex items-center gap-1">
                                                        {hasMultipleSessions && (
                                                            isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                                        )}
                                                        {formatDateShort(day.date)}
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
                                                                    className="text-xs px-1.5 py-0 h-5 cursor-pointer hover:bg-accent border-border/50"
                                                                >
                                                                    {sessionCount} sessions
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <span className={`font-medium ${day.status === 'VIOLATION' ? 'text-red-400' : (day.status === 'WEEKEND' || day.status === 'EXCEPTION_DAY') && day.worked_hours > 0 ? 'text-blue-400' : 'text-foreground'}`}>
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
                                                        <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30" title="Approved Leave">Leave</Badge>
                                                    ) : day.status === 'NO_ATTENDANCE' ? (
                                                        <Badge variant="secondary" title="No check-in/check-out found - counted as Leave">Leave</Badge>
                                                    ) : day.status === 'WEEKEND' ? (
                                                        day.worked_hours > 0 ? (
                                                            <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30" title="Worked on a weekend (compensatory hours)">Weekend Worked</Badge>
                                                        ) : (
                                                            <Badge variant="secondary" title="Weekend: No work recorded">Weekend</Badge>
                                                        )
                                                    ) : day.status === 'EXCEPTION_DAY' ? (
                                                        day.worked_hours > 0 ? (
                                                            <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30" title={`Worked on ${day.exception_type || 'Holiday'} (compensatory)`}>Worked on {day.exception_type || 'Holiday'}</Badge>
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
                                                        getStatusBadge(day)
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                            {/* Expanded sessions row */}
                                            {isExpanded && hasMultipleSessions && day.sessions && (
                                                <TableRow key={`${day.date}-sessions`} className="bg-muted/30 border-border/50">
                                                    <TableCell colSpan={6} className="py-2 px-4">
                                                        <div className="ml-6 space-y-1">
                                                            <p className="text-xs font-medium text-muted-foreground mb-2">Session Details:</p>
                                                            {day.sessions.map((session, idx) => {
                                                                // Use backend-provided hours if available
                                                                const sessionDuration = session.hours || 0
                                                                return (
                                                                    <div key={idx} className={`flex items-center gap-4 text-sm py-1 px-3 bg-card rounded-lg border border-border/50 ${session.is_orphan ? 'border-orange-500/50 bg-orange-500/10' : ''}`}>
                                                                        <span className="text-muted-foreground font-medium w-20">Session {idx + 1}</span>
                                                                        <span className="text-emerald-400">In: {formatTime(session.check_in)}</span>
                                                                        {session.is_orphan ? (
                                                                            <span className="text-orange-400 font-medium">Out: Missing</span>
                                                                        ) : (
                                                                            <span className="text-red-400">Out: {session.check_out ? formatTime(session.check_out) : 'Current'}</span>
                                                                        )}
                                                                        <span className="text-blue-400 font-medium ml-auto">
                                                                            {session.is_orphan ? (
                                                                                <Badge variant="outline" className="text-orange-400 border-orange-500/50">Pending</Badge>
                                                                            ) : sessionDuration > 0 ? (
                                                                                formatHours(sessionDuration)
                                                                            ) : (
                                                                                '—'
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
