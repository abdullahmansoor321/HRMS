import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface AttendancePolicy {
    policy_id: number
    policy_name: string
    is_global_default: boolean
    base_required_hours: number
    core_hours_start: string | null
    core_hours_end: string | null
    is_active: boolean
}

export function usePolicies() {
    const supabase = createClient()

    const { data: policies, isLoading, error } = useQuery({
        queryKey: ['policies'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('AttendancePolicies')
                .select('*')
                .order('policy_name', { ascending: true })

            if (error) throw error
            return data as AttendancePolicy[]
        },
        staleTime: 60000,
        refetchInterval: 120000,
    })

    return {
        policies,
        isLoading,
        error,
    }
}
