import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { startOfDay, endOfDay, format } from 'date-fns'
import { TeamSummary, AttendanceEvent } from '@/types/api'
import { parsePKT, getPKTNow } from '@/lib/utils'

export function useTeamSummary(date?: string) {
    const supabase = createClient()
    const targetDate = date ? new Date(date) : getPKTNow()
    const dateStr = format(targetDate, 'yyyy-MM-dd')

    const { data: teams, isLoading, error } = useQuery({
        queryKey: ['team-summary', dateStr],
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

            // 3. Fetch today's attendance events
            const start = startOfDay(targetDate).toISOString()
            const end = endOfDay(targetDate).toISOString()

            const { data: events, error: eventsError } = await supabase
                .from('AttendanceEvents')
                .select('event_id, employee_id, event_type, event_timestamp')
                .gte('event_timestamp', start)
                .lte('event_timestamp', end)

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
                    late_count: 0,
                    avg_worked_hours: 0,
                    violations_count: 0
                })
            })

            // Group employees by team
            const empTeamMap = new Map<number, number>() // employee_id -> team_id
            employees?.forEach(e => {
                if (e.team_id && teamMap.has(e.team_id)) {
                    const summary = teamMap.get(e.team_id)!
                    summary.total_employees++
                    empTeamMap.set(e.employee_id, e.team_id)
                }
            })

            // Process events to calculate presence and hours
            const presentEmployees = new Set<number>()
            const empEvents = new Map<number, AttendanceEvent[]>()

            events?.forEach(e => {
                if (e.event_type === 'CHECK_IN') {
                    presentEmployees.add(e.employee_id)
                }

                if (!empEvents.has(e.employee_id)) {
                    empEvents.set(e.employee_id, [])
                }
                empEvents.get(e.employee_id)?.push(e)
            })

            // Update presence counts
            presentEmployees.forEach(empId => {
                const teamId = empTeamMap.get(empId)
                if (teamId && teamMap.has(teamId)) {
                    teamMap.get(teamId)!.present_today++
                }
            })

            // Calculate hours per employee and aggregate to team
            const teamHours = new Map<number, { total: number, count: number }>()

            empEvents.forEach((evts, empId) => {
                const teamId = empTeamMap.get(empId)
                if (!teamId || !teamMap.has(teamId)) return

                // Calculate hours for this employee
                evts.sort((a, b) => parsePKT(a.event_timestamp).getTime() - parsePKT(b.event_timestamp).getTime())

                let workedMs = 0
                let lastCheckIn: Date | null = null

                evts.forEach(e => {
                    if (e.event_type === 'CHECK_IN') {
                        lastCheckIn = parsePKT(e.event_timestamp)
                    } else if (e.event_type === 'CHECK_OUT' && lastCheckIn) {
                        workedMs += parsePKT(e.event_timestamp).getTime() - lastCheckIn.getTime()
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
    })

    return {
        teams,
        isLoading,
        error,
    }
}
