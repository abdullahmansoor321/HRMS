import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'

export interface PendingRequest {
    request_id: number
    employee_id: number
    date_of_entry: string
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string
    reason: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    reviewed_by_employee_id: number | null
    reviewed_at: string | null
    created_at: string
    updated_at: string
    employee: {
        name: string
        email: string
        Teams: {
            team_name: string
        } | null
    }
}

/**
 * Hook to fetch all pending missing entry requests.
 * Used by Admin dashboard for full visibility into all requests.
 * 
 * NOTE: For approve/reject actions, use useApprovalActions hook instead.
 */
export function usePendingRequests(options?: { enabled?: boolean }) {
    const supabase = createClient()
    const { profile } = useAuth()
    const enabled = (options?.enabled ?? true) && !!profile?.employee_id

    const { data: requests, isLoading, error, refetch } = useQuery({
        // Scoped to the signed-in reviewer so a switched account never reads another queue's cache.
        queryKey: ['pending-requests', profile?.employee_id],
        queryFn: async () => {
            // Ensure we have an active session before querying so RLS sees auth.email()
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) {
                // Return empty array while session is not available; caller can enable the query when ready
                return [] as PendingRequest[]
            }

            const { data, error } = await supabase
                .from('MissingEntryRequests')
                .select(`
                    *,
                    employee:Employees!MissingEntryRequests_employee_id_fkey (
                        name,
                        email,
                        Teams (team_name)
                    )
                `)
                .eq('status', 'PENDING')
                .order('created_at', { ascending: true })

            if (error) throw error
            // Supabase parser may wrap renamed fields; coerce via any to satisfy types
            return (data as any) as PendingRequest[]
        },
        enabled,
        staleTime: 3000, // Data considered stale after 3 seconds - critical for admins
        refetchInterval: 8000, // Auto-refresh every 8 seconds for responsive request list
        refetchOnWindowFocus: true, // Always refresh when user returns
    })

    return {
        requests,
        isLoading,
        error,
        refetch,
    }
}
