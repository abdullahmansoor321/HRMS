import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface EmployeeRole {
    employee_role_id: number
    employee_id: number
    role_id: number
    Employees: { name: string; email: string }
    Roles: { role_name: string }
}

export function useEmployeeRoles() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: employeeRoles, isLoading, error } = useQuery({
        queryKey: ['employee-roles'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('EmployeeRoles')
                .select('*, Employees(name, email), Roles(role_name)')
                .order('employee_id')

            if (error) throw error
            return data as EmployeeRole[]
        },
        staleTime: 60000, // 60 seconds - data is fresh for this duration
        // No refetchInterval: rely on mutation invalidation and refetchOnWindowFocus
        // Role assignments are admin operations that don't require continuous polling
    })

    const assignRole = useMutation({
        mutationFn: async ({ employee_id, role_id }: { employee_id: number; role_id: number }) => {
            const { data, error } = await supabase
                .from('EmployeeRoles')
                .insert({ employee_id, role_id })
                .select()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employee-roles'] })
            toast.success('Role assigned successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to assign role', { description: error.message })
        },
    })

    const revokeRole = useMutation({
        mutationFn: async (employee_role_id: number) => {
            const { error } = await supabase
                .from('EmployeeRoles')
                .delete()
                .eq('employee_role_id', employee_role_id)

            if (error) throw error
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employee-roles'] })
            toast.success('Role revoked successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to revoke role', { description: error.message })
        },
    })

    return { employeeRoles, isLoading, error, assignRole, revokeRole }
}
