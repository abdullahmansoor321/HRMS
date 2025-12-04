'use client'

import React, { useEffect, useState, useMemo } from 'react'
import { useAdminActivityFeed } from '@/hooks/useAdminActivityFeed'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LogIn, LogOut, RefreshCw, Search, X, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEmployees } from '@/hooks/useEmployees'
import { toast } from 'sonner'
import type { ActivityEvent } from '@/hooks/useAdminActivityFeed'
import { differenceInMinutes, formatDistanceToNow, format } from 'date-fns'
import { useRef } from 'react'

export function ActivityTicker() {
    const { activities, isLoading, isFetching, refetch } = useAdminActivityFeed() as {
        activities: ActivityEvent[]
        isLoading: boolean
        isFetching: boolean
        refetch: () => void
    }
    const [animatingIds, setAnimatingIds] = useState<number[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [debouncedQuery, setDebouncedQuery] = useState('')
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null)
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
        return (allEmployees || []).map(e => ({ employee_id: e.employee_id, name: e.name, email: e.email }))
    }, [allEmployees])

    // Debounce search input to avoid jitter when typing
    useEffect(() => {
        const id = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 220)
        return () => clearTimeout(id)
    }, [searchQuery])

    // Filter employees by search query and selected employee (search against name/email)
    const filteredEmployees = useMemo(() => {
        const q = debouncedQuery.toLowerCase()
        return employees.filter(emp => {
            const matchesSearch = !q || emp.name.toLowerCase().includes(q) || (emp.email || '').toLowerCase().includes(q)
            const matchesSelected = selectedEmployeeId ? emp.employee_id === selectedEmployeeId : true
            return matchesSearch && matchesSelected
        })
    }, [employees, debouncedQuery, selectedEmployeeId])

    // Also compute filtered activities (used for counts and some logic)
    const filteredActivities = useMemo(() => {
        const q = debouncedQuery.toLowerCase()
        return activities.filter(activity => {
            const matchesSearch = !q || activity.employee_name.toLowerCase().includes(q) || activity.employee_email.toLowerCase().includes(q)
            const matchesSelected = selectedEmployeeId ? activity.employee_id === selectedEmployeeId : true
            return matchesSearch && matchesSelected
        })
    }, [activities, debouncedQuery, selectedEmployeeId])

    // Build latest session (pair of check-in/check-out) per employee from filtered activities,
    // but ensure we include employees who have no activities today (placeholder rows)
    const { sessionsByEmployee, sessionsMap } = useMemo(() => {
        const map = new Map<number, ActivityEvent[] | any[]>()
        // group filtered activities by employee
        activities.forEach(a => {
            const q = debouncedQuery.toLowerCase()
            // apply same search/filtering rules to activities so counts remain consistent with filters
            const matchesSearch = !q || a.employee_name.toLowerCase().includes(q) || a.employee_email.toLowerCase().includes(q)
            const matchesSelected = selectedEmployeeId ? a.employee_id === selectedEmployeeId : true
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
            // Sort ascending so we can pair check-in then checkout
            events.sort((a, b) => new Date(a.event_timestamp).getTime() - new Date(b.event_timestamp).getTime())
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
            const expandable = sessions.length > 1 || checkIns > 1 || checkOuts > 1 || (checkIns > 0 && checkOuts > 0)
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
    }, [activities, debouncedQuery, selectedEmployeeId, filteredEmployees])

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
        <Card className="col-span-full border-green-200 bg-gradient-to-br from-green-50 to-white dark:from-green-950 dark:to-slate-950">
            <CardHeader className="pb-3 border-b border-green-200 dark:border-green-900">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
                            {isFetching && (
                                <div className="ml-2 h-2 w-2 bg-green-400 rounded-full animate-pulse" title="syncing"></div>
                            )}
                            <CardTitle className="text-lg">Live Activity Feed</CardTitle>
                        </div>
                        <span className="text-xs text-gray-500 font-medium">{filteredActivities.length} of {activities.length} updates</span>
                        {activities.length > 0 && (
                            <div className="text-sm text-slate-500 ml-3 flex items-center gap-3">
                                <span title={lastUpdatedExact}>
                                    Updated: <strong className="text-slate-700 dark:text-slate-300">{lastUpdatedLabel}</strong>
                                </span>
                                {filteredActivities.length > 0 && filteredActivities[0].event_id !== activities[0].event_id && (
                                    <span className="ml-2">• Filter: <strong className="text-slate-700 dark:text-slate-300">{filteredActivities[0].formatted_time}</strong></span>
                                )}
                                <div className="flex items-center gap-2">
                                    <Badge className="bg-green-100 text-green-700">{arrivalsCount} Arrivals</Badge>
                                    <Badge className="bg-orange-100 text-orange-700">{departuresCount} Departures</Badge>
                                    <Badge className="bg-slate-100 text-slate-700">{sessionsTotal} Sessions</Badge>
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
                    <Select onValueChange={(val) => setSelectedEmployeeId(val === 'all' ? null : Number(val))} value={selectedEmployeeId ? String(selectedEmployeeId) : 'all'}>
                        <SelectTrigger size="sm" className="min-w-[10rem]">
                            <SelectValue>
                                {selectedEmployeeId ? employees.find(e => e.employee_id === selectedEmployeeId)?.name : 'All employees'}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All employees</SelectItem>
                            {employees.map(emp => (
                                <SelectItem key={emp.employee_id} value={String(emp.employee_id)}>
                                    {emp.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Search by employee name or email..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="pl-10 pr-10 bg-white dark:bg-slate-900 border-green-200 dark:border-green-900 focus:border-green-400"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 hover:text-slate-600 dark:hover:text-slate-300"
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
                        <div className="h-12 w-12 bg-gray-100 dark:bg-gray-800 rounded-full mx-auto flex items-center justify-center mb-3">
                            <LogIn className="h-6 w-6 text-gray-400" />
                        </div>
                        <p className="text-gray-500 text-sm">No employees found</p>
                    </div>
                )}
                {employees.length > 0 && filteredEmployees.length === 0 && (
                    <div className="py-8 text-center">
                        <p className="text-gray-500 text-sm">No matching employees found</p>
                    </div>
                )}
                {filteredEmployees.length > 0 && (
                    <div className="overflow-x-auto">
                        { /* show the table for employees (including those with no activity) */}
                        <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-md">
                            <table className="w-full text-sm table-auto border-collapse">
                                <thead>
                                    <tr className="text-left border-b border-slate-200 dark:border-slate-700 sticky top-0 bg-white/90 dark:bg-slate-900/80 backdrop-blur-sm z-10">
                                        <th className="py-2 px-3">Employee</th>
                                        <th className="py-2 px-3">First Check-in</th>
                                        <th className="py-2 px-3">Last Check-out</th>
                                        <th className="py-2 px-3">Sessions</th>
                                        <th className="py-2 px-3">Total Duration</th>
                                        <th className="py-2 px-3">Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sessionsByEmployee.map(row => (
                                        <React.Fragment key={row.employee_id}>
                                            <tr className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 even:bg-slate-50 odd:bg-white dark:even:bg-slate-900/30 dark:odd:bg-slate-800">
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
                                                                    <span className="font-semibold underline decoration-dotted decoration-1">{row.employee_name}</span>
                                                                    <ChevronDown className={cn('w-4 h-4 text-slate-400 transform transition-transform', expandedEmployeeId === row.employee_id && 'rotate-180')} />
                                                                </button>
                                                            ) : (
                                                                <span className="font-semibold">{row.employee_name}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    {row.firstCheckIn ? row.firstCheckIn.formatted_time : '—'}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {row.lastCheckOut ? row.lastCheckOut.formatted_time : <span className="text-slate-400">—</span>}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {(sessionsMap.get(row.employee_id) || []).length}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {row.totalDurationMinutes != null ? `${Math.floor(row.totalDurationMinutes / 60)}h ${row.totalDurationMinutes % 60}m` : '—'}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {row.lastCheckOut?.formatted_date ?? row.firstCheckIn?.formatted_date ?? format(new Date(), 'PP')}
                                                </td>
                                            </tr>
                                            {row.expandable && expandedEmployeeId === row.employee_id && (
                                                <tr className="bg-slate-50 dark:bg-slate-900/40">
                                                    <td colSpan={6} className="py-2 px-3">
                                                        <div id={`employee-sessions-${row.employee_id}`} role="region" aria-labelledby={`employee-name-${row.employee_id}`} className="w-full">
                                                            <div className="text-xs text-slate-700 dark:text-slate-300">Sessions for today</div>
                                                            <div className={cn('mt-2 overflow-hidden transition-[max-height] duration-300', expandedEmployeeId === row.employee_id ? 'max-h-72' : 'max-h-0')}>
                                                                <table className="w-full text-sm table-auto">
                                                                    <thead>
                                                                        <tr className="text-left border-b border-slate-100 dark:border-slate-800">
                                                                            <th className="py-2 px-3">Check-in</th>
                                                                            <th className="py-2 px-3">Check-out</th>
                                                                            <th className="py-2 px-3">Duration</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {(sessionsMap.get(row.employee_id) || []).map((s, idx) => (
                                                                            <tr key={idx} className="border-b border-slate-100 dark:border-slate-800">
                                                                                <td className="py-2 px-3">{s.check_in ? s.check_in.formatted_time : '—'}</td>
                                                                                <td className="py-2 px-3">{s.check_out ? s.check_out.formatted_time : '—'}</td>
                                                                                <td className="py-2 px-3">{s.durationMinutes != null ? `${Math.floor(s.durationMinutes / 60)}h ${s.durationMinutes % 60}m` : '—'}</td>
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
