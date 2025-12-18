import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { startOfDay, endOfDay, format } from 'date-fns'
import { OrganizationSummary, AttendanceEvent } from '@/types/api'
import { parsePKT, getPKTNow } from '@/lib/utils'

export function useOrgSummary(date?: string) {
    const supabase = createClient()
    const targetDate = date ? new Date(date) : getPKTNow()
    const dateStr = format(targetDate, 'yyyy-MM-dd')

    const { data: summary, isLoading, error } = useQuery({
        queryKey: ['org-summary', dateStr],
        queryFn: async () => {
            // 1. Fetch total employees count
            const { count: totalEmployees, error: empError } = await supabase
                .from('Employees')
                .select('*', { count: 'exact', head: true })
                .eq('is_active', true)

            if (empError) throw empError

            // 2. Fetch total teams count
            const { count: totalTeams, error: teamError } = await supabase
                .from('Teams')
                .select('*', { count: 'exact', head: true })

            if (teamError) throw teamError

            // 3. Fetch today's attendance events
            const start = startOfDay(targetDate).toISOString()
            const end = endOfDay(targetDate).toISOString()

            const { data: events, error: eventsError } = await supabase
                .from('AttendanceEvents')
                .select('event_id, employee_id, event_type, event_timestamp')
                .gte('event_timestamp', start)
                .lte('event_timestamp', end)

            if (eventsError) throw eventsError

            // 4. Calculate metrics
            const uniquePresentEmployees = new Set(
                events
                    ?.filter(e => e.event_type === 'CHECK_IN')
                    .map(e => e.employee_id)
            )

            const presentToday = uniquePresentEmployees.size
            const absentToday = (totalEmployees || 0) - presentToday

            // Calculate worked hours (simplified approximation for summary)
            // Group events by employee
            const employeeEvents = new Map<number, AttendanceEvent[]>()
            events?.forEach(e => {
                if (!employeeEvents.has(e.employee_id)) {
                    employeeEvents.set(e.employee_id, [])
                }
                employeeEvents.get(e.employee_id)?.push(e)
            })

            let totalWorkedHours = 0
            let employeesWithHours = 0

            employeeEvents.forEach((evts) => {
                // Sort by time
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
                    totalWorkedHours += workedMs / (1000 * 60 * 60)
                    employeesWithHours++
                }
            })

            const avgWorkedHours = employeesWithHours > 0
                ? Number((totalWorkedHours / employeesWithHours).toFixed(1))
                : 0

            // Note: Late arrivals and violations require policy logic which is complex for client-side
            // We will use placeholders or simplified logic if needed. 
            // For now, we'll return 0 for complex policy-dependent metrics to avoid incorrect data.

            return {
                total_employees: totalEmployees || 0,
                total_teams: totalTeams || 0,
                present_today: presentToday,
                absent_today: absentToday,
                late_arrivals: 0, // Requires policy check per employee
                early_departures: 0, // Requires policy check per employee
                violations_today: 0, // Requires complex validation
                avg_worked_hours: avgWorkedHours,
            } as OrganizationSummary
        },
        staleTime: 10000,
        refetchInterval: 30000,
    })

    return {
        summary,
        isLoading,
        error,
    }
}
