import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { format, subDays } from 'date-fns'
import { mapWithConcurrency, parseAggregateSummary, toSummaryMetrics, type SummaryMetrics } from '@/lib/reporting/summary-results'

export interface EmployeeSummary extends SummaryMetrics {
    employee_id: number
    team_id: number | null
    name: string
    email: string
    team_name: string
    job_title: string
}

interface EmployeeRow {
    employee_id: number
    team_id: number | null
    name: string | null
    email: string | null
    Teams: { team_name: string }[] | { team_name: string } | null
    JobTitles: { title_name: string }[] | { title_name: string } | null
}

interface EmployeeSummaries {
    summaries: EmployeeSummary[]
    teams: string[]
}

const SUMMARY_CONCURRENCY = 5
const unavailableMetrics = toSummaryMetrics(parseAggregateSummary(null))

function getTeamName(team: EmployeeRow['Teams']): string {
    if (!team) return ''
    if (Array.isArray(team)) return team[0]?.team_name || ''
    return team.team_name || ''
}

function getJobTitle(jobTitle: EmployeeRow['JobTitles']): string {
    if (!jobTitle) return ''
    if (Array.isArray(jobTitle)) return jobTitle[0]?.title_name || ''
    return jobTitle.title_name || ''
}

function employeeSummaryMetadata(employee: EmployeeRow) {
    return {
        employee_id: employee.employee_id,
        team_id: employee.team_id,
        name: employee.name || '',
        email: employee.email || '',
        team_name: getTeamName(employee.Teams),
        job_title: getJobTitle(employee.JobTitles),
    }
}

async function fetchEmployeeSummary(
    employee: EmployeeRow,
    start: string,
    end: string,
    accessToken: string,
): Promise<EmployeeSummary> {
    const metadata = employeeSummaryMetadata(employee)

    try {
        const response = await fetch(
            `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-aggregate`,
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    employee_id: employee.employee_id,
                    start_date: start,
                    end_date: end,
                }),
            },
        )

        if (!response.ok) return { ...metadata, ...unavailableMetrics }

        const result = parseAggregateSummary(await response.json().catch(() => null))
        if (result.state === 'unavailable'
            || result.data.employee_id !== employee.employee_id
            || result.data.start_date !== start
            || result.data.end_date !== end) {
            return { ...metadata, ...unavailableMetrics }
        }

        return { ...metadata, ...toSummaryMetrics(result) }
    } catch {
        return { ...metadata, ...unavailableMetrics }
    }
}

export function useAllEmployeesSummary(startDate?: Date, endDate?: Date) {
    const supabase = createClient()
    const queryClient = useQueryClient()
    const { profile } = useAuth()

    const defaultEndDate = new Date()
    const defaultStartDate = subDays(defaultEndDate, 30)
    const start = startDate ? format(startDate, 'yyyy-MM-dd') : format(defaultStartDate, 'yyyy-MM-dd')
    const end = endDate ? format(endDate, 'yyyy-MM-dd') : format(defaultEndDate, 'yyyy-MM-dd')

    const employeesQuery = useQuery<EmployeeRow[]>({
        queryKey: ['active-report-employees', profile?.employee_id],
        queryFn: async () => {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

            const { data: employees, error } = await supabase
                .from('Employees')
                .select(`
                    employee_id,
                    team_id,
                    name,
                    email,
                    Teams (team_name),
                    JobTitles (title_name)
                `)
                .eq('is_active', true)
                .order('name')

            if (error) throw new Error('Unable to load the employee directory.')
            return (employees ?? []) as EmployeeRow[]
        },
        enabled: !!profile?.employee_id,
        staleTime: 60000,
        refetchOnWindowFocus: true,
    })

    const employees = employeesQuery.data ?? []
    const employeeIds = employees.map(employee => employee.employee_id).sort((left, right) => left - right)
    const summariesKey = ['all-employees-summary', profile?.employee_id, start, end, employeeIds] as const

    const summariesQuery = useQuery<EmployeeSummaries>({
        queryKey: summariesKey,
        queryFn: async () => {
            if (!employees.length) return { summaries: [], teams: [] }

            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

            const summaries = await mapWithConcurrency(
                employees,
                SUMMARY_CONCURRENCY,
                employee => fetchEmployeeSummary(employee, start, end, session.access_token),
            )
            const teams = [...new Set(summaries.map(summary => summary.team_name).filter(Boolean))]
            return { summaries, teams }
        },
        enabled: !!profile?.employee_id && employeesQuery.isSuccess,
        staleTime: 60000,
        refetchOnWindowFocus: true,
    })

    async function retryEmployeeSummary(employeeId: number) {
        const employee = employees.find(record => record.employee_id === employeeId)
        if (!employee) throw new Error('This employee is no longer in the report. Refresh the report and try again.')

        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

        const updatedSummary = await fetchEmployeeSummary(employee, start, end, session.access_token)
        const current = queryClient.getQueryData<EmployeeSummaries>(summariesKey)
        if (!current) throw new Error('The report is not ready to update. Refresh the report and try again.')

        queryClient.setQueryData<EmployeeSummaries>(summariesKey, {
            ...current,
            summaries: current.summaries.map(summary =>
                summary.employee_id === employeeId ? updatedSummary : summary,
            ),
        })
    }

    async function refetch() {
        const [employeeResult] = await Promise.all([
            employeesQuery.refetch(),
            summariesQuery.refetch(),
        ])
        return employeeResult
    }

    return {
        summaries: summariesQuery.data?.summaries ?? [],
        teams: [...new Set(employees.map(employee => employeeSummaryMetadata(employee).team_name).filter(Boolean))],
        isLoading: employeesQuery.isLoading || summariesQuery.isLoading,
        error: employeesQuery.error ?? summariesQuery.error,
        refetch,
        retryEmployeeSummary,
    }
}
