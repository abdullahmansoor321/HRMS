import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface EmployeeDetails {
    employee_id: number
    name: string
    email: string
    contact_no: string | null
    department_id: number | null
    job_title_id: number | null
    policy_id: number | null
    policy_override_id: number | null
    joined_at: string
    left_at: string | null
    is_active: boolean
    department_name: string | null
    job_title: string | null
    policy_name: string | null
}

export function useEmployeeDetails(employeeId: number | null) {
    const supabase = createClient()

    const { data: employee, isLoading, error, refetch } = useQuery({
        queryKey: ['employee-details', employeeId],
        queryFn: async () => {
            if (!employeeId) return null

            const { data, error } = await supabase
                .from('Employees')
                .select(`
                    employee_id,
                    name,
                    email,
                    contact_no,
                    department_id,
                    job_title_id,
                    policy_id,
                    policy_override_id,
                    joined_at,
                    left_at,
                    is_active,
                    Departments (department_name),
                    JobTitles (title_name),
                    Policies (policy_name)
                `)
                .eq('employee_id', employeeId)
                .single()

            if (error) throw error

            // Transform the data - handle potential array results from Supabase
            const dept = Array.isArray(data.Departments) 
                ? data.Departments[0] 
                : data.Departments
            const jobTitle = Array.isArray(data.JobTitles) 
                ? data.JobTitles[0] 
                : data.JobTitles
            const policy = Array.isArray(data.Policies) 
                ? data.Policies[0] 
                : data.Policies

            return {
                ...data,
                department_name: dept?.department_name || null,
                job_title: jobTitle?.title_name || null,
                policy_name: policy?.policy_name || null,
            } as EmployeeDetails
        },
        enabled: !!employeeId,
    })

    return {
        employee,
        isLoading,
        error,
        refetch,
    }
}
