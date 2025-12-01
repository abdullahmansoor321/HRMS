import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface MissingEntryRequest {
    request_id: number
    employee_id: number
    employee_name: string
    date_of_entry: string
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string
    reason: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    created_at: string
    reviewed_at: string | null
    reviewed_by: number | null
}

export function useApproverRequest(requestId: number | null | undefined) {
    const supabase = createClient()

    const { data, isLoading, error } = useQuery<MissingEntryRequest | null>({
        queryKey: ['approver-request', requestId],
        enabled: !!requestId,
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

            const requests = (await response.json()) as MissingEntryRequest[]
            return requests.find(r => r.request_id === requestId) ?? null
        },
        staleTime: 1000 * 30, // 30 seconds
    })

    return {
        request: data as MissingEntryRequest | null | undefined,
        isLoading,
        error,
    }
}
