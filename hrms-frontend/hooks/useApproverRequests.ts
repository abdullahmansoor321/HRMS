import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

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

export function useApproverRequests() {
    const supabase = createClient()

    const { data: requests, isLoading, error, refetch } = useQuery({
        queryKey: ['approver-requests'],
        queryFn: async () => {
            const { data: { session } } = await supabase.auth.getSession()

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
                const error = await response.json()
                throw new Error(error.message || 'Failed to fetch requests')
            }

            return response.json() as Promise<MissingEntryRequest[]>
        },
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
