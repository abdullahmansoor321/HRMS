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
import { Users, Clock, AlertTriangle, Calendar, ChevronRight, User } from 'lucide-react'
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

    const getInitials = (name: string) => {
        if (!name) return '?'
        return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    }

    const handleApply = () => {
        refetch()
    }

    const handleEmployeeClick = (employeeId: number) => {
        router.push(`/approver/employee/${employeeId}`)
    }

    if (isLoading) {
        return (
            <Card className="shadow-md">
                <CardHeader className="border-b bg-gray-50">
                    <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Team Summary
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="space-y-4">
                        <div className="grid grid-cols-4 gap-4">
                            <Skeleton className="h-20" />
                            <Skeleton className="h-20" />
                            <Skeleton className="h-20" />
                            <Skeleton className="h-20" />
                        </div>
                        <Skeleton className="h-64 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="shadow-md">
            <CardHeader className="border-b bg-gray-50">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Team Summary
                    </CardTitle>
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
                        <Button size="sm" onClick={handleApply} className="bg-indigo-600 hover:bg-indigo-700">
                            Show
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                {/* Team Totals */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                    <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Users className="h-4 w-4 text-indigo-600" />
                            <p className="text-xs text-indigo-600 font-medium uppercase tracking-wide">Team Size</p>
                        </div>
                        <p className="text-2xl font-bold text-indigo-700">{teamTotals.teamSize}</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Clock className="h-4 w-4 text-green-600" />
                            <p className="text-xs text-green-600 font-medium uppercase tracking-wide">Hours Logged</p>
                        </div>
                        <p className="text-2xl font-bold text-green-700">{formatHours(teamTotals.totalWorkedHours)}</p>
                    </div>
                    <div className="bg-red-50 rounded-lg p-4 border border-red-100">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                            <p className="text-xs text-red-600 font-medium uppercase tracking-wide">Violations</p>
                        </div>
                        <p className="text-2xl font-bold text-red-700">{formatHours(teamTotals.totalViolationHours)}</p>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-4 border border-orange-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Calendar className="h-4 w-4 text-orange-600" />
                            <p className="text-xs text-orange-600 font-medium uppercase tracking-wide">Exception Days</p>
                        </div>
                        <p className="text-2xl font-bold text-orange-700">{teamTotals.totalExceptionDays}</p>
                    </div>
                </div>

                {/* Team Table */}
                {!summaries || summaries.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <Users className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="text-lg font-medium text-gray-900">No team members found</p>
                        <p className="text-sm text-gray-500 mt-1">Team members reporting to you will appear here</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-gray-50">
                                    <TableHead className="font-semibold">Employee</TableHead>
                                    <TableHead className="font-semibold">Department</TableHead>
                                    <TableHead className="text-right font-semibold">Hours Logged</TableHead>
                                    <TableHead className="text-right font-semibold">Violations</TableHead>
                                    <TableHead className="text-right font-semibold">Exceptions</TableHead>
                                    <TableHead className="w-24"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {summaries.map((member) => (
                                    <TableRow 
                                        key={member.employee_id}
                                        className="cursor-pointer hover:bg-indigo-50 transition-colors"
                                        onClick={() => handleEmployeeClick(member.employee_id)}
                                    >
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-sm">
                                                    <span className="text-white font-semibold text-sm">
                                                        {getInitials(member.name)}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">{member.name || 'Unknown'}</p>
                                                    <p className="text-xs text-gray-500">{member.job_title || 'No Title'}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-gray-700">{member.department_name || 'No Department'}</span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <span className="font-semibold text-gray-900">{formatHours(member.total_worked_hours)}</span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {member.total_violation_hours > 0 ? (
                                                <Badge variant="destructive" className="font-mono px-2">
                                                    {formatHours(member.total_violation_hours)}
                                                </Badge>
                                            ) : (
                                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 font-mono px-2">
                                                    0:00
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {member.exception_days > 0 ? (
                                                <Badge variant="secondary" className="px-2">{member.exception_days}</Badge>
                                            ) : (
                                                <span className="text-gray-400">0</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Button 
                                                variant="ghost" 
                                                size="sm"
                                                className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handleEmployeeClick(member.employee_id)
                                                }}
                                            >
                                                View
                                                <ChevronRight className="h-4 w-4 ml-1" />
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
