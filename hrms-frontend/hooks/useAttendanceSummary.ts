import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'

// Helper to get date string N days before a given date string
function getDateNDaysAgo(dateStr: string, n: number): string {
    const [year, month, day] = dateStr.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    date.setUTCDate(date.getUTCDate() - n)
    const y = date.getUTCFullYear()
    const m = String(date.getUTCMonth() + 1).padStart(2, '0')
    const d = String(date.getUTCDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

// Helper to format Date to YYYY-MM-DD string
function formatDateToString(date: Date): string {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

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
    startDate?: Date | string,
    endDate?: Date | string,
    employeeId?: number
) {
    const supabase = createClient()
    const { profile } = useAuth()
    
    // Use server date from auth-me response as default end date
    const serverDate = profile?.serverDate || ''
    
    // Convert Date objects to strings if needed, otherwise use strings directly
    const start = startDate 
        ? (typeof startDate === 'string' ? startDate : formatDateToString(startDate))
        : (serverDate ? getDateNDaysAgo(serverDate, 30) : '')
    const end = endDate 
        ? (typeof endDate === 'string' ? endDate : formatDateToString(endDate))
        : serverDate
    const targetEmployeeId = employeeId || profile?.employee_id

    const { data: summary, isLoading, error, refetch } = useQuery({
        queryKey: ['attendance-summary', profile?.employee_id, start, end, targetEmployeeId],
        queryFn: async () => {
            if (!targetEmployeeId) return null

            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Sign in to load attendance history')

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-aggregate`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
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
        enabled: !!targetEmployeeId && !!start && !!end && start <= end,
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
