import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useAuth } from '@/contexts/AuthContext'
import { useEffect } from 'react'

export interface DailySummarySession {
    check_in: string
    check_out: string | null
    duration_hours: number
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

            // opt-in debug flag via localStorage or request body
            const debugFlag = typeof window !== 'undefined' && (localStorage.getItem('summaryDebug') === 'true')

            const bodyObj: any = {
                date: targetDate,
                employee_id: targetEmployeeId,
            }
            if (debugFlag) bodyObj.debug = true

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summary-daily`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(bodyObj),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to fetch daily summary')
            }

            const json = await response.json() as DailySummary & { _debug?: any }

            // Temporary client-side debug logs (enable with localStorage.setItem('summaryDebug','true'))
            try {
                if (debugFlag) {
                    console.debug('[useDailySummary] summary-daily raw response:', json)
                    if (json._debug) console.debug('[useDailySummary] _debug:', json._debug)
                    if (json._debug && json._debug.events_count > 0 && json._debug.worked_hours === 0) {
                        console.warn('[useDailySummary] Detected events_count > 0 but worked_hours === 0')
                    }
                }
            } catch (e) {
                // ignore logging errors
            }

            return json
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
                (payload: any) => {
                    // Check if the event is for today's date
                    const eventDate = (payload.new as any)?.event_timestamp?.split('T')[0] || (payload.old as any)?.event_timestamp?.split('T')[0]
                    if (eventDate === targetDate) {
                        console.debug('[useDailySummary] Attendance event detected, refetching...', payload)
                        // Immediately refetch on any attendance change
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
    }
}
