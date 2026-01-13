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
    team_id: number | null
    policy_override_id: number | null
    is_active: boolean
    created_at: string
    updated_at: string
    JobTitles: {
        title_name: string
        title_code: string
        level: number | null
    } | null
    Teams: {
        team_name: string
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
    team_id: number | null
    policy_override_id?: number | null
    joined_at?: string
    contact_no?: string | null
}

export interface UpdateEmployeePayload {
    employee_id: number
    name?: string
    email?: string
    job_title_id?: number | null
    team_id?: number | null
    policy_override_id?: number | null
    is_active?: boolean
    contact_no?: string | null
    left_at?: string | null
    policy_effective_from?: string // Date when policy change takes effect
    policy_change_reason?: string // Reason for policy change (optional)
}

export function useEmployees() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: employees, isLoading, error, refetch } = useQuery({
        queryKey: ['employees'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('Employees')
                .select(`
                    *,
                    JobTitles (title_name, title_code, level),
                    Teams (team_name),
                    AttendancePolicies:AttendancePolicies!Employees_policy_override_id_fkey (policy_name, base_required_hours)
                `)
                .order('name', { ascending: true })

            if (error) throw error
            return data as EmployeeWithRelations[]
        },
        staleTime: 60000, // 60 seconds - employee list changes infrequently
        refetchOnWindowFocus: true, // Auto-refresh when admin returns to tab
        refetchInterval: false, // No continuous polling - rely on mutations and manual refetch
        // Callers can use refetch() for on-demand updates when needed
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
            queryClient.invalidateQueries({ queryKey: ['team-summary'] })
            queryClient.invalidateQueries({ queryKey: ['org-summary'] })
            toast.success('Employee created successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to create employee', {
                description: error.message,
            })
        },
    })

    const updateEmployee = useMutation({
        mutationFn: async (payload: UpdateEmployeePayload & { policy_effective_from?: string; policy_change_reason?: string }) => {
            const {
                employee_id,
                policy_effective_from,
                policy_change_reason,
                ...updateData
            } = payload

            // If policy is being changed, record it in history
            if (updateData.policy_override_id !== undefined) {
                try {
                    // Fetch the employee's current policy to detect actual changes
                    const { data: currentEmployee, error: fetchError } = await supabase
                        .from('Employees')
                        .select('policy_override_id')
                        .eq('employee_id', employee_id)
                        .maybeSingle()

                    if (fetchError) {
                        console.error('Failed to fetch current employee policy:', fetchError)
                        throw new Error('Failed to verify current policy before update')
                    }

                    const currentPolicyId = currentEmployee?.policy_override_id ?? null
                    const newPolicyId = updateData.policy_override_id ?? null

                    // Only record history if policy actually changed
                    if (currentPolicyId !== newPolicyId) {
                        const changeReason = policy_change_reason || 'Policy updated via admin'

                        // Record the policy change in history
                        // If removing a policy, record with null policy_id
                        const { error: historyError } = await supabase
                            .from('EmployeePolicyHistory')
                            .insert({
                                employee_id,
                                policy_id: newPolicyId, // Can be null if removing policy
                                effective_from: policy_effective_from || new Date().toISOString().split('T')[0],
                                change_reason: changeReason,
                            })

                        if (historyError) {
                            console.error('Failed to record policy history:', historyError)
                            // Propagate error to prevent silent failures in audit trail
                            throw new Error(`Failed to record policy change in history: ${historyError.message}`)
                        }
                    }
                } catch (err) {
                    // Re-throw to fail the mutation and surface the error to user
                    throw err
                }
            }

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
            queryClient.invalidateQueries({ queryKey: ['team-summary'] })
            queryClient.invalidateQueries({ queryKey: ['org-summary'] })
            queryClient.invalidateQueries({ queryKey: ['policy-history'] })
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
            queryClient.invalidateQueries({ queryKey: ['team-summary'] })
            queryClient.invalidateQueries({ queryKey: ['org-summary'] })
            toast.success('Employee deactivated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to deactivate employee', {
                description: error.message,
            })
        },
    })

    const activateEmployee = useMutation({
        mutationFn: async (employeeId: number) => {
            const { data, error } = await supabase
                .from('Employees')
                .update({ is_active: true })
                .eq('employee_id', employeeId)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            queryClient.invalidateQueries({ queryKey: ['team-summary'] })
            queryClient.invalidateQueries({ queryKey: ['org-summary'] })
            toast.success('Employee activated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to activate employee', {
                description: error.message,
            })
        },
    })

    return {
        employees,
        isLoading,
        error,
        refetch,
        createEmployee,
        updateEmployee,
        deactivateEmployee,
        activateEmployee,
    }
}
