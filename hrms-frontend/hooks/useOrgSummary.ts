import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { OrganizationSummary, AttendanceEvent } from '@/types/api'
import { useAuth } from '@/contexts/AuthContext'
import { attendanceDay, attendanceInstant, attendanceWallClockBounds } from '@/lib/attendance-day'

export function useOrgSummary(date?: string) {
    const supabase = createClient()
    const { profile } = useAuth()
    const [localToday] = useState(() => attendanceDay(Date.now()))
    const dateStr = date || profile?.serverDate || localToday

    const { data: summary, isLoading, isFetching, error, refetch } = useQuery({
        queryKey: ['org-summary', profile?.employee_id, dateStr],
        queryFn: async () => {
            const { data: employees, error: empError } = await supabase
                .from('Employees')
                .select('employee_id')
                .eq('is_active', true)

            if (empError) throw empError
            const activeEmployeeIds = new Set((employees ?? []).map(employee => employee.employee_id))

            const { count: totalTeams, error: teamError } = await supabase
                .from('Teams')
                .select('*', { count: 'exact', head: true })

            if (teamError) throw teamError

            const { start, end } = attendanceWallClockBounds(dateStr)

            const { data: events, error: eventsError } = await supabase
                .from('AttendanceEvents')
                .select('event_id, employee_id, event_type, event_timestamp')
                .gte('event_timestamp', start)
                .lt('event_timestamp', end)

            if (eventsError) throw eventsError

            const latestEventByEmployee = new Map<number, AttendanceEvent>()
            events?.forEach(event => {
                if (!activeEmployeeIds.has(event.employee_id)) return
                const current = latestEventByEmployee.get(event.employee_id)
                const eventTime = attendanceInstant(event.event_timestamp)
                const currentTime = current ? attendanceInstant(current.event_timestamp) : -1
                if (!Number.isFinite(eventTime)) throw new Error('Organization summary returned an invalid attendance timestamp.')
                if (!current || eventTime > currentTime || (eventTime === currentTime && event.event_id > current.event_id)) {
                    latestEventByEmployee.set(event.employee_id, event)
                }
            })
            const presentToday = [...latestEventByEmployee.values()].filter(event => event.event_type === 'CHECK_IN').length
            const totalEmployees = activeEmployeeIds.size
            const absentToday = totalEmployees - presentToday

            const employeeEvents = new Map<number, AttendanceEvent[]>()
            events?.forEach(e => {
                if (!activeEmployeeIds.has(e.employee_id)) return
                if (!employeeEvents.has(e.employee_id)) {
                    employeeEvents.set(e.employee_id, [])
                }
                employeeEvents.get(e.employee_id)?.push(e)
            })

            let totalWorkedHours = 0
            let employeesWithHours = 0

            employeeEvents.forEach((evts) => {
                evts.sort((a, b) => attendanceInstant(a.event_timestamp) - attendanceInstant(b.event_timestamp))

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
                    totalWorkedHours += workedMs / (1000 * 60 * 60)
                    employeesWithHours++
                }
            })

            const avgWorkedHours = employeesWithHours > 0
                ? Number((totalWorkedHours / employeesWithHours).toFixed(1))
                : 0

            const summary: OrganizationSummary = {
                total_employees: totalEmployees,
                total_teams: totalTeams || 0,
                present_today: presentToday,
                absent_today: absentToday,
                avg_worked_hours: avgWorkedHours,
            }
            return summary
        },
        staleTime: 10000,
        refetchInterval: 30000,
        enabled: !!profile?.employee_id,
    })

    return {
        summary,
        isLoading,
        isFetching,
        error,
        refetch,
    }
}
