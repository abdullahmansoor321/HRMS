'use client'

import { useState } from 'react'
import { useTeamSummary, type TeamMemberSummary } from '@/hooks/useTeamSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format, subDays } from 'date-fns'
import { useRouter } from 'next/navigation'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'

export function TeamSummaryTable() {
    const router = useRouter()
    const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30))
    const [endDate, setEndDate] = useState<Date>(new Date())
    
    const { 
        summaries, 
        teamTotals,
        isLoading,
        refetch
    } = useTeamSummary(startDate, endDate)

    const formatHours = (hours: number) => {
        if (hours === 0) return '0:00'
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    const handleApply = () => {
        refetch()
    }

    const handleEmployeeClick = (employeeId: number) => {
        router.push(`/approver/employee/${employeeId}`)
    }

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Team Summary</CardTitle>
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
                    <CardTitle>Team Summary</CardTitle>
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
                {/* Team Totals */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                    <div>
                        <p className="text-xs text-muted-foreground">Team Size</p>
                        <p className="text-lg font-semibold">{teamTotals.teamSize}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Total Hours Logged</p>
                        <p className="text-lg font-semibold">{formatHours(teamTotals.totalWorkedHours)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Total Violations</p>
                        <p className="text-lg font-semibold text-red-600">{formatHours(teamTotals.totalViolationHours)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Exception Days</p>
                        <p className="text-lg font-semibold">{teamTotals.totalExceptionDays}</p>
                    </div>
                </div>

                {/* Team Table */}
                {!summaries || summaries.length === 0 ? (
                    <div className="text-center py-8">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <p className="mt-2 text-sm text-gray-500">No team members found</p>
                        <p className="text-xs text-gray-400">Team members reporting to you will appear here</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Department</TableHead>
                                    <TableHead className="text-right">Hours Logged</TableHead>
                                    <TableHead className="text-right">Total Violations</TableHead>
                                    <TableHead className="text-right">Exception Days</TableHead>
                                    <TableHead></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {summaries.map((member) => (
                                    <TableRow 
                                        key={member.employee_id}
                                        className="cursor-pointer hover:bg-gray-50"
                                        onClick={() => handleEmployeeClick(member.employee_id)}
                                    >
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                                                    <span className="text-indigo-600 font-semibold text-xs">
                                                        {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">{member.name}</p>
                                                    <p className="text-xs text-gray-500">{member.job_title}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {member.department_name}
                                        </TableCell>
                                        <TableCell className="text-right font-medium">
                                            {formatHours(member.total_worked_hours)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {member.total_violation_hours > 0 ? (
                                                <Badge variant="destructive" className="font-mono">
                                                    {formatHours(member.total_violation_hours)}
                                                </Badge>
                                            ) : (
                                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 font-mono">
                                                    0:00
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {member.exception_days > 0 ? (
                                                <Badge variant="secondary">{member.exception_days}</Badge>
                                            ) : (
                                                <span className="text-gray-400">0</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Button 
                                                variant="ghost" 
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handleEmployeeClick(member.employee_id)
                                                }}
                                            >
                                                View →
                                            </Button>
                                        </TableCell>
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
