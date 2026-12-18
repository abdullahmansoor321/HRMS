import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { TeamSummary, AttendanceEvent } from '@/types/api'
import { useAuth } from '@/contexts/AuthContext'
import { attendanceDay, attendanceInstant, attendanceWallClockBounds } from '@/lib/attendance-day'

export function useAllTeamsDailySummary(date?: string) {
    const supabase = createClient()
    const { profile } = useAuth()
    const [localToday] = useState(() => attendanceDay(Date.now()))
    const dateStr = date || profile?.serverDate || localToday

    const { data: teams, isLoading, error, refetch } = useQuery({
        queryKey: ['team-presence-summary', profile?.employee_id, dateStr],
        queryFn: async () => {
            // 1. Fetch all teams
            const { data: teamList, error: teamError } = await supabase
                .from('Teams')
                .select('team_id, team_name')

            if (teamError) throw teamError

            // 2. Fetch all active employees with their team
            const { data: employees, error: empError } = await supabase
                .from('Employees')
                .select('employee_id, team_id')
                .eq('is_active', true)

            if (empError) throw empError

            const { start, end } = attendanceWallClockBounds(dateStr)

            const { data: events, error: eventsError } = await supabase
                .from('AttendanceEvents')
                .select('event_id, employee_id, event_type, event_timestamp')
                .gte('event_timestamp', start)
                .lt('event_timestamp', end)

            if (eventsError) throw eventsError

            // 4. Aggregate data by team
            const teamMap = new Map<number, TeamSummary>()

            // Initialize map with teams
            teamList?.forEach(t => {
                teamMap.set(t.team_id, {
                    team_id: t.team_id,
                    team_name: t.team_name,
                    total_employees: 0,
                    present_today: 0,
                    absent_today: 0,
                    avg_worked_hours: 0,
                })
            })

            // Group employees by team (including unassigned active employees so totals reconcile with org counts)
            const activeEmployeeIds = new Set<number>()
            const empTeamMap = new Map<number, number>() // employee_id -> team_id (0 = Unassigned)
            employees?.forEach(e => {
                activeEmployeeIds.add(e.employee_id)
                const resolvedTeamId = e.team_id && teamMap.has(e.team_id) ? e.team_id : 0
                if (resolvedTeamId === 0 && !teamMap.has(0)) {
                    teamMap.set(0, {
                        team_id: 0,
                        team_name: 'Unassigned',
                        total_employees: 0,
                        present_today: 0,
                        absent_today: 0,
                        avg_worked_hours: 0,
                    })
                }
                const summary = teamMap.get(resolvedTeamId)!
                summary.total_employees++
                empTeamMap.set(e.employee_id, resolvedTeamId)
            })

            // Group today's events to derive current presence from each active employee's last event.
            const presentEmployees = new Set<number>()
            const empEvents = new Map<number, AttendanceEvent[]>()

            events?.forEach(e => {
                if (!activeEmployeeIds.has(e.employee_id)) return
                if (!Number.isFinite(attendanceInstant(e.event_timestamp))) {
                    throw new Error('Team summary returned an invalid attendance timestamp.')
                }
                if (!empEvents.has(e.employee_id)) {
                    empEvents.set(e.employee_id, [])
                }
                empEvents.get(e.employee_id)?.push(e)
            })

            empEvents.forEach((employeeEvents, employeeId) => {
                employeeEvents.sort((a, b) => {
                    const timeDifference = attendanceInstant(a.event_timestamp) - attendanceInstant(b.event_timestamp)
                    return timeDifference || a.event_id - b.event_id
                })
                if (employeeEvents[employeeEvents.length - 1]?.event_type === 'CHECK_IN') {
                    presentEmployees.add(employeeId)
                }
            })

            // Update presence counts
            presentEmployees.forEach(empId => {
                const teamId = empTeamMap.get(empId)
                if (teamId !== undefined && teamMap.has(teamId)) {
                    teamMap.get(teamId)!.present_today++
                }
            })

            // Calculate closed-session hours per employee and aggregate to team.
            const teamHours = new Map<number, { total: number, count: number }>()

            empEvents.forEach((evts, empId) => {
                const teamId = empTeamMap.get(empId)
                if (teamId === undefined || !teamMap.has(teamId)) return

                let workedMs = 0
                let lastCheckIn: Date | null = null

                evts.forEach(e => {
                    if (e.event_type === 'CHECK_IN') {
                        lastCheckIn = new Date(attendanceInstant(e.event_timestamp))
                    } else if (e.event_type === 'CHECK_OUT' && lastCheckIn) {
                        workedMs += attendanceInstant(e.event_timestamp) - lastCheckIn.getTime()
                        lastCheckIn = null
                    }
                })

                if (workedMs > 0) {
                    const hours = workedMs / (1000 * 60 * 60)

                    if (!teamHours.has(teamId)) {
                        teamHours.set(teamId, { total: 0, count: 0 })
                    }
                    const th = teamHours.get(teamId)!
                    th.total += hours
                    th.count++
                }
            })

            // Finalize team summaries
            teamMap.forEach(summary => {
                summary.absent_today = summary.total_employees - summary.present_today

                const hoursData = teamHours.get(summary.team_id)
                if (hoursData && hoursData.count > 0) {
                    summary.avg_worked_hours = Number((hoursData.total / hoursData.count).toFixed(1))
                }
            })

            return Array.from(teamMap.values())
        },
        enabled: !!profile?.employee_id,
    })

    return {
        teams,
        isLoading,
        error,
        refetch,
    }
}
