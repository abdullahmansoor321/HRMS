import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'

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

export function useAdminActivityFeed() {
    const supabase = createClient()
    const { profile } = useAuth()

    const { data: activities, isLoading, isFetching, error, refetch } = useQuery<ActivityEvent[], Error>({
        queryKey: ['admin-activity-feed', profile?.serverDate],
        queryFn: async () => {
            // Use server date from auth-me response
            const today = profile?.serverDate || new Date().toISOString().split('T')[0]
            const startOfDay = `${today}T00:00:00`
            const endOfDay = `${today}T23:59:59`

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
                .gte('event_timestamp', startOfDay)
                .lte('event_timestamp', endOfDay)
                .order('event_timestamp', { ascending: false })

            if (eventsError) throw eventsError

            // Transform and format the data
            // Timestamps from DB are in ISO format, safe to parse directly
            const formattedEvents: ActivityEvent[] = (events || []).map((event: any) => ({
                event_id: event.event_id,
                employee_id: event.employee_id,
                employee_name: event.Employees?.name || 'Unknown',
                employee_email: event.Employees?.email || 'N/A',
                event_type: event.event_type,
                event_timestamp: event.event_timestamp,
                formatted_time: format(new Date(event.event_timestamp), 'hh:mm a'),
                formatted_date: format(new Date(event.event_timestamp), 'PP'),
            }))

            return formattedEvents
        },
        enabled: !!profile?.serverDate,
        staleTime: 5000, // 5 seconds - keep fresh but not excessive
        refetchInterval: 10000, // Auto-refresh every 10 seconds for live updates
        refetchOnWindowFocus: true,
    })

    // Keep a local cache of recent activities so the UI doesn't flash empty
    const [cachedActivities, setCachedActivities] = useState<ActivityEvent[]>([])
    useEffect(() => {
        // Update the cache when the fetch is complete (not on intermediate fetching states)
        if (typeof activities !== 'undefined' && !isFetching) {
            setCachedActivities(activities || [])
        }
    }, [activities, isFetching])

    return {
        activities: activities ?? cachedActivities ?? [],
        isLoading,
        isFetching,
        error,
        refetch,
    }
}
