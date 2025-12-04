import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format, subDays } from 'date-fns'
import { useEffect, useState } from 'react'

export interface EmployeeSummary {
    employee_id: number
    name: string
    email: string
    team_name: string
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
    Teams: { team_name: string }[] | { team_name: string } | null
    JobTitles: { title_name: string }[] | { title_name: string } | null
}

function getTeamName(team: EmployeeRow['Teams']): string {
    if (!team) return ''
    if (Array.isArray(team)) return team[0]?.team_name || ''
    return team.team_name || ''
}

function getJobTitle(job: EmployeeRow['JobTitles']): string {
    if (!job) return ''
    if (Array.isArray(job)) return job[0]?.title_name || ''
    return job.title_name || ''
}

export function useAllEmployeesSummary(startDate?: Date, endDate?: Date) {
    const supabase = createClient()
    const [isVisible, setIsVisible] = useState(true)

    // Track page visibility to disable polling when tab is not visible
    useEffect(() => {
        const handleVisibilityChange = () => {
            setIsVisible(!document.hidden)
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
    }, [])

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
                // No session - return empty data
                return { summaries: [], teams: [] }
            }

            // 1. Fetch all active employees (admin should see all via RLS)
            const { data: employees, error: empError } = await supabase
                .from('Employees')
                .select(`
                    employee_id,
                    name,
                    email,
                    Teams (team_name),
                    JobTitles (title_name)
                `)
                .eq('is_active', true)
                .order('name')

            if (empError) {
                console.error('Error fetching employees:', empError)
                throw empError
            }

            if (!employees || employees.length === 0) {
                return { summaries: [], teams: [] }
            }

            function createDefaultSummary(employee: EmployeeRow): EmployeeSummary {
                return {
                    employee_id: employee.employee_id,
                    name: employee.name || '',
                    email: employee.email || '',
                    team_name: getTeamName(employee.Teams),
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

            // 2. Fetch summaries for all employees via individual requests
            const summaryPromises = (employees as EmployeeRow[]).map(async (employee) => {
                try {
                    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-aggregate`
                    
                    const response = await fetch(url, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${session?.access_token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            employee_id: employee.employee_id,
                            start_date: start,
                            end_date: end,
                        }),
                    })

                    if (!response.ok) {
                        const errorText = await response.text()
                        console.warn(
                            `Failed to fetch summary for employee ${employee.employee_id}: ${response.status} ${response.statusText}`,
                            errorText
                        )
                        return createDefaultSummary(employee)
                    }

                    const data = await response.json()
                    
                    if (!data || typeof data !== 'object') {
                        console.warn(`Invalid response data for employee ${employee.employee_id}:`, data)
                        return createDefaultSummary(employee)
                    }

                    // The backend uses `NO_ATTENDANCE` for days without attendance (counted as leave)
                    // Also accept `LEAVE` in case some summaries return that status.
                    const leaveDays = data.days?.filter(
                        (d: { status: string }) => d.status === 'NO_ATTENDANCE' || d.status === 'LEAVE'
                    ).length || 0
                    const exceptionDays = data.days?.filter(
                        (d: { status: string }) => d.status === 'EXCEPTION_DAY'
                    ).length || 0

                    return {
                        employee_id: employee.employee_id,
                        name: employee.name || '',
                        email: employee.email || '',
                        team_name: getTeamName(employee.Teams),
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
                    console.error(`Error fetching summary for employee ${employee.employee_id}:`, err instanceof Error ? err.message : err)
                    return createDefaultSummary(employee)
                }
            })

            const summaries = await Promise.all(summaryPromises)
            const teams = [...new Set(summaries.map(s => s.team_name).filter(Boolean))]
            return { summaries, teams }
        },
        staleTime: 5000, // 5 seconds for responsive admin dashboard
        refetchInterval: isVisible ? 12000 : false, // Poll every 12 seconds when visible, disabled when hidden for efficiency
        refetchOnWindowFocus: true, // Re-fetch immediately when tab regains focus
        enabled: true, // Always enabled, but respects visibility for polling
    })

    return {
        summaries: data?.summaries || [],
        teams: data?.teams || [],
        isLoading,
        error,
        refetch,
    }
}
