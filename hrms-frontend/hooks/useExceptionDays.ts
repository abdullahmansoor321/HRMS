import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface ExceptionDay {
    exception_id: number
    event_date: string
    day_type: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY'
    description: string | null
    created_at: string
}

export interface CreateExceptionPayload {
    event_date: string
    day_type: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY'
    description?: string
}

export interface UpdateExceptionPayload {
    exception_id: number
    event_date?: string
    day_type?: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY'
    description?: string
}

export function useExceptionDays() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: exceptionDays, isLoading, error } = useQuery({
        queryKey: ['exception-days'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('ExceptionDays')
                .select('*')
                .order('event_date', { ascending: true })

            if (error) throw error
            return data as ExceptionDay[]
        },
        staleTime: 60000, // 60 seconds - exception days change only via mutations
        refetchOnWindowFocus: true, // Auto-refresh when admin returns to tab
        refetchInterval: false, // No continuous polling - rely on mutations and window focus
        // Exception days are managed through create/update/delete mutations which invalidate this query
    })

    const createException = useMutation({
        mutationFn: async (payload: CreateExceptionPayload) => {
            const { data, error } = await supabase
                .from('ExceptionDays')
                .insert([payload])
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['exception-days'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['attendance-summary'] })
            toast.success('Exception day added successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to add exception day', {
                description: error.message,
            })
        },
    })

    const updateException = useMutation({
        mutationFn: async (payload: UpdateExceptionPayload) => {
            const { exception_id, ...updateData } = payload
            const { data, error } = await supabase
                .from('ExceptionDays')
                .update(updateData)
                .eq('exception_id', exception_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['exception-days'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['attendance-summary'] })
            toast.success('Exception day updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update exception day', {
                description: error.message,
            })
        },
    })

    const deleteException = useMutation({
        mutationFn: async (exceptionId: number) => {
            const { data, error } = await supabase
                .from('ExceptionDays')
                .delete()
                .eq('exception_id', exceptionId)

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['exception-days'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['attendance-summary'] })
            toast.success('Exception day deleted successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to delete exception day', {
                description: error.message,
            })
        },
    })

    return {
        exceptionDays,
        isLoading,
        error,
        createException,
        updateException,
        deleteException,
    }
}
