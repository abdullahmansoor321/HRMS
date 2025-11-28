import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface DepartmentWithStats {
    department_id: number
    department_name: string
    default_policy_id: number | null
    employee_count?: number
    AttendancePolicies?: {
        policy_name: string
    } | null
}

export interface CreateDepartmentPayload {
    department_name: string
    default_policy_id?: number | null
}

export interface UpdateDepartmentPayload {
    department_id: number
    department_name?: string
    default_policy_id?: number | null
}

export function useDepartments() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: departments, isLoading, error } = useQuery({
        queryKey: ['departments'],
        queryFn: async () => {
            // Fetch departments with their default policies
            const { data: depts, error: deptError } = await supabase
                .from('Departments')
                .select(`
                    *,
                    AttendancePolicies (policy_name)
                `)
                .order('department_name', { ascending: true })

            if (deptError) throw deptError

            // Fetch employee counts per department
            const { data: empCounts, error: empError } = await supabase
                .from('Employees')
                .select('department_id')
                .eq('is_active', true)

            if (empError) throw empError

            // Calculate counts
            const countMap = new Map<number, number>()
            empCounts?.forEach(emp => {
                if (emp.department_id) {
                    countMap.set(emp.department_id, (countMap.get(emp.department_id) || 0) + 1)
                }
            })

            // Merge counts with departments
            const deptsWithCounts = depts?.map(dept => ({
                ...dept,
                employee_count: countMap.get(dept.department_id) || 0
            }))

            return deptsWithCounts as DepartmentWithStats[]
        },
    })

    const createDepartment = useMutation({
        mutationFn: async (payload: CreateDepartmentPayload) => {
            const { data, error } = await supabase
                .from('Departments')
                .insert([payload])
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['departments'] })
            queryClient.invalidateQueries({ queryKey: ['departments-data'] })
            toast.success('Department created successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to create department', {
                description: error.message,
            })
        },
    })

    const updateDepartment = useMutation({
        mutationFn: async (payload: UpdateDepartmentPayload) => {
            const { department_id, ...updateData } = payload
            const { data, error } = await supabase
                .from('Departments')
                .update(updateData)
                .eq('department_id', department_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['departments'] })
            queryClient.invalidateQueries({ queryKey: ['departments-data'] })
            toast.success('Department updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update department', {
                description: error.message,
            })
        },
    })

    const deleteDepartment = useMutation({
        mutationFn: async (departmentId: number) => {
            const { data, error } = await supabase
                .from('Departments')
                .delete()
                .eq('department_id', departmentId)

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['departments'] })
            queryClient.invalidateQueries({ queryKey: ['departments-data'] })
            toast.success('Department deleted successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to delete department', {
                description: error.message,
            })
        },
    })

    return {
        departments,
        isLoading,
        error,
        createDepartment,
        updateDepartment,
        deleteDepartment,
    }
}
