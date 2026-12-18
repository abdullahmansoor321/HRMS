import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import { attendanceDay, attendanceInstant, attendanceShortDate, attendanceTime, attendanceWallClockBounds } from '@/lib/attendance-day'

export interface ActivityEvent {
    event_id: number
    employee_id: number
    employee_name: string
    employee_email: string
    event_type: 'CHECK_IN' | 'CHECK_OUT'
    event_timestamp: string
    formatted_time: string
    formatted_date: string
}

interface ActivityEventRow {
    event_id: number
    employee_id: number
    event_timestamp: string
    event_type: ActivityEvent['event_type']
    Employees: {
        name: string | null
        email: string | null
    } | {
        name: string | null
        email: string | null
    }[] | null
}

export function useAdminActivityFeed() {
    const supabase = createClient()
    const { profile } = useAuth()

    const { data: activities, isLoading, isFetching, error, refetch } = useQuery<ActivityEvent[], Error>({
        queryKey: ['admin-activity-feed', profile?.employee_id, profile?.serverDate],
        queryFn: async () => {
            const today = profile?.serverDate || attendanceDay(Date.now())
            const { start, end } = attendanceWallClockBounds(today)

            // Get all check-in/check-out events for today with employee details
            const { data: events, error: eventsError } = await supabase
                .from('AttendanceEvents')
                .select(`
                    event_id,
                    employee_id,
                    event_timestamp,
                    event_type,
                    Employees!inner(
                        employee_id,
                        name,
                        email,
                        is_active
                    )
                `)
                .eq('Employees.is_active', true)
                .gte('event_timestamp', start)
                .lt('event_timestamp', end)
                .order('event_timestamp', { ascending: false })
                .limit(100)

            if (eventsError) throw eventsError

            // Format event dates in the attendance timezone before rendering.
            const eventRows = (events ?? []) as ActivityEventRow[]
            const formattedEvents: ActivityEvent[] = eventRows.map(event => {
                const instant = attendanceInstant(event.event_timestamp)
                if (!Number.isFinite(instant)) {
                    throw new Error('Activity feed returned an invalid attendance timestamp.')
                }
                const employee = Array.isArray(event.Employees) ? event.Employees[0] : event.Employees

                return {
                    event_id: event.event_id,
                    employee_id: event.employee_id,
                    employee_name: employee?.name || 'Unknown',
                    employee_email: employee?.email || 'N/A',
                    event_type: event.event_type,
                    event_timestamp: event.event_timestamp,
                    formatted_time: attendanceTime(instant),
                    formatted_date: attendanceShortDate(attendanceDay(instant)),
                }
            })

            return formattedEvents
        },
        enabled: !!profile?.serverDate,
        staleTime: 5000, // 5 seconds - keep fresh but not excessive
        refetchInterval: 10000, // Auto-refresh every 10 seconds for live updates
        refetchOnWindowFocus: true,
    })

    return {
        activities: activities ?? [],
        hasData: typeof activities !== 'undefined',
        isLoading,
        isFetching,
        error,
        refetch,
    }
}
