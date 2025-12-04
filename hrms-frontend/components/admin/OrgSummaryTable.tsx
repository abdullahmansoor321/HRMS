'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAllEmployeesSummary, EmployeeSummary } from '@/hooks/useAllEmployeesSummary'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { format, startOfWeek } from 'date-fns'
import { Download, Users, Filter, Eye, Info, UserCircle, X, ChevronRight, ExternalLink, ChevronDown, Search } from 'lucide-react'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { cn } from '@/lib/utils'

// Get initials from name
const getInitials = (name: string) => {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
}

// Generate consistent color from string
const getColorFromString = (str: string) => {
    const colors = [
        'bg-blue-500',
        'bg-indigo-500',
        'bg-purple-500',
        'bg-pink-500',
        'bg-red-500',
        'bg-orange-500',
        'bg-amber-500',
        'bg-emerald-500',
        'bg-teal-500',
        'bg-cyan-500',
    ]
    let hash = 0
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash)
    }
    return colors[Math.abs(hash) % colors.length]
}

export function OrgSummaryTable() {
    const router = useRouter()
    // Default to current week starting from Monday
    const [startDate, setStartDate] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }))
    const [endDate, setEndDate] = useState<Date>(new Date())
    const [teamFilter, setTeamFilter] = useState<string>('all')
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('')
    const expandedRef = useRef<HTMLDivElement>(null)

    const {
        summaries,
        teams,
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

    // Filter by team first, then by search term
    const filteredSummaries: EmployeeSummary[] = (teamFilter === 'all'
        ? summaries
        : summaries.filter((s: EmployeeSummary) => s.team_name === teamFilter)
    ).filter((s: EmployeeSummary) =>
        searchTerm === '' ||
        s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const handleExportToSheet = () => {
        if (!filteredSummaries || filteredSummaries.length === 0) {
            alert('No data to export')
            return
        }

        // Create CSV content
        const headers = ['Employee', 'Team', 'Hours Logged', 'Total Violations', 'Total Leaves']
        const rows: string[][] = filteredSummaries.map((s: EmployeeSummary) => [
            s.name,
            s.team_name || 'No Team',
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

    const handleRowClick = (employeeId: string) => {
        if (selectedEmployeeId === employeeId) {
            setSelectedEmployeeId('')
        } else {
            setSelectedEmployeeId(employeeId)
        }
    }

    if (isLoading) {
        return (
            <Card className="shadow-sm border-slate-200">
                <CardHeader className="border-b bg-slate-50/50">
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
        <Card className="shadow-sm border-slate-200">
            <CardHeader className="border-b bg-slate-50/50">
                <div className="flex flex-col gap-3 md:gap-4">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                            <Users className="h-4 w-4 md:h-5 md:w-5" />
                            Organization Summary
                        </CardTitle>
                        <CardDescription className="mt-1">
                            Click on any employee to view their detailed attendance records inline.
                        </CardDescription>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                        {/* Search Input */}
                        <div className="relative flex-1 sm:flex-initial sm:w-[200px]">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                placeholder="Search by name or email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 bg-white border-slate-200 text-xs md:text-sm"
                            />
                        </div>
                        <DateRangePicker
                            startDate={startDate}
                            endDate={endDate}
                            onStartDateChange={setStartDate}
                            onEndDateChange={setEndDate}
                            onApply={handleApply}
                        />
                        <Select value={teamFilter} onValueChange={setTeamFilter}>
                            <SelectTrigger className="w-full sm:w-[180px] text-xs md:text-sm">
                                <Filter className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                                <SelectValue placeholder="All Teams" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Teams</SelectItem>
                                {teams.map((team: string) => (
                                    <SelectItem key={team} value={team}>
                                        {team}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button size="sm" variant="outline" onClick={handleExportToSheet} className="flex-1 sm:flex-initial text-xs md:text-sm">
                            <Download className="h-3 w-3 md:h-4 md:w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Export to Sheet</span>
                            <span className="sm:hidden">Export</span>
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                {!filteredSummaries || filteredSummaries.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 md:py-12">
                        <div className="h-12 w-12 md:h-16 md:w-16 bg-slate-100 rounded-full flex items-center justify-center mb-3 md:mb-4">
                            <Users className="h-6 w-6 md:h-8 md:w-8 text-slate-400" />
                        </div>
                        <p className="text-base md:text-lg font-medium text-slate-900">No employees found</p>
                        <p className="text-xs md:text-sm text-slate-500 mt-1 text-center px-4">Adjust date range or team filter</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {filteredSummaries.map((employee: EmployeeSummary) => {
                            const isExpanded = selectedEmployeeId === String(employee.employee_id)

                            return (
                                <div key={employee.employee_id}>
                                    {/* Employee Row */}
                                    <div
                                        onClick={() => handleRowClick(String(employee.employee_id))}
                                        className={cn(
                                            "flex items-center gap-3 md:gap-4 p-3 md:p-4 cursor-pointer transition-all duration-200",
                                            isExpanded
                                                ? "bg-blue-50 border-l-4 border-l-blue-600"
                                                : "hover:bg-slate-50 border-l-4 border-l-transparent"
                                        )}
                                    >
                                        {/* Avatar */}
                                        <div className={cn(
                                            "h-10 w-10 md:h-11 md:w-11 rounded-xl flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 shadow-sm",
                                            getColorFromString(employee.name || 'Unknown')
                                        )}>
                                            {getInitials(employee.name || 'U')}
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <p className="font-semibold text-slate-900 text-sm md:text-base">{employee.name || 'Unknown'}</p>
                                                <Badge variant="outline" className="text-[10px] md:text-xs">
                                                    {employee.team_name || 'No Team'}
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-slate-500 truncate">{employee.email || employee.job_title || ''}</p>
                                        </div>

                                        {/* Stats */}
                                        <div className="hidden sm:flex items-center gap-4 md:gap-6">
                                            <div className="text-right">
                                                <p className="text-xs text-slate-500">Hours</p>
                                                <p className="font-semibold text-slate-900 text-sm">{formatHours(employee.total_worked_hours)}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-slate-500">Violations</p>
                                                {employee.total_violation_hours > 0 ? (
                                                    <Badge variant="destructive" className="font-mono text-xs">
                                                        {formatHours(employee.total_violation_hours)}
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 font-mono text-xs">
                                                        0h 0m
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="text-right hidden md:block">
                                                <p className="text-xs text-slate-500">Leaves</p>
                                                <p className="font-medium text-slate-700 text-sm">{employee.leave_days}</p>
                                            </div>
                                        </div>

                                        {/* Mobile Stats */}
                                        <div className="sm:hidden text-right">
                                            <p className="font-semibold text-slate-900 text-sm">{formatHours(employee.total_worked_hours)}</p>
                                            {employee.total_violation_hours > 0 && (
                                                <Badge variant="destructive" className="font-mono text-[10px] mt-1">
                                                    {formatHours(employee.total_violation_hours)}
                                                </Badge>
                                            )}
                                        </div>

                                        {/* Expand Indicator */}
                                        <ChevronDown className={cn(
                                            "h-5 w-5 text-slate-400 transition-transform duration-200 flex-shrink-0",
                                            isExpanded && "rotate-180 text-blue-600"
                                        )} />
                                    </div>

                                    {/* Expanded Details - Inline */}
                                    {isExpanded && (
                                        <div
                                            ref={expandedRef}
                                            className="bg-gradient-to-b from-blue-50 to-white border-l-4 border-l-blue-600 animate-in slide-in-from-top-2 duration-200"
                                        >
                                            <div className="p-4 md:p-6">
                                                {/* Header */}
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="flex items-center gap-2">
                                                        <UserCircle className="h-5 w-5 text-blue-600" />
                                                        <h3 className="font-semibold text-slate-900">Daily Attendance Details</h3>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                router.push(`/admin/employee/${selectedEmployeeId}`)
                                                            }}
                                                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                        >
                                                            <ExternalLink className="h-4 w-4 mr-1" />
                                                            <span className="hidden sm:inline">Full Page</span>
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                setSelectedEmployeeId('')
                                                            }}
                                                            className="text-slate-500 hover:text-slate-700"
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>

                                                {/* Attendance Table */}
                                                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                                                    <AttendanceSummaryTable employeeId={parseInt(selectedEmployeeId)} />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
