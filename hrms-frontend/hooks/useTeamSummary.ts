import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useQuery } from '@tanstack/react-query'
import { format, subDays } from 'date-fns'
import { useApproverTeam } from './useApproverTeam'
import { mapWithConcurrency, parseAggregateSummary, toSummaryMetrics, type SummaryMetrics } from '@/lib/reporting/summary-results'

export interface TeamMemberSummary extends SummaryMetrics {
    employee_id: number
    name: string
    email: string
    team_name: string
    job_title: string
}

const unavailableMetrics = toSummaryMetrics(parseAggregateSummary(null))
const SUMMARY_CONCURRENCY = 5

export function useTeamSummary(startDate?: Date, endDate?: Date) {
    const supabase = createClient()
    const { profile } = useAuth()
    const {
        team,
        isLoading: isTeamLoading,
        error: teamError,
        refetch: refetchTeam,
    } = useApproverTeam()

    const defaultEndDate = new Date()
    const defaultStartDate = subDays(defaultEndDate, 30)

    const start = startDate ? format(startDate, 'yyyy-MM-dd') : format(defaultStartDate, 'yyyy-MM-dd')
    const end = endDate ? format(endDate, 'yyyy-MM-dd') : format(defaultEndDate, 'yyyy-MM-dd')
    const employeeIds = team?.map(member => member.employee_id) ?? []

    const {
        data: summaries,
        isLoading: isSummaryLoading,
        error: summaryError,
        refetch: refetchSummaries,
    } = useQuery({
        queryKey: ['team-summary', profile?.employee_id, start, end, employeeIds],
        queryFn: async () => {
            if (!team?.length) return []

            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

            return mapWithConcurrency(team, SUMMARY_CONCURRENCY, async member => {
                try {
                    const response = await fetch(
                        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-aggregate`,
                        {
                            method: 'POST',
                            headers: {
                                Authorization: `Bearer ${session.access_token}`,
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                                employee_id: member.employee_id,
                                start_date: start,
                                end_date: end,
                            }),
                        },
                    )

                    if (!response.ok) return { ...member, ...unavailableMetrics }

                    const result = parseAggregateSummary(await response.json().catch(() => null))
                    if (result.state === 'unavailable'
                        || result.data.employee_id !== member.employee_id
                        || result.data.start_date !== start
                        || result.data.end_date !== end) {
                        return { ...member, ...unavailableMetrics }
                    }

                    return { ...member, ...toSummaryMetrics(result) }
                } catch {
                    return { ...member, ...unavailableMetrics }
                }
            })
        },
        enabled: !!team && !!profile?.employee_id,
        staleTime: 60000,
        refetchOnWindowFocus: true,
    })

    const complete = !!summaries && summaries.every(summary => summary.summaryState === 'available')
    const teamTotals = {
        totalWorkedHours: complete ? summaries.reduce((sum, summary) => sum + (summary.total_worked_hours ?? 0), 0) : null,
        totalViolationHours: complete ? summaries.reduce((sum, summary) => sum + (summary.total_violation_hours ?? 0), 0) : null,
        totalExceptionDays: complete ? summaries.reduce((sum, summary) => sum + (summary.exception_days ?? 0), 0) : null,
        teamSize: team?.length || 0,
    }

    return {
        summaries,
        teamTotals,
        isLoading: isTeamLoading || isSummaryLoading,
        error: teamError ?? summaryError,
        refetch: refetchSummaries,
        refetchTeam,
    }
}
