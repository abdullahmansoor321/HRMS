import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface Role {
    role_id: number
    role_name: string
    description?: string | null
    created_at: string
    updated_at: string
}

export interface CreateRolePayload {
    role_name: string
    description?: string | null
}

export interface UpdateRolePayload {
    role_id: number
    role_name?: string
    description?: string | null
}

export function useRoles() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: roles, isLoading, error } = useQuery({
        queryKey: ['roles'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('Roles')
                .select('*')
                .order('role_id')

            if (error) throw error
            return data as Role[]
        },
        staleTime: 60000,
        refetchInterval: 120000,
    })

    const createRole = useMutation({
        mutationFn: async (payload: CreateRolePayload) => {
            const { data, error } = await supabase
                .from('Roles')
                .insert([payload])
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles'] })
            toast.success('Role created successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to create role', { description: error.message })
        },
    })

    const updateRole = useMutation({
        mutationFn: async (payload: UpdateRolePayload) => {
            const { role_id, ...updateData } = payload
            const { data, error } = await supabase
                .from('Roles')
                .update(updateData)
                .eq('role_id', role_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles'] })
            toast.success('Role updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update role', { description: error.message })
        },
    })

    const deleteRole = useMutation({
        mutationFn: async (role_id: number) => {
            const { error } = await supabase
                .from('Roles')
                .delete()
                .eq('role_id', role_id)

            if (error) throw error
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles'] })
            toast.success('Role deleted successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to delete role', { description: error.message })
        },
    })

    return { roles, isLoading, error, createRole, updateRole, deleteRole }
}
