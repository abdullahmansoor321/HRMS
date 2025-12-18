import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format, subDays } from 'date-fns'
import { useAuth } from '@/contexts/AuthContext'
import { getPKTNow } from '@/lib/utils'

export interface DailySummaryItem {
    date: string
    first_check_in: string | null
    last_check_out: string | null
    worked_hours: number
    core_absence_hours: number
    penalty_hours: number
    base_required_hours: number
    effective_required_hours: number
    violation_hours: number
    status: 'OK' | 'VIOLATION' | 'NO_ATTENDANCE' | 'EXCEPTION_DAY' | 'WEEKEND' | 'LEAVE'
    exception_type?: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY' | null
    notes?: string | null
    sessions?: { check_in: string, check_out: string | null, hours: number | null, is_orphan?: boolean }[]
    has_orphan_checkin?: boolean
}

export interface AggregateSummary {
    employee_id: number
    start_date: string
    end_date: string
    total_worked_hours: number
    total_required_hours: number
    total_violation_hours: number
    total_compensatory_hours: number
    net_violation_hours: number
    total_leaves: number
    days: DailySummaryItem[]
}

export function useAttendanceSummary(
    startDate?: Date,
    endDate?: Date,
    employeeId?: number
) {
    const supabase = createClient()
    const { profile } = useAuth()
    
    // Default to last 30 days if not specified
    const defaultEndDate = getPKTNow()
    const defaultStartDate = subDays(defaultEndDate, 30)
    
    const start = startDate ? format(startDate, 'yyyy-MM-dd') : format(defaultStartDate, 'yyyy-MM-dd')
    const end = endDate ? format(endDate, 'yyyy-MM-dd') : format(defaultEndDate, 'yyyy-MM-dd')
    const targetEmployeeId = employeeId || profile?.employee_id

    const { data: summary, isLoading, error, refetch } = useQuery({
        queryKey: ['attendance-summary', start, end, targetEmployeeId],
        queryFn: async () => {
            if (!targetEmployeeId) return null

            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-aggregate`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        employee_id: targetEmployeeId,
                        start_date: start,
                        end_date: end,
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to fetch attendance summary')
            }

            return response.json() as Promise<AggregateSummary>
        },
        enabled: !!targetEmployeeId,
        staleTime: 10000, // 10 seconds - seamless update for employee attendance view
        refetchInterval: 20000, // Poll every 20 seconds for fresh summary data
        refetchOnWindowFocus: true, // Always refresh when tab returns to focus
    })

    return {
        summary,
        days: summary?.days || [],
        totalWorkedHours: summary?.total_worked_hours || 0,
        totalRequiredHours: summary?.total_required_hours || 0,
        totalViolationHours: summary?.total_violation_hours || 0,
        totalCompensatoryHours: summary?.total_compensatory_hours || 0,
        netViolationHours: summary?.net_violation_hours || 0,
        totalLeaves: summary?.total_leaves || 0,
        isLoading,
        error,
        refetch,
    }
}
