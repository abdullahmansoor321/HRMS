'use client'

import { createClient } from '@/lib/supabase/client'
import { AuthMeResponse } from '@/types/api'
import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'

// Anchor for server time - persists across component mounts
interface ServerTimeAnchor {
    serverTime: string
    perfNow: number
}

interface AuthContextType {
    user: User | null
    profile: AuthMeResponse | null
    serverTimeAnchor: ServerTimeAnchor | null
    isLoading: boolean
    noEmployeeProfile: boolean
    isEmployee: boolean
    isApprover: boolean
    isAdmin: boolean
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [profile, setProfile] = useState<AuthMeResponse | null>(null)
    const [serverTimeAnchor, setServerTimeAnchor] = useState<ServerTimeAnchor | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [noEmployeeProfile, setNoEmployeeProfile] = useState(false)
    const supabase = createClient()
    const isMountedRef = useRef(true)
    const router = useRouter()



    // Memoized fetchProfile to avoid closure issues
    const fetchProfile = useCallback(async (retryCount = 0) => {
        try {
            let session = (await supabase.auth.getSession()).data.session

            // If no session, check if user exists and attempt to restore
            if (!session) {
                console.warn('[Auth] No session found, attempting to restore...')
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) {
                    console.log('[Auth] No authenticated user found, redirecting to login')
                    setProfile(null)
                    setIsLoading(false)
                    router.replace('/login')
                    return
                }
                // Try to get session again
                session = (await supabase.auth.getSession()).data.session
            }

            if (!session?.access_token) {
                console.error('[Auth] No access token available')
                setProfile(null)
                setIsLoading(false)
                router.replace('/login')
                return
            }

            const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/auth-me`

            let response
            try {
                response = await fetch(url, {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    cache: 'no-store',
                })
            } catch (fetchError) {
                console.error('[Auth] Fetch request failed:', fetchError)
                throw fetchError
            }

            if (!response.ok) {
                const errorText = await response.text()
                // If session was cleared (user signed out) while this request was in flight,
                // avoid logging/transitions caused by the inflight request.
                const { data: { session: currentSession } } = await supabase.auth.getSession()
                if (!currentSession || !isMountedRef.current) {
                    console.log('[Auth] Profile fetch aborted: no active session (likely signed out)')
                    return
                }

                console.error('[Auth] Profile fetch failed:', response.status, errorText)

                // Handle 401 Unauthorized - token may have expired
                if (response.status === 401) {
                    console.warn('[Auth] Session token expired, attempting refresh...')

                    // Attempt to refresh the session - ensure a refresh token exists first
                    const refreshToken = session?.refresh_token
                    if (!refreshToken) {
                        console.error('[Auth] No refresh token available for session; cannot refresh')
                        await supabase.auth.signOut()
                        setProfile(null)
                        setIsLoading(false)
                        router.replace('/login')
                        return
                    }

                    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession()
                    if (refreshError) {
                        // If the session was cleared during refresh, avoid noisy logs
                        const { data: { session: postRefreshSession } } = await supabase.auth.getSession()
                        if (!postRefreshSession || !isMountedRef.current) {
                            console.log('[Auth] Session refresh aborted: no active session')
                            return
                        }

                        // Log detailed info to help diagnose intermittent failures
                        console.error('[Auth] Session refresh error:', refreshError.message, { details: (refreshError as any)?.details })
                        // If refresh fails, clear session and redirect
                        await supabase.auth.signOut()
                        setProfile(null)
                        setIsLoading(false)
                        router.replace('/login')
                        return
                    }

                    if (!refreshed.session?.access_token) {
                        console.error('[Auth] Refresh returned no token')
                        await supabase.auth.signOut()
                        setProfile(null)
                        setIsLoading(false)
                        router.replace('/login')
                        return
                    }

                    // Retry fetchProfile with the new token (max 1 retry)
                    if (retryCount < 1) {
                        console.log('[Auth] Retrying profile fetch with refreshed token...')
                        setTimeout(() => fetchProfile(retryCount + 1), 500)
                        return
                    } else {
                        throw new Error('Failed to fetch profile after token refresh')
                    }
                }

                // Check if it's a 404 - user authenticated but no employee profile
                if (response.status === 404) {
                    setNoEmployeeProfile(true)
                    setProfile(null)
                    setIsLoading(false)
                    return
                }

                throw new Error(`Failed to fetch profile: ${response.status} - ${errorText}`)
            }

            // Success - reset noEmployeeProfile flag
            setNoEmployeeProfile(false)

            const data: AuthMeResponse = await response.json()

            // Validate roles exist
            if (!data.roles || data.roles.length === 0) {
                console.warn('[Auth] No roles found in profile, retrying...')
                if (retryCount < 2) {
                    // Retry after a short delay
                    setTimeout(() => fetchProfile(retryCount + 1), 1000)
                    return  // Don't set loading to false yet
                }
            }

            // Set server time anchor ONCE when profile is fetched
            // This persists across component mounts so time doesn't reset on tab switches
            if (data.serverTime && !serverTimeAnchor) {
                setServerTimeAnchor({
                    serverTime: data.serverTime,
                    perfNow: performance.now(),
                })
            }

            setProfile(data)
            setIsLoading(false)
        } catch (error) {
            console.error('[Auth] Error fetching profile:', error instanceof Error ? error.message : error)
            setProfile(null)
            setIsLoading(false)
        }
    }, [supabase, router])

    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null)
            if (session?.user) {
                fetchProfile()
            } else {
                setIsLoading(false)
            }
        })


        // Track the last user ID to detect actual sign-ins vs session revalidations
        let lastUserId: string | null = null

        // Listen for auth changes
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            console.log('[Auth] Auth state change:', event)
            const currentUserId = session?.user?.id ?? null
            setUser(session?.user ?? null)

            // Only fetch profile when it makes sense
            // SIGNED_IN: User just logged in, need to fetch profile
            //   BUT: Supabase fires SIGNED_IN on tab refocus too (session revalidation)
            //   So: Only fetch if user ID actually changed (real login)
            // USER_UPDATED: User changed profile data, need to refetch
            // TOKEN_REFRESHED: Token was refreshed but profile unchanged, skip fetch
            if (event === 'SIGNED_IN') {
                if (currentUserId !== lastUserId) {
                    // User ID changed - this is a real login
                    console.log('[Auth] New user signed in, fetching profile')
                    lastUserId = currentUserId
                    fetchProfile()
                } else {
                    // Same user - just session revalidation, skip
                    console.log('[Auth] Same user, skipping profile fetch (session revalidation)')
                }
            } else if (event === 'USER_UPDATED') {
                console.log('[Auth] User updated, refetching profile')
                fetchProfile()
            } else if (event === 'SIGNED_OUT') {
                lastUserId = null
                setProfile(null)
                setIsLoading(false)
                router.replace('/login')
            } else {
                // TOKEN_REFRESHED, PASSWORD_RECOVERY, etc. - profile unchanged
                console.log('[Auth] Skipping profile fetch for:', event)
            }
        })


        // Listen for visibility changes (tab becomes active)
        const handleVisibilityChange = async () => {
            if (document.visibilityState === 'visible') {
                console.log('[Auth] Tab became visible, checking session...')
                try {
                    const { data: { session } } = await supabase.auth.getSession()
                    if (session?.user) {
                        // Check if JWT is close to expiring
                        const expiresAt = (session.expires_at || 0) * 1000 // Convert to milliseconds
                        const now = Date.now()
                        const timeUntilExpiry = expiresAt - now
                        const minutesRemaining = Math.floor(timeUntilExpiry / 60000)

                        // Only refresh if JWT expires in less than 10 minutes
                        if (timeUntilExpiry < 10 * 60 * 1000) {
                            console.log(`[Auth] JWT expires in ${minutesRemaining} min, refreshing...`)

                            if (!session?.refresh_token) {
                                console.warn('[Auth] Visibility refresh skipped: no refresh token present')
                                return
                            }

                            const { error } = await supabase.auth.refreshSession()
                            if (error) {
                                console.error('[Auth] Session refresh failed (visibility):', error.message, { details: (error as any)?.details })
                            } else {
                                console.log('[Auth] Session refreshed successfully (visibility)')
                                fetchProfile()
                            }
                        } else {
                            console.log(`[Auth] JWT still valid for ${minutesRemaining} min, skipping refresh`)
                        }
                    }
                } catch (err) {
                    console.error('[Auth] Error in visibility change handler:', err)
                }
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)

        // Proactive token refresh every 45 minutes (before 1 hour JWT expiry)
        // This prevents token expiration when user is actively using the app
        const tokenRefreshInterval = setInterval(async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession()
                if (!session?.user) {
                    console.log('[Auth] No active session for proactive refresh')
                    return
                }

                // Check if JWT is close to expiring
                const expiresAt = (session.expires_at || 0) * 1000
                const timeUntilExpiry = expiresAt - Date.now()
                const minutesRemaining = Math.floor(timeUntilExpiry / 60000)

                // Only refresh if JWT expires in less than 20 minutes
                if (timeUntilExpiry < 20 * 60 * 1000) {
                    console.log(`[Auth] Scheduled refresh: JWT expires in ${minutesRemaining} min`)

                    if (!session?.refresh_token) {
                        console.log('[Auth] Proactive token refresh skipped: no refresh token available')
                        return
                    }

                    const { data, error } = await supabase.auth.refreshSession()
                    if (error) {
                        console.warn('[Auth] Proactive token refresh failed:', error.message, { details: (error as any)?.details })
                        // Only sign out if it's a serious error
                        if (error.message.includes('Refresh Token Not Found') || error.message.includes('Invalid Refresh Token')) {
                            console.log('[Auth] Refresh token invalid, will re-authenticate on next action')
                        }
                    } else if (data.session?.access_token) {
                        console.log('[Auth] Token refreshed proactively')
                    }
                } else {
                    console.log(`[Auth] Scheduled check: JWT valid for ${minutesRemaining} min, no refresh needed`)
                }
            } catch (err) {
                console.error('[Auth] Error in proactive token refresh:', err)
            }
        }, 45 * 60 * 1000) // Every 45 minutes (gives 15 min buffer before JWT expires)

        return () => {
            // mark as unmounted so pending async work can bail out
            isMountedRef.current = false
            subscription.unsubscribe()
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            clearInterval(tokenRefreshInterval)
        }
    }, [supabase, router, fetchProfile])

    const signOut = async () => {
        // prevent pending fetchProfile from logging after an intentional sign-out
        isMountedRef.current = false
        await supabase.auth.signOut()
        setUser(null)
        setProfile(null)
        router.replace('/login')
    }

    // Role helpers
    const isEmployee = profile?.roles?.includes('Employee') ?? false
    const isApprover = profile?.roles?.includes('Approver') ?? false
    const isAdmin = profile?.roles?.includes('Admin') ?? false

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                serverTimeAnchor,
                isLoading,
                noEmployeeProfile,
                isEmployee,
                isApprover,
                isAdmin,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
