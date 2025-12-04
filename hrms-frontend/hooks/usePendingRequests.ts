import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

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
    Employees: {
        name: string
        email: string
        Teams: {
            team_name: string
        } | null
    }
}

export function usePendingRequests() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: requests, isLoading, error, refetch } = useQuery({
        queryKey: ['pending-requests'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('MissingEntryRequests')
                .select(`
                    *,
                    Employees (
                        name,
                        email,
                        Teams (team_name)
                    )
                `)
                .eq('status', 'PENDING')
                .order('created_at', { ascending: true })

            if (error) throw error
            return data as PendingRequest[]
        },
        staleTime: 3000, // Data considered stale after 3 seconds - critical for admins
        refetchInterval: 8000, // Auto-refresh every 8 seconds for responsive request list
        refetchOnWindowFocus: true, // Always refresh when user returns
    })

    const approveRequest = useMutation({
        mutationFn: async (request_id: number) => {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-approve`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({ request_id }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to approve request')
            }

            return response.json()
        },
        onSuccess: () => {
            // Invalidate all related queries for seamless UX
            queryClient.invalidateQueries({ queryKey: ['pending-requests'] })
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
            queryClient.invalidateQueries({ queryKey: ['my-missing-entry-requests'] })
            queryClient.invalidateQueries({ queryKey: ['attendance'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['recent-activity'] })
            toast.success('Request approved successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to approve request', { description: error.message })
        },
    })

    const rejectRequest = useMutation({
        mutationFn: async (request_id: number) => {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-reject`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({ request_id }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to reject request')
            }

            return response.json()
        },
        onSuccess: () => {
            // Invalidate all related queries
            queryClient.invalidateQueries({ queryKey: ['pending-requests'] })
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
            queryClient.invalidateQueries({ queryKey: ['my-missing-entry-requests'] })
            queryClient.invalidateQueries({ queryKey: ['recent-activity'] })
            toast.success('Request rejected')
        },
        onError: (error: Error) => {
            toast.error('Failed to reject request', { description: error.message })
        },
    })

    return { 
        requests, 
        isLoading, 
        error, 
        refetch,
        approveRequest, 
        rejectRequest 
    }
}
