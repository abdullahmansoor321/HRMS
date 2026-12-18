import { createClient } from '@/lib/supabase/client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { useState } from 'react'
import { useLocationAccess } from './useLocationAccess'
import { nextAttendanceDay } from '@/lib/attendance-day'

/**
 * Call backend verify-access Edge Function with JWT authentication
 */
async function verifyAccessWithBackend(latitude: number | null, longitude: number | null, userIp: string | null): Promise<{ allowed: boolean; method: string; reason: string }> {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session?.access_token) {
        throw new Error('Not authenticated');
    }

    const edgeFunctionUrl = `${supabaseUrl}/functions/v1/verify-access`;

    const response = await fetch(edgeFunctionUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
            latitude,
            longitude,
            user_ip: userIp,
        }),
    });

    if (!response.ok) {
        throw new Error(`Verification failed (${response.status})`);
    }

    return response.json();
}

export function useAttendance(attendanceDay?: string) {
    const supabase = createClient()
    const queryClient = useQueryClient()
    const { profile } = useAuth()
    const { verifyAccess } = useLocationAccess()
    const today = attendanceDay ?? format(new Date(), 'yyyy-MM-dd')
    const end = nextAttendanceDay(today)

    // Track the check-in time immediately after checking in
    const [checkInTime, setCheckInTime] = useState<Date | null>(null)

    // Track progress during check-in/out for better UX
    const [checkInStep, setCheckInStep] = useState<'idle' | 'location' | 'verifying' | 'recording'>('idle')
    const [checkOutStep, setCheckOutStep] = useState<'idle' | 'location' | 'verifying' | 'recording'>('idle')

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
                .lt('event_timestamp', `${end}T00:00:00`)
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
    const { data: latestEvent, isLoading: isLoadingLatest, error: latestError, refetch: refetchLatest } = useQuery({
        queryKey: ['attendance', 'latest', today, profile?.employee_id],
        queryFn: async () => {
            if (!profile?.employee_id) return null

            const { data, error } = await supabase
                .from('AttendanceEvents')
                .select('*')
                .eq('employee_id', profile.employee_id)
                .gte('event_timestamp', `${today}T00:00:00`)
                .lt('event_timestamp', `${end}T00:00:00`)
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
            // Step 1: Get location data (GPS + IP collected by verifyAccess)
            setCheckInStep('location')
            console.log('[useAttendance] Getting location for check-in...')
            const verification = await verifyAccess()

            if (!verification.allowed) {
                throw new Error('Could not get location data')
            }

            // Step 2: Verify with backend using the already-collected GPS and IP
            setCheckInStep('verifying')
            console.log('[useAttendance] Verifying with backend...')
            const backendVerification = await verifyAccessWithBackend(
                verification.gpsLocation?.latitude || null,
                verification.gpsLocation?.longitude || null,
                verification.userIp || null
            )

            if (!backendVerification.allowed) {
                throw new Error(backendVerification.reason)
            }

            console.log(`[useAttendance] Location verified via ${backendVerification.method}`)

            // Step 3: Proceed with check-in after location verification
            setCheckInStep('recording')
            // Capture check-in time BEFORE the API call to avoid network delay affecting displayed time
            const clickTime = new Date()
            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/attendance-check-in`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        client_timestamp: clickTime.toISOString(),
                        verification_method: backendVerification.method,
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
            setCheckInStep('idle')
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
            setCheckInStep('idle')
            queryClient.invalidateQueries({ queryKey: ['attendance'] })
            const message = error.message

            // Parse backend verification errors with clear distinction between location and IP issues
            if (message.includes('Location verified') && message.includes('IP is not whitelisted')) {
                // Location OK ✓, but IP failed ✗ - THIS IS YOUR MOBILE DATA CASE!
                toast.error('🔒 Mobile Network Not Whitelisted', {
                    description: 'Your location is fine, but this mobile IP is not registered. Contact your admin with your current IP.'
                })
            } else if (message.includes('GPS not available') && message.includes('not whitelisted')) {
                // Both GPS and IP failed
                toast.error('⚠️ Cannot Verify Your Location', {
                    description: 'Turn on location services OR connect to an approved network (office WiFi/VPN).'
                })
            } else if (message.includes('m from office')) {
                // Outside geofence - extract distance (backend returns "1112m from office")
                const match = message.match(/(\d+)m from office/)
                const distance = match ? match[1] : 'too far'
                toast.error('📍 Too Far From Office', {
                    description: `You're ${distance}m away. Please move closer to the office.`
                })
            } else if (message.includes('GPS not available')) {
                toast.error('📡 Location Services Disabled', {
                    description: 'Please enable location on your device and try again.'
                })
            } else if (message.includes('not whitelisted')) {
                toast.error('🔒 Network Not Authorized', {
                    description: 'Your network IP is not recognized. Contact your admin.'
                })
            } else if (message.includes('location data')) {
                toast.error('📡 Unable to Get Location', {
                    description: 'Please enable location services and try again.'
                })
            } else {
                toast.error('Check-in Failed', { description: message })
            }
        },
    })

    // Check Out Mutation
    const checkOutMutation = useMutation({
        mutationFn: async () => {
            // Step 1: Get location data (GPS + IP collected by verifyAccess)
            setCheckOutStep('location')
            console.log('[useAttendance] Getting location for check-out...')
            const verification = await verifyAccess()

            if (!verification.allowed) {
                throw new Error('Could not get location data')
            }

            // Step 2: Verify with backend using the already-collected GPS and IP
            setCheckOutStep('verifying')
            console.log('[useAttendance] Verifying with backend...')
            const backendVerification = await verifyAccessWithBackend(
                verification.gpsLocation?.latitude || null,
                verification.gpsLocation?.longitude || null,
                verification.userIp || null
            )

            if (!backendVerification.allowed) {
                throw new Error(backendVerification.reason)
            }

            console.log(`[useAttendance] Location verified via ${backendVerification.method}`)

            // Step 3: Proceed with check-out after location verification
            setCheckOutStep('recording')
            // Capture check-out time BEFORE the API call
            const clickTime = new Date()
            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/attendance-check-out`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        client_timestamp: clickTime.toISOString(),
                        verification_method: backendVerification.method,
                    })
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to check out')
            }
            return response.json()
        },
        onSuccess: () => {
            setCheckOutStep('idle')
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
            setCheckOutStep('idle')
            queryClient.invalidateQueries({ queryKey: ['attendance'] })
            const message = error.message

            // Parse backend verification errors with clear distinction between location and IP issues
            if (message.includes('Location verified') && message.includes('IP is not whitelisted')) {
                // Location OK ✓, but IP failed ✗ - THIS IS YOUR MOBILE DATA CASE!
                toast.error('🔒 Mobile Network Not Whitelisted', {
                    description: 'Your location is fine, but this mobile IP is not registered. Contact your admin with your current IP.'
                })
            } else if (message.includes('GPS not available') && message.includes('not whitelisted')) {
                // Both GPS and IP failed
                toast.error('⚠️ Cannot Verify Your Location', {
                    description: 'Turn on location services OR connect to an approved network (office WiFi/VPN).'
                })
            } else if (message.includes('m from office')) {
                // Outside geofence - extract distance (backend returns "1112m from office")
                const match = message.match(/(\d+)m from office/)
                const distance = match ? match[1] : 'too far'
                toast.error('📍 Too Far From Office', {
                    description: `You're ${distance}m away. Please move closer to the office.`
                })
            } else if (message.includes('GPS not available')) {
                toast.error('📡 Location Services Disabled', {
                    description: 'Please enable location on your device and try again.'
                })
            } else if (message.includes('not whitelisted')) {
                toast.error('🔒 Network Not Authorized', {
                    description: 'Your network IP is not recognized. Contact your admin.'
                })
            } else if (message.includes('location data')) {
                toast.error('📡 Unable to Get Location', {
                    description: 'Please enable location services and try again.'
                })
            } else {
                toast.error('Check-out Failed', { description: message })
            }
        },
    })

    // Derive current status from LATEST event (not just today's)
    const isCheckedIn = latestEvent?.event_type === 'CHECK_IN'

    return {
        todayEvents,
        latestEvent,
        latestError,
        refetchLatest,
        checkInTime,
        isLoading: isLoadingToday || isLoadingLatest,
        isCheckedIn,
        checkIn: checkInMutation.mutate,
        checkOut: checkOutMutation.mutate,
        isCheckingIn: checkInMutation.isPending,
        isCheckingOut: checkOutMutation.isPending,
        checkInStep,
        checkOutStep,
        checkInError: checkInMutation.error,
        checkOutError: checkOutMutation.error,
    }
}
