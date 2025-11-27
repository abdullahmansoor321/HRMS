import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface PendingRequest {
    request_id: number
    employee_id: number
    date_of_entry: string
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string
    reason: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    created_at: string
    employee: {
        name: string
        email: string
    }
}

export function useApproverRequests() {
    const supabase = createClient()

    const { data: requests, isLoading, error } = useQuery({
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
                throw new Error(error.error || 'Failed to fetch requests')
            }

            return response.json() as Promise<PendingRequest[]>
        },
    })

    return { requests, isLoading, error }
}
