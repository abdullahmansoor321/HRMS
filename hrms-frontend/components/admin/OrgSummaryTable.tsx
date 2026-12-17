'use client'

import { useState, useRef, useEffect } from 'react'
import { useAllEmployeesSummary, EmployeeSummary } from '@/hooks/useAllEmployeesSummary'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { format, startOfWeek } from 'date-fns'
import { Download, Users, Filter, Eye, Info, UserCircle, X, ChevronRight, ChevronDown, Search } from 'lucide-react'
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
            <Card className="glass-card border-border/50">
                <CardHeader className="border-b border-border/50">
                    <CardTitle className="flex items-center gap-2 text-foreground">
                        <Users className="h-5 w-5" />
                        Organization Summary
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-full bg-muted/50" />
                        <Skeleton className="h-64 w-full bg-muted/50" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="glass-card border-border/50">
            <CardHeader className="border-b border-border/50">
                <div className="flex flex-col gap-3 md:gap-4">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base md:text-lg text-foreground">
                            <Users className="h-4 w-4 md:h-5 md:w-5" />
                            Organization Summary
                        </CardTitle>
                        <CardDescription className="mt-1">
                            Click on any employee to view their detailed attendance records inline.
                        </CardDescription>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                        {/* Search Input */}
                        <div className="relative flex-1 sm:flex-initial sm:w-[260px]">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 bg-muted/50 border-border/50 text-xs md:text-sm"
                            />
                        </div>
                        <DateRangePicker
                            startDate={startDate}
                            endDate={endDate}
                            onStartDateChange={setStartDate}
                            onEndDateChange={setEndDate}
                            onApply={handleApply}
                            autoApply={true}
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
                        <div className="h-12 w-12 md:h-16 md:w-16 bg-muted/50 rounded-full flex items-center justify-center mb-3 md:mb-4">
                            <Users className="h-6 w-6 md:h-8 md:w-8 text-muted-foreground" />
                        </div>
                        <p className="text-base md:text-lg font-medium text-foreground">No employees found</p>
                        <p className="text-xs md:text-sm text-muted-foreground mt-1 text-center px-4">Adjust date range or team filter</p>
                    </div>
                ) : (
                    <div className="divide-y divide-border/50">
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
                                                ? "bg-primary/10 border-l-4 border-l-primary"
                                                : "hover:bg-muted/50 border-l-4 border-l-transparent"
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
                                                <p className="font-semibold text-foreground text-sm md:text-base">{employee.name || 'Unknown'}</p>
                                                <Badge variant="outline" className="text-[10px] md:text-xs border-border/50">
                                                    {employee.team_name || 'No Team'}
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-muted-foreground truncate">{employee.email || employee.job_title || ''}</p>
                                        </div>

                                        {/* Stats */}
                                        <div className="hidden sm:flex items-center gap-4 md:gap-6">
                                            <div className="text-right">
                                                <p className="text-xs text-muted-foreground">Hours</p>
                                                <p className="font-semibold text-foreground text-sm">{formatHours(employee.total_worked_hours)}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-muted-foreground">Violations</p>
                                                {employee.total_violation_hours > 0 ? (
                                                    <Badge variant="destructive" className="font-mono text-xs">
                                                        {formatHours(employee.total_violation_hours)}
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 font-mono text-xs">
                                                        0h 0m
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="text-right hidden md:block">
                                                <p className="text-xs text-muted-foreground">Leaves</p>
                                                <p className="font-medium text-foreground text-sm">{employee.leave_days}</p>
                                            </div>
                                        </div>

                                        {/* Mobile Stats */}
                                        <div className="sm:hidden text-right">
                                            <p className="font-semibold text-foreground text-sm">{formatHours(employee.total_worked_hours)}</p>
                                            {employee.total_violation_hours > 0 && (
                                                <Badge variant="destructive" className="font-mono text-[10px] mt-1">
                                                    {formatHours(employee.total_violation_hours)}
                                                </Badge>
                                            )}
                                        </div>

                                        {/* Expand Indicator */}
                                        <ChevronDown className={cn(
                                            "h-5 w-5 text-muted-foreground transition-transform duration-200 flex-shrink-0",
                                            isExpanded && "rotate-180 text-primary"
                                        )} />
                                    </div>

                                    {/* Expanded Details - Inline */}
                                    {isExpanded && (
                                        <div
                                            ref={expandedRef}
                                            className="bg-gradient-to-b from-primary/10 to-background border-l-4 border-l-primary animate-in slide-in-from-top-2 duration-200"
                                        >
                                            <div className="p-4 md:p-6">
                                                {/* Header */}
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="flex items-center gap-2">
                                                        <UserCircle className="h-5 w-5 text-primary" />
                                                        <h3 className="font-semibold text-foreground">Daily Attendance Details</h3>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                setSelectedEmployeeId('')
                                                            }}
                                                            className="text-muted-foreground hover:text-foreground"
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>

                                                {/* Attendance Table */}
                                                <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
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
