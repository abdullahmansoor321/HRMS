'use client'

import { useState } from 'react'
import { useAttendanceSummary, type DailySummaryItem } from '@/hooks/useAttendanceSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format, subDays } from 'date-fns'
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
    
    const { 
        days, 
        totalWorkedHours, 
        totalViolationHours,
        netViolationHours,
        isLoading,
        refetch
    } = useAttendanceSummary(startDate, endDate, employeeId)

    const formatTime = (timestamp: string | null) => {
        if (!timestamp) return '-'
        return format(new Date(timestamp), 'hh:mm a')
    }

    const formatHours = (hours: number) => {
        if (hours === 0) return '0:00'
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}:${m.toString().padStart(2, '0')}`
    }

    const getStatusBadge = (item: DailySummaryItem) => {
        switch (item.status) {
            case 'OK':
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">OK</Badge>
            case 'VIOLATION':
                return <Badge variant="destructive">Violation</Badge>
            case 'NO_ATTENDANCE':
                return <Badge variant="outline">No Attendance</Badge>
            case 'EXCEPTION_DAY':
                return (
                    <Badge variant="secondary">
                        {item.exception_type || 'Exception'}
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
                                    <TableHead>Worked</TableHead>
                                    <TableHead>Required</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {days.map((day) => (
                                    <TableRow 
                                        key={day.date}
                                        className={day.status === 'VIOLATION' ? 'bg-red-50 hover:bg-red-100' : ''}
                                    >
                                        <TableCell className="font-medium">
                                            {format(new Date(day.date), 'dd-MMM')}
                                        </TableCell>
                                        <TableCell>{formatTime(day.first_check_in)}</TableCell>
                                        <TableCell>{formatTime(day.last_check_out)}</TableCell>
                                        <TableCell>
                                            <span className={day.status === 'VIOLATION' ? 'text-red-600 font-medium' : ''}>
                                                {formatHours(day.worked_hours)}
                                            </span>
                                        </TableCell>
                                        <TableCell>{formatHours(day.effective_required_hours)}</TableCell>
                                        <TableCell>{getStatusBadge(day)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
