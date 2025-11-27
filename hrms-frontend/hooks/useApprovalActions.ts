import { createClient } from '@/lib/supabase/client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export function useApprovalActions() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const approveMutation = useMutation({
        mutationFn: async (request_id: number) => {
            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-approve`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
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
            toast.success('Request approved', {
                description: 'The missing entry request has been approved'
            })
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })

    const rejectMutation = useMutation({
        mutationFn: async (request_id: number) => {
            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-reject`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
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
            toast.success('Request rejected', {
                description: 'The missing entry request has been rejected'
            })
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })

    return {
        approve: approveMutation.mutate,
        reject: rejectMutation.mutate,
        isApproving: approveMutation.isPending,
        isRejecting: rejectMutation.isPending,
    }
}
