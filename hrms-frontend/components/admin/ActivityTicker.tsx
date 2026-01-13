'use client'

import React, { useEffect, useState, useMemo, useRef } from 'react'
import { useAdminActivityFeed } from '@/hooks/useAdminActivityFeed'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { LogIn, LogOut, RefreshCw, Search, X, ChevronDown, Users, CheckSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEmployees } from '@/hooks/useEmployees'
import { toast } from 'sonner'
import type { ActivityEvent } from '@/hooks/useAdminActivityFeed'
import { differenceInMinutes, formatDistanceToNow, format } from 'date-fns'
import { useAuth } from '@/contexts/AuthContext'

export function ActivityTicker() {
    const { activities, isLoading, isFetching, refetch } = useAdminActivityFeed() as {
        activities: ActivityEvent[]
        isLoading: boolean
        isFetching: boolean
        refetch: () => void
    }
    const { profile } = useAuth()
    const [animatingIds, setAnimatingIds] = useState<number[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [debouncedQuery, setDebouncedQuery] = useState('')
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([])
    const [employeeFilterOpen, setEmployeeFilterOpen] = useState(false)
    const [employeeFilterSearch, setEmployeeFilterSearch] = useState('')
    // Removed list/table toggle — single table view for better UX
    const [previousLatestId, setPreviousLatestId] = useState<number | null>(null)
    const [expandedEmployeeId, setExpandedEmployeeId] = useState<number | null>(null)

    // Show toast for new activities (based on latest event id change)
    useEffect(() => {
        if (activities.length === 0) return
        const latestActivity = activities[0]
        const latestId = latestActivity?.event_id
        if (!latestId) return
        if (previousLatestId !== null && latestId !== previousLatestId) {
            const eventLabel = latestActivity.event_type === 'CHECK_IN' ? 'checked in' : 'checked out'
            toast.success(`${latestActivity.employee_name} ${eventLabel}`, {
                description: `${latestActivity.formatted_time} • ${latestActivity.employee_email}`,
                duration: 4000,
            })
        }
        setPreviousLatestId(latestId)
    }, [activities, previousLatestId])

    // Animate new entries only when the latest event id changes
    useEffect(() => {
        if (activities.length === 0) return
        const latestId = activities[0].event_id
        if (previousLatestId === null) {
            setPreviousLatestId(latestId)
            return
        }

        if (latestId && latestId !== previousLatestId) {
            setAnimatingIds(prev => [latestId, ...prev])
            setPreviousLatestId(latestId)
            const timeout = setTimeout(() => {
                setAnimatingIds(prev => prev.filter(id => id !== latestId))
            }, 800)
            return () => clearTimeout(timeout)
        }
    }, [activities, previousLatestId])


    // Load full employee list (so we can show employees with no activity today)
    const { employees: allEmployees = [], isLoading: employeesLoading } = useEmployees()
    // Map employees for selector and merging with activities
    const employees = useMemo(() => {
        return (allEmployees || [])
            .filter(e => e.is_active)
            .map(e => ({ employee_id: e.employee_id, name: e.name, email: e.email }))
    }, [allEmployees])

    // Debounce search input to avoid jitter when typing
    useEffect(() => {
        const id = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 220)
        return () => clearTimeout(id)
    }, [searchQuery])

    // Filter employees in dropdown based on search
    const filteredDropdownEmployees = useMemo(() => {
        const q = employeeFilterSearch.toLowerCase()
        return employees.filter(emp =>
            emp.name.toLowerCase().includes(q) || (emp.email || '').toLowerCase().includes(q)
        )
    }, [employees, employeeFilterSearch])

    // Toggle employee selection
    const handleToggleEmployee = (employeeId: number) => {
        setSelectedEmployeeIds(prev =>
            prev.includes(employeeId)
                ? prev.filter(id => id !== employeeId)
                : [...prev, employeeId]
        )
    }

    // Select/deselect all filtered employees
    const handleSelectAll = () => {
        if (selectedEmployeeIds.length === filteredDropdownEmployees.length) {
            setSelectedEmployeeIds([])
        } else {
            setSelectedEmployeeIds(filteredDropdownEmployees.map(emp => emp.employee_id))
        }
    }

    // Clear all selections
    const handleClearSelection = () => {
        setSelectedEmployeeIds([])
    }

    // Filter employees by search query and selected employees (search against name/email)
    const filteredEmployees = useMemo(() => {
        const q = debouncedQuery.toLowerCase()
        return employees.filter(emp => {
            const matchesSearch = !q || emp.name.toLowerCase().includes(q) || (emp.email || '').toLowerCase().includes(q)
            const matchesSelected = selectedEmployeeIds.length === 0 || selectedEmployeeIds.includes(emp.employee_id)
            return matchesSearch && matchesSelected
        })
    }, [employees, debouncedQuery, selectedEmployeeIds])

    // Also compute filtered activities (used for counts and some logic)
    const filteredActivities = useMemo(() => {
        const q = debouncedQuery.toLowerCase()
        return activities.filter(activity => {
            const matchesSearch = !q || activity.employee_name.toLowerCase().includes(q) || activity.employee_email.toLowerCase().includes(q)
            const matchesSelected = selectedEmployeeIds.length === 0 || selectedEmployeeIds.includes(activity.employee_id)
            return matchesSearch && matchesSelected
        })
    }, [activities, debouncedQuery, selectedEmployeeIds])

    // Build latest session (pair of check-in/check-out) per employee from filtered activities,
    // but ensure we include employees who have no activities today (placeholder rows)
    const { sessionsByEmployee, sessionsMap } = useMemo(() => {
        const map = new Map<number, ActivityEvent[] | any[]>()
        // group filtered activities by employee
        activities.forEach(a => {
            const q = debouncedQuery.toLowerCase()
            // apply same search/filtering rules to activities so counts remain consistent with filters
            const matchesSearch = !q || a.employee_name.toLowerCase().includes(q) || a.employee_email.toLowerCase().includes(q)
            const matchesSelected = selectedEmployeeIds.length === 0 || selectedEmployeeIds.includes(a.employee_id)
            if (!matchesSearch || !matchesSelected) return
            const arr = map.get(a.employee_id) || []
            arr.push(a)
            map.set(a.employee_id, arr)
        })

        type SessionRow = {
            employee_id: number
            employee_name: string
            check_in?: ActivityEvent | null
            check_out?: ActivityEvent | null
            durationMinutes?: number | null
            firstCheckIn?: ActivityEvent | null
            lastCheckOut?: ActivityEvent | null
            totalDurationMinutes?: number | null
            eventsCount?: number
            checkIns?: number
            checkOuts?: number
            expandable?: boolean
        }

        const rows: SessionRow[] = []
        const sessionsMap = new Map<number, SessionRow[]>()

        // iterate over filteredEmployees to ensure employees with no events are included
        filteredEmployees.forEach(emp => {
            const employee_id = emp.employee_id
            const events = map.get(employee_id) || []
            // Sort ascending: primary by timestamp, secondary by type (CHECK_OUT before CHECK_IN for same timestamp)
            // This ensures proper pairing when a session ends at the same time another begins
            events.sort((a, b) => {
                const timeCompare = new Date(a.event_timestamp).getTime() - new Date(b.event_timestamp).getTime()
                if (timeCompare !== 0) return timeCompare
                // Same timestamp: CHECK_OUT should come before CHECK_IN
                if (a.event_type === 'CHECK_OUT' && b.event_type === 'CHECK_IN') return -1
                if (a.event_type === 'CHECK_IN' && b.event_type === 'CHECK_OUT') return 1
                return 0
            })
            let checkInEvent: any | null = null
            const sessions: SessionRow[] = []

            events.forEach(ev => {
                if (ev.event_type === 'CHECK_IN') {
                    // record check-in for pairing
                    checkInEvent = ev
                } else if (ev.event_type === 'CHECK_OUT') {
                    if (checkInEvent) {
                        // pair with previous check-in
                        sessions.push({
                            employee_id,
                            employee_name: ev.employee_name,
                            check_in: checkInEvent,
                            check_out: ev,
                            durationMinutes: Math.abs(differenceInMinutes(new Date(ev.event_timestamp), new Date(checkInEvent.event_timestamp)))
                        })
                        checkInEvent = null
                    } else {
                        // checkout without an open check-in: push as single entry
                        sessions.push({
                            employee_id,
                            employee_name: ev.employee_name,
                            check_in: null,
                            check_out: ev,
                            durationMinutes: null
                        })
                    }
                }
            })

            // if there's an open check-in without checkout, push it
            if (checkInEvent) {
                sessions.push({
                    employee_id,
                    employee_name: checkInEvent.employee_name,
                    check_in: checkInEvent,
                    check_out: null,
                    durationMinutes: null
                })
            }

            // count events for expand rules
            const checkIns = events.filter((ev: any) => ev.event_type === 'CHECK_IN').length
            const checkOuts = events.filter((ev: any) => ev.event_type === 'CHECK_OUT').length
            const eventsCount = events.length

            // store all sessions in the sessionsMap
            sessionsMap.set(employee_id, sessions)
            // take the latest session if exists, otherwise push placeholder row so employee appears
            const latest = sessions.length > 0 ? sessions[sessions.length - 1] : null
            const expandable = sessions.length > 1
            if (latest) {
                latest.eventsCount = eventsCount
                latest.checkIns = checkIns
                latest.checkOuts = checkOuts
                latest.expandable = expandable
                rows.push(latest)
            } else {
                rows.push({
                    employee_id,
                    employee_name: emp.name,
                    check_in: null,
                    check_out: null,
                    durationMinutes: null,
                    firstCheckIn: null,
                    lastCheckOut: null,
                    totalDurationMinutes: null,
                    eventsCount,
                    checkIns,
                    checkOuts,
                    expandable: false,
                })
            }
        })

        // compute first/last totals for each employee (first check-in, last check-out, and total duration excluding open sessions)
        rows.forEach(row => {
            const employeeSessions = sessionsMap.get(row.employee_id) || []
            // earliest check-in event
            const firstCheckIn = employeeSessions.find((s: any) => s.check_in)?.check_in ?? null
            // latest check-out event
            const lastCheckOut = [...employeeSessions].reverse().find((s: any) => s.check_out)?.check_out ?? null
            // total duration across closed sessions only
            const totalDuration = employeeSessions.reduce((acc: number, s: any) => acc + (s.durationMinutes || 0), 0)

            row.firstCheckIn = firstCheckIn
            row.lastCheckOut = lastCheckOut
            row.totalDurationMinutes = totalDuration > 0 ? totalDuration : null
        })

        // sort rows by last event time desc — rows without timestamps fall to the bottom
        rows.sort((a, b) => {
            const aTime = a.check_out?.event_timestamp ?? a.check_in?.event_timestamp ?? null
            const bTime = b.check_out?.event_timestamp ?? b.check_in?.event_timestamp ?? null
            if (!aTime && !bTime) return 0
            if (!aTime) return 1
            if (!bTime) return -1
            return new Date(bTime).getTime() - new Date(aTime).getTime()
        })

        return { sessionsByEmployee: rows, sessionsMap }
    }, [activities, debouncedQuery, selectedEmployeeIds, filteredEmployees])

    // Auto-collapse expanded row if it becomes non-expandable (e.g., filters changed)
    useEffect(() => {
        if (!expandedEmployeeId) return
        const currentRow = sessionsByEmployee.find(r => r.employee_id === expandedEmployeeId)
        if (!currentRow || !currentRow.expandable) {
            setExpandedEmployeeId(null)
        }
    }, [expandedEmployeeId, sessionsByEmployee])

    const arrivalsCount = filteredActivities.filter(a => a.event_type === 'CHECK_IN').length
    const departuresCount = filteredActivities.filter(a => a.event_type === 'CHECK_OUT').length
    const sessionsTotal = Array.from(sessionsMap.values()).reduce((acc, arr) => acc + (arr?.length || 0), 0)
    const lastUpdatedLabel = activities.length > 0 ? formatDistanceToNow(new Date(activities[0].event_timestamp), { addSuffix: true }) : ''
    const lastUpdatedExact = activities.length > 0 ? format(new Date(activities[0].event_timestamp), 'PPpp') : ''

    if (isLoading) {
        return (
            <Card className="col-span-full">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                        Live Activity Feed
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {[1, 2, 3].map(i => (
                            <Skeleton key={i} className="h-12 w-full" />
                        ))}
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="col-span-full border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-background">
            <CardHeader className="pb-3 border-b border-emerald-500/20">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
                            {isFetching && (
                                <div className="ml-2 h-2 w-2 bg-green-400 rounded-full animate-pulse" title="syncing"></div>
                            )}
                            <CardTitle className="text-lg">Live Activity Feed</CardTitle>
                        </div>
                        <span className="text-xs text-muted-foreground font-medium">{filteredActivities.length} of {activities.length} updates</span>
                        {activities.length > 0 && (
                            <div className="text-sm text-muted-foreground ml-3 flex items-center gap-3">
                                <span title={lastUpdatedExact}>
                                    Updated: <strong className="text-foreground">{lastUpdatedLabel}</strong>
                                </span>
                                {filteredActivities.length > 0 && filteredActivities[0].event_id !== activities[0].event_id && (
                                    <span className="ml-2">• Filter: <strong className="text-foreground">{filteredActivities[0].formatted_time}</strong></span>
                                )}
                                <div className="flex items-center gap-2">
                                    <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">{arrivalsCount} Arrivals</Badge>
                                    <Badge className="bg-orange-500/20 text-orange-400 border border-orange-500/30">{departuresCount} Departures</Badge>
                                    <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30">{sessionsTotal} Sessions</Badge>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {/* compact summary */}
                        <button
                            disabled={isFetching}
                            onClick={() => refetch()}
                            className={cn('p-2 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg transition-colors inline-flex items-center gap-2', isFetching && 'opacity-70 pointer-events-none')}
                            aria-label="Refresh activity feed"
                            aria-busy={isFetching}
                            title={isFetching ? 'Refreshing...' : 'Refresh'}
                        >
                            <RefreshCw className={cn('h-4 w-4 text-green-600 dark:text-green-400', isFetching && 'animate-spin')} />
                            {isFetching && <span className="text-xs text-green-600 dark:text-green-400">Refreshing</span>}
                        </button>
                    </div>
                </div>

                {/* Search Bar and Employee Selector */}
                <div className="flex items-center gap-2">
                    <Popover open={employeeFilterOpen} onOpenChange={setEmployeeFilterOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                size="sm"
                                className={cn(
                                    "min-w-[10rem] justify-between bg-card border-emerald-500/30",
                                    selectedEmployeeIds.length > 0 && "border-emerald-500 bg-emerald-500/10"
                                )}
                            >
                                <div className="flex items-center gap-2">
                                    <Users className="h-4 w-4 text-muted-foreground" />
                                    <span className="truncate">
                                        {selectedEmployeeIds.length === 0
                                            ? 'All employees'
                                            : selectedEmployeeIds.length === 1
                                                ? employees.find(e => e.employee_id === selectedEmployeeIds[0])?.name || '1 selected'
                                                : `${selectedEmployeeIds.length} selected`}
                                    </span>
                                </div>
                                <ChevronDown className="h-4 w-4 text-slate-400" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-72 p-0" align="start">
                            <div className="p-2 border-b border-border/50">
                                <div className="relative">
                                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input
                                        placeholder="Search employees..."
                                        value={employeeFilterSearch}
                                        onChange={(e) => setEmployeeFilterSearch(e.target.value)}
                                        className="pl-8 h-8 text-sm"
                                    />
                                </div>
                            </div>

                            {/* Select All / Clear */}
                            <div className="flex items-center justify-between p-2 border-b border-border/50 bg-muted/50">
                                <div
                                    className="flex items-center gap-2 cursor-pointer hover:text-green-600"
                                    onClick={handleSelectAll}
                                >
                                    <Checkbox
                                        checked={filteredDropdownEmployees.length > 0 && selectedEmployeeIds.length === filteredDropdownEmployees.length}
                                        className="data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                                    />
                                    <span className="text-sm font-medium">
                                        Select All ({filteredDropdownEmployees.length})
                                    </span>
                                </div>
                                {selectedEmployeeIds.length > 0 && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleClearSelection}
                                        className="h-6 px-2 text-xs text-muted-foreground hover:text-red-400"
                                    >
                                        Clear
                                    </Button>
                                )}
                            </div>

                            {/* Employee List */}
                            <ScrollArea className="h-[200px]">
                                <div className="p-1">
                                    {filteredDropdownEmployees.length > 0 ? (
                                        filteredDropdownEmployees.map(emp => {
                                            const isSelected = selectedEmployeeIds.includes(emp.employee_id)
                                            return (
                                                <div
                                                    key={emp.employee_id}
                                                    className={cn(
                                                        "flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors",
                                                        isSelected
                                                            ? "bg-emerald-500/10"
                                                            : "hover:bg-muted/50"
                                                    )}
                                                    onClick={() => handleToggleEmployee(emp.employee_id)}
                                                >
                                                    <Checkbox
                                                        checked={isSelected}
                                                        className="data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium truncate">{emp.name}</p>
                                                        <p className="text-xs text-muted-foreground truncate">{emp.email}</p>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    ) : (
                                        <div className="py-6 text-center text-sm text-muted-foreground">
                                            No employees found
                                        </div>
                                    )}
                                </div>
                            </ScrollArea>

                            {/* Footer with count */}
                            {selectedEmployeeIds.length > 0 && (
                                <div className="p-2 border-t border-border/50 bg-emerald-500/10">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-emerald-400">
                                            {selectedEmployeeIds.length} employee{selectedEmployeeIds.length !== 1 ? 's' : ''} selected
                                        </span>
                                        <Button
                                            size="sm"
                                            className="h-6 px-2 text-xs bg-green-600 hover:bg-green-700"
                                            onClick={() => setEmployeeFilterOpen(false)}
                                        >
                                            Apply Filter
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </PopoverContent>
                    </Popover>

                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Search by employee name or email..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="pl-10 pr-10 bg-card border-emerald-500/30 focus:border-emerald-500"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 hover:text-foreground text-muted-foreground"
                                aria-label="Clear search"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
            </CardHeader>

            <CardContent className="pt-0 min-h-[160px]">
                {employees.length === 0 && (
                    <div className="py-8 text-center">
                        <div className="h-12 w-12 bg-muted/50 rounded-full mx-auto flex items-center justify-center mb-3">
                            <LogIn className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <p className="text-muted-foreground text-sm">No employees found</p>
                    </div>
                )}
                {employees.length > 0 && filteredEmployees.length === 0 && (
                    <div className="py-8 text-center">
                        <p className="text-muted-foreground text-sm">No matching employees found</p>
                    </div>
                )}
                {filteredEmployees.length > 0 && (
                    <div className="overflow-x-auto">
                        { /* show the table for employees (including those with no activity) */}
                        <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-md">
                            <table className="w-full text-sm table-auto border-collapse">
                                <thead>
                                    <tr className="text-left border-b border-border/50 sticky top-0 bg-card/90 backdrop-blur-sm z-10">
                                        <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Employee</th>
                                        <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">First Check-in</th>
                                        <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Last Check-out</th>
                                        <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 border-x border-border/10">Sessions</th>
                                        <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Total Duration</th>
                                        <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sessionsByEmployee.map(row => (
                                        <React.Fragment key={row.employee_id}>
                                            <tr className="border-b border-border/30 hover:bg-muted/50 even:bg-muted/30 odd:bg-card">
                                                <td className="py-3 px-3">
                                                    <div className="flex flex-col">
                                                        <div className="flex items-center gap-2">
                                                            {(row.expandable) ? (
                                                                <button
                                                                    onClick={() => {
                                                                        if (!row.expandable) return
                                                                        setExpandedEmployeeId(prev => prev === row.employee_id ? null : row.employee_id)
                                                                    }}
                                                                    className="text-left inline-flex items-center gap-2"
                                                                    aria-expanded={expandedEmployeeId === row.employee_id}
                                                                    aria-controls={`employee-sessions-${row.employee_id}`}
                                                                    id={`employee-name-${row.employee_id}`}
                                                                >
                                                                    <span className="font-bold text-base text-foreground underline decoration-dotted decoration-1">{row.employee_name}</span>
                                                                    <ChevronDown className={cn('w-4 h-4 text-slate-400 transform transition-transform', expandedEmployeeId === row.employee_id && 'rotate-180')} />
                                                                </button>
                                                            ) : (
                                                                <span className="font-bold text-base text-foreground">{row.employee_name}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 text-emerald-400 font-medium">
                                                    {row.firstCheckIn ? row.firstCheckIn.formatted_time : '—'}
                                                </td>
                                                <td className="py-3 px-3 text-red-400 font-medium">
                                                    {row.lastCheckOut ? row.lastCheckOut.formatted_time : <span className="text-slate-400">—</span>}
                                                </td>
                                                <td className="py-3 px-3 text-blue-400 font-medium">
                                                    {(sessionsMap.get(row.employee_id) || []).length}
                                                </td>
                                                <td className="py-3 px-3 text-blue-400 font-medium">
                                                    {row.totalDurationMinutes != null ? `${Math.floor(row.totalDurationMinutes / 60)}h ${row.totalDurationMinutes % 60}m` : '—'}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {row.lastCheckOut?.formatted_date ?? row.firstCheckIn?.formatted_date ?? format(profile?.serverDate ? new Date(profile.serverDate) : new Date(), 'PP')}
                                                </td>
                                            </tr>
                                            {row.expandable && expandedEmployeeId === row.employee_id && (
                                                <tr className="bg-muted/50">
                                                    <td colSpan={6} className="py-2 px-3">
                                                        <div id={`employee-sessions-${row.employee_id}`} role="region" aria-labelledby={`employee-name-${row.employee_id}`} className="w-full">
                                                            <div className="text-xs text-foreground">Sessions for today</div>
                                                            <div className={cn('mt-2 overflow-hidden transition-[max-height] duration-300', expandedEmployeeId === row.employee_id ? 'max-h-72' : 'max-h-0')}>
                                                                <table className="w-full text-sm table-auto">
                                                                    <thead>
                                                                        <tr className="text-left border-b border-border/30">
                                                                            <th className="py-2 px-3">Check-in</th>
                                                                            <th className="py-2 px-3">Check-out</th>
                                                                            <th className="py-2 px-3">Duration</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {(sessionsMap.get(row.employee_id) || []).map((s, idx) => (
                                                                            <tr key={idx} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                                                                                <td className="py-2 px-3 text-emerald-400 font-medium">{s.check_in ? s.check_in.formatted_time : '—'}</td>
                                                                                <td className="py-2 px-3 text-red-400 font-medium">{s.check_out ? s.check_out.formatted_time : '—'}</td>
                                                                                <td className="py-2 px-3 text-blue-400 font-medium">{s.durationMinutes != null ? `${Math.floor(s.durationMinutes / 60)}h ${s.durationMinutes % 60}m` : '—'}</td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
