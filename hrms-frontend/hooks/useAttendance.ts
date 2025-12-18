import { createClient } from '@/lib/supabase/client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { useState } from 'react'

export function useAttendance() {
    const supabase = createClient()
    const queryClient = useQueryClient()
    const { profile } = useAuth()
    // Use server date directly from auth-me response (YYYY-MM-DD format)
    const today = profile?.serverDate || new Date().toISOString().split('T')[0]
    
    // Track the check-in time immediately after checking in
    const [checkInTime, setCheckInTime] = useState<Date | null>(null)

    // Fetch today's events for the list/log
    const { data: todayEvents, isLoading: isLoadingToday } = useQuery({
        queryKey: ['attendance', 'today', today, profile?.employee_id],
        queryFn: async () => {
            if (!profile?.employee_id) return []

            const { data, error } = await supabase
                .from('AttendanceEvents')
                .select('*')
                .eq('employee_id', profile.employee_id)
                .gte('event_timestamp', `${today}T00:00:00`)
                .lt('event_timestamp', `${today}T23:59:59`)
                .order('event_timestamp', { ascending: true })

            if (error) throw error
            return data
        },
        enabled: !!profile?.employee_id,
        staleTime: 15000, // 15 seconds - seamless refresh
        refetchInterval: 15000, // Poll every 15 seconds for smooth real-time updates
        refetchOnWindowFocus: true, // Always refresh when user returns to tab
    })

    // Fetch TODAY's last event to determine current status (Check In/Out)
    // Only today's events matter for determining if currently checked in
    const { data: latestEvent, isLoading: isLoadingLatest } = useQuery({
        queryKey: ['attendance', 'latest', today, profile?.employee_id],
        queryFn: async () => {
            if (!profile?.employee_id) return null

            const { data, error } = await supabase
                .from('AttendanceEvents')
                .select('*')
                .eq('employee_id', profile.employee_id)
                .gte('event_timestamp', `${today}T00:00:00`)
                .lt('event_timestamp', `${today}T23:59:59`)
                .order('event_timestamp', { ascending: false })
                .limit(1)
                .maybeSingle()

            if (error) throw error
            return data
        },
        enabled: !!profile?.employee_id,
        staleTime: 10000, // 10 seconds - critical for check-in/out status
        refetchInterval: 10000, // Poll every 10 seconds for immediate status updates
        refetchOnWindowFocus: true, // Always refresh when user returns to tab
    })

    // Check In Mutation
    const checkInMutation = useMutation({
        mutationFn: async () => {
            // Capture check-in time BEFORE the API call to avoid network delay affecting displayed time
            const clickTime = new Date()
            const { data: { session } } = await supabase.auth.getSession()
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/attendance-check-in`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        client_timestamp: clickTime.toISOString()
                    })
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to check in')
            }
            const result = await response.json()
            // Return both the result and the captured click time
            return { ...result, _clickTime: clickTime }
        },
        onSuccess: (data) => {
            // Use the click time captured before API call, not current time
            setCheckInTime(data._clickTime || new Date())
            toast.success('Checked in successfully', {
                description: 'Your attendance has been recorded'
            })
            queryClient.invalidateQueries({ queryKey: ['attendance'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['recent-activity'] })
            queryClient.invalidateQueries({ queryKey: ['attendance-summary'] })
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })

    // Check Out Mutation
    const checkOutMutation = useMutation({
        mutationFn: async () => {
            // Capture check-out time BEFORE the API call
            const clickTime = new Date()
            const { data: { session } } = await supabase.auth.getSession()
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/attendance-check-out`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        client_timestamp: clickTime.toISOString()
                    })
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to check out')
            }
            return response.json()
        },
        onSuccess: (data) => {
            // Clear check-in time when checking out
            setCheckInTime(null)
            toast.success('Checked out successfully', {
                description: 'Your attendance has been recorded'
            })
            queryClient.invalidateQueries({ queryKey: ['attendance'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['recent-activity'] })
            queryClient.invalidateQueries({ queryKey: ['attendance-summary'] })
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })

    // Derive current status from LATEST event (not just today's)
    const isCheckedIn = latestEvent?.event_type === 'CHECK_IN'

    return {
        todayEvents,
        latestEvent,
        checkInTime,
        isLoading: isLoadingToday || isLoadingLatest,
        isCheckedIn,
        checkIn: checkInMutation.mutate,
        checkOut: checkOutMutation.mutate,
        isCheckingIn: checkInMutation.isPending,
        isCheckingOut: checkOutMutation.isPending,
    }
}
