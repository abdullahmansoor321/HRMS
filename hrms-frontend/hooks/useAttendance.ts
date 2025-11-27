import { createClient } from '@/lib/supabase/client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'

export function useAttendance() {
    const supabase = createClient()
    const queryClient = useQueryClient()
    const { profile } = useAuth()
    const today = format(new Date(), 'yyyy-MM-dd')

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
    })

    // Fetch the very last event to determine current status (Check In/Out)
    const { data: latestEvent, isLoading: isLoadingLatest } = useQuery({
        queryKey: ['attendance', 'latest', profile?.employee_id],
        queryFn: async () => {
            if (!profile?.employee_id) return null

            const { data, error } = await supabase
                .from('AttendanceEvents')
                .select('*')
                .eq('employee_id', profile.employee_id)
                .order('event_timestamp', { ascending: false })
                .limit(1)
                .maybeSingle()

            if (error) throw error
            return data
        },
        enabled: !!profile?.employee_id,
    })

    // Check In Mutation
    const checkInMutation = useMutation({
        mutationFn: async () => {
            const { data: { session } } = await supabase.auth.getSession()
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/attendance-check-in`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                    },
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to check in')
            }
            return response.json()
        },
        onSuccess: (data) => {
            toast.success('Checked in successfully', {
                description: 'Your attendance has been recorded'
            })
            queryClient.invalidateQueries({ queryKey: ['attendance'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['recent-activity'] })
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })

    // Check Out Mutation
    const checkOutMutation = useMutation({
        mutationFn: async () => {
            const { data: { session } } = await supabase.auth.getSession()
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/attendance-check-out`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                    },
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to check out')
            }
            return response.json()
        },
        onSuccess: (data) => {
            toast.success('Checked out successfully', {
                description: 'Your attendance has been recorded'
            })
            queryClient.invalidateQueries({ queryKey: ['attendance'] })
            queryClient.invalidateQueries({ queryKey: ['daily-summary'] })
            queryClient.invalidateQueries({ queryKey: ['recent-activity'] })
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
        isLoading: isLoadingToday || isLoadingLatest,
        isCheckedIn,
        checkIn: checkInMutation.mutate,
        checkOut: checkOutMutation.mutate,
        isCheckingIn: checkInMutation.isPending,
        isCheckingOut: checkOutMutation.isPending,
    }
}
