import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface JobTitle {
    job_title_id: number
    title_name: string
    title_code: string
    level: number | null
    is_active: boolean
    created_at: string
}

export interface CreateJobTitlePayload {
    title_name: string
    title_code: string
    level?: number | null
}

export interface UpdateJobTitlePayload {
    job_title_id: number
    title_name?: string
    title_code?: string
    level?: number | null
    is_active?: boolean
}

export function useJobTitleManagement() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: jobTitles, isLoading, error } = useQuery({
        queryKey: ['job-titles-management'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('JobTitles')
                .select('*')
                .order('level', { ascending: true })

            if (error) throw error
            return data as JobTitle[]
        },
        staleTime: 60000,
        refetchInterval: 120000,
    })

    const createJobTitle = useMutation({
        mutationFn: async (payload: CreateJobTitlePayload) => {
            const { data, error } = await supabase
                .from('JobTitles')
                .insert([payload])
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['job-titles-management'] })
            queryClient.invalidateQueries({ queryKey: ['job-titles'] })
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            toast.success('Job title created successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to create job title', {
                description: error.message,
            })
        },
    })

    const updateJobTitle = useMutation({
        mutationFn: async (payload: UpdateJobTitlePayload) => {
            const { job_title_id, ...updateData } = payload
            const { data, error } = await supabase
                .from('JobTitles')
                .update(updateData)
                .eq('job_title_id', job_title_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['job-titles-management'] })
            queryClient.invalidateQueries({ queryKey: ['job-titles'] })
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            toast.success('Job title updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update job title', {
                description: error.message,
            })
        },
    })

    const deactivateJobTitle = useMutation({
        mutationFn: async (jobTitleId: number) => {
            const { data, error } = await supabase
                .from('JobTitles')
                .update({ is_active: false })
                .eq('job_title_id', jobTitleId)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['job-titles-management'] })
            queryClient.invalidateQueries({ queryKey: ['job-titles'] })
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            toast.success('Job title deactivated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to deactivate job title', {
                description: error.message,
            })
        },
    })

    return {
        jobTitles,
        isLoading,
        error,
        createJobTitle,
        updateJobTitle,
        deactivateJobTitle,
    }
}
