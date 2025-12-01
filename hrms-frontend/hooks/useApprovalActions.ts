import { createClient } from '@/lib/supabase/client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export function useApprovalActions() {
    const supabase = createClient()
    const queryClient = useQueryClient()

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
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
        },
        onError: (error: Error) => {
            toast.error('Approval Failed', {
                description: error.message,
                duration: 5000,
            })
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
                description: 'The employee has been notified',
            })
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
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
        isApproving: approveMutation.isPending,
        isRejecting: rejectMutation.isPending,
    }
}
