import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'

export interface MissingEntryRequest {
    request_id: number
    employee_id: number
    employee_name?: string
    employee?: {
        name: string
        email: string
    }
    date_of_entry: string
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string
    reason: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    created_at: string
    reviewed_at: string | null
    reviewed_by: number | null
}

export function useApproverRequests(options?: { enabled?: boolean }) {
    const supabase = createClient()
    const { profile } = useAuth()
    const enabled = (options?.enabled ?? true) && !!profile?.employee_id

    const { data: requests, isLoading, error, refetch } = useQuery({
        // Scoped to the signed-in reviewer so a switched account never reads another queue's cache.
        queryKey: ['approver-requests', profile?.employee_id],
        queryFn: async () => {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/approver-requests`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                    },
                }
            )

            if (!response.ok) {
                const body = await response.json().catch(() => null)
                throw new Error(body?.error || body?.message || 'Failed to fetch requests')
            }

            return response.json() as Promise<MissingEntryRequest[]>
        },
        enabled,
        staleTime: 3000, // Data considered stale after 3 seconds - critical for approvers
        refetchInterval: 8000, // Auto-refresh every 8 seconds for responsive approval list
        refetchOnWindowFocus: true, // Always refresh when user returns
    })

    return {
        requests,
        isLoading,
        error,
        refetch,
    }
}
