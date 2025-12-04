import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface PolicyDetails {
    policy_id: number
    policy_name: string
    base_required_hours: number
    core_hours_start: string | null
    core_hours_end: string | null
    is_global_default: boolean
    is_active: boolean
    created_at: string
}

export interface CreatePolicyPayload {
    policy_name: string
    base_required_hours: number
    core_hours_start?: string | null
    core_hours_end?: string | null
}

export interface UpdatePolicyPayload {
    policy_id: number
    policy_name?: string
    base_required_hours?: number
    core_hours_start?: string | null
    core_hours_end?: string | null
    is_global_default?: boolean
    is_active?: boolean
}

export function usePolicyManagement() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: policies, isLoading, error } = useQuery({
        queryKey: ['policies-management'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('AttendancePolicies')
                .select('*')
                .order('policy_name', { ascending: true })

            if (error) throw error
            return data as PolicyDetails[]
        },
        staleTime: 60000,
        refetchInterval: 120000,
    })

    const createPolicy = useMutation({
        mutationFn: async (payload: CreatePolicyPayload) => {
            const { data, error } = await supabase
                .from('AttendancePolicies')
                .insert([payload])
                .select()
                .single()

            if (error) {
                console.error('Create policy DB error:', error)
                throw new Error(error.message || `Database error: ${error.code}`)
            }
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['policies-management'] })
            queryClient.invalidateQueries({ queryKey: ['policies'] })
            toast.success('Policy created successfully')
        },
        onError: (error: Error) => {
            console.error('Create policy mutation error:', error)
            toast.error('Failed to create policy', {
                description: error.message,
            })
        },
    })

    const updatePolicy = useMutation({
        mutationFn: async (payload: UpdatePolicyPayload) => {
            const { policy_id, ...updateData } = payload

            // If setting as global default, first remove it from all other policies
            if (updateData.is_global_default === true) {
                await supabase
                    .from('AttendancePolicies')
                    .update({ is_global_default: false })
                    .neq('policy_id', policy_id)
            }

            const { data, error } = await supabase
                .from('AttendancePolicies')
                .update(updateData)
                .eq('policy_id', policy_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['policies-management'] })
            queryClient.invalidateQueries({ queryKey: ['policies'] })
            toast.success('Policy updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update policy', {
                description: error.message,
            })
        },
    })

    const deactivatePolicy = useMutation({
        mutationFn: async (policyId: number) => {
            const { data, error } = await supabase
                .from('AttendancePolicies')
                .update({ is_active: false })
                .eq('policy_id', policyId)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['policies-management'] })
            queryClient.invalidateQueries({ queryKey: ['policies'] })
            toast.success('Policy deactivated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to deactivate policy', {
                description: error.message,
            })
        },
    })

    return {
        policies,
        isLoading,
        error,
        createPolicy,
        updatePolicy,
        deactivatePolicy,
    }
}
