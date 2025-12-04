import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'

export interface MyMissingEntryRequest {
    request_id: number
    date_of_entry: string
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string
    reason: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    created_at: string
    reviewed_at: string | null
}

export function useMyRequests() {
    const supabase = createClient()
    const { profile } = useAuth()

    const { data: requests, isLoading, error, refetch } = useQuery({
        queryKey: ['my-missing-entry-requests', profile?.employee_id],
        queryFn: async () => {
            if (!profile?.employee_id) return []

            const { data, error } = await supabase
                .from('MissingEntryRequests')
                .select('*')
                .eq('employee_id', profile.employee_id)
                .order('created_at', { ascending: false })

            if (error) throw error
            return data as MyMissingEntryRequest[]
        },
        enabled: !!profile?.employee_id,
        staleTime: 5000, // Data considered stale after 5 seconds
        refetchInterval: 15000, // Auto-refresh every 15 seconds to catch approval updates
        refetchOnWindowFocus: true, // Refresh when tab becomes active
    })

    const pendingCount = requests?.filter(r => r.status === 'PENDING').length || 0
    const approvedCount = requests?.filter(r => r.status === 'APPROVED').length || 0
    const rejectedCount = requests?.filter(r => r.status === 'REJECTED').length || 0

    return {
        requests,
        pendingCount,
        approvedCount,
        rejectedCount,
        isLoading,
        error,
        refetch,
    }
}
