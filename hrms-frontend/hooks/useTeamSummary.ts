import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format, subDays } from 'date-fns'
import { useEffect, useState } from 'react'
import { useApproverTeam } from './useApproverTeam'

export interface TeamMemberSummary {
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

export function useTeamSummary(startDate?: Date, endDate?: Date) {
    const supabase = createClient()
    const { team, isLoading: isTeamLoading } = useApproverTeam()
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

    // Determine polling strategy based on team size
    // For teams > 20 members, disable polling to reduce backend load (N requests per interval)
    // Smaller teams can use moderate polling; rely on mutations and refetchOnWindowFocus
    const isLargeTeam = (team?.length || 0) > 20
    const refetchIntervalMs = isLargeTeam ? false : false // Disabled for all teams - rely on window focus
    
    const { data: summaries, isLoading: isSummaryLoading, error, refetch } = useQuery({
        queryKey: ['team-summary', start, end, team?.map(t => t.employee_id)],
        queryFn: async () => {
            if (!team || team.length === 0) return []

            const { data: { session } } = await supabase.auth.getSession()

            // Fetch summary for each team member in parallel
            const summaryPromises = team.map(async (member) => {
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
                                employee_id: member.employee_id,
                                start_date: start,
                                end_date: end,
                            }),
                        }
                    )

                    if (!response.ok) {
                        console.warn(`Failed to fetch summary for employee ${member.employee_id}`)
                        return {
                            employee_id: member.employee_id,
                            name: member.name,
                            email: member.email,
                            team_name: member.team_name,
                            job_title: member.job_title,
                            total_worked_hours: 0,
                            total_required_hours: 0,
                            total_violation_hours: 0,
                            total_compensatory_hours: 0,
                            net_violation_hours: 0,
                            leave_days: 0,
                            exception_days: 0,
                        } as TeamMemberSummary
                    }

                    const data = await response.json()
                    
                    // Count leave days (API may use NO_ATTENDANCE or LEAVE for non-attendance days)
                    const leaveDays = data.days?.filter(
                        (d: { status: string }) => d.status === 'NO_ATTENDANCE' || d.status === 'LEAVE'
                    ).length || 0
                    
                    // Count exception days
                    const exceptionDays = data.days?.filter(
                        (d: { status: string }) => d.status === 'EXCEPTION_DAY'
                    ).length || 0

                    return {
                        employee_id: member.employee_id,
                        name: member.name,
                        email: member.email,
                        team_name: member.team_name,
                        job_title: member.job_title,
                        total_worked_hours: data.total_worked_hours || 0,
                        total_required_hours: data.total_required_hours || 0,
                        total_violation_hours: data.total_violation_hours || 0,
                        total_compensatory_hours: data.total_compensatory_hours || 0,
                        net_violation_hours: data.net_violation_hours || 0,
                        leave_days: leaveDays,
                        exception_days: exceptionDays,
                    } as TeamMemberSummary
                } catch (err) {
                    console.error(`Error fetching summary for employee ${member.employee_id}:`, err)
                    return {
                        employee_id: member.employee_id,
                        name: member.name,
                        email: member.email,
                        team_name: member.team_name,
                        job_title: member.job_title,
                        total_worked_hours: 0,
                        total_required_hours: 0,
                        total_violation_hours: 0,
                        total_compensatory_hours: 0,
                        net_violation_hours: 0,
                        leave_days: 0,
                        exception_days: 0,
                    } as TeamMemberSummary
                }
            })

            return Promise.all(summaryPromises)
        },
        enabled: !!team && team.length > 0,
        staleTime: 60000, // 60 seconds - team summaries computed from aggregated employee data
        refetchInterval: refetchIntervalMs, // No continuous polling - reduces backend load (N requests/interval × team size)
        refetchOnWindowFocus: true, // Auto-refresh when approver returns to tab
        refetchIntervalInBackground: false, // Don't poll when tab is inactive
        // Note: Team summaries make N requests per poll (N = team size). For teams > 20 members,
        // disable polling entirely to prevent backend overload. Use manual refetch() for on-demand updates.
    })

    // Calculate team totals
    const teamTotals = {
        totalWorkedHours: summaries?.reduce((sum, s) => sum + s.total_worked_hours, 0) || 0,
        totalViolationHours: summaries?.reduce((sum, s) => sum + s.total_violation_hours, 0) || 0,
        totalExceptionDays: summaries?.reduce((sum, s) => sum + s.exception_days, 0) || 0,
        teamSize: team?.length || 0,
    }

    return {
        summaries,
        teamTotals,
        isLoading: isTeamLoading || isSummaryLoading,
        error,
        refetch,
    }
}
