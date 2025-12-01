import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format, subDays } from 'date-fns'

export interface EmployeeSummary {
    employee_id: number
    name: string
    email: string
    department_name: string
    job_title: string
    total_worked_hours: number
    total_required_hours: number
    total_violation_hours: number
    total_compensatory_hours: number
    net_violation_hours: number
    leave_days: number
    exception_days: number
}

interface EmployeeRow {
    employee_id: number
    name: string | null
    email: string | null
    Departments: { department_name: string }[] | { department_name: string } | null
    JobTitles: { title_name: string }[] | { title_name: string } | null
}

function getDepartmentName(dept: EmployeeRow['Departments']): string {
    if (!dept) return ''
    if (Array.isArray(dept)) return dept[0]?.department_name || ''
    return dept.department_name || ''
}

function getJobTitle(job: EmployeeRow['JobTitles']): string {
    if (!job) return ''
    if (Array.isArray(job)) return job[0]?.title_name || ''
    return job.title_name || ''
}

export function useAllEmployeesSummary(startDate?: Date, endDate?: Date) {
    const supabase = createClient()
    
    // Default to last 30 days if not specified
    const defaultEndDate = new Date()
    const defaultStartDate = subDays(defaultEndDate, 30)
    
    const start = startDate ? format(startDate, 'yyyy-MM-dd') : format(defaultStartDate, 'yyyy-MM-dd')
    const end = endDate ? format(endDate, 'yyyy-MM-dd') : format(defaultEndDate, 'yyyy-MM-dd')

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['all-employees-summary', start, end],
        queryFn: async () => {
            // Get session first to ensure we're authenticated
            const { data: { session } } = await supabase.auth.getSession()
            
            if (!session) {
                console.warn('No session found for all-employees-summary query')
                return { summaries: [], departments: [] }
            }

            // 1. Fetch all active employees (admin should see all via RLS)
            const { data: employees, error: empError } = await supabase
                .from('Employees')
                .select(`
                    employee_id,
                    name,
                    email,
                    Departments (department_name),
                    JobTitles (title_name)
                `)
                .eq('is_active', true)
                .order('name')

            if (empError) {
                console.error('Error fetching employees:', empError)
                throw empError
            }
            
            console.log('Fetched employees for org summary:', employees?.length || 0)

            function createDefaultSummary(employee: EmployeeRow): EmployeeSummary {
                return {
                    employee_id: employee.employee_id,
                    name: employee.name || '',
                    email: employee.email || '',
                    department_name: getDepartmentName(employee.Departments),
                    job_title: getJobTitle(employee.JobTitles),
                    total_worked_hours: 0,
                    total_required_hours: 0,
                    total_violation_hours: 0,
                    total_compensatory_hours: 0,
                    net_violation_hours: 0,
                    leave_days: 0,
                    exception_days: 0,
                }
            }

            // 2. Fetch summary for each employee
            const summaryPromises = ((employees || []) as EmployeeRow[]).map(async (employee) => {
                try {
                    const response = await fetch(
                        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-aggregate`,
                        {
                            method: 'POST',
                            headers: {
                                Authorization: `Bearer ${session?.access_token}`,
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                                employee_id: employee.employee_id,
                                start_date: start,
                                end_date: end,
                            }),
                        }
                    )

                    if (!response.ok) {
                        console.warn(`Failed to fetch summary for employee ${employee.employee_id}`)
                        return createDefaultSummary(employee)
                    }

                    const data = await response.json()
                    
                    // Count leave days and exception days
                    const leaveDays = data.days?.filter(
                        (d: { status: string }) => d.status === 'LEAVE'
                    ).length || 0

                    const exceptionDays = data.days?.filter(
                        (d: { status: string }) => d.status === 'EXCEPTION_DAY'
                    ).length || 0

                    return {
                        employee_id: employee.employee_id,
                        name: employee.name || '',
                        email: employee.email || '',
                        department_name: getDepartmentName(employee.Departments),
                        job_title: getJobTitle(employee.JobTitles),
                        total_worked_hours: data.total_worked_hours || 0,
                        total_required_hours: data.total_required_hours || 0,
                        total_violation_hours: data.total_violation_hours || 0,
                        total_compensatory_hours: data.total_compensatory_hours || 0,
                        net_violation_hours: data.net_violation_hours || 0,
                        leave_days: leaveDays,
                        exception_days: exceptionDays,
                    } as EmployeeSummary
                } catch (err) {
                    console.error(`Error fetching summary for employee ${employee.employee_id}:`, err)
                    return createDefaultSummary(employee)
                }
            })

            const summaries = await Promise.all(summaryPromises)
            
            // Extract unique departments for filtering
            const departments = [...new Set(summaries.map(s => s.department_name).filter(Boolean))]

            return { summaries, departments }
        },
    })

    return {
        summaries: data?.summaries || [],
        departments: data?.departments || [],
        isLoading,
        error,
        refetch,
    }
}
