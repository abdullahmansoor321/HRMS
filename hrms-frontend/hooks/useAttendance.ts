import { createClient } from '@/lib/supabase/client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { useState } from 'react'
import { useLocationAccess } from './useLocationAccess'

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

    console.log('[Attendance] Backend verification - GPS:', latitude, longitude, 'IP:', userIp);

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
        const errorText = await response.text();
        console.error('[Attendance] Backend error:', response.status, errorText);
        throw new Error(`Verification failed (${response.status})`);
    }

    const result = await response.json();
    console.log('[Attendance] Backend verification result:', result);
    return result;
}

export function useAttendance() {
    const supabase = createClient()
    const queryClient = useQueryClient()
    const { profile } = useAuth()
    const { verifyAccess } = useLocationAccess()
    const today = format(new Date(), 'yyyy-MM-dd')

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
            // Step 1: Get location data
            console.log('[useAttendance] Getting location for check-in...')
            const verification = await verifyAccess()

            if (!verification.allowed) {
                throw new Error('Could not get location data')
            }

            // Step 2: Verify with backend (requires JWT)
            console.log('[useAttendance] Verifying with backend...')
            const gpsLocation = await (async () => {
                return new Promise<any>((resolve) => {
                    navigator.geolocation.getCurrentPosition(
                        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
                        () => resolve(null),
                        { enableHighAccuracy: true, timeout: 8000 }
                    )
                })
            })()

            const userIp = await (async () => {
                try {
                    const res = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(5000) })
                    return (await res.json()).ip
                } catch {
                    return null
                }
            })()

            const backendVerification = await verifyAccessWithBackend(
                gpsLocation?.latitude || null,
                gpsLocation?.longitude || null,
                userIp
            )

            if (!backendVerification.allowed) {
                throw new Error(backendVerification.reason)
            }

            console.log(`[useAttendance] Location verified via ${backendVerification.method}`)

            // Step 3: Proceed with check-in after location verification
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
            console.error('[useAttendance] Check-in error:', error.message)
            const message = error.message

            // Parse backend verification errors with clear distinction between location and IP issues
            if (message.includes('Location verified') && message.includes('IP is not whitelisted')) {
                // Location OK ✓, but IP failed ✗ - THIS IS YOUR MOBILE DATA CASE!
                toast.error('🔒 Mobile Network Not Whitelisted', {
                    description: 'Your location is fine, but this mobile IP is not registered. Contact your admin with your current IP.'
                })
            } else if (message.includes('GPS not available') && message.includes('not whitelisted')) {
                // Both failed
                toast.error('⚠️ Verification Failed', {
                    description: 'Enable location services and check your network connection.'
                })
            } else if (message.includes('from office') && message.includes('max:')) {
                // Outside geofence - extract distance
                const match = message.match(/(\\d+)m from office/)
                const distance = match ? match[1] : 'too far'
                toast.error('📍 Too Far From Office', {
                    description: `You're ${distance}m away. Please move closer.`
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
            // Step 1: Get location data
            console.log('[useAttendance] Getting location for check-out...')
            const verification = await verifyAccess()

            if (!verification.allowed) {
                throw new Error('Could not get location data')
            }

            // Step 2: Verify with backend (requires JWT)
            console.log('[useAttendance] Verifying with backend...')
            const gpsLocation = await (async () => {
                return new Promise<any>((resolve) => {
                    navigator.geolocation.getCurrentPosition(
                        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
                        () => resolve(null),
                        { enableHighAccuracy: true, timeout: 8000 }
                    )
                })
            })()

            const userIp = await (async () => {
                try {
                    const res = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(5000) })
                    return (await res.json()).ip
                } catch {
                    return null
                }
            })()

            const backendVerification = await verifyAccessWithBackend(
                gpsLocation?.latitude || null,
                gpsLocation?.longitude || null,
                userIp
            )

            if (!backendVerification.allowed) {
                throw new Error(backendVerification.reason)
            }

            console.log(`[useAttendance] Location verified via ${backendVerification.method}`)

            // Step 3: Proceed with check-out after location verification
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
            console.error('[useAttendance] Check-out error:', error.message)
            const message = error.message

            // Parse backend verification errors with clear distinction between location and IP issues
            if (message.includes('Location verified') && message.includes('IP is not whitelisted')) {
                // Location OK ✓, but IP failed ✗ - THIS IS YOUR MOBILE DATA CASE!
                toast.error('🔒 Mobile Network Not Whitelisted', {
                    description: 'Your location is fine, but this mobile IP is not registered. Contact your admin with your current IP.'
                })
            } else if (message.includes('GPS not available') && message.includes('not whitelisted')) {
                // Both failed
                toast.error('⚠️ Verification Failed', {
                    description: 'Enable location services and check your network connection.'
                })
            } else if (message.includes('from office') && message.includes('max:')) {
                // Outside geofence - extract distance
                const match = message.match(/(\\d+)m from office/)
                const distance = match ? match[1] : 'too far'
                toast.error('📍 Too Far From Office', {
                    description: `You're ${distance}m away. Please move closer.`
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
        checkInTime,
        isLoading: isLoadingToday || isLoadingLatest,
        isCheckedIn,
        checkIn: checkInMutation.mutate,
        checkOut: checkOutMutation.mutate,
        isCheckingIn: checkInMutation.isPending,
        isCheckingOut: checkOutMutation.isPending,
    }
}
