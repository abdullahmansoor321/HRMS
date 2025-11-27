import { createClient } from '@/lib/supabase/client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'

export interface MissingEntryRequest {
    employee_id: number
    date_of_entry: string
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string
    reason: string
}

export function useMissingEntry() {
    const supabase = createClient()
    const queryClient = useQueryClient()
    const { profile } = useAuth()

    const submitRequestMutation = useMutation({
        mutationFn: async (data: Omit<MissingEntryRequest, 'employee_id'>) => {
            if (!profile?.employee_id) throw new Error('Employee ID not found')

            const { error } = await supabase
                .from('MissingEntryRequests')
                .insert({
                    employee_id: profile.employee_id,
                    date_of_entry: data.date_of_entry,
                    entry_type: data.entry_type,
                    proposed_time: data.proposed_time,
                    reason: data.reason,
                    status: 'PENDING',
                })

            if (error) throw error
        },
        onSuccess: () => {
            toast.success('Request submitted', {
                description: 'Your missing entry request has been sent for approval'
            })
            queryClient.invalidateQueries({ queryKey: ['missing-entry-requests'] })
        },
        onError: (error: Error) => {
            toast.error(error.message || 'Failed to submit request')
        },
    })

    return {
        submitRequest: submitRequestMutation.mutate,
        isSubmitting: submitRequestMutation.isPending,
    }
}
