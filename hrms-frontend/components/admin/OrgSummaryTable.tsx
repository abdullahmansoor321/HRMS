'use client'

import { useState } from 'react'
import { useAllEmployeesSummary, EmployeeSummary } from '@/hooks/useAllEmployeesSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format, subDays } from 'date-fns'
import { Download, Users, Filter } from 'lucide-react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'

export function OrgSummaryTable() {
    const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30))
    const [endDate, setEndDate] = useState<Date>(new Date())
    const [departmentFilter, setDepartmentFilter] = useState<string>('all')

    const {
        summaries,
        departments,
        isLoading,
        refetch
    } = useAllEmployeesSummary(startDate, endDate)

    const formatHours = (hours: number) => {
        if (hours === 0) return '0:00'
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    const handleApply = () => {
        refetch()
    }

    const filteredSummaries: EmployeeSummary[] = departmentFilter === 'all'
        ? summaries
        : summaries.filter((s: EmployeeSummary) => s.department_name === departmentFilter)

    const handleExportToSheet = () => {
        if (!filteredSummaries || filteredSummaries.length === 0) {
            alert('No data to export')
            return
        }

        // Create CSV content
        const headers = ['Employee', 'Department', 'Hours Logged', 'Total Violations', 'Total Leaves']
        const rows: string[][] = filteredSummaries.map((s: EmployeeSummary) => [
            s.name,
            s.department_name || 'No Department',
            formatHours(s.total_worked_hours),
            formatHours(s.total_violation_hours),
            s.leave_days.toString()
        ])

        const csvContent = [
            headers.join(','),
            ...rows.map((row: string[]) => row.map((cell: string) => `"${cell}"`).join(','))
        ].join('\n')

        // Create and download file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        const url = URL.createObjectURL(blob)
        link.setAttribute('href', url)
        link.setAttribute('download', `attendance_summary_${format(startDate, 'yyyy-MM-dd')}_to_${format(endDate, 'yyyy-MM-dd')}.csv`)
        link.style.visibility = 'hidden'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    if (isLoading) {
        return (
            <Card className="shadow-md">
                <CardHeader className="border-b bg-gray-50">
                    <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Organization Summary
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-64 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="shadow-md">
            <CardHeader className="border-b bg-gray-50">
                <div className="flex flex-col gap-3 md:gap-4">
                    <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                        <Users className="h-4 w-4 md:h-5 md:w-5" />
                        Organization Summary
                    </CardTitle>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
                            <Input
                                type="date"
                                value={format(startDate, 'yyyy-MM-dd')}
                                onChange={(e) => setStartDate(new Date(e.target.value))}
                                className="w-full sm:w-auto text-xs md:text-sm"
                            />
                            <span className="text-xs md:text-sm text-muted-foreground hidden sm:inline">to</span>
                            <Input
                                type="date"
                                value={format(endDate, 'yyyy-MM-dd')}
                                onChange={(e) => setEndDate(new Date(e.target.value))}
                                max={format(new Date(), 'yyyy-MM-dd')}
                                className="w-full sm:w-auto text-xs md:text-sm"
                            />
                        </div>
                        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                            <SelectTrigger className="w-full sm:w-[180px] text-xs md:text-sm">
                                <Filter className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                                <SelectValue placeholder="All Departments" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Departments</SelectItem>
                                {departments.map((dept: string) => (
                                    <SelectItem key={dept} value={dept}>
                                        {dept}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <div className="flex gap-2">
                            <Button size="sm" onClick={handleApply} className="bg-indigo-600 hover:bg-indigo-700 flex-1 sm:flex-initial text-xs md:text-sm">
                                Apply
                            </Button>
                            <Button size="sm" variant="outline" onClick={handleExportToSheet} className="flex-1 sm:flex-initial text-xs md:text-sm">
                                <Download className="h-3 w-3 md:h-4 md:w-4 sm:mr-2" />
                                <span className="hidden sm:inline">Export to Sheet</span>
                                <span className="sm:hidden">Export</span>
                            </Button>
                        </div>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6">
                {!filteredSummaries || filteredSummaries.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 md:py-12">
                        <div className="h-12 w-12 md:h-16 md:w-16 bg-gray-100 rounded-full flex items-center justify-center mb-3 md:mb-4">
                            <Users className="h-6 w-6 md:h-8 md:w-8 text-gray-400" />
                        </div>
                        <p className="text-base md:text-lg font-medium text-gray-900">No employees found</p>
                        <p className="text-xs md:text-sm text-gray-500 mt-1 text-center px-4">Adjust date range or department filter</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-gray-50">
                                    <TableHead className="font-semibold text-xs md:text-sm whitespace-nowrap">Employee</TableHead>
                                    <TableHead className="font-semibold text-xs md:text-sm whitespace-nowrap hidden sm:table-cell">Department</TableHead>
                                    <TableHead className="text-right font-semibold text-xs md:text-sm whitespace-nowrap">Hours</TableHead>
                                    <TableHead className="text-right font-semibold text-xs md:text-sm whitespace-nowrap">Violations</TableHead>
                                    <TableHead className="text-right font-semibold text-xs md:text-sm whitespace-nowrap hidden md:table-cell">Leaves</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredSummaries.map((employee: EmployeeSummary) => (
                                    <TableRow key={employee.employee_id}>
                                        <TableCell className="text-xs md:text-sm">
                                            <div>
                                                <p className="font-medium text-gray-900">{employee.name || 'Unknown'}</p>
                                                <p className="text-[10px] md:text-xs text-gray-500">{employee.job_title || 'No Title'}</p>
                                                <p className="text-[10px] text-gray-500 sm:hidden">{employee.department_name || 'No Dept'}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs md:text-sm hidden sm:table-cell">
                                            <span className="text-gray-700">{employee.department_name || 'No Department'}</span>
                                        </TableCell>
                                        <TableCell className="text-right text-xs md:text-sm">
                                            <span className="font-semibold text-gray-900">{formatHours(employee.total_worked_hours)}</span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {employee.total_violation_hours > 0 ? (
                                                <Badge variant="destructive" className="font-mono px-1 md:px-2 text-[10px] md:text-xs">
                                                    {formatHours(employee.total_violation_hours)}
                                                </Badge>
                                            ) : (
                                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 font-mono px-1 md:px-2 text-[10px] md:text-xs">
                                                    0:00
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right text-xs md:text-sm hidden md:table-cell">
                                            <span className="text-gray-700">{employee.leave_days}</span>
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
