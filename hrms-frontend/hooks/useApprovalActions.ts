import { createClient } from '@/lib/supabase/client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

// Shared query keys to invalidate on approval/rejection for consistency
export const APPROVAL_RELATED_QUERY_KEYS = [
    'approver-requests',
    'pending-requests',
    'my-missing-entry-requests',
    'attendance',
    'daily-summary',
    'recent-activity',
    'attendance-summary',
    'team-summary',
]

export function useApprovalActions() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    // Helper function to invalidate all related queries
    const invalidateRelatedQueries = () => {
        APPROVAL_RELATED_QUERY_KEYS.forEach(queryKey => {
            queryClient.invalidateQueries({ queryKey: [queryKey] })
        })
    }

    // Silent approve - no toast, for use in batch/session operations
    const approveSilentMutation = useMutation({
        mutationFn: async (requestId: number) => {
            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-approve`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ request_id: requestId }),
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || errorData.message || 'Failed to approve request')
            }

            return response.json()
        },
        onSuccess: () => {
            // Silent - no toast, just invalidate queries
            invalidateRelatedQueries()
        },
    })

    const approveMutation = useMutation({
        mutationFn: async (requestId: number) => {
            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-approve`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ request_id: requestId }),
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || errorData.message || 'Failed to approve request')
            }

            return response.json()
        },
        onSuccess: () => {
            toast.success('Request approved successfully', {
                description: 'The attendance entry has been created',
            })
            // Invalidate all related queries for instant UI updates
            invalidateRelatedQueries()
        },
        onError: (error: Error) => {
            toast.error('Approval Failed', {
                description: error.message,
                duration: 5000,
            })
        },
    })

    // Silent reject - no toast, for use in batch/session operations
    const rejectSilentMutation = useMutation({
        mutationFn: async (requestId: number) => {
            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-reject`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ request_id: requestId }),
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || errorData.message || 'Failed to reject request')
            }

            return response.json()
        },
        onSuccess: () => {
            // Silent - no toast, just invalidate queries
            invalidateRelatedQueries()
        },
    })

    const rejectMutation = useMutation({
        mutationFn: async (requestId: number) => {
            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-reject`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ request_id: requestId }),
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || errorData.message || 'Failed to reject request')
            }

            return response.json()
        },
        onSuccess: () => {
            toast.success('Request rejected', {
                description: 'The employee can see the outcome in Requests',
            })
            // Invalidate all related queries for consistent UI updates
            invalidateRelatedQueries()
        },
        onError: (error: Error) => {
            toast.error('Failed to reject request', {
                description: error.message,
            })
        },
    })

    return {
        approve: approveMutation.mutate,
        reject: rejectMutation.mutate,
        // Silent versions for batch/session operations (caller handles toasts)
        approveSilent: approveSilentMutation.mutate,
        rejectSilent: rejectSilentMutation.mutate,
        isApproving: approveMutation.isPending || approveSilentMutation.isPending,
        isRejecting: rejectMutation.isPending || rejectSilentMutation.isPending,
    }
}
