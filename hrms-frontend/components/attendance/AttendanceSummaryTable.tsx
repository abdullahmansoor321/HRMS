'use client'

import React, { useState } from 'react'
import { useAttendanceSummary, type DailySummaryItem } from '@/hooks/useAttendanceSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format, subDays } from 'date-fns'
import { ChevronDown, ChevronUp } from 'lucide-react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'

interface AttendanceSummaryTableProps {
    employeeId?: number
}

export function AttendanceSummaryTable({ employeeId }: AttendanceSummaryTableProps) {
    const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30))
    const [endDate, setEndDate] = useState<Date>(new Date())
    const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set())
    
    const { 
        days, 
        totalWorkedHours, 
        totalViolationHours,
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
        return format(new Date(timestamp), 'h:mm a')
    }

    const formatHours = (hours: number) => {
        if (hours === 0) return '0:00'
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}:${m.toString().padStart(2, '0')}`
    }

    const getStatusLabel = (item: DailySummaryItem) => {
        switch (item.status) {
            case 'OK':
                return 'OK'
            case 'LEAVE':
                return 'Leave'
            case 'VIOLATION':
                return 'Violation'
            case 'NO_ATTENDANCE':
                return 'No Attendance'
            case 'WEEKEND':
                // Show "Weekend Work" if employee worked on weekend
                if (item.worked_hours > 0) {
                    return 'Weekend Work'
                }
                return 'Weekend'
            case 'EXCEPTION_DAY':
                // Show "Worked on HOLIDAY" if employee worked on exception day
                if (item.worked_hours > 0) {
                    return `Worked on ${item.exception_type || 'Exception Day'}`
                }
                return item.exception_type || 'Exception'
            default:
                return ''
        }
    }

    const getStatusBadge = (item: DailySummaryItem) => {
        const label = getStatusLabel(item)
        switch (item.status) {
            case 'OK':
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">{label}</Badge>
            case 'LEAVE':
                return <Badge variant="secondary">{label}</Badge>
            case 'VIOLATION':
                return <Badge variant="destructive">{label}</Badge>
            case 'NO_ATTENDANCE':
                return <Badge variant="outline">{label}</Badge>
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
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-2">
                            <Input
                                type="date"
                                value={format(startDate, 'yyyy-MM-dd')}
                                onChange={(e) => setStartDate(new Date(e.target.value))}
                                className="w-auto"
                            />
                            <span className="text-sm text-muted-foreground">to</span>
                            <Input
                                type="date"
                                value={format(endDate, 'yyyy-MM-dd')}
                                onChange={(e) => setEndDate(new Date(e.target.value))}
                                max={format(new Date(), 'yyyy-MM-dd')}
                                className="w-auto"
                            />
                        </div>
                        <Button size="sm" onClick={handleApply}>
                            Show
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {/* Summary Stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                    <div>
                        <p className="text-xs text-muted-foreground">Total Worked</p>
                        <p className="text-lg font-semibold">{formatHours(totalWorkedHours)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Total Violations</p>
                        <p className="text-lg font-semibold text-red-600">{formatHours(totalViolationHours)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Net Violations</p>
                        <p className={`text-lg font-semibold ${netViolationHours > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {formatHours(Math.abs(netViolationHours))}
                            {netViolationHours < 0 && ' credit'}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Days</p>
                        <p className="text-lg font-semibold">{days.length}</p>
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
                                    <TableHead className="text-right">Worked</TableHead>
                                    <TableHead className="text-right">Required</TableHead>
                                    <TableHead>Notes</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {days.map((day) => {
                                    const statusLabel = getStatusLabel(day)
                                    // For multi-session days, show first check-in and last check-out
                                    const displayIn = day.sessions && day.sessions.length > 0 
                                        ? formatTime(day.sessions[0].check_in)
                                        : formatTime(day.first_check_in)
                                    const displayOut = day.sessions && day.sessions.length > 0 
                                        ? formatTime(day.sessions[day.sessions.length - 1].check_out)
                                        : formatTime(day.last_check_out)
                                    const sessionCount = day.sessions?.length || 0
                                    const isExpanded = expandedDates.has(day.date)
                                    const hasMultipleSessions = sessionCount > 1
                                    
                                    return (
                                    <React.Fragment key={day.date}>
                                    <TableRow 
                                        className={`
                                            ${day.status === 'VIOLATION'
                                                ? 'bg-red-50 hover:bg-red-100'
                                                : day.status === 'LEAVE'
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
                                            {(day.status === 'LEAVE' || day.status === 'NO_ATTENDANCE' || (day.status === 'WEEKEND' && !day.first_check_in) || (day.status === 'EXCEPTION_DAY' && !day.first_check_in)) ? (
                                                <span className="text-muted-foreground">-</span>
                                            ) : (
                                                <span>{displayIn}</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {(day.status === 'LEAVE' || day.status === 'NO_ATTENDANCE' || (day.status === 'WEEKEND' && !day.first_check_in) || (day.status === 'EXCEPTION_DAY' && !day.first_check_in)) ? (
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
                                                {day.status === 'LEAVE' || (day.status === 'WEEKEND' && day.worked_hours === 0) || (day.status === 'EXCEPTION_DAY' && day.worked_hours === 0) ? '-' : formatHours(day.worked_hours)}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground">
                                            {day.status === 'LEAVE' || day.status === 'WEEKEND' || day.status === 'EXCEPTION_DAY' ? '-' : formatHours(day.effective_required_hours)}
                                        </TableCell>
                                        <TableCell>
                                            {day.status === 'LEAVE' ? (
                                                <Badge variant="secondary">Leave</Badge>
                                            ) : day.status === 'WEEKEND' ? (
                                                day.worked_hours > 0 ? (
                                                    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                                                        Weekend Work
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary">Weekend</Badge>
                                                )
                                            ) : day.status === 'EXCEPTION_DAY' ? (
                                                day.worked_hours > 0 ? (
                                                    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                                                        Worked on {day.exception_type || 'Holiday'}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary">{day.exception_type || 'Holiday'}</Badge>
                                                )
                                            ) : day.status === 'VIOLATION' ? (
                                                <Badge variant="destructive" className="text-xs">
                                                    -{formatHours(day.violation_hours)}
                                                </Badge>
                                            ) : day.status === 'NO_ATTENDANCE' ? (
                                                <Badge variant="outline">No Attendance</Badge>
                                            ) : (
                                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100">OK</Badge>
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
                                                        const sessionDuration = session.check_in && session.check_out
                                                            ? (new Date(session.check_out).getTime() - new Date(session.check_in).getTime()) / (1000 * 60 * 60)
                                                            : 0
                                                        return (
                                                            <div key={idx} className={`flex items-center gap-4 text-sm py-1 px-3 bg-white rounded border ${session.is_orphan ? 'border-orange-300 bg-orange-50' : ''}`}>
                                                                <span className="text-gray-500 font-medium w-20">Session {idx + 1}</span>
                                                                <span className="text-green-600">In: {formatTime(session.check_in)}</span>
                                                                {session.is_orphan ? (
                                                                    <span className="text-orange-600 font-medium">Out: Missing</span>
                                                                ) : (
                                                                    <span className="text-red-600">Out: {formatTime(session.check_out)}</span>
                                                                )}
                                                                <span className="text-gray-600 ml-auto">
                                                                    {session.is_orphan ? (
                                                                        <Badge variant="outline" className="text-orange-600 border-orange-300">Pending</Badge>
                                                                    ) : (
                                                                        formatHours(sessionDuration)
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
