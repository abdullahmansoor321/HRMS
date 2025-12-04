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

export function useRecentActivity(limit = 10, employeeId?: number) {
    const supabase = createClient()
    const { profile } = useAuth()
    const targetEmployeeId = employeeId || profile?.employee_id

    const { data: events, isLoading, refetch } = useQuery({
        queryKey: ['recent-activity', targetEmployeeId, limit],
        queryFn: async () => {
            if (!targetEmployeeId) return []

            const { data, error } = await supabase
                .from('AttendanceEvents')
                .select('*')
                .eq('employee_id', targetEmployeeId)
                .order('event_timestamp', { ascending: false })
                .limit(limit)

            if (error) throw error
            return data as AttendanceEvent[]
        },
        enabled: !!targetEmployeeId,
        staleTime: 10000, // 10 seconds - seamless activity updates
        refetchInterval: 15000, // Poll every 15 seconds for fresh recent activity
        refetchOnWindowFocus: true, // Always refresh when user returns
    })

    return {
        events,
        isLoading,
    }
}
