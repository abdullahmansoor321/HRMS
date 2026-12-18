import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useAuth } from '@/contexts/AuthContext'
import { useEffect } from 'react'

export interface DailySummarySession {
    check_in: string
    check_out: string | null
    hours?: number | null
    duration_hours?: number
    is_orphan?: boolean
    is_ongoing?: boolean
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
    is_ongoing_session?: boolean
    server_timestamp?: string
}

export function useDailySummary(date?: Date | string, employeeId?: number) {
    const supabase = createClient()
    const { profile } = useAuth()
    // Use server date from auth-me response as default
    const targetDate = typeof date === 'string' ? date : date ? format(date, 'yyyy-MM-dd') : (profile?.serverDate || new Date().toISOString().split('T')[0])
    const targetEmployeeId = employeeId || profile?.employee_id

    const { data: summary, isLoading, error, refetch } = useQuery({
        queryKey: ['daily-summary', targetDate, targetEmployeeId],
        queryFn: async () => {
            if (!targetEmployeeId) return null

            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

            // opt-in debug flag via localStorage or request body
            const debugFlag = typeof window !== 'undefined' && (localStorage.getItem('summaryDebug') === 'true')

            const body = {
                date: targetDate,
                employee_id: targetEmployeeId,
                ...(debugFlag && { debug: true }),
            }

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-daily`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(body),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to fetch daily summary')
            }

            return await response.json() as DailySummary
        },
        enabled: !!targetEmployeeId,
        staleTime: 15000, // 15 seconds for seamless updates
        refetchInterval: 20000, // Poll every 20 seconds for smooth daily summary refresh
        refetchOnWindowFocus: true, // Always refresh when user returns
    })

    // Subscribe to real-time attendance events for this employee on the target date
    useEffect(() => {
        if (!targetEmployeeId || !targetDate) return

        const subscription = supabase
            .channel(`attendance-events:employee-${targetEmployeeId}:${targetDate}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'AttendanceEvents',
                    filter: `employee_id=eq.${targetEmployeeId}`,
                },
                (payload) => {
                    // Check if the event is for today's date
                    const current = payload.new as { event_timestamp?: string }
                    const previous = payload.old as { event_timestamp?: string }
                    const eventDate = (current.event_timestamp ?? previous.event_timestamp)?.slice(0, 10)
                    if (eventDate === targetDate) {
                        refetch()
                    }
                }
            )
            .subscribe()

        return () => {
            subscription.unsubscribe()
        }
    }, [targetEmployeeId, targetDate, refetch, supabase])

    return {
        summary,
        isLoading,
        error,
        refetch,
    }
}
