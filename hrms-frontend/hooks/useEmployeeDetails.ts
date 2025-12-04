import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

// Cache configuration constants
const EMPLOYEE_DETAILS_STALE_TIME = 60 * 1000 // 60 seconds - employee details rarely change mid-session
const EMPLOYEE_DETAILS_REFETCH_INTERVAL = 60 * 1000 // 60 seconds - aligned with staleTime

export interface EmployeeDetails {
    employee_id: number
    name: string
    email: string
    contact_no: string | null
    team_id: number | null
    job_title_id: number | null
    policy_id: number | null
    policy_override_id: number | null
    joined_at: string
    left_at: string | null
    is_active: boolean
    team_name: string | null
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
                    team_id,
                    job_title_id,
                    policy_id,
                    policy_override_id,
                    joined_at,
                    left_at,
                    is_active,
                    Teams (team_name),
                    JobTitles (title_name),
                    Policies (policy_name)
                `)
                .eq('employee_id', employeeId)
                .single()

            if (error) throw error

            // Transform the data - handle potential array results from Supabase
            const team = Array.isArray(data.Teams) 
                ? data.Teams[0] 
                : data.Teams
            const jobTitle = Array.isArray(data.JobTitles) 
                ? data.JobTitles[0] 
                : data.JobTitles
            const policy = Array.isArray(data.Policies) 
                ? data.Policies[0] 
                : data.Policies

            return {
                ...data,
                team_name: team?.team_name || null,
                job_title: jobTitle?.title_name || null,
                policy_name: policy?.policy_name || null,
            } as EmployeeDetails
        },
        enabled: !!employeeId,
        staleTime: EMPLOYEE_DETAILS_STALE_TIME,
        refetchInterval: EMPLOYEE_DETAILS_REFETCH_INTERVAL,
        refetchIntervalInBackground: false, // Don't poll when tab is inactive - employee details rarely change
        refetchOnWindowFocus: true, // Refresh when admin returns to tab
    })

    return {
        employee,
        isLoading,
        error,
        refetch,
    }
}
