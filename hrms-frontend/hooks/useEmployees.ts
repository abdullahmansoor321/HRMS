import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface EmployeeWithRelations {
    employee_id: number
    name: string
    email: string
    job_title_id: number | null
    joined_at: string | null
    left_at: string | null
    contact_no: string | null
    department_id: number | null
    policy_override_id: number | null
    is_active: boolean
    created_at: string
    updated_at: string
    JobTitles: {
        title_name: string
        title_code: string
        level: number | null
    } | null
    Departments: {
        department_name: string
    } | null
    AttendancePolicies: {
        policy_name: string
        base_required_hours: number
    } | null
}

export interface CreateEmployeePayload {
    name: string
    email: string
    job_title_id: number | null
    department_id: number | null
    policy_override_id?: number | null
    joined_at?: string
    contact_no?: string | null
}

export interface UpdateEmployeePayload {
    employee_id: number
    name?: string
    email?: string
    job_title_id?: number | null
    department_id?: number | null
    policy_override_id?: number | null
    is_active?: boolean
    contact_no?: string | null
    left_at?: string | null
}

export function useEmployees() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: employees, isLoading, error } = useQuery({
        queryKey: ['employees'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('Employees')
                .select(`
                    *,
                    JobTitles (title_name, title_code, level),
                    Departments (department_name),
                    AttendancePolicies:AttendancePolicies!Employees_policy_override_id_fkey (policy_name, base_required_hours)
                `)
                .order('name', { ascending: true })

            if (error) throw error
            return data as EmployeeWithRelations[]
        },
    })

    const createEmployee = useMutation({
        mutationFn: async (payload: CreateEmployeePayload) => {
            const { data, error } = await supabase
                .from('Employees')
                .insert([payload])
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            toast.success('Employee created successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to create employee', {
                description: error.message,
            })
        },
    })

    const updateEmployee = useMutation({
        mutationFn: async (payload: UpdateEmployeePayload) => {
            const { employee_id, ...updateData } = payload
            const { data, error } = await supabase
                .from('Employees')
                .update(updateData)
                .eq('employee_id', employee_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            toast.success('Employee updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update employee', {
                description: error.message,
            })
        },
    })

    const deactivateEmployee = useMutation({
        mutationFn: async (employeeId: number) => {
            const { data, error } = await supabase
                .from('Employees')
                .update({ is_active: false })
                .eq('employee_id', employeeId)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            toast.success('Employee deactivated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to deactivate employee', {
                description: error.message,
            })
        },
    })

    return {
        employees,
        isLoading,
        error,
        createEmployee,
        updateEmployee,
        deactivateEmployee,
    }
}
