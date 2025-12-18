import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useAuth } from '@/contexts/AuthContext'

export interface DailySummarySession {
    check_in: string
    check_out: string | null
    duration_hours: number
}

export interface DailySummary {
    employee_id: number
    date: string
    first_check_in: string | null
    last_check_out: string | null
    worked_hours: number
    core_hours_info: { start: string; end: string } | null
    core_absence_hours: number
    penalty_hours: number
    base_required_hours: number
    effective_required_hours: number
    violation_hours: number
    status: 'OK' | 'VIOLATION' | 'NO_ATTENDANCE' | 'EXCEPTION_DAY' | 'LEAVE' | 'WEEKEND'
    exception_type?: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY' | null
    sessions?: DailySummarySession[]
    core_hours_status?: 'not_started' | 'in_progress' | 'completed' | 'not_applicable'
}

export function useDailySummary(date?: Date, employeeId?: number) {
    const supabase = createClient()
    const { profile } = useAuth()
    // Use server date from auth-me response as default
    const targetDate = date ? format(date, 'yyyy-MM-dd') : (profile?.serverDate || new Date().toISOString().split('T')[0])
    const targetEmployeeId = employeeId || profile?.employee_id

    const { data: summary, isLoading, error, refetch } = useQuery({
        queryKey: ['daily-summary', targetDate, targetEmployeeId],
        queryFn: async () => {
            if (!targetEmployeeId) return null

            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-daily`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        date: targetDate,
                        employee_id: targetEmployeeId,
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to fetch daily summary')
            }

            return response.json() as Promise<DailySummary>
        },
        enabled: !!targetEmployeeId,
        staleTime: 15000, // 15 seconds for seamless updates
        refetchInterval: 20000, // Poll every 20 seconds for smooth daily summary refresh
        refetchOnWindowFocus: true, // Always refresh when user returns
    })

    return {
        summary,
        isLoading,
        error,
    }
}
