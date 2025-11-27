import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'

export interface AttendanceEvent {
    event_id: number
    employee_id: number
    event_type: 'CHECK_IN' | 'CHECK_OUT'
    event_timestamp: string
    event_source?: 'SYSTEM' | 'MANUAL'
    created_at: string
}

export function useRecentActivity(limit = 10) {
    const supabase = createClient()
    const { profile } = useAuth()

    const { data: events, isLoading } = useQuery({
        queryKey: ['recent-activity', profile?.employee_id, limit],
        queryFn: async () => {
            if (!profile?.employee_id) return []

            const { data, error } = await supabase
                .from('AttendanceEvents')
                .select('*')
                .eq('employee_id', profile.employee_id)
                .order('event_timestamp', { ascending: false })
                .limit(limit)

            if (error) throw error
            return data as AttendanceEvent[]
        },
        enabled: !!profile?.employee_id,
    })

    return {
        events,
        isLoading,
    }
}
